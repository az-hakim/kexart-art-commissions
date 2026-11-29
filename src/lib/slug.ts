/**
 * URL slug helpers. Pure functions — unit tested in slug.test.ts.
 */

/** Convert arbitrary text to a lowercase, hyphenated URL slug. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Return a slug that is not already taken, appending -2, -3, ... as needed.
 * Comparison is case-insensitive because slugs are stored lowercase.
 */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const root = slugify(base) || "untitled";
  const used = new Set(Array.from(taken, (t) => t.toLowerCase()));
  if (!used.has(root)) return root;
  let n = 2;
  while (used.has(`${root}-${n}`)) n += 1;
  return `${root}-${n}`;
}
