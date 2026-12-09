// Dr Salma · the supervisor's logbook.
// What it does: signs the supervisor in, draws the figures the server keeps (answers by day, what could not be
//   settled, feedback) and records the specialists' sign-off for every reviewed answer and health topic.
// What it costs: nothing. It reads counts only; no person is identified anywhere in this page.

const $ = (id) => document.getElementById(id);
const SVG = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}
function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

const numberText = new Intl.NumberFormat("en-GB");
const n = (v) => numberText.format(Number(v) || 0);
// "1 answer", "3 answers"
const count = (v, one, many) => `${n(v)} ${Number(v) === 1 ? one : many}`;
const dayText = (day, long = false) => {
  const d = new Date(day + "T12:00:00Z");
  if (Number.isNaN(d.getTime())) return day;
  return new Intl.DateTimeFormat("en-GB", long ? { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" }).format(d);
};
const whenText = (iso) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
};
const LANG = { ar: "Arabic", en: "English", "": "not said" };
const ENGINE = {
  reviewed: "Reviewed answer",
  generated: "Generated answer",
  bridge: "Referred on",
  device: "Reviewed answer (on the phone)",
  live: "Live conversation",
  artifact: "Preview assistant",
  "": "not said"
};
const GAP_HOW = (code) => {
  if (code === "generated") return "Generated answer that referred the person on";
  if (code === "bridge") return "Referred on (no AI set up)";
  if (code === "bridge:limit") return "Referred on (daily allowance used up)";
  if (code.startsWith("bridge:strayed")) return "Referred on (the AI's reply was refused by the checks)";
  if (code.startsWith("bridge:")) return "Referred on (the AI did not answer in time)";
  return "Referred on";
};

async function api(path, { method = "GET", body } = {}) {
  const init = { method, credentials: "same-origin", headers: {} };
  if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(path, init);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

let days = 30;
let filter = "all";
let summary = null;

/* --------------------------------------------------- views --------------------------------------------------- */

function show(view) {
  $("closed").hidden = view !== "closed";
  $("login").hidden = view !== "login";
  $("book").hidden = view !== "book";
  $("signout").hidden = view !== "book";
}

async function open() {
  const state = await api("../api/admin/state");
  if (!state.ok || !state.data) return show("login");
  if (!state.data.open) return show("closed");
  if (!state.data.signedIn) {
    show("login");
    $("password").focus();
    return;
  }
  await load();
}

async function load() {
  const out = await api("../api/admin/summary?days=" + days);
  if (out.status === 401) return show("login");
  if (out.status === 503) return show("closed");
  if (!out.ok || !out.data) return;
  summary = out.data;
  show("book");
  $("edition").textContent = `Knowledge edition ${summary.edition || "not dated"} · figures to ${dayText(summary.today, true)}`;
  drawStatus();
  drawChart();
  drawDaily();
  drawGaps();
  drawFeedback();
  drawReview();
}

/* --------------------------------------------------- today --------------------------------------------------- */

function meter(used, allowance, unit) {
  const share = allowance > 0 ? Math.min(1, used / allowance) : 1;
  const fill = el("span", { class: "meter-fill" + (share >= 1 ? " full" : "") });
  fill.style.width = Math.round(share * 100) + "%";
  return el(
    "div",
    { class: "meter" },
    el("div", { class: "meter-track", role: "img", "aria-label": `${n(used)} of ${n(allowance)} ${unit}` }, fill),
    el("span", { class: "meter-text", text: `${n(used)} of ${n(allowance)} ${unit} today` })
  );
}

function drawStatus() {
  const s = summary;
  const box = $("status");
  box.replaceChildren();
  const line = (label, ...content) => box.append(el("dt", { text: label }), el("dd", {}, ...content));
  const flag = (kind, word) => el("span", { class: "flag " + kind, text: word });

  line(
    "Storage",
    s.storage === "persistent" ? flag("on", "Kept") : flag("warn", "Temporary"),
    s.storage === "persistent"
      ? "The database sits on a volume and survives a new deploy."
      : "The database sits inside the app's own folder. On a hosting service it is emptied at every deploy: attach a volume, or set DATA_DIR, to keep these figures."
  );

  const ai = s.ai;
  const aiLine = [ai.on ? flag("on", "On") : flag("off", "Off")];
  if (!ai.on) aiLine.push("Questions are answered from the reviewed text only. Nothing is paid for.");
  else if (ai.mode === "off") aiLine.push("Set up on the host, but switched off in the app's settings file.");
  else {
    aiLine.push(
      `${count(ai.cacheHitsToday, "question", "questions")} answered again from the store for free today; ${count(ai.failuresToday, "reply", "replies")} refused by the checks or not received; ${count(ai.cached, "answer", "answers")} in the store.`,
      meter(ai.callsToday, ai.dailyLimit, "paid requests")
    );
    if (ai.overLimitToday) aiLine.push(el("p", { class: "sub", text: `${count(ai.overLimitToday, "question", "questions")} arrived after the allowance was used up and got an answer without the AI.` }));
  }
  line("Written AI answers", ...aiLine);

  const v = s.voice;
  const vLine = [v.on ? flag("on", "On") : flag("off", "Off")];
  if (!v.on) vLine.push("Answers are shown as captions. Recorded clips still play in the app.");
  else vLine.push(`${count(v.callsToday, "new sentence", "new sentences")} recorded today; ${n(v.cacheHitsToday)} played again from the disk for free.`, meter(v.charsToday, v.dailyChars, "characters"));
  line("Spoken answers", ...vLine);

  const c = s.review.counts;
  line(
    "Specialist review",
    c.pending + c.changes === 0 ? flag("on", "Complete") : flag("off", "In progress"),
    `${n(c.approved)} approved, ${n(c.changes)} ${c.changes === 1 ? "needs" : "need"} changes, ${n(c.pending)} not yet reviewed.` +
      (s.healthReview === "pending" ? " Health topics carry the stamp “Awaiting specialist review” until each one is approved below." : "")
  );
  line("Feedback", `${count(s.feedback.yes, "person", "people")} found an answer helpful, ${n(s.feedback.no)} did not.`);
}

/* --------------------------------------------------- the chart --------------------------------------------------- */

const SERIES = [
  { key: "reviewed", label: "Reviewed" },
  { key: "generated", label: "Generated" },
  { key: "bridge", label: "Referred on" }
];

function niceTop(max) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (max <= m * pow) return m * pow;
  return 10 * pow;
}

function drawChart() {
  const chart = $("chart");
  const tip = $("tip");
  chart.replaceChildren();
  tip.hidden = true;
  const rows = summary.days.slice().reverse(); // oldest on the left
  const totals = rows.map((r) => r.reviewed + r.generated + r.bridge);
  const max = Math.max(0, ...totals);
  $("chart-empty").hidden = max > 0;

  const W = 960;
  const H = 280;
  const m = { l: 46, r: 14, t: 22, b: 30 };
  const innerW = W - m.l - m.r;
  const innerH = H - m.t - m.b;
  const top = niceTop(max);
  const y = (v) => m.t + innerH - (v / top) * innerH;
  const slot = innerW / rows.length;
  const bar = Math.max(4, Math.min(24, slot * 0.66));

  for (let i = 0; i <= 4; i++) {
    const v = (top / 4) * i;
    const gy = y(v);
    chart.append(svg("line", { x1: m.l, x2: W - m.r, y1: gy, y2: gy, class: i === 0 ? "base" : "grid" }));
    const t = svg("text", { x: m.l - 8, y: gy + 4, "text-anchor": "end", class: "tick" });
    t.textContent = n(v);
    chart.append(t);
  }

  const every = Math.max(1, Math.ceil(rows.length / 10));
  const peak = totals.indexOf(max);
  rows.forEach((r, i) => {
    const cx = m.l + slot * i + slot / 2;
    const x = cx - bar / 2;
    const parts = SERIES.map((s) => ({ ...s, v: r[s.key] })).filter((p) => p.v > 0);
    let from = 0;
    parts.forEach((p, j) => {
      const y0 = y(from);
      const y1 = y(from + p.v);
      from += p.v;
      const last = j === parts.length - 1;
      // A 2px gap in the paper colour separates the segments of a stack.
      const gap = !last && y0 - y1 > 4 ? 2 : 0;
      const h = Math.max(1, y0 - y1 - gap);
      const topY = y0 - h;
      if (last && h > 5) {
        const rr = Math.min(4, bar / 2);
        chart.append(svg("path", { class: "s-" + p.key, d: `M${x},${y0}V${topY + rr}Q${x},${topY} ${x + rr},${topY}H${x + bar - rr}Q${x + bar},${topY} ${x + bar},${topY + rr}V${y0}Z` }));
      } else {
        chart.append(svg("rect", { class: "s-" + p.key, x, y: topY, width: bar, height: h }));
      }
    });
    if (i === peak && max > 0) {
      const t = svg("text", { x: cx, y: y(max) - 6, "text-anchor": "middle", class: "peak" });
      t.textContent = n(max);
      chart.append(t);
    }
    if (i % every === 0 || i === rows.length - 1) {
      const t = svg("text", { x: cx, y: H - 10, "text-anchor": "middle", class: "tick" });
      t.textContent = dayText(r.day);
      chart.append(t);
    }
    const hit = svg("rect", { class: "hit", x: m.l + slot * i, y: m.t, width: slot, height: innerH, tabindex: "0", role: "img", "aria-label": `${dayText(r.day, true)}: ${n(r.reviewed)} reviewed, ${n(r.generated)} generated, ${n(r.bridge)} referred on` });
    const showTip = () => {
      tip.replaceChildren(
        el("strong", { text: dayText(r.day, true) }),
        ...SERIES.map((s) => el("span", {}, el("i", { class: "k-" + s.key, text: s.label }), el("b", { text: n(r[s.key]) }))),
        el("span", { class: "extra rule" }, el("i", { text: "Danger signs" }), el("b", { text: n(r.emergency + r.urgent) })),
        el("span", { class: "extra" }, el("i", { text: "Visits" }), el("b", { text: n(r.visits) }))
      );
      tip.hidden = false;
      const wrap = chart.getBoundingClientRect();
      const scale = wrap.width / W;
      // Beside the column, never on top of it: to its right, or to its left when the right edge is near.
      const edge = (cx + slot / 2) * scale + 8;
      const left = edge + tip.offsetWidth <= wrap.width ? edge : Math.max(0, (cx - slot / 2) * scale - 8 - tip.offsetWidth);
      tip.style.left = left + "px";
      tip.style.top = Math.max(0, Math.min(y(totals[i]) * scale - 12, wrap.height - tip.offsetHeight - 4)) + "px";
      hit.classList.add("on");
    };
    const hideTip = () => {
      tip.hidden = true;
      hit.classList.remove("on");
    };
    hit.addEventListener("pointerenter", showTip);
    hit.addEventListener("pointerleave", hideTip);
    hit.addEventListener("focus", showTip);
    hit.addEventListener("blur", hideTip);
    chart.append(hit);
  });
}

function drawDaily() {
  const body = $("daily").tBodies[0];
  body.replaceChildren(
    ...summary.days.map((r) =>
      el(
        "tr",
        {},
        el("td", { class: "when", text: dayText(r.day, true) }),
        ...[r.visits, r.questions, r.reviewed, r.generated, r.bridge, r.emergency + r.urgent, r.clarify, r.ar, r.en, r.ai_calls].map((v) => el("td", { class: "num", text: n(v) }))
      )
    )
  );
}

/* ------------------------------------------- unsettled questions, feedback ------------------------------------------- */

// A remove button that asks once more before it acts.
function removeButton(label, act) {
  const b = el("button", { type: "button", class: "btn ghost small", text: "Remove" });
  let armed = false;
  b.addEventListener("click", async () => {
    if (!armed) {
      armed = true;
      b.textContent = "Remove for good?";
      setTimeout(() => {
        armed = false;
        b.textContent = "Remove";
      }, 4000);
      return;
    }
    b.disabled = true;
    await act();
    await load();
  });
  b.setAttribute("aria-label", label);
  return b;
}

function drawGaps() {
  const list = summary.gaps;
  $("gaps-note").textContent = summary.logUnanswered
    ? "Each line is a question that no reviewed answer settled. The wording is kept because LOG_UNANSWERED is on; phone numbers and e-mail addresses are removed before saving. Use the list to decide what the specialists should write next."
    : "Each line counts questions that no reviewed answer settled, grouped by the closest reviewed answers. The wording is not kept. To see the wording, set LOG_UNANSWERED to on.";
  $("gaps-empty").hidden = list.length > 0;
  $("gaps").hidden = list.length === 0;
  $("gaps").tBodies[0].replaceChildren(
    ...list.map((g) =>
      el(
        "tr",
        {},
        el("td", { class: "when", text: whenText(g.last_at) }),
        el("td", { class: "num", text: n(g.n) }),
        el("td", { text: LANG[g.lang] || g.lang }),
        el("td", { class: "q" + (g.question ? "" : " muted"), dir: "auto", text: g.question || "(wording not kept)" }),
        el("td", { class: g.near ? "" : "muted", text: g.near ? g.near.split(" ").join(", ") : "none close" }),
        el("td", { text: GAP_HOW(g.engine || "") }),
        el("td", {}, removeButton("Remove this line", () => api("../api/admin/delete", { method: "POST", body: { kind: "gap", id: g.fp } })))
      )
    )
  );
}

function drawFeedback() {
  const f = summary.feedback;
  $("feedback-note").textContent = "A question appears here only because the person pressed the feedback button under an answer. Phone numbers and e-mail addresses are removed before saving.";
  $("feedback-empty").hidden = f.items.length > 0;
  $("feedback").hidden = f.items.length === 0;
  $("feedback").tBodies[0].replaceChildren(
    ...f.items.map((r) =>
      el(
        "tr",
        {},
        el("td", { class: "when", text: whenText(r.at) }),
        el("td", {}, el("span", { class: "mark " + (r.helpful ? "yes" : "no"), text: r.helpful ? "Yes" : "No" })),
        el("td", { text: LANG[r.lang] || r.lang }),
        el("td", { class: "q", dir: "auto", text: r.question || "" }),
        el("td", { text: (ENGINE[r.engine] || r.engine) + (r.card_ids ? " · " + r.card_ids.split(" ").join(", ") : "") }),
        el("td", { class: "q", dir: "auto", text: r.note || "" }),
        el("td", {}, removeButton("Remove this feedback", () => api("../api/admin/delete", { method: "POST", body: { kind: "feedback", id: r.id } })))
      )
    )
  );
}

/* --------------------------------------------------- review --------------------------------------------------- */

const DECISION = [
  ["pending", "Not yet reviewed"],
  ["approved", "Approved"],
  ["changes", "Needs changes"]
];

function drawReview() {
  const r = summary.review;
  $("review-note").textContent =
    "One line for every reviewed vaccine answer and every health topic. A specialist reads the text in the app, then records the decision here with a name. The app shows “Awaiting specialist review” on a health topic until its line says Approved. Every decision is kept in the review history.";
  const rows = r.items.filter((it) => (filter === "all" ? true : filter === "open" ? it.status !== "approved" : it.type === filter));
  $("review").tBodies[0].replaceChildren(
    ...rows.map((it) => {
      const select = el("select", { "aria-label": "Decision for " + it.id });
      for (const [value, label] of DECISION) select.append(el("option", { value, text: label, selected: it.status === value }));
      const who = el("input", { type: "text", maxlength: "80", value: it.reviewer, "aria-label": "Reviewer for " + it.id, placeholder: "Reviewer" });
      const note = el("input", { type: "text", maxlength: "1000", value: it.note, "aria-label": "Note for " + it.id, placeholder: "Note for the authors" });
      const save = el("button", { type: "button", class: "btn small", text: "Save" });
      save.addEventListener("click", async () => {
        const reviewer = who.value.trim() || $("reviewer").value.trim();
        const msg = $("review-msg");
        msg.className = "msg";
        save.disabled = true;
        const out = await api("../api/admin/review", { method: "POST", body: { id: it.id, status: select.value, reviewer, note: note.value } });
        save.disabled = false;
        if (out.status === 401) return show("login");
        if (!out.ok) {
          msg.className = "msg bad";
          msg.textContent = `${it.id}: ${(out.data && out.data.error) || "The decision could not be saved."}`;
          return;
        }
        msg.textContent = `${it.id}: saved.`;
        await load();
      });
      return el(
        "tr",
        { class: it.status },
        el("td", { class: "id", text: it.id }),
        el("td", { class: "q" }, document.createTextNode(it.title), el("div", { class: "muted", text: (it.type === "card" ? "Vaccine answer" : "Health topic") + (it.group ? " · " + it.group : "") })),
        el("td", {}, select),
        el("td", {}, who),
        el("td", { class: "note" }, note),
        el("td", { class: "when", text: whenText(it.at) }),
        el("td", {}, save)
      );
    })
  );
}

/* --------------------------------------------------- wiring --------------------------------------------------- */

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("login-msg");
  msg.className = "msg";
  msg.textContent = "";
  const out = await api("login", { method: "POST", body: { password: $("password").value } });
  $("password").value = "";
  if (out.ok) return load();
  msg.className = "msg bad";
  msg.textContent = out.status === 429 ? "Too many tries. Wait a quarter of an hour, then try again." : out.status === 503 ? "The logbook is closed: no password is set on the host." : "That password is not right.";
});

$("signout").addEventListener("click", async () => {
  await api("logout", { method: "POST", body: {} });
  summary = null;
  show("login");
});

for (const b of document.querySelectorAll(".range .seg")) {
  b.addEventListener("click", () => {
    days = Number(b.dataset.days) || 30;
    for (const other of document.querySelectorAll(".range .seg")) other.setAttribute("aria-pressed", String(other === b));
    load();
  });
}
for (const b of document.querySelectorAll(".filters .seg")) {
  b.addEventListener("click", () => {
    filter = b.dataset.filter;
    for (const other of document.querySelectorAll(".filters .seg")) other.setAttribute("aria-pressed", String(other === b));
    if (summary) drawReview();
  });
}

$("clear-cache").addEventListener("click", async () => {
  const out = await api("../api/admin/cache/clear", { method: "POST", body: {} });
  $("cache-msg").textContent = out.ok ? "The store is empty." : "That did not work. Sign in again and retry.";
  if (out.ok) load();
});

window.addEventListener("resize", () => {
  $("tip").hidden = true;
});

open();
