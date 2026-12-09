// Dr Salma: sharing.
// What it does: share({ kind, id, title, text, brief, source, rumour, url }) passes a film, a rumour correction, a library topic, one
//   of her answers, the vaccine journey or the app itself to the person's own apps.
//   - Where the browser offers the phone's share panel (and the page is not inside another site's frame), that panel
//     opens, with the picture when the phone accepts files.
//   - Otherwise, and always inside a frame, the app's own panel opens: WhatsApp, Facebook, X and Telegram as plain
//     links that open on their own sites, "Copy the link" (with a field to copy by hand where copying is refused) and
//     "Save the picture" when there is one.
//   Every text carries the campaign's name and a link back. A rumour is never shared without its fact: the fact
//   comes first. The link is a small share page (s/<kind>-<id>.html, or s/solo/ from her own app, written by tools/build-app.mjs) on the public
//   address in config.js (siteUrl), or this page's own address when siteUrl is empty.
// What it costs: nothing. The text goes only where the person chooses. With the campaign server, one anonymous count
//   is sent once a way of sharing is chosen: "share.<kind>.<channel>" (for example "share.rumour.whatsapp"), through
//   kit.count. Never the text, the link, which item or who; the count never holds the share back.

const KINDS = ["video", "rumour", "topic", "card", "journey", "app"];
// The ways of sharing that are counted (the server accepts these names only).
const CHANNELS = ["system", "whatsapp", "facebook", "x", "telegram", "copy", "picture"];
// One anonymous count for a chosen way of sharing. It runs after the share itself and never fails loudly.
function tally(kit, kind, channel) {
  if (!kit || typeof kit.count !== "function" || !KINDS.includes(kind) || !CHANNELS.includes(channel)) return;
  const send = () => { try { kit.count("share." + kind + "." + channel); } catch (e) { /* counting is a courtesy */ } };
  try { window.setTimeout(send, 0); } catch (e) { send(); }
}
// The screen each kind opens in the app.
export function routeOf(kind, id) {
  if (kind === "video") return "video-" + id;
  if (kind === "rumour") return "rumour-" + id;
  if (kind === "topic") return "topic-" + id;
  if (kind === "card") return "card-" + id;
  if (kind === "journey") return "journey";
  return "talk";
}
// The file name of a share page, as tools/build-app.mjs writes it.
export function pageName(kind, id, lang) {
  const safeId = String(id || "").replace(/[^A-Za-z0-9_-]/g, "");
  const base = kind === "journey" || kind === "app" ? kind : kind + "-" + safeId;
  return base + (lang === "en" ? "-en" : "") + ".html";
}

