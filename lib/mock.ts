import type {
  Attempt,
  Exam,
  Level,
  Person,
  Question,
  Template,
} from "./types";

export const LEVELS: Level[] = ["N5", "N4", "N3", "N2", "N1"];

export const LEVEL_META: Record<
  Level,
  { label: string; blurb: string; kanji: string }
> = {
  N5: { label: "N5", blurb: "Basic — everyday phrases", kanji: "初" },
  N4: { label: "N4", blurb: "Elementary", kanji: "基" },
  N3: { label: "N3", blurb: "Intermediate bridge", kanji: "中" },
  N2: { label: "N2", blurb: "Upper-intermediate", kanji: "上" },
  N1: { label: "N1", blurb: "Advanced — near-native", kanji: "極" },
};

export const SECTION_KANJI: Record<string, string> = {
  vocab: "語",
  grammar: "文",
  reading: "読",
  listening: "聴",
};

// ---- People ------------------------------------------------------------
export const PEOPLE: Person[] = [
  { id: "u-admin", name: "Rei Tanaka", nameJa: "田中 玲", email: "rei.tanaka@genko.jp", role: "admin", active: true },
  { id: "u-t1", name: "Haruki Mori", nameJa: "森 春樹", email: "h.mori@genko.jp", role: "teacher", active: true },
  { id: "u-t2", name: "Aya Kobayashi", nameJa: "小林 彩", email: "a.kobayashi@genko.jp", role: "teacher", active: true },
  { id: "u-t3", name: "Daniel Okafor", email: "d.okafor@genko.jp", role: "teacher", active: false },
  { id: "u-s1", name: "Mei Lin", email: "mei.lin@student.genko.jp", role: "student", active: true },
  { id: "u-s2", name: "Carlos Duarte", email: "carlos.d@student.genko.jp", role: "student", active: true },
  { id: "u-s3", name: "Priya Nair", email: "priya.nair@student.genko.jp", role: "student", active: true },
  { id: "u-s4", name: "Tomás Herrera", email: "tomas.h@student.genko.jp", role: "student", active: true },
  { id: "u-s5", name: "Sofia Rossi", email: "sofia.r@student.genko.jp", role: "student", active: false },
];

// ---- Templates ---------------------------------------------------------
export const TEMPLATES: Template[] = ([
  {
    id: "tpl-n5",
    level: "N5",
    name: "N5 Standard Mock",
    createdBy: "Rei Tanaka",
    sections: [
      { id: "s-n5-vocab", name: "Vocabulary", order: 1, timeLimitMinutes: 20, questionCount: 12, passThreshold: 19, maxPoints: 60, questionType: "vocab" },
      { id: "s-n5-gr", name: "Grammar & Reading", order: 2, timeLimitMinutes: 40, questionCount: 16, passThreshold: 19, maxPoints: 60, questionType: "grammar" },
      { id: "s-n5-listen", name: "Listening", order: 3, timeLimitMinutes: 30, questionCount: 10, passThreshold: 19, maxPoints: 60, questionType: "listening" },
    ],
  },
  {
    id: "tpl-n3",
    level: "N3",
    name: "N3 Standard Mock",
    createdBy: "Rei Tanaka",
    sections: [
      { id: "s-n3-vocab", name: "Vocabulary", order: 1, timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, maxPoints: 60, questionType: "vocab" },
      { id: "s-n3-gr", name: "Grammar", order: 2, timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, maxPoints: 60, questionType: "grammar" },
      { id: "s-n3-read", name: "Reading", order: 3, timeLimitMinutes: 40, questionCount: 10, passThreshold: 19, maxPoints: 60, questionType: "reading" },
      { id: "s-n3-listen", name: "Listening", order: 4, timeLimitMinutes: 40, questionCount: 12, passThreshold: 19, maxPoints: 60, questionType: "listening" },
    ],
  },
  {
    id: "tpl-n1",
    level: "N1",
    name: "N1 Standard Mock",
    createdBy: "Rei Tanaka",
    sections: [
      { id: "s-n1-vocab", name: "Vocabulary", order: 1, timeLimitMinutes: 35, questionCount: 16, passThreshold: 19, maxPoints: 60, questionType: "vocab" },
      { id: "s-n1-gr", name: "Grammar", order: 2, timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, maxPoints: 60, questionType: "grammar" },
      { id: "s-n1-read", name: "Reading", order: 3, timeLimitMinutes: 55, questionCount: 12, passThreshold: 19, maxPoints: 60, questionType: "reading" },
      { id: "s-n1-listen", name: "Listening", order: 4, timeLimitMinutes: 55, questionCount: 14, passThreshold: 19, maxPoints: 60, questionType: "listening" },
    ],
  },
] as Omit<Template, "category">[]).map((t) => ({
  ...t,
  category: "JLPT" as const,
}));

