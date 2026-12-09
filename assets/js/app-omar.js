/* A Dose of Awareness: Dr Omar, the campaign's one virtual character. The visitor talks with him or types, and every word is written out.
   This file holds the reviewed answers kept on the device, the summary to take away, and the page itself. Reviewed answers are read from
   the data files and only for the seasons that are open. The live conversation is in app-live.js: nothing reaches it before the visitor agrees. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, O = DW.omar, CO = C.omar || {};
  var L = A.L, T = A.T, qs = A.qs, qsa = A.qsa, esc = A.esc, link = A.link, store = A.store, icon = A.icon;

  DW.titles.omar = function () { return L("اسأل د. عمر", "Ask Dr Omar"); };

  /* =============================== THE DRAWING =============================== */
  var SVG = '<svg class="omar-svg" viewBox="0 0 400 440" role="img" aria-label="__LABEL__"><defs><linearGradient id="obg__U__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9E2FB"/><stop offset="1" stop-color="#52A5E5"/></linearGradient><linearGradient id="osk__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8BB96"/><stop offset=".5" stop-color="#DFAC86"/><stop offset="1" stop-color="#CE956E"/></linearGradient><linearGradient id="oct__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7EEF7"/></linearGradient><linearGradient id="ohr__U__" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B302C"/><stop offset="1" stop-color="#1C1716"/></linearGradient><clipPath id="odc__U__"><circle cx="200" cy="220" r="200"/></clipPath><clipPath id="oel__U__"><path d="M152 168C159 160.5 179 160 186 168C179 174 159 174.5 152 168Z"/></clipPath><clipPath id="oer__U__"><path d="M214 168C221 160 241 160.5 248 168C241 174.5 221 174 214 168Z"/></clipPath><clipPath id="om1__U__"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z"/></clipPath><clipPath id="om2__U__"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z"/></clipPath></defs><circle cx="200" cy="220" r="200" fill="url(#obg__U__)"/><g clip-path="url(#odc__U__)"><g class="o-body"><path d="M18 440C22 356 74 322 146 304L254 304C326 322 378 356 382 440Z" fill="url(#oct__U__)"/><path d="M158 304L200 384L242 304Z" fill="#B7D6F4"/><path d="M191 340L200 330L209 340L205 356L195 356Z" fill="#16264F"/><path d="M195 356L205 356L211 440L189 440Z" fill="#1C3266"/><path d="M146 304L124 360L164 378L186 440L52 440C56 392 80 338 146 304Z" fill="#FFFFFF"/><path d="M254 304L276 360L236 378L214 440L348 440C344 392 320 338 254 304Z" fill="#EEF3F9"/><path d="M146 304L124 360L164 378L186 440M254 304L276 360L236 378L214 440" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M156 300L176 284L200 332L174 346Z" fill="#DCEBFB"/><path d="M244 300L224 284L200 332L226 346Z" fill="#CBE2F8"/><rect x="238" y="374" width="50" height="28" rx="5" fill="#0B67B2"/><path d="M250 380c4.4 5.2 6.2 8 6.2 11.200a6.2 6.2 0 0 1-12.4 0c0-3.2 1.8-6 6.2-11.200z" fill="#fff"/><rect x="262" y="383" width="20" height="3.6" rx="1.8" fill="#fff"/><rect x="262" y="391" width="13" height="3.6" rx="1.8" fill="#9CCBF0"/><path d="M168 244L168 298C180 322 220 322 232 298L232 244Z" fill="#CE956E"/><path d="M168 262C186 288 214 288 232 262L232 244L168 244Z" fill="#B27650"/></g></g><g class="o-head"><path d="M135 178C124 132 132 86 160 66C196 44 250 52 266 96C274 120 270 152 265 178C266 152 262 130 252 116L148 116C138 130 134 152 135 178Z" fill="#1C1716"/><path d="M138 166C126 162 122 176 126 188C129 198 136 202 141 198Z" fill="#D9A27C"/><path d="M262 166C274 162 278 176 274 188C271 198 264 202 259 198Z" fill="#C0855E"/><path d="M132 174C129 180 130 188 135 192" fill="none" stroke="#B27650" stroke-width="2" stroke-linecap="round"/><path d="M268 174C271 180 270 188 265 192" fill="none" stroke="#A66C48" stroke-width="2" stroke-linecap="round"/><path d="M137 166C135 120 160 92 200 92C240 92 265 120 263 166C263 202 255 230 238 247C226 259 212 265 200 265C188 265 174 259 162 247C145 230 137 202 137 166Z" fill="url(#osk__U__)"/><ellipse cx="186" cy="130" rx="32" ry="10" fill="#F4D2B3" opacity=".4"/><path fill-rule="evenodd" fill="#2A2321" opacity=".88" d="M138 186C141 214 150 237 165 251C177 262 190 266 200 266C210 266 223 262 235 251C250 237 259 214 262 186C260 204 254 220 244 228C238 216 224 207 200 209C176 207 162 216 156 228C146 220 140 204 138 186ZM178 222C185 213 215 213 222 222C219 243 181 243 178 222Z"/><path d="M167 216C178 205 192 205.5 200 209.500C208 205.5 222 205 233 216C222 213.5 210 214 200 217C190 214 178 213.5 167 216Z" fill="#231C1B"/><path d="M137 164C132 136 132 108 146 86C158 62 190 46 224 52C252 58 268 82 268 116C268 134 266 150 263 164C262 150 259 138 254 128C251 118 247 108 240 100C226 104 206 103 190 108C172 113 158 123 150 137C144 147 140 156 137 164Z" fill="url(#ohr__U__)"/><path d="M232 96C208 80 176 84 152 106" fill="none" stroke="#5A4A43" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M240 86C214 64 178 66 154 88" fill="none" stroke="#5A4A43" stroke-width="3.5" stroke-linecap="round" opacity=".4"/><path d="M252 104C248 84 234 70 216 64" fill="none" stroke="#5A4A43" stroke-width="3" stroke-linecap="round" opacity=".35"/><g class="o-brows"><path d="M149 153C159 144 176 143 188 149L187 155.500C176 151 162 151 151 158.500Z" fill="#221C1B"/><path d="M251 153C241 144 224 143 212 149L213 155.500C224 151 238 151 249 158.500Z" fill="#221C1B"/></g><g clip-path="url(#oel__U__)"><rect x="148" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="169.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="169.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="172.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g clip-path="url(#oer__U__)"><rect x="210" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="230.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="230.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="233.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g class="o-lids"><path d="M150 168C158 157 180 156.5 188 168C180 176 158 176.5 150 168Z" fill="#DDAA84"/><path d="M212 168C220 156.5 242 157 250 168C242 176.5 220 176 212 168Z" fill="#D29B74"/><path d="M152 169.500C160 173 178 173 186 169.500M214 169.500C222 173 240 173 248 169.5" fill="none" stroke="#221C1B" stroke-width="2.6" stroke-linecap="round"/></g><path d="M150.5 168.500C158 159 179 158.5 187.5 168M212.5 168C221 158.5 242 159 249.5 168.5" fill="none" stroke="#221C1B" stroke-width="3.2" stroke-linecap="round"/><path d="M157 176.500C165 179.5 176 179.5 183 176.500M217 176.500C224 179.5 235 179.5 243 176.5" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".65"/><path d="M204 172C206 185 211 192 209 198C206 203 196 203 191 199" fill="none" stroke="#B27650" stroke-width="3" stroke-linecap="round"/><g class="o-m o-m1"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z" fill="#5A211C"/><g clip-path="url(#om1__U__)"><path d="M180 219L220 219L220 227.500C208 231 192 231 180 227.500Z" fill="#fff"/></g><path d="M180 221.500C192 227 208 227 220 221.5" fill="none" stroke="#7A3B2E" stroke-width="2.4" stroke-linecap="round"/><path d="M190 234C196 236.5 204 236.5 210 234" fill="none" stroke="#C17A66" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m0"><path d="M183 224C192 229.5 208 229.5 217 224" fill="none" stroke="#7A3B2E" stroke-width="3" stroke-linecap="round"/><path d="M191 233C197 235 203 235 209 233" fill="none" stroke="#C17A66" stroke-width="2" stroke-linecap="round"/></g><g class="o-m o-m2"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z" fill="#4A1815"/><g clip-path="url(#om2__U__)"><path d="M182 218L218 218L218 225.500C207 228.5 193 228.5 182 225.500Z" fill="#fff"/><ellipse cx="200" cy="239" rx="11" ry="6" fill="#C2665A"/></g><path d="M184 220.500C193 224 207 224 216 220.5" fill="none" stroke="#7A3B2E" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m3"><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="#4A1815"/><path d="M193 222.500C197 224.5 203 224.5 207 222.500L206 220.500C202 219.5 198 219.5 194 220.500Z" fill="#fff"/><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="none" stroke="#7A3B2E" stroke-width="2.2"/></g></g><g clip-path="url(#odc__U__)" class="o-hands"><g class="o-hand o-hand-e"><g transform="translate(84 348) rotate(-30)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-w"><g transform="translate(326 336) rotate(9)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-p"><g transform="translate(326 340) rotate(5)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-25 -2Q-29 -28 -24.5 -50L24 -50Q28.5 -28 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-112" width="12" height="70" rx="6" fill="#E4B48F"/><rect x="-11.5" y="-62" width="36.5" height="24" rx="10" fill="#D9A27C"/><path d="M0.5 -60L0.5 -42M12.5 -60L12.5 -42" stroke="#B27650" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><rect x="-20" y="-41" width="34" height="13" rx="6.5" transform="rotate(-10 -3 -34)" fill="#E1B08A" stroke="#C99670" stroke-width="1"/></g></g></g></svg>';
  DW.omarSVG = function (uid) { return SVG.split("__U__").join(uid).replace("__LABEL__", esc(T(CO.name) + L("، ", ", ") + T(CO.role))); };
  /* A real photograph or two looping videos replace the picture when their files exist (see config.js). */
  /* Every place shows a still picture of his figure, made by tools/make-portrait.mjs: his stage (uid "p") as the instant
     placeholder until the figure itself takes its place (see HIS FIGURE below), and as the fallback when the figure cannot
     come; the small places beside the subtitles (uid "c") and on the home page (uid "h") keep it. The older inline drawing
     (DW.omarSVG) is no longer shown by this page. */
  DW.omarStill = function (sizes, first) {
    var alt = esc(T(CO.name) + L("، ", ", ") + T(CO.role));
    return '<picture class="ostill"><source type="image/webp" srcset="assets/img/dr-omar.webp 512w, assets/img/dr-omar@2x.webp 1024w" sizes="' + sizes + '"><img src="assets/img/dr-omar.png" srcset="assets/img/dr-omar.png 512w, assets/img/dr-omar@2x.png 1024w" sizes="' + sizes + '" width="512" height="512" alt="' + alt + '"' + (first ? ' fetchpriority="high"' : ' decoding="async"') + "></picture>";
  };
  DW.omarFigure = function (uid) {
    /* the sizes follow the picture as drawn (it is shown a little larger than its box, so that its disc fills the box) */
    var h = '<div class="ofig ofig-still" id="ofig-' + uid + '">' + DW.omarStill(uid === "c" ? "99px" : "min(240px, 60vw)", uid === "p");
    if (CO.videoIdle) h += '<video class="ovid idle" src="' + esc(CO.videoIdle) + '" muted loop playsinline autoplay></video>' + (CO.videoTalk ? '<video class="ovid talk" src="' + esc(CO.videoTalk) + '" muted loop playsinline preload="auto"></video>' : "");
    else if (CO.photo) h += '<img class="ophoto" data-opt src="' + esc(CO.photo) + '" alt="">';
    return h + "</div>";
  };

  /* =============================== HIS FIGURE =============================== */
  /* Once the page has been painted, his figure from the shared avatar module (assets/js/omar-figure.js, character "omar")
     fades in over his still picture on his stage, in the same box: 3D when he first appears on a device that can draw it, then 2D,
     as config.omar.avatar says. A real photograph or looping videos set in config.js win over it. When the module cannot be
     loaded, or takes longer than a few seconds, the still picture simply stays; a browser without modules never asks for it. */
  var FIG_WAIT = 5000, figLoad = "", figUntil = 0;
  function fig(name, x, y) { var f = DW.omarFig; if (f && f.on && typeof f[name] === "function") { try { f[name](x, y); } catch (e) {} } }
  function figLabel() { return T(CO.name) + L("، ", ", ") + T(CO.role) + L(". اضغط عليه ليتفاعل معك.", ". Press him and he responds."); }
  function figure() {
    var slot = qs("#ofig-p"), photo = slot && qs("img.ophoto", slot), box = qs("#o-q");
    if (!slot || CO.videoIdle || figLoad === "failed") return;
    /* the visitor is about to type: he takes his light 2D form at once, so that nothing holds up the keys */
    if (box) box.addEventListener("focus", function () { fig("busy"); });
    /* the photograph is shown when its file exists: the figure comes only once it is known to be missing */
    if (photo) { if (!photo.complete) { photo.addEventListener("error", function () { setTimeout(figure, 0); }); return; } if (photo.naturalWidth) return; }
    var go = function () {
      var at = qs("#ofig-p"); if (!at || !DW.omarFig || A.route() !== "omar") return;
      DW.omarFig.mount(at, { lang: A.lang(), label: figLabel(), state: state, quiet: asked > 0 || document.activeElement === qs("#o-q"), until: figUntil });
    };
    if (DW.omarFig) { go(); return; }
    if (figLoad) return;
    figLoad = "loading"; figUntil = Date.now() + FIG_WAIT;
    var s = document.createElement("script");
    s.type = "module"; s.src = "assets/js/omar-figure.js";
    s.onload = function () { if (Date.now() > figUntil) { figLoad = "failed"; return; } figLoad = "ready"; go(); };
    s.onerror = function () { figLoad = "failed"; };
    document.head.appendChild(s);
  }
  /* not before the page has been painted and loaded, and then in a quiet moment, so that it never holds up the first questions */
  function figureLater() {
    var idle = function () { if (window.requestIdleCallback) window.requestIdleCallback(figure, { timeout: 1200 }); else setTimeout(figure, 60); };
    var run = function () { if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true }); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(run); }); else run();
  }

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
    IX = { topics: {}, intents: [], personal: O.personal.map(bare), rumours: [], stop: {}, heard: (O.heard || []).map(function (h) { return { id: h.id, k: h.k.map(bare) }; }), hearsay: (O.hearsay || []).map(bare), other: (O.other || []).map(norm), people: (O.people || []).map(norm), voc: {}, gloss: (O.glossary || []).map(function (g) { return { g: g, k: g.w.map(norm) }; }) };
    Object.keys(O.topics).forEach(function (v) { IX.topics[v] = O.topics[v].map(bare); });
    O.intents.forEach(function (i) { IX.intents.push([i[0], i[1].map(bare)]); });
    var general = ["مطعوم", "لقاح", "لقاحات", "تطعيم", "تطعيمه", "مطاعيم", "طعم", "طعوم", "ابره", "حقنه", "هذا", "هذه", "الذي", "التي", "vaccine", "vaccines", "vaccination", "shot", "jab", "that", "this", "with", "from", "have", "does"];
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
      else if (x && typeof x === "object") Object.keys(x).forEach(function (k) { if (k !== "u" && k !== "s" && k !== "src" && k !== "re") learn(x[k]); });
    };
    [DW.vaccines, DW.myths, DW.truths, DW.cases, DW.seasons, O.topics, O.intents, O.personal, O.heard, O.hearsay, O.other, O.people, O.filler, O.rumours, O.starters, O.me, O.glossary, O.say, general].forEach(learn);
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
  function refers(text, toks) { return /(?:^| )(?:هو|هي|هاد|هاي|هذا|هذه|it|this|that|one)(?: |$)/.test(text) || ["مطعوم", "لقاح", "تطعيم", "طعم", "ابره", "حقنه", "جرعه", "vaccine", "shot", "jab", "dose"].some(function (k) { return toks[k]; }); }
  /* Two spellings of one word: a letter added, dropped or changed, as speech recognition and quick typing often do. */
  function near(a, b) {
    var la = a.length, lb = b.length, max = Math.max(la, lb) >= 8 ? 2 : 1, i, j, prev, cur, tmp;
    if (Math.abs(la - lb) > max || Math.min(la, lb) < 5) return false;
    prev = []; for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) { cur = [i]; for (j = 1; j <= lb; j++) { tmp = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); cur[j] = tmp; } prev = cur; }
    return prev[lb] <= max;
  }
  function flagsOf(ctx) { var o = {}, any = false; [ctx.me, ctx.heard].forEach(function (src) { Object.keys(src || {}).forEach(function (k) { if (src[k]) { o[k] = true; any = true; } }); }); return any ? o : null; }
  function findTopics(text, toks) {
    var ix = index(), found = [], liver = false, kb = "كبدي?(?: (?:ال)?(?:وبايي|فيروسي))? ";
    if (new RegExp(kb + "(ا|الف|ايه|a)(?: |$)").test(text) || /hepatitis a(?: |$)/.test(text)) found.push("hepa");
    else if (new RegExp(kb + "(ب|بي|باء|b)(?: |$)").test(text) || /hepatitis b(?: |$)/.test(text)) found.push("hepb");
    else if (/كبد|hepatitis|liver/.test(text)) liver = true;
    A.VIDS.forEach(function (v) { if (found.indexOf(v) < 0 && (ix.topics[v] || []).some(function (k) { return hit(text, toks, k); })) found.push(v); });
    /* no vaccine named outright: a word he does not know may be a vaccine's name misheard or mistyped */
    if (!found.length && !liver) {
      var odd = Object.keys(toks).filter(function (t) { return t.length >= 5 && !ix.voc[t]; });
      if (odd.length) A.VIDS.forEach(function (v) { if (found.indexOf(v) < 0 && (ix.topics[v] || []).some(function (k) { return k.indexOf(" ") < 0 && odd.some(function (t) { return near(t, k); }); })) found.push(v); });
    }
    return { list: found, liver: liver && !found.some(function (v) { return v === "hepa" || v === "hepb"; }) };
  }
  /* A danger sign told as happening now wins over every other intent, in both languages: "my baby has difficulty breathing
     after the vaccine" is an emergency, whatever else the sentence holds. A sign that is denied ("no difficulty breathing"),
     asked about in general ("can the vaccine cause difficulty breathing?") or told as past history is scored with the other
     intents, as it always was, so that it still gets the emergency answer whenever that scores best. */
  var NOT = /^(?:no|not|without|never|isn't|aren't|wasn't|weren't|doesn't|don't|didn't|hasn't|haven't|hadn't|nor|neither|ما|مش|مو|لا|ليس|ليست|لم|لن|بدون|دون|بلا|ولا|مافي|مفيش)$/;
  var NOW = /\b(?:i|i'm|im|he|he's|she|she's|they|they're|we|it|it's|my|our|his|her|their|baby|child|son|daughter)\b(?: \S+){0,3}? (?:has|have|having|is|are|am|was|were|got|gets|getting|keeps|kept|started|starts|began|suddenly|just|now|cannot|can't|couldn't|seems)\b|\b(?:right now|at the moment|currently|now|suddenly|just)\b|(?:^| )(?:عنده|عندها|عندي|عندهم|عندنا|معه|معها|معي|صار|صارت|صاير|صايره|صارله|صارلها|بيصير|بتصير|عم|هلق|هلا|هلء|الان|حاليا|هسا|هسه|فجاه|طفلي|طفلتي|ابني|بنتي|ابنتي|رضيعي|ولدي|امي|ابوي|زوجي|زوجتي|انا|هو|هي)(?= |$)/;
  var NOW_SURE = /\b(?:right now|at the moment|currently|now|suddenly|just)\b|(?:^| )(?:هلق|هلا|هلء|الان|حاليا|هسا|هسه|فجاه)(?= |$)/;
  var PAST = /\b(?:ago|last (?:year|month|week|time)|as a (?:baby|child)|years? before|in the past|history of|once had|used to)\b|(?:^| )(?:من سنه|من سنتين|من سنين|من شهر|من شهرين|السنه الماضيه|السنه اللي فاتت|المره الماضيه|المره الماضي|زمان|لما كان صغير|لما كانت صغيره|وهو صغير|وهي صغيره|سابقا)(?= |$)/;
  var GENERAL = /\b(?:if|whether|in case|could|might|may|would|risk|risks|chance|side effects?|cause|causes|caused|causing|lead to|leads to|normal|common|rare|possible|likely|happen|happens|signs? of|symptoms? of|how do i know|how can i tell|can (?:the|a|an|vaccines?|it|this|that|they|you|he|she|someone|people|children|babies|kids))\b|(?:^| )(?:هل|ممكن|يمكن|بيسبب|يسبب|تسبب|بتسبب|سبب|اسباب|اذا|لو|حال|طبيعي|عادي|جانبيه|مضاعفات|احتمال|نادر|كيف اعرف|كيف بعرف)(?= |$)/;
  function dangerNow(text, signs) {
    var words = text.split(" ");
    /* where each sign stands, and whether one of the three words before it denies it */
    var said = signs.some(function (k) {
      var at = -1, i;
      if (k.indexOf(" ") < 0) { for (i = 0; i < words.length && at < 0; i++) if (tokset(words[i], true)[k]) at = i; }
      else { i = (" " + text + " ").indexOf(" " + k + " "); if (i < 0) i = (" " + text + " ").indexOf(" و" + k + " "); if (i >= 0) at = (" " + text).slice(0, i + 1).split(" ").length - 2; }
      if (at < 0) return true;
      return !words.slice(Math.max(0, at - 3), at).some(function (w) { return NOT.test(w); });
    });
    if (!said) return false;
    if (NOW.test(text)) return !PAST.test(text) || NOW_SURE.test(text);
    return !GENERAL.test(text) && !PAST.test(text);
  }
  function findIntent(text, toks) {
    var ix = index(), best = null, n = 0, what = 0, base = tokset(text), signs = [];
    /* a few short words must be the word itself: "الم" (pain) is not "المي" (water) */
    var has = function (k) { return (O.exact || []).indexOf(k) >= 0 ? !!base[k] : hit(text, toks, k); };
    ix.intents.forEach(function (i) {
      /* two forms of one word (خايف، خايفة) count once */
      var c = 0, seen = {}; i[1].forEach(function (k) {
        if (!has(k)) return;
        if (i[0] === "emergency") signs.push(k);
        if (k.indexOf(" ") < 0) { var s = k.replace(/^(.{3,}?)(ها|هم|كم|نا|ين|ات|ه|ي|ك)$/, "$1"); if (seen[s]) return; seen[s] = 1; }
        c += k.split(" ").length;
      });
      if (i[0] === "what") { what = c; return; }
      if (c > n) { n = c; best = i[0]; }
    });
    if (signs.length && dangerNow(text, signs)) return "emergency";
    return best || (what ? "what" : null);
  }
  function findRumour(text, base, wide, v, hearsay) {
    var ix = index(), ok = function (m) { return (m.v === "all" || A.isOpen(m.v)) && (!v || m.v === v || m.v === "all"); }, i, r, best = null, bs = 0, shut = "";
    for (i = 0; i < ix.rumours.length; i++) {
      r = ix.rumours[i]; if (!r.k.some(function (k) { return hit(text, wide, k); })) continue;
      if (ok(r.m)) return { m: r.m, strong: true };
      if (!v && r.m.v !== "all" && !A.isOpen(r.m.v)) shut = shut || r.m.v;   /* a rumour about a vaccine whose season has not opened */
    }
    ix.claims.forEach(function (c) {
      if (!ok(c.m) || c.n < 2) return;
      var n = 0; c.words.forEach(function (forms) { if (forms.some(function (t) { return base[t]; })) n++; });
      if ((n >= 3 || (n >= 2 && (hearsay || n / c.n >= 0.75))) && n > bs) { bs = n; best = c.m; }
    });
    return best ? { m: best, strong: false } : shut ? { shut: shut } : null;
  }

  /* =============================== ANSWERING ===============================
     An answer is a row of short parts. Each part is one reviewed line with a name of its own (flu.who.2, myth.flu.0, say.safety),
     so that the same line can be shown, read aloud from its recording, kept in the visitor's summary and traced to its source. */
  var VINT = ["who", "dose", "where", "safety", "preg", "after", "what", "together"], CAP = 3;
  var FIELD = { who: "who", dose: "dose", where: "jordan", safety: "safety" };
  function say(k, map) { var t = T(O.say[k]); Object.keys(map || {}).forEach(function (x) { t = t.split("{" + x + "}").join(map[x]); }); return t; }
  /* The vaccine and the disease as he says them: without the English in brackets. */
  function nm(v) { var t = T(v.vac); return L(t, A.lc(t)); }
  function nmS(v) { var t = A.short(T(v.vac)); return L(t, A.lc(t)); }
  function dn(v) { return A.short(T(v.name)); }
  /* The English name that stands in brackets beside the Arabic one. */
  function enOf(t) { var m = /\(([^)]*[A-Za-z][^)]*)\)/.exec(t || ""); return m ? m[1] : ""; }
  function stop(t) { t = String(t == null ? "" : t).replace(/\s+/g, " ").trim(); return !t || /[.!?:؟،]$/.test(t) ? t : t + "."; }
  /* What is read aloud: Arabic drops the English in brackets, and every line ends in a stop. */
  function spoken(t) { return stop(A.short(t)); }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function mythsOf(v) { return DW.myths.filter(function (m) { return m.v === v; }); }
  function part(k, id, t, x) { var p = { k: k, id: id, t: t }, n; for (n in x || {}) p[n] = x[n]; return p; }
  function sp(key, map, id, k) { return part(k || "p", id || "say." + key, say(key, map)); }
  function lead(key) { return sp(key, null, null, "lead"); }
  function lineOf(v, f, i, x) { return part("li", v.id + "." + f + "." + i, T(v[f])[i], x); }
  function stepOf(v) { return part("p", v.id + ".step", say("step") + " " + stop(T(v.cta))); }
  /* What the disease is, in plain words. Read aloud in Arabic, it also gives the English name once. */
  function plainOf(v) { var en = A.lang() === "ar" ? enOf(T(v.name)) : ""; return part("plain", v.id + ".plain", T(v.plain), { v: v.id, s: dn(v) + (en ? "، وبالإنجليزية " + en : "") + ": " + T(v.plain) }); }
  function pick(v, re) { var out = []; ["safety", "who", "dose", "jordan"].forEach(function (f) { T(v[f]).forEach(function (t, i) { if (re.test(t)) out.push({ f: f, i: i }); }); }); return out; }
  function season2() { var cs = A.currentSeason(); return cs ? cs.vaccines.map(A.vac) : []; }
  function chipsFor(v, not, next) {
    var q = { who: O.starters[0], dose: O.starters[1], where: O.starters[2], safety: O.starters[3], after: O.starters[4] }, out = next ? [{ t: T(O.label.more), more: 1 }] : [];
    Object.keys(q).filter(function (k) { return k !== not; }).slice(0, next ? 3 : 4).forEach(function (k) { out.push({ t: T(q[k]).split("{v}").join(nmS(v)), v: v.id, i: k }); });
    return out;
  }
  function startChips() {
    var two = season2(), out = [];
    two.forEach(function (v) { out.push({ t: T(O.starters[0]).split("{v}").join(nmS(v)), v: v.id, i: "who" }); });
    if (two[0]) { out.push({ t: T(O.starters[3]), v: two[0].id, i: "safety" }); out.push({ t: T(O.starters[2]), v: two[0].id, i: "where" }); }
    return out;
  }
  function vaccineChips(intent) {
    var cs = A.currentSeason(), open = A.openVids(), first = cs ? cs.vaccines : [];
    return first.concat(open.filter(function (x) { return first.indexOf(x) < 0; })).map(function (id) { return { t: dn(A.vac(id)), v: id, i: intent || "what" }; });
  }
  function ans(o) { o.parts = o.parts || []; o.chips = o.chips || []; o.refs = o.refs || []; o.crefs = o.crefs || []; return o; }

  /* The lines of one leaflet section, those that match the person first. */
  function order(v, f, me) {
    var items = T(v[f]), mine = [];
    if (f === "who" && me) (O.me || []).forEach(function (m) { if (me[m.id]) { var re = new RegExp(m.re, "i"); items.forEach(function (t, i) { if (re.test(t) && mine.indexOf(i) < 0) mine.push(i); }); } });
    return { idx: mine.concat(items.map(function (t, i) { return i; }).filter(function (i) { return mine.indexOf(i) < 0; })), mine: mine.length };
  }
  /* An answer stays short: three lines at a time, and the rest when asked. */
  function listInto(a, v, f, o, at) {
    var end = Math.min(o.idx.length, at + CAP), i;
    for (i = at; i < end; i++) {
      if (i === at && i < o.mine) a.parts.push(part("p", "say.mine", say("mine"), { hide: true }));
      if (i === o.mine && i > at) a.parts.push(part("p", "say.moreLead", say("moreLead"), { hide: true }));
      a.parts.push(lineOf(v, f, o.idx[i], i < o.mine ? { mine: true } : null));
    }
    a.refs = (v[f + "Src"] || []).slice();
    a.next = end < o.idx.length ? { v: v.id, i: a.intent, f: f, idx: o.idx, at: end, mine: o.mine } : null;
  }
  function build(v, intent, me) {
    var a = ans({ id: v.id + "." + intent, v: v.id, intent: intent, ok: true, page: v.id }), f = FIELD[intent], hits, grp = [], pre = /حمل|حامل|حوامل|pregnan/i;
    if (f) {
      a.parts.push(lead(intent)); listInto(a, v, f, order(v, f, me), 0);
      if (intent === "who") a.parts.push(stepOf(v));
    } else if (intent === "preg") {
      T(v.who).forEach(function (t, i) { if (pre.test(t)) grp.push(i); });
      hits = pick(v, pre).filter(function (h) { return h.f !== "who"; });
      a.parts.push(lead("preg"));
      hits.slice(0, 2).forEach(function (h) { a.parts.push(lineOf(v, h.f, h.i)); });
      if (grp.length) { a.parts.push(sp("priority")); a.parts.push(lineOf(v, "who", grp[0])); }
      a.refs = v.safetySrc.concat(v.whoSrc);
      mythsOf(v.id).forEach(function (m, i) { if (pre.test(T(m.claim)) && a.parts.length < 5) { a.parts.push(part("li", "myth." + v.id + "." + i, T(m.fact))); a.refs.unshift(m.s); } });
      if (a.parts.length < 2) { a.parts.push(sp("noPreg")); a.ok = false; a.refs = []; }
      a.refs = uniq(a.refs).slice(0, 3);
    } else if (intent === "after") {
      hits = pick(v, /الأعراض الشائعة|Common effects/i).filter(function (h) { return h.f === "safety"; });
      a.parts.push(lead("after"));
      (hits.length ? hits.slice(0, 2) : [{ f: "safety", i: 0 }, { f: "safety", i: 1 }]).forEach(function (h) { if (T(v[h.f])[h.i]) a.parts.push(lineOf(v, h.f, h.i)); });
      a.parts.push(sp("redflags")); a.refs = v.safetySrc.slice();
    } else if (intent === "together") return together(v, A.seasonOf(v.id));
    else {
      a.id = v.id + ".what"; a.intent = "what";
      a.parts.push(lead("what")); a.parts.push(plainOf(v)); a.parts.push(part("p", v.id + ".tag", stop(T(v.tag)))); a.parts.push(stepOf(v));
      a.refs = v.src.slice(0, 2); a.next = { v: v.id, i: "what", f: "intro" };
    }
    a.chips = chipsFor(v, a.intent, a.next);
    return a;
  }
  /* "Tell me more": the next lines of the section that was being read. */
  function moreAnswer(ctx) {
    var m = ctx.more, v = m && A.isOpen(m.v) ? A.vac(m.v) : null, a;
    if (!v) return null;
    a = ans({ id: v.id + "." + m.i + ".more", v: v.id, intent: m.i, ok: true, page: v.id, cont: true, parts: [lead("moreLead")] });
    if (m.f === "intro") { a.parts.push(part("p", v.id + ".intro", T(v.intro))); a.refs = v.src.slice(0, 2); }
    else listInto(a, v, m.f, { idx: m.idx, mine: m.mine }, m.at);
    a.chips = chipsFor(v, m.i, a.next);
    return a;
  }

  /* Two vaccines at one visit: the reviewed statement that says so, the one naming this vaccine first. */
  function together(v, season) {
    var re = /الزيارة نفسها|الجلسة نفسها|زيارة واحدة|same visit|same session|single visit|one visit/i, cs = season || A.currentSeason(), pair = cs ? cs.vaccines : [], hit = null, a;
    var about = function (t) { return v ? t.v === v.id || T(t.q).indexOf(A.short(T(v.vac))) >= 0 || T(t.q).indexOf(nmS(v)) >= 0 : pair.indexOf(t.v) >= 0; };
    DW.truths.forEach(function (t, i) { if (!hit && re.test(T(t.q)) && about(t) && (season || A.isOpen(t.v))) hit = { t: t, i: i }; });
    a = ans({ id: v ? v.id + ".together" : "together." + (cs ? cs.id : "all"), v: v ? v.id : null, intent: "together", ok: true, page: v ? v.id : null, parts: [lead("yes")] });
    if (hit) { a.parts.push(part("li", "truth." + hit.i, T(hit.t.q))); a.refs.push(hit.t.s); }
    else if (v) pick(v, re).slice(0, 1).forEach(function (h) { a.parts.push(lineOf(v, h.f, h.i)); });
    a.parts.push(sp("together"));
    a.refs = uniq(a.refs.concat(v ? v.doseSrc.concat(v.safetySrc) : ["jhu-pcv", "moh-pcv-25"])).slice(0, 3);
    a.chips = v ? chipsFor(v, "") : startChips();
    return a;
  }
  /* "Which vaccines does this person need?": the lines of each open leaflet that match what was said about the person. */
  function needAnswer(ctx, said) {
    var f = flagsOf({ me: ctx.me, heard: said }), cs = A.currentSeason(), first = cs ? cs.vaccines : [], ids = first.concat(A.openVids().filter(function (x) { return first.indexOf(x) < 0; })), a, refs = [], found = 0, extra = 0;
    if (!f) { ctx.pending = "need"; return ans({ id: "need.ask", intent: "need", parts: [sp("needAsk")], chips: (O.me || []).map(function (m) { return { t: T(m.label) }; }) }); }
    ctx.pending = null;
    a = ans({ id: "need", intent: "need", ok: true, page: "checker", parts: [lead("need")] });
    ids.forEach(function (id) {
      var v = A.vac(id), o = order(v, "who", f);
      if (!o.mine) return;
      if (found >= 3) { extra++; return; }
      found++; a.parts.push(part("h", id + ".name", T(v.vac), { v: id }));
      o.idx.slice(0, Math.min(o.mine, 2)).forEach(function (i) { a.parts.push(lineOf(v, "who", i)); });
      v.whoSrc.forEach(function (x) { if (refs.indexOf(x) < 0) refs.push(x); });
      a.chips.push({ t: T(O.starters[2]) + " (" + dn(v) + ")", v: id, i: "where" });
    });
    if (f.travel && !A.isOpen("mening")) { a.parts.push(sp("lockedMening")); if (refs.indexOf("ksa-1447") < 0) refs.push("ksa-1447"); found++; }
    if (!found) { a.parts = [sp("needNone")]; a.ok = false; a.chips = startChips(); return a; }
    if (extra) a.parts.push(sp("needMore"));
    a.parts.push(sp("needEnd")); a.refs = refs.slice(0, 4);
    return a;
  }
  function mythAnswer(m) {
    var i = mythsOf(m.v).indexOf(m), a = ans({ id: "myth." + m.v + "." + i, v: m.v === "all" ? null : m.v, intent: "myth", ok: true, page: "myths", parts: [lead("myth"), part("p", "myth." + m.v + "." + i, T(m.fact))], refs: [m.s] });
    a.chips = m.v !== "all" && A.isOpen(m.v) ? chipsFor(A.vac(m.v), "") : startChips();
    return a;
  }
  function rumourChips(v) { return mythsOf(v || "all").slice(0, 4).map(function (m) { return { t: T(m.claim) }; }); }
  /* A word from the leaflets, said simply. */
  function findTerm(text, toks, ctx) {
    var hits = index().gloss.filter(function (x) { return anyHit(text, toks, x.k) && (!x.g.v || x.g.v.some(A.isOpen)); });
    var mine = hits.filter(function (x) { return x.g.v && ctx.v && x.g.v.indexOf(ctx.v) >= 0; })[0];
    return hits.length ? (mine || hits[0]).g : null;
  }
  function glossAnswer(g, ctx) {
    ctx.gl = ctx.gl || {}; ctx.gl[g.k] = 1;
    return ans({ id: "gl." + g.k, intent: "term", ok: true, parts: [part("p", "gl." + g.k, T(g.d))], refs: (g.s || []).slice(), chips: ctx.v && A.isOpen(ctx.v) ? chipsFor(A.vac(ctx.v), ctx.last || "") : startChips() });
  }
  /* "Where is this from?": the sources of the last answer, each by name with its full reference. */
  function sourceAnswer(refs, key) {
    var ids = A.srcList(refs || []), a;
    if (!ids.length) return ans({ id: "sources", intent: "source", ok: true, page: "about", nosrc: true, parts: [sp("sourcesAll")], chips: startChips() });
    a = ans({ id: "sources.last", intent: "source", ok: true, nosrc: true, parts: [lead(key || "sourcesLast")], refs: ids, chips: startChips() });
    ids.slice(0, 6).forEach(function (id) { a.parts.push(part("li", "cite." + id, A.srcName(id), { cite: id, mute: true })); });
    return a;
  }
  /* Up to two words of the answer explained in plain terms, each once in a conversation. */
  function notesFor(a, ctx) {
    var out = [], text;
    if (!a.ok || a.intent === "term" || a.intent === "greet" || a.intent === "source") return out;
    text = a.parts.filter(function (p) { return !p.hide; }).map(function (p) { return p.t; }).join(" ").replace(/[ً-ْٰ]/g, "");
    (O.glossary || []).forEach(function (g) {
      if (out.length >= 2 || ctx.gl[g.k] || (g.v && g.v.indexOf(a.v) < 0) || (g.not && g.not.indexOf(a.v) >= 0)) return;
      if (new RegExp(g.re, "i").test(text)) { ctx.gl[g.k] = 1; out.push(g.k); }
    });
    return out;
  }
  /* What every answer goes through before it is shown: the plain line the first time a vaccine comes up, the plain words, and what "more" and "your source?" will mean next. */
  function present(a, ctx) {
    ctx.seen = ctx.seen || {}; ctx.gl = ctx.gl || {};
    var v = a.v && a.ok && VINT.indexOf(a.intent) >= 0 ? A.vac(a.v) : null;
    if (v) {
      if (!ctx.seen[v.id] && a.intent !== "what" && !a.cont) a.parts.splice(a.parts[0] && a.parts[0].k === "pre" ? 1 : 0, 0, plainOf(v));
      else if (a.intent !== "what") a.head = v.id;   /* the plain line is still shown, without being read again */
      ctx.seen[v.id] = 1;
    }
    if (a.intent !== "source" && a.intent !== "term") ctx.more = a.next || null;
    if (a.ok && a.intent !== "source" && (a.refs.length || a.crefs.length)) ctx.refs = a.refs.concat(a.crefs);
    a.notes = notesFor(a, ctx);
    return a;
  }

  /* The one entry point. q: the question as heard or typed. ctx: what the conversation already holds ({ v, pending, last, me, heard, more, refs, seen, gl }). */
  DW.omarAsk = function (q, ctx) { ctx = ctx || {}; var a = think(q, ctx); return a ? present(a, ctx) : null; };
  /* A question that came from a button: the vaccine and the point are already known. */
  DW.omarBuild = function (id, intent, ctx) {
    ctx = ctx || {}; var a;
    if (intent === "more") a = moreAnswer(ctx) || ans({ id: "more.none", intent: "more", parts: [sp("noMore")], chips: startChips() });
    else { ctx.v = id; ctx.pending = null; a = build(A.vac(id), intent || "what", flagsOf(ctx) || {}); ctx.last = a.intent; }
    return present(a, ctx);
  };
  function think(q, ctx) {
    var text = norm(q), base = tokset(text), toks = tokset(text, true); if (!text) return null;
    var ix = index(), intent = findIntent(text, toks), tp = findTopics(text, toks), v, a, m, q2, cs = A.currentSeason(), named, odd, said = infer(text, toks), g, any = Object.keys(said).length > 0;
    if (intent === "emergency") return ans({ id: "emergency", intent: "emergency", ok: true, urgent: true, parts: [sp("emergency")] });
    if (any || anyHit(text, toks, ix.people)) ctx.heard = said;   /* the person described most recently; naming someone else starts again */
    var personal = anyHit(text, toks, ix.personal), hearsay = anyHit(text, toks, ix.hearsay), bare = !tp.list.length && !tp.liver;
    if (intent === "end" && bare) return ans({ id: "end", intent: "end", ok: true });
    if (intent === "more" && bare) return moreAnswer(ctx) || ans({ id: "more.none", intent: "more", parts: [sp("noMore")], chips: ctx.v && A.isOpen(ctx.v) ? chipsFor(A.vac(ctx.v), ctx.last || "") : startChips() });
    if (intent === "source" && bare) return sourceAnswer(ctx.refs);
    if (intent === "end" || intent === "more") intent = null;
    if (tp.liver) {
      var lv = ["hepa", "hepb"].filter(A.isOpen);
      if (lv.length === 1) tp.list.unshift(lv[0]);
      else if (lv.length === 2) { ctx.pending = intent; return ans({ id: "which.liver", intent: "which", parts: [sp("whichLiver")], chips: lv.map(function (id) { return { t: dn(A.vac(id)), v: id, i: intent || "what" }; }) }); }
      else return ans({ id: "locked.liver", intent: "locked", ok: true, page: "year", parts: ["hepa", "hepb"].map(function (id, k) { var s2 = A.seasonOf(id); return sp(k ? "locked" : "lockedAlso", { v: nm(A.vac(id)), s: T(s2.s.name), d: A.fmtDate(s2.from) }, (k ? "locked." : "lockedAlso.") + id); }), chips: startChips() });
    }
    v = tp.list[0] || null; named = !!v;
    if (intent === "source") return v && A.isOpen(v) ? sourceAnswer(A.vac(v).src, "sourcesOf") : sourceAnswer(ctx.refs);
    /* "and the other one?" turns to the season's second vaccine and keeps the question that was being asked */
    if (!v && ctx.v && cs && cs.vaccines.indexOf(ctx.v) >= 0 && anyHit(text, toks, ix.other)) { v = cs.vaccines.filter(function (x) { return x !== ctx.v; })[0] || null; named = !!v; if (!intent || intent === "what") intent = ctx.last || intent; }
    if (ctx.pending === "need" && !v && any) intent = "need";
    if (v && !intent && ctx.pending && ctx.pending !== "need") intent = ctx.pending;
    /* a vaccine named on its own, straight after another question, repeats that question for it */
    if (named && !intent && ctx.last && text.split(" ").length <= 4) intent = ctx.last;
    if (v) ctx.pending = null;
    if (intent === "need" && v) intent = "who";
    /* "what does ... mean?" about a word of the leaflets */
    /* also when the word belongs to a season that has not opened but stands in an open leaflet, like "meningitis" */
    g = (!named || (intent === "term" && !A.isOpen(v))) && !hearsay ? findTerm(text, toks, ctx) : null;
    if (g && (intent === "what" || intent === "term")) return glossAnswer(g, ctx);
    if (intent === "term") intent = "what";
    /* a follow-up keeps the vaccine in hand, unless the question describes a person and never points back to it */
    if (!v && ctx.v && intent && VINT.indexOf(intent) >= 0 && (!any || refers(text, toks))) v = ctx.v;
    m = findRumour(text, base, toks, v, hearsay);
    if (m && m.shut) { v = m.shut; named = true; m = null; }
    if (m && (m.strong || hearsay || !intent || intent === "what" || intent === "safety")) {
      if (m.m.v !== "all") ctx.v = m.m.v;
      return mythAnswer(m.m);
    }
    if (intent === "identity") return ans({ id: "identity", intent: intent, ok: true, parts: [sp("identity")], chips: startChips() });
    if (intent === "fasting") return ans({ id: "fasting", intent: intent, ok: true, parts: [sp("fasting")], crefs: ["iftaa-21"], chips: v && A.isOpen(v) ? chipsFor(A.vac(v), "") : startChips() });
    if (!named && (intent === "thanks" || intent === "bye")) return ans({ id: intent, intent: intent, ok: true, parts: [sp(intent)], chips: [{ t: T(O.label.end), end: 1 }] });
    if (!named && intent === "greet") return DW.omarHello(true);
    if (g && !intent && !any) return glossAnswer(g, ctx);
    /* something heard from others that matches no reviewed rumour: offer the rumours he can answer */
    if (hearsay && (!intent || intent === "what") && (!v || A.isOpen(v))) {
      var rv = v || ctx.v || null, on = rv && A.isOpen(rv) ? rv : null, rc = rumourChips(on);
      if (rc.length) return ans({ id: "rumours." + (on || "all"), intent: "rumours", page: "myths", parts: [on ? sp("rumourList", { v: nm(A.vac(on)) }, "rumours." + on) : sp("rumourAll")], chips: rc });
    }
    /* words he has never met and no vaccine named: do not guess */
    odd = strange(text);
    if (!named && odd.vague && intent !== "campaign" && !any) {
      if (ctx.v && A.isOpen(ctx.v) && intent && VINT.indexOf(intent) >= 0) return ans({ id: "clarify." + ctx.v, intent: "clarify", v: ctx.v, parts: [sp("clarify", { v: nm(A.vac(ctx.v)) }, "clarify." + ctx.v)], chips: chipsFor(A.vac(ctx.v), "") });
      if (intent !== "need") return ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() });
    }
    if (intent === "need") return needAnswer(ctx, said);
    if (intent === "together" && (!v || A.isOpen(v))) { if (v) { ctx.v = v; ctx.last = intent; } return v ? build(A.vac(v), "together", {}) : together(null); }
    if (!v) {
      if (intent === "campaign") {
        a = ans({ id: "campaign", intent: intent, ok: true, page: "year", parts: [lead("campaign")], chips: startChips() });
        A.QS.forEach(function (s) { var on = A.seasonOpen(s); a.parts.push(part("li", "campaign." + s.id + (on ? ".open" : ".soon"), T(s.s.name) + L("، ", ": ") + s.vaccines.map(function (id) { return dn(A.vac(id)); }).join(L(" و", " and ")) + L("، ", ", ") + (on ? T(O.frag.open) : T(O.frag.opens) + " " + A.fmtDate(s.from)) + ".")); });
        return a;
      }
      if (any && !personal && (!intent || intent === "who" || intent === "preg" || intent === "what" || intent === "dose")) return needAnswer(ctx, said);
      if (intent && VINT.indexOf(intent) >= 0) { ctx.pending = intent; return ans({ id: personal ? "which.personal" : "which", intent: "which", parts: (personal ? [sp("personalOnly")] : []).concat([sp("which")]), chips: vaccineChips(intent) }); }
      if (personal) return ans({ id: "personal", intent: "personal", ok: true, parts: [sp("personalOnly")], chips: startChips() });
      return ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() });
    }
    if (!A.isOpen(v)) {
      q2 = A.seasonOf(v);
      a = ans({ id: "locked." + v, v: null, intent: "locked", ok: true, page: "year", parts: [sp("locked", { v: nm(A.vac(v)), s: T(q2.s.name), d: A.fmtDate(q2.from) }, "locked." + v)], chips: startChips() });
      if (v === "mening") { a.parts.push(sp("lockedMening")); a.refs = ["ksa-1447"]; a.page = "mening"; }
      return a;
    }
    ctx.v = v;
    /* no question word, but something was said about the person: answer who it is for */
    if ((!intent || intent === "what") && any && !/^(?:شو|ما هو|ماهو|ايش|what is|tell me)/.test(text)) intent = said.preg && !said.old && !said.chronic && !said.parent ? "preg" : "who";
    if (intent === "campaign") intent = "what";
    a = build(A.vac(v), intent || "what", flagsOf(ctx) || {});
    ctx.last = a.intent;
    if (personal) a.parts.unshift(part("pre", "say.personal", say("personal")));
    return a;
  }
  DW.omarHello = function (short) {
    var two = season2(), h = new Date().getHours(), t = A.clock(), cs = A.currentSeason(), id = (short ? "hello.short." : "hello.") + (cs ? cs.id : "all"), a = ans({ id: id, intent: "greet", ok: true, chips: startChips() });
    if (!short) {
      (O.occasions || []).forEach(function (o, i) { var f = A.parseDate(o.from), e = A.parseDate(o.to); if (f && e && t >= f && t <= e && !a.parts.length) a.parts.push(part("p", "occ." + i, T(o.say), { join: true })); });
      if (h < 12 || h >= 17) a.parts.push(part("p", h < 12 ? "say.morning" : "say.evening", say(h < 12 ? "morning" : "evening"), { join: true }));
    }
    a.parts.push(part("p", id, say(short ? "helloShort" : "hello", { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" }), { join: true }));
    if (!short && limit().end) a.parts.push(part("p", "say.helloTime", say("helloTime"), { join: true }));
    return a;
  };

  /* What is read aloud for an answer, line by line, with the name of each line's recording. The last line names the source. */
  function speech(a) {
    var out = [];
    a.parts.forEach(function (p) { if (!p.mute) out.push({ id: p.id, text: spoken(p.s || p.t) }); });
    return out;
  }
  DW.omarSpeech = speech;
  /* Plain text of an answer as it is shown. */
  function shown(p) { return p.k === "plain" ? T(A.vac(p.v).name) + ": " + stop(p.t) : p.k === "h" ? p.t + ":" : stop(p.t); }
  DW.omarText = function (a) { return a.parts.filter(function (p) { return !p.hide; }).map(shown).join(" ").replace(/\s+/g, " ").trim(); };

  /* Every reviewed line he can say, with the name its recording carries and the group it belongs to. Used by reviewers and by tools/omar-voice.mjs. */
  DW.omarLines = function () {
    var out = [], seen = {}, add = function (id, text, g) { text = spoken(text); if (text && !seen[id]) { seen[id] = 1; out.push({ id: id, g: g, text: text }); } };
    var re = /الزيارة نفسها|الجلسة نفسها|زيارة واحدة|same visit|same session|single visit|one visit/i, byV = {}, la = A.seasonOf("hepa");
    Object.keys(O.say).forEach(function (k) { if (T(O.say[k]).indexOf("{") < 0) add("say." + k, say(k), "say"); });
    (O.occasions || []).forEach(function (o, i) { add("occ." + i, T(o.say), "say"); });
    A.QS.forEach(function (q) {
      var two = q.vaccines.map(A.vac), map = { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" }, names = q.vaccines.map(function (id) { return dn(A.vac(id)); }).join(L(" و", " and "));
      add("hello." + q.id, say("hello", map), q.id); add("hello.short." + q.id, say("helloShort", map), q.id);
      add("campaign." + q.id + ".open", T(q.s.name) + L("، ", ": ") + names + L("، ", ", ") + T(O.frag.open) + ".", "say");
      if (q.n > 1) add("campaign." + q.id + ".soon", T(q.s.name) + L("، ", ": ") + names + L("، ", ", ") + T(O.frag.opens) + " " + A.fmtDate(q.from) + ".", "say");
    });
    DW.vaccines.forEach(function (v) {
      var q = A.seasonOf(v.id), lock = q ? { v: nm(v), s: T(q.s.name), d: A.fmtDate(q.from) } : null;
      add(v.id + ".name", T(v.vac), v.id); add(v.id + ".plain", plainOf(v).s, v.id); add(v.id + ".tag", T(v.tag), v.id); add(v.id + ".step", stepOf(v).t, v.id); add(v.id + ".intro", T(v.intro), v.id);
      ["who", "dose", "jordan", "safety"].forEach(function (f) { T(v[f]).forEach(function (t, i) { add(v.id + "." + f + "." + i, t, v.id); }); });
      add("clarify." + v.id, say("clarify", { v: nm(v) }), v.id); add("rumours." + v.id, say("rumourList", { v: nm(v) }), v.id);
      if (lock && q.n > 1) add("locked." + v.id, say("locked", lock), v.id);
    });
    if (la && la.n > 1) add("lockedAlso.hepa", say("lockedAlso", { v: nm(A.vac("hepa")), s: T(la.s.name), d: A.fmtDate(la.from) }), "hepa");
    DW.myths.forEach(function (m) { byV[m.v] = byV[m.v] || 0; add("myth." + m.v + "." + byV[m.v]++, T(m.fact), m.v === "all" ? "say" : m.v); });
    DW.truths.forEach(function (t, i) { if (re.test(T(t.q))) add("truth." + i, T(t.q), t.v || "say"); });
    (O.glossary || []).forEach(function (g) { add("gl." + g.k, T(g.d), g.v ? g.v[0] : "say"); });
    return out;
  };
  /* A check for reviewers: an answer that states facts must name where they come from. */
  DW.omarUnsourced = function () {
    var bad = [];
    DW.vaccines.forEach(function (v) { ["what", "who", "dose", "where", "safety", "preg", "after", "together"].forEach(function (i) { var a = build(v, i, {}); if (a.ok && !A.srcList(a.refs.concat(a.crefs)).length) bad.push(a.id); }); });
    DW.myths.forEach(function (m) { if (!A.srcName(m.s)) bad.push("myth." + m.v); });
    (O.glossary || []).forEach(function (g) { if (!A.srcList(g.s || []).length) bad.push("gl." + g.k); });
    return bad;
  };

  /* =============================== THE SUMMARY ===============================
     The visitor's record of the conversation: the reviewed lines they were given, by name. It is put together on the device,
     and it travels as a short code in a link, so nothing about the visitor is stored or sent by the site. */
  var FCODE = { who: "w", dose: "d", jordan: "j", safety: "s", plain: "p", intro: "i", tag: "t", step: "c" }, FNAME = {}, SAYREC = ["fasting", "together", "redflags", "lockedMening", "emergency"], B36 = "0123456789abcdefghijklmnopqrstuvwxyz";
  Object.keys(FCODE).forEach(function (k) { FNAME[FCODE[k]] = k; });
  /* A line by its name: the text as it stands in the reviewed files today. */
  function resolve(id) {
    var m = /^([a-z]+)\.(who|dose|jordan|safety)\.(\d+)$/.exec(id), v, t;
    if (m) { v = A.vac(m[1]); t = v && T(v[m[2]])[+m[3]]; return t ? { v: v.id, f: m[2], t: t, refs: v[m[2] + "Src"] || [] } : null; }
    m = /^([a-z]+)\.(plain|intro|tag|step)$/.exec(id);
    if (m) { v = A.vac(m[1]); return v ? { v: v.id, f: m[2], t: m[2] === "step" ? T(v.cta) : T(v[m[2]]), refs: [] } : null; }
    m = /^myth\.([a-z]+)\.(\d+)$/.exec(id);
    if (m) { t = mythsOf(m[1])[+m[2]]; return t ? { v: m[1] === "all" ? "" : m[1], f: "myth", t: T(t.fact), claim: T(t.claim), refs: [t.s] } : null; }
    m = /^truth\.(\d+)$/.exec(id);
    if (m) { t = DW.truths[+m[1]]; return t ? { v: A.vac(t.v) ? t.v : "", f: "truth", t: T(t.q), refs: [t.s] } : null; }
    m = /^gl\.([a-z0-9]+)$/.exec(id);
    if (m) { t = (O.glossary || []).filter(function (g) { return g.k === m[1]; })[0]; return t ? { v: "", f: "gl", t: T(t.d), refs: t.s || [] } : null; }
    m = /^say\.([A-Za-z]+)$/.exec(id);
    if (m && SAYREC.indexOf(m[1]) >= 0) return { v: "", f: "say", t: say(m[1]), refs: m[1] === "fasting" ? ["iftaa-21"] : m[1] === "lockedMening" ? ["ksa-1447"] : [] };
    return null;
  }
  function dayCode(d) { return String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2); }
  /* The names of the lines as a short code for a link: flu-w0w2d0_all-m1_x-g3_d-270105 */
  function pack(ids, date) {
    var grp = {}, keys = [], put = function (g, tok) { if (!grp[g]) { grp[g] = []; keys.push(g); } if (grp[g].indexOf(tok) < 0) grp[g].push(tok); }, gl = (O.glossary || []).map(function (g) { return g.k; });
    ids.forEach(function (id) {
      var m = /^([a-z]+)\.(who|dose|jordan|safety)\.(\d+)$/.exec(id);
      if (m) { if (+m[3] < 36) put(m[1], FCODE[m[2]] + B36.charAt(+m[3])); return; }
      m = /^([a-z]+)\.(plain|intro|tag|step)$/.exec(id); if (m) { put(m[1], FCODE[m[2]] + "0"); return; }
      m = /^myth\.([a-z]+)\.(\d+)$/.exec(id); if (m) { if (+m[2] < 36) put(m[1], "m" + B36.charAt(+m[2])); return; }
      m = /^truth\.(\d+)$/.exec(id); if (m) { if (+m[1] < 36) put("x", "q" + B36.charAt(+m[1])); return; }
      m = /^gl\.([a-z0-9]+)$/.exec(id); if (m) { if (gl.indexOf(m[1]) >= 0 && gl.indexOf(m[1]) < 36) put("x", "g" + B36.charAt(gl.indexOf(m[1]))); return; }
      m = /^say\.([A-Za-z]+)$/.exec(id); if (m && SAYREC.indexOf(m[1]) >= 0) put("x", "y" + SAYREC.indexOf(m[1]));
    });
    return keys.map(function (g) { return g + "-" + grp[g].join(""); }).concat(date ? ["d-" + dayCode(date)] : []).join("_");
  }
  function unpack(code) {
    var ids = [], date = null, gl = O.glossary || [];
    String(code || "").slice(0, 600).split("_").forEach(function (part) {
      var m = /^([a-z]+)-([0-9a-z]+)$/.exec(part), g, toks, d;
      if (!m) return; g = m[1]; toks = m[2].match(/.{2}/g) || [];
      if (g === "d") { d = /^(\d\d)(\d\d)(\d\d)$/.exec(m[2]); if (d) date = new Date(2000 + +d[1], +d[2] - 1, +d[3]); return; }
      toks.forEach(function (tk) {
        var c = tk.charAt(0), n = B36.indexOf(tk.charAt(1)), id = "";
        if (n < 0) return;
        if (g === "x") id = c === "q" ? "truth." + n : c === "g" && gl[n] ? "gl." + gl[n].k : c === "y" && SAYREC[n] ? "say." + SAYREC[n] : "";
        else if (g === "all" || A.vac(g)) id = c === "m" ? "myth." + g + "." + n : FNAME[c] && A.vac(g) ? g + "." + FNAME[c] + (/[wdjs]/.test(c) ? "." + n : "") : "";
        if (id && ids.indexOf(id) < 0 && resolve(id)) ids.push(id);
      });
    });
    return { ids: ids, date: date };
  }
  /* The summary laid out: one section for each vaccine that came up, then rumours, plain words and sources. */
  function recData(ids, date) {
    var d = { date: date || A.clock(), secs: [], rumours: [], notes: [], words: [], refs: [], n: 0 }, byV = {};
    ids.forEach(function (id) {
      var r = resolve(id), s;
      if (!r || (r.v && !A.isOpen(r.v))) return;
      d.n++; (r.refs || []).forEach(function (x) { if (d.refs.indexOf(x) < 0) d.refs.push(x); });
      if (r.f === "gl") { d.words.push(r.t); return; }
      if (r.f === "myth" && !r.v) { d.rumours.push(r); return; }
      if (!r.v) { d.notes.push(r.t); return; }
      s = byV[r.v]; if (!s) { s = byV[r.v] = { v: A.vac(r.v), lines: [], rumours: [], refs: [] }; d.secs.push(s); }
      (r.refs || []).forEach(function (x) { if (s.refs.indexOf(x) < 0) s.refs.push(x); });
      if (r.f === "myth") s.rumours.push(r); else if (r.f !== "plain" && r.f !== "step" && r.f !== "tag" && r.f !== "intro" && s.lines.indexOf(r.t) < 0) s.lines.push(r.t);
    });
    d.secs.forEach(function (s) { if (!s.refs.length) s.refs = s.v.src.slice(0, 2); s.refs.forEach(function (x) { if (d.refs.indexOf(x) < 0) d.refs.push(x); }); });
    return d;
  }
  function recBase() { return (C.siteUrl || location.href.split(/[?#]/)[0].replace(/[^/]*$/, "")).replace(/\/$/, ""); }
  function recUrl(code) { return recBase() + "/record.html?lang=" + A.lang() + "#record?r=" + code; }
  /* The same summary as plain text. brief: short enough for a message, with a link to the full page. */
  function recText(d, code, brief) {
    var t = [L("خلاصة محادثتي مع د. عمر، حملة «جرعة وعي»", "My conversation with Dr Omar, A Dose of Awareness") + "\n" + A.fmtDate(d.date)], max = brief ? 3 : 99;
    d.secs.forEach(function (s) {
      var b = [brief ? "*" + T(s.v.vac) + "*" : T(s.v.vac), L("بكلمات بسيطة: ", "In plain words: ") + T(s.v.plain)];
      s.lines.slice(0, max).forEach(function (x) { b.push("• " + stop(x)); });
      if (s.lines.length > max) b.push(L("• والباقي في الخلاصة الكاملة.", "• The rest is in the full summary."));
      s.rumours.slice(0, brief ? 1 : 9).forEach(function (r) { b.push(L("إشاعة: ", "Rumour: ") + r.claim + "\n" + L("الحقيقة: ", "The fact: ") + r.t); });
      b.push(L("الخطوة: ", "The step: ") + stop(T(s.v.cta)));
      if (!brief) b.push(L("المصادر: ", "Sources: ") + A.refText(s.refs));
      t.push(b.join("\n"));
    });
    d.rumours.slice(0, brief ? 1 : 9).forEach(function (r) { t.push(L("إشاعة: ", "Rumour: ") + r.claim + "\n" + L("الحقيقة: ", "The fact: ") + r.t); });
    d.notes.slice(0, brief ? 1 : 9).forEach(function (x) { t.push(x); });
    if (!brief && d.words.length) t.push(L("بكلمات أبسط:", "In plainer words:") + "\n" + d.words.map(function (x) { return "• " + x; }).join("\n"));
    if (brief) t.push(L("المصادر: ", "Sources: ") + A.refText(d.refs.slice(0, 5)));
    t.push(L("للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. الطوارئ: 911.", "For awareness only. It does not replace advice from your doctor or pharmacist. Emergencies: 911."));
    if (code && !A.framed) t.push(L("الخلاصة كاملة مع المصادر:", "The full summary with its sources:") + "\n" + recUrl(code));
    return t.join("\n\n");
  }
  function recHTML(d, code, where) {
    var txt = recText(d, code, true), can = code && !A.framed, h;
    h = '<div class="take rec" id="rec">' + A.wmHTML() + "<header><b>" + L("خلاصة محادثتك مع د. عمر", "Your conversation with Dr Omar") + "</b><span>" + A.fmtDate(d.date) + "</span></header>" +
      d.secs.map(function (s) {
        var v = s.v;
        return '<section class="rsec" style="--bg:' + v.bg + ";--deep:" + v.deep + '"><div class="rhead">' + A.pict(v.id) + "<div><b>" + A.nameHTML(T(v.vac)) + "</b>" + A.plainHTML(v) + "</div></div>" +
          (s.lines.length ? '<ul class="clean">' + s.lines.map(function (x) { return "<li>" + esc(stop(x)) + "</li>"; }).join("") + "</ul>" : "") +
          s.rumours.map(function (r) { return '<p class="rrum"><b>' + L("إشاعة: ", "Rumour: ") + "</b>" + esc(r.claim) + "<br><b>" + L("الحقيقة: ", "The fact: ") + "</b>" + esc(r.t) + "</p>"; }).join("") +
          '<p class="rstep"><b>' + L("الخطوة: ", "The step: ") + "</b>" + esc(stop(T(v.cta))) + '</p><p class="rsrc"><b>' + L("المصادر: ", "Sources: ") + "</b>" + A.refNames(s.refs) + ' <a class="noprint" href="' + link(v.id) + '">' + L("النشرة كاملة", "The full leaflet") + "</a></p></section>";
      }).join("") +
      (d.rumours.length ? '<div class="tsec"><b>' + L("إشاعات سألت عنها", "Rumours you asked about") + "</b>" + d.rumours.map(function (r) { return '<p class="rrum"><b>' + L("إشاعة: ", "Rumour: ") + "</b>" + esc(r.claim) + "<br><b>" + L("الحقيقة: ", "The fact: ") + "</b>" + esc(r.t) + '</p><p class="rsrc"><b>' + L("المصدر: ", "Source: ") + "</b>" + A.refNames(r.refs) + "</p>"; }).join("") + "</div>" : "") +
      (d.notes.length ? '<div class="tsec"><b>' + L("وأيضاً", "Also") + "</b>" + d.notes.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div>" : "") +
      (d.words.length ? '<div class="tsec rwords"><b>' + T(O.label.plainer) + "</b>" + d.words.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div>" : "") +
      '<footer><span>' + L("كل سطر في هذه الخلاصة منقول من نشرات الحملة التي يراجعها أعضاء هيئة التدريس. هي للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني. في الطوارئ اتصل على 911.", "Every line of this summary is taken from the campaign leaflets, which faculty review. It is for awareness and does not replace advice from your doctor or pharmacist. In an emergency call 911.") + "</span><span>" + T(C.campaign) + " " + T(C.hashtag) + "</span></footer></div>";
    h += '<div class="recgo noprint"><div class="row"><a class="btn go" data-act="rec-sent" data-k="wa" href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">' + L("أرسلها إلى واتساب", "Send it to WhatsApp") + "</a>" +
      (navigator.share && !A.framed ? '<button class="btn line" type="button" data-act="rec-share">' + L("شاركها", "Share it") + "</button>" : "") +
      (A.framed ? "" : '<button class="btn line" type="button" data-act="rec-file">' + L("أرسلها ملفاً (صورة)", "Send it as a file (picture)") + "</button>") +
      '<button class="btn line" type="button" data-act="rec-copy">' + L("انسخ النص", "Copy the text") + "</button>" +
      (C.whatsapp ? '<a class="btn line" data-act="rec-sent" data-k="centre" href="https://wa.me/' + encodeURIComponent(String(C.whatsapp).replace(/\D/g, "")) + "?text=" + encodeURIComponent(L("مرحباً، عندي سؤال بعد محادثتي مع د. عمر في حملة «جرعة وعي».", "Hello, I have a question after my conversation with Dr Omar in A Dose of Awareness.")) + '" target="_blank" rel="noopener">' + L("اسأل المركز على واتساب", "Ask the centre on WhatsApp") + "</a>" : "") +
      (where === "page" ? (A.framed ? "" : '<button class="btn line" type="button" data-act="rec-print">' + L("اطبع أو احفظ PDF", "Print or save as PDF") + "</button>") : '<a class="btn line" href="' + link("record") + '">' + L("افتحها صفحة كاملة", "Open as a full page") + "</a>") + "</div>" +
      (can ? '<div class="recqr"><div class="qr" id="rec-qr"></div><div class="stack"><div class="row" role="group" aria-label="' + L("ماذا يفتح الرمز؟", "What the code opens") + '"><button class="chip" type="button" data-act="rec-qr" data-k="wa" aria-pressed="' + (qrTo === "wa") + '">' + L("الرمز يفتح واتساب", "The code opens WhatsApp") + '</button><button class="chip" type="button" data-act="rec-qr" data-k="web" aria-pressed="' + (qrTo !== "wa") + '">' + L("الرمز يفتح المتصفح", "The code opens the browser") + '</button></div><p class="small"><b>' + L("على جهاز غير هاتفك؟", "On a device that is not your phone?") + "</b> " + L("صوّر الرمز بكاميرا هاتفك. يفتح واتساب على هاتفك وفيه رسالة جاهزة تحمل رابط خلاصتك، فترسلها لنفسك وتفتحها متى شئت لتحفظها ملفاً. الرمز يحمل أسماء السطور فقط، ولا يحمل شيئاً عنك.", "Scan the code with your phone camera. It opens WhatsApp on your phone with a ready message that carries the link to your summary. Send it to yourself, and open it whenever you like to save it as a file. The code carries the names of the lines only, and nothing about you.") + "</p></div></div>" : "") +
      '<p class="small muted">' + L("في واتساب اختر محادثتك مع نفسك لتحفظها عندك، أو أرسلها لمن تحب من أهلك. الخلاصة تُجمع على جهازك، ولا تُحفظ عندنا، ولا نطلب رقم هاتفك.", "In WhatsApp, choose the chat with yourself to keep it, or send it to a relative. The summary is put together on your device. We do not keep it, and we do not ask for your phone number.") + '</p><div class="out" id="rec-out" role="status"></div></div>';
    return h;
  }
  var qrTo = "wa";
  /* What the code carries: a WhatsApp message with the link, or the link alone. */
  function qrTarget(code) { return qrTo === "wa" ? "https://wa.me/?text=" + encodeURIComponent(L("خلاصتي من د. عمر، حملة «جرعة وعي»:", "My summary from Dr Omar, A Dose of Awareness:") + "\n" + recUrl(code)) : recUrl(code); }
  function drawQR(code) {
    var el = qs("#rec-qr"); if (!el || !code || typeof window.qrcode !== "function") return;
    try { var q = window.qrcode(0, "L"); q.addData(qrTarget(code)); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); el.firstChild.setAttribute("role", "img"); el.firstChild.setAttribute("aria-label", L("رمز يفتح الخلاصة على الهاتف", "A code that opens the summary on a phone")); } catch (e) { el.parentNode.hidden = true; }
  }
  function keep(code) { lastRec = code || ""; try { if (code) window.sessionStorage.setItem("dw-omar-rec", code); else window.sessionStorage.removeItem("dw-omar-rec"); } catch (e) {} }
  function kept() { if (lastRec) return lastRec; try { return window.sessionStorage.getItem("dw-omar-rec") || ""; } catch (e) { return ""; } }
  var lastRec = "", shownRec = null;
  DW.omarRecord = { pack: pack, unpack: unpack, data: recData, text: recText, url: recUrl, kept: kept };
  DW.titles.record = function () { return L("خلاصة محادثتك مع د. عمر", "Your conversation with Dr Omar"); };
  DW.pages.record = function () {
    var m = /[?&]r=([0-9a-z_\-]+)/.exec(location.hash || ""), code = m ? m[1] : kept(), st = unpack(code), d = st.ids.length ? recData(st.ids, st.date) : null;
    shownRec = d && d.n ? { d: d, code: pack(st.ids, st.date || d.date) } : null;
    return '<section class="opage recpage"><div class="wrap">' + (shownRec ? '<h1 class="noprint">' + DW.titles.record() + "</h1>" + recHTML(d, shownRec.code, "page") :
      "<h1>" + DW.titles.record() + '</h1><p class="lead">' + L("لا توجد خلاصة بعد. اسأل د. عمر عن مطعوم، وفي آخر المحادثة تظهر خلاصتك هنا لتأخذها معك.", "There is no summary yet. Ask Dr Omar about a vaccine, and at the end of the conversation your summary appears here to take with you.") + "</p>") +
      '<div class="row noprint"><a class="btn' + (shownRec ? " line" : "") + '" href="' + link("omar") + '">' + icon("omar") + L("اسأل د. عمر", "Ask Dr Omar") + '</a><a class="btn line" href="' + link("feedback") + '">' + L("قل لنا رأيك", "Tell us what you think") + "</a></div></div></section>";
  };
  DW.after.record = function () { if (shownRec) drawQR(shownRec.code); };
  function recNow() { return A.route() === "record" ? shownRec : sess.rec; }
  function recSay(t) { var o = qs("#rec-out"); if (o) o.textContent = t; }
  DW.acts["rec-sent"] = function (el) { A.send("omar-share", { k: el.getAttribute("data-k") || "wa" }); };
  DW.acts["rec-copy"] = function () {
    var r = recNow(), t = r ? recText(r.d, r.code, false) : "", done = function () { recSay(L("نُسخ النص. الصقه حيث تشاء.", "The text is copied. Paste it where you like.")); A.send("omar-share", { k: "copy" }); };
    if (!t) return;
    try { navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t, done); }); } catch (e) { fallbackCopy(t, done); }
  };
  function fallbackCopy(t, done) { try { var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); done(); } catch (e) { recSay(L("تعذّر النسخ. ظلّل النص وانسخه يدوياً.", "Copying did not work. Select the text and copy it by hand.")); } }
  DW.acts["rec-share"] = function () {
    var r = recNow(); if (!r || !navigator.share) return;
    try { navigator.share({ title: DW.titles.record(), text: recText(r.d, r.code, true) }).then(function () { A.send("omar-share", { k: "share" }); }, function () {}); } catch (e) {}
  };
  DW.acts["rec-qr"] = function (el) { qrTo = el.getAttribute("data-k") === "web" ? "web" : "wa"; qsa('[data-act="rec-qr"]').forEach(function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-k") === "web" ? "web" : "wa") === qrTo); }); var r = recNow(); if (r) drawQR(r.code); };
  /* The summary as a picture, drawn on the device, so that it can be sent as a file. */
  function recImage(d, code) {
    return new Promise(function (resolve, reject) {
      var W = 1080, P = 64, rtl = A.lang() === "ar", fam = window.getComputedStyle(document.body).fontFamily || "sans-serif", c = document.createElement("canvas"), g = c.getContext("2d"), blocks = [], H, y;
      var font = function (b) { return b.w + " " + b.px + "px " + fam; };
      var add = function (t, px, w, color, o) {
        o = o || {}; var b = { px: px, w: w, color: color, inset: o.inset || 0, bg: o.bg || "", bar: o.bar || "", gap: o.gap == null ? 14 : o.gap, lh: Math.round(px * 1.72), ls: [] }, width = W - 2 * P - b.inset * 2, line = "";
        g.font = font(b);
        String(t).split(/\s+/).forEach(function (word) { var next = line ? line + " " + word : word; if (line && g.measureText(next).width > width) { b.ls.push(line); line = word; } else line = next; });
        if (line) b.ls.push(line); blocks.push(b);
      };
      var paint = function (wm) {
        H = P; blocks.forEach(function (b) { H += b.ls.length * b.lh + (b.bg ? 24 : 0) + b.gap; }); H += P;
        c.width = W; c.height = H; g = c.getContext("2d"); g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, W, H);
        if (wm) { try { var s = Math.min(620, W * 0.6), r = wm.naturalHeight && wm.naturalWidth ? wm.naturalHeight / wm.naturalWidth : 1; g.globalAlpha = 0.06; g.drawImage(wm, (W - s) / 2, Math.max(P, (H - s * r) / 2), s, s * r); g.globalAlpha = 1; } catch (e) { g.globalAlpha = 1; } }
        g.direction = rtl ? "rtl" : "ltr"; g.textAlign = rtl ? "right" : "left"; g.textBaseline = "top"; y = P;
        blocks.forEach(function (b) {
          var h = b.ls.length * b.lh, x = rtl ? W - P - b.inset : P + b.inset;
          if (b.bg) { g.fillStyle = b.bg; g.fillRect(P, y, W - 2 * P, h + 24); y += 12; }
          if (b.bar) { g.fillStyle = b.bar; g.fillRect(rtl ? W - P + 14 : P - 24, y + 6, 10, h - 12); }
          g.fillStyle = b.color; g.font = font(b);
          b.ls.forEach(function (t, i) { g.fillText(t, x, y + i * b.lh + Math.round(b.px * 0.3)); });
          y += h + (b.bg ? 12 : 0) + b.gap;
        });
        try { c.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("no picture")); }, "image/png"); } catch (e) { reject(e); }
      };
      try {
        add(L("خلاصة محادثتي مع د. عمر", "My conversation with Dr Omar"), 44, 800, "#16264F", { gap: 2 });
        add(T(C.campaign) + L("، ", ", ") + A.fmtDate(d.date), 26, 500, "#4A587A", { gap: 34 });
        d.secs.forEach(function (s) {
          add(T(s.v.vac), 36, 800, "#16264F", { bar: s.v.deep, gap: 8 });
          add(L("بكلمات بسيطة: ", "In plain words: ") + T(s.v.plain), 27, 500, "#16264F", { bg: s.v.bg, inset: 20, gap: 14 });
          s.lines.forEach(function (x) { add("• " + stop(x), 27, 400, "#16264F", { gap: 8 }); });
          s.rumours.forEach(function (r) { add(L("إشاعة: ", "Rumour: ") + r.claim, 25, 700, "#A3202B", { gap: 2 }); add(L("الحقيقة: ", "The fact: ") + r.t, 27, 400, "#16264F", { gap: 8 }); });
          add(L("الخطوة: ", "The step: ") + stop(T(s.v.cta)), 27, 700, "#086650", { gap: 8 });
          add(L("المصادر: ", "Sources: ") + A.refText(s.refs), 21, 400, "#4A587A", { gap: 34 });
        });
        d.rumours.forEach(function (r) { add(L("إشاعة: ", "Rumour: ") + r.claim, 25, 700, "#A3202B", { gap: 2 }); add(L("الحقيقة: ", "The fact: ") + r.t, 27, 400, "#16264F", { gap: 4 }); add(L("المصدر: ", "Source: ") + A.refText(r.refs), 21, 400, "#4A587A", { gap: 24 }); });
        d.notes.forEach(function (x) { add(x, 27, 400, "#16264F", { gap: 16 }); });
        if (d.words.length) { add(T(O.label.plainer), 25, 800, "#6B5200", { gap: 4 }); d.words.forEach(function (x) { add(x, 24, 400, "#16264F", { gap: 6 }); }); }
        add(L("كل سطر منقول من نشرات الحملة التي يراجعها أعضاء هيئة التدريس. للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. الطوارئ: 911.", "Every line is taken from the campaign leaflets, which faculty review. For awareness only. It does not replace advice from your doctor or pharmacist. Emergencies: 911."), 21, 400, "#4A587A", { gap: 6 });
        if (code) add(recBase().replace(/^https?:\/\//, ""), 21, 600, "#0B67B2", { gap: 0 });
      } catch (e) { reject(e); return; }
      var img = new Image(), tried = 0, go = function (ok) { paint(ok ? img : null); };
      img.onload = function () { go(true); };
      img.onerror = function () { if (!tried++ && C.watermarkFallback) img.src = C.watermarkFallback; else go(false); };
      var start = function () { if (C.watermark || C.watermarkFallback) img.src = C.watermark || C.watermarkFallback; else go(false); };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start); else start();
    });
  }
  DW.omarRecord.image = recImage;
  DW.acts["rec-file"] = function () {
    var r = recNow(), name = L("خلاصة-جرعة-وعي.png", "dose-of-awareness-summary.png"); if (!r) return;
    recSay(L("أجهّز الصورة.", "Preparing the picture."));
    recImage(r.d, r.code).then(function (blob) {
      var file = null; try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: DW.titles.record() }).then(function () { recSay(""); A.send("omar-share", { k: "file" }); }, function () { recSay(""); });
        return;
      }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      recSay(L("نزلت الصورة على جهازك. أرسلها من واتساب كأي صورة.", "The picture is saved on your device. Send it from WhatsApp like any picture.")); A.send("omar-share", { k: "file" });
    }, function () { recSay(L("تعذّر تجهيز الصورة. استعمل «انسخ النص» أو «اطبع».", "The picture could not be prepared. Use Copy the text or Print.")); });
  };
  DW.acts["rec-print"] = function () { A.send("omar-share", { k: "print" }); try { window.print(); } catch (e) {} };

  function refsFoot(a) {
    var ids = a.nosrc ? [] : A.srcList(a.refs.concat(a.crefs));
    return ids.length ? '<span class="osrc"><b>' + (ids.length > 1 ? L("المصادر: ", "Sources: ") : L("المصدر: ", "Source: ")) + "</b>" + A.refNames(ids) + "</span>" : "";
  }
  function citeHTML(id) { var s = A.srcOf(id); return "<b>" + esc(A.srcName(id)) + '</b><span class="small" dir="auto">' + esc(s.t) + "</span>" + (s.u ? '<a class="small" href="' + s.u + '" target="_blank" rel="noopener">' + L("افتح المصدر", "Open the source") + "</a>" : ""); }
  function whoHTML() { return '<span class="owho"><i aria-hidden="true">' + L("ع", "O") + "</i>" + T(CO.name) + "</span>"; }
  function partsHTML(a, parts) {
    var h = "", list = [], run = [];
    var flush = function () { if (list.length) { h += '<ul class="clean' + (a.intent === "source" ? " ocite" : "") + '">' + list.join("") + "</ul>"; list = []; } if (run.length) { h += "<p>" + run.join(" ") + "</p>"; run = []; } };
    parts.forEach(function (p) {
      if (p.hide) return;
      if (p.k === "li") { if (run.length) flush(); list.push("<li" + (p.mine ? ' class="mine"><b>' + esc(say("mine")) + "</b> " : ">") + (p.cite ? citeHTML(p.cite) : esc(p.t)) + "</li>"); return; }
      if (list.length) flush();
      if (p.join) { run.push(esc(p.t)); return; }
      flush();
      h += p.k === "lead" ? "<p><b>" + esc(p.t) + "</b></p>" : p.k === "plain" ? '<p class="oplain"><b>' + A.nameHTML(T(A.vac(p.v).name)) + ":</b> " + esc(p.t) + "</p>" : p.k === "h" ? '<p class="oh"><b>' + A.nameHTML(p.t) + "</b></p>" : "<p>" + esc(p.t) + "</p>";
    });
    flush();
    return h;
  }
  /* One bubble for a reviewed answer: the vaccine's name in both languages, the plain line, the lines themselves, their written sources and the buttons. */
  function answerHTML(a, i) {
    var v = a.v && A.vac(a.v), foot = refsFoot(a), hv = a.head && A.vac(a.head);
    return (function () {
      var h = partsHTML(a, a.parts);
      if (a.notes && a.notes.length) h += '<div class="onote"><b>' + T(O.label.plainer) + "</b>" + a.notes.map(function (x) { var w = O.glossary.filter(function (y) { return y.k === x; })[0]; return w ? "<p>" + esc(T(w.d)) + "</p>" : ""; }).join("") + "</div>";
      return '<div class="obub him' + (a.urgent ? " urgent" : "") + '"' + (v ? ' style="--deep:' + v.deep + ";--bg:" + v.bg + '"' : "") + '><div class="ohd">' + whoHTML() + (v && a.intent !== "clarify" ? '<span class="otag">' + A.nameHTML(T(v.vac)) + "</span>" : "") + "</div>" +
        (hv ? '<p class="oplain again"><b>' + A.nameHTML(T(hv.name)) + ":</b> " + esc(T(hv.plain)) + "</p>" : "") + h +
        '<div class="ofoot">' + foot +
        (a.page && a.intent !== "greet" ? '<a class="small" href="' + link(a.page) + '">' + (a.page === "year" ? L("مواسم الحملة", "The seasons") : a.page === "myths" ? L("كل الإشاعات والحقائق", "All rumours and facts") : a.page === "checker" ? L("أي مطعوم أسأل عنه؟ قائمة للصيدلاني", "Which vaccines? A list for the pharmacist") : a.page === "about" ? L("عن الحملة ومصادرها", "About the campaign and its sources") : L("اقرأ النشرة كاملة", "Read the full leaflet")) + "</a>" : "") +
        (a.parts.length && canHear(a) ? '<button class="oplay" data-act="o-replay" data-i="' + i + '" aria-label="' + L("استمع إلى الإجابة", "Listen to the answer") + '">' + icon("omar") + "<span>" + L("استمع", "Listen") + "</span></button>" : "") + "</div></div>";
    })() + (a.rec ? recHTML(a.rec.d, a.rec.code, "chat") : "");
  }

  /* =============================== VOICE AND GESTURES =============================== */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false, langAt = 0;
  var synth = window.speechSynthesis || null, muted = store.get("dw-omar-mute", false), unlocked = false, clips = null, player = null, mouth = null, watch = null, state = "idle", held = "", gtimer = null;
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  var ctx, talk, asked, talkLang = "", sess, ticker = null;
  var hand = {};   /* the typed questions that belong to Dr Salma's field: his answer to each is followed by one line and a button to her */
  function fresh() { hand = {}; ctx = { v: null, pending: null, last: null, heard: {}, me: {}, more: null, refs: null, seen: {}, gl: {} }; talk = []; asked = 0; sess = { t0: 0, skew: 0, nudged: false, ended: false, ids: [], rec: null }; }
  fresh();
  try { window.localStorage.removeItem("dw-omar-me"); } catch (e) {}

  /* The live conversation as this page sees it. heard: the loudness of his voice is being measured, so the mouth follows it. */
  var NO = function () { return false; }, GONE = function () { return Promise.reject(new Error("unavailable")); };
  var Live = DW.live || { allowed: NO, canVoice: NO, canChat: NO, consent: function () { return "0"; }, setConsent: NO, preload: NO, startVoice: GONE, stopVoice: NO, inCall: NO, starting: NO, say: NO, muteMic: NO, sound: NO, ask: GONE, busy: NO, stopChat: NO, tell: NO, remember: NO, reset: NO, clean: function (t) { return t; } };
  var call = { on: false, starting: false, mic: true, heard: false, warned: false, got: false, shadow: null, lastQ: "", typed: "", typedAt: 0, t0: 0 }, peak = 0.08;

  function figs() { var on = qsa("#o-stage .ofig, #o-cap .ofig"); return on.length ? on : qsa(".ofig"); }
  function setState(s) {
    state = s;
    qsa(".ofig").forEach(function (f) { f.classList.remove("listening", "thinking", "speaking"); f.removeAttribute("data-m"); });
    figs().forEach(function (f) { if (s !== "idle") f.classList.add(s); });
    var stage = qs("#o-stage"); if (stage) stage.setAttribute("data-state", s);
    clearInterval(mouth); mouth = null;
    var vt = qs(".ovid.talk"), vi = qs(".ovid.idle");
    if (vt && vi) { if (s === "speaking") { try { vt.play(); } catch (e) {} } else { try { vt.pause(); } catch (e) {} } }
    /* with no measure of the voice's loudness, the mouth moves by itself */
    if (s === "speaking" && !(call.on && call.heard)) { var seq = [2, 1, 3, 2, 0, 1, 2, 3, 1, 0, 2, 1], k = 0; mouth = setInterval(function () { k = (k + 1 + (Math.random() < 0.25 ? 1 : 0)) % seq.length; figs().forEach(function (f) { f.setAttribute("data-m", seq[k]); }); }, 130); }
    if (s !== "speaking" && held) { qsa(".ofig").forEach(function (f) { f.classList.remove(held); }); held = ""; }
    fig("state", s);
  }
  /* In a live conversation the mouth opens with the loudness of his voice: closed, half open, open, round. */
  function mouthLevel(v) {
    if (!call.on || state !== "speaking") return;
    fig("voice", v);
    if (v > 0.012 && !call.heard) { call.heard = true; clearInterval(mouth); mouth = null; }
    if (!call.heard) return;
    peak = Math.max(v, peak * 0.985, 0.04);
    var r = v / peak, m = r < 0.14 ? 0 : r < 0.42 ? 1 : r < 0.78 ? 2 : 3;
    figs().forEach(function (f) { f.setAttribute("data-m", m); });
  }
  /* A movement of the hands or the head. ms: how long it lasts. hold: until the speaking stops. */
  function gesture(name, ms, hold) {
    fig("gesture", name);
    var list = figs(); if (!list.length) return;
    clearTimeout(gtimer);
    list.forEach(function (f) { f.classList.remove("wave", "point", "nod", "explain"); void f.offsetWidth; f.classList.add(name); });
    if (hold) { held = name; return; }
    gtimer = setTimeout(function () { qsa(".ofig").forEach(function (f) { f.classList.remove(name); }); }, ms || 1800);
  }
  DW.omarGesture = gesture;
  function gestureFor(a, speaking) {
    if (!a) return;
    if (a.urgent || a.parts.some(function (p) { return p.k === "pre"; }) || a.id === "personal" || a.id === "which.personal") gesture("point", 3200, speaking);
    else if (a.intent === "greet" || a.intent === "thanks" || a.intent === "bye" || a.intent === "close") gesture("wave", 2300);
    else if (a.ok) gesture(speaking ? "nod" : "explain", speaking ? 900 : 2600);
    /* his figure: a serious, still face for a danger sign; any other answer given in writing only is mouthed without sound */
    if (a.urgent) fig("urgent");
    if (!speaking && !call.on && !call.starting) fig("say", speech(a).map(function (x) { return x.text; }).join(" "));
  }
  function status(t) { var el = qs("#o-status"); if (el) el.textContent = t || ""; }
  function voices(lang) { try { return synth.getVoices().filter(function (v) { return v.lang.replace("_", "-").toLowerCase().indexOf(lang) === 0; }); } catch (e) { return []; } }
  /* The phone's own voice, for sites that switch it on (omar.deviceVoice in config.js): a man's voice where the phone has one. */
  function pickVoice() {
    var lang = A.lang(), want = ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-US")).toLowerCase(), list = voices(lang);
    var male = /maged|majed|tarik|hamed|taim|omar|naayf|shakir|fahed|aaron|alex|fred|guy|davis|tony|jason|eric|daniel|george|ryan|arthur|oliver|thomas|(?:^|[^e])male/i;
    var by1 = function (f) { return list.filter(f)[0]; }, exact = function (v) { return v.lang.replace("_", "-").toLowerCase() === want; };
    var hit = by1(function (v) { return exact(v) && male.test(v.name); }) || by1(function (v) { return male.test(v.name); });
    return { voice: hit || by1(exact) || list[0] || null, own: !!hit };
  }
  /* Phones let a page play sound only after a tap. The first tap opens the recordings, and the phone's voice where it is switched on. */
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { if (CO.deviceVoice && synth) { var u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } } catch (e) {}
    try { if (clipSet()) { player = player || new Audio(); player.src = SILENT; var pr = player.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
  }
  function clipSet() { var c = clips && clips.omar; return c && c[A.lang()] && Object.keys(c[A.lang()]).length ? c[A.lang()] : null; }
  /* The recordings of an answer, when every line of it has one that still matches the reviewed text (see tools/omar-voice.mjs). */
  function recorded(a) {
    var set = clipSet(), lines = a && a.parts && a.parts.length ? speech(a) : [], list;
    if (!set || !lines.length) return null;
    list = lines.map(function (x) { var c = set[x.id]; return c && c.src && c.h === fingerprint(x.text) ? c.src : ""; });
    return list.every(function (x) { return x; }) ? list : null;
  }
  /* Whether an answer can be heard: from its recordings, or from the phone's own voice where the settings allow it. */
  function canHear(a) { return !!recorded(a) || (!!CO.deviceVoice && !!synth && typeof window.SpeechSynthesisUtterance === "function"); }
  function stopSpeak() {
    clearInterval(watch); watch = null;
    try { if (synth) synth.cancel(); } catch (e) {}
    if (player) { player.onended = player.onerror = player.onplay = null; try { player.pause(); } catch (e) {} }
    if (!call.on && !call.starting) setState(listening ? "listening" : "idle");
  }
  /* Reads a reviewed answer aloud. Recordings play by themselves. The phone's own voice is heard only when the visitor
     presses "Listen" and the settings allow it. In a live conversation Dr Omar's own voice does the talking. */
  function speak(a, wanted) {
    stopSpeak(); if (!a || !a.parts.length || call.on || call.starting) return;
    var lines = speech(a), lang = A.lang(), k = 0, done = function () { setState("idle"); }, list = recorded(a);
    if (!lines.length) return;
    if (muted && !wanted) { gestureFor(a, false); return; }
    if (list) {
      player = player || new Audio(); player.preload = "auto";
      var next = function () { if (k >= list.length) { done(); return; } try { player.src = list[k++]; var pr = player.play(); if (pr && pr.catch) pr.catch(done); } catch (e) { done(); } };
      player.onplay = function () { if (state !== "speaking") { setState("speaking"); gestureFor(a, true); } var p = player; fig("line", (lines[k - 1] || {}).text, function () { return p.currentTime * 1000; }); }; player.onended = next; player.onerror = done;
      next(); return;
    }
    if (!wanted || !CO.deviceVoice || !synth || typeof window.SpeechSynthesisUtterance !== "function") { gestureFor(a, false); return; }
    if (lang === "ar" && voices("ar").length === 0 && synth.getVoices().length > 0) { status(L("لا يوجد صوت عربي على هذا الجهاز، فالإجابة مكتوبة فقط.", "This device has no Arabic voice, so the answer is in writing only.")); gestureFor(a, false); return; }
    var n = lines.length, fin = 0, pv = pickVoice();
    lines.forEach(function (p) {
      var u = new SpeechSynthesisUtterance(p.text);
      u.lang = pv.voice ? pv.voice.lang : ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-US")); if (pv.voice) u.voice = pv.voice;
      u.rate = 1; u.pitch = pv.own ? 1 : 0.9;
      u.onstart = function () { if (state !== "speaking") { setState("speaking"); gestureFor(a, true); } fig("line", p.text); };
      u.onend = u.onerror = function () { fin++; if (fin >= n) { clearInterval(watch); watch = null; done(); } };
      try { synth.speak(u); } catch (e) {}
    });
    var seen = false; watch = setInterval(function () { if (synth.speaking) seen = true; else if (seen) { clearInterval(watch); watch = null; done(); } }, 600);
    setTimeout(function () { if (state !== "speaking") gestureFor(a, false); }, 900);
  }
  function fingerprint(text) { var h = 0x811c9dc5, i; text = String(text || "").replace(/\s+/g, " ").trim(); for (i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul ? Math.imul(h, 0x01000193) >>> 0 : ((h * 0x01000193) >>> 0); } return ("0000000" + h.toString(16)).slice(-8); }
  DW.omarPrint = fingerprint;
  function loadClips() {
    if (clips !== null || !CO.clips || !/^https?:$/.test(location.protocol)) return;
    clips = {}; fetch(CO.clips, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { j = j || {}; clips = j.omar ? j : { omar: j }; if (clipSet() && A.route() === "omar") paint(false); }).catch(function () { clips = {}; });
  }
  /* Leaving the page hangs up: the microphone closes and nothing more is sent. What was said stays on the page for the visitor's return. */
  DW.leave = function (p) { if (p !== "omar") { fig("leave"); if (rec && listening) { try { rec.abort(); } catch (e) {} } listening = false; liveOff(); Live.stopChat(); stopSpeak(); clearInterval(ticker); ticker = null; } };

  /* =============================== THE CONVERSATION ===============================
     A conversation is short on purpose: after some minutes he offers the summary, and a little later he closes with it. */
  function limit() { var s = CO.session || {}, e = Math.max(0, +s.end || 0), n = Math.max(0, +s.nudge || 0); return { end: e * 60000, nudge: e && n < e ? n * 60000 : 0 }; }
  function elapsed() { return sess.t0 ? Date.now() - sess.t0 + sess.skew : 0; }
  function busy() { return state !== "idle" || listening || call.on || call.starting || Live.busy(); }
  function note(a) {
    /* the lines of this answer that belong in the summary */
    if (!a || !a.ok) return;
    a.parts.forEach(function (p) { if (resolve(p.id) && sess.ids.indexOf(p.id) < 0) sess.ids.push(p.id); });
    (a.notes || []).forEach(function (k) { if (sess.ids.indexOf("gl." + k) < 0) sess.ids.push("gl." + k); });
  }
  function sessLine() {
    var el = qs("#o-sess"), lim = limit(), t, left; if (!el) return;
    if (!lim.end) { el.hidden = true; return; }
    t = elapsed(); left = Math.max(0, Math.ceil((lim.end - t) / 60000));
    el.className = "osess" + (sess.ended ? " done" : sess.t0 ? " on" : "");
    var span = lim.nudge ? L("من " + lim.nudge / 60000 + " إلى " + lim.end / 60000 + " دقائق", lim.nudge / 60000 + " to " + lim.end / 60000 + " minutes") : L("حتى " + lim.end / 60000 + " دقائق", "up to " + lim.end / 60000 + " minutes");
    el.innerHTML = '<span>' + (sess.ended ? L("انتهت المحادثة. خلاصتك في آخرها.", "The conversation has ended. Your summary is at the end of it.") : !sess.t0 ? L("محادثة قصيرة، " + span + "، وفي آخرها خلاصة تأخذها معك.", "A short conversation, " + span + ", with a summary to take with you at the end.") : left <= 1 ? L("بقيت دقيقة تقريباً.", "About a minute left.") : L("بقي نحو " + left + " دقائق.", "About " + left + " minutes left.")) +
      '</span><i aria-hidden="true"><b style="width:' + (sess.ended ? 100 : Math.min(100, Math.round(t / lim.end * 100))) + '%"></b></i>';
  }
  function tick() {
    var lim = limit(), t = elapsed();
    sessLine();
    if (!lim.end || sess.ended || !sess.t0 || A.route() !== "omar") return;
    if (call.on) {
      /* a live conversation is told when a minute is left, and is closed a little after its time */
      if (!call.warned && t >= lim.end - 70000) { call.warned = true; Live.tell("About one minute of this conversation is left. Close it now in the usual order: the recap made for the person, one step for today, the note about the written summary on the page, and a warm goodbye."); }
      if (t >= lim.end + 20000) closeTalk("time");
      return;
    }
    if (busy()) return;
    if (t >= lim.end) closeTalk("time");
    else if (lim.nudge && t >= lim.nudge && !sess.nudged) { sess.nudged = true; var a = ans({ id: "nudge", intent: "nudge", ok: true, parts: [sp("nudge")], chips: [{ t: T(O.label.end), end: 1 }] }); talk.push({ a: a }); paint(true); speak(a); }
  }
  function closeTalk(why) {
    if (sess.ended) return;
    sess.ended = true; if (rec && listening) { try { rec.abort(); } catch (e) {} } liveOff(); Live.stopChat(); stopSpeak();
    var d = sess.ids.length ? recData(sess.ids, A.clock()) : null, code = d && d.n ? pack(sess.ids, A.clock()) : "";
    sess.rec = code ? { d: d, code: code } : null; keep(code);
    var a = ans({ id: code ? "close" : "close.empty", intent: "close", ok: true, parts: [sp(code ? "close" : "closeEmpty")], rec: sess.rec });
    talk.push({ a: a }); paint(true); speak(a); drawQR(code); fig("moment", "farewell");
    A.send("omar-session", { n: asked, m: Math.round(elapsed() / 60000), k: why, r: d ? d.n : 0 });
  }
  function newTalk() {
    liveOff(); Live.reset(); stopSpeak(); fresh(); keep(""); store.set("dw-omar-log", []);
    talk.push({ a: DW.omarHello(false) }); talkLang = A.lang();
    if (A.route() === "omar") A.render(true);
  }
  /* For reviewers and tests: move the conversation clock forward. */
  DW.omarSkip = function (ms) { if (!sess.t0) sess.t0 = Date.now(); sess.skew += ms; tick(); };

  /* =============================== THE PAGE =============================== */
  var HANG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 14.800c5-4.800 12-4.800 17 0l-2.400 2.400-3.100-1.600v-2.300a10 10 0 0 0-6 0v2.300l-3.100 1.600z"/></svg>';
  var wish = null;   /* what the visitor was about to do when the notice came up */
  function chipsHTML(list) { return (list || []).map(function (c) { return '<button class="chip' + (c.end ? " end" : "") + '" data-act="' + (c.end ? "o-end" : "o-chip") + '" data-v="' + esc(c.v || "") + '" data-i="' + esc(c.more ? "more" : c.i || "") + '">' + esc(c.t) + "</button>"; }).join(""); }
  function nextChips() {
    var last = talk.length ? talk[talk.length - 1] : null;
    if (last && last.a && last.a.chips && last.a.chips.length) return last.a.chips;
    if (last && last.ai && ctx.v && A.isOpen(ctx.v)) return chipsFor(A.vac(ctx.v), ctx.last || "");
    return startChips();
  }
  function at(x) { for (var i = talk.length - 1; i >= 0; i--) if (talk[i].ai === x) return i; return -1; }
  function trim() { if (talk.length > 40) talk = talk.slice(-40); }
  /* A live reply, as text: one paragraph for each line he wrote. */
  function aiText(t) { return esc(t).split("\n").map(function (l) { return l ? '<p dir="auto">' + l + "</p>" : ""; }).join(""); }
  function aiHTML(x, i) {
    var v = x.v && A.vac(x.v), ids = x.refs || [];
    return '<div class="obub him ai' + (x.busy ? " busy" : "") + '" id="o-ai-' + i + '"' + (v ? ' style="--deep:' + v.deep + ";--bg:" + v.bg + '"' : "") + '><div class="ohd">' + whoHTML() +
      '<span class="otag olv">' + (x.voice ? L("بصوته الحيّ", "Live voice") : L("رد حيّ", "Live reply")) + "</span>" + (v ? '<span class="otag">' + A.nameHTML(T(v.vac)) + "</span>" : "") + "</div>" +
      '<div class="oai">' + (x.text ? aiText(x.text) : '<p class="odots" role="img" aria-label="' + L("د. عمر يكتب", "Dr Omar is writing") + '"><i></i><i></i><i></i></p>') + "</div>" +
      (x.busy ? "" : '<div class="ofoot">' + (ids.length ? '<span class="osrc"><b>' + (ids.length > 1 ? L("المصادر: ", "Sources: ") : L("المصدر: ", "Source: ")) + "</b>" + A.refNames(ids) + "</span>" : "") +
        (v ? '<a class="small" href="' + link(v.id) + '">' + L("اقرأ النشرة كاملة", "Read the full leaflet") + "</a>" : "") +
        '<span class="small oainote">' + L("رد بالذكاء الاصطناعي من ملف المعلومات الذي راجعه المختصون.", "An AI reply, drawn from the knowledge file that specialists reviewed.") + "</span></div>") + "</div>";
  }
  function handOver(m, i) { var b = i > 0 ? talk[i - 1] : null; return b && b.q && hand[b.q] && DW.doctors && !(m.ai && m.ai.busy) && !(m.a && m.a.urgent) ? DW.doctors.handHTML() : ""; }
  function logHTML() { return talk.map(function (m, i) { return m.q ? '<div class="obub me" dir="auto">' + esc(m.q) + "</div>" : (m.ai ? aiHTML(m.ai, i) : answerHTML(m.a, i)) + handOver(m, i); }).join(""); }
  /* The subtitle: his latest words in large type, beside a small face, for as long as he is on the line. */
  function caption(t) {
    var box = qs("#o-cap"), p = qs("#o-cap-t"); if (!box || !p) return;
    if (!call.on) { box.hidden = true; p.textContent = ""; return; }
    box.hidden = false; p.textContent = t || L("أسمعك، تفضّل.", "I'm listening. Go ahead.");
  }
  /* The buttons around the conversation follow its state. */
  function controls() {
    var st = qs("#o-stage"), t = qs("#o-talk"), mm = qs("#o-micmute"), mu = qs("#o-mute"), en = qs("#o-end"), dm = qs("#o-mic"), form = qs("#o-form"), inp = qs("#o-q"), busyCall = call.on || call.starting, voiceOK = Live.canVoice();
    if (st) st.setAttribute("data-call", call.on ? "on" : call.starting ? "starting" : "off");
    /* in a call his voice is already heard, so a screen reader does not read the same words over it */
    var lg = qs("#o-log"); if (lg) lg.setAttribute("aria-live", call.on ? "off" : "polite");
    if (t) {
      t.hidden = sess.ended || !voiceOK; t.classList.toggle("hang", busyCall);
      t.innerHTML = busyCall ? HANG + "<span>" + (call.starting ? L("ألغِ الاتصال", "Cancel") : L("أنهِ المكالمة", "Hang up")) + "</span>" : icon("omar") + "<span>" + L("تحدّث مع د. عمر", "Talk with Dr Omar") + "</span>";
    }
    if (mm) { mm.hidden = !call.on; mm.setAttribute("aria-pressed", String(!call.mic)); mm.textContent = call.mic ? L("أغلق ميكروفوني", "Mute my microphone") : L("افتح ميكروفوني", "Unmute my microphone"); }
    if (mu) { mu.hidden = !(call.on || clipSet()); mu.setAttribute("aria-pressed", String(!muted)); mu.textContent = muted ? L("الصوت مغلق", "Sound off") : L("الصوت يعمل", "Sound on"); }
    if (en) en.hidden = sess.ended || asked < 1;
    if (dm) dm.hidden = voiceOK || !SR;
    if (form) form.classList.toggle("nomic", voiceOK || !SR);
    if (inp) inp.placeholder = call.on ? L("أو اكتب هنا، وبيجاوبك بصوته", "Or type here, and he answers aloud") : L("اكتب سؤالك هنا", "Type your question here");
  }
  function paint(scroll) {
    var log = qs("#o-log"), ch = qs("#o-chips"), form = qs("#o-form"), over = qs("#o-over"); if (!log) return;
    log.innerHTML = logHTML();
    if (ch) ch.innerHTML = sess.ended ? "" : chipsHTML(nextChips());
    if (form) form.hidden = sess.ended; if (over) over.hidden = !sess.ended;
    qsa("#o-log img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    if (sess.rec) drawQR(sess.rec.code);
    A.wmFix();
    sessLine(); controls();
    if (scroll && log.lastElementChild) { try { (qs("#o-log .obub:last-of-type") || log.lastElementChild).scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {} }
  }
  /* The last questions stay on this device for the feedback page, each with its reviewed answer. A live reply is not kept. */
  function remember(q, a) {
    if (!a || !a.ok || a.intent === "greet" || a.intent === "thanks" || a.intent === "bye" || a.intent === "identity" || a.intent === "close") return;
    var log = store.get("dw-omar-log", []); log.push({ t: Date.now(), q: String(q).slice(0, 140), v: a.v || "", i: a.intent, a: DW.omarText(a).slice(0, 420) }); store.set("dw-omar-log", log.slice(-8));
  }
  /* A reviewed answer from the device. quiet: it is shown without being read aloud. */
  function respond(q, a, quiet) {
    if (sess.ended) return;
    if (a.intent === "end") { talk.push({ q: q }); closeTalk("asked"); return; }
    if (!sess.t0) sess.t0 = Date.now();
    talk.push({ q: q }); talk.push({ a: a }); asked++; trim();
    note(a); remember(q, a);
    if (!call.on && !call.starting) setState("idle");
    paint(true);
    if (quiet || call.on) gestureFor(a, false); else speak(a);
    if (a.ok && a.intent !== "greet") {
      /* the live conversation is told what the page has just shown, so that Dr Omar can carry on from it */
      Live.remember("user", q); Live.remember("agent", DW.omarText(a));
      if (call.on) Live.tell('The person asked: "' + q + '". The page showed this reviewed answer in writing: ' + DW.omarText(a).slice(0, 500));
    }
    A.send("omar", { v: a.v || "", k: a.intent || "", ok: a.ok ? 1 : 0 });
    if (asked >= 3 && DW.kit) DW.kit.award("omar");
  }
  function unknown() { return present(ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() }), ctx); }
  /* The open vaccines that a text names outright. */
  function namedIn(text) {
    var t = norm(text), toks = tokset(t, true), ix = index(), out = [];
    A.VIDS.forEach(function (v) { if (A.isOpen(v) && (ix.topics[v] || []).some(function (k) { return hit(t, toks, k); })) out.push(v); });
    return out;
  }
  /* What a live reply leaves behind: the sources of the reviewed lines that match the question, and the lines the summary will carry. */
  function settle(x, q, a) {
    var named = namedIn(String(q || "") + " " + x.text), ids = a && a.ok && !a.nosrc ? A.srcList(a.refs.concat(a.crefs)) : [];
    if (!x.v) x.v = a && a.v && A.isOpen(a.v) ? a.v : named[0] || "";
    if (!ids.length && x.v) ids = A.srcList(A.vac(x.v).src || []).slice(0, 3);
    x.refs = ids;
    if (a) note(a);
    named.forEach(function (id) { [id + ".plain", id + ".step"].forEach(function (k) { if (resolve(k) && sess.ids.indexOf(k) < 0) sess.ids.push(k); }); });
  }
  /* What the page knows and Dr Omar should know as a live conversation begins. */
  function sceneNote() {
    var cs = A.currentSeason(), two = season2(), me = Object.keys(ctx.me || {}).filter(function (k) { return ctx.me[k]; }), t = "";
    if (cs && two.length) t = 'The open season of the campaign is "' + cs.s.name.en + '", with ' + two.map(function (v) { return "the " + A.lc(v.vac.en); }).join(" and ") + ". When the person has no particular vaccine in mind, start from these.";
    if (me.length) t += " On the page the person marked: " + me.map(function (k) { var m = (O.me || []).filter(function (y) { return y.id === k; })[0]; return m ? m.label.en : k; }).join(", ") + ".";
    return t;
  }
  /* A typed question, answered in writing by the live service. a: the reviewed answer kept in hand, in case the service does not reply. */
  function askLive(q, a) {
    if (sess.ended) return;
    if (!sess.t0) sess.t0 = Date.now();
    var x = { text: "", busy: true, v: "", refs: [] };
    talk.push({ q: q }); talk.push({ ai: x }); asked++; trim();
    paint(true); setState("thinking");
    Live.ask(q, A.lang(), {
      note: sceneNote(),
      onPart: function (t) { x.text = t; var el = qs("#o-ai-" + at(x) + " .oai"); if (el) el.innerHTML = aiText(t); if (state !== "speaking") setState("speaking"); }
    }).then(function (t) {
      x.text = t; x.busy = false; settle(x, q, a); remember(q, a);
      setState("idle"); paint(true); gesture("nod", 900);
      A.send("omar", { v: x.v || "", k: "live", ok: 1 });
      if (asked >= 3 && DW.kit) DW.kit.award("omar");
    }, function () {
      /* no live reply: the reviewed answer takes its place */
      var k = at(x); if (k >= 0) talk.splice(k, 1, { a: a }); else talk.push({ a: a });
      note(a); remember(q, a); setState("idle"); paint(true); speak(a);
      status(L("تعذّر الرد الحيّ الآن، فهذه إجابة من نشرات الحملة المراجَعة.", "The live reply is not available right now, so this answer comes from the campaign's reviewed leaflets."));
      A.send("omar", { v: a.v || "", k: a.intent || "", ok: a.ok ? 1 : 0 });
    });
  }
  /* A typed question while he is on the line: he answers it aloud. */
  function sayInCall(q, a) {
    call.typed = q; call.typedAt = Date.now();
    if (!Live.say(q)) { respond(q, a); return; }
    talk.push({ q: q }); asked++; trim(); call.shadow = a; call.lastQ = q;
    paint(true);
  }
  /* device: answer from the reviewed lines on the device, whatever else is available. */
  function submit(q, device) {
    q = String(q || "").trim(); if (!q || sess.ended) return;
    var inp = qs("#o-q"), a;
    if (Live.busy()) { if (inp) inp.value = q; status(L("لحظة، د. عمر يجيب…", "One moment, Dr Omar is answering…")); return; }
    if (inp) inp.value = "";
    status(""); stopSpeak();
    a = DW.omarAsk(q, ctx) || unknown();
    if (a.intent !== "emergency" && a.intent !== "end" && DW.doctors && DW.doctors.toSalma(q)) hand[q] = 1;
    /* danger signs and "that is all" never wait for a service */
    if (a.intent === "emergency" || a.intent === "end") { if (call.on && a.intent === "emergency") { call.typed = q; call.typedAt = Date.now(); Live.say(q); } respond(q, a, true); return; }
    if (call.on) { sayInCall(q, a); return; }
    if (!device && Live.canChat() && Live.consent() === "") { askConsent({ k: "chat", q: q, a: a }); return; }
    if (!device && Live.canChat() && Live.consent() === "1") { askLive(q, a); return; }
    setState("thinking"); setTimeout(function () { respond(q, a); }, 90);
  }

  /* ---------- the notice before anything is sent to the voice service ---------- */
  function consentHTML() {
    return '<div class="oconsent" id="o-consent" role="group" aria-labelledby="o-consent-h" hidden><h2 id="o-consent-h">' + L("قبل المحادثة الحيّة", "Before the live conversation") + '</h2><ul class="clean"><li>' +
      L("صوت د. عمر الحيّ وردوده المكتوبة يعملان عبر خدمة صوتية تعمل بالذكاء الاصطناعي. ما تقوله أو تكتبه يُرسَل إليها ليجيبك.", "Dr Omar's live voice and his written replies run on an AI voice service. What you say or type is sent to it so that he can answer you.") + "</li><li>" +
      L("صوتك لا يُسجَّل. يُحفظ نص المحادثة 30 يوماً لمراجعة جودة الإجابات ثم يُحذف.", "Your voice is not recorded. The written text of the conversation is kept for 30 days to check the quality of answers, then deleted.") + "</li><li>" +
      L("لا تذكر اسمك ولا رقم هاتفك ولا أي معلومة خاصة.", "Please do not give your name, your phone number or any private detail.") + "</li><li>" +
      L("د. عمر ذكاء اصطناعي: يعطي معلومات عامة من محتوى راجعه مختصون، ولا يشخّص. في الطوارئ اتصل على 911.", "Dr Omar is an AI. He gives general information from content that specialists reviewed, and he does not diagnose. In an emergency call 911.") + '</li></ul><div class="row"><button class="btn" type="button" data-act="o-agree">' +
      L("موافق، ابدأ", "I agree, start") + '</button><button class="btn line" type="button" data-act="o-decline">' + L("لا شكراً، أجبني من هذا الجهاز", "No thanks, answer from this device") + "</button></div></div>";
  }
  function askConsent(w) {
    wish = w; var el = qs("#o-consent"), b; if (!el) { if (w && w.k === "chat") respond(w.q, w.a); return; }
    el.hidden = false;
    try { el.scrollIntoView({ behavior: "smooth", block: "center" }); b = qs("#o-consent .btn"); if (b) b.focus({ preventScroll: true }); } catch (e) {}
  }
  DW.acts["o-agree"] = function () {
    var el = qs("#o-consent"), w = wish; wish = null; Live.setConsent(true); if (el) el.hidden = true; unlock();
    if (w && w.k === "chat") askLive(w.q, w.a); else if (w && w.k === "voice") talkStart();
  };
  DW.acts["o-decline"] = function () {
    var el = qs("#o-consent"), w = wish; wish = null; Live.setConsent(false); if (el) el.hidden = true;
    if (w && w.k === "chat") { setState("thinking"); setTimeout(function () { respond(w.q, w.a); }, 90); }
    else status(L("تمام. اكتب سؤالك أو اختر من الأسئلة، والإجابات من نشرات الحملة المراجَعة.", "No problem. Type your question or pick one below. The answers come from the campaign's reviewed leaflets."));
  };

  /* ---------- the live voice conversation ---------- */
  /* What the visitor said, as the service heard it. The reviewed lines that match it are kept for the summary. */
  function heard(text) {
    if (!call.on || sess.ended) return;
    /* a typed message comes back as heard: it is on the page already */
    if (call.typed && Date.now() - call.typedAt < 20000 && norm(text) === norm(call.typed)) { call.typed = ""; return; }
    var a = null; try { a = DW.omarAsk(text, ctx); } catch (e) {}
    if (a && a.intent === "end") a = null;
    talk.push({ q: text }); asked++; call.shadow = a; call.lastQ = text;
    if (a && a.intent === "emergency") { talk.push({ a: a }); call.shadow = null; }
    trim(); paint(true);
  }
  /* What Dr Omar said. first: his greeting. */
  function said(text, first) {
    if (!call.on || sess.ended || !text) return;
    var a = first ? null : call.shadow, q = first ? "" : call.lastQ, x = { text: text, voice: true, v: "", refs: [] };
    call.got = true; call.shadow = null; call.lastQ = "";
    talk.push({ ai: x }); settle(x, q, a); if (a) remember(q, a);
    trim(); paint(true); caption(text);
    if (asked >= 3 && DW.kit) DW.kit.award("omar");
  }
  /* The page's side of hanging up. ended: the line is already closed. */
  function liveOff(ended) {
    var was = call.on || call.starting;
    call.on = false; call.starting = false; call.heard = false; call.shadow = null; call.lastQ = ""; call.typed = "";
    if (!ended) Live.stopVoice();
    if (was) { setState("idle"); caption(""); controls(); }
  }
  function talkStart() {
    if (call.on || call.starting || sess.ended) return;
    if (!Live.canVoice()) { status(L("المحادثة الصوتية غير متاحة في هذا المتصفح. اكتب سؤالك.", "The voice conversation is not available in this browser. Type your question.")); return; }
    if (Live.consent() !== "1") { askConsent({ k: "voice" }); return; }
    stopSpeak(); if (rec && listening) { try { rec.abort(); } catch (e) {} }
    call.starting = true; call.heard = false; call.warned = false; call.got = false; call.shadow = null; call.lastQ = ""; call.mic = true; call.t0 = Date.now();
    controls(); setState("thinking"); status(L("جارٍ الاتصال بالدكتور عمر…", "Connecting to Dr Omar…"));
    Live.startVoice(A.lang(), {
      onConnect: function () {
        call.starting = false; call.on = true; if (!sess.t0) sess.t0 = Date.now();
        setState("listening"); controls(); caption("");
        status(L("د. عمر معك. تكلّم براحتك، أو اكتب.", "Dr Omar is with you. Speak freely, or type."));
        var n = sceneNote(); if (n) Live.tell(n);
        if (muted) Live.sound(false);
        A.send("omar-live", { k: "start" });
      },
      onMode: function (m) {
        if (!call.on) return;
        setState(m === "speaking" ? "speaking" : "listening");
        status(m === "speaking" ? L("د. عمر يتكلم…", "Dr Omar is speaking…") : call.mic ? L("أسمعك…", "Listening…") : L("ميكروفونك مغلق. اكتب، أو افتح الميكروفون.", "Your microphone is off. Type, or unmute it."));
      },
      onLevel: mouthLevel,
      onUser: heard,
      onAgent: said,
      onCorrect: function (t) { var k, m = null; for (k = talk.length - 1; k >= 0 && !m; k--) if (talk[k].ai && talk[k].ai.voice) m = talk[k].ai; if (m && t) { m.text = t; paint(false); caption(t); } },
      onEnd: function (reason) {
        var got = call.got, secs = Math.round((Date.now() - call.t0) / 1000);
        liveOff(true); A.send("omar-live", { k: "end", w: reason || "", s: secs });
        if (sess.ended) return;
        /* he closed the conversation himself, or its time ran out: the summary follows. A line that dropped stays open. */
        if (reason === "agent" && got) { closeTalk("agent"); return; }
        status(got ? L("انقطع الاتصال. اضغط «تحدّث مع د. عمر» لتكمل، أو اكتب سؤالك.", "The line dropped. Press Talk with Dr Omar to carry on, or type your question.") : L("تعذّر بدء المحادثة الصوتية الآن. اكتب سؤالك وسيجيبك د. عمر كتابةً.", "The voice conversation could not start right now. Type your question and Dr Omar will answer in writing."));
        paint(false);
      }
    }).then(function (ok) { if (ok === false) { call.starting = false; controls(); } }, function (e) {
      var k = e && e.kind;
      call.starting = false; call.on = false; setState("idle"); controls(); caption("");
      status(k === "denied" ? L("لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح ثم اضغط «تحدّث مع د. عمر» من جديد، أو اكتب سؤالك.", "The microphone was not allowed. Allow it in the browser settings and press Talk with Dr Omar again, or type your question.") :
        k === "nomic" ? L("لم أجد ميكروفوناً في هذا الجهاز. اكتب سؤالك.", "No microphone was found on this device. Type your question.") :
        L("تعذّر بدء المحادثة الصوتية الآن. اكتب سؤالك وسيجيبك د. عمر كتابةً.", "The voice conversation could not start right now. Type your question and Dr Omar will answer in writing."));
      A.send("omar-live", { k: "fail", w: k || "" });
    });
  }

  /* Inside a frame the microphone is closed, so the button there opens Dr Omar at the site's public address, in the same edition. */
  function ownPage() {
    var home = String(C.siteUrl || (C.live && C.live.page) || "").replace(/\/+$/, "");
    return (home ? home + "/" : "") + "omar.html?lang=" + A.lang() + (DW.edition && DW.edition() === "omar" ? "&edition=omar" : "");
  }

  DW.pages.omar = function () {
    var two = season2(), cs = A.currentSeason(), me = ctx.me || {}, voiceOK = Live.canVoice(), live = voiceOK || Live.canChat(), boxed = Live.allowed() && A.framed;
    if (talkLang !== A.lang()) { liveOff(); Live.reset(); fresh(); keep(""); talkLang = A.lang(); }
    if (!talk.length) talk.push({ a: DW.omarHello(false) });
    return '<section class="opage"><div class="wrap">' + (DW.doctors ? DW.doctors.switchHTML() : "") + '<div class="ostage" id="o-stage" data-state="idle" data-call="off"><div class="oface">' + DW.omarFigure("p") + '<span class="oair">' + L("مباشر", "Live") + "</span></div>" +
      '<div class="stack ometa"><div><h1 id="o-name">' + T(CO.name) + '</h1><span class="orole" id="o-role">' + T(CO.role) + "</span></div><p class=\"small\">" +
      (live ? L("تحدّث معه بصوتك أو اكتب له، بالعربية أو بالإنجليزية. يجيبك بكلامه من محتوى الحملة الذي راجعه أعضاء هيئة التدريس، وكلامه يظهر مكتوباً وهو يتكلم. معلوماته للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "Talk with him or type to him, in Arabic or in English. He answers in his own words from the campaign content that faculty reviewed, and his words appear in writing as he speaks. His information is for awareness and does not replace advice from your doctor or pharmacist.") :
        L("اكتب له سؤالك أو اختر من الأسئلة. يجيبك من نشرات الحملة التي يراجعها أعضاء هيئة التدريس، ومصدر كل معلومة مكتوب تحتها. معلوماته للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "Type your question or pick one below. He answers from the campaign leaflets, which faculty review, and the source of every fact is written beneath it. His information is for awareness and does not replace advice from your doctor or pharmacist.")) + "</p>" +
      '<div class="row ocall"><button class="btn big otalk" type="button" data-act="o-talk" id="o-talk"' + (voiceOK && !sess.ended ? "" : " hidden") + ">" + icon("omar") + "<span>" + L("تحدّث مع د. عمر", "Talk with Dr Omar") + '</span></button><button class="chip" type="button" data-act="o-micmute" id="o-micmute" aria-pressed="false" hidden></button><button class="chip" type="button" data-act="o-mute" id="o-mute" aria-pressed="' + (!muted) + '" hidden></button><button class="chip end" type="button" data-act="o-end" id="o-end"' + (sess.ended || asked < 1 ? " hidden" : "") + ">" + L("أنهِ المحادثة وخذ خلاصتك", "End and take your summary") + "</button></div>" +
      (boxed ? '<p class="small onew"><a class="btn line" href="' + esc(ownPage()) + '" target="_blank" rel="noopener">' + icon("omar") + L("افتح د. عمر في صفحة مستقلة لتتحدث معه بصوتك", "Open Dr Omar on his own page to talk with him") + "</a></p>" : "") +
      '<div class="row olang" role="group" aria-label="' + L("لغة المحادثة", "Language of the conversation") + '"><span class="small">' + L("يتكلم د. عمر:", "Dr Omar speaks:") + '</span><button class="chip" type="button" data-act="o-lang" data-l="ar" lang="ar" aria-pressed="' + (A.lang() === "ar") + '">العربية</button><button class="chip" type="button" data-act="o-lang" data-l="en" lang="en" dir="ltr" aria-pressed="' + (A.lang() === "en") + '">English (US)</button></div>' +
      (cs ? '<div class="row oseason"><span class="small">' + L("موسم ", "Season: ") + "<b>" + T(cs.s.name) + "</b></span>" + two.map(function (v) { return '<a class="sticker" style="--bg:' + v.bg + '" href="' + link(v.id) + '">' + A.nameHTML(T(v.name)) + "</a>"; }).join("") + "</div>" : "") +
      '<div class="osess" id="o-sess"></div></div></div>' +
      '<div class="ocap" id="o-cap" hidden><span class="ocapface">' + DW.omarFigure("c") + '</span><div><b>' + T(CO.name) + '</b><p id="o-cap-t" dir="auto"></p></div></div>' +
      consentHTML() +
      '<div class="ome" role="group" aria-label="' + L("من يسأل؟", "Who is asking?") + '"><span class="small">' + L("ليجيبك بما يخصّك (اختياري، ويُنسى عند انتهاء المحادثة):", "So that he answers for you (optional, and forgotten when the conversation ends):") + "</span>" + (O.me || []).map(function (m) { return '<button class="chip" data-act="o-me" data-id="' + m.id + '" aria-pressed="' + (!!me[m.id]) + '">' + T(m.label) + "</button>"; }).join("") + "</div>" +
      '<div class="olog" id="o-log" aria-live="polite">' + logHTML() + '</div><div class="ochips" id="o-chips"></div>' +
      '<form class="oask' + (voiceOK || !SR ? " nomic" : "") + '" id="o-form" novalidate' + (sess.ended ? " hidden" : "") + '><button type="button" class="omic" data-act="o-mic" id="o-mic" aria-label="' + L("أملِ سؤالك", "Dictate your question") + '"' + (voiceOK || !SR ? " hidden" : "") + ">" + icon("omar") + '</button><label class="sr" for="o-q">' + L("سؤالك", "Your question") + '</label><input id="o-q" autocomplete="off" enterkeyhint="send" maxlength="240" placeholder="' + L("اكتب سؤالك هنا", "Type your question here") + '"><button type="submit" class="btn">' + L("اسأل", "Ask") + "</button></form>" +
      '<div class="oover" id="o-over"' + (sess.ended ? "" : " hidden") + '><button class="btn big" type="button" data-act="o-new">' + icon("omar") + T(O.label.fresh) + '</button><a class="btn line" href="' + link("feedback") + '">' + L("قل لنا رأيك", "Tell us what you think") + '</a><span class="small">' + L("المحادثة الجديدة تبدأ من أول، ويُمسح ما قيل في هذه من هذا الجهاز.", "A new conversation starts afresh, and what was said in this one is cleared from this device.") + '</span></div><p class="small" id="o-status" role="status"></p>' +
      '<details class="ohow"><summary>' + L("كيف يعمل د. عمر؟", "How Dr Omar works") + '</summary><ul class="clean"><li>' +
      L("د. عمر شخصية افتراضية يشغّلها الذكاء الاصطناعي، وليس طبيباً ولا صيدلانياً حقيقياً. يجيب عن كل الأسئلة بنفسه: المرض، ومن يحتاج المطعوم، والجرعات والمواعيد، وأين تجده وبكم، وما بعد الجرعة، والإشاعات.", "Dr Omar is a virtual character run by AI, not a real doctor or pharmacist. He answers every question himself: the disease, who needs the vaccine, doses and timing, where to find it and the price, what follows a dose, and rumours.") + "</li>" +
      (live ? "<li>" + L("في المحادثة الحيّة يسمعك ويجيبك بصوت طبيعي، وكلامه يظهر مكتوباً وهو يتكلم. والأسئلة المكتوبة يجيب عنها كتابةً. مصدره في الحالتين ملف المعلومات الذي راجعه أعضاء هيئة التدريس، ولا شيء غيره.", "In a live conversation he hears you and answers aloud in a natural voice, and his words appear in writing as he speaks. Typed questions get a written reply. Either way, his only source is the knowledge file that faculty reviewed.") + "</li><li>" +
        L("المحادثة الحيّة تعمل عبر خدمة صوتية تعمل بالذكاء الاصطناعي، ولا تبدأ إلا بعد موافقتك. صوتك لا يُسجَّل، ونص المحادثة يُحفظ 30 يوماً لمراجعة جودة الإجابات ثم يُحذف. لا تذكر اسمك ولا رقم هاتفك.", "The live conversation runs on an AI voice service and starts only after you agree. Your voice is not recorded, and the written text is kept for 30 days to check the quality of answers, then deleted. Do not give your name or phone number.") + "</li>" : "") + "<li>" +
      L("أزرار الأسئلة، وكل الإجابات من دون الخدمة الحيّة، سطور منقولة من نشرات الحملة كما هي، ومصدرها مكتوب تحتها. اسأل «شو مصدرك؟» لتظهر المراجع كاملة. وما لا يجد له جواباً موثّقاً يقول فيه: لا أعرف.", "The question buttons, and every answer given without the live service, are lines taken from the campaign leaflets as they stand, with the source written beneath. Ask 'what is your source?' to see the full references. Where he has no sourced answer, he says so.") + "</li><li>" +
      L("يجيب عن مطعومَي الموسم المفتوح وعن مطاعيم المواسم التي سبقته من نشراتها. مطاعيم المواسم القادمة تُفتح نشراتها في موعدها.", "From the leaflets he answers on the two vaccines of the open season and on those of earlier seasons. The leaflets of coming seasons open on their dates.") + "</li><li>" +
      L("المحادثة قصيرة، وفي آخرها خلاصة بما سألت عنه، من سطور النشرات المراجَعة. ترسلها أنت إلى واتساب أو تفتحها على هاتفك برمز. الموقع لا يطلب رقم هاتفك ولا يحفظ الخلاصة.", "The conversation is short, and it ends with a summary of what you asked about, made of reviewed leaflet lines. You send it to WhatsApp yourself, or open it on your phone with a code. The site does not ask for your phone number and does not keep the summary.") + "</li>" +
      (!voiceOK && SR ? "<li>" + L("عند الضغط على الميكروفون يحوّل متصفحك صوتك إلى نص عبر خدمة التعرّف على الكلام التابعة له.", "When you tap the microphone, your browser turns your voice into text through its own speech service.") + "</li>" : "") + "<li>" +
      L("لا يعطي نصيحة لحالة بعينها. في الطوارئ اتصل على 911.", "He gives no advice on individual cases. In an emergency call 911.") + "</li></ul></details>" +
      ((A.previewOn || A.review) && !A.full ? '<details class="ohow orev"><summary>' + L("للمراجعين: السطور المراجَعة التي يقولها د. عمر", "For reviewers: the reviewed lines Dr Omar says") + "</summary><p class=\"small\">" + L("هذه كل السطور المراجَعة التي يقولها بهذه اللغة، كل سطر باسمه. سطور النشرات منقولة كما هي. راجعها علمياً ولغوياً، ثم نزّل الملف لتسجيلها (انظر tools/omar-voice.mjs).", "These are all the reviewed lines he says in this language, each with its name. Leaflet lines are taken as they stand. Review them for content and language, then download the file to record them (see tools/omar-voice.mjs).") + "</p><p class=\"small\">" +
        (live ? L("المحادثة الحيّة تُحسب على حساب الحملة لدى الخدمة الصوتية: كل دقيقة صوت وكل رد مكتوب. تُفتح وتُغلق من ملف الإعدادات (live.on)، وتعليمات د. عمر في kb/dr-omar-instructions.md.", "The live conversation is charged to the campaign's account with the voice service: every voice minute and every written reply. It is switched on and off in the settings file (live.on), and Dr Omar's instructions are in kb/dr-omar-instructions.md.") : L("المحادثة الحيّة مغلقة في ملف الإعدادات (live.on).", "The live conversation is switched off in the settings file (live.on).")) +
        '</p><div class="row"><button class="btn line" type="button" data-act="o-lines">' + L("اعرض السطور", "Show the lines") + '</button>' + (A.framed ? "" : '<button class="btn line" type="button" data-act="o-dl">' + L("نزّل ملف السطور", "Download the lines file") + "</button>") + '<button class="btn line" type="button" data-act="o-skip">' + L("قدّم الوقت دقيقتين", "Move the clock two minutes on") + '</button></div><div id="o-lines"></div></details>' : "") + "</div></section>";
  };
  /* The subtitles sit just under the site's header, whatever its height. */
  function headRoom() { var top = qs("#top"); try { document.documentElement.style.setProperty("--head", (top ? top.offsetHeight : 0) + "px"); } catch (e) {} }
  window.addEventListener("resize", function () { if (A.route() === "omar") headRoom(); });
  DW.after.omar = function () {
    loadClips(); paint(false); Live.preload();
    var f = qs("#o-form"); if (f) f.addEventListener("submit", function (e) { e.preventDefault(); unlock(); submit(qs("#o-q").value); });
    headRoom(); if (call.on) { caption(""); setState(state); }
    qsa(".ofig img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    figureLater();
    if (synth && synth.onvoiceschanged !== undefined) synth.onvoiceschanged = function () {};
    clearInterval(ticker); ticker = setInterval(tick, 1000);
    if (asked < 1 && !sess.ended) setTimeout(function () { if (A.route() === "omar" && state === "idle") gesture("wave", 2300); }, 500);
    /* arriving from a leaflet: #omar?v=flu opens the conversation on that vaccine */
    var hv = /[?&]v=([a-z]+)/.exec(location.hash || ""), v0 = A.vac(DW.omarAbout || (hv && hv[1]) || "");
    DW.omarAbout = "";
    if (v0 && !sess.ended) {
      try { window.history.replaceState(null, "", location.pathname + location.search + "#omar"); } catch (e) {}
      var q0 = A.lang() === "ar" ? "احكيلي عن " + nm(v0) : "Tell me about the " + nm(v0);
      if (A.isOpen(v0.id)) { status(""); setState("thinking"); setTimeout(function () { respond(q0, DW.omarBuild(v0.id, "what", ctx)); }, 90); }
      else submit(q0, true);
    }
  };
  DW.acts["o-talk"] = function () {
    unlock();
    if (call.on || call.starting) { liveOff(); status(L("انتهت المكالمة. يمكنك أن تكتب سؤالك، أو تأخذ خلاصتك.", "The call has ended. You can type a question, or take your summary.")); paint(false); A.send("omar-live", { k: "hang" }); }
    else talkStart();
  };
  DW.acts["o-micmute"] = function () { if (!call.on) return; call.mic = !call.mic; Live.muteMic(!call.mic); controls(); status(call.mic ? L("أسمعك…", "Listening…") : L("ميكروفونك مغلق. اكتب، أو افتح الميكروفون.", "Your microphone is off. Type, or unmute it.")); };
  DW.acts["o-lang"] = function (el) { if (el.getAttribute("data-l") === A.lang()) return; liveOff(); DW.acts.lang(); };
  /* A question button. In a live conversation it is put to him. Otherwise its reviewed answer is shown at once. */
  DW.acts["o-chip"] = function (el) {
    unlock(); if (sess.ended) return;
    var v = el.getAttribute("data-v"), i = el.getAttribute("data-i"), t = el.textContent, a;
    if (call.on) { submit(t); return; }
    if (i === "more" || (v && A.isOpen(v))) { status(""); stopSpeak(); setState("thinking"); a = DW.omarBuild(v, i || "what", ctx); setTimeout(function () { respond(t, a); }, 90); }
    else submit(t, true);
  };
  DW.acts["o-end"] = function () { unlock(); if (asked >= 1) closeTalk("asked"); };
  DW.acts["o-new"] = function () { unlock(); newTalk(); };
  DW.acts["o-skip"] = function () { DW.omarSkip(120000); };
  DW.acts["o-about"] = function (el) { DW.omarAbout = el.getAttribute("data-v") || ""; };
  DW.acts["o-lines"] = function () {
    var el = qs("#o-lines"), all = DW.omarLines(), n = 0, bad = DW.omarUnsourced(); if (!el) return;
    all.forEach(function (x) { n += x.text.length; });
    el.innerHTML = '<p class="small"><b>' + L(all.length + " سطراً، " + n.toLocaleString("en-GB") + " حرفاً", all.length + " lines, " + n.toLocaleString("en-GB") + " characters") + "</b> " + (bad.length ? L("إجابات بلا مصدر: ", "Answers with no source: ") + esc(bad.join(", ")) : L("كل إجابة فيها معلومة تذكر مصدرها.", "Every answer that states a fact names its source.")) + "</p>" + all.map(function (x) { return '<div class="oline"><code dir="ltr">' + esc(x.id) + "</code><p>" + esc(x.text) + "</p></div>"; }).join("");
  };
  DW.acts["o-dl"] = function () {
    try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ lang: A.lang(), lines: DW.omarLines() }, null, 1)], { type: "application/json" })); a.download = "lines-" + A.lang() + ".json"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  };
  DW.acts["o-replay"] = function (el) { unlock(); var m = talk[+el.getAttribute("data-i")]; if (m && m.a) speak(m.a, true); };
  DW.acts["o-mute"] = function () { muted = !muted; store.set("dw-omar-mute", muted); if (muted) stopSpeak(); Live.sound(!muted); controls(); };
  DW.acts["o-me"] = function (el) {
    var id = el.getAttribute("data-id"), m; ctx.me = ctx.me || {}; ctx.me[id] = !ctx.me[id]; el.setAttribute("aria-pressed", !!ctx.me[id]);
    m = (O.me || []).filter(function (y) { return y.id === id; })[0];
    if (m && call.on) Live.tell("On the page the person " + (ctx.me[id] ? "marked" : "unmarked") + ": " + m.label.en + ".");
  };

  /* Dictation, for browsers and sites without the live voice: the browser turns speech into text, and the text is asked as if typed.
     The browser may offer several readings of what was said: he takes the one he can answer best. Jordanian Arabic first, then the Arabic the device does have. */
  function tongues() { var lang = A.lang(), first = (CO.listen || {})[lang], list = lang === "ar" ? ["ar-JO", "ar-SA", "ar-EG", "ar"] : ["en-US", "en-GB", "en"]; if (first) { list = list.filter(function (x) { return x !== first; }); list.unshift(first); } return list; }
  function bestOf(alts) {
    var top = alts[0] || "", score = -1;
    alts.forEach(function (t) {
      var a = null, s; try { a = DW.omarAsk(t, JSON.parse(JSON.stringify(ctx))); } catch (e) {}
      s = !a ? 0 : a.ok && a.intent !== "greet" ? 3 : a.intent === "which" || a.intent === "need" || a.intent === "rumours" ? 2 : a.intent === "clarify" ? 1 : a.ok ? 2 : 0;
      if (s > score) { score = s; top = t; }
    });
    return top;
  }
  DW.omarBest = bestOf;
  function listen(retry) {
    var lang = A.lang(), heard = "", alts = [], err = "", list = tongues(), fail = L("تعذّر تشغيل الميكروفون. اكتب سؤالك.", "The microphone could not start. Type your question.");
    try { rec = new SR(); } catch (e) { status(fail); return; }
    rec.lang = list[Math.min(langAt, list.length - 1)]; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
    rec.onstart = function () { listening = true; setState("listening"); var b = qs("#o-mic"); if (b) b.classList.add("on"); status(L("أسمعك. تكلّم الآن.", "Listening. Speak now.")); };
    rec.onresult = function (e) {
      var t = "", i, j, r;
      for (i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      heard = t; var inp = qs("#o-q"); if (inp) inp.value = t;
      if (e.results.length === 1 && e.results[0].isFinal) { r = e.results[0]; alts = []; for (j = 0; j < r.length; j++) if (r[j].transcript && alts.indexOf(r[j].transcript) < 0) alts.push(r[j].transcript); }
    };
    rec.onerror = function (e) { err = e.error || "error"; };
    rec.onend = function () {
      listening = false; setState("idle"); var b = qs("#o-mic"); if (b) b.classList.remove("on");
      if (err === "language-not-supported" && langAt < list.length - 1 && !retry) { langAt++; listen(true); return; }
      if (err === "not-allowed" || err === "service-not-allowed") status(L("لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب سؤالك.", "The microphone was not allowed. Allow it in the browser settings, or type your question."));
      else if (err === "network") status(L("خدمة التعرّف على الصوت غير متاحة الآن. اكتب سؤالك.", "The speech service is not available now. Type your question."));
      else if (!heard.trim()) status(L("لم أسمع شيئاً. اضغط الميكروفون وجرّب مرة ثانية، أو اكتب سؤالك.", "I did not hear anything. Tap the microphone and try again, or type your question."));
      else submit(alts.length > 1 ? bestOf(alts) : heard);
    };
    try { rec.start(); } catch (e) { status(fail); }
  }
  DW.acts["o-mic"] = function () {
    unlock(); if (sess.ended) return;
    if (listening) { try { rec.stop(); } catch (e) {} return; }
    if (!SR) { status(L("متصفحك لا يدعم التعرّف على الصوت. اكتب سؤالك، أو افتح الموقع في كروم أو سفاري.", "Your browser has no speech recognition. Type your question, or open the site in Chrome or Safari.")); var i = qs("#o-q"); if (i) i.focus(); return; }
    if (A.framed) { status(L("الميكروفون لا يعمل داخل صفحة معاينة مضمّنة. افتح الموقع على عنوانه المباشر لتسأل بصوتك، أو اكتب سؤالك هنا.", "The microphone does not work inside an embedded preview. Open the site at its own address to ask by voice, or type your question here.")); var fi = qs("#o-q"); if (fi) fi.focus(); return; }
    stopSpeak(); listen(false);
  };
  DW.omarState = function () { return { talk: talk, ctx: ctx, asked: asked, sess: sess, state: state, call: call }; };
})();
