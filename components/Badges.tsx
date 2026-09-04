import { clsx } from "clsx";
import { Check, X } from "lucide-react";
import type { Category, Level } from "@/lib/types";
import { CATEGORY_META } from "@/lib/categories";

// JLPT level tags are the app's rare gold accent (design system: gold only for
// level/achievement tags) — one consistent gold treatment across all levels.
const LEVEL_GOLD =
  "text-kinari bg-[color-mix(in_srgb,var(--color-kinari)_13%,#fff)] ring-[color-mix(in_srgb,var(--color-kinari)_32%,#fff)]";
const LEVEL_STYLE: Record<Level, string> = {
  N5: LEVEL_GOLD,
  N4: LEVEL_GOLD,
  N3: LEVEL_GOLD,
  N2: LEVEL_GOLD,
  N1: LEVEL_GOLD,
};

export function LevelBadge({
  level,
  size = "md",
}: {
  level: Level;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-11 w-11 text-base rounded-xl"
      : size === "sm"
        ? "h-7 w-7 text-[0.7rem] rounded-lg"
        : "h-9 w-9 text-sm rounded-lg";
  return (
    <span
      className={clsx(
        "inline-grid place-items-center font-[family-name:var(--font-mono)] font-bold ring-1 ring-inset",
        dims,
        LEVEL_STYLE[level]
      )}
      title={`JLPT ${level}`}
    >
      {level}
    </span>
  );
}

// Category accents: kana in indigo, kanji in amber, JLPT in the neutral ink band.
const CATEGORY_STYLE: Record<Category, string> = {
  HIRAGANA:
    "text-indigo bg-indigo-wash ring-[color-mix(in_srgb,var(--color-indigo)_28%,#fff)]",
  KATAKANA:
    "text-matcha-deep bg-[color-mix(in_srgb,var(--color-matcha)_14%,#fff)] ring-[color-mix(in_srgb,var(--color-matcha)_35%,#fff)]",
  KANJI:
    "text-kinari bg-[color-mix(in_srgb,var(--color-kinari)_14%,#fff)] ring-[color-mix(in_srgb,var(--color-kinari)_35%,#fff)]",
  JLPT: "text-sumi bg-washi-deep ring-line-strong",
};

export function CategoryBadge({
  category,
  size = "md",
}: {
  category: Category;
  size?: "sm" | "md" | "lg";
}) {
  const meta = CATEGORY_META[category];
  const dims =
    size === "lg"
      ? "h-11 w-11 text-xl rounded-xl"
      : size === "sm"
        ? "h-7 w-7 text-sm rounded-lg"
        : "h-9 w-9 text-lg rounded-lg";
  return (
    <span
      className={clsx(
        "inline-grid place-items-center font-[family-name:var(--font-display)] font-bold ring-1 ring-inset",
        dims,
        CATEGORY_STYLE[category]
      )}
      title={meta.label}
    >
      {meta.glyph}
    </span>
  );
}

/** Level badge for JLPT, category badge for everything else — one call site. */
export function ExamBadge({
  category,
  level,
  size = "md",
}: {
  category: Category;
  level: Level;
  size?: "sm" | "md" | "lg";
}) {
  return category === "JLPT" ? (
    <LevelBadge level={level} size={size} />
  ) : (
    <CategoryBadge category={category} size={size} />
  );
}

export function HankoStamp({
  passed,
  label,
  size = "md",
}: {
  passed: boolean;
  label?: string;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? "h-9 w-9" : "h-14 w-14";
  const icon = size === "sm" ? 18 : 26;
  return (
    <span
      className={clsx(
        "inline-grid place-items-center rounded-full text-white shadow-sm",
        dims,
        passed ? "bg-matcha" : "bg-hanko"
      )}
      role="img"
      aria-label={passed ? "Pass" : "Fail"}
    >
      {label ? (
        <span className="font-[family-name:var(--font-mono)] text-lg font-bold">
          {label}
        </span>
      ) : passed ? (
        <Check size={icon} strokeWidth={2.5} />
      ) : (
        <X size={icon} strokeWidth={2.5} />
      )}
    </span>
  );
}

export function StatusPill({
  status,
}: {
  status: "draft" | "published" | "closed";
}) {
  const tone =
    status === "published"
      ? "text-matcha-deep bg-[color-mix(in_srgb,var(--color-matcha)_14%,#fff)]"
      : status === "draft"
        ? "text-sumi-soft bg-washi-deep"
        : "text-hanko-deep bg-[color-mix(in_srgb,var(--color-hanko)_12%,#fff)]";
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide",
        tone
      )}
    >
      <span
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          status === "published"
            ? "bg-matcha"
            : status === "draft"
              ? "bg-sumi-faint"
              : "bg-hanko"
        )}
      />
      {status}
    </span>
  );
}
