/**
 * Pure parser: plain text extracted from a .docx → structured question drafts.
 * Kept dependency-free and side-effect-free so it can be unit-tested; the docx
 * byte extraction (jszip) lives in the server action that calls this.
 *
 * FORMAT (forgiving, one blank line — or a line of only dashes — between
 * questions):
 *
 *   What is the reading of 山?          ← prompt (one or more lines)
 *   A) やま                             ← options: A-D / 1-4 markers
 *   *B) さん                            ← a leading * marks the correct option
 *   C) かわ
 *   D) みず
 *   POINTS: 5                          ← optional directives (any order)
 *   ANSWER: B                          ← alt. way to mark the answer
 *   SECTION: vocab                     ← JLPT only (vocab|grammar|reading|listening)
 *   AUDIO: 男：… 女：…                  ← listening script
 *   PASSAGE: 本文…                      ← reading passage
 */
import type { Level, QuestionType } from "./types";

export interface ParsedQuestion {
  promptText: string;
  options: string[];
  correctOptionIndex: number;
  points?: number;
  sectionType?: QuestionType;
  level?: Level;
  promptAudioScript?: string;
  passage?: string;
  warnings: string[];
}

export interface DocxParseResult {
  questions: ParsedQuestion[];
  errors: string[];
}

const FULLWIDTH_DIGITS: Record<string, string> = {
  "１": "1",
  "２": "2",
  "３": "3",
  "４": "4",
};
const FULLWIDTH_ALPHA: Record<string, string> = {
  Ａ: "A",
  Ｂ: "B",
  Ｃ: "C",
  Ｄ: "D",
};

function labelToIndex(raw: string): number | null {
  let ch = raw.trim();
  ch = FULLWIDTH_DIGITS[ch] ?? FULLWIDTH_ALPHA[ch] ?? ch;
  ch = ch.toUpperCase();
  if (/^[A-D]$/.test(ch)) return ch.charCodeAt(0) - 65;
  if (/^[1-4]$/.test(ch)) return Number(ch) - 1;
  return null;
}

// Leading optional "*", then a single label char, then a separator.
const OPTION_RE =
  /^\s*(\*?)\s*([A-Da-dＡ-Ｄ1-4１-４])\s*[.)、．）：:]\s*(.+?)\s*$/;
const DIRECTIVE_RE =
  /^\s*(POINTS|SECTION|LEVEL|AUDIO|PASSAGE|ANSWER|答え|正解|こたえ)\s*[:：]\s*(.*)$/i;

const SECTION_WORDS: Record<string, QuestionType> = {
  vocab: "vocab",
  vocabulary: "vocab",
  grammar: "grammar",
  reading: "reading",
  listening: "listening",
};

/**
 * Group raw lines into per-question blocks.
 *
 * We do NOT rely on blank lines: Word paragraphs often produce a blank line
 * between EVERY entry, so blank-line splitting would put each line
 * in its own block. Instead we detect boundaries structurally — a new question
 * starts when a prose line appears after the current question already has
 * options. A line of dashes forces a boundary; blanks and #/// comments are
 * skipped.
 */
function splitBlocks(text: string): string[] {
  const normalized = text.replace(/\r\n?/g, "\n");
  const blocks: string[][] = [];
  let current: string[] = [];
  let currentHasOption = false;

  const flush = () => {
    if (current.length) blocks.push(current);
    current = [];
    currentHasOption = false;
  };

  for (const raw of normalized.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#") || line.startsWith("//")) continue;
    if (/^-{3,}$/.test(line)) {
      flush();
      continue;
    }

    const isOption = OPTION_RE.test(line);
    const isDirective = DIRECTIVE_RE.test(line);
    const isProse = !isOption && !isDirective;

    // A prose line after we've already collected options starts a new question.
    if (isProse && currentHasOption) flush();

    current.push(line);
    if (isOption) currentHasOption = true;
  }
  flush();

  return blocks.map((b) => b.join("\n"));
}

