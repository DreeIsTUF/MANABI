import { PageHead } from "@/components/AppShell";
import { CategoryCard } from "@/components/CategoryCard";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { getPublishedCountsByCategory } from "@/lib/data";

export default async function AvailableCategories() {
  const counts = await getPublishedCountsByCategory();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHead
        title="Available exams"
        lede="Pick a test type. JLPT mocks run section by section under per-section timers; Hiragana, Katakana and Kanji are single timed lists."
      />

      <div className="mt-6 grid items-stretch gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {CATEGORIES.map((c) => {
          const n = counts[c] ?? 0;
          return (
            <CategoryCard
              key={c}
              category={c}
              href={`/student/${CATEGORY_META[c].slug}`}
              available={n > 0}
              cta={n > 0 ? `${n} available` : "None available yet"}
            />
          );
        })}
      </div>
    </div>
  );
}
