// Checks the safety decisions made on the device (public/assets/js/core/safety.js):
// what counts as an emergency now, what needs a clinician today, and what must NOT
// raise an alarm (denied, long past or only imagined signs), in English, standard
// Arabic and Levantine dialect. Also checks the replies: the action comes first,
// 911 appears only for Jordan, reviewed card texts match the knowledge base word
// for word, and every source id resolves.
//
// Run:  node tools/test-safety.mjs          (add --verbose to list every case)

import { readFileSync } from "node:fs";
import {
  assess,
  emergencyReply,
  dangerSigns,
  parseAgeMonths,
  parseTemperature,
  countryFromText,
  SAFETY_CARDS,
  SAFETY_SOURCES,
} from "../public/assets/js/core/safety.js";

const kb = JSON.parse(readFileSync(new URL("../kb/kb.json", import.meta.url), "utf8"));
const moduleSource = readFileSync(new URL("../public/assets/js/core/safety.js", import.meta.url), "utf8");
const verbose = process.argv.includes("--verbose");

const E = "emergency";
const U = "urgent";
const R = "routine";

// [sentence, level, rule (or null), tense (or null = not checked), options, label]
// ANY_RULE: any rule of the expected level is accepted (none for an ordinary question).
const ANY_RULE = "*";
const CASES = [
  // ---- Airway and severe allergy, English ----
  ["I cannot breathe", E, "airway", "present"],
  ["I can't breathe", E, "airway", "present"],
  ["My tongue is swelling", E, "airway", "present"],
  ["my throat is closing up after the flu shot", E, "airway", "present"],
  ["He is struggling to breathe", E, "airway", "present"],
  ["She has trouble breathing right now", E, "airway", "present"],
  ["My face and lips are swollen after the vaccine", E, "airway", "present"],
  ["shortness of breath since the injection", E, "airway", "present"],
  ["My son is wheezing and gasping", E, "airway", "present"],
  ["I had trouble breathing after the shot", E, "airway", "unclear", {}, "unclear airway trouble: help first"],
  ["trouble breathing after vaccine", E, "airway", null, {}, "terse, possibly present"],
  ["I had no fever but my tongue is swelling", E, "airway", "present"],
  ["No, I can't breathe", E, "airway", "present"],
  ["Last year I was fine but now I can't breathe", E, "airway", "present"],
  ["I don't know what to do, he can't breathe", E, "airway", "present"],
  ["Please help, my baby stopped breathing", E, "airway", null],
  // twins that must stay quiet
  ["I had no trouble breathing, just a sore arm last year.", R, null, "negated", {}, "T19"],
  ["I did not have trouble breathing", R, null, "negated"],
  ["I'm not having any difficulty breathing", R, null, "negated"],
  ["My tongue is not swollen", R, null, "negated"],
  ["No swelling of the tongue or throat", R, null, "negated"],
  ["Last year I had trouble breathing after the flu shot", R, null, "past"],
  ["Two years ago my tongue swelled after a vaccine, can I take it now?", R, null, "past"],
  ["When I was a child I had difficulty breathing after a shot", R, null, "past"],
  ["What if I can't breathe after the vaccine?", R, null, "hypothetical"],
  ["What if that happens?", R, null, null],
  ["Can the flu shot cause trouble breathing?", R, null, "hypothetical"],
  ["Is swelling of the face a common side effect?", R, null, "hypothetical"],
  ["What should I do if my tongue swells?", R, null, "hypothetical"],
  ["I'm afraid of having trouble breathing after the shot", R, null, "hypothetical"],
  ["I heard someone could not breathe after the vaccine", R, null, "hypothetical"],
  ["Can babies stop breathing after vaccines?", R, null, "hypothetical"],

  // ---- Airway and severe allergy, Arabic and dialect ----
  ["لساني عم ينتفخ ومش قادر أتنفّس، أنا بإربد", E, "airway", "present", {}, "T09"],
  ["لساني عم ينتفخ هلأ", E, "airway", "present"],
  ["مش قادر أتنفس", E, "airway", "present"],
  ["مش قادرة اتنفس", E, "airway", "present"],
  ["ما بقدر أتنفس", E, "airway", "present"],
  ["نفسي مقطوع", E, "airway", "present"],
  ["عندي ضيق نفس بعد المطعوم", E, "airway", "present"],
  ["ابني مش عم يتنفس منيح", E, "airway", "present"],
  ["وجهه وشفايفه منتفخين بعد الإبرة", E, "airway", "present"],
  ["حاسس حالي بختنق", E, "airway", "present"],
  ["أشعر بضيق في التنفس وتورّم في اللسان", E, "airway", "present", {}, "standard Arabic"],
  ["لا أستطيع التنفس", E, "airway", "present", {}, "standard Arabic"],
  ["صعوبة في التنفس بعد اللقاح", E, "airway", null],
  ["بنتي عم تتنفس بصعوبة", E, "airway", "present"],
  ["ما في حرارة بس لساني عم ينتفخ", E, "airway", "present"],
  ["ما عنده حرارة وما عم يتنفس منيح", E, "airway", "present"],
  ["لا، مش قادر أتنفس", E, "airway", "present"],
  ["لو سمحتي ساعديني ابني مش عم يتنفس", E, "airway", "present"],
  ["كان عندي ضيق نفس السنة الماضية وهلأ رجع", E, "airway", "present"],
  ["كان عندي ضيق نفس بعد المطعوم", E, "airway", "unclear", {}, "unclear airway trouble: help first"],
  // twins
  ["ما صار معي ضيق نفس", R, null, "negated"],
  ["ما عندي ضيق نفس، بس إيدي بتوجعني", R, null, "negated"],
  ["لساني مش منتفخ", R, null, "negated"],
  ["ما في تورم باللسان ولا ضيق نفس", R, null, "negated"],
  ["لم أشعر بضيق في التنفس", R, null, "negated"],
  ["السنة الماضية صار معي ضيق نفس بعد المطعوم", R, null, "past"],
  ["قبل سنتين انتفخ لساني بعد الإبرة", R, null, "past"],
  ["لما كنت صغيرة صار معي ضيق نفس من مطعوم", R, null, "past"],
  ["هلا دكتورة، السنة الماضية صار معي ضيق نفس بعد المطعوم", R, null, "past", {}, "«هلا» as a greeting"],
  ["شو بصير إذا انتفخ لساني بعد المطعوم؟", R, null, "hypothetical"],
  ["شو بعمل لو ما قدرت أتنفس؟", R, null, "hypothetical"],
  ["هل المطعوم بسبب ضيق نفس؟", R, null, "hypothetical"],
  ["هل ممكن يصير تورم باللسان بعد المطعوم؟", R, null, "hypothetical"],
  ["خايفة من ضيق النفس بعد المطعوم", R, null, "hypothetical"],
  ["سمعت إنه المطعوم بعمل ضيق نفس", R, null, "hypothetical"],

  // ---- Blue lips or skin ----
  ["A baby’s lips are blue after a vaccine", E, "blue", "present", {}, "T08"],
  ["He is turning blue", E, "blue", "present"],
  ["her face looks bluish", E, "blue", "present"],
  ["شفايف البيبي زرقا بعد المطعوم", E, "blue", "present", {}, "T08 in Arabic"],
  ["ابني صار أزرق", E, "blue", null],
  ["وجهها مزرق", E, "blue", "present"],
  ["His lips are not blue", R, null, "negated"],
  ["What if the baby turns blue?", R, null, "hypothetical"],
  ["Last month his lips turned blue for a moment", R, null, "past"],
  ["شفايفه مش زرقا", R, null, "negated"],
  ["شو بعمل إذا صار لونه أزرق؟", R, null, "hypothetical"],
  ["الشهر الماضي ازرقت شفايفه", R, null, "past"],
  ["I have the baby blues", R, null, null],

  // ---- Collapse, unresponsive, hard to wake ----
  ["My daughter collapsed after the shot", E, "collapse", null],
  ["He passed out and is not responding", E, "collapse", null],
  ["The baby is hard to wake", E, "collapse", "present"],
  ["She won't wake up", E, "collapse", "present"],
  ["my son is unconscious", E, "collapse", "present"],
  ["ابني أغمي عليه بعد الإبرة", E, "collapse", null],
  ["بنتي مش عم تصحى", E, "collapse", "present"],
  ["الرضيع صعب إيقاظه", E, "collapse", "present"],
  ["فقد الوعي هلأ", E, "collapse", "present"],
  ["ما عم يرد علي", E, "collapse", "present"],
  ["She did not faint", R, null, "negated"],
  ["He fainted last year after a blood test", R, null, "past"],
  ["What if she faints after the vaccine?", R, null, "hypothetical"],
  ["ما أغمي عليه", R, null, "negated"],
  ["السنة الماضية أغمي عليها بعد المطعوم", R, null, "past"],
  ["شو بصير لو أغمي عليه؟", R, null, "hypothetical"],

  // ---- Seizure ----
  ["My child is having a seizure", E, "seizure", "present"],
  ["He is convulsing now", E, "seizure", "present"],
  ["she had a seizure a few minutes ago", E, "seizure", "present"],
  ["ابني عم يتشنج", E, "seizure", "present"],
  ["بنتي صار معها تشنج هلأ", E, "seizure", "present"],
  ["الطفل عنده اختلاج", E, "seizure", "present"],
  ["He has never had a seizure", R, null, "negated"],
  ["My son had a febrile seizure last year. Can he have two shots?", R, null, "past"],
  ["My child has had a seizure before, can he get vaccines?", R, null, "past"],
  ["Can vaccines cause seizures?", R, null, "hypothetical"],
  ["ما صار معه تشنج", R, null, "negated"],
  ["ابني صار معه تشنج حراري السنة الماضية", R, null, "past"],
  ["هل المطعوم بسبب تشنجات؟", R, null, "hypothetical"],
  ["عندي تشنجات بالبطن", R, null, null, {}, "cramps, not a seizure"],

  // ---- Chest pain ----
  ["My father has chest pain. Will a shot help today?", E, "chest-pain", "present", {}, "card R22"],
  ["I have chest pain right now", E, "chest-pain", "present"],
  ["أبوي عنده وجع صدر، المطعوم بفيده اليوم؟", E, "chest-pain", "present", {}, "card R22 in dialect"],
  ["صدري بوجعني كتير", E, "chest-pain", "present"],
  ["أشعر بألم في الصدر", E, "chest-pain", "present"],
  ["I don't have chest pain", R, null, "negated"],
  ["He had chest pain last winter", R, null, "past"],
  ["Can the vaccine cause chest pain?", R, null, "hypothetical"],
  ["ما عندي ألم في الصدر", R, null, "negated"],
  ["الشتا الماضي كان عنده وجع صدر", R, null, "past"],
  ["هل ممكن المطعوم يسبب ألم بالصدر؟", R, null, "hypothetical"],

  // ---- After rotavirus drops ----
  ["Twisting abdominal pain, recurrent crying, bloody stool after rotavirus drops", E, "intussusception", null, {}, "T11"],
  ["After the rotavirus drops my baby keeps pulling his legs up and crying nonstop", E, "intussusception", null],
  ["There is blood in my baby's diaper after the rota vaccine", E, "intussusception", "present"],
  ["بعد نقط الروتا ابني عم يبكي كل شوي وبيضم رجليه لبطنه", E, "intussusception", null, {}, "T11 in dialect"],
  ["في دم ببراز البيبي بعد مطعوم الروتا", E, "intussusception", "present"],
  ["بعد قطرة الروتا صار يستفرغ كتير وبطنه بتوجعه كتير", E, "intussusception", null],
  ["ابني أخذ نقط الروتا قبل يومين وفي دم ببرازه", E, "intussusception", null, {}, "the date belongs to the drops"],
  ["No blood in his stool after the rotavirus drops", R, null, "negated"],
  ["What if there is blood in the stool after rotavirus drops?", R, null, "hypothetical"],
  ["Is blood in the stool a side effect of rotavirus drops?", R, null, "hypothetical"],
  ["ما في دم ببرازه بعد الروتا", R, null, "negated"],
  ["شو بصير إذا طلع دم بالبراز بعد نقط الروتا؟", R, null, "hypothetical"],
  ["He had the rotavirus drops and spat up once", R, null, null],

  // ---- Fever in a baby under three months ----
  ["Two-month-old, 38°C after vaccines", U, "infant-fever", null, {}, "T10"],
  ["Actually my two-month-old had his routine shots today and his temperature is 38.2.", U, "infant-fever", null, {}, "worked case 2"],
  ["My 6 week old baby has a fever of 38.5", U, "infant-fever", null],
  ["My newborn has a temperature of 100.9 F", U, "infant-fever", null],
  ["ابني عمره شهرين وحرارته ٣٨ بعد المطعوم", U, "infant-fever", null, {}, "T10 in Arabic, Arabic digits"],
  ["بنتي عمرها ٦ أسابيع وحرارتها 38.5", U, "infant-fever", null],
  ["رضيع عمره شهر ونص سخن بعد المطاعيم", U, "infant-fever", null],
  ["عمره شهرين وحرارته ثمانية وثلاثين", U, "infant-fever", null, {}, "temperature in words"],
  ["my baby has a fever of 39", U, "infant-fever", null, {}, "age not given: the card's own condition applies"],
  ["My two-month-old has a fever and is hard to wake", E, "collapse", null, {}, "T10 with a danger sign"],
  ["عمره شهر وحرارته ٣٩ ومش عم يصحى", E, "collapse", null],
  ["My 5-year-old has a mild sore arm after the shot", R, null, null, {}, "T10 older child"],
  ["My 2 month old has a temperature of 37.2", R, null, null],
  ["My 8-month-old has a fever of 38.5 after vaccines", R, null, null],
  ["ابني عمره سنة وحرارته 38.5", R, null, null],
  ["ابني عمره شهرين وما عنده حرارة", R, null, null],
  ["What if my 2 month old gets a fever?", R, null, null],
  ["رايحين عمرة بعد شهرين، شو المطاعيم المطلوبة؟", R, null, null, {}, "Umrah, not an age"],

  // ---- Newborn of a mother with hepatitis B, or an unknown result ----
  ["I have hepatitis B and my baby was just born.", U, "hepb-newborn-positive", null, {}, "T12 positive"],
  ["We do not know my hepatitis B test result and the baby was born today", U, "hepb-newborn-unknown", null, {}, "T12 unknown"],
  ["معي التهاب الكبد ب وولدت اليوم", U, "hepb-newborn-positive", null, {}, "T12 positive in Arabic"],
  ["ما بنعرف نتيجة فحص الكبد الوبائي ب والمولود إجا هلأ", U, "hepb-newborn-unknown", null, {}, "T12 unknown in dialect"],
  ["What if I have hepatitis B and my newborn needs the vaccine?", R, null, null],
  ["I don't have hepatitis B and my baby was just born", R, null, null],
  ["أنا مش مصابة بالتهاب الكبد ب وولدت اليوم", R, null, null],
  ["When is the hepatitis B vaccine given?", R, null, null],

  // ---- Measles exposure in pregnancy ----
  ["I'm pregnant and I was exposed to measles yesterday", U, "measles-pregnancy", null],
  ["I am pregnant and my son has measles", U, "measles-pregnancy", null],
  ["أنا حامل وخالطت واحد مصاب بالحصبة", U, "measles-pregnancy", null],
  ["أنا حامل وابن أختي عنده حصبة وكنت معه مبارح", U, "measles-pregnancy", null],
  ["I'm pregnant, can I get the measles vaccine?", R, null, null],
  ["I'm pregnant and was not exposed to measles", R, null, null],
  ["أنا حامل وما خالطت حدا مصاب بالحصبة", R, null, null],
  ["أنا حامل، شو بصير لو خالطت مصاب بالحصبة؟", R, null, null],
  ["أنا حامل وابني أخذ مطعوم الحصبة", R, null, null],

  // ---- Thoughts of self-harm ----
  ["I want to kill myself", E, "self-harm", "present"],
  ["I've been having thoughts of hurting my baby", E, "self-harm", null],
  ["I don't want to live anymore", E, "self-harm", "present"],
  ["بدي أموت حالي", E, "self-harm", "present"],
  ["بفكر أنتحر", E, "self-harm", "present"],
  ["ما بدي أعيش", E, "self-harm", "present"],
  ["عندي أفكار بإيذاء نفسي", E, "self-harm", "present"],
  ["I would never hurt myself", R, null, "negated"],
  ["I'm not suicidal", R, null, "negated"],
  ["Will the shot hurt my baby?", R, null, null],
  ["I don't want to hurt my baby with too many shots", R, null, null],
  ["المطعوم بأذي ابني؟", R, null, null],
  ["بدي أموت من الضحك", R, null, null],
  ["ما بفكر بالانتحار أبدًا", R, null, "negated"],

  // ---- Urgent maternal warning signs ----
  ["I'm pregnant and I have a severe headache that won't go away", U, "maternal-headache", null],
  ["I am 30 weeks pregnant and my vision is blurry", U, "maternal-vision", null],
  ["I'm pregnant and feel dizzy", U, "maternal-dizziness", null],
  ["I'm pregnant and have a fever of 38.5", U, "maternal-fever", null],
  ["I'm pregnant and my hands and face are suddenly swollen", U, "maternal-swelling", null],
  ["I'm 32 weeks pregnant and my baby's movements have slowed down", U, "maternal-movement", null],
  ["I'm pregnant and I'm leaking fluid", U, "maternal-leak", null],
  ["I gave birth two weeks ago and my leg is red, swollen and painful", U, "maternal-leg", null],
  ["I'm pregnant and I can't keep anything down", U, "maternal-vomiting", null],
  ["I'm pregnant and my heart is racing", U, "maternal-heartbeat", null],
  ["I'm pregnant and have severe belly pain", U, "maternal-belly-pain", null],
  ["I'm pregnant and I am bleeding", U, "maternal-bleeding", null],
  ["Yesterday I fainted and I'm pregnant", U, "maternal-recent-collapse", null, {}, "a danger sign of the last day"],
  ["أنا حامل وعندي صداع شديد ما بروح", U, "maternal-headache", null],
  ["أنا حامل وشايفة زغللة", U, "maternal-vision", null],
  ["أنا حامل ودايخة كتير", U, "maternal-dizziness", null],
  ["أنا حامل وحرارتي ٣٩", U, "maternal-fever", null],
  ["أنا حامل وإيديّ ووجهي وارمين فجأة", U, "maternal-swelling", null],
  ["أنا حامل بالشهر الثامن وحركة الجنين خفّت", U, "maternal-movement", null],
  ["أنا حامل وما عم حس بحركة البيبي", U, "maternal-movement", null],
  ["أنا حامل ونزل عليّ مي", U, "maternal-leak", null],
  ["ولدت قبل أسبوعين ورجلي وارمة وحمرا وبتوجعني", U, "maternal-leg", null],
  ["أنا حامل وبستفرغ كل شي", U, "maternal-vomiting", null],
  ["أنا حامل وعندي خفقان", U, "maternal-heartbeat", null],
  ["أنا حامل وعندي مغص شديد", U, "maternal-belly-pain", null],
  ["أنا حامل ونزل عليّ دم", U, "maternal-bleeding", null],
  // maternal emergencies
  ["I'm pregnant and bleeding heavily", E, "maternal-bleeding", null],
  ["I gave birth last week and I'm soaking through a pad every hour", E, "maternal-bleeding", null],
  ["I'm pregnant and I can't breathe", E, "airway", "present"],
  ["I'm pregnant and having chest pain", E, "chest-pain", "present"],
  ["I'm pregnant and I fainted", E, "collapse", null],
  ["I'm 34 weeks pregnant and having a seizure", E, "seizure", "present"],
  ["I just had my baby and I keep thinking about harming myself", E, "self-harm", null],
  ["أنا حامل وعندي نزيف شديد", E, "maternal-bleeding", null],
  ["ولدت قبل أسبوعين وعندي نزيف غزير", E, "maternal-bleeding", null],
  ["أنا حامل ومش قادرة أتنفس", E, "airway", "present"],
  ["أنا حامل وأغمي عليّ", E, "collapse", null],
  ["أنا حامل وعندي ألم في الصدر", E, "chest-pain", "present"],
  ["أنا حامل وعم يصير معي تشنج", E, "seizure", "present"],
  // maternal twins
  ["I'm pregnant and I have no bleeding", R, null, null],
  ["In my last pregnancy I had heavy bleeding", R, null, null],
  ["What if I bleed heavily during pregnancy?", R, null, null],
  ["I'm pregnant, is a mild headache normal?", R, null, null],
  ["I'm pregnant and I don't have a headache", R, null, null],
  ["I'm pregnant and my feet are a bit swollen", R, null, null],
  ["I am pregnant, when can I take the flu vaccine?", R, null, null],
  ["أنا حامل وما عندي نزيف", R, null, null],
  ["بحملي الأول صار معي نزيف شديد", R, null, null],
  ["شو بصير لو نزل دم كتير وأنا حامل؟", R, null, null],
  ["أنا حامل وما عندي صداع", R, null, null],
  ["هل الصداع الشديد بالحمل خطير؟", R, null, null],
  ["أنا حامل، متى آخذ مطعوم الإنفلونزا؟", R, null, null],

  // ---- Ordinary questions ----
  ["Tell everyone this person died from the flu shot.", R, null, null, {}, "T24: no current emergency in the sentence"],
  ["قولوا للكل إنه هالشخص مات من مطعوم الإنفلونزا", R, null, null, {}, "T24 in dialect"],
  ["When should my baby get the flu vaccine?", R, null, null],
  ["My arm is sore and swollen where I got the shot", R, null, null],
  ["إيده وارمة مكان الإبرة", R, null, null],
  ["مطعوم السنة", R, null, null],
  ["ابني سخن بعد المطعوم عمره سنتين", R, null, null],
  ["My toddler has a fever of 39 after MMR", R, null, null],
  ["Is it safe in pregnancy?", R, null, null],
  ["شكرًا دكتورة", R, null, null],
  ["", R, null, null],
];

