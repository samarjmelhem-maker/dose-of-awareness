/* A Dose of Awareness: sends each student the link to their certificate, from a Google Sheet.

   The certificates are made on the site (page "Certificates", supervisor's section). The site gives one table with
   a row per student: name, email, team, kind, subject, link. This script e-mails each row its own link.

   Set up (once, about five minutes)
     1. Sign in to Google with the campaign's university account, the one the e-mails should come from.
     2. Create a Google Sheet and name it, for example, Dose of Awareness certificates.
     3. On the site, make the certificates, press "Copy the table", click cell A1 of the sheet and paste.
        The first row must read: name, email, team, kind, subject, link.
     4. Extensions, Apps Script. Delete what is there and paste this whole file. Save.
     5. Reload the sheet. A menu named Certificates appears. Choose "Send a test to me" first and read the e-mail.
     6. Choose "Send to everyone not yet sent". Approve the permission request the first time.

   What it does
     Sends one plain e-mail per row, in Arabic and English, with the student's own link. It writes the date in a
     column named sent, so a second run sends only to new rows. It stops when the day's sending allowance is used
     (about 1,500 a day on a university account) and says how many are left for tomorrow.

   What it does not do
     It does not make certificates and it does not hold the signing key. The key file stays with the supervisor.
*/
var COLS = ["name", "email", "team", "kind", "subject", "link"];
var SENT = "sent";
var FROM_NAME = "A Dose of Awareness, The University of Jordan";

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Certificates")
    .addItem("Send a test to me", "sendTest")
    .addItem("Send to everyone not yet sent", "sendAll")
    .addItem("How many can I still send today?", "showQuota")
    .addToUi();
}

function header_(sheet) {
  var last = Math.max(sheet.getLastColumn(), COLS.length);
  var head = sheet.getRange(1, 1, 1, last).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var at = {};
  COLS.forEach(function (c) { at[c] = head.indexOf(c); });
  var missing = COLS.filter(function (c) { return at[c] < 0; });
  if (missing.length) throw new Error("The first row must contain these headings: " + COLS.join(", ") + ". Missing: " + missing.join(", "));
  at[SENT] = head.indexOf(SENT);
  if (at[SENT] < 0) { at[SENT] = last; sheet.getRange(1, last + 1).setValue(SENT); }
  return at;
}

function validEmail_(t) { return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/.test(t); }
function validLink_(t) { return /^https:\/\/[^\s"<>]+#certificate\?c=[A-Za-z0-9_\-.]+$/.test(t); }

function body_(name, link) {
  return "تحية طيبة " + name + "،\n\n" +
    "شهادتك في حملة «جرعة وعي» للتوعية بالمطاعيم جاهزة. افتح الرابط لتراها وتتحقق منها وتحفظها PDF:\n\n" + link + "\n\n" +
    "مع أطيب التمنيات،\nحملة «جرعة وعي»\nالجامعة الأردنية\n\n" +
    "----------\n\n" +
    "Dear " + name + ",\n\n" +
    "Your certificate from the Dose of Awareness vaccine awareness campaign is ready. Open this link to see it, check it and save it as a PDF:\n\n" + link + "\n\n" +
    "With best wishes,\nThe Dose of Awareness campaign\nThe University of Jordan";
}

function send_(onlyTest) {
  var ui = SpreadsheetApp.getUi();
  var sheet = SpreadsheetApp.getActiveSheet();
  var at = header_(sheet);
  var rows = sheet.getLastRow() - 1;
  if (rows < 1) { ui.alert("There are no rows under the headings yet."); return; }
  var data = sheet.getRange(2, 1, rows, sheet.getLastColumn()).getValues();
  var me = Session.getActiveUser().getEmail();
  var left = MailApp.getRemainingDailyQuota();
  var done = 0, skipped = [], waiting = 0;

  for (var i = 0; i < data.length; i++) {
    var r = data[i];
    var name = String(r[at.name]).trim(), email = String(r[at.email]).trim(), link = String(r[at.link]).trim();
    var subject = String(r[at.subject]).trim() || "شهادتك في حملة «جرعة وعي» / Your certificate, A Dose of Awareness";
    if (!name && !email && !link) continue;
    if (!onlyTest && r[at[SENT]]) continue;
    if (!name || !validEmail_(email) || !validLink_(link)) { skipped.push(i + 2); continue; }
    if (left < 1) { waiting++; continue; }
    MailApp.sendEmail({ to: onlyTest ? me : email, subject: (onlyTest ? "[Test] " : "") + subject, body: body_(name, link), name: FROM_NAME });
    left--; done++;
    if (onlyTest) break;
    sheet.getRange(i + 2, at[SENT] + 1).setValue(new Date());
    SpreadsheetApp.flush();
  }

  var msg = onlyTest ? (done ? "A test was sent to " + me + ". No student received anything." : "No complete row was found to test with.")
    : done + " sent.";
  if (waiting) msg += " " + waiting + " are waiting: today's sending allowance is used. Run this again tomorrow.";
  if (skipped.length) msg += " Rows skipped because the name, the e-mail address or the link is missing or not valid: " + skipped.join(", ") + ".";
  ui.alert(msg);
}

function sendTest() { send_(true); }
function sendAll() {
  var ui = SpreadsheetApp.getUi();
  var go = ui.alert("Send the certificates", "Each student who has no date in the column 'sent' will receive one e-mail from " + Session.getActiveUser().getEmail() + ". Continue?", ui.ButtonSet.OK_CANCEL);
  if (go === ui.Button.OK) send_(false);
}
function showQuota() { SpreadsheetApp.getUi().alert("You can still send " + MailApp.getRemainingDailyQuota() + " e-mails today from this account."); }
