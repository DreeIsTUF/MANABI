export type Role = "admin" | "teacher" | "student";
export type Level = "N5" | "N4" | "N3" | "N2" | "N1";
export type QuestionType = "vocab" | "grammar" | "reading" | "listening";
export type Category = "HIRAGANA" | "KATAKANA" | "KANJI" | "JLPT";

export interface Person {
  id: string;
  name: string;
  nameJa?: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface Section {
  id: string;
  name: string;
  order: number;
  timeLimitMinutes: number;
  questionCount: number;
  passThreshold: number; // raw points needed to pass this section
  maxPoints: number;
  questionType: QuestionType;
}

export interface Template {
  id: string;
  level: Level;
  category: Category;
  name: string;
  createdBy: string; // admin name
  sections: Section[];
}

export interface Question {
  id: string;
  level: Level;
  category: Category;
  sectionType: QuestionType;
  createdBy: string;
  promptText: string;
  promptAudioScript?: string; // Japanese script for TTS (listening)
  passage?: string; // reading passage
  options: [string, string, string, string];
  correctOptionIndex: number;
  playLimit?: number; // listening replay cap
  points: number;
}

export interface ExamSectionRef {
  sectionId: string;
  questionIds: string[];
}

export interface Exam {
  id: string;
  templateId: string;
  level: Level;
  category: Category;
  title: string;
  publishedBy: string;
  status: "draft" | "published" | "closed";
  assignedClass: string;
  sections: ExamSectionRef[];
  publishedAt?: string;
  window?: string; // human availability window
}

export interface SectionResult {
  sectionId: string;
  name: string;
  score: number;
  max: number;
  threshold: number;
  passed: boolean;
}

/** One question as shown *after* submission, with the correct answer attached.
 *  These shapes are only ever produced by the guarded review paths — never by
 *  the exam room, where `correctIndex` must stay server-side. */
export interface ReviewQuestion {
  id: string;
  sectionType: QuestionType;
  promptText: string;
  promptAudioScript?: string;
  passage?: string;
  options: string[];
  /** null when the student left it blank. */
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  points: number;
}

export interface ReviewSection {
  sectionId: string;
  name: string;
  questions: ReviewQuestion[];
}

export interface Attempt {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  startedAt: string;
  submittedAt?: string;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  sectionResults: SectionResult[];
  overallScore: number;
  overallMax: number;
  overallPass: boolean;
  status: "in_progress" | "submitted" | "flagged";
}