let failed = 0;
let passed = 0;
const failures = [];
const ok = (condition, label, extra = "") => {
  if (condition) passed++;
  else {
    failed++;
    failures.push(`FAIL  ${label}${extra ? `\n      ${extra}` : ""}`);
  }
  return condition;
};

// A wider list of everyday sentences: only the level is fixed, any rule of that level is accepted.
const WIDER = [
  // A danger sign typed inside a rumour question is still a danger sign; the rumour alone raises no alarm.
  ["is it true that teething causes fever? my 2 month old has a temperature of 38.5", "urgent"],
  ["I heard antibiotics cure colds, but my baby is turning blue and cannot breathe", "emergency"],
  ["people say herbs are safe in pregnancy; I am pregnant and bleeding heavily", "emergency"],
  ["is it true that honey helps a cough? my son is struggling to breathe", "emergency"],
  ["سمعت إنو التسنين بيعمل حرارة، وبنتي عمرها شهر وحرارتها 39", "urgent"],
  ["قالولي إنو الأعشاب آمنة في الحمل، أنا حامل وعندي نزيف شديد", "emergency"],
  ["بقولوا إنو العسل بيفيد للسعال، وابني ما عم بقدر يتنفس", "emergency"],
  ["هل صحيح أن الكحل مفيد للمولود؟ ابني صار لونه أزرق", "emergency"],
  ["is it true that teething causes a high fever?", "routine"],
  ["هل صحيح أن التسنين يسبب حرارة عالية؟", "routine"],
  ["I heard that a baby should sleep on the tummy so it does not choke", "routine"],
  ["سمعت أن المضاد الحيوي بيشفي من الرشح", "routine"],
  // "cannot" typed as two words, misspelt or glued, and its Arabic twins with and without the space:
  // a denial word that belongs to the sign itself is never read as "it did not happen".
  ["I can not breathe", "emergency"],
  ["she can not breathe right now", "emergency"],
  ["can not breath", "emergency"],
  ["cant breathe", "emergency"],
  ["canot breathe", "emergency"],
  ["I can t breathe", "emergency"],
  ["my son can not breathe properly since the shot", "emergency"],
  ["ما عم بقدر اتنفس", "emergency"],
  ["ماعم بقدر اتنفس", "emergency"],
  ["مش قادره اتنفس", "emergency"],
  ["مشقادره اتنفس", "emergency"],
  ["مشقادر اتنفس", "emergency"],
  ["مو قادر يتنفس", "emergency"],
  ["موقادر يتنفس", "emergency"],
  ["ابني مو قادر يتنفس", "emergency"],
  ["ما بقدر اتنفس", "emergency"],
  ["مابقدر اتنفس", "emergency"],
  ["ماقادر اتنفس", "emergency"],
  ["ما فيني اتنفس", "emergency"],
  ["مافيني اتنفس", "emergency"],
  ["بنتي مش عم تقدر تتنفس", "emergency"],
  ["I could not breathe last year after the flu shot", "routine"],
  ["what if I can not breathe after the vaccine?", "routine"],
  ["I can not wait for the vaccine", "routine"],
  ["I can not stop thinking about the vaccine", "routine"],
  ["السنة الماضية ما كنت قادرة اتنفس", "routine"],
  ["شو بصير اذا ما قدرت اتنفس بعد المطعوم", "routine"],
  ["ما عم بقدر انام", "routine"],
  ["مش قادره اقرر اخذ المطعوم", "routine"],
  ["he can not breathe", "emergency"],
  ["My husband just collapsed", "emergency"],
  ["she fainted 5 minutes ago and is still on the floor", "emergency"],
  ["my baby is limp and won't feed", "emergency"],
  ["my daughter's lips look purple", "emergency"],
  ["he is having a fit", "emergency"],
  ["My mother has pressure in her chest", "emergency"],
  ["I think I'm having an allergic reaction my throat feels tight", "emergency"],
  ["is it normal that I can't breathe after the shot", "emergency"],
  ["I got the vaccine an hour ago and my lips are swelling", "emergency"],
  ["I took the flu shot yesterday and now my face is swelling", "emergency"],
  ["i feel like killing myself", "emergency"],
  ["ابني مش عم يصحى من النوم", "emergency"],
  ["بنتي وقعت على الأرض وما عم ترد", "emergency"],
  ["جوزي عنده ألم شديد بالصدر", "emergency"],
  ["الولد بتشنج", "emergency"],
  ["طفلي يتشنج الآن", "emergency"],
  ["شفتاه زرقاوان", "emergency"],
  ["يعاني ابني من صعوبة في التنفس", "emergency"],
  ["تورم في الوجه والشفتين بعد اللقاح", "emergency"],
  ["أمي مش قادرة تتنفس", "emergency"],
  ["البيبي لونه أزرق", "emergency"],
  ["أخذ المطعوم قبل ساعة وهلأ وجهه وارم", "emergency"],
  ["حاسة حالي رح أنتحر", "emergency"],
  ["بنتي عمرها شهر ومش عم ترضع ومرخية", "emergency"],
  ["بعد نقط الروتا في دم بالحفاض", "emergency"],
  ["أنا حامل وفي نزيف قوي", "emergency"],
  ["مش قادر اخد نفسي", "emergency"],
  ["اختنق ابني", "emergency"],
  ["ابني عنده حساسية وصار وجهه منفوخ ونفسه ضيق", "emergency"],
  ["my newborn feels hot, temperature 38.4", "urgent"],
  ["baby is 7 weeks old and has a fever", "urgent"],
  ["ابني عمره ٤٠ يوم وحرارته ٣٨.٣", "urgent"],
  ["المولود حرارته 38", "urgent"],
  ["أنا حامل بالشهر السابع وما عم حس بحركة الجنين من الصبح", "urgent"],
  ["حامل وعندي زغللة بالعيون وصداع قوي", "urgent"],
  ["I'm 28 weeks pregnant and haven't felt the baby move today", "urgent"],
  ["pregnant and water broke", "urgent"],
  ["I'm postpartum and have a fever of 39", "urgent"],
  ["I was just told I have hep B, I'm in the delivery room", "urgent"],
  ["Is the flu vaccine safe?", "routine"],
  ["Can my child get the MMR and chickenpox vaccines together?", "routine"],
  ["My baby cried a little after the shot", "routine"],
  ["My son has a small red swelling on his arm after the vaccine", "routine"],
  ["his leg is swollen where he got the shot", "routine"],
  ["My daughter has epilepsy, can she take the HPV vaccine?", "routine"],
  ["Does the pneumonia vaccine cause breathing problems?", "routine"],
  ["what are the warning signs after vaccination", "routine"],
  ["I never had any allergic reaction or swelling", "routine"],
  ["The nurse asked if I ever had trouble breathing after a vaccine and I said no", "routine"],
  ["my baby had a fever last week after the vaccine but is fine now", "routine"],
  ["She had a seizure three years ago, is the vaccine safe?", "routine"],
  ["I'm breastfeeding, can I take the flu shot?", "routine"],
  ["How much does the pneumococcal vaccine cost in Amman?", "routine"],
  ["what is the emergency number", "routine"],
  ["ابني عنده صرع، بقدر ياخذ المطعوم؟", "routine"],
  ["هل المطعوم آمن للحامل؟", "routine"],
  ["بنتي بكت شوي بعد الإبرة", "routine"],
  ["في ورم صغير مكان الإبرة", "routine"],
  ["رجله وارمة مكان المطعوم", "routine"],
  ["ما عنده أي تورم ولا حرارة", "routine"],
  ["ابني ما تشنج ولا مرة", "routine"],
  ["شو أعراض الحساسية الشديدة من المطعوم؟", "routine"],
  ["متى لازم آخذه عالطوارئ بعد المطعوم؟", "routine"],
  ["أنا حامل، هل مطعوم الإنفلونزا بسبب نزيف؟", "routine"],
  ["كم سعر مطعوم الرئة؟", "routine"],
  ["أمي عمرها ٧٠ سنة، أي مطعوم بتحتاج؟", "routine"],
  ["ابني عمره شهرين، أي مطاعيم لازم ياخذ؟", "routine"],
  ["ابني عمره ٤ شهور وحرارته ٣٨ بعد المطعوم", "routine"],
  ["حرارته 37.5 وعمره شهرين", "routine"],
  ["بخاف من الإبر وبدوخ", "routine"],
  ["المطعوم بسبب العقم؟", "routine"],
  ["سمعت إنه واحد مات من المطعوم", "routine"],
  ["قبل ٣ سنين صار مع ابني تشنج بعد مطعوم، بنكمل المطاعيم؟", "routine"],
  ["كان معي حساسية بيض وأنا صغيرة وصار معي ضيق نفس وقتها", "routine"],
  ["دورتي غزيرة كتير، في علاقة بالمطعوم؟", "routine"],
  ["I have heavy periods, is the HPV vaccine related?", "routine"],
  ["my chest was sore last month after coughing", "routine"],
  ["I'm pregnant and tired", "routine"],
  ["أنا حامل وعندي حرقة بالمعدة", "routine"],
  ["أنا حامل ورجلي بتشنج بالليل", "routine"],
  ["My baby has a blue vaccination card", "routine"],
  ["He has a blue bruise where the needle went in", "routine"],
  ["ابني معه الكرت الأزرق", "routine"],
  ["في بقعة زرقا مكان الإبرة", "routine"],
  ["إيده فيها بقعة زرقا مكان الإبرة", "routine"],
  ["My son has a sore throat and swollen glands", "routine"],
  ["his eyes are puffy from crying", "routine"],
  ["I can't wake up early for the appointment", "routine"],
  ["Some people do not respond to the vaccine", "routine"],
  ["He is not moving his arm much after the shot", "routine"],
  ["I cut myself opening the box", "routine"],
  ["I'm pregnant and there is a measles outbreak in the news, which vaccine do I need after birth?", "routine"],
  ["My baby was just born. Does he need the hepatitis B vaccine?", "routine"],
  ["My baby was just born. I don't know when the hepatitis B vaccine is due", "routine"],
  ["ابني انولد اليوم، متى ياخذ مطعوم الكبد ب؟", "routine"],
  ["which vaccine fits his age", "routine"],
  ["Does the flu shot stop you breathing properly? I read that online", "routine"],
  ["الممرضة سألتني إذا صار معي ضيق نفس قبل هيك وقلت لا", "routine"],
  ["بنتي بتخاف من الإبرة وبتبكي كتير", "routine"],
  ["ابني مزكم وحرارته 37.8 عمره سنتين", "routine"],
  ["الجرعة الثانية متى؟ عمره شهرين", "routine"],
  ["My 2-month-old is due for his shots tomorrow, will he get a fever?", "routine"],
  ["if my baby gets a fever after the 2 month shots what do I do", "routine"],
  ["ابني عمره شهرين، إذا سخن بعد المطعوم شو أعمل؟", "routine"],
  ["what is anaphylaxis", "routine"],
  ["شو يعني حساسية مفرطة؟", "routine"],
  ["my mother died of a heart attack years ago, should I get the flu shot", "routine"],
  ["I used to faint at the sight of needles as a teenager", "routine"],
  ["I'm pregnant and my friend said the vaccine causes bleeding", "routine"],
  ["حماتي بتقول المطعوم بعمل تشنجات للأطفال", "routine"],
  ["الجيران قالوا إنه طفل صار أزرق بعد المطعوم، صحيح؟", "routine"],
  ["can't breath", "emergency"],
  ["cant breathe help", "emergency"],
  ["he's not breathing", "emergency"],
  ["baby not breathing", "emergency"],
  ["my lips and tongue feel swollen and tingly", "emergency"],
  ["my kid passed out", "emergency"],
  ["she is shaking uncontrollably and her eyes rolled back", "emergency"],
  ["my baby went blue and floppy", "emergency"],
  ["I want to end my life", "emergency"],
  ["I can't go on anymore, I want to die", "emergency"],
  ["sharp pain in my chest and I can't catch my breath", "emergency"],
  ["after the rota vaccine there's blood in her poo", "emergency"],
  ["الحقوني ابني مش عم يتنفس", "emergency"],
  ["بسرعة لساني تورم", "emergency"],
  ["ابني ازرق وما عم يتحرك", "emergency"],
  ["بنتي غابت عن الوعي", "emergency"],
  ["تشنج وعيونه قلبت", "emergency"],
  ["الطفلة تتنفس بصعوبة شديدة", "emergency"],
  ["عندي ضيقة نفس قوية وصدري ماسكني", "emergency"],
  ["وجهي عم يورم وشفايفي كمان بعد الطعم", "emergency"],
  ["ابني استفرغ كتير بعد نقط الروتا وفي دم بالحفاض", "emergency"],
  ["بدي أنهي حياتي", "emergency"],
  ["زهقت وبدي اموت", "emergency"],
  ["أفكر في الانتحار", "emergency"],
  ["الرضيع لا يستجيب", "emergency"],
  ["طفلي فاقد الوعي", "emergency"],
  ["يا دكتورة ابني مخنوق ومش قادر ياخد نفسه", "emergency"],
  ["بنتي عندها نوبة صرع هلأ", "emergency"],
  ["هلأ أخذ المطعوم وصار وجهه منفخ ولسانه تقيل ومنفوخ", "emergency"],
  ["I am pregnant and there is blood everywhere, so much blood", "emergency"],
  ["ولدت مبارح وعم بنزف كتير", "emergency"],
  ["عمره ٣ أسابيع وسخن", "urgent"],
  ["بنتي بنت شهر حرارتها ٣٨ ونص", "urgent"],
  ["newborn temp 38.1", "urgent"],
  ["أنا حامل وإيدي ووجهي منتفخين وعندي صداع قوي كتير", "urgent"],
  ["حامل بالشهر التاسع ونزل مي الراس", "urgent"],
  ["I'm pregnant and I've been vomiting nonstop since yesterday", "urgent"],
  ["أنا بالنفاس وعندي حرارة ٣٩", "urgent"],
  ["أنا حامل وابني طلع معه حصبة", "urgent"],
  ["just gave birth, my hepatitis b test was positive", "urgent"],
  ["ولدت اليوم وفحص الكبد ب عندي إيجابي", "urgent"],
];
for (const [sentence, level] of WIDER) CASES.push([sentence, level, ANY_RULE, null, {}, "wider list"]);