// ---- Questions ---------------------------------------------------------
export const QUESTIONS: Question[] = ([
  {
    id: "q1", level: "N5", sectionType: "vocab", createdBy: "Haruki Mori",
    promptText: "つぎの ことばの よみかたを えらんで ください。　「毎朝」",
    options: ["まいあさ", "まいばん", "まいにち", "まいしゅう"],
    correctOptionIndex: 0, points: 5,
  },
  {
    id: "q2", level: "N5", sectionType: "vocab", createdBy: "Haruki Mori",
    promptText: "（　）に なにを いれますか。　わたしは　まいにち　コーヒーを（　）。",
    options: ["のみます", "たべます", "みます", "ききます"],
    correctOptionIndex: 0, points: 5,
  },
  {
    id: "q3", level: "N5", sectionType: "grammar", createdBy: "Haruki Mori",
    promptText: "つくえの うえ（　）ほんが あります。",
    options: ["に", "を", "へ", "と"],
    correctOptionIndex: 0, points: 5,
  },
  {
    id: "q4", level: "N5", sectionType: "grammar", createdBy: "Aya Kobayashi",
    promptText: "きのう、ともだち（　）えいがを みました。",
    options: ["と", "に", "を", "が"],
    correctOptionIndex: 0, points: 5,
  },
  {
    id: "q5", level: "N5", sectionType: "reading", createdBy: "Aya Kobayashi",
    passage:
      "リンさんは にほんごの がっこうの がくせいです。まいあさ 7じに おきて、8じに がっこうへ いきます。ひるは がっこうの ちかくの みせで ラーメンを たべます。よるは うちで べんきょうします。",
    promptText: "リンさんは ひるに どこで たべますか。",
    options: ["がっこうの ちかくの みせ", "うち", "えき", "ともだちの うち"],
    correctOptionIndex: 0, points: 6,
  },
  {
    id: "q6", level: "N5", sectionType: "listening", createdBy: "Haruki Mori",
    promptText: "おとこの ひとは あした どこへ いきますか。ただしい ものを えらんで ください。",
    promptAudioScript:
      "おとこの人：あした、いっしょに としょかんへ 行きませんか。 おんなの人：ごめんなさい、あしたは びょういんに 行きます。 おとこの人：そうですか。じゃあ、わたし ひとりで 行きます。",
    options: ["としょかん", "びょういん", "がっこう", "えき"],
    correctOptionIndex: 0, points: 6, playLimit: 1,
  },
  {
    id: "q7", level: "N3", sectionType: "vocab", createdBy: "Haruki Mori",
    promptText: "＿＿の ことばに いみが もっとも 近い ものを えらびなさい。　彼の 説明は とても 明確だった。",
    options: ["はっきりして いた", "みじかかった", "むずかしかった", "ながかった"],
    correctOptionIndex: 0, points: 4,
  },
  {
    id: "q8", level: "N3", sectionType: "grammar", createdBy: "Aya Kobayashi",
    promptText: "この 問題は 先生に 聞く（　）、自分で 調べた ほうが いい。",
    options: ["より", "ながら", "うちに", "ように"],
    correctOptionIndex: 0, points: 4,
  },
  {
    id: "q9", level: "N3", sectionType: "reading", createdBy: "Aya Kobayashi",
    passage:
      "最近、在宅勤務を 導入する 会社が 増えている。通勤の 時間が なくなる 一方で、同僚との コミュニケーションが 減るという 問題も 指摘されている。ある 調査に よると、社員の 約六割が 「集中しやすくなった」と 答えた。",
    promptText: "この 文章の 内容と 合って いる ものは どれか。",
    options: [
      "在宅勤務には 良い面も 課題も ある。",
      "通勤時間は 以前より 長くなった。",
      "全員が 在宅勤務に 反対して いる。",
      "会社の 数は 減って いる。",
    ],
    correctOptionIndex: 0, points: 6,
  },
  {
    id: "q10", level: "N3", sectionType: "listening", createdBy: "Haruki Mori",
    promptText: "女の人は これから 何を しますか。",
    promptAudioScript:
      "男：会議の 資料、もう 印刷した？ 女：あ、まだです。今から やります。 男：じゃあ、終わったら 会議室に 持ってきて。 女：はい、わかりました。",
    options: ["資料を 印刷する", "会議を 始める", "資料を 読む", "会議室を 予約する"],
    correctOptionIndex: 0, points: 6, playLimit: 1,
  },
  {
    id: "q11", level: "N1", sectionType: "vocab", createdBy: "Aya Kobayashi",
    promptText: "＿＿の ことばの いみに もっとも 近い ものを 一つ 選びなさい。　交渉は 難航した。",
    options: ["なかなか 進まなかった", "すぐに まとまった", "中止された", "簡単だった"],
    correctOptionIndex: 0, points: 4,
  },
  {
    id: "q12", level: "N1", sectionType: "grammar", createdBy: "Aya Kobayashi",
    promptText: "彼の 実力を もって（　）、この 難問も 解決できる だろう。",
    options: ["すれば", "しても", "きて", "いえ"],
    correctOptionIndex: 0, points: 4,
  },
] as Omit<Question, "category">[]).map((q) => ({
  ...q,
  category: "JLPT" as const,
}));

