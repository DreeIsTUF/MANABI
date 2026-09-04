import { PageHead } from "@/components/AppShell";
import { CategoryCard } from "@/components/CategoryCard";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";

export default function BuildChooser() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHead
        title="Build a test"
        lede="Choose what kind of test to create. JLPT tests keep their multi-section, per-section-timed structure; Hiragana, Katakana and Kanji are single timed lists."
      />

      <div className="mt-6 grid items-stretch gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {CATEGORIES.map((c) => (
          <CategoryCard
            key={c}
            category={c}
            href={`/teacher/build/${CATEGORY_META[c].slug}`}
            cta={`Build ${CATEGORY_META[c].label}`}
          />
        ))}
      </div>
    </div>
  );
}