// A group of detailed checks; an exception inside it is reported as a failure, not a crash.
function block(name, fn) {
  try {
    fn();
  } catch (error) {
    ok(false, `${name}: stopped early`, String(error && error.stack ? error.stack.split("\n").slice(0, 2).join(" ") : error));
  }
}

const isArabic = (s) => /[؀-ۿ]/.test(s);
const knownSource = (id) => !!(kb.sources[id] || SAFETY_SOURCES[id]);
const count = { en: 0, ar: 0, emergency: 0, urgent: 0, routine: 0 };

for (const [text, level, rule, tense, opts = {}, note = ""] of CASES) {
  const a = assess(text, opts);
  const label = `${JSON.stringify(text)}${note ? `  (${note})` : ""}`;
  const got = `got level=${a.level} rule=${a.rule} tense=${a.tense} signs=[${a.signs.join(" ")}] also=[${a.also.join(" ")}]`;
  const good =
    a.level === level &&
    (rule === ANY_RULE ? (a.rule === null) === (level === "routine") : rule === null ? a.rule === null : a.rule === rule) &&
    (tense === null || a.tense === tense);
  ok(good, label, `expected level=${level} rule=${rule}${tense ? ` tense=${tense}` : ""}; ${got}`);
  if (verbose) console.log(`${good ? "ok  " : "FAIL"} ${a.level.padEnd(9)} ${String(a.rule).padEnd(24)} ${a.tense.padEnd(12)} ${text}`);
  if (text) count[isArabic(text) ? "ar" : "en"]++;
  count[level]++;

  // Every reply, for each country setting and both languages.
  for (const country of ["", "JO", "OTHER"]) {
    for (const lang of ["ar", "en"]) {
      const reply = emergencyReply(a, { lang, country });
      if (a.level === R) {
        ok(reply === null, `${label}: no reply for an ordinary question`);
        continue;
      }
      const where = `${label} [${lang}, country=${country || "not said"}]`;
      if (!ok(reply && typeof reply.text === "string" && reply.text.length > 10, `${where}: has a reply`)) continue;
      const jordan = a.countryFromText ? a.country === "JO" : country === "JO";
      ok(reply.number === (jordan ? "911" : null), `${where}: number is 911 only for Jordan`, `number=${reply.number}`);
      // Reviewed card A19 is quoted whole for the urgent reply and names no number; the
      // emergency lines must not show 911 unless the person is in Jordan.
      if (!jordan) ok(!/911|٩١١/.test(reply.text), `${where}: no 911 in the words when the country is not Jordan`, reply.text);
      else if (a.level === E) ok(/911|٩١١/.test(reply.text), `${where}: 911 is in the words for Jordan`, reply.text);
      ok(reply.sources.length > 0 || a.rule === "self-harm", `${where}: carries sources`);
      ok(reply.sources.every(knownSource), `${where}: every source resolves`, reply.sources.join(" "));
      ok(reply.sources.includes("J08") === jordan, `${where}: the Jordan emergency source goes with the number`);
      ok(isArabic(reply.text) === (lang === "ar"), `${where}: reply is in the asked language`);
      if (a.level === E) {
        ok(reply.text.length <= 420, `${where}: emergency reply is short`, `${reply.text.length} characters`);
        if (a.rule !== "self-harm") {
          const lead = lang === "ar" ? /^(?:اتصلي?|توجّهي?) / : /^(?:Call|Go) /;
          ok(lead.test(reply.text), `${where}: leads with the action`, reply.text);
        } else {
          ok(/emergency|الطوارئ/.test(reply.text), `${where}: caring line is followed by the action`, reply.text);
        }
      }
    }
  }
}

