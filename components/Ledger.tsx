import { clsx } from "clsx";

/** A printed-ledger figure strip — mono numbers separated by hairlines.
 *  Deliberately not a SaaS KPI card grid. */
export function FigureStrip({
  items,
}: {
  items: { value: string; label: string; tone?: "default" | "matcha" | "hanko" | "kinari" }[];
}) {
  return (
    <div className="ledger grid grid-cols-2 divide-x divide-y divide-line sm:grid-cols-4 sm:divide-y-0">
      {items.map((it) => (
        <div key={it.label} className="px-5 py-4">
          <div
            className={clsx(
              "font-[family-name:var(--font-mono)] text-2xl font-semibold tabular-nums",
              it.tone === "matcha"
                ? "text-matcha-deep"
                : it.tone === "hanko"
                  ? "text-hanko-deep"
                  : it.tone === "kinari"
                    ? "text-kinari"
                    : "text-indigo"
            )}
          >
            {it.value}
          </div>
          <div className="mt-1 text-xs text-secondary">{it.label}</div>
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("ledger overflow-hidden", className)}>
      {title && (
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-sumi">
            {title}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      className={clsx(
        "px-5 py-2.5 text-left text-[0.7rem] font-semibold uppercase tracking-wide text-tertiary",
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={clsx("px-5 py-3 text-sm text-sumi", className)}>{children}</td>;
}