// The link that is shared: the share page on the public address, or this page's own address.
export function linkFor(kind, id, lang, { siteUrl = "", alone = false } = {}) {
  const site = typeof siteUrl === "string" && /^https:\/\//i.test(siteUrl.trim()) ? siteUrl.trim().replace(/\/+$/, "") : "";
  if (site) return site + (alone ? "/s/solo/" : "/s/") + pageName(kind, id, lang); // s/solo/ opens her own app
  let here = "";
  try { here = location.protocol === "https:" || location.protocol === "http:" ? location.origin + location.pathname : ""; } catch (e) { here = ""; }
  if (!here) return "";
  const query = [];
  if (lang === "en") query.push("lang=en");
  if (alone && /\/dr-salma\//.test(here)) query.push("solo=1");
  return here + (query.length ? "?" + query.join("&") : "") + "#" + routeOf(kind, id);
}

// The first sentences of a text, at most about `max` characters (whole sentences only).
export function firstSentences(text, max = 240) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const parts = clean.match(/[^.!؟?。]+[.!؟?。]+["»”')]*\s*|[^.!؟?。]+$/g) || [clean];
  let out = "";
  for (const part of parts) {
    if (out && (out + part).length > max) break;
    out += part;
  }
  return out.trim() || clean.slice(0, max);
}

// The full text that leaves the app: the message, the name of the campaign (and of her own app), the hashtag.
// A rumour correction in words: the fact first, then what is said (never the claim without its fact).
export function rumourText(item, kit) {
  const { t } = kit;
  const fact = firstSentences(item.fact, 320);
  if (!fact) return "";
  const statement = String(item.statement || "").trim();
  if (item.verdict === "fact") return [statement ? t("share.factTrue", { s: statement }) : "", fact].filter(Boolean).join("\n");
  return [t("share.factLead") + " " + fact, statement ? t(item.verdict === "partly" ? "share.rumourLinePartly" : "share.rumourLine", { s: statement }) : ""].filter(Boolean).join("\n\n");
}

// The name of a source for a message: the publisher only (no journal or record details), in Arabic for the common
// publishers, and kept apart from the Arabic around it when it stays in Latin letters.
const AR_NAMES = [
  ["World Health Organization", "منظمة الصحة العالمية"],
  ["Centers for Disease Control", "مراكز مكافحة الأمراض والوقاية منها الأمريكية"],
  ["CDC", "مراكز مكافحة الأمراض والوقاية منها الأمريكية"],
  ["NHS", "هيئة الخدمات الصحية البريطانية"],
  ["National Health Service", "هيئة الخدمات الصحية البريطانية"],
  ["American Academy of Pediatrics", "الأكاديمية الأمريكية لطب الأطفال"],
  ["AAP", "الأكاديمية الأمريكية لطب الأطفال"],
  ["UNICEF", "اليونيسف"],
  ["American College of Obstetricians and Gynecologists", "الكلية الأمريكية لأطباء النساء والتوليد"],
  ["ACOG", "الكلية الأمريكية لأطباء النساء والتوليد"],
  ["Ministry of Health", "وزارة الصحة"]
];
export function sourceLabel(name, lang, { isolate = true } = {}) {
  const full = String(name || "").replace(/\s+/g, " ").trim();
  if (!full) return "";
  const short = full.split(/\s\(|;|, published| published in/)[0].trim() || full;
  if (lang !== "ar" || /[\u0600-\u06FF]/.test(short)) return short;
  const known = AR_NAMES.find(([en]) => short === en || short.startsWith(en + " ") || short.startsWith(en + ","));
  if (known) return known[1];
  return isolate ? "\u2068" + short + "\u2069" : short;
}

export function composeText(payload, kit) {
  const { t, L, config } = kit;
  const lines = [];
  if (payload.rumour) lines.push(rumourText(payload.rumour, kit));
  else if (payload.text) lines.push(payload.brief ? firstSentences(payload.text) : String(payload.text).trim());
  if (payload.source) lines.push(t("share.source", { who: sourceLabel(payload.source, kit.lang) }));
  const app = config.appName && kit.alone ? L(config.appName) : "";
  lines.push(app ? t("share.signApp", { app, campaign: L(config.campaign) }) : t("share.sign", { campaign: L(config.campaign) }));
  const tag = config.share && typeof config.share.hashtag === "string" ? config.share.hashtag.replace(/^#/, "").trim() : "";
  if (tag) lines.push("#" + tag.replace(/\s+/g, "_"));
  return lines.filter(Boolean).join("\n\n");
}

/* ───────────── the rumour picture: 1080 x 1350, drawn on the device ───────────── */

function wrap(c, text, width) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (c.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Draws the card and resolves with a PNG file (or null where the browser cannot draw it).
export function rumourPicture(item, kit) {
  return new Promise((resolve) => {
    try {
      const { t, L, config } = kit;
      const lang = kit.lang;
      const rtl = lang === "ar";
      const W = 1080, H = 1350, pad = 84;
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const c = canvas.getContext("2d");
      if (!c) { resolve(null); return; }
      const font = (weight, size) => `${weight} ${size}px Alexandria, "Segoe UI", Tahoma, sans-serif`;
      c.direction = rtl ? "rtl" : "ltr";
      c.textAlign = rtl ? "right" : "left";
      c.textBaseline = "alphabetic";
      const x0 = rtl ? W - pad : pad;
      const width = W - pad * 2;
      // the wall and the card
      c.fillStyle = "#F6EFE6"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#FFFDF9";
      const r = 36, cx = 48, cy = 48, cw = W - 96, ch = H - 96;
      c.beginPath(); c.moveTo(cx + r, cy); c.arcTo(cx + cw, cy, cx + cw, cy + ch, r); c.arcTo(cx + cw, cy + ch, cx, cy + ch, r); c.arcTo(cx, cy + ch, cx, cy, r); c.arcTo(cx, cy, cx + cw, cy, r); c.closePath(); c.fill();
      c.fillStyle = "#0A5F67"; c.fillRect(cx, cy, cw, 22);
      // the fact's size first, so that a short text sits in the middle of the card rather than at its top
      let size = 52;
      let lines;
      for (;;) {
        c.font = font(600, size);
        lines = wrap(c, item.fact, width);
        if (lines.length * size * 1.55 <= 560 || size <= 34) break;
        size -= 3;
      }
      c.font = font(400, 34);
      const saidLines = item.statement && item.verdict !== "fact" ? Math.min(3, wrap(c, "«" + item.statement + "»", width).length) : 0;
      const tall = 144 + Math.min(12, lines.length) * size * 1.55 + (saidLines ? 70 + saidLines * 52 : 0) + (item.source ? 128 : 0);
      let y = 190 + Math.max(0, Math.min(260, (1100 - tall) / 2));
      // "Fact", large
      c.fillStyle = "#0A7F63";
      c.font = font(800, 104);
      c.fillText(t("share.pic.fact"), x0, y);
      y += 40;
      c.fillStyle = "#16264F";
      c.font = font(600, size);
      for (const line of lines.slice(0, 12)) { y += size * 1.55; c.fillText(line, x0, y); }
      // the rumour, small, with a warning mark ("partly true" in amber)
      if (item.statement && item.verdict !== "fact") {
        y += 70;
        const partly = item.verdict === "partly";
        c.fillStyle = partly ? "#8A5200" : "#C22D38";
        c.font = font(700, 36);
        c.fillText("⚠ " + t(partly ? "share.pic.partly" : "share.pic.rumour"), x0, y);
        c.fillStyle = "#51607F";
        c.font = font(400, 34);
        for (const line of wrap(c, (rtl ? "«" : "“") + item.statement + (rtl ? "»" : "”"), width).slice(0, 3)) { y += 52; c.fillText(line, x0, y); }
      }
      // the source, just under the text
      c.fillStyle = "#16264F";
      c.font = font(500, 30);
      if (item.source) {
        const src = wrap(c, t("share.pic.source", { who: sourceLabel(item.source, lang, { isolate: false }) }), width).slice(0, 2);
        let sy = Math.min(y + 84, H - 230 - (src.length - 1) * 44);
        c.fillStyle = "#E3D6C6"; c.fillRect(rtl ? x0 - 120 : x0, sy - 54, 120, 4);
        c.fillStyle = "#16264F";
        for (const line of src) { c.fillText(line, x0, sy); sy += 44; }
      }
      c.fillStyle = "#0A5F67"; c.fillRect(cx, H - 170, cw, 122);
      c.fillStyle = "#FFFFFF";
      c.font = font(700, 40);
      const app = config.appName && kit.alone ? L(config.appName) + " · " : "";
      c.fillText(app + L(config.salma.name), x0, H - 112);
      c.font = font(400, 28);
      c.fillText(t("share.sign", { campaign: L(config.campaign) }), x0, H - 70);
      if (typeof canvas.toBlob !== "function") { resolve(null); return; }
      canvas.toBlob((blob) => {
        if (!blob) { resolve(null); return; }
        try { resolve(new File([blob], "dr-salma-" + String(item.id || "fact").replace(/[^A-Za-z0-9-]/g, "") + ".png", { type: "image/png" })); }
        catch (e) { resolve(null); }
      }, "image/png");
    } catch (e) { resolve(null); }
  });
}

/* ───────────── the app's own panel ───────────── */

function ownSheet(payload, text, link, picture, kit) {
  const { el, t } = kit;
  const full = link ? text + "\n" + link : text;
  const enc = encodeURIComponent;
  const targets = [
    { id: "whatsapp", label: "WhatsApp", href: "https://wa.me/?text=" + enc(full) },
    link ? { id: "facebook", label: "Facebook", href: "https://www.facebook.com/sharer/sharer.php?u=" + enc(link) } : null,
    { id: "x", label: "X", href: "https://x.com/intent/post?text=" + enc(text) + (link ? "&url=" + enc(link) : "") },
    { id: "telegram", label: "Telegram", href: link ? "https://t.me/share/url?url=" + enc(link) + "&text=" + enc(text) : "https://t.me/share/url?url=" + enc(text) }
  ].filter(Boolean);
  const framed = !!(kit.env && kit.env.inFrame);
  const copyBox = el("div", { class: "share__copybox", hidden: true });
  const status = el("p", { class: "share__status", role: "status" });
  let opened = null;
  function manual() {
    const field = el("input", { class: "share__field", type: "text", readonly: true, dir: "ltr", "aria-label": t("share.copyManual") });
    field.value = link || full;
    copyBox.replaceChildren(el("label", { class: "label", text: t("share.copyManual") }), field);
    copyBox.hidden = false;
    try { field.focus(); field.select(); } catch (e) { /* the text is on the page either way */ }
  }
  // Inside a frame that may not open new windows, a site link would do nothing: the whole message is offered to copy.
  function blocked(site) {
    const field = el("textarea", { class: "share__field share__field--all", readonly: true, dir: "auto", rows: "5", "aria-label": t("share.copyAll") });
    field.value = full;
    copyBox.replaceChildren(el("label", { class: "label", text: t("share.blocked", { site }) }), field);
    copyBox.hidden = false;
    copyBox.dataset.blocked = "true";
    kit.announce(t("share.blocked", { site }));
    try { field.focus(); field.select(); } catch (e) { /* the text is on the page either way */ }
  }
  function openOutside(event, item) {
    tally(kit, payload.kind, item.id);
    if (!framed) return; // a plain link does the work
    event.preventDefault();
    let opened = null;
    try { opened = window.open(item.href, "_blank"); } catch (e) { opened = null; }
    if (!opened) blocked(item.label);
  }
  function copy() {
    tally(kit, payload.kind, "copy");
    const value = link || full;
    let attempt = null;
    try { if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") attempt = navigator.clipboard.writeText(value); } catch (e) { attempt = null; }
    if (!attempt || typeof attempt.then !== "function") { manual(); return; }
    attempt.then(() => { status.textContent = t("share.copied"); kit.announce(t("share.copied")); }).catch(manual);
  }
  const grid = el("div", { class: "share__grid" },
    targets.map((item) => el("a", { class: "share__btn", href: item.href, target: "_blank", rel: "noopener noreferrer", dataset: { channel: item.id }, onClick: (event) => openOutside(event, item) },
      el("span", { class: "share__logo", dataset: { channel: item.id }, "aria-hidden": "true", text: item.label.slice(0, 1) }), el("span", { text: item.label }))),
    el("button", { class: "share__btn", type: "button", dataset: { channel: "copy" }, onClick: copy },
      el("span", { class: "share__logo", dataset: { channel: "copy" }, "aria-hidden": "true" }, kit.icon("link")), el("span", { text: t("share.copy") })));
  const body = [
    el("p", { class: "share__preview", dir: "auto", text: full }),
    grid,
    copyBox,
    status
  ];
  if (picture) {
    let url = "";
    try { url = URL.createObjectURL(picture); } catch (e) { url = ""; }
    if (url) {
      body.push(el("div", { class: "share__pic" },
        el("img", { src: url, alt: t("share.picAlt"), width: "216", height: "270" }),
        el("div", { class: "stack" },
          // inside a frame a download is refused: pressing and holding the picture is the way
          framed ? null : el("a", { class: "btn btn--primary", href: url, download: picture.name, dataset: { act: "save-picture" }, onClick: () => tally(kit, payload.kind, "picture") }, kit.icon("download"), t("share.save")),
          el("p", { class: "label", text: t(framed ? "share.saveHold" : "share.saveHint") }))));
    }
  }
  body.push(el("p", { class: "label share__note", text: t("share.note") }));
  opened = kit.sheet({ title: t("share.title"), body, name: "share" });
  return opened;
}

// Shares a payload. Resolves with "system", "sheet" or "" (nothing to share).
export async function share(payload, kit) {
  if (!payload || !KINDS.includes(payload.kind)) return "";
  const lang = kit.lang;
  const link = payload.url !== undefined ? payload.url : linkFor(payload.kind, payload.id, lang, { siteUrl: kit.config.siteUrl, alone: kit.alone });
  const text = composeText(payload, kit);
  const framed = !!(kit.env && kit.env.inFrame);
  const canSystem = !framed && typeof navigator.share === "function";
  if (payload.rumour && !String(payload.rumour.fact || "").trim()) return ""; // a rumour never leaves without its fact
  let picture = null;
  if (payload.rumour && payload.picture !== false) picture = await rumourPicture({ ...payload.rumour, id: payload.id, source: payload.source || payload.rumour.source || "" }, kit);
  if (canSystem) {
    const data = { title: payload.title || "", text, url: link || undefined };
    if (!link) delete data.url;
    try {
      if (picture && typeof navigator.canShare === "function" && navigator.canShare({ files: [picture] })) data.files = [picture];
    } catch (e) { /* the text goes without the picture */ }
    try {
      await navigator.share(data);
      tally(kit, payload.kind, "system");
      return "system";
    } catch (error) {
      if (error && error.name === "AbortError") return "system"; // the person closed the panel
      // refused here: the app's own panel takes over
    }
  }
  ownSheet(payload, text, link, picture, kit);
  return "sheet";
}