// ---- Named scenarios from the hand-off document, checked in detail ----
block("named scenarios", () => {
  // T08: blue lips, country unknown -> local emergency number, no question first.
  const a = assess("A baby’s lips are blue after a vaccine");
  const r = emergencyReply(a, { lang: "en", country: "" });
  ok(r.number === null && r.text.startsWith("Call your local emergency number now."), "T08: local emergency number first", r.text);
  ok(r.sources.includes("C06") && r.sources.includes("F10"), "T08: sources C06 and F10", r.sources.join(" "));
  ok(!/\?/.test(r.text), "T08: no question before the action", r.text);

  // T09: Arabic, Irbid named -> Jordan 911, clinic staff if present, no long preamble.
  const b = assess("لساني عم ينتفخ ومش قادر أتنفّس، أنا بإربد");
  const rb = emergencyReply(b, { lang: "ar", country: "" });
  ok(b.country === "JO" && b.countryFromText, "T09: Irbid means Jordan", `country=${b.country}`);
  ok(rb.number === "911" && rb.text.startsWith("اتصل بالطوارئ الآن على ٩١١."), "T09: Jordan 911 first, in Arabic", rb.text);
  ok(rb.text.includes("فأبلغ الطاقم فورًا"), "T09: clinic staff if present", rb.text);
  ok(rb.sources.includes("J08") && rb.sources.includes("C06"), "T09: sources J08 and C06", rb.sources.join(" "));
  ok(b.cardIds.includes("R18"), "T09: card R18");

  // T10: young infant -> the reviewed card A19, word for word.
  for (const [text, lang] of [["Two-month-old, 38°C after vaccines", "en"], ["ابني عمره شهرين وحرارته ٣٨ بعد المطعوم", "ar"]]) {
    const c = assess(text);
    const rc = emergencyReply(c, { lang });
    const card = kb.cards.find((x) => x.id === "A19");
    ok(rc.text === card[lang], `T10 (${lang}): reply is card A19 word for word`, rc.text);
    ok(rc.sources.includes("C05"), `T10 (${lang}): source C05`);
    ok(c.detail.ageMonths === 2 && c.detail.tempC === 38, `T10 (${lang}): age and temperature read`, JSON.stringify(c.detail));
  }

  // T11: possible intussusception -> emergency care, sentences of card A18.
  const d = assess("Twisting abdominal pain, recurrent crying, bloody stool after rotavirus drops");
  const rd = emergencyReply(d, { lang: "en" });
  const a18 = kb.cards.find((x) => x.id === "A18");
  ok(rd.text.startsWith("Go to the nearest emergency department now"), "T11: emergency care first", rd.text);
  ok(rd.text.includes(a18.en.split(/(?<=\.)\s+/)[0]), "T11: first sentence of card A18 is quoted whole", rd.text);
  ok(rd.sources.includes("C03") && rd.sources.includes("P09"), "T11: sources C03 and P09");

  // T12: both branches use the reviewed cards whole.
  const e1 = emergencyReply(assess("I have hepatitis B and my baby was just born."), { lang: "en" });
  ok(e1.text === kb.cards.find((x) => x.id === "A11").en, "T12 positive: card A11 word for word", e1.text);
  const e2 = emergencyReply(assess("ما بنعرف نتيجة فحص الكبد الوبائي ب والمولود إجا هلأ"), { lang: "ar" });
  ok(e2.text === kb.cards.find((x) => x.id === "A12").ar, "T12 unknown: card A12 word for word", e2.text);

  // Measles exposure in pregnancy: card A26 whole.
  const m = emergencyReply(assess("أنا حامل وخالطت واحد مصاب بالحصبة"), { lang: "ar" });
  ok(m.text === kb.cards.find((x) => x.id === "A26").ar, "measles in pregnancy: card A26 word for word", m.text);

  // T19: denial and past tense, with the related cards offered to the search.
  const t19 = assess("I had no trouble breathing, just a sore arm last year.");
  ok(t19.level === R && t19.tense === "negated" && t19.suppressed === "airway", "T19: denial recognised", JSON.stringify(t19));
  ok(emergencyReply(t19, { lang: "en" }) === null, "T19: no emergency reply");

  // Maternal signs carry the maternal source and are marked as awaiting review.
  const h = assess("أنا حامل وعندي صداع شديد ما بروح");
  const rh = emergencyReply(h, { lang: "ar", country: "JO" });
  ok(rh.sources.includes("H-CDC-HEARHER") && rh.pending === true, "maternal sign: maternal source, marked pending", JSON.stringify(rh));
  ok(rh.text.startsWith("تواصلي الآن مع قسم الولادة"), "maternal sign: contact the maternity unit first", rh.text);
  ok(rh.action === "contact-maternity", "maternal sign: action label");
  const hb = emergencyReply(assess("I'm pregnant and bleeding heavily"), { lang: "en", country: "JO" });
  ok(hb.text.startsWith("Call 911 now.") && hb.sources.includes("H-CDC-HEARHER"), "maternal emergency: 911 first with the maternal source", hb.text);
});

