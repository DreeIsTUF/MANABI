import { clsx } from "clsx";

/** A section score rendered as a ruled bar with the pass threshold marked as a
 *  tick — a measurement, not decoration. */
export function ScoreBar({
  score,
  max,
  threshold,
  passed,
}: {
  score: number;
  max: number;
  threshold: number;
  passed: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (score / max) * 100));
  const tick = Math.max(0, Math.min(100, (threshold / max) * 100));
  return (
    <div
      className="relative h-3 w-full rounded-lg border border-line-strong bg-washi-deep"
      role="img"
      aria-label={`${score} of ${max}, threshold ${threshold}, ${passed ? "passed" : "failed"}`}
    >
      <div
        className={clsx(
          "absolute inset-y-0 left-0 rounded-l-[1px]",
          passed ? "bg-matcha" : "bg-hanko"
        )}
        style={{ width: `${pct}%` }}
      />
      {/* threshold tick */}
      <div
        className="absolute inset-y-[-3px] w-px bg-sumi/70"
        style={{ left: `${tick}%` }}
        title={`Pass ≥ ${threshold}`}
      >
        <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-sumi/70" />
      </div>
    </div>
  );
}
