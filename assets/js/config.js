/*
  A Dose of Awareness (جرعة وعي)
  SETTINGS FILE. This is the only file that needs editing after deployment.
  Every value is optional. An empty value hides the matching feature.
*/
window.DW = window.DW || {};
DW.config = {
  // Names shown in the header and footer
  campaign: { ar: "جرعة وعي", en: "A Dose of Awareness" },
  slogan: { ar: "قبل المطعوم، جرعة وعي", en: "Before the vaccine, a dose of awareness" },
  owner: { ar: "حملة توعية رقمية يقودها طلبة التخصصات الصحية", en: "A digital awareness campaign led by healthcare students" },
  unit: { ar: "مركز الأمراض المعدية والمطاعيم، الجامعة الأردنية", en: "Infectious Disease and Vaccine Center, The University of Jordan" },

  // People credited in the footer and on the About page
  people: [
    { role: { ar: "مديرة مركز الأمراض المعدية والمطاعيم", en: "Director, Infectious Disease and Vaccine Center" },
      name: { ar: "الأستاذة الدكتورة رولا درويش", en: "Professor Rula Darwish" },
      title: { ar: "أستاذة الأحياء الدقيقة", en: "Professor of Microbiology" } },
    { role: { ar: "الإشراف على حملة التوعية الرقمية، والتصميم والتطوير", en: "Supervisor of the digital awareness campaign; design and development" },
      name: { ar: "الدكتورة سمر ملحم", en: "Dr Samar J. Melhem" },
      title: { ar: "أستاذ مساعد في الصحة الرقمية والمعلوماتية الصحية، كلية الصيدلة، الجامعة الأردنية", en: "Assistant Professor of Digital Health and Health Informatics, Faculty of Pharmacy, The University of Jordan" },
      orcid: "0000-0003-0967-0871" }
  ],
  copyright: { ar: "© 2026 الدكتورة سمر ملحم ومركز الأمراض المعدية والمطاعيم، الجامعة الأردنية. جميع الحقوق محفوظة.", en: "© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved." },

  // "auto" shows the "pre-launch preview" ribbon until the launch date, then removes it by itself.
  // true keeps the ribbon on, false removes it. After launch, run tools/build-pages.mjs once so search engines may list the site.
  preview: "auto",

  // Public address of the site once it is live, without a trailing slash.
  // Used by the QR tool, the share buttons and the phone apps. Example: "https://vaccines.ju.edu.jo"
  siteUrl: "",

  // Campaign server.
  //   "auto"  the site looks for the server at its own address, and the phone apps look for it at siteUrl
  //           (use this when the server hosts the site, as on Railway)
  //   a full address, for example "https://dose.up.railway.app", when the pages are hosted on a different web server
  //   ""      no server: stamps, scores and pledges stay on the visitor's own device
  apiBase: "auto",

  // Launch date of the campaign (YYYY-MM-DD). The site starts by itself on this day.
  launch: "2026-12-27",

  // THE CAMPAIGN YEAR. Four campaigns of three months, two vaccines in each.
  // A campaign opens by itself on its "from" date and stays open for the rest of the year.
  // To move a vaccine to another season, move its id from one list to the other.
  // Vaccine ids: flu, pneumo, mening, hepa, measles, varicella, hpv, hepb
  yearEnds: "2027-12-31",
  quarters: [
    { id: "q1", from: "2026-12-27", to: "2027-03-31", vaccines: ["flu", "pneumo"] },
    { id: "q2", from: "2027-04-01", to: "2027-06-30", vaccines: ["mening", "hepa"] },
    { id: "q3", from: "2027-07-01", to: "2027-09-30", vaccines: ["measles", "varicella"] },
    { id: "q4", from: "2027-10-01", to: "2027-12-31", vaccines: ["hpv", "hepb"] }
  ],
  // true opens every campaign at once, whatever the date.
  openAll: false,
  // Reviewers see every campaign before it opens by adding ?review=THIS-CODE to the address. Change the code as you like.
  reviewCode: "jo2027",

  // THE EDITION of this copy of the app.
  //   "both"  the app with two virtual doctors: the page "Choose your doctor", Dr Omar and Dr Salma
  //   "omar"  the campaign app with Dr Omar alone: nothing about Dr Salma or the choice of doctor is shown
  // With "both", one device can still be put in the Dr Omar edition by opening the site once with ?edition=omar at the
  // end of the address (and back with ?edition=both). With "omar", this setting wins and the address cannot change it.
  edition: "both",

  // THE NAMES OF THE APPS. One project gives three apps, and each has its own name. Change a name here only: the page
  // builder (node tools/build-pages.mjs) writes it into the app manifests, and the header shows it.
  //   both      the merged app, where the person picks Dr Omar or Dr Salma
  //   omar      the app with Dr Omar alone
  //   salma     Dr Salma's own app (her page used alone). Her own folder keeps the same name in dr-salma/public/assets/js/config.js.
  //   campaign  the campaign itself, kept on the campaign's own pages (certificates, the vaccine checker, about the campaign)
  names: {
    both: { ar: "ميغادوز", en: "Megadose" },
    omar: { ar: "جرعة وعي", en: "A Dose of Awareness" },
    salma: { ar: "مامادوز", en: "Mamadose" },
    campaign: { ar: "جرعة وعي", en: "A Dose of Awareness" }
  },

  // ONE APP, TWO DOCTORS. The page "Choose your doctor" (doctors.html) shows a card for each doctor, and each doctor
  // has a page of their own (about-omar.html, about-salma.html).
  //   room    the page where the conversation with the doctor takes place
  //   about   the doctor's own page
  //   social  the doctor's own pages on social media. Once a page exists, paste its full link, starting with https://,
  //           between the quotation marks. An empty value hides that link. For WhatsApp, paste the link of the channel or group.
  //   name, role (Dr Salma)  her name and role as this site shows them. Her own settings are in dr-salma/public/assets/js/config.js.
  //   ask (Dr Salma)  the name of the address parameter by which her page accepts a starting question. While it is empty,
  //           the example questions on her card simply open her page.
  doctors: {
    omar: {
      room: "omar.html", about: "about-omar.html",
      social: { instagram: "", facebook: "", youtube: "", tiktok: "", x: "", whatsapp: "" }
    },
    salma: {
      room: "dr-salma/public/index.html", about: "about-salma.html", ask: "",
      name: { ar: "د. سلمى", en: "Dr Salma" },
      role: { ar: "مثقِّفتك الصحية الافتراضية", en: "Your virtual health educator" },
      social: { instagram: "", facebook: "", youtube: "", tiktok: "", x: "", whatsapp: "" }
    }
  },

  // Dr Omar, a virtual character run by AI. He answers vaccine questions on his own page (omar.html).
  omar: {
    name: { ar: "د. عمر", en: "Dr Omar" },
    role: { ar: "مقدّم رعايتك الصحية الافتراضي", en: "Your virtual healthcare provider" },
    // A conversation is short on purpose. After `nudge` minutes Dr Omar offers the summary, after `end` minutes he closes with it. Set both to 0 for no limit.
    session: { nudge: 5, end: 7 },
    // His figure on his page, the same one Dr Salma has (drawn by the shared files in dr-salma/public/assets/js/avatar/).
    //   first  how he appears the first time on a device: "3d" (on a phone or computer that can draw it) or "2d"
    //   then   the form he keeps afterwards: "2d" (light, the usual choice) or "3d"
    //   backTo2dMs  how long 3D stays without a touch before he returns to the drawn form (20000 = 20 seconds)
    // With "2d" for both, the 3D files are never downloaded. Without Dr Salma's folder, his older drawing simply stays.
    avatar: { first: "3d", then: "2d", backTo2dMs: 20000 },
    // Optional real picture or looping videos. Save the files under these names and they replace the figure.
    photo: "assets/omar/dr-omar.jpg",
    videoIdle: "",   // for example "assets/omar/idle.mp4"
    videoTalk: "",   // for example "assets/omar/talk.mp4"
    // Recorded answers for the reviewed lines. List of files made with tools/omar-voice.mjs, or recorded by a person.
    // An answer is played aloud only when every line of it has a recording.
    clips: "assets/omar/clips.json",
    // The phone's own built-in voice. It sounds artificial, so it stays off. true: the "Listen" button under an answer
    // uses it wherever a recording is missing.
    deviceVoice: false,
    // Language tags for listening and speaking. ar-JO is Jordanian Arabic, en-US is American English.
    listen: { ar: "ar-JO", en: "en-US" },
    speak: { ar: "ar-JO", en: "en-US" }
  },

  // The live conversation. Dr Omar speaks and listens through a voice service (ElevenLabs), inside the Dr Omar page.
  // He answers in his own words, and only from the reviewed knowledge files in the folder kb/.
  //   on: true      every visitor may start a live conversation, after agreeing to a short notice
  //   on: "review"  only reviewers see it (with the review code, or while the preview ribbon is on)
  //   on: false     nobody sees it. Dr Omar then answers from the reviewed lines kept on the device, which costs nothing.
  //   voice         the id of the voice assistant: a spoken conversation, charged per minute to the ElevenLabs account
  //   chat          the id of the written assistant: typed questions, charged per message (a small fraction of a voice minute)
  //   sdk           the service's browser library, kept inside this site so that nothing is loaded from another address
  //   page          used only where the site is shown inside a frame or a preview, which cannot use the microphone:
  //                 the button there opens Dr Omar at siteUrl, or at this address while siteUrl is still empty
  // The instructions both assistants follow are kept in kb/dr-omar-instructions.md.
  live: {
    on: true,
    voice: "agent_7401m8ytqrqzeg8ayk34aa47yb56",
    chat: "agent_2401m8ytq1n7fxfrdg4nm0q1g1ye",
    sdk: "assets/vendor/elevenlabs/",
    page: "https://samarjmelhem-maker.github.io/dose-of-awareness"
  },

  // The centre's WhatsApp number in international form without the plus sign, for example "9627XXXXXXXX".
  // When set, the summary offers "Ask the centre on WhatsApp". Empty: the button is not shown.
  whatsapp: "",

  // Feedback form. Paste the web app address of the Google Sheet script (tools/feedback-sheet.gs) to collect answers.
  // Empty: answers go to the campaign server when it is connected, otherwise they stay on the visitor's own device.
  feedbackUrl: "",

  // Social channels. Paste the full links once the accounts exist.
  social: { instagram: "", facebook: "", youtube: "", tiktok: "" },
  hashtag: { ar: "#جرعة_وعي", en: "#DoseOfAwareness" },
  contactEmail: "",

  // Optional older data service (Google Apps Script). Leave empty when the campaign server is used.
  backendUrl: "",

  // Google Form where students upload brochures and posters for review.
  submitFormUrl: "",
  // Short knowledge and attitude survey (before and after), if used.
  surveyUrl: "",

  // Date the medical content was last reviewed (YYYY-MM-DD) and by whom.
  reviewed: "2026-11-25",
  reviewer: { ar: "", en: "" },

  // Official logos. Save the approved files under these names in assets/img and they appear in the
  // header, the footer and the certificates. Until a file exists, its place stays empty.
  logos: [
    { src: "assets/img/logo-university.png", alt: { ar: "الجامعة الأردنية", en: "The University of Jordan" } },
    { src: "assets/img/logo-centre.png", alt: { ar: "مركز الأمراض المعدية والمطاعيم", en: "Infectious Disease and Vaccine Center" } }
  ],
  // Certificates. The public half of the signing key, made on the Certificates page ("Create a new key").
  // Paste the line that page shows here. Until then certificates open, but show as not verified.
  certKey: { x: "", y: "" },

  // Watermark shown faintly behind certificates and summaries: the centre's official logo once its file is in place,
  // and the campaign's own seal until then.
  watermark: "assets/img/logo-centre.png",
  watermarkFallback: "assets/img/seal.svg",

  // Campaign videos stored with the site. ready: false shows a "film in preparation" card.
  // Set youtube to a video ID to use YouTube instead of the local file.
  videos: {
    flu:     { file: "assets/video/flu.mp4",     poster: "assets/video/flu.jpg",     ready: true,  youtube: "" },
    hpv:     { file: "assets/video/hpv.mp4",     poster: "assets/video/hpv.jpg",     ready: true,  youtube: "" },
    measles: { file: "assets/video/measles.mp4", poster: "assets/video/measles.jpg", ready: true,  youtube: "" },
    hepb:    { file: "assets/video/hepb.mp4",    poster: "assets/video/hepb.jpg",    ready: true,  youtube: "" },
    pneumo:  { file: "assets/video/pneumo.mp4",  poster: "assets/video/pneumo.jpg",  ready: true,  youtube: "" },
    mening:  { file: "assets/video/mening.mp4",  poster: "assets/video/mening.jpg",  ready: true,  youtube: "" },
    hepa:      { file: "assets/video/hepa.mp4",      poster: "assets/video/hepa.jpg",      ready: false, youtube: "" },
    varicella: { file: "assets/video/varicella.mp4", poster: "assets/video/varicella.jpg", ready: false, youtube: "" }
  }
};