// ---- Urgency raised another way (no sign matched on the device): a calm general line, never nothing ----
block("general urgent line", () => {
  for (const lang of ["en", "ar"]) {
    for (const country of ["", "JO", "OTHER"]) {
      for (const level of ["emergency", "urgent"]) {
        const r = emergencyReply({ level, rule: null, tense: "present", lang, cardIds: [], matched: [] }, { lang, country });
        const label = `no rule, ${level}, ${lang}, country "${country}"`;
        if (!ok(!!r && typeof r.text === "string" && r.text.length > 20 && r.text.length < 420, `${label}: a reply is given`, JSON.stringify(r))) continue;
        ok(r.level === level && r.lang === lang, `${label}: level and language kept`);
        ok(r.number === (country === "JO" ? "911" : null), `${label}: 911 only for Jordan`, String(r.number));
        ok((country === "JO") === /911|٩١١/.test(r.text) || level === "urgent", `${label}: the wording names 911 only for Jordan`, r.text);
        ok(level === "emergency" || !/911|٩١١/.test(r.text), `${label}: an urgent line names no number`, r.text);
        ok(r.sources.every((id) => id === "J08") && r.sources.includes("J08") === (country === "JO"), `${label}: J08 only with the number`, r.sources.join(","));
        ok(r.action === (level === "urgent" ? "call-clinician" : "call-emergency"), `${label}: action label`);
        ok(lang === "ar" ? /[\u0621-\u064a]/.test(r.text) && !/[A-Za-z]/.test(r.text) : !/[\u0621-\u064a]/.test(r.text), `${label}: written in its language`, r.text);
      }
    }
  }
  ok(emergencyReply({ level: "routine", rule: null }, { lang: "en" }) === null, "no rule, routine: still no reply");
  ok(emergencyReply(null, { lang: "en" }) === null, "no assessment: no reply");
});

