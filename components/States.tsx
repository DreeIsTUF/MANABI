import { Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Inline spinner. */
export function Spinner({
  size = 20,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

/** Centered spinner for client components that fetch after mount. */
export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="grid min-h-[55vh] place-items-center px-6">
      <div className="flex flex-col items-center gap-3 text-secondary">
        <Loader2 className="animate-spin text-indigo" size={28} />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}

/** Shell-content skeleton used by route-level loading.tsx files. */
export function SkeletonPage({ cards = 4 }: { cards?: number }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-8" aria-busy="true" aria-label="Loading">
      <div className="border-b border-line pb-5">
        <div className="h-7 w-56 max-w-full animate-pulse rounded bg-washi-deep" />
        <div className="mt-2.5 h-4 w-96 max-w-full animate-pulse rounded bg-washi-deep" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="ledger p-5">
            <div className="h-5 w-32 animate-pulse rounded bg-washi-deep" />
            <div className="mt-3 h-4 w-full animate-pulse rounded bg-washi-deep" />
            <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-washi-deep" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Empty-state block for lists with genuinely no data. */
export function EmptyState({
  icon: Icon,
  title,
  message,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  message?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="ledger px-6 py-16 text-center">
      {Icon && (
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-indigo-wash text-indigo">
          <Icon size={22} />
        </div>
      )}
      <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
        {title}
      </h2>
      {message && (
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-secondary">
          {message}
        </p>
      )}
      {children && <div className="mt-6 flex justify-center">{children}</div>}
    </div>
  );
}
