/* A Dose of Awareness: Ask Dr Omar. The visitor speaks or types a question, sees it written out, and Dr Omar answers in text and voice.
   Answers are read from the reviewed data files and only for the seasons that are open. Nothing the visitor says is stored or sent by this page. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, O = DW.omar, CO = C.omar || {};
  var L = A.L, T = A.T, qs = A.qs, qsa = A.qsa, esc = A.esc, link = A.link, store = A.store, icon = A.icon;

  DW.titles.omar = function () { return L("اسأل د. عمر", "Ask Dr Omar"); };

  /* =============================== THE DRAWING =============================== */
  var SVG = '<svg class="omar-svg" viewBox="0 0 400 440" role="img" aria-label="__LABEL__"><defs><linearGradient id="obg__U__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9E2FB"/><stop offset="1" stop-color="#52A5E5"/></linearGradient><linearGradient id="osk__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8BB96"/><stop offset=".5" stop-color="#DFAC86"/><stop offset="1" stop-color="#CE956E"/></linearGradient><linearGradient id="oct__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7EEF7"/></linearGradient><linearGradient id="ohr__U__" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B302C"/><stop offset="1" stop-color="#1C1716"/></linearGradient><clipPath id="odc__U__"><circle cx="200" cy="220" r="200"/></clipPath><clipPath id="oel__U__"><path d="M152 168C159 160.5 179 160 186 168C179 174 159 174.5 152 168Z"/></clipPath><clipPath id="oer__U__"><path d="M214 168C221 160 241 160.5 248 168C241 174.5 221 174 214 168Z"/></clipPath><clipPath id="om1__U__"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z"/></clipPath><clipPath id="om2__U__"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z"/></clipPath></defs><circle cx="200" cy="220" r="200" fill="url(#obg__U__)"/><g clip-path="url(#odc__U__)"><g class="o-body"><path d="M18 440C22 356 74 322 146 304L254 304C326 322 378 356 382 440Z" fill="url(#oct__U__)"/><path d="M158 304L200 384L242 304Z" fill="#B7D6F4"/><path d="M191 340L200 330L209 340L205 356L195 356Z" fill="#16264F"/><path d="M195 356L205 356L211 440L189 440Z" fill="#1C3266"/><path d="M146 304L124 360L164 378L186 440L52 440C56 392 80 338 146 304Z" fill="#FFFFFF"/><path d="M254 304L276 360L236 378L214 440L348 440C344 392 320 338 254 304Z" fill="#EEF3F9"/><path d="M146 304L124 360L164 378L186 440M254 304L276 360L236 378L214 440" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M156 300L176 284L200 332L174 346Z" fill="#DCEBFB"/><path d="M244 300L224 284L200 332L226 346Z" fill="#CBE2F8"/><rect x="238" y="374" width="50" height="28" rx="5" fill="#0B67B2"/><path d="M250 380c4.4 5.2 6.2 8 6.2 11.200a6.2 6.2 0 0 1-12.4 0c0-3.2 1.8-6 6.2-11.200z" fill="#fff"/><rect x="262" y="383" width="20" height="3.6" rx="1.8" fill="#fff"/><rect x="262" y="391" width="13" height="3.6" rx="1.8" fill="#9CCBF0"/><path d="M168 244L168 298C180 322 220 322 232 298L232 244Z" fill="#CE956E"/><path d="M168 262C186 288 214 288 232 262L232 244L168 244Z" fill="#B27650"/></g></g><g class="o-head"><path d="M135 178C124 132 132 86 160 66C196 44 250 52 266 96C274 120 270 152 265 178C266 152 262 130 252 116L148 116C138 130 134 152 135 178Z" fill="#1C1716"/><path d="M138 166C126 162 122 176 126 188C129 198 136 202 141 198Z" fill="#D9A27C"/><path d="M262 166C274 162 278 176 274 188C271 198 264 202 259 198Z" fill="#C0855E"/><path d="M132 174C129 180 130 188 135 192" fill="none" stroke="#B27650" stroke-width="2" stroke-linecap="round"/><path d="M268 174C271 180 270 188 265 192" fill="none" stroke="#A66C48" stroke-width="2" stroke-linecap="round"/><path d="M137 166C135 120 160 92 200 92C240 92 265 120 263 166C263 202 255 230 238 247C226 259 212 265 200 265C188 265 174 259 162 247C145 230 137 202 137 166Z" fill="url(#osk__U__)"/><ellipse cx="186" cy="130" rx="32" ry="10" fill="#F4D2B3" opacity=".4"/><path fill-rule="evenodd" fill="#2A2321" opacity=".88" d="M138 186C141 214 150 237 165 251C177 262 190 266 200 266C210 266 223 262 235 251C250 237 259 214 262 186C260 204 254 220 244 228C238 216 224 207 200 209C176 207 162 216 156 228C146 220 140 204 138 186ZM178 222C185 213 215 213 222 222C219 243 181 243 178 222Z"/><path d="M167 216C178 205 192 205.5 200 209.500C208 205.5 222 205 233 216C222 213.5 210 214 200 217C190 214 178 213.5 167 216Z" fill="#231C1B"/><path d="M137 164C132 136 132 108 146 86C158 62 190 46 224 52C252 58 268 82 268 116C268 134 266 150 263 164C262 150 259 138 254 128C251 118 247 108 240 100C226 104 206 103 190 108C172 113 158 123 150 137C144 147 140 156 137 164Z" fill="url(#ohr__U__)"/><path d="M232 96C208 80 176 84 152 106" fill="none" stroke="#5A4A43" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M240 86C214 64 178 66 154 88" fill="none" stroke="#5A4A43" stroke-width="3.5" stroke-linecap="round" opacity=".4"/><path d="M252 104C248 84 234 70 216 64" fill="none" stroke="#5A4A43" stroke-width="3" stroke-linecap="round" opacity=".35"/><g class="o-brows"><path d="M149 153C159 144 176 143 188 149L187 155.500C176 151 162 151 151 158.500Z" fill="#221C1B"/><path d="M251 153C241 144 224 143 212 149L213 155.500C224 151 238 151 249 158.500Z" fill="#221C1B"/></g><g clip-path="url(#oel__U__)"><rect x="148" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="169.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="169.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="172.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g clip-path="url(#oer__U__)"><rect x="210" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="230.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="230.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="233.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g class="o-lids"><path d="M150 168C158 157 180 156.5 188 168C180 176 158 176.5 150 168Z" fill="#DDAA84"/><path d="M212 168C220 156.5 242 157 250 168C242 176.5 220 176 212 168Z" fill="#D29B74"/><path d="M152 169.500C160 173 178 173 186 169.500M214 169.500C222 173 240 173 248 169.5" fill="none" stroke="#221C1B" stroke-width="2.6" stroke-linecap="round"/></g><path d="M150.5 168.500C158 159 179 158.5 187.5 168M212.5 168C221 158.5 242 159 249.5 168.5" fill="none" stroke="#221C1B" stroke-width="3.2" stroke-linecap="round"/><path d="M157 176.500C165 179.5 176 179.5 183 176.500M217 176.500C224 179.5 235 179.5 243 176.5" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".65"/><path d="M204 172C206 185 211 192 209 198C206 203 196 203 191 199" fill="none" stroke="#B27650" stroke-width="3" stroke-linecap="round"/><g class="o-m o-m1"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z" fill="#5A211C"/><g clip-path="url(#om1__U__)"><path d="M180 219L220 219L220 227.500C208 231 192 231 180 227.500Z" fill="#fff"/></g><path d="M180 221.500C192 227 208 227 220 221.5" fill="none" stroke="#7A3B2E" stroke-width="2.4" stroke-linecap="round"/><path d="M190 234C196 236.5 204 236.5 210 234" fill="none" stroke="#C17A66" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m0"><path d="M183 224C192 229.5 208 229.5 217 224" fill="none" stroke="#7A3B2E" stroke-width="3" stroke-linecap="round"/><path d="M191 233C197 235 203 235 209 233" fill="none" stroke="#C17A66" stroke-width="2" stroke-linecap="round"/></g><g class="o-m o-m2"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z" fill="#4A1815"/><g clip-path="url(#om2__U__)"><path d="M182 218L218 218L218 225.500C207 228.5 193 228.5 182 225.500Z" fill="#fff"/><ellipse cx="200" cy="239" rx="11" ry="6" fill="#C2665A"/></g><path d="M184 220.500C193 224 207 224 216 220.5" fill="none" stroke="#7A3B2E" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m3"><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="#4A1815"/><path d="M193 222.500C197 224.5 203 224.5 207 222.500L206 220.500C202 219.5 198 219.5 194 220.500Z" fill="#fff"/><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="none" stroke="#7A3B2E" stroke-width="2.2"/></g></g></svg>';
  DW.omarSVG = function (uid) { return SVG.split("__U__").join(uid).replace("__LABEL__", esc(T(CO.name) + L("، ", ", ") + T(CO.role))); };
  /* A real photograph or two looping videos replace the drawing when their files exist (see config.js). */
  DW.omarFigure = function (uid) {
    var h = '<div class="ofig" id="ofig-' + uid + '">' + DW.omarSVG(uid);
    if (CO.videoIdle) h += '<video class="ovid idle" src="' + esc(CO.videoIdle) + '" muted loop playsinline autoplay></video>' + (CO.videoTalk ? '<video class="ovid talk" src="' + esc(CO.videoTalk) + '" muted loop playsinline preload="auto"></video>' : "");
    else if (CO.photo) h += '<img class="ophoto" data-opt src="' + esc(CO.photo) + '" alt="">';
    return h + "</div>";
  };

  /* =============================== UNDERSTANDING =============================== */
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[ً-ٰٟـ]/g, "")
      /* Umrah keeps a spelling of its own: once the final letters are unified, "عمرة" and "عمره" (his age) would look the same. */
      .replace(/((?:^|[^ء-ي])[وبل]?(?:ال|لل))عمره(?![ء-ي])/g, "$1عمرة").replace(/عمرة/g, "عمرتت")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^ء-يa-z0-9%\s']/g, " ").replace(/\s+/g, " ").trim();
  }
  /* Every word, plus the same word without the common Arabic prefixes. wide: also without a final pronoun or plural ending. */
  function tokset(text, wide) {
    var o = {}, add = function (w) { o[w] = 1; if (wide) { var x = /^(.{3,}?)(ها|هم|كم|نا|ين|ات|ه|ي|ك)$/.exec(w); if (x) o[x[1]] = 1; } };
    text.split(" ").forEach(function (t) {
      if (!t) return; add(t);
      var m = /^(وال|بال|فال|كال|عال|لل|ال)(.{2,})$/.exec(t); if (m) add(m[2]);
      m = /^[وبلف](.{3,})$/.exec(t); if (m) { add(m[1]); var m2 = /^ال(.{2,})$/.exec(m[1]); if (m2) add(m2[1]); }
    });
    return o;
  }
  /* one word: any form of it in the question. several words: the phrase itself, also after a joining "و" */
  function hit(text, toks, kw) { if (kw.indexOf(" ") < 0) return !!toks[kw]; var t = " " + text + " "; return t.indexOf(" " + kw) >= 0 || t.indexOf(" و" + kw) >= 0; }
  function anyHit(text, toks, list) { return (list || []).some(function (k) { return hit(text, toks, k); }); }
  var IX = null;
  function index() {
    if (IX) return IX;
    var bare = function (k) { k = norm(k); return k.indexOf(" ") < 0 && k.indexOf("ال") === 0 && k.length > 4 ? k.slice(2) : k; };
    IX = { topics: {}, intents: [], personal: O.personal.map(bare), rumours: [], stop: {}, heard: (O.heard || []).map(function (h) { return { id: h.id, k: h.k.map(bare) }; }), hearsay: (O.hearsay || []).map(bare), other: (O.other || []).map(norm), voc: {} };
    Object.keys(O.topics).forEach(function (v) { IX.topics[v] = O.topics[v].map(bare); });
    O.intents.forEach(function (i) { IX.intents.push([i[0], i[1].map(bare)]); });
    var general = ["مطعوم", "لقاح", "تطعيم", "مطاعيم", "هذا", "هذه", "الذي", "التي", "vaccine", "vaccines", "that", "this", "with", "from", "have", "does"];
    general.forEach(function (w) { IX.stop[norm(w)] = 1; });
    Object.keys(IX.topics).forEach(function (v) { IX.topics[v].forEach(function (k) { k.split(" ").forEach(function (w) { IX.stop[w] = 1; }); }); });
    var byV = {};
    DW.myths.forEach(function (m) { (byV[m.v] = byV[m.v] || []).push(m); });
    O.rumours.forEach(function (r) { var m = (byV[r.v] || [])[r.i]; if (m) IX.rumours.push({ m: m, k: r.k.map(norm) }); });
    /* the telling words of each rumour, each with its other forms, so that one word is never counted twice */
    IX.claims = DW.myths.map(function (m) {
      var words = [], seen = {};
      ["ar", "en"].forEach(function (l) { norm(m.claim[l]).split(" ").forEach(function (t) {
        var forms = Object.keys(tokset(t)).filter(function (x) { return x.length >= 4 && !IX.stop[x]; }), stem = forms.slice().sort(function (a, b) { return a.length - b.length; })[0];
        if (stem && !seen[stem]) { seen[stem] = 1; words.push(forms); }
      }); });
      return { m: m, words: words, n: words.length };
    });
    /* Every word Dr Omar has met: the leaflets, the rumours, the season texts and his own word lists. A question full of other words is about something else. */
    var learn = function (x) {
      if (typeof x === "string") Object.keys(tokset(norm(x), true)).forEach(function (t) { IX.voc[t] = 1; });
      else if (x && typeof x === "object") Object.keys(x).forEach(function (k) { if (k !== "u" && k !== "s" && k !== "src") learn(x[k]); });
    };
    [DW.vaccines, DW.myths, DW.truths, DW.cases, DW.seasons, O.topics, O.intents, O.personal, O.heard, O.hearsay, O.other, O.filler, O.rumours, O.starters, O.me, general].forEach(learn);
    return IX;
  }
  /* How many words of the question are new to him. Numbers always count as known. */
  function strange(text) {
    var ix = index(), all = text.split(" ").filter(function (t) { return t; }), unk = 0;
    all.forEach(function (t) { if (/^[0-9%]+$/.test(t)) return; if (!Object.keys(tokset(t, true)).some(function (x) { return ix.voc[x]; })) unk++; });
    return { n: all.length, unk: unk, vague: unk >= 2 || (unk >= 1 && all.length <= 5) };
  }
  /* What the question itself says about the person it concerns: age, a long-term condition, pregnancy, a child at home, travel. */
  function infer(text, toks) {
    var f = {}, m, n, tens = "(?:ال)?(?:خمسين|ستين|سبعين|ثمانين|تسعين)";
    index().heard.forEach(function (h) { if (anyHit(text, toks, h.k)) f[h.id] = true; });
    if (new RegExp("(?:عمر\\S*|فوق|تجاوز\\S*)\\s+" + tens + "|" + tens + "\\s+(?:سنه|عام)").test(text) || /over (?:50|60|65|70|80|fifty|sixty|seventy|eighty)|in (?:his|her|their|my) (?:fifties|sixties|seventies|eighties|nineties)/.test(text)) f.old = true;
    m = /(?:عمر\S*|aged?)\s+(\d{1,3})(?!\s*(?:شهر|اشهر|شهور|month))|(\d{1,3})\s*(?:سنه|سنين|سنوات|عام|years?|yrs?|-year)/.exec(text);
    if (m) { n = +(m[1] || m[2]); if (n >= 50 && n < 120) f.old = true; else if (n <= 12) f.parent = true; }
    if (/\d{1,2}\s*(?:شهر|اشهر|شهور|months?)|شهرين|(?:عمر\S*)\s+(?:شهر|سنه|سنتين)(?:\s|$)/.test(text)) f.parent = true;
    return f;
  }
  function refers(text, toks) { return /(?:^| )(?:هو|هي|هاد|هاي|هذا|هذه|it|this|that|one)(?: |$)/.test(text) || ["مطعوم", "لقاح", "تطعيم", "ابره", "حقنه", "جرعه", "vaccine", "shot", "jab", "dose"].some(function (k) { return toks[k]; }); }
  function flagsOf(ctx) { var o = {}, any = false; [ctx.me, ctx.heard].forEach(function (src) { Object.keys(src || {}).forEach(function (k) { if (src[k]) { o[k] = true; any = true; } }); }); return any ? o : null; }
  function findTopics(text, toks) {
    var ix = index(), found = [], liver = false, kb = "كبدي?(?: (?:ال)?(?:وبايي|فيروسي))? ";
    if (new RegExp(kb + "(ا|الف|ايه|a)(?: |$)").test(text) || /hepatitis a(?: |$)/.test(text)) found.push("hepa");
    else if (new RegExp(kb + "(ب|بي|باء|b)(?: |$)").test(text) || /hepatitis b(?: |$)/.test(text)) found.push("hepb");
    else if (/كبد|hepatitis|liver/.test(text)) liver = true;
    A.VIDS.forEach(function (v) { if (found.indexOf(v) < 0 && (ix.topics[v] || []).some(function (k) { return hit(text, toks, k); })) found.push(v); });
    return { list: found, liver: liver && !found.some(function (v) { return v === "hepa" || v === "hepb"; }) };
  }
  function findIntent(text, toks) {
    var ix = index(), best = null, n = 0, what = 0;
    ix.intents.forEach(function (i) {
      var c = 0; i[1].forEach(function (k) { if (hit(text, toks, k)) c += k.split(" ").length; });
      if (i[0] === "what") { what = c; return; }
      if (c > n) { n = c; best = i[0]; }
    });
    return best || (what ? "what" : null);
  }
  function findRumour(text, base, wide, v, hearsay) {
    var ix = index(), ok = function (m) { return (m.v === "all" || A.isOpen(m.v)) && (!v || m.v === v || m.v === "all"); }, i, r, best = null, bs = 0;
    for (i = 0; i < ix.rumours.length; i++) { r = ix.rumours[i]; if (ok(r.m) && r.k.some(function (k) { return hit(text, wide, k); })) return { m: r.m, strong: true }; }
    ix.claims.forEach(function (c) {
      if (!ok(c.m) || c.n < 2) return;
      var n = 0; c.words.forEach(function (forms) { if (forms.some(function (t) { return base[t]; })) n++; });
      if ((n >= 3 || (n >= 2 && (hearsay || n / c.n >= 0.75))) && n > bs) { bs = n; best = c.m; }
    });
    return best ? { m: best, strong: false } : null;
  }

  /* =============================== ANSWERING =============================== */
  var VINT = ["who", "dose", "where", "safety", "preg", "after", "what", "together"];
  function say(k, map) { var t = T(O.say[k]); Object.keys(map || {}).forEach(function (x) { t = t.split("{" + x + "}").join(map[x]); }); return t; }
  function nm(v) { return L(T(v.vac), A.lc(T(v.vac))); }
  function pick(v, re) {
    var out = []; ["safety", "who", "dose", "jordan"].forEach(function (k) { T(v[k]).forEach(function (t) { if (re.test(t) && out.indexOf(t) < 0) out.push(t); }); });
    return out;
  }
  function season2() { var cs = A.currentSeason(); return cs ? cs.vaccines.map(A.vac) : []; }
  function chipsFor(v, not) {
    var q = { who: O.starters[0], dose: O.starters[1], where: O.starters[2], safety: O.starters[3], after: O.starters[4] };
    return Object.keys(q).filter(function (k) { return k !== not; }).slice(0, 4).map(function (k) { return { t: T(q[k]).split("{v}").join(nm(v)), q: T(q[k]).split("{v}").join(nm(v)), v: v.id, i: k }; });
  }
  function startChips() {
    var two = season2(), out = [];
    two.forEach(function (v) { out.push({ t: T(O.starters[0]).split("{v}").join(nm(v)), v: v.id, i: "who" }); });
    if (two[0]) { out.push({ t: T(O.starters[3]), v: two[0].id, i: "safety" }); out.push({ t: T(O.starters[2]), v: two[0].id, i: "where" }); }
    return out;
  }
  function vaccineChips(intent) {
    var cs = A.currentSeason(), open = A.openVids(), first = cs ? cs.vaccines : [];
    return first.concat(open.filter(function (x) { return first.indexOf(x) < 0; })).map(function (id) { return { t: T(A.vac(id).name), v: id, i: intent || "what" }; });
  }
  function ans(o) { o.blocks = o.blocks || []; o.chips = o.chips || []; o.refs = o.refs || []; o.crefs = o.crefs || []; return o; }

  function build(v, intent, me) {
    var a = ans({ id: v.id + "." + intent, v: v.id, intent: intent, ok: true, page: v.id, chips: chipsFor(v, intent) }), items, mine = [];
    if (intent === "who") {
      items = T(v.who).slice();
      (O.me || []).forEach(function (m) { if (me && me[m.id]) { var re = new RegExp(m.re, "i"); items.forEach(function (t) { if (re.test(t) && mine.indexOf(t) < 0) mine.push(t); }); } });
      a.lead = say("who"); a.blocks.push({ ul: items, mine: mine }); a.blocks.push({ p: say("step") + " " + T(v.cta) + "." }); a.refs = v.whoSrc;
    } else if (intent === "dose") { a.lead = say("dose"); a.blocks.push({ ul: T(v.dose).slice(0, 4) }); a.refs = v.doseSrc; }
    else if (intent === "where") { a.lead = say("where"); a.blocks.push({ ul: T(v.jordan).slice(0, 3) }); a.refs = v.jordanSrc; }
    else if (intent === "safety") { a.lead = say("safety"); a.blocks.push({ ul: T(v.safety).slice(0, 3) }); a.refs = v.safetySrc; }
    else if (intent === "preg") {
      var pre = /حمل|حامل|حوامل|pregnan/i, grp = T(v.who).filter(function (t) { return pre.test(t); });
      items = pick(v, pre).filter(function (t) { return grp.indexOf(t) < 0; });
      if (grp.length) items.push(say("priority") + " " + grp[0] + ".");
      DW.myths.forEach(function (m) { if (m.v === v.id && /حمل|حامل|حوامل|pregnan/i.test(T(m.claim)) && items.indexOf(T(m.fact)) < 0) items.push(T(m.fact)); });
      a.lead = say("preg"); if (items.length) a.blocks.push({ ul: items.slice(0, 3) }); else { a.blocks.push({ p: say("noPreg") }); a.ok = false; }
      a.refs = v.safetySrc.concat(v.whoSrc).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).slice(0, 3);
    } else if (intent === "after") {
      items = pick(v, /الأعراض الشائعة|Common effects/i);
      a.lead = say("after"); a.blocks.push({ ul: items.length ? items : T(v.safety).slice(0, 2) }); a.blocks.push({ p: say("redflags") }); a.refs = v.safetySrc;
    } else if (intent === "together") { return together(v, A.seasonOf(v.id)); }
    else { a.id = v.id + ".what"; a.intent = "what"; a.lead = say("what"); a.blocks.push({ p: T(v.intro) }); a.blocks.push({ p: say("step") + " " + T(v.cta) + "." }); a.refs = v.src.slice(0, 2); a.chips = chipsFor(v, "what"); }
    return a;
  }

  /* Two vaccines at one visit: the reviewed statements that say so, the ones naming this vaccine first. */
  function together(v, season) {
    var re = /الزيارة نفسها|الجلسة نفسها|زيارة واحدة|same visit|same session|single visit|one visit/i, lines = [], refs = [], cs = season || A.currentSeason(), pair = cs ? cs.vaccines : [];
    var about = function (t) { return v ? t.v === v.id || T(t.q).indexOf(T(v.vac)) >= 0 || T(t.q).indexOf(A.lc(T(v.vac))) >= 0 : pair.indexOf(t.v) >= 0; };
    DW.truths.forEach(function (t) { if (re.test(T(t.q)) && about(t) && (season || A.isOpen(t.v)) && lines.length < 1) { lines.push(T(t.q)); refs.push(t.s); } });
    if (v && !lines.length) pick(v, re).slice(0, 1).forEach(function (t) { lines.push(t); });
    lines.push(say("together"));
    return ans({ id: v ? v.id + ".together" : "together." + (cs ? cs.id : "all"), v: v ? v.id : null, intent: "together", ok: true, page: v ? v.id : null, lead: say("yes"), blocks: [{ ul: lines.filter(function (t, i) { return lines.indexOf(t) === i; }) }], refs: refs.concat(v ? v.doseSrc.concat(v.safetySrc) : ["jhu-pcv", "moh-pcv-25"]).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).slice(0, 3), chips: v ? chipsFor(v, "") : startChips() });
  }
  /* "Which vaccines does this person need?": the lines of each open leaflet that match what was said about the person. */
  function needAnswer(ctx, said) {
    var f = flagsOf({ me: ctx.me, heard: said }), cs = A.currentSeason(), first = cs ? cs.vaccines : [], ids = first.concat(A.openVids().filter(function (x) { return first.indexOf(x) < 0; })), a, refs = [], found = 0;
    if (!f) { ctx.pending = "need"; return ans({ id: "need.ask", intent: "need", blocks: [{ p: say("needAsk") }], chips: (O.me || []).map(function (m) { return { t: T(m.label) }; }) }); }
    ctx.pending = null;
    a = ans({ id: "need", intent: "need", ok: true, page: "checker", lead: say("need") });
    ids.forEach(function (id) {
      var v = A.vac(id), lines = [];
      (O.me || []).forEach(function (m) { if (f[m.id]) { var re = new RegExp(m.re, "i"); T(v.who).forEach(function (t) { if (re.test(t) && lines.indexOf(t) < 0) lines.push(t); }); } });
      if (!lines.length || found >= 4) return;
      found++; a.blocks.push({ p: T(v.vac) + ":", b: true }); a.blocks.push({ ul: lines.slice(0, 3) }); v.whoSrc.forEach(function (x) { if (refs.indexOf(x) < 0) refs.push(x); });
      a.chips.push({ t: T(O.starters[2]).split("{v}").join(nm(v)) + " " + L("(", "(") + T(v.name) + ")", v: id, i: "where" });
    });
    if (f.travel && !A.isOpen("mening")) { a.blocks.push({ p: say("lockedMening") }); if (refs.indexOf("ksa-1447") < 0) refs.push("ksa-1447"); found++; }
    if (!found) { a.lead = ""; a.ok = false; a.blocks.push({ p: say("needNone") }); a.chips = startChips(); return a; }
    a.blocks.push({ p: say("needEnd") }); a.refs = refs.slice(0, 4);
    return a;
  }
  function rumourChips(v) { return DW.myths.filter(function (m) { return v ? m.v === v : m.v === "all"; }).slice(0, 4).map(function (m) { return { t: T(m.claim) }; }); }

  /* The one entry point. q: the question as heard or typed. ctx: what the conversation already holds ({ v, pending, last, me, heard }). */
  DW.omarAsk = function (q, ctx) {
    ctx = ctx || {};
    var text = norm(q), base = tokset(text), toks = tokset(text, true); if (!text) return null;
    var ix = index(), intent = findIntent(text, toks), tp = findTopics(text, toks), v, a, m, q2, cs = A.currentSeason(), named, odd, said = infer(text, toks);
    if (intent === "emergency") return ans({ id: "emergency", intent: "emergency", ok: true, urgent: true, blocks: [{ p: say("emergency") }] });
    if (Object.keys(said).length) ctx.heard = said;   /* the person described most recently */
    var personal = anyHit(text, toks, ix.personal), hearsay = anyHit(text, toks, ix.hearsay);
    if (tp.liver) {
      var lv = ["hepa", "hepb"].filter(A.isOpen);
      if (lv.length === 1) tp.list.unshift(lv[0]);
      else if (lv.length === 2) { ctx.pending = intent; return ans({ id: "which.liver", intent: "which", blocks: [{ p: say("whichLiver") }], chips: lv.map(function (id) { return { t: T(A.vac(id).name), v: id, i: intent || "what" }; }) }); }
      else return ans({ id: "locked.liver", intent: "locked", ok: true, page: "year", blocks: ["hepa", "hepb"].map(function (id, k) { var s2 = A.seasonOf(id); return { p: say(k ? "locked" : "lockedAlso", { v: nm(A.vac(id)), s: T(s2.s.name), d: A.fmtDate(s2.from) }) }; }), chips: startChips() });
    }
    v = tp.list[0] || null; named = !!v;
    /* "and the other one?" turns to the season's second vaccine and keeps the question that was being asked */
    if (!v && ctx.v && cs && cs.vaccines.indexOf(ctx.v) >= 0 && anyHit(text, toks, ix.other)) { v = cs.vaccines.filter(function (x) { return x !== ctx.v; })[0] || null; named = !!v; if (!intent || intent === "what") intent = ctx.last || intent; }
    if (ctx.pending === "need" && !v && Object.keys(said).length) intent = "need";
    if (v && !intent && ctx.pending && ctx.pending !== "need") intent = ctx.pending;
    /* a vaccine named on its own, straight after another question, repeats that question for it */
    if (named && !intent && ctx.last && text.split(" ").length <= 4) intent = ctx.last;
    if (v) ctx.pending = null;
    if (intent === "need" && v) intent = "who";
    /* a follow-up keeps the vaccine in hand, unless the question describes a person and never points back to it */
    if (!v && ctx.v && intent && VINT.indexOf(intent) >= 0 && (!Object.keys(said).length || refers(text, toks))) v = ctx.v;
    m = findRumour(text, base, toks, v, hearsay);
    if (m && (m.strong || hearsay || !intent || intent === "what" || intent === "safety")) {
      m = m.m;
      if (m.v !== "all") ctx.v = m.v;
      a = ans({ id: "myth." + m.v + "." + DW.myths.filter(function (x) { return x.v === m.v; }).indexOf(m), v: m.v === "all" ? null : m.v, intent: "myth", ok: true, lead: say("myth"), blocks: [{ p: T(m.fact) }], refs: [m.s], page: "myths" });
      a.chips = m.v !== "all" ? chipsFor(A.vac(m.v), "") : startChips();
      return a;
    }
    if (intent === "identity") return ans({ id: "identity", intent: intent, ok: true, blocks: [{ p: say("identity") }], chips: startChips() });
    if (intent === "fasting") return ans({ id: "fasting", intent: intent, ok: true, blocks: [{ p: say("fasting") }], crefs: ["iftaa-21"], chips: v && A.isOpen(v) ? chipsFor(A.vac(v), "") : startChips() });
    if (!named && (intent === "thanks" || intent === "bye" || intent === "greet")) return intent === "greet" ? DW.omarHello(true) : ans({ id: intent, intent: intent, ok: true, blocks: [{ p: say(intent) }] });
    /* something heard from others that matches no reviewed rumour: offer the rumours he can answer */
    if (hearsay && (!intent || intent === "what") && (!v || A.isOpen(v))) {
      var rv = v || ctx.v || null, rc = rumourChips(rv && A.isOpen(rv) ? rv : null);
      if (rc.length) return ans({ id: "rumours." + (rv && A.isOpen(rv) ? rv : "all"), intent: "rumours", page: "myths", blocks: [{ p: rv && A.isOpen(rv) ? say("rumourList", { v: nm(A.vac(rv)) }) : say("rumourAll") }], chips: rc });
    }
    /* words he has never met and no vaccine named: do not guess */
    odd = strange(text);
    if (!named && odd.vague && intent !== "campaign" && !Object.keys(said).length) {
      if (ctx.v && A.isOpen(ctx.v) && intent && VINT.indexOf(intent) >= 0) return ans({ id: "clarify." + ctx.v, intent: "clarify", v: ctx.v, blocks: [{ p: say("clarify", { v: nm(A.vac(ctx.v)) }) }], chips: chipsFor(A.vac(ctx.v), "") });
      if (intent !== "need") return ans({ id: "unknown", intent: "unknown", blocks: [{ p: say("unknown") }], chips: startChips() });
    }
    if (intent === "need") return needAnswer(ctx, said);
    if (intent === "together" && (!v || A.isOpen(v))) { if (v) { ctx.v = v; ctx.last = intent; } return v ? build(A.vac(v), "together", {}) : together(null); }
    if (!v) {
      if (intent === "campaign") {
        return ans({ id: "campaign", intent: intent, ok: true, lead: say("campaign"), page: "year", blocks: [{ ul: A.QS.map(function (s) { return T(s.s.name) + L("، ", ": ") + s.vaccines.map(function (id) { return T(A.vac(id).name); }).join(L(" و", " and ")) + L("، ", ", ") + (A.seasonOpen(s) ? say("open") : say("opens") + " " + A.fmtDate(s.from)) + "."; }) }], chips: startChips() });
      }
      if (Object.keys(said).length && !personal && (!intent || intent === "who" || intent === "preg" || intent === "what" || intent === "dose")) return needAnswer(ctx, said);
      if (intent && VINT.indexOf(intent) >= 0) { ctx.pending = intent; return ans({ id: personal ? "which.personal" : "which", intent: "which", blocks: [{ p: (personal ? say("personalOnly") + " " : "") + say("which") }], chips: vaccineChips(intent) }); }
      if (personal) return ans({ id: "personal", intent: "personal", ok: true, blocks: [{ p: say("personalOnly") }], chips: startChips() });
      return ans({ id: "unknown", intent: "unknown", blocks: [{ p: say("unknown") }], chips: startChips() });
    }
    if (!A.isOpen(v)) {
      q2 = A.seasonOf(v);
      a = ans({ id: "locked." + v, v: null, intent: "locked", ok: true, page: "year", blocks: [{ p: say("locked", { v: nm(A.vac(v)), s: T(q2.s.name), d: A.fmtDate(q2.from) }) }], chips: startChips() });
      if (v === "mening") { a.blocks.push({ p: say("lockedMening") }); a.refs = ["ksa-1447"]; a.page = "mening"; }
      return a;
    }
    ctx.v = v;
    /* no question word, but something was said about the person: answer who it is for */
    if ((!intent || intent === "what") && Object.keys(said).length && !/^(?:شو|ما هو|ماهو|ايش|what is|tell me)/.test(text)) intent = said.preg && !said.old && !said.chronic && !said.parent ? "preg" : "who";
    if (intent === "campaign") intent = "what";
    a = build(A.vac(v), intent || "what", flagsOf(ctx) || {});
    ctx.last = a.intent;
    if (personal) a.pre = say("personal");
    return a;
  };
  DW.omarHello = function (short) {
    var two = season2(), h = new Date().getHours(), t = A.clock(), occ = "", cs = A.currentSeason(), id = (short ? "hello.short." : "hello.") + (cs ? cs.id : "all"), rec = clips && clips[A.lang()] && clips[A.lang()][id];
    (O.occasions || []).forEach(function (o) { var f = A.parseDate(o.from), e = A.parseDate(o.to); if (f && e && t >= f && t <= e) occ = T(o.say) + " "; });
    return ans({ id: id, intent: "greet", ok: true, blocks: [{ p: ((short || rec ? "" : occ + (h < 12 ? say("morning") : h >= 17 ? say("evening") : "") + " ") + say(short ? "helloShort" : "hello", { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" })).replace(/^\s+/, "") }], chips: startChips() });
  };
  /* Every fixed thing he can say, with the name its recording carries. Used by reviewers and by tools/omar-voice.mjs. */
  DW.omarLines = function () {
    var out = [], seen = {}, add = function (id, text) { text = String(text || "").replace(/\s+/g, " ").trim(); if (text && !seen[id]) { seen[id] = 1; out.push({ id: id, text: text }); } };
    A.QS.forEach(function (q) {
      var two = q.vaccines.map(A.vac), map = { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" };
      add("hello." + q.id, say("hello", map)); add("hello.short." + q.id, say("helloShort", map)); add("together." + q.id, DW.omarText(together(null, q)));
    });
    add("pre.personal", say("personal"));
    [["identity", "identity"], ["fasting", "fasting"], ["thanks", "thanks"], ["bye", "bye"], ["emergency", "emergency"], ["unknown", "unknown"], ["which", "which"], ["which.liver", "whichLiver"], ["personal", "personalOnly"], ["need.ask", "needAsk"], ["rumours.all", "rumourAll"]].forEach(function (x) { add(x[0], say(x[1])); });
    add("which.personal", say("personalOnly") + " " + say("which"));
    DW.vaccines.forEach(function (v) {
      var q = A.seasonOf(v.id), lock = q ? { v: nm(v), s: T(q.s.name), d: A.fmtDate(q.from) } : null;
      ["what", "who", "dose", "where", "safety", "preg", "after", "together"].forEach(function (i) { var a = build(v, i, {}); add(a.id, DW.omarText(a)); });
      add("clarify." + v.id, say("clarify", { v: nm(v) })); add("rumours." + v.id, say("rumourList", { v: nm(v) }));
      if (lock && q.n > 1) add("locked." + v.id, say("locked", lock) + (v.id === "mening" ? " " + say("lockedMening") : ""));
    });
    var byV = {};
    DW.myths.forEach(function (m) { byV[m.v] = byV[m.v] || 0; add("myth." + m.v + "." + byV[m.v]++, say("myth") + " " + T(m.fact)); });
    var la = A.seasonOf("hepa"), lb = A.seasonOf("hepb");
    if (la && lb) add("locked.liver", say("lockedAlso", { v: nm(A.vac("hepa")), s: T(la.s.name), d: A.fmtDate(la.from) }) + " " + say("locked", { v: nm(A.vac("hepb")), s: T(lb.s.name), d: A.fmtDate(lb.from) }));
    return out;
  };
  /* Plain text of an answer: what is spoken, copied or sent on. */
  DW.omarText = function (a) {
    var stop = function (t) { t = String(t).trim(); return /[.!?:؟،]$/.test(t) ? t : t + "."; };
    return [a.pre, a.lead].concat(a.blocks.map(function (b) { return b.p || b.ul.map(stop).join(" "); })).filter(function (x) { return x; }).join(" ").replace(/\s+/g, " ").trim();
  };
  function refsHTML(a) {
    var h = A.refs(a.refs);
    (a.crefs || []).forEach(function (id) { var s = DW.csources[id]; if (s && s.u) h += ' <a class="ref" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">[' + L("المصدر", "source") + "]</a>"; });
    return h;
  }
  function answerHTML(a, i) {
    var h = (a.pre ? "<p>" + esc(a.pre) + "</p>" : "") + (a.lead ? "<p><b>" + esc(a.lead) + "</b></p>" : "");
    a.blocks.forEach(function (b) {
      if (b.p) h += "<p>" + (b.b ? "<b>" + esc(b.p) + "</b>" : esc(b.p)) + "</p>";
      else h += '<ul class="clean">' + (b.mine || []).map(function (t) { return '<li class="mine"><b>' + esc(say("mine")) + "</b> " + esc(t) + "</li>"; }).join("") + b.ul.filter(function (t) { return (b.mine || []).indexOf(t) < 0; }).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    });
    var foot = refsHTML(a), v = a.v && A.vac(a.v);
    return '<div class="obub him' + (a.urgent ? " urgent" : "") + '"' + (v ? ' style="--deep:' + v.deep + '"' : "") + ">" + h +
      '<div class="ofoot">' + (foot ? '<span class="small">' + L("المصادر: ", "Sources: ") + foot + "</span>" : "") +
      (a.page && a.intent !== "greet" ? '<a class="small" href="' + link(a.page) + '">' + (a.page === "year" ? L("مواسم الحملة", "The seasons") : a.page === "myths" ? L("كل الإشاعات والحقائق", "All rumours and facts") : a.page === "checker" ? L("أي مطعوم أسأل عنه؟ قائمة للصيدلاني", "Which vaccines? A list for the pharmacist") : L("اقرأ النشرة كاملة", "Read the full leaflet")) + "</a>" : "") +
      '<button class="oplay" data-act="o-replay" data-i="' + i + '" aria-label="' + L("استمع إلى الإجابة", "Listen to the answer") + '">' + icon("omar") + "<span>" + L("استمع", "Listen") + "</span></button></div></div>";
  }

  /* =============================== VOICE =============================== */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false;
  var synth = window.speechSynthesis || null, muted = store.get("dw-omar-mute", false), unlocked = false, clips = null, audio = null, mouth = null, watch = null;
  var ctx = { v: null, pending: null, last: null, heard: {}, me: store.get("dw-omar-me", {}) }, talk = [], asked = 0, talkLang = "";

  function setState(s) {
    qsa(".ofig").forEach(function (f) { f.classList.remove("listening", "thinking", "speaking"); if (s !== "idle") f.classList.add(s); });
    var stage = qs("#o-stage"); if (stage) stage.setAttribute("data-state", s);
    clearInterval(mouth); mouth = null;
    qsa(".ofig").forEach(function (f) { f.removeAttribute("data-m"); });
    var vt = qs(".ovid.talk"), vi = qs(".ovid.idle");
    if (vt && vi) { if (s === "speaking") { try { vt.play(); } catch (e) {} } else { try { vt.pause(); } catch (e) {} } }
    if (s === "speaking") { var seq = [2, 1, 3, 2, 0, 1, 2, 3, 1, 0, 2, 1], k = 0; mouth = setInterval(function () { k = (k + 1 + (Math.random() < 0.25 ? 1 : 0)) % seq.length; qsa(".ofig").forEach(function (f) { f.setAttribute("data-m", seq[k]); }); }, 130); }
  }
  function status(t) { var el = qs("#o-status"); if (el) el.textContent = t || ""; }
  function voices(lang) { try { return synth.getVoices().filter(function (v) { return v.lang.replace("_", "-").toLowerCase().indexOf(lang) === 0; }); } catch (e) { return []; } }
  function pickVoice() {
    var lang = A.lang(), want = ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-GB")).toLowerCase(), list = voices(lang), male = /maged|majed|tarik|hamed|taim|omar|naayf|shakir|fahed|daniel|george|ryan|arthur|oliver|male/i;
    var by = function (f) { return list.filter(f)[0]; };
    return by(function (v) { return v.lang.replace("_", "-").toLowerCase() === want && male.test(v.name); }) || by(function (v) { return v.lang.replace("_", "-").toLowerCase() === want; }) || by(function (v) { return male.test(v.name); }) || list[0] || null;
  }
  function unlock() { if (unlocked || !synth) return; unlocked = true; try { var u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } catch (e) {} }
  function stopSpeak() {
    clearInterval(watch); watch = null;
    try { if (synth) synth.cancel(); } catch (e) {}
    if (audio) { try { audio.pause(); } catch (e) {} audio = null; }
    setState(listening ? "listening" : "idle");
  }
  function speak(a) {
    stopSpeak(); if (muted || !a) return;
    /* A recording is played only while its text still matches the reviewed text (see tools/omar-voice.mjs). */
    var lang = A.lang(), set = (clips && clips[lang]) || {}, body = DW.omarText({ lead: a.lead, blocks: a.blocks });
    var use = function (id, text) { var c = set[id]; return !c ? "" : typeof c === "string" ? c : c.src && (!c.h || c.h === fingerprint(text)) ? c.src : ""; };
    var list = (a.pre ? [use("pre.personal", a.pre)] : []).concat([use(a.id, body)]);
    if (list.every(function (x) { return x; })) {
      var k = 0, next = function () {
        if (k >= list.length) { audio = null; setState("idle"); return; }
        try { audio = new Audio(list[k++]); audio.onplay = function () { setState("speaking"); }; audio.onended = next; audio.onerror = function () { audio = null; setState("idle"); }; var pr = audio.play(); if (pr && pr.catch) pr.catch(function () { audio = null; setState("idle"); }); } catch (e) { audio = null; setState("idle"); }
      };
      next(); return;
    }
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") return;
    var voice = pickVoice();
    if (!voice && lang === "ar" && voices("ar").length === 0 && synth.getVoices().length > 0) { status(L("لا يوجد صوت عربي على هذا الجهاز، فالإجابة مكتوبة فقط.", "This device has no Arabic voice, so the answer is in writing only.")); return; }
    var parts = DW.omarText(a).replace(/([.!?\u061F:])\s+/g, "$1\n").split("\n").filter(function (x) { return x.trim(); }), n = parts.length, done = 0;
    parts.forEach(function (p, i) {
      var u = new SpeechSynthesisUtterance(p.trim()); u.lang = voice ? voice.lang : ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-GB")); if (voice) u.voice = voice; u.rate = 0.97; u.pitch = 0.9;
      if (i === 0) u.onstart = function () { setState("speaking"); };
      u.onend = u.onerror = function () { done++; if (done >= n) { clearInterval(watch); watch = null; setState("idle"); } };
      try { synth.speak(u); } catch (e) {}
    });
    var seen = false; watch = setInterval(function () { if (synth.speaking) seen = true; else if (seen) { clearInterval(watch); watch = null; setState("idle"); } }, 600);
  }
  function fingerprint(text) { var h = 0x811c9dc5, i; text = String(text || "").replace(/\s+/g, " ").trim(); for (i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul ? Math.imul(h, 0x01000193) >>> 0 : ((h * 0x01000193) >>> 0); } return ("0000000" + h.toString(16)).slice(-8); }
  function loadClips() {
    if (clips !== null || !CO.clips || !/^https?:$/.test(location.protocol)) return;
    clips = {}; fetch(CO.clips, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { clips = j || {}; }).catch(function () { clips = {}; });
  }
  DW.leave = function (p) { if (p !== "omar") { if (rec && listening) { try { rec.abort(); } catch (e) {} } listening = false; stopSpeak(); } };

  /* =============================== THE PAGE =============================== */
  function chipsHTML(list) { return (list || []).map(function (c) { return '<button class="chip" data-act="o-chip" data-v="' + esc(c.v || "") + '" data-i="' + esc(c.i || "") + '">' + esc(c.t) + "</button>"; }).join(""); }
  function logHTML() { return talk.map(function (m, i) { return m.q ? '<div class="obub me">' + esc(m.q) + "</div>" : answerHTML(m.a, i); }).join(""); }
  function paint(scroll) {
    var log = qs("#o-log"), ch = qs("#o-chips"); if (!log) return;
    log.innerHTML = logHTML();
    var last = talk.length ? talk[talk.length - 1].a : null;
    if (ch) ch.innerHTML = chipsHTML(last && last.chips && last.chips.length ? last.chips : startChips());
    qsa("#o-log img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    if (scroll && log.lastElementChild) { try { log.lastElementChild.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {} }
    var tk = qs("#o-take"); if (tk) tk.hidden = asked < 1;
  }
  function remember(q, a) {
    if (!a || !a.ok || a.intent === "greet" || a.intent === "thanks" || a.intent === "bye" || a.intent === "identity") return;
    var log = store.get("dw-omar-log", []); log.push({ t: Date.now(), q: String(q).slice(0, 140), v: a.v || "", i: a.intent, a: DW.omarText(a).slice(0, 420) }); store.set("dw-omar-log", log.slice(-8));
  }
  function respond(q, a) {
    talk.push({ q: q }); talk.push({ a: a }); asked++; if (talk.length > 24) talk = talk.slice(-24);
    remember(q, a); paint(true); speak(a);
    A.send("omar", { v: a.v || "", k: a.intent || "", ok: a.ok ? 1 : 0 });
    if (asked >= 3 && DW.kit) DW.kit.award("omar");
  }
  function submit(q) {
    q = String(q || "").trim(); if (!q) return;
    var inp = qs("#o-q"); if (inp) inp.value = "";
    status(""); setState("thinking");
    setTimeout(function () { respond(q, DW.omarAsk(q, ctx) || ans({ id: "unknown", intent: "unknown", blocks: [{ p: say("unknown") }], chips: startChips() })); }, 320);
  }
  DW.pages.omar = function () {
    var two = season2(), cs = A.currentSeason(), me = ctx.me || {};
    if (talkLang !== A.lang()) { talk = []; talkLang = A.lang(); ctx.v = null; ctx.pending = null; ctx.last = null; ctx.heard = {}; }
    if (!talk.length) talk.push({ a: DW.omarHello(false) });
    return '<section class="opage"><div class="wrap"><div class="ostage" id="o-stage" data-state="idle">' + DW.omarFigure("p") +
      '<div class="stack ometa"><div><h1>' + T(CO.name) + '</h1><span class="orole">' + T(CO.role) + "</span></div><p class=\"small\">" +
      L("شخصية افتراضية تجيب من محتوى الحملة الذي يراجعه أعضاء هيئة التدريس. إجاباته للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "A virtual character who answers from the campaign's content, which faculty review. His answers are for awareness and do not replace advice from your doctor or pharmacist.") + "</p>" +
      (cs ? '<div class="row oseason"><span class="small">' + L("موسم ", "Season: ") + "<b>" + T(cs.s.name) + "</b></span>" + two.map(function (v) { return '<a class="sticker" style="--bg:' + v.bg + '" href="' + link(v.id) + '">' + T(v.name) + "</a>"; }).join("") + "</div>" : "") +
      '<div class="row"><button class="chip" data-act="o-mute" id="o-mute" aria-pressed="' + (!muted) + '">' + (muted ? L("الصوت مغلق", "Sound off") : L("الصوت يعمل", "Sound on")) + '</button><a class="chip" id="o-take" href="' + link("feedback") + '"' + (asked < 1 ? " hidden" : "") + ">" + L("خلاصتي لآخذها معي", "My take-home summary") + "</a></div></div></div>" +
      '<div class="ome" role="group" aria-label="' + L("من يسأل؟", "Who is asking?") + '"><span class="small">' + L("ليجيبك بما يخصّك (اختياري):", "So that he answers for you (optional):") + "</span>" + (O.me || []).map(function (m) { return '<button class="chip" data-act="o-me" data-id="' + m.id + '" aria-pressed="' + (!!me[m.id]) + '">' + T(m.label) + "</button>"; }).join("") + "</div>" +
      '<div class="olog" id="o-log" aria-live="polite">' + logHTML() + '</div><div class="ochips" id="o-chips"></div>' +
      '<form class="oask" id="o-form" novalidate><button type="button" class="omic" data-act="o-mic" id="o-mic" aria-label="' + L("تكلّم", "Speak") + '">' + icon("omar") + '</button><label class="sr" for="o-q">' + L("سؤالك", "Your question") + '</label><input id="o-q" autocomplete="off" enterkeyhint="send" maxlength="240" placeholder="' + L("اضغط الميكروفون وتكلّم، أو اكتب سؤالك", "Tap the microphone and speak, or type your question") + '"><button type="submit" class="btn">' + L("اسأل", "Ask") + '</button></form><p class="small" id="o-status" role="status"></p>' +
      '<details class="ohow"><summary>' + L("كيف يعمل د. عمر؟", "How Dr Omar works") + '</summary><ul class="clean"><li>' + L("يجيب عن مطعومَي الموسم المفتوح وعن مطاعيم المواسم التي سبقته. مطاعيم المواسم القادمة تُفتح في موعدها.", "He answers on the two vaccines of the open season and on those of earlier seasons. Vaccines of coming seasons open on their dates.") + "</li><li>" +
      L("كل إجابة مأخوذة من نشرات الحملة ومعها مصدرها. ما لا يجد له جواباً موثّقاً يقول فيه: لا أعرف.", "Every answer is taken from the campaign's leaflets and carries its source. Where he has no sourced answer, he says so.") + "</li><li>" +
      L("عند الضغط على الميكروفون يحوّل متصفحك صوتك إلى نص عبر خدمة التعرّف على الكلام التابعة له. الموقع لا يسجّل صوتك ولا يرسل سؤالك إلى أي جهة، وآخر أسئلتك تبقى على جهازك فقط لتظهر في خلاصتك.", "When you tap the microphone, your browser turns your voice into text through its own speech service. The site does not record your voice or send your question anywhere, and your latest questions stay on your own device only, to appear in your summary.") + "</li><li>" +
      L("لا يعطي نصيحة لحالة بعينها. في الطوارئ اتصل على 911.", "He gives no advice on individual cases. In an emergency call 911.") + "</li></ul></details>" +
      (A.previewOn || A.review ? '<details class="ohow orev"><summary>' + L("للمراجعين: كل ما يقوله د. عمر", "For reviewers: everything Dr Omar says") + "</summary><p class=\"small\">" + L("هذه كل الإجابات الثابتة بهذه اللغة، مأخوذة من النشرات كما هي. راجعها علمياً ولغوياً، ثم نزّل الملف لتسجيلها بصوت بشري أو بخدمة صوت (انظر tools/omar-voice.mjs).", "These are all the fixed answers in this language, taken from the leaflets as they stand. Review them for content and language, then download the file to record them with a human voice or a voice service (see tools/omar-voice.mjs).") + '</p><div class="row"><button class="btn line" type="button" data-act="o-lines">' + L("اعرض النصوص", "Show the lines") + '</button>' + (A.framed ? "" : '<button class="btn line" type="button" data-act="o-dl">' + L("نزّل ملف النصوص", "Download the lines file") + "</button>") + '</div><div id="o-lines"></div></details>' : "") + "</div></section>";
  };
  DW.after.omar = function () {
    loadClips(); paint(false);
    var f = qs("#o-form"); if (f) f.addEventListener("submit", function (e) { e.preventDefault(); unlock(); submit(qs("#o-q").value); });
    qsa(".ofig img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    if (synth && synth.onvoiceschanged !== undefined) synth.onvoiceschanged = function () {};
    if (!SR) status(L("متصفحك لا يدعم التعرّف على الصوت. اكتب سؤالك، أو افتح الموقع في كروم أو سفاري.", "Your browser has no speech recognition. Type your question, or open the site in Chrome or Safari."));
    /* arriving from a leaflet: #omar?v=flu opens the conversation on that vaccine */
    var hv = /[?&]v=([a-z]+)/.exec(location.hash || ""), v0 = A.vac(DW.omarAbout || (hv && hv[1]) || "");
    DW.omarAbout = "";
    if (v0) {
      try { window.history.replaceState(null, "", location.pathname + location.search + "#omar"); } catch (e) {}
      var q0 = A.lang() === "ar" ? "احكيلي عن " + T(v0.vac) : "Tell me about the " + A.lc(T(v0.vac));
      if (A.isOpen(v0.id)) { status(""); setState("thinking"); ctx.v = v0.id; ctx.pending = null; ctx.last = "what"; setTimeout(function () { respond(q0, build(v0, "what", flagsOf(ctx) || {})); }, 260); }
      else submit(q0);
    }
  };
  DW.acts["o-chip"] = function (el) {
    unlock(); var v = el.getAttribute("data-v"), i = el.getAttribute("data-i"), t = el.textContent;
    if (v && A.isOpen(v)) { status(""); setState("thinking"); ctx.v = v; ctx.pending = null; var a = build(A.vac(v), i || "what", flagsOf(ctx) || {}); ctx.last = a.intent; setTimeout(function () { respond(t, a); }, 260); }
    else submit(t);
  };
  DW.acts["o-about"] = function (el) { DW.omarAbout = el.getAttribute("data-v") || ""; };
  DW.acts["o-lines"] = function () {
    var el = qs("#o-lines"), all = DW.omarLines(), n = 0; if (!el) return;
    all.forEach(function (x) { n += x.text.length; });
    el.innerHTML = '<p class="small"><b>' + L(all.length + " نصاً، " + n.toLocaleString("en-GB") + " حرفاً", all.length + " lines, " + n.toLocaleString("en-GB") + " characters") + "</b></p>" + all.map(function (x) { return '<div class="oline"><code dir="ltr">' + esc(x.id) + "</code><p>" + esc(x.text) + "</p></div>"; }).join("");
  };
  DW.acts["o-dl"] = function () {
    try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ lang: A.lang(), lines: DW.omarLines() }, null, 1)], { type: "application/json" })); a.download = "omar-lines-" + A.lang() + ".json"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  };
  DW.acts["o-replay"] = function (el) { unlock(); var m = talk[+el.getAttribute("data-i")]; if (m && m.a) { var was = muted; muted = false; speak(m.a); muted = was; } };
  DW.acts["o-mute"] = function (el) { muted = !muted; store.set("dw-omar-mute", muted); if (muted) stopSpeak(); el.setAttribute("aria-pressed", !muted); el.textContent = muted ? L("الصوت مغلق", "Sound off") : L("الصوت يعمل", "Sound on"); };
  DW.acts["o-me"] = function (el) { var id = el.getAttribute("data-id"); ctx.me = ctx.me || {}; ctx.me[id] = !ctx.me[id]; store.set("dw-omar-me", ctx.me); el.setAttribute("aria-pressed", !!ctx.me[id]); };
  DW.acts["o-mic"] = function () {
    unlock();
    if (listening) { try { rec.stop(); } catch (e) {} return; }
    if (!SR) { status(L("متصفحك لا يدعم التعرّف على الصوت. اكتب سؤالك، أو افتح الموقع في كروم أو سفاري.", "Your browser has no speech recognition. Type your question, or open the site in Chrome or Safari.")); var i = qs("#o-q"); if (i) i.focus(); return; }
    if (A.framed) { status(L("الميكروفون لا يعمل داخل صفحة معاينة مضمّنة. افتح الموقع على عنوانه المباشر لتسأل بصوتك، أو اكتب سؤالك هنا.", "The microphone does not work inside an embedded preview. Open the site at its own address to ask by voice, or type your question here.")); var fi = qs("#o-q"); if (fi) fi.focus(); return; }
    stopSpeak();
    var lang = A.lang(), heard = "", err = "";
    try { rec = new SR(); } catch (e) { status(L("تعذّر تشغيل الميكروفون. اكتب سؤالك.", "The microphone could not start. Type your question.")); return; }
    rec.lang = (CO.listen || {})[lang] || (lang === "ar" ? "ar-JO" : "en-GB"); rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onstart = function () { listening = true; setState("listening"); var b = qs("#o-mic"); if (b) b.classList.add("on"); status(L("أسمعك. تكلّم الآن.", "Listening. Speak now.")); };
    rec.onresult = function (e) { var t = "", i; for (i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; heard = t; var inp = qs("#o-q"); if (inp) inp.value = t; };
    rec.onerror = function (e) { err = e.error || "error"; };
    rec.onend = function () {
      listening = false; setState("idle"); var b = qs("#o-mic"); if (b) b.classList.remove("on");
      if (err === "not-allowed" || err === "service-not-allowed") status(L("لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب سؤالك.", "The microphone was not allowed. Allow it in the browser settings, or type your question."));
      else if (err === "network") status(L("خدمة التعرّف على الصوت غير متاحة الآن. اكتب سؤالك.", "The speech service is not available now. Type your question."));
      else if (!heard.trim()) status(L("لم أسمع شيئاً. اضغط الميكروفون وجرّب مرة ثانية، أو اكتب سؤالك.", "I did not hear anything. Tap the microphone and try again, or type your question."));
      else submit(heard);
    };
    try { rec.start(); } catch (e) { status(L("تعذّر تشغيل الميكروفون. اكتب سؤالك.", "The microphone could not start. Type your question.")); }
  };
  DW.omarState = function () { return { talk: talk, ctx: ctx, asked: asked }; };
})();