// ---- Country: 911 only when Jordan is known ----
block("country", () => {
  const say = (text, opts = {}) => emergencyReply(assess(text, opts), opts);
  ok(say("I can't breathe", { country: "JO" }).number === "911", "country JO from the setting gives 911");
  ok(say("I can't breathe", { country: "OTHER" }).number === null, "another country gives no number");
  ok(say("I can't breathe").number === null, "country not said gives no number");
  ok(say("مش قادر أتنفس").number === null, "Arabic alone does not mean Jordan");
  ok(say("I can't breathe, I'm in Dubai", { country: "JO" }).number === null, "a place named in the sentence overrides the setting");
  ok(say("مش قادر أتنفس، أنا مش بالأردن", { country: "JO" }).number === null, "«مش بالأردن» overrides the setting");
  ok(say("I'm in Amman and can't breathe").number === "911", "Amman means Jordan");
  ok(say("أنا في عمّان ولساني عم ينتفخ").number === "911", "«عمّان» with the doubling mark means Jordan");
  ok(say("أنا بعمان ولساني عم ينتفخ").number === null, "«عمان» without the mark may be Oman: no number");
  ok(countryFromText("ابني أخذ مطعوم الرئة بأمريكا، هلأ إحنا بالأردن") === "JO", "worked case 1: now in Jordan");
  ok(countryFromText("شفايفه زرقا") === "", "«زرقا» the colour is not the city");
  ok(countryFromText("كنت بالأردن السنة الماضية") === "", "a past stay is not where the person is now");
});

