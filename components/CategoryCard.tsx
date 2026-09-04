import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, Layers, ListChecks, type LucideIcon } from "lucide-react";
import { CategoryBadge } from "./Badges";
import { CATEGORY_META } from "@/lib/categories";
import type { Category } from "@/lib/types";

/** One tile in the four-up category chooser — shared by the teacher's "Build a
 *  test", the student's "Available exams" and "Practice".
 *
 *  Three fixed bands (head / blurb / call to action) in a full-height column:
 *  the badge sits beside a stacked label + structure chip so the chip can never
 *  break mid-phrase in a narrow column, and the blurb takes the slack so every
 *  CTA in the row lands on the same baseline however long the blurbs run. */
export function CategoryCard({
  category,
  href,
  cta,
  ctaIcon: CtaIcon,
  available = true,
}: {
  category: Category;
  href: string;
  cta: string;
  ctaIcon?: LucideIcon;
  available?: boolean;
}) {
  const meta = CATEGORY_META[category];
  const StructureIcon = meta.flat ? ListChecks : Layers;
  return (
    <Link
      href={href}
      className="ledger group flex h-full flex-col p-4 transition-transform hover:-translate-y-0.5 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <CategoryBadge category={category} size="lg" />
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-sumi">
            {meta.label}
          </h2>
          <span className="mt-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-washi-deep px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-secondary">
            <StructureIcon size={11} />
            {meta.flat ? "Single list" : "Multi-section"}
          </span>
        </div>
      </div>

      <p className="mt-3 flex-1 text-sm leading-relaxed text-secondary">
        {meta.blurb}
      </p>

      <span
        className={clsx(
          "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold",
          available ? "text-indigo" : "text-tertiary"
        )}
      >
        {CtaIcon && available && <CtaIcon size={14} className="shrink-0" />}
        {cta}
        {available && (
          <ArrowRight
            size={15}
            className="shrink-0 transition-transform group-hover:translate-x-0.5"
          />
        )}
      </span>
    </Link>
  );
}
