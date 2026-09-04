/** Server-side text sanitization for user-authored content (prompts, options,
 *  names, titles). Strips control characters (keeping newline & tab), trims,
 *  and enforces a max length. Char-code filtering avoids control-char regex. */
export function sanitizeText(input: unknown, maxLen = 2000): string {
  const s = typeof input === "string" ? input : String(input ?? "");
  let out = "";
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    // keep tab (9), newline (10), and printable (>=32) except DEL (127)
    if (c === 9 || c === 10 || (c >= 32 && c !== 127)) out += ch;
  }
  return out.trim().slice(0, maxLen);
}

/** Sanitize + require non-empty. Returns null if empty after cleaning. */
export function sanitizeRequired(input: unknown, maxLen = 2000): string | null {
  const s = sanitizeText(input, maxLen);
  return s.length > 0 ? s : null;
}

export function clampInt(
  input: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const n = Math.floor(Number(input));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}