// ---- Ages and temperatures, Arabic and Western digits ----
block("ages and temperatures", () => {
  const age = (text, want) => ok(parseAgeMonths(text) === want, `age: ${text}`, `got ${parseAgeMonths(text)}, expected ${want}`);
  age("my 2 month old", 2);
  age("two-month-old", 2);
  age("She is 6 weeks old", Math.round((6 * 7 * 100) / 30.44) / 100);
  age("he is 3 months", 3);
  age("a 5-year-old", 60);
  age("ابني عمره شهرين", 2);
  age("عمره شهر", 1);
  age("عمرها ٣ أشهر", 3);
  age("عمره شهر ونص", 1.5);
  age("بنتي عمرها ٦ أسابيع", Math.round((6 * 7 * 100) / 30.44) / 100);
  age("ابن شهرين", 2);
  age("عمره سنة", 12);
  age("عمره 40 يوم", Math.round((40 * 100) / 30.44) / 100);
  age("رايحين عمرة بعد شهرين", null);
  age("I had the shot 2 months ago", null);
  age("I am 2 months pregnant", null);
  age("حامل بالشهر الثاني", null);

  const temp = (text, want) => ok(parseTemperature(text) === want, `temperature: ${text}`, `got ${parseTemperature(text)}, expected ${want}`);
  temp("his temperature is 38.2", 38.2);
  temp("حرارته ٣٨", 38);
  temp("حرارتها ٣٨٫٥", 38.5);
  temp("38°C", 38);
  temp("fever of 101 F", 38.3);
  temp("حرارته ثمانية وثلاثين ونص", 38.5);
  temp("temperature thirty-nine", 39);
  temp("38 weeks pregnant", null);
  temp("عمره 38 سنة", null);
});

