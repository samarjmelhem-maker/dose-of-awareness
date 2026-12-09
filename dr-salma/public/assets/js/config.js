/*
  Dr Salma (د. سلمى)
  SETTINGS FILE. This is the only file that needs editing after the app is published.

  How to edit: change the text between the quotation marks, or change true / false.
  Keep the commas and the quotation marks as they are. An empty value ("") hides the matching feature.
  What it costs: nothing by default. The app answers from the reviewed answers kept on the phone.
  The live conversation is the only part that may cost money, and it stays off until its two ids are filled in below.
*/
export const config = {
  // Names shown in the header and on the About page
  campaign: { ar: "جرعة وعي", en: "A Dose of Awareness" },
  slogan: { ar: "قبل المطعوم، جرعة وعي", en: "Before the vaccine, a dose of awareness" },
  unit: { ar: "مركز الأمراض المعدية والمطاعيم، الجامعة الأردنية", en: "Infectious Disease and Vaccine Center, The University of Jordan" },

  // People credited on the About page
  people: [
    { role: { ar: "مديرة مركز الأمراض المعدية والمطاعيم", en: "Director, Infectious Disease and Vaccine Center" },
      name: { ar: "الأستاذة الدكتورة رولا درويش", en: "Professor Rula Darwish" },
      title: { ar: "أستاذة الأحياء الدقيقة", en: "Professor of Microbiology" } },
    { role: { ar: "الإشراف على حملة التوعية الرقمية، والتصميم والتطوير", en: "Supervisor of the digital awareness campaign; design and development" },
      name: { ar: "الدكتورة سمر ملحم", en: "Dr Samar J. Melhem" },
      title: { ar: "أستاذ مساعد في الصحة الرقمية والمعلوماتية الصحية، كلية الصيدلة، الجامعة الأردنية", en: "Assistant Professor of Digital Health and Health Informatics, Faculty of Pharmacy, The University of Jordan" } }
  ],
  copyright: {
    ar: "© 2026 الدكتورة سمر ملحم ومركز الأمراض المعدية والمطاعيم، الجامعة الأردنية. جميع الحقوق محفوظة.",
    en: "© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved."
  },

  // The yellow "pre-launch preview" ribbon at the top.
  //   "auto"  shows the ribbon until the launch date below, then removes it by itself
  //   true    keeps the ribbon on;  false  removes it
  preview: "auto",
  // Launch date (YYYY-MM-DD)
  launch: "2026-12-27",

  // Public address of the app once it is live, without a trailing slash.
  // Used by the button "Open Dr Salma on her own page" (shown where the microphone cannot work) and by sharing.
  // Example: "https://vaccines.ju.edu.jo/dr-salma"
  siteUrl: "",

  // Address of the campaign site
  campaignUrl: "https://samarjmelhem-maker.github.io/dose-of-awareness/",

  // Dr Salma herself
  salma: {
    name: { ar: "د. سلمى", en: "Dr Salma" },
    role: { ar: "مثقِّفتك الصحية الافتراضية (ذكاء اصطناعي)", en: "Your virtual vaccine educator (AI)" },

    // How she appears. first = when the app opens, then = after her greeting.
    //   first: "3d", then: "2d"   she arrives in 3D, then settles into the drawn form (lighter on phones)
    //   first: "3d", then: "3d"   she stays in 3D
    //   first: "2d", then: "2d"   the drawn form only; the 3D part is never downloaded
    avatar: { first: "3d", then: "2d" },

    // Length of a live spoken conversation, in minutes: at "nudge" she offers the summary, at "end" she closes.
    session: { nudge: 5, end: 7 },

    // The phone's own built-in voice. It sounds artificial, so it stays off. true turns it on.
    deviceVoice: false,

    // List of the recorded answers (made by the button "Record the voices"). Leave as it is.
    clips: "assets/voice/clips.json",

    // Fine tuning of her colours (skin, hair, coat). Empty = the designed look.
    look: {},
    // Address of a ready 3D model file (.glb) to use in place of the built-in character. Empty = the built-in character.
    modelUrl: ""
  },

  // When the AI writes an answer.
  //   "smart"   a reviewed answer from the phone when one fits (free, instant); the AI only when none fits
  //   "always"  the AI first whenever it is available
  //   "off"     never: reviewed answers only
  ai: { mode: "smart" },

  // The live conversation (her live voice and her written AI replies). This is the only part that may cost money.
  //   on           true = for everyone;  "review" = only for reviewers who open the app with ?review=CODE;  false = off
  //   reviewCode   the code reviewers add to the address, for example: .../index.html?review=jo2027
  //   voice, chat  the two ids given by the voice service. While they are empty the live conversation stays off.
  //   sdk          the service's browser library, kept inside the app so that nothing is loaded from another address
  live: {
    on: "review",
    reviewCode: "jo2027",
    voice: "",
    chat: "",
    sdk: "assets/vendor/voice/"
  },

  // The campaign server (written AI answers, her spoken voice, anonymous counts, the specialists' sign-off).
  // The app works without it: it then answers from the reviewed answers kept on the phone.
  //   "auto"         the app looks for the server beside its own page (use this when the server hosts the app);
  //                  the phone apps look for it at siteUrl
  //   "https://..."  the full address of the server, when the pages are hosted somewhere else (a static copy, the phone apps)
  //   ""             no server at all. Choose this for a static copy with no server, so that the app does not look for one.
  api: { base: "auto" },

  // Review of the health library (pregnancy care, medicines, women's health, infections).
  //   "pending"   every health topic carries the stamp "Awaiting specialist review"
  //   "reviewed"  removes the stamps, once the specialists have signed the review form
  review: { health: "pending" },

  // Where most visitors receive care. "" = the app does not assume; the person may say it herself.
  //   "JO" = Jordan (the emergency number 911 is shown);  "OTHER" = another country
  country: "",

  // WhatsApp number of the campaign for the summary page, digits only with the country code. "" hides it.
  whatsapp: "",

  // Date the reviewed knowledge was last checked (YYYY-MM-DD). Shown beside the sources.
  reviewed: "2026-12-08",

  // Version shown on the About page
  version: "1.0.0"
};