function parseBlock(block: string, index: number): {
  question?: ParsedQuestion;
  error?: string;
} {
  const lines = block.split("\n").map((l) => l.trim());
  const promptParts: string[] = [];
  const options: string[] = [];
  const warnings: string[] = [];
  let correctFromStar = -1;
  let answerDirective: number | null = null;
  let points: number | undefined;
  let sectionType: QuestionType | undefined;
  let level: Level | undefined;
  let promptAudioScript: string | undefined;
  let passage: string | undefined;
  let seenOption = false;

  for (const line of lines) {
    if (!line) continue;
    // Comment lines (guidance in the downloadable template) are ignored.
    if (line.startsWith("#") || line.startsWith("//")) continue;

    const dir = DIRECTIVE_RE.exec(line);
    if (dir) {
      const key = dir[1].toUpperCase();
      const val = dir[2].trim();
      if (key === "POINTS") {
        const n = parseInt(val, 10);
        if (!Number.isNaN(n)) points = n;
      } else if (key === "SECTION") {
        const t = SECTION_WORDS[val.toLowerCase()];
        if (t) sectionType = t;
        else warnings.push(`Unknown section "${val}" — ignored.`);
      } else if (key === "LEVEL") {
        const l = val.toUpperCase();
        if (/^N[1-5]$/.test(l)) level = l as Level;
      } else if (key === "AUDIO") {
        promptAudioScript = val;
      } else if (key === "PASSAGE") {
        passage = val;
      } else {
        // ANSWER / 答え / 正解 / こたえ
        const idx = labelToIndex(val);
        if (idx !== null) answerDirective = idx;
        else warnings.push(`Could not read answer "${val}".`);
      }
      continue;
    }

    const opt = OPTION_RE.exec(line);
    if (opt) {
      seenOption = true;
      const [, star, label, body] = opt;
      const idx = labelToIndex(label);
      const target = idx ?? options.length;
      // Fill by declared label position so out-of-order lines still land right.
      options[target] = body.trim();
      if (star === "*") correctFromStar = target;
      continue;
    }

    // Non-option, non-directive line: part of the prompt only before options.
    if (!seenOption) promptParts.push(line);
    else warnings.push(`Ignored stray line after options: "${line}".`);
  }

  const promptText = promptParts.join(" ").trim();
  const filled = options.filter((o) => o && o.trim() !== "");
  if (!promptText && filled.length === 0) return {}; // empty block, skip silently
  if (!promptText)
    return { error: `Question ${index + 1}: missing the question prompt.` };
  if (filled.length < 2)
    return {
      error: `Question ${index + 1}: needs at least 2 options (found ${filled.length}).`,
    };

  const compact = options.filter((o) => o != null);
  if (compact.length < options.length)
    warnings.push("Some option letters were skipped; options were compacted.");

  const correctOptionIndex =
    answerDirective ?? (correctFromStar >= 0 ? correctFromStar : -1);
  if (correctOptionIndex < 0)
    return {
      error: `Question ${index + 1}: no correct answer marked (use * or "ANSWER: B").`,
    };
  if (correctOptionIndex >= compact.length)
    return {
      error: `Question ${index + 1}: the marked answer is outside the option range.`,
    };

  return {
    question: {
      promptText,
      options: compact.slice(0, 4),
      correctOptionIndex,
      points,
      sectionType,
      level,
      promptAudioScript,
      passage,
      warnings,
    },
  };
}

export function parseQuestionsText(text: string): DocxParseResult {
  const blocks = splitBlocks(text);
  const questions: ParsedQuestion[] = [];
  const errors: string[] = [];
  blocks.forEach((block, i) => {
    const { question, error } = parseBlock(block, i);
    if (error) errors.push(error);
    else if (question) questions.push(question);
  });
  if (blocks.length === 0)
    errors.push("The document appears to be empty.");
  return { questions, errors };
}