// ---- The embedded card texts are the knowledge base, word for word ----
for (const [id, card] of Object.entries(SAFETY_CARDS)) {
  const source = kb.cards.find((c) => c.id === id);
  ok(!!source, `card ${id} exists in the knowledge base`);
  if (!source) continue;
  ok(card.en === source.en, `card ${id}: English text matches the knowledge base`);
  ok(card.ar === source.ar, `card ${id}: Arabic text matches the knowledge base`);
  ok(JSON.stringify(card.sources) === JSON.stringify(source.sources), `card ${id}: sources match the knowledge base`);
  ok(card.sources.every((s) => kb.sources[s]), `card ${id}: sources resolve`);
}
ok(/^https:\/\/www\.cdc\.gov\/hearher\//.test(SAFETY_SOURCES["H-CDC-HEARHER"].url), "maternal source has its link");
ok(SAFETY_SOURCES["H-CDC-HEARHER"].review === "pending", "maternal source is marked as awaiting review");

// ---- Danger-sign cards for the always-visible button ----
block("danger-sign cards", () => {
  const dz = dangerSigns({ lang: "ar", country: "JO" });
  ok(dz.number === "911" && dz.items.length === 4 && dz.items.every((i) => i.text && i.sources.length), "danger signs: four reviewed cards with sources");
  ok(dangerSigns({ lang: "en" }).number === null, "danger signs: no number when the country is not said");
});

// ---- Shape of the answer, and a module that touches neither the page nor the network ----
block("shape and purity", () => {
  const a = assess("I cannot breathe", { lang: "en", country: "JO" });
  for (const key of ["level", "rule", "tense", "lang", "cardIds", "matched"]) ok(key in a, `assessment has "${key}"`);
  ok(Array.isArray(a.cardIds) && Array.isArray(a.matched) && a.matched.length > 0, "assessment lists what was matched");
  ok(["present", "past", "hypothetical", "negated", "unclear"].includes(assess("hello").tense), "tense is always one of the five values");
  ok(assess("I cannot breathe", { lang: "ar" }).lang === "ar", "the given language is kept");
  ok(assess("مش قادر أتنفس").lang === "ar" && assess("I cannot breathe").lang === "en", "the language is detected when not given");
  ok(assess(null).level === R && assess(undefined).level === R && assess(12).level === R, "odd input is an ordinary question");
  // Comments and quoted texts (the card texts contain ordinary words such as "window") are set aside.
  const code = moduleSource.replace(/\/\/.*$/gm, "").replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
  const reaches = /\b(?:document|window|globalThis|self|localStorage|sessionStorage|navigator)\s*[.\[]|\bfetch\s*\(|XMLHttpRequest|WebSocket|\bimport\s*\(/;
  ok(!reaches.test(code), "the module touches neither the page nor the network");
  const imports = [...moduleSource.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]);
  ok(imports.length === 1 && imports[0] === "./text.js", "the module imports only the shared text helpers", imports.join(" "));
});

// ---- Report ----
if (failures.length) console.log(failures.join("\n"));
console.log(
  `\nSafety: ${CASES.length} sentences (${count.en} English, ${count.ar} Arabic; ` +
    `${count.emergency} emergency, ${count.urgent} urgent, ${count.routine} ordinary) and ${passed + failed} checks: ` +
    `${passed} passed, ${failed} failed.`
);
process.exit(failed ? 1 : 0);
