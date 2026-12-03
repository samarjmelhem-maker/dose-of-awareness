/* A Dose of Awareness: receives the answers of the feedback page in a Google Sheet.

   Set up (once, about five minutes)
     1. Create a Google Sheet under the campaign's university account and name it, for example, Dose of Awareness feedback.
     2. Extensions, Apps Script. Delete what is there and paste this whole file. Save.
     3. Deploy, New deployment, type Web app. Execute as: Me. Who has access: Anyone. Deploy, and approve the permission request.
     4. Copy the web app address (it ends in /exec) into feedbackUrl in assets/js/config.js, then run node tools/build-pages.mjs.

   What is stored
     One row per answer: the time, the season, the language and the choices. No name, no phone number, no address of the device.
     The two free-text boxes are optional, limited to 200 characters, and stored as text only.
*/
var SHEET = "Feedback";
var HEAD = ["Received", "Season", "Language", "Heard from", "Clarity (1 to 5)", "Asked Dr Omar", "Next step", "Most important thing", "Looked for and did not find"];
var ALLOW = {
  season: ["q1", "q2", "q3", "q4", ""],
  lang: ["ar", "en"],
  from: ["qr", "social", "pharmacy", "uni", "friend", "other", ""],
  omar: ["yes", "part", "no", ""],
  step: ["ask", "card", "take", "share", "none"]
};

function clean(value) {
  var t = String(value == null ? "" : value).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);
  /* a leading =, +, - or @ would be read by the sheet as a formula */
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
function pick(list, value) { value = String(value == null ? "" : value); return list.indexOf(value) >= 0 ? value : ""; }

function doPost(e) {
  var out = ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var clear = Math.round(Number(d.clear));
    var step = pick(ALLOW.step, d.step);
    if (!(clear >= 1 && clear <= 5) || !step) return out;
    var lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      var book = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET);
      if (sheet.getLastRow() === 0) { sheet.appendRow(HEAD); sheet.setFrozenRows(1); }
      sheet.appendRow([new Date(), pick(ALLOW.season, d.season), pick(ALLOW.lang, d.lang), pick(ALLOW.from, d.from), clear, pick(ALLOW.omar, d.omar), step, clean(d.keep), clean(d.miss)]);
    } finally { lock.releaseLock(); }
  } catch (err) { /* a malformed answer is dropped */ }
  return out;
}

function doGet() {
  return ContentService.createTextOutput("Dose of Awareness feedback receiver is running.");
}
