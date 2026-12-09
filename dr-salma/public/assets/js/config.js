/*
  Dr Salma (د. سلمى)
  SETTINGS FILE. This is the only file that needs editing after the app is published.

  How to edit: change the text between the quotation marks, or change true / false.
  Keep the commas and the quotation marks as they are. An empty value ("") hides the matching feature.
  What it costs: nothing as it ships. The app answers from the reviewed answers kept on the phone.
  Two parts may cost money, and both are switched off below: the written AI answers ("ai") and the live
  conversation ("live"). Nothing a person types leaves the phone while they are off.
*/
export const config = {
  // Names shown in the header and on the About page
  campaign: { ar: "جرعة وعي", en: "A Dose of Awareness" },
  slogan: { ar: "قبل المطعوم، جرعة وعي", en: "Before the vaccine, a dose of awareness" },
  unit: { ar: "مركز الأمراض المعدية والمطاعيم، الجامعة الأردنية", en: "Infectious Disease and Vaccine Center, The University of Jordan" },

  // The name of Dr Salma's own app (this page used on its own, installed on a phone or published in the stores).
  // It is shown in the page title, the app's card for phones (manifest.webmanifest, written by "npm run build"),
  // the About page and the texts she shares. Her own name is under "salma" below and does not change with it.
  // The campaign site keeps the same name in its settings (assets/js/config.js at the top of the project, names.salma).
  appName: { ar: "مامادوز", en: "Mamadose" },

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

  // Her room inside the merged app (the campaign site with both doctors). These addresses lead from her room back to
  // the app's home, to "Choose your doctor" and to Dr Omar's room. They are used only when the page's own address
  // holds "/dr-salma/", it is not inside another site's frame, and it was not opened as her own app (?solo=1).
  // Empty values ("") hide the links: she is then her own app (Mamadose) and nothing about Dr Omar is shown.
  app: { home: "../../index.html", doctors: "../../doctors.html", omar: "../../omar.html" },

  // Her own pages on social media. Paste the full address of a page once it exists; an empty value hides it.
  // They are shown on her About page and added to the texts she shares.
  doctors: {
    salma: { social: { instagram: "", facebook: "", youtube: "", tiktok: "", x: "", whatsapp: "" } }
  },

  // Films.
  //   embed      false = a film on a video site opens on that site (a plain link). true = after a tap, the site's own
  //              player (its privacy mode) opens inside the page, for the sites that allow it. Never inside another
  //              site's frame.
  //   submitUrl  the address of a form or an e-mail link where doctors send a film for review. "" hides the button
  //              "Send a film". Example: "mailto:vaccines@ju.edu.jo?subject=Film for Dr Salma"
  //   hosts      extra video sites allowed for links, besides the usual ones (for example "videos.ju.edu.jo")
  videos: { embed: false, submitUrl: "", hosts: [] },

  // Sharing. hashtag is added to the texts that are shared (without the # sign). "" adds none.
  share: { hashtag: "" },

  // Dr Salma herself
  salma: {
    name: { ar: "د. سلمى", en: "Dr Salma" },
    role: { ar: "مثقِّفة صحية · صحة المرأة والطفل ورعاية الأطفال", en: "Health educator · women's and children's health, and caring for children" },

    // How she appears. first = when the app opens, then = after her greeting.
    //   first: "3d", then: "2d"   she arrives in 3D, then settles into the drawn form (lighter on phones)
    //   first: "3d", then: "3d"   she stays in 3D
    //   first: "2d", then: "2d"   the drawn form only; the 3D part is never downloaded
    // backTo2dMs = how long 3D stays without a touch before she returns to the drawn form (20000 = 20 seconds),
    // which saves battery and data. moments = 3D may come back briefly for a big moment (a finished rumour game,
    // a completed checklist, her closing wave); false keeps those in the drawn form.
    avatar: { first: "3d", then: "2d", backTo2dMs: 20000, moments: true },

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

  // The paid AI (written answers from the campaign server or from the live assistant). OFF as shipped: no running cost.
  //   mode: "off"     never: Dr Salma answers from the reviewed answers kept on the phone (free, instant)
  //   mode: "smart"   a reviewed answer when one fits; the paid AI only when none fits
  //   mode: "always"  the paid AI first whenever it is available
  //   preview: true   inside a preview frame that offers its own AI and voice at no cost to the campaign, Dr Salma may
  //                   use them when a reviewed answer does not fit. false = never, even there.
  ai: { mode: "off", preview: true },

  // The live conversation (her live voice and her written AI replies). This part may cost money. OFF as shipped.
  //   on           false = off;  "review" = only for reviewers who open the app with ?review=CODE;  true = for everyone
  //   reviewCode   the code reviewers add to the address, for example: .../index.html?review=jo2027
  //   voice, chat  the two ids given by the voice service. While they are empty the live conversation stays off.
  //   sdk          the service's browser library, kept inside the app so that nothing is loaded from another address
  live: {
    on: false,
    reviewCode: "jo2027",
    voice: "",
    chat: "",
    sdk: "assets/vendor/voice/"
  },

  // The campaign server (anonymous counts, the specialists' sign-off, and, if switched on there, AI answers and voice).
  // The app works without it: it then answers from the reviewed answers kept on the phone.
  //   "auto"         the app uses the server only when the server itself hosts these pages. On a plain file host
  //                  (a static copy, the phone apps) it looks for nothing, so no request ever fails.
  //   "https://..."  the full address of the server, for a static copy or a phone app that should use it
  //   ""             never
  api: { base: "auto" },

  // The specialists' review. Dr Salma's greeting, the About page and the stamps all follow these two words.
  //   vaccines   the 60 vaccine answers and the schedule
  //   health     the health library (pregnancy care, medicines, women's health, infections)
  //   "pending"   she says her information is "under review by specialists" and the stamp "Awaiting specialist review" shows
  //   "reviewed"  she says "reviewed by specialists" and the stamps go. Change the word only after the review form is signed.
  // With the campaign server, a sign-off recorded in the supervisor's logbook removes the stamp for that answer or topic.
  review: { vaccines: "pending", health: "pending" },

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
