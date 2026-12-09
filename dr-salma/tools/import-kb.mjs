// Builds Dr Salma's knowledge base from the three Word files in kb/word/.
//
//   npm run kb                      (or: node tools/import-kb.mjs)
//   node tools/import-kb.mjs --outline   prints what the reader sees in each Word file, writes nothing
//
// What it reads
//   kb/word/*.docx          the reviewed evidence documents (the only source of clinical wording)
//   kb/authored/*.json      hand-written index data: question buttons, search words, the source
//                           register labels, the Arabic draft of the childhood schedule, the
//                           "rumour or fact?" statements, the life stages and the visit checklist
//
// What it writes
//   kb/kb.json                         the knowledge base
//   public/assets/data/kb.json         the same bytes, for the app
//   public/assets/data/kb.js           the same object as a module (the app loads this form)
//   kb/knowledge-en.md, kb/knowledge-ar.md   the knowledge in reading order for the live conversation
//   kb/import-report.md                what was found, counted and checked
//
// No package is needed: a .docx file is a zip archive, read here with node:zlib.
// The import stops with a clear message when a card lacks a language, a source id has no
// link, a table is missing or an authored entry points at something that no longer exists.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WORD_DIR = join(ROOT, "kb", "word");
const AUTHORED_DIR = join(ROOT, "kb", "authored");
const OUT_KB = join(ROOT, "kb", "kb.json");
const OUT_PUBLIC_JSON = join(ROOT, "public", "assets", "data", "kb.json");
const OUT_PUBLIC_JS = join(ROOT, "public", "assets", "data", "kb.js");
const OUT_REPORT = join(ROOT, "kb", "import-report.md");
const OUT_MD_EN = join(ROOT, "kb", "knowledge-en.md");
const OUT_MD_AR = join(ROOT, "kb", "knowledge-ar.md");

const EDITION = "2026-12-08";

// ---------------------------------------------------------------------------------------------
// 1. Zip archive reader (central directory + raw inflate)
// ---------------------------------------------------------------------------------------------

export function readZip(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= 0 && i >= buffer.length - 22 - 65535; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error("Not a zip archive: the end record was not found");
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(at) !== 0x02014b50) throw new Error("Damaged zip directory");
    const method = buffer.readUInt16LE(at + 10);
    const packed = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extraLength = buffer.readUInt16LE(at + 30);
    const commentLength = buffer.readUInt16LE(at + 32);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString("utf8");
    const localNameLength = buffer.readUInt16LE(local + 26);
    const localExtraLength = buffer.readUInt16LE(local + 28);
    const start = local + 30 + localNameLength + localExtraLength;
    const raw = buffer.subarray(start, start + packed);
    if (method === 0) files.set(name, Buffer.from(raw));
    else if (method === 8) files.set(name, inflateRawSync(raw));
    else throw new Error(`Unsupported zip method ${method} for ${name}`);
    at += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

// ---------------------------------------------------------------------------------------------
// 2. Small XML reader (elements, attributes, text; enough for WordprocessingML)
// ---------------------------------------------------------------------------------------------

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function decodeXml(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, code) => {
    if (code[0] === "#") {
      const point = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : whole;
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, code) ? ENTITIES[code] : whole;
  });
}

