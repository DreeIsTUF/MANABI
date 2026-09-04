import { describe, it, expect } from "vitest";
import { parseQuestionsText } from "../lib/docxParse";

describe("parseQuestionsText", () => {
  it("parses a basic question with a * correct marker", () => {
    const text = [
      "What is the reading of 山?",
      "A) かわ",
      "*B) やま",
      "C) みず",
      "D) そら",
    ].join("\n");
    const { questions, errors } = parseQuestionsText(text);
    expect(errors).toEqual([]);
    expect(questions).toHaveLength(1);
    expect(questions[0].promptText).toBe("What is the reading of 山?");
    expect(questions[0].options).toEqual(["かわ", "やま", "みず", "そら"]);
    expect(questions[0].correctOptionIndex).toBe(1);
  });

  it("splits multiple questions on a blank line", () => {
    const text = "Q1?\nA) a\n*B) b\n\nQ2?\n*A) x\nB) y";
    const { questions } = parseQuestionsText(text);
    expect(questions).toHaveLength(2);
    expect(questions[1].promptText).toBe("Q2?");
    expect(questions[1].correctOptionIndex).toBe(0);
  });

  it("splits on a line of dashes too", () => {
    const text = "Q1?\n*A) a\nB) b\n---\nQ2?\nA) x\n*B) y";
    const { questions } = parseQuestionsText(text);
    expect(questions).toHaveLength(2);
  });

  it("honours an ANSWER directive and reads POINTS/AUDIO/PASSAGE", () => {
    const text = [
      "Listen and choose.",
      "A) 図書館",
      "B) 病院",
      "C) 学校",
      "D) 駅",
      "ANSWER: B",
      "POINTS: 6",
      "AUDIO: 男：… 女：…",
      "PASSAGE: 本文",
    ].join("\n");
    const { questions, errors } = parseQuestionsText(text);
    expect(errors).toEqual([]);
    expect(questions[0].correctOptionIndex).toBe(1);
    expect(questions[0].points).toBe(6);
    expect(questions[0].promptAudioScript).toBe("男：… 女：…");
    expect(questions[0].passage).toBe("本文");
  });

  it("reads a SECTION directive for JLPT items", () => {
    const text = "Grammar item\n*A) に\nB) を\nSECTION: grammar";
    const { questions } = parseQuestionsText(text);
    expect(questions[0].sectionType).toBe("grammar");
  });

  it("accepts fullwidth digit option markers", () => {
    const text = "問題\n１．いち\n＊２．に\n３．さん";
    // note: fullwidth * is not the marker; use ANSWER instead
    const withAnswer = "問題\n１．いち\n２．に\n３．さん\nANSWER: 2";
    const { questions } = parseQuestionsText(withAnswer);
    expect(questions[0].options).toEqual(["いち", "に", "さん"]);
    expect(questions[0].correctOptionIndex).toBe(1);
    void text;
  });

  it("errors when no correct answer is marked", () => {
    const text = "Q?\nA) a\nB) b\nC) c";
    const { questions, errors } = parseQuestionsText(text);
    expect(questions).toHaveLength(0);
    expect(errors[0]).toMatch(/no correct answer/i);
  });

  it("errors when there are fewer than two options", () => {
    const text = "Q?\n*A) only";
    const { errors } = parseQuestionsText(text);
    expect(errors[0]).toMatch(/at least 2 options/i);
  });

  it("ignores # comment lines and comment-only blocks", () => {
    const text = [
      "# Instructions: one question per block",
      "# Mark the answer with *",
      "",
      "Reading of 山?",
      "# this note is ignored",
      "*A) やま",
      "B) かわ",
    ].join("\n");
    const { questions, errors } = parseQuestionsText(text);
    expect(errors).toEqual([]);
    expect(questions).toHaveLength(1);
    expect(questions[0].promptText).toBe("Reading of 山?");
    expect(questions[0].correctOptionIndex).toBe(0);
  });

  it("reports an empty document", () => {
    const { questions, errors } = parseQuestionsText("   \n  \n");
    expect(questions).toHaveLength(0);
    expect(errors[0]).toMatch(/empty/i);
  });
});
