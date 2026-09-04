import Link from "next/link";
import { clsx } from "clsx";

function BrandMark({
  size = 40,
  glyph = "学",
  invert = false,
}: {
  size?: number;
  glyph?: string;
  invert?: boolean;
}) {
  return (
    <span
      className={clsx(
        "grid shrink-0 place-items-center rounded-xl",
        invert
          ? "bg-white/15 text-white ring-1 ring-inset ring-white/25"
          : "bg-gradient-to-br from-indigo to-indigo-haze text-white shadow-sm"
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <span
        className="font-bold leading-none"
        style={{ fontSize: size * 0.48 }}
      >
        {glyph}
      </span>
    </span>
  );
}

export function Brand({
  href = "/",
  invert = false,
  subtitle,
}: {
  href?: string;
  invert?: boolean;
  subtitle?: string;
}) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <BrandMark invert={invert} />
      <span className="leading-tight">
        <span
          className={clsx(
            "block text-lg font-bold tracking-tight",
            invert ? "text-white" : "text-sumi"
          )}
        >
          MANABI
        </span>
        <span
          className={clsx(
            "block text-[0.7rem] font-medium uppercase tracking-[0.14em]",
            invert ? "text-white/70" : "text-tertiary"
          )}
        >
          {subtitle ?? "Learning Management System"}
        </span>
      </span>
    </Link>
  );
}
