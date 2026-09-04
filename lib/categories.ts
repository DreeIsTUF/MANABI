import type { Category } from "./types";

export const CATEGORIES: Category[] = [
  "HIRAGANA",
  "KATAKANA",
  "KANJI",
  "JLPT",
];

export interface CategoryMeta {
  label: string;
  glyph: string; // display glyph shown in the genko-cell
  blurb: string; // short card description
  slug: string; // lowercase url segment
  flat: boolean; // true = single flat list; false = JLPT multi-section
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  HIRAGANA: {
    label: "Hiragana",
    glyph: "あ",
    blurb: "The 46 basic phonetic characters — recognition and reading.",
    slug: "hiragana",
    flat: true,
  },
  KATAKANA: {
    label: "Katakana",
    glyph: "ア",
    blurb: "The angular syllabary for loanwords and foreign names.",
    slug: "katakana",
    flat: true,
  },
  KANJI: {
    label: "Kanji",
    glyph: "漢",
    blurb: "Logographic characters — readings and meanings.",
    slug: "kanji",
    flat: true,
  },
  JLPT: {
    label: "JLPT",
    glyph: "級",
    blurb: "Full multi-section, per-section-timed mock exams (N5–N1).",
    slug: "jlpt",
    flat: false,
  },
};

export const FLAT_CATEGORIES: Category[] = CATEGORIES.filter(
  (c) => CATEGORY_META[c].flat
);

const BY_SLUG: Record<string, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [CATEGORY_META[c].slug, c])
);

/** Resolve a url slug ("hiragana") to a Category, or null if unknown. */
export function categoryFromSlug(slug: string): Category | null {
  return BY_SLUG[slug.toLowerCase()] ?? null;
}

export function isCategory(v: string): v is Category {
  return (CATEGORIES as string[]).includes(v);
}
