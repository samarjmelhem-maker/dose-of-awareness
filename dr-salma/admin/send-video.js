// Dr Salma · the page where a campaign doctor or the supervisor sends a video link.
// What it does: sends the link, its title, the speaker's name and role and the language to the server with the
//   contributor's code and PIN. The video then waits for the supervisor's approval before the app shows it.
// What it costs: nothing. No file is uploaded and nothing about the sender's device is kept.

const TEXT = {
  ar: {
    eyebrow: "حملة «جرعة وعي» · د. سلمى",
    title: "إرسال فيلم",
    intro: "أرسل إلينا رابط فيلمك القصير عن صحة المرأة أو الطفل. يصل الرابط إلى مشرفة الحملة، ويظهر في التطبيق بعد أن تراجعه وتوافق عليه. ستحتاج إلى الرمز والرقم السري اللذين أعطتك إياهما المشرفة.",
    code: "رمز المشارِك",
    pin: "الرقم السري (ستة أرقام)",
    url: "رابط الفيلم",
    urlHint: "رابط يبدأ بـ https على يوتيوب أو فيميو أو إنستغرام أو فيسبوك أو تيك توك أو إكس.",
    vtitle: "عنوان الفيلم",
    speaker: "اسم المتحدّث",
    role: "صفته، مثل: طبيبة أطفال",
    lang: "لغة الفيلم",
    langAr: "العربية",
    langEn: "الإنجليزية",
    langBoth: "العربية والإنجليزية",
    minutes: "المدة بالدقائق (اختياري)",
    summary: "جملة تعرّف بالفيلم (اختياري)",
    send: "أرسل الرابط",
    sending: "جارٍ الإرسال…",
    done: "وصل الرابط، شكرًا لك. سيظهر في التطبيق بعد موافقة المشرفة.",
    missing: "يُرجى تعبئة الحقول المطلوبة.",
    code_bad: "الرمز أو الرقم السري غير صحيح.",
    link: "هذا الرابط غير مقبول: يجب أن يبدأ بـ https وأن يكون على أحد المواقع المذكورة.",
    formula: "لا يبدأ أي نص بإحدى العلامات = أو + أو - أو @.",
    minutes_bad: "اكتب المدة رقمًا بالدقائق.",
    rate: "محاولات كثيرة في وقت قصير. يُرجى المحاولة بعد ربع ساعة.",
    other: "تعذّر الإرسال الآن. يُرجى المحاولة لاحقًا.",
    privacy: "لا تحفظ هذه الصفحة شيئًا عن جهازك أو عنوانك على الشبكة. يُحفظ الرابط والعنوان واسم المتحدّث وصفته فقط.",
    switchTo: "English"
  },
  en: {
    eyebrow: "The A Dose of Awareness campaign · Dr Salma",
    title: "Send a video",
    intro: "Share the link to your short film on women's or children's health. The link goes to the campaign's supervisor and appears in the app once she has watched and approved it. You need the code and the PIN the supervisor gave you.",
    code: "Contributor code",
    pin: "PIN (six digits)",
    url: "Link to the video",
    urlHint: "A link that starts with https, on YouTube, Vimeo, Instagram, Facebook, TikTok or X.",
    vtitle: "Title of the video",
    speaker: "Speaker's name",
    role: "Speaker's role, for example: paediatrician",
    lang: "Language of the video",
    langAr: "Arabic",
    langEn: "English",
    langBoth: "Arabic and English",
    minutes: "Length in minutes (optional)",
    summary: "One sentence about the video (optional)",
    send: "Send the link",
    sending: "Sending…",
    done: "Thank you, the link has arrived. It will appear in the app once the supervisor approves it.",
    missing: "Please fill in the required fields.",
    code_bad: "The code or the PIN is not right.",
    link: "This link is not accepted: it must start with https and be on one of the sites listed.",
    formula: "A text may not start with =, +, - or @.",
    minutes_bad: "Write the length as a number of minutes.",
    rate: "Too many tries in a short time. Please try again in a quarter of an hour.",
    other: "The link could not be sent just now. Please try again later.",
    privacy: "This page keeps nothing about your device or your network address. Only the link, the title and the speaker's name and role are kept.",
    switchTo: "العربية"
  }
};

let lang = /(^|[?&])lang=en(&|$)/.test(location.search) ? "en" : "ar";
const $ = (id) => document.getElementById(id);

function paint() {
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = t.title + (lang === "ar" ? " · Send a video" : " · إرسال فيلم");
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = t[node.dataset.t] || "";
  const sw = $("lang-switch");
  sw.textContent = t.switchTo;
  sw.lang = lang === "ar" ? "en" : "ar";
  $("vlang").value = $("vlang").dataset.touched ? $("vlang").value : lang;
}

$("lang-switch").addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  $("send-msg").textContent = "";
  paint();
});
$("vlang").addEventListener("change", () => ($("vlang").dataset.touched = "1"));

$("send-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const t = TEXT[lang];
  const msg = $("send-msg");
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  for (const key of Object.keys(data)) data[key] = String(data[key]).trim();
  msg.className = "msg";
  if (!data.code || !data.pin || !data.url || !data.title || !data.speakerName || !data.speakerRole) {
    msg.className = "msg bad";
    msg.textContent = t.missing;
    return;
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  msg.textContent = t.sending;
  let status = 0;
  let reply = null;
  try {
    const res = await fetch("api/videos/submit", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", body: JSON.stringify(data) });
    status = res.status;
    reply = await res.json().catch(() => null);
  } catch {
    status = 0;
  }
  button.disabled = false;
  if (status === 201) {
    msg.textContent = t.done;
    for (const id of ["url", "vtitle", "summary", "minutes"]) $(id).value = "";
    return;
  }
  msg.className = "msg bad";
  const code = reply && reply.error;
  msg.textContent =
    status === 429 ? t.rate
    : status === 401 ? t.code_bad
    : code === "missing" ? t.missing
    : code === "link" ? t.link
    : code === "formula" ? t.formula
    : code === "minutes" ? t.minutes_bad
    : t.other;
});

paint();