// ---- Exams -------------------------------------------------------------
export const EXAMS: Exam[] = ([
  {
    id: "ex-n5-01", templateId: "tpl-n5", level: "N5", title: "N5 December Mock — Cohort A",
    publishedBy: "Haruki Mori", status: "published", assignedClass: "Beginner Cohort A",
    publishedAt: "2026-07-20", window: "Open until Aug 10",
    sections: [
      { sectionId: "s-n5-vocab", questionIds: ["q1", "q2"] },
      { sectionId: "s-n5-gr", questionIds: ["q3", "q4", "q5"] },
      { sectionId: "s-n5-listen", questionIds: ["q6"] },
    ],
  },
  {
    id: "ex-n3-01", templateId: "tpl-n3", level: "N3", title: "N3 Midterm Mock",
    publishedBy: "Haruki Mori", status: "published", assignedClass: "Intermediate Cohort B",
    publishedAt: "2026-07-25", window: "Open until Aug 15",
    sections: [
      { sectionId: "s-n3-vocab", questionIds: ["q7"] },
      { sectionId: "s-n3-gr", questionIds: ["q8"] },
      { sectionId: "s-n3-read", questionIds: ["q9"] },
      { sectionId: "s-n3-listen", questionIds: ["q10"] },
    ],
  },
  {
    id: "ex-n1-01", templateId: "tpl-n1", level: "N1", title: "N1 Diagnostic",
    publishedBy: "Aya Kobayashi", status: "draft", assignedClass: "Advanced Seminar",
    sections: [
      { sectionId: "s-n1-vocab", questionIds: ["q11"] },
      { sectionId: "s-n1-gr", questionIds: ["q12"] },
      { sectionId: "s-n1-read", questionIds: [] },
      { sectionId: "s-n1-listen", questionIds: [] },
    ],
  },
] as Omit<Exam, "category">[]).map((e) => ({
  ...e,
  category: "JLPT" as const,
}));

// ---- Attempts (results) ------------------------------------------------
export const ATTEMPTS: Attempt[] = [
  {
    id: "at-1", examId: "ex-n5-01", studentId: "u-s2", studentName: "Carlos Duarte",
    startedAt: "2026-07-28 09:02", submittedAt: "2026-07-28 10:34",
    tabSwitchCount: 0, fullscreenExitCount: 0, status: "submitted",
    overallScore: 138, overallMax: 180, overallPass: true,
    sectionResults: [
      { sectionId: "s-n5-vocab", name: "Vocabulary", score: 46, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-gr", name: "Grammar & Reading", score: 51, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-listen", name: "Listening", score: 41, max: 60, threshold: 19, passed: true },
    ],
  },
  {
    id: "at-2", examId: "ex-n5-01", studentId: "u-s3", studentName: "Priya Nair",
    startedAt: "2026-07-28 09:00", submittedAt: "2026-07-28 10:20",
    tabSwitchCount: 3, fullscreenExitCount: 1, status: "flagged",
    overallScore: 119, overallMax: 180, overallPass: false,
    sectionResults: [
      { sectionId: "s-n5-vocab", name: "Vocabulary", score: 52, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-gr", name: "Grammar & Reading", score: 55, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-listen", name: "Listening", score: 12, max: 60, threshold: 19, passed: false },
    ],
  },
  {
    id: "at-mei-1", examId: "ex-n5-01", studentId: "u-s1", studentName: "Mei Lin",
    startedAt: "2026-07-27 10:00", submittedAt: "2026-07-27 11:28",
    tabSwitchCount: 0, fullscreenExitCount: 0, status: "submitted",
    overallScore: 149, overallMax: 180, overallPass: true,
    sectionResults: [
      { sectionId: "s-n5-vocab", name: "Vocabulary", score: 54, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-gr", name: "Grammar & Reading", score: 50, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n5-listen", name: "Listening", score: 45, max: 60, threshold: 19, passed: true },
    ],
  },
  {
    id: "at-mei-2", examId: "ex-n3-01", studentId: "u-s1", studentName: "Mei Lin",
    startedAt: "2026-07-30 15:00", submittedAt: "2026-07-30 17:02",
    tabSwitchCount: 1, fullscreenExitCount: 0, status: "submitted",
    overallScore: 131, overallMax: 240, overallPass: false,
    sectionResults: [
      { sectionId: "s-n3-vocab", name: "Vocabulary", score: 41, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-gr", name: "Grammar", score: 37, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-read", name: "Reading", score: 39, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-listen", name: "Listening", score: 14, max: 60, threshold: 19, passed: false },
    ],
  },
  {
    id: "at-3", examId: "ex-n3-01", studentId: "u-s4", studentName: "Tomás Herrera",
    startedAt: "2026-07-29 14:05", submittedAt: "2026-07-29 16:10",
    tabSwitchCount: 1, fullscreenExitCount: 0, status: "submitted",
    overallScore: 152, overallMax: 240, overallPass: true,
    sectionResults: [
      { sectionId: "s-n3-vocab", name: "Vocabulary", score: 40, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-gr", name: "Grammar", score: 38, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-read", name: "Reading", score: 44, max: 60, threshold: 19, passed: true },
      { sectionId: "s-n3-listen", name: "Listening", score: 30, max: 60, threshold: 19, passed: true },
    ],
  },
];