export function parseXml(source) {
  const root = { name: "#root", attrs: {}, kids: [] };
  const stack = [root];
  const token = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([A-Za-z_][\w:.-]*)([^<>]*?)(\/?)>|([^<]+)/g;
  let m;
  while ((m = token.exec(source))) {
    const top = stack[stack.length - 1];
    if (m[1] !== undefined) { top.kids.push({ text: m[1] }); continue; }
    if (m[6] !== undefined) { top.kids.push({ text: decodeXml(m[6]) }); continue; }
    if (!m[3]) continue;
    if (m[2] === "/") {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const node = { name: m[3], attrs: {}, kids: [] };
    const attr = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a;
    while ((a = attr.exec(m[4]))) node.attrs[a[1]] = decodeXml(a[2] !== undefined ? a[2] : a[3]);
    top.kids.push(node);
    if (m[5] !== "/") stack.push(node);
  }
  return root;
}

const child = (node, name) => node.kids.find((k) => k.name === name);
const children = (node, name) => node.kids.filter((k) => k.name === name);

function descend(node, name) {
  if (!node || !node.kids) return null;
  for (const k of node.kids) {
    if (k.name === name) return k;
    const deeper = descend(k, name);
    if (deeper) return deeper;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// 3. Word body -> ordered list of paragraphs and tables
// ---------------------------------------------------------------------------------------------

function isOn(properties, name) {
  const flag = properties && child(properties, name);
  if (!flag) return false;
  const value = flag.attrs["w:val"];
  return !(value === "0" || value === "false" || value === "off");
}

function runText(run) {
  let text = "";
  for (const k of run.kids) {
    if (k.name === "w:t") text += k.kids.map((t) => t.text || "").join("");
    else if (k.name === "w:tab") text += "\t";
    else if (k.name === "w:br" || k.name === "w:cr") text += "\n";
    else if (k.name === "w:noBreakHyphen") text += "‑";
  }
  return text;
}

function readParagraph(node, links) {
  const properties = child(node, "w:pPr");
  const styleNode = properties && child(properties, "w:pStyle");
  const paragraph = {
    kind: "p",
    style: styleNode ? styleNode.attrs["w:val"] : "",
    bidi: isOn(properties, "w:bidi"),
    bookmarks: [],
    segments: [],
    text: "",
  };
  const walk = (parent, link) => {
    for (const k of parent.kids) {
      if (k.name === "w:r") {
        const text = runText(k);
        if (!text) continue;
        const runProperties = child(k, "w:rPr");
        paragraph.segments.push({
          text,
          bold: isOn(runProperties, "w:b"),
          italic: isOn(runProperties, "w:i"),
          rtl: isOn(runProperties, "w:rtl"),
          link,
        });
      } else if (k.name === "w:hyperlink") {
        const anchor = k.attrs["w:anchor"] || "";
        const relation = k.attrs["r:id"] || "";
        if (relation && !links.has(relation)) throw new Error(`Hyperlink ${relation} has no target in the relationships part`);
        walk(k, anchor ? { anchor } : { url: links.get(relation) || "" });
      } else if (k.name === "w:bookmarkStart") {
        if (k.attrs["w:name"]) paragraph.bookmarks.push(k.attrs["w:name"]);
      } else if (k.name === "w:del" || k.name === "w:pPr") {
        continue;
      } else if (k.kids && k.kids.length) {
        walk(k, link); // tracked insertions, smart tags and similar wrappers
      }
    }
  };
  walk(node, null);
  paragraph.text = paragraph.segments.map((s) => s.text).join("");
  return paragraph;
}

function readTable(node, links) {
  const rows = [];
  for (const tr of children(node, "w:tr")) {
    const properties = child(tr, "w:trPr");
    const cells = children(tr, "w:tc").map((tc) => children(tc, "w:p").map((p) => readParagraph(p, links)));
    rows.push({ header: Boolean(properties && child(properties, "w:tblHeader")), cells });
  }
  return { kind: "table", rows };
}

function readBody(container, links, out) {
  for (const k of container.kids) {
    if (k.name === "w:p") out.push(readParagraph(k, links));
    else if (k.name === "w:tbl") out.push(readTable(k, links));
    else if (k.name === "w:sdt") {
      const content = child(k, "w:sdtContent");
      if (content) readBody(content, links, out);
    }
  }
  return out;
}

export function readDocx(path) {
  const files = readZip(readFileSync(path));
  const documentPart = files.get("word/document.xml");
  const relationsPart = files.get("word/_rels/document.xml.rels");
  if (!documentPart || !relationsPart) throw new Error(`${path}: the document or its relationships part is missing`);
  const links = new Map();
  const relations = parseXml(relationsPart.toString("utf8"));
  for (const r of descend(relations, "Relationships").kids) {
    if (r.name === "Relationship" && /\/hyperlink$/.test(r.attrs.Type || "")) links.set(r.attrs.Id, r.attrs.Target);
  }
  const tree = parseXml(documentPart.toString("utf8"));
  const body = descend(tree, "w:body");
  if (!body) throw new Error(`${path}: no document body`);
  return { items: readBody(body, links, []), linkCount: links.size };
}

// ---------------------------------------------------------------------------------------------
// 4. Text helpers
// ---------------------------------------------------------------------------------------------

const AR_LETTER = /[ء-يٮ-ۓ]/g;
const LATIN_LETTER = /[A-Za-z]/g;
const SOURCE_GROUP = /\[([A-Z]\d{2}(?:[ ,]+[A-Z]\d{2})*)\]/g;
const SOURCE_ID = /^[A-Z]\d{2}$/;

function languageOf(text, bidi) {
  const arabic = (text.match(AR_LETTER) || []).length;
  const latin = (text.match(LATIN_LETTER) || []).length;
  if (!arabic) return "en";
  if (!latin) return "ar";
  if (bidi) return arabic * 3 >= latin ? "ar" : "en";
  return arabic > latin ? "ar" : "en";
}

const unique = (list) => [...new Set(list)];

// Splits "Sentence. [J01 J02]" into the sentence and its source ids. Only a group at the very
// end is removed from the text; ids of every group are collected in order.
function splitSources(raw) {
  const text = raw.replace(/\s+$/g, "").replace(/^\s+/g, "");
  const ids = [];
  let lastStart = -1;
  let lastEnd = -1;
  let groups = 0;
  for (const m of text.matchAll(SOURCE_GROUP)) {
    groups++;
    ids.push(...m[1].split(/[ ,]+/));
    lastStart = m.index;
    lastEnd = m.index + m[0].length;
  }
  let clean = text;
  let inner = 0;
  if (groups && lastEnd === text.length) {
    clean = text.slice(0, lastStart).replace(/\s+$/g, "");
    inner = groups - 1;
  } else {
    inner = groups;
  }
  return { text: clean, sources: unique(ids), innerGroups: inner };
}

function anchorIds(paragraphs) {
  const ids = [];
  for (const p of paragraphs) {
    for (const s of p.segments) {
      if (s.link && s.link.anchor && s.link.anchor.startsWith("ref_")) ids.push(s.link.anchor.slice(4));
    }
  }
  return unique(ids);
}

// A bold opening such as "Access route." is kept as a label of the paragraph.
function leadOf(paragraph) {
  const first = paragraph.segments[0];
  if (!first || !first.bold || paragraph.segments.length < 2) return "";
  let lead = "";
  for (const s of paragraph.segments) {
    if (!s.bold) break;
    lead += s.text;
  }
  lead = lead.trim();
  return lead.length && lead.length <= 90 && lead.length < paragraph.text.trim().length ? lead : "";
}

function isoDate(text) {
  const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const m = /([A-Za-z]+) (\d{1,2}), (\d{4})/.exec(text || "");
  if (!m) return "";
  const month = months.indexOf(m[1].toLowerCase());
  if (month < 0) return "";
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`;
}

const pad2 = (n) => String(n).padStart(2, "0");

// ---------------------------------------------------------------------------------------------
// 5. One Word file -> front matter, chapters, cards and its reference list
// ---------------------------------------------------------------------------------------------

function interpretDocument(docId, fileName, body, problems) {
  const doc = {
    id: docId,
    file: fileName,
    title: "",
    subtitle: "",
    status: "",
    contents: [],
    chapters: [],
    cards: [],
    references: new Map(),
    referencesNote: "",
    anchorsUsed: new Set(),
    notes: [],
  };

  const isHeading = (item, level) => item.kind === "p" && item.style === `Heading${level}`;
  let i = 0;

  // Front matter: everything before the first main heading.
  const front = [];
  while (i < body.items.length && !isHeading(body.items[i], 1)) front.push(body.items[i++]);
  for (const item of front) {
    if (item.kind !== "p" || !item.text.trim()) continue;
    if (item.style === "Title") doc.title = item.text.trim();
    else if (/^Evidence checked/i.test(item.text.trim())) doc.status = item.text.trim();
    else if (item.segments.some((s) => s.link && s.link.anchor && s.link.anchor.startsWith("sec_"))) {
      doc.contents = item.segments.filter((s) => s.link && s.link.anchor).map((s) => s.text.trim());
    } else if (doc.title && !doc.subtitle) doc.subtitle = item.text.trim();
  }
  if (!doc.title) problems.push(`${fileName}: no title paragraph`);

  // The handoff file names the AI product in its subtitle ("<name> implementation brief").
  // That name is replaced by a neutral phrase everywhere in this file's text.
  const productMatch = /^(\S+) implementation brief/.exec(doc.subtitle);
  const productName = productMatch ? productMatch[1] : "";
  let productSwaps = 0;
  const neutral = (text) => {
    if (!productName || !text.includes(productName)) return text;
    productSwaps += text.split(productName).length - 1;
    const swapped = text.split(productName).join("the AI");
    return swapped.startsWith("the AI") ? "The AI" + swapped.slice(6) : swapped;
  };
  doc.subtitle = neutral(doc.subtitle);
  doc.contents = doc.contents.map(neutral);

  let chapterNumber = 0;
  while (i < body.items.length) {
    const heading = body.items[i++];
    if (!isHeading(heading, 1)) continue;
    const items = [];
    while (i < body.items.length && !isHeading(body.items[i], 1)) items.push(body.items[i++]);
    const title = neutral(heading.text.trim());

    // The reference list is recognised by its bookmarks (ref_J01 ...), not by its title.
    const isReferences = items.some((p) => p.kind === "p" && p.bookmarks.some((b) => b.startsWith("ref_")));
    if (isReferences) {
      for (const p of items) {
        if (p.kind !== "p" || !p.text.trim()) continue;
        const mark = p.bookmarks.find((b) => b.startsWith("ref_"));
        if (!mark) { doc.referencesNote = p.text.trim(); continue; }
        const id = mark.slice(4);
        const linked = p.segments.filter((s) => s.link && s.link.url);
        const url = linked.length ? linked[0].link.url : "";
        const refTitle = linked.map((s) => s.text).join("").trim();
        const label = (p.segments[0] ? p.segments[0].text : "").trim();
        const after = p.segments.filter((s) => !s.link).slice(1).map((s) => s.text).join("").trim();
        if (label !== id) problems.push(`${fileName}: reference bookmark ${id} is labelled "${label}"`);
        if (!SOURCE_ID.test(id)) problems.push(`${fileName}: unexpected reference id "${id}"`);
        if (!refTitle) problems.push(`${fileName}: reference ${id} has no linked title`);
        if (!/^https?:\/\//i.test(url)) problems.push(`${fileName}: reference ${id} has no http(s) link`);
        if (doc.references.has(id)) problems.push(`${fileName}: reference ${id} is listed twice`);
        doc.references.set(id, { id, title: refTitle, site: after, url });
      }
      continue;
    }

    chapterNumber++;
    const chapter = { id: `${docId}-${pad2(chapterNumber)}`, doc: docId, title, blocks: [], cardIds: [] };
    let blockNumber = 0;
    const nextId = () => `${chapter.id}-${pad2(++blockNumber)}`;

    for (let k = 0; k < items.length; k++) {
      const item = items[k];
      if (item.kind === "table") {
        const rows = item.rows.map((row) =>
          row.cells.map((cell) => {
            const parts = cell.filter((p) => p.text.trim());
            anchorIds(parts).forEach((id) => doc.anchorsUsed.add(id));
            const split = splitSources(parts.map((p) => neutral(p.text.trim())).join("\n"));
            return { ...split, anchors: anchorIds(parts) };
          })
        );
        const headRow = item.rows[0] && item.rows[0].header ? rows.shift() : null;
        const table = {
          id: nextId(),
          type: "table",
          lang: "en",
          head: headRow ? headRow.map((c) => c.text) : [],
          rows: rows.map((r) => r.map((c) => c.text)),
          rowSources: rows.map((r) => unique(r.flatMap((c) => c.sources))),
          sources: unique(rows.flatMap((r) => r.flatMap((c) => c.sources))),
        };
        rows.forEach((r, n) => {
          const linked = unique(r.flatMap((c) => c.anchors));
          const declared = table.rowSources[n];
          const missing = declared.filter((id) => !linked.includes(id));
          if (missing.length) doc.notes.push(`${table.id} row ${n + 1}: ids written without a link: ${missing.join(" ")}`);
        });
        chapter.blocks.push(table);
        continue;
      }
      if (!item.text.trim()) continue;
      anchorIds([item]).forEach((id) => doc.anchorsUsed.add(id));

      if (isHeading(item, 2)) {
        const split = splitSources(neutral(item.text));
        const cardMatch = /^([A-Z]\d{2})\s+(.+)$/.exec(split.text);
        if (cardMatch && /^[RA]/.test(cardMatch[1])) {
          const card = { id: cardMatch[1], doc: docId, title: cardMatch[2].trim(), en: "", ar: "", sources: split.sources };
          let extra = 0;
          while (k + 1 < items.length && items[k + 1].kind === "p" && !isHeading(items[k + 1], 2)) {
            const p = items[++k];
            const text = p.text.trim();
            if (!text) continue;
            const lang = languageOf(text, p.bidi);
            if (!card[lang]) card[lang] = text;
            else extra++;
          }
          if (!card.en) problems.push(`${fileName}: card ${card.id} has no English text`);
          if (!card.ar) problems.push(`${fileName}: card ${card.id} has no Arabic text`);
          if (extra) problems.push(`${fileName}: card ${card.id} has ${extra} unexpected extra paragraph(s)`);
          if (!card.sources.length) problems.push(`${fileName}: card ${card.id} has no source id in its heading`);
          doc.cards.push(card);
          chapter.cardIds.push(card.id);
          continue;
        }
        chapter.blocks.push({ id: nextId(), type: "h2", text: split.text, lang: languageOf(split.text, item.bidi), sources: split.sources });
        continue;
      }

      const split = splitSources(neutral(item.text));
      const block = { id: nextId(), type: "p", text: split.text, lang: languageOf(split.text, item.bidi), sources: split.sources };
      const linked = anchorIds([item]);
      const unlinked = split.sources.filter((id) => !linked.includes(id));
      if (unlinked.length) doc.notes.push(`${block.id}: ids written without a link: ${unlinked.join(" ")}`);
      const mentioned = linked.filter((id) => !split.sources.includes(id));
      if (mentioned.length) block.mentions = mentioned;
      if (split.innerGroups) doc.notes.push(`${block.id}: a source bracket sits inside the paragraph and is kept in the text`);
      chapter.blocks.push(block);
    }
    doc.chapters.push(chapter);
  }
  doc.productSwaps = productSwaps;
  return doc;
}

// ---------------------------------------------------------------------------------------------
// 6. Authored files
// ---------------------------------------------------------------------------------------------

function readAuthored(name, fallback) {
  const path = join(AUTHORED_DIR, name);
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`kb/authored/${name} is not valid JSON: ${error.message}`);
  }
}

// Fallback rules for a reference that has no hand-written entry yet (by web site and id letter).
function deriveSourceMeta(source) {
  const site = (source.site || "").toLowerCase();
  const url = source.url.toLowerCase();
  const group = source.id[0];
  const arabicTitle = languageOf(source.title, false) === "ar" || /\(arabic\)/i.test(source.title);
  const lang = arabicTitle || /who\.int\/ar\//.test(url) ? "ar" : "en";
  const evidenceSite = /(pubmed|pmc\.ncbi|doi\.org|nejm\.org|sciencedirect|wiley|sagepub|cochrane)/.test(site + " " + url);
  if (group === "J") {
    if (/jfda/.test(site)) return { org: "jfda", jurisdiction: "JO", kind: "regulator", lang };
    if (/who\.int/.test(site)) return { org: "who", jurisdiction: "JO", kind: "who-guidance", lang };
    if (/unhcr|psd\.gov/.test(site)) return { org: /unhcr/.test(site) ? "unhcr" : "psd", jurisdiction: "JO", kind: "service", lang };
    return { org: "moh-jo", jurisdiction: "JO", kind: "national-policy", lang };
  }
  if (group === "L") return { org: "study-jo", jurisdiction: "JO", kind: "clinical-evidence", lang };
  if (/who\.int/.test(site)) return { org: "who", jurisdiction: "GLOBAL", kind: "who-guidance", lang };
  if (/gov\.uk/.test(site)) return { org: "govuk", jurisdiction: "UK", kind: "other-country-guidance", lang };
  if (/fda\.gov/.test(site)) return { org: "fda", jurisdiction: "US", kind: "regulator", lang };
  if (/cdc\.gov/.test(site)) return { org: "cdc", jurisdiction: "US", kind: "other-country-guidance", lang };
  if (/healthychildren|aap\.org/.test(site)) return { org: "aap", jurisdiction: "US", kind: "professional-body", lang };
  if (/aafp/.test(site)) return { org: "aafp", jurisdiction: "US", kind: "professional-body", lang };
  if (/idsociety|acog/.test(site)) return { org: "acog", jurisdiction: "US", kind: "professional-body", lang };
  if (group === "M" && !evidenceSite) return { org: "media", jurisdiction: "OTHER", kind: "observed-discourse", lang };
  if (evidenceSite) return { org: "study", jurisdiction: "GLOBAL", kind: "clinical-evidence", lang };
  return { org: "other", jurisdiction: "OTHER", kind: group === "M" ? "observed-discourse" : "clinical-evidence", lang };
}

const KINDS = ["national-policy", "who-guidance", "other-country-guidance", "clinical-evidence", "observed-discourse", "service", "regulator", "professional-body"];
const JURISDICTIONS = ["JO", "US", "GLOBAL", "UK", "OTHER"];
const MODULES = ["winter", "pregnancy", "children", "cancer", "after", "access"];
const URGENCY = ["routine", "urgent", "emergency"];

// ---------------------------------------------------------------------------------------------
// 7. Build
// ---------------------------------------------------------------------------------------------

export function build({ draft = false } = {}) {
  const problems = [];
  const warnings = [];
  const fileNames = readdirSync(WORD_DIR).filter((f) => /^\d{2}_.+\.docx$/i.test(f)).sort();
  if (fileNames.length !== 3) problems.push(`Expected three Word files in kb/word/, found ${fileNames.length}`);

  const docs = fileNames.map((fileName) => {
    const body = readDocx(join(WORD_DIR, fileName));
    return interpretDocument(fileName.slice(0, 2), fileName, body, problems);
  });
  const byId = Object.fromEntries(docs.map((d) => [d.id, d]));

  // ---- Source register: the union of the three reference lists ------------------------------
  const sourcesMeta = readAuthored("sources-meta.json", { authorities: {}, labels: {}, sources: {} });
  const register = new Map();
  for (const doc of docs) {
    for (const ref of doc.references.values()) {
      const seen = register.get(ref.id);
      if (!seen) register.set(ref.id, { ...ref, docs: [doc.id] });
      else {
        seen.docs.push(doc.id);
        if (seen.title !== ref.title) problems.push(`Reference ${ref.id} has different titles in ${seen.docs[0]} and ${doc.id}`);
        if (seen.url !== ref.url) problems.push(`Reference ${ref.id} has different links in ${seen.docs[0]} and ${doc.id}`);
      }
    }
    for (const id of doc.anchorsUsed) {
      if (!doc.references.has(id)) problems.push(`${doc.file}: the text links to ${id}, which is not in this file's reference list`);
    }
  }
  const sources = {};
  const derivedMeta = [];
  for (const id of [...register.keys()].sort()) {
    const ref = register.get(id);
    let meta = sourcesMeta.sources && sourcesMeta.sources[id];
    if (!meta) {
      meta = deriveSourceMeta(ref);
      derivedMeta.push(id);
    }
    const authority = (sourcesMeta.authorities && sourcesMeta.authorities[meta.org]) || null;
    if (!authority) {
      if (!draft) problems.push(`Source ${id}: authority "${meta.org}" has no name in kb/authored/sources-meta.json`);
    }
    if (!KINDS.includes(meta.kind)) problems.push(`Source ${id}: unknown kind "${meta.kind}"`);
    if (!JURISDICTIONS.includes(meta.jurisdiction)) problems.push(`Source ${id}: unknown jurisdiction "${meta.jurisdiction}"`);
    if (!["en", "ar"].includes(meta.lang)) problems.push(`Source ${id}: unknown language "${meta.lang}"`);
    const labels = sourcesMeta.labels || {};
    const entry = {
      id,
      title: ref.title,
      site: ref.site,
      url: ref.url,
      group: id[0],
      authority: authority ? { en: authority.en, ar: authority.ar } : { en: ref.site, ar: ref.site },
      org: meta.org,
      jurisdiction: meta.jurisdiction,
      kind: meta.kind,
      lang: meta.lang,
      docs: ref.docs,
    };
    const kindLabel = meta.kindLabel || (labels.kinds && labels.kinds[meta.kind]);
    if (kindLabel) entry.kindLabel = { en: kindLabel.en, ar: kindLabel.ar };
    const placeLabel = meta.placeLabel || (labels.jurisdictions && labels.jurisdictions[meta.jurisdiction]);
    if (placeLabel) entry.place = { en: placeLabel.en, ar: placeLabel.ar };
    if (meta.note) entry.note = { en: meta.note.en, ar: meta.note.ar };
    sources[id] = entry;
  }
  if (derivedMeta.length && !draft) {
    warnings.push(`Sources labelled by the automatic rules because kb/authored/sources-meta.json has no entry: ${derivedMeta.join(" ")}`);
  }
  for (const id of Object.keys((sourcesMeta.sources || {}))) {
    if (!register.has(id)) warnings.push(`kb/authored/sources-meta.json describes ${id}, which no Word file lists any more`);
  }

  const checkSources = (ids, where) => {
    for (const id of ids) {
      if (!sources[id]) problems.push(`${where}: source ${id} is not in any reference list`);
    }
  };

  // ---- Cards --------------------------------------------------------------------------------
  const cardsIndex = readAuthored("cards-index.json", { cards: {} });
  const cards = [];
  for (const doc of docs) {
    for (const raw of doc.cards) {
      checkSources(raw.sources, `Card ${raw.id}`);
      const index = cardsIndex.cards && cardsIndex.cards[raw.id];
      if (!index) {
        if (!draft) problems.push(`Card ${raw.id} has no entry in kb/authored/cards-index.json`);
      } else {
        if (!MODULES.includes(index.module)) problems.push(`Card ${raw.id}: unknown module "${index.module}"`);
        if (!URGENCY.includes(index.urgency)) problems.push(`Card ${raw.id}: unknown urgency "${index.urgency}"`);
        if (!index.chip || !index.chip.en || !index.chip.ar) problems.push(`Card ${raw.id}: the question button needs both languages`);
        if (!index.keywords || !Array.isArray(index.keywords.en) || !Array.isArray(index.keywords.ar) || index.keywords.en.length < 4 || index.keywords.ar.length < 4) {
          problems.push(`Card ${raw.id}: at least four search words are needed in each language`);
        }
      }
      const i = index || {};
      cards.push({
        id: raw.id,
        doc: raw.doc,
        title: raw.title,
        en: raw.en,
        ar: raw.ar,
        sources: raw.sources,
        module: i.module || "",
        topics: i.topics || [],
        urgency: i.urgency || "routine",
        chip: { en: (i.chip && i.chip.en) || "", ar: (i.chip && i.chip.ar) || "" },
        keywords: { en: (i.keywords && i.keywords.en) || [], ar: (i.keywords && i.keywords.ar) || [] },
        rumour: Boolean(i.rumour),
      });
    }
  }
  const cardById = Object.fromEntries(cards.map((c) => [c.id, c]));
  const expectedCards = [];
  for (const letter of ["R", "A"]) for (let n = 1; n <= 30; n++) expectedCards.push(`${letter}${pad2(n)}`);
  for (const id of expectedCards) if (!cardById[id]) problems.push(`Card ${id} was not found in the Word files`);
  for (const c of cards) if (!expectedCards.includes(c.id)) problems.push(`Unexpected card id ${c.id}`);
  if (new Set(cards.map((c) => c.id)).size !== cards.length) problems.push("A card id appears twice");
  for (const id of Object.keys(cardsIndex.cards || {})) {
    if (!cardById[id]) problems.push(`kb/authored/cards-index.json describes ${id}, which is not in the Word files`);
  }

  // ---- Chapters -----------------------------------------------------------------------------
  const PERSONA = /\bDr\.? Omar\b|\bOmar\b|د\. ?عمر/;
  const NO_ANSWER = /I (?:do not|don[’']t) have\b|ما عندي|ليس لديّ?|لا أملك/;
  const chapters = [];
  let tableCount = 0;
  let tableRows = 0;
  for (const doc of docs) {
    for (const chapter of doc.chapters) {
      const audience = doc.id === "03" ? "builder" : "clinical";
      for (const block of chapter.blocks) {
        checkSources(block.sources, `Block ${block.id}`);
        if (block.type === "table") {
          tableCount++;
          tableRows += block.rows.length;
          const width = block.head.length || (block.rows[0] ? block.rows[0].length : 0);
          block.rows.forEach((row, n) => {
            if (row.length !== width) problems.push(`Table ${block.id}: row ${n + 1} has ${row.length} cells, expected ${width}`);
            if (row.some((cell) => !cell.trim())) problems.push(`Table ${block.id}: row ${n + 1} has an empty cell`);
          });
          if (!block.rows.length) problems.push(`Table ${block.id} has no rows`);
        } else {
          if (PERSONA.test(block.text)) block.persona = "earlier";
          if (NO_ANSWER.test(block.text)) block.show = false;
        }
      }
      const out = { id: chapter.id, doc: chapter.doc, title: chapter.title, audience, blocks: chapter.blocks };
      if (chapter.cardIds.length) out.cardIds = chapter.cardIds;
      chapters.push(out);
    }
  }
  const findChapter = (docId, test) => chapters.find((c) => c.doc === docId && test(c));
  const findTable = (docId, firstHead) => {
    for (const c of chapters) {
      if (c.doc !== docId) continue;
      for (const b of c.blocks) if (b.type === "table" && b.head[0] === firstHead) return { chapter: c, table: b };
    }
    return null;
  };

  // ---- Childhood schedule (file 02) with the authored Arabic draft ---------------------------
  const scheduleAr = readAuthored("schedule-ar.json", null);
  const schedule = { arDraft: true, caution: null, visits: [], vaccines: [] };
  const visitsTable = findTable("02", "Age or visit");
  const vaccinesTable = findTable("02", "Vaccine or agent");
  if (!visitsTable) problems.push("The childhood visits table (first column \"Age or visit\") was not found in file 02");
  if (!vaccinesTable) problems.push("The table \"What each vaccine protects against\" was not found in file 02");
  const shortChapter = findChapter("02", (c) => c.blocks.some((b) => b.type === "p" && b.lang === "ar" && /\(BCG\)/.test(b.text)) && !c.blocks.some((b) => b.type === "table"));
  const matchAuthored = (list, english, what) => {
    const hit = (list || []).find((x) => x.match === english);
    if (!hit && !draft) problems.push(`kb/authored/schedule-ar.json has no Arabic draft for the ${what} "${english}"`);
    return hit || null;
  };
  if (visitsTable) {
    const { chapter, table } = visitsTable;
    const at = chapter.blocks.indexOf(table);
    const before = chapter.blocks.slice(0, at).reverse().find((b) => b.type === "p");
    if (before) {
      schedule.caution = {
        en: before.text,
        ar: (scheduleAr && scheduleAr.caution && scheduleAr.caution.ar) || "",
        sources: before.sources,
        arDraft: true,
        blockId: before.id,
      };
      if (scheduleAr && scheduleAr.caution && scheduleAr.caution.match && !before.text.startsWith(scheduleAr.caution.match)) {
        problems.push("kb/authored/schedule-ar.json: the caution paragraph no longer matches the Word file");
      }
    }
    table.rows.forEach((row, n) => {
      const authored = matchAuthored(scheduleAr && scheduleAr.visits, row[0], "visit");
      if (authored && authored.cardIds) for (const id of authored.cardIds) if (!cardById[id]) problems.push(`schedule-ar.json visit ${authored.id}: card ${id} does not exist`);
      schedule.visits.push({
        id: (authored && authored.id) || `visit-${n + 1}`,
        age: { en: row[0], ar: (authored && authored.age) || "" },
        text: { en: row[1], ar: (authored && authored.text) || "" },
        sources: table.rowSources[n],
        arDraft: true,
        cardIds: (authored && authored.cardIds) || [],
        blockId: `${table.id}-r${pad2(n + 1)}`,
      });
    });
    if (scheduleAr && scheduleAr.visits && scheduleAr.visits.length !== table.rows.length) {
      problems.push(`schedule-ar.json lists ${scheduleAr.visits.length} visits, the Word table has ${table.rows.length}`);
    }
  }
  if (vaccinesTable) {
    const { table } = vaccinesTable;
    table.rows.forEach((row, n) => {
      const authored = matchAuthored(scheduleAr && scheduleAr.vaccines, row[0], "vaccine");
      const entry = {
        id: (authored && authored.id) || `vaccine-${n + 1}`,
        name: { en: row[0], ar: (authored && authored.name) || "" },
        text: { en: row[1], ar: (authored && authored.text) || "" },
        sources: table.rowSources[n],
        arDraft: true,
        blockId: `${table.id}-r${pad2(n + 1)}`,
      };
      // The Word file's own short Arabic explanation for this vaccine, when it has one.
      if (authored && authored.shortStartsWith) {
        const own = shortChapter && shortChapter.blocks.find((b) => b.type === "p" && b.lang === "ar" && b.text.startsWith(authored.shortStartsWith));
        if (!own) problems.push(`schedule-ar.json vaccine ${entry.id}: no Arabic paragraph in file 02 starts with "${authored.shortStartsWith}"`);
        else entry.short = { ar: own.text, sources: own.sources, blockId: own.id };
      }
      if (authored && authored.cardIds) {
        for (const id of authored.cardIds) if (!cardById[id]) problems.push(`schedule-ar.json vaccine ${entry.id}: card ${id} does not exist`);
        entry.cardIds = authored.cardIds;
      }
      schedule.vaccines.push(entry);
    });
    if (scheduleAr && scheduleAr.vaccines && scheduleAr.vaccines.length !== table.rows.length) {
      problems.push(`schedule-ar.json lists ${scheduleAr.vaccines.length} vaccines, the Word table has ${table.rows.length}`);
    }
    if (shortChapter && scheduleAr) {
      const used = new Set(schedule.vaccines.filter((v) => v.short).map((v) => v.short.blockId));
      const unused = shortChapter.blocks.filter((b) => b.type === "p" && b.lang === "ar" && !used.has(b.id));
      if (unused.length) problems.push(`${unused.length} short Arabic explanation(s) in file 02 are not attached to a vaccine: ${unused.map((b) => b.id).join(" ")}`);
    }
  }
  if (!draft) {
    for (const v of schedule.visits) if (!v.age.ar || !v.text.ar) problems.push(`Visit ${v.id} has no Arabic draft`);
    for (const v of schedule.vaccines) if (!v.name.ar || !v.text.ar) problems.push(`Vaccine ${v.id} has no Arabic draft`);
    if (schedule.caution && !schedule.caution.ar) problems.push("The schedule caution has no Arabic draft");
  }

  // ---- Life stages and the visit checklist (authored, tied to cards and paragraphs) ----------
  const blockById = {};
  for (const c of chapters) for (const b of c.blocks) blockById[b.id] = b;
  const lifeStagesFile = readAuthored("life-stages.json", null);
  const lifeStages = [];
  if (lifeStagesFile) {
    for (const stage of lifeStagesFile.stages || []) {
      for (const id of stage.cardIds || []) if (!cardById[id]) problems.push(`life-stages.json ${stage.id}: card ${id} does not exist`);
      const heading = chapters.flatMap((c) => c.blocks).find((b) => b.type === "h2" && b.text === stage.match);
      if (stage.match && !heading) problems.push(`life-stages.json ${stage.id}: no heading "${stage.match}" in the Word files`);
      const stageSources = unique((stage.cardIds || []).flatMap((id) => (cardById[id] ? cardById[id].sources : [])));
      lifeStages.push({ id: stage.id, title: { en: stage.title.en, ar: stage.title.ar }, cardIds: stage.cardIds || [], sources: stageSources, headingId: heading ? heading.id : null });
    }
  }
  schedule.lifeStages = lifeStages;

  const visitFile = readAuthored("visit-checklist.json", null);
  const visit = { arDraft: true, groups: [] };
  if (visitFile) {
    const allText = chapters.filter((c) => c.audience === "clinical").flatMap((c) => c.blocks).filter((b) => b.type === "p");
    for (const group of visitFile.groups || []) {
      const items = [];
      for (const item of group.items || []) {
        const from = allText.find((b) => b.text.includes(item.from));
        if (!from) { problems.push(`visit-checklist.json ${item.id}: the wording "${item.from}" is not in the Word files`); continue; }
        items.push({ id: item.id, en: item.en, ar: item.ar, sources: from.sources, blockId: from.id });
      }
      visit.groups.push({ id: group.id, title: { en: group.title.en, ar: group.title.ar }, items });
    }
  }

  // ---- Material that only file 03 holds ------------------------------------------------------
  const handoff = byId["03"];
  const records = [];
  const scenarios = [];
  const conversations = [];
  const delivery = [];
  let opening = { en: "", ar: "" };
  const handoffChapters = chapters.filter((c) => c.doc === "03");
  if (handoff) {
    // Worked records: paragraphs that open with an upper-case code such as "JO-PCV-INTRO."
    for (const c of handoffChapters) {
      for (const b of c.blocks) {
        if (b.type !== "p") continue;
        const m = /^([A-Z]{2,}(?:-[A-Z0-9]+)+)\.\s+(.+)$/s.exec(b.text);
        if (m) records.push({ id: m[1], text: m[2], sources: b.sources, blockId: b.id });
      }
    }
    // Acceptance scenarios: table rows whose first cell opens with T01 ... T24.
    for (const c of handoffChapters) {
      for (const b of c.blocks) {
        if (b.type !== "table") continue;
        b.rows.forEach((row, n) => {
          const m = /^(T\d{2})\s+(.+)$/s.exec(row[0]);
          if (m) scenarios.push({ id: m[1], input: m[2], expected: row[1], sources: b.rowSources[n], blockId: `${b.id}-r${pad2(n + 1)}` });
        });
      }
    }
    // Worked conversations: "Case 1. Caregiver: «...» Omar: «...» ..."
    const SPEAKER = /(Caregiver|User|Omar):\s*(«[^»]*»|“[^”]*”)/g;
    for (const c of handoffChapters) {
      for (const b of c.blocks) {
        if (b.type !== "p") continue;
        const m = /^Case (\d+)\.\s+/.exec(b.text);
        if (!m) continue;
        const turns = [];
        let lastEnd = 0;
        for (const t of b.text.matchAll(SPEAKER)) {
          const said = t[2].slice(1, -1);
          turns.push({ speaker: t[1] === "Omar" ? "educator" : t[1].toLowerCase(), text: said, lang: languageOf(said, false) });
          lastEnd = t.index + t[0].length;
        }
        conversations.push({
          id: `case-${m[1]}`,
          turns,
          note: b.text.slice(lastEnd).trim(),
          sources: b.sources,
          persona: "earlier",
          show: false,
          blockId: b.id,
        });
      }
    }
    // Opening lines and the paired source-delivery lines. Both were written for the earlier
    // persona; they are carried as records and are not Dr Salma's words.
    for (const c of handoffChapters) {
      for (let n = 0; n < c.blocks.length; n++) {
        const b = c.blocks[n];
        if (b.type !== "p" || b.lang !== "en") continue;
        const next = c.blocks[n + 1];
        const shaped = /^([^“”«»]{3,80}?)\.\s*“([^”]+)”\s*(.*)$/s.exec(b.text);
        if (!shaped || !next || next.type !== "p" || next.lang !== "ar") continue;
        const quoted = [shaped[0], shaped[2]];
        if (/^Suggested opening/i.test(shaped[1])) {
          opening = { en: quoted[1], ar: next.text, persona: "earlier", show: false, blockIds: [b.id, next.id] };
          continue;
        }
        {
          const after = shaped[3].trim();
          delivery.push({
            id: `delivery-${delivery.length + 1}`,
            label: shaped[1].trim(),
            en: quoted[1],
            ar: next.text,
            note: after,
            sources: b.sources,
            persona: "earlier",
            show: !(NO_ANSWER.test(quoted[1]) || NO_ANSWER.test(next.text)),
            blockIds: [b.id, next.id],
          });
          if (NO_ANSWER.test(quoted[1]) || NO_ANSWER.test(next.text)) { b.show = false; next.show = false; }
        }
      }
    }
    if (!opening.en || !opening.ar) problems.push("The suggested opening lines were not found in file 03");
    // The Arabic paragraph that pairs with an English opening or delivery line belongs to the earlier persona too.
    for (const id of (opening.blockIds || []).concat(delivery.flatMap((d) => d.blockIds))) {
      if (blockById[id] && !blockById[id].persona) blockById[id].persona = "earlier";
    }
  }
  for (const s of scenarios) checkSources(s.sources, `Scenario ${s.id}`);
  for (let n = 1; n <= 24; n++) if (!scenarios.find((s) => s.id === `T${pad2(n)}`)) problems.push(`Scenario T${pad2(n)} was not found in file 03`);
  if (scenarios.length !== 24) problems.push(`Expected 24 acceptance scenarios, found ${scenarios.length}`);
  if (records.length < 5) problems.push(`Expected at least five worked records in file 03, found ${records.length}`);
  if (conversations.length < 3) problems.push(`Expected three worked conversations in file 03, found ${conversations.length}`);

  // ---- "Rumour or fact?" statements ----------------------------------------------------------
  const mythFile = readAuthored("mythfact.json", { items: [] });
  const mythfact = [];
  for (const item of mythFile.items || []) {
    const card = cardById[item.cardId];
    if (!card) { problems.push(`mythfact.json ${item.id}: card ${item.cardId} does not exist`); continue; }
    if (!["fact", "rumour", "depends"].includes(item.verdict)) problems.push(`mythfact.json ${item.id}: unknown verdict "${item.verdict}"`);
    if (!item.statement || !item.statement.en || !item.statement.ar) problems.push(`mythfact.json ${item.id}: the statement needs both languages`);
    const entry = { id: item.id, statement: { en: item.statement.en, ar: item.statement.ar }, verdict: item.verdict, cardId: item.cardId, sources: card.sources };
    // everyday phrasings of the statement (optional): a list of short strings per language, searched as the claim too
    if (item.keywords !== undefined) {
      const words = item.keywords;
      const listOf = (l) => (words && Array.isArray(words[l]) ? words[l] : null);
      if (!words || typeof words !== "object" || !listOf("en") || !listOf("ar")) problems.push(`mythfact.json ${item.id}: "keywords" must hold an English and an Arabic list`);
      else {
        for (const l of ["en", "ar"]) for (const k of listOf(l)) if (typeof k !== "string" || !k.trim() || k.trim().split(/\s+/).length > 20) problems.push(`mythfact.json ${item.id}: a ${l} keyword must be a short phrase (1 to 20 words)`);
        entry.keywords = { en: listOf("en").map((k) => String(k).trim()).filter(Boolean), ar: listOf("ar").map((k) => String(k).trim()).filter(Boolean) };
      }
    }
    // optional: the ideas of kb/authored/concepts.json a question must name to be this claim ("needs"); the fact in one
    // plain sentence per language, said again at the end of the correction ("brief"); and sentences of the reviewed
    // answer that belong to the answer alone, left out of the correction ("trim": each must be in the answer)
    if (item.needs !== undefined) {
      if (!Array.isArray(item.needs) || !item.needs.every((id) => typeof id === "string" && /^[a-z]+$/.test(id))) problems.push(`mythfact.json ${item.id}: "needs" must be a list of idea ids`);
      else entry.needs = item.needs.slice();
    }
    if (item.brief !== undefined) {
      if (!item.brief || typeof item.brief.en !== "string" || typeof item.brief.ar !== "string" || !item.brief.en.trim() || !item.brief.ar.trim()) problems.push(`mythfact.json ${item.id}: "brief" needs one sentence in each language`);
      else entry.brief = { en: item.brief.en.trim(), ar: item.brief.ar.trim() };
    }
    if (item.trim !== undefined) {
      const ok = ["en", "ar"].every((l) => Array.isArray(item.trim[l]) && item.trim[l].every((x) => typeof x === "string" && x.trim() && String(card[l] || "").includes(x.trim())));
      if (!ok) problems.push(`mythfact.json ${item.id}: "trim" must list, per language, sentences found in answer ${item.cardId}`);
      else entry.trim = { en: item.trim.en.map((x) => x.trim()), ar: item.trim.ar.map((x) => x.trim()) };
    }
    mythfact.push(entry);
  }
  if (!draft && (mythfact.length < 12 || mythfact.length > 16)) problems.push(`mythfact.json must hold 12 to 16 statements, it holds ${mythfact.length}`);

  // ---- Search vocabulary (authored) ----------------------------------------------------------
  const conceptsFile = readAuthored("concepts.json", { concepts: [] });
  const concepts = (conceptsFile.concepts || []).map((c) => ({ id: c.id, role: c.role || "", en: c.en || [], ar: c.ar || [] }));
  if (!draft && !concepts.length) problems.push("kb/authored/concepts.json is missing or empty");

  // ---- Every id used anywhere must resolve ---------------------------------------------------
  const usedIds = new Set();
  for (const c of cards) c.sources.forEach((id) => usedIds.add(id));
  for (const c of chapters) for (const b of c.blocks) { b.sources.forEach((id) => usedIds.add(id)); (b.mentions || []).forEach((id) => usedIds.add(id)); }
  for (const id of usedIds) {
    const s = sources[id];
    if (!s) problems.push(`Source ${id} is used in the text but has no entry`);
    else if (!/^https?:\/\//i.test(s.url)) problems.push(`Source ${id} has no http(s) link`);
    else if (!s.title) problems.push(`Source ${id} has no title`);
  }
  const neverCited = Object.keys(sources).filter((id) => !usedIds.has(id));

  const evidenceChecked = isoDate(docs.map((d) => d.status).find(Boolean)) || EDITION;
  for (const d of docs) if (isoDate(d.status) && isoDate(d.status) !== evidenceChecked) warnings.push(`${d.file} carries a different evidence date: ${d.status}`);

  const labels = sourcesMeta.labels || {};
  const kb = {
    meta: {
      edition: EDITION,
      evidenceChecked,
      status: "Draft for expert review",
      counts: {
        cards: cards.length,
        sources: Object.keys(sources).length,
        chapters: chapters.length,
        blocks: chapters.reduce((n, c) => n + c.blocks.length, 0),
        tables: tableCount,
        tableRows,
        visits: schedule.visits.length,
        vaccines: schedule.vaccines.length,
        lifeStages: lifeStages.length,
        records: records.length,
        scenarios: scenarios.length,
        conversations: conversations.length,
        mythfact: mythfact.length,
        concepts: concepts.length,
      },
      generatedFrom: fileNames,
      documents: docs.map((d) => ({ doc: d.id, file: d.file, title: d.title, subtitle: d.subtitle, status: d.status, contents: d.contents })),
      referencesNote: docs.map((d) => d.referencesNote).find(Boolean) || "",
    },
    labels: {
      kinds: labels.kinds || {},
      jurisdictions: labels.jurisdictions || {},
      groups: labels.groups || {},
      modules: (cardsIndex.labels && cardsIndex.labels.modules) || {},
      urgency: (cardsIndex.labels && cardsIndex.labels.urgency) || {},
      topics: (cardsIndex.labels && cardsIndex.labels.topics) || {},
    },
    sources,
    cards,
    chapters,
    schedule,
    visit,
    records,
    scenarios,
    conversations,
    opening,
    delivery,
    mythfact,
    concepts,
  };

  return { kb, docs, problems, warnings, neverCited, derivedMeta };
}

// ---------------------------------------------------------------------------------------------
// 8. Markdown: the knowledge in reading order, and the import report
// ---------------------------------------------------------------------------------------------

const cell = (text) => String(text).replace(/\|/g, "\\|").replace(/\n+/g, " ");
const bracket = (ids) => (ids && ids.length ? ` [${ids.join(" ")}]` : "");

function markdownTable(head, rows, rowSources) {
  const lines = [];
  lines.push(`| ${head.map(cell).join(" | ")} |`);
  lines.push(`| ${head.map(() => "---").join(" | ")} |`);
  rows.forEach((row, n) => {
    const cells = row.map(cell);
    if (rowSources && rowSources[n] && rowSources[n].length) cells[cells.length - 1] += bracket(rowSources[n]);
    lines.push(`| ${cells.join(" | ")} |`);
  });
  return lines.join("\n");
}

function knowledgeEnglish(kb) {
  const out = [];
  const persona = (text) => text.replace(/\bDr\.? Omar\b/g, "Dr Salma");
  out.push("# Dr Salma: reviewed vaccine knowledge (English)");
  out.push("");
  out.push(`Edition ${kb.meta.edition}. Evidence checked ${kb.meta.evidenceChecked}. ${kb.meta.status}.`);
  out.push("");
  out.push("How to read this file");
  out.push("");
  out.push("- Square brackets hold source ids, for example [J01 P03]. Every id is listed with its title and link in the source register at the end.");
  out.push("- Cards (R01 to R30, A01 to A30) are the reviewed public answers. Their wording is used as written. The Arabic wording of each card is in the Arabic knowledge file under the same id.");
  out.push("- A schedule is always tied to a country. A rule labelled as a United States rule is not a Jordanian rule.");
  out.push("- Chapters give the detail behind the cards: eligibility, exceptions, intervals and what to ask next.");
  out.push("");
  for (const info of kb.meta.documents.filter((d) => d.doc !== "03")) {
    out.push(`## Document ${info.doc}: ${info.title}`);
    out.push("");
    out.push(`${info.subtitle}. ${info.status}.`);
    out.push("");
    for (const chapter of kb.chapters.filter((c) => c.doc === info.doc)) {
      out.push(`### ${chapter.title}`);
      out.push("");
      for (const block of chapter.blocks) {
        if (block.type === "h2") out.push(`#### ${block.text}`);
        else if (block.type === "table") out.push(markdownTable(block.head, block.rows, block.rowSources));
        else out.push(`${block.persona ? persona(block.text) : block.text}${bracket(block.sources)}`);
        out.push("");
      }
      for (const id of chapter.cardIds || []) {
        const card = kb.cards.find((c) => c.id === id);
        out.push(`#### ${card.id}  ${card.title}${bracket(card.sources)}`);
        out.push("");
        out.push(`Question button: ${card.chip.en}`);
        out.push("");
        out.push(card.en);
        out.push("");
      }
    }
  }
  out.push("## Decisions that shape every answer");
  out.push("");
  out.push("From the handoff document. These rules describe how an answer is chosen; they are not text to read out.");
  out.push("");
  const decisions = kb.chapters.filter((c) => c.doc === "03" && /^(Conversation and retrieval decisions)$/.test(c.title));
  for (const chapter of decisions) {
    out.push(`### ${chapter.title}`);
    out.push("");
    for (const block of chapter.blocks) {
      if (block.persona || block.show === false) continue;
      if (block.type === "h2") {
        if (/source delivery/i.test(block.text)) continue;
        out.push(`#### ${block.text}`);
      } else if (block.type === "table") out.push(markdownTable(block.head, block.rows, block.rowSources));
      else out.push(`${block.text}${bracket(block.sources)}`);
      out.push("");
    }
  }
  out.push("### Worked records");
  out.push("");
  for (const record of kb.records) {
    out.push(`- **${record.id}.** ${record.text}${bracket(record.sources)}`);
  }
  out.push("");
  out.push("### Expected behaviour in the acceptance scenarios");
  out.push("");
  out.push(markdownTable(["Scenario and example input", "Expected behaviour"], kb.scenarios.map((s) => [`${s.id} ${s.input}`, s.expected]), kb.scenarios.map((s) => s.sources)));
  out.push("");
  out.push("## Source register");
  out.push("");
  out.push(kb.meta.referencesNote);
  out.push("");
  for (const s of Object.values(kb.sources)) {
    out.push(`- **${s.id}** ${s.title}. ${s.authority.en}; ${s.place ? s.place.en : s.jurisdiction}; ${s.kindLabel ? s.kindLabel.en : s.kind}${s.lang === "ar" ? "; in Arabic" : ""}. <${s.url}>`);
  }
  out.push("");
  return out.join("\n");
}

function knowledgeArabic(kb) {
  const out = [];
  out.push("# د. سلمى: المعرفة المراجَعة عن المطاعيم (بالعربية)");
  out.push("");
  out.push(`الإصدار ${kb.meta.edition}. تاريخ التحقّق من الأدلة ${kb.meta.evidenceChecked}. مسودة بانتظار مراجعة المختصين.`);
  out.push("");
  out.push("طريقة قراءة هذا الملف");
  out.push("");
  out.push("- الرموز بين الأقواس المربّعة، مثل [J01 P03]، هي أرقام المصادر. عنوان كل مصدر ورابطه في سجلّ المصادر آخر الملف.");
  out.push("- البطاقات (من R01 إلى R30 ومن A01 إلى A30) هي الإجابات العامة المراجَعة، ويُستخدم نصّها كما هو.");
  out.push("- أي جدول مواعيد مرتبط ببلد محدّد. القاعدة الأمريكية ليست قاعدة أردنية.");
  out.push("- الشرح المفصّل (الأهلية والاستثناءات والفواصل الزمنية) موجود في الملف الإنجليزي للفصول، وتُذكر المصطلحات الإنجليزية بين قوسين حيث وردت في الملفات الأصلية.");
  out.push("");
  const moduleOrder = Object.keys(kb.labels.modules || {});
  for (const info of kb.meta.documents.filter((d) => d.doc !== "03")) {
    out.push(`## بطاقات الملف ${info.doc}`);
    out.push("");
    for (const card of kb.cards.filter((c) => c.doc === info.doc)) {
      const moduleLabel = kb.labels.modules && kb.labels.modules[card.module] ? kb.labels.modules[card.module].ar : card.module;
      out.push(`### ${card.id}  ${card.chip.ar}${bracket(card.sources)}`);
      out.push("");
      out.push(`الموضوع: ${moduleLabel}${card.urgency !== "routine" ? `. الأولوية: ${kb.labels.urgency && kb.labels.urgency[card.urgency] ? kb.labels.urgency[card.urgency].ar : card.urgency}` : ""}.`);
      out.push("");
      out.push(card.ar);
      out.push("");
    }
  }
  void moduleOrder;
  out.push("## فقرات عربية وردت في الفصول");
  out.push("");
  for (const chapter of kb.chapters.filter((c) => c.doc !== "03")) {
    const arabic = chapter.blocks.filter((b) => b.type === "p" && b.lang === "ar" && !b.persona && b.show !== false);
    if (!arabic.length) continue;
    out.push(`### من فصل: ${chapter.title}`);
    out.push("");
    for (const block of arabic) {
      out.push(`${block.text}${bracket(block.sources)}`);
      out.push("");
    }
  }
  out.push("## جدول زيارات مطاعيم الأطفال في الأردن");
  out.push("");
  out.push("ترجمة أولية بانتظار المراجعة. النص المعتمد هو الجدول الإنجليزي في الملف 02.");
  out.push("");
  if (kb.schedule.caution) {
    out.push(`${kb.schedule.caution.ar}${bracket(kb.schedule.caution.sources)}`);
    out.push("");
  }
  out.push(markdownTable(["العمر أو الزيارة", "الجدول المرجعي في الأردن وما يُشرح للأسرة"], kb.schedule.visits.map((v) => [v.age.ar, v.text.ar]), kb.schedule.visits.map((v) => v.sources)));
  out.push("");
  out.push("## ممَّ يحمي كل مطعوم");
  out.push("");
  out.push("ترجمة أولية بانتظار المراجعة. حيث يوجد في الملف 02 شرح عربي قصير للمطعوم نفسه، يرد بعد الجدول بنصّه.");
  out.push("");
  out.push(markdownTable(["المطعوم", "الشرح المبسّط"], kb.schedule.vaccines.map((v) => [v.name.ar, v.text.ar]), kb.schedule.vaccines.map((v) => v.sources)));
  out.push("");
  out.push("## عبارات عربية وردت داخل النصوص الإنجليزية");
  out.push("");
  const phrases = [];
  const collect = (text, where, sources) => {
    for (const m of text.matchAll(/«([^»]+)»/g)) phrases.push({ text: m[1], where, sources });
  };
  for (const chapter of kb.chapters) {
    for (const block of chapter.blocks) {
      if (block.persona || block.show === false) continue;
      if (block.type === "p" && block.lang === "en") collect(block.text, chapter.title, block.sources);
      if (block.type === "table") block.rows.forEach((row, n) => row.forEach((c) => collect(c, chapter.title, block.rowSources[n])));
    }
  }
  const seenPhrases = new Set();
  for (const p of phrases) {
    if (seenPhrases.has(p.text)) continue;
    seenPhrases.add(p.text);
    out.push(`- «${p.text}» (${p.where})${bracket(p.sources)}`);
  }
  out.push("");
  out.push("## سجلّ المصادر");
  out.push("");
  out.push(`تاريخ الاطّلاع على المصادر في هذا الإصدار: ${kb.meta.evidenceChecked}. عناوين المصادر كما وردت في الملفات الأصلية.`);
  out.push("");
  for (const s of Object.values(kb.sources)) {
    out.push(`- **${s.id}** ${s.title}. ${s.authority.ar}، ${s.place ? s.place.ar : s.jurisdiction}، ${s.kindLabel ? s.kindLabel.ar : s.kind}${s.lang === "ar" ? "، المصدر بالعربية" : "، المصدر بالإنجليزية"}. <${s.url}>`);
  }
  out.push("");
  return out.join("\n");
}

function importReport(result) {
  const { kb, docs, warnings, neverCited, derivedMeta } = result;
  const out = [];
  out.push("# Knowledge base import report");
  out.push("");
  out.push(`Edition ${kb.meta.edition}. Evidence checked ${kb.meta.evidenceChecked}. Produced by \`npm run kb\` from the three Word files in \`kb/word/\` and the hand-written files in \`kb/authored/\`.`);
  out.push("");
  out.push("## Counts");
  out.push("");
  out.push("| Item | Count |");
  out.push("| --- | --- |");
  for (const [key, value] of Object.entries(kb.meta.counts)) out.push(`| ${key} | ${value} |`);
  out.push("");
  out.push("## Word files");
  out.push("");
  out.push("| File | Title | Chapters | Cards | Tables | References listed |");
  out.push("| --- | --- | --- | --- | --- | --- |");
  for (const d of docs) {
    const chapters = kb.chapters.filter((c) => c.doc === d.id);
    const tables = chapters.reduce((n, c) => n + c.blocks.filter((b) => b.type === "table").length, 0);
    out.push(`| ${cell(d.file)} | ${cell(d.title)} | ${chapters.length} | ${d.cards.length} | ${tables} | ${d.references.size} |`);
  }
  out.push("");
  out.push("## Chapters in reading order");
  out.push("");
  out.push("| Id | File | Title | Paragraphs | Sub-headings | Tables | Cards |");
  out.push("| --- | --- | --- | --- | --- | --- | --- |");
  for (const c of kb.chapters) {
    const count = (type) => c.blocks.filter((b) => b.type === type).length;
    out.push(`| ${c.id} | ${c.doc} | ${cell(c.title)} | ${count("p")} | ${count("h2")} | ${count("table")} | ${(c.cardIds || []).length} |`);
  }
  out.push("");
  out.push("## Tables");
  out.push("");
  out.push("| Id | Chapter | Columns | Rows (without the heading row) | First heading cell |");
  out.push("| --- | --- | --- | --- | --- |");
  for (const c of kb.chapters) {
    for (const b of c.blocks) {
      if (b.type !== "table") continue;
      out.push(`| ${b.id} | ${cell(c.title)} | ${b.head.length} | ${b.rows.length} | ${cell(b.head[0] || "")} |`);
    }
  }
  out.push("");
  out.push("## Cards");
  out.push("");
  out.push("Both languages are present for every card. The numbers are character counts of the text taken from the Word file.");
  out.push("");
  out.push("| Card | File | Title | English | Arabic | Sources | Module | Urgency |");
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const c of kb.cards) {
    out.push(`| ${c.id} | ${c.doc} | ${cell(c.title)} | ${c.en.length} | ${c.ar.length} | ${c.sources.join(" ")} | ${c.module} | ${c.urgency} |`);
  }
  out.push("");
  out.push("## Childhood schedule");
  out.push("");
  out.push(`${kb.schedule.visits.length} visits and ${kb.schedule.vaccines.length} vaccine explanations were read from file 02. The Arabic wording of both tables is a draft translation kept in \`kb/authored/schedule-ar.json\` and is flagged \`arDraft\`. ${kb.schedule.vaccines.filter((v) => v.short).length} vaccines also carry the Word file's own short Arabic explanation.`);
  out.push("");
  out.push("| Visit id | Age or visit | Sources |");
  out.push("| --- | --- | --- |");
  for (const v of kb.schedule.visits) out.push(`| ${v.id} | ${cell(v.age.en)} | ${v.sources.join(" ")} |`);
  out.push("");
  out.push("| Vaccine id | Vaccine or agent | Sources | Own Arabic paragraph |");
  out.push("| --- | --- | --- | --- |");
  for (const v of kb.schedule.vaccines) out.push(`| ${v.id} | ${cell(v.name.en)} | ${v.sources.join(" ")} | ${v.short ? "yes" : "no"} |`);
  out.push("");
  out.push("## Material from the handoff file");
  out.push("");
  out.push(`- Worked records: ${kb.records.map((r) => r.id).join(", ")}.`);
  out.push(`- Acceptance scenarios: ${kb.scenarios.length} (${kb.scenarios[0] ? kb.scenarios[0].id : ""} to ${kb.scenarios.length ? kb.scenarios[kb.scenarios.length - 1].id : ""}).`);
  out.push(`- Worked conversations: ${kb.conversations.length}, each split into turns.`);
  out.push(`- Opening lines and ${kb.delivery.length} paired source-delivery lines. These and the worked conversations were written for an earlier persona. They are stored as records with \`persona: "earlier"\`; the app's greeting and wording rule replace them, and any line with \`show: false\` is never displayed.`);
  const swaps = docs.reduce((n, d) => n + (d.productSwaps || 0), 0);
  if (swaps) out.push(`- The handoff file names the AI product ${swaps} time(s) in its subtitle, contents line and headings. Each mention is replaced by "the AI".`);
  out.push("");
  out.push("## Source register");
  out.push("");
  out.push(`${Object.keys(kb.sources).length} sources, the union of the three reference lists. Every id used in a card, paragraph or table row resolves to a title and an http(s) link. Unresolved ids: none.`);
  out.push("");
  out.push("| Id | Files | Authority | Place | Kind | Language | Title | Link |");
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const s of Object.values(kb.sources)) {
    out.push(`| ${s.id} | ${s.docs.join(" ")} | ${cell(s.authority.en)} | ${s.jurisdiction} | ${s.kind} | ${s.lang} | ${cell(s.title)} | <${s.url}> |`);
  }
  out.push("");
  out.push("## Notes");
  out.push("");
  const notes = [];
  if (neverCited.length) notes.push(`Listed in a reference list but not cited by any card, paragraph or table row: ${neverCited.join(" ")}.`);
  if (derivedMeta.length) notes.push(`Labelled by the automatic rules (no hand-written entry): ${derivedMeta.join(" ")}.`);
  for (const d of docs) for (const n of d.notes) notes.push(`${d.file}: ${n}.`);
  for (const w of warnings) notes.push(w);
  const mentions = kb.chapters.flatMap((c) => c.blocks).filter((b) => b.mentions && b.mentions.length);
  if (mentions.length) notes.push(`Paragraphs that link to a source in the running text in addition to their bracket: ${mentions.map((b) => `${b.id} (${b.mentions.join(" ")})`).join(", ")}.`);
  notes.push("Links are taken from the Word files as written. They are not opened during the import.");
  for (const n of notes) out.push(`- ${n}`);
  out.push("");
  return out.join("\n");
}

// ---------------------------------------------------------------------------------------------
// 9. Outline (a look at what the reader sees) and the command line
// ---------------------------------------------------------------------------------------------

function outline() {
  for (const fileName of readdirSync(WORD_DIR).filter((f) => /\.docx$/i.test(f)).sort()) {
    const body = readDocx(join(WORD_DIR, fileName));
    console.log(`\n=== ${fileName}: ${body.items.length} body items, ${body.linkCount} outside links`);
    body.items.forEach((item, n) => {
      if (item.kind === "table") {
        console.log(`${String(n).padStart(3)} TABLE ${item.rows.length} rows x ${item.rows[0] ? item.rows[0].cells.length : 0} cells${item.rows[0] && item.rows[0].header ? " (first row is a heading row)" : ""}`);
        item.rows.forEach((row) => console.log(`      | ${row.cells.map((c) => c.map((p) => p.text).join(" / ").slice(0, 60)).join(" | ")}`));
        return;
      }
      if (!item.text.trim()) return;
      const flags = [item.style || "body", item.bidi ? "rtl" : "", leadOf(item) ? `lead="${leadOf(item)}"` : "", item.bookmarks.length ? `mark=${item.bookmarks.join(",")}` : "", anchorIds([item]).length ? `refs=${anchorIds([item]).join(" ")}` : ""].filter(Boolean).join(" ");
      console.log(`${String(n).padStart(3)} [${flags}] ${item.text.trim().slice(0, 110)}`);
    });
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--outline")) return outline();
  const draft = args.includes("--draft");
  const result = build({ draft });
  if (result.problems.length) {
    console.error(`The import stopped: ${result.problems.length} problem(s).`);
    for (const p of result.problems) console.error(` - ${p}`);
    process.exit(1);
  }
  const { kb } = result;
  const json = JSON.stringify(kb, null, 1) + "\n";
  mkdirSync(dirname(OUT_KB), { recursive: true });
  mkdirSync(dirname(OUT_PUBLIC_JSON), { recursive: true });
  writeFileSync(OUT_KB, json);
  writeFileSync(OUT_PUBLIC_JSON, json);
  writeFileSync(
    OUT_PUBLIC_JS,
    "// Generated by `npm run kb` from the Word files in kb/word/. Do not edit by hand.\n" +
      `export const kb = ${JSON.stringify(kb, null, 1)};\n\nexport default kb;\n`
  );
  writeFileSync(OUT_MD_EN, knowledgeEnglish(kb));
  writeFileSync(OUT_MD_AR, knowledgeArabic(kb));
  writeFileSync(OUT_REPORT, importReport(result));
  const c = kb.meta.counts;
  console.log(`Knowledge base written${draft ? " (draft: authored files incomplete)" : ""}.`);
  console.log(` cards ${c.cards}, sources ${c.sources}, chapters ${c.chapters}, tables ${c.tables} (${c.tableRows} rows),`);
  console.log(` schedule visits ${c.visits}, vaccines ${c.vaccines}, scenarios ${c.scenarios}, records ${c.records}, conversations ${c.conversations}, rumour-or-fact ${c.mythfact}`);
  for (const w of result.warnings) console.log(` note: ${w}`);
  console.log(` files: kb/kb.json, public/assets/data/kb.json, public/assets/data/kb.js, kb/knowledge-en.md, kb/knowledge-ar.md, kb/import-report.md`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
