import { Dumbbell } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { CategoryCard } from "@/components/CategoryCard";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { getPublishedCountsByCategory } from "@/lib/data";

export default async function PracticeCategories() {
  const counts = await getPublishedCountsByCategory();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHead
        title="Practice"
        lede="Sharpen up with no pressure — practice runs are unproctored, untimed, and never saved to your results. Fullscreen isn't required."
      />

      <div className="mt-6 grid items-stretch gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {CATEGORIES.map((c) => {
          const n = counts[c] ?? 0;
          return (
            <CategoryCard
              key={c}
              category={c}
              href={`/student/practice/${CATEGORY_META[c].slug}`}
              available={n > 0}
              ctaIcon={Dumbbell}
              cta={n > 0 ? `Practice ${n} available` : "None available yet"}
            />
          );
        })}
      </div>
    </div>
  );
}
