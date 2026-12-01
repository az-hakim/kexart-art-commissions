// Seed images live in /public; uploaded images are storage paths served via /img/*.
export function imageSrc(url: string) {
  if (!url) return "";
  if (url.startsWith("/") || url.startsWith("http")) return url;
  return `/img/${url}`;
}

/** Widths written next to an uploaded image (`<slug>-480.webp`, `<slug>-960.webp`). */
const VARIANT_WIDTHS = [480, 960];

/**
 * Responsive candidates for an uploaded image. The largest copy carries its real width in
 * `image_width`; the smaller copies are stored beside it and are only offered when they are
 * genuinely smaller than it.
 */
export function imageSrcSet(url: string, width?: number | null): string | undefined {
  if (!url || url.startsWith("/") || url.startsWith("http") || !width) return undefined;
  const match = /^(.*)-(\d+)\.(jpg|webp)$/.exec(url);
  if (!match) return undefined;
  const [, base, , ext] = match;
  const entries = VARIANT_WIDTHS.filter((w) => w < width).map(
    (w) => `${imageSrc(`${base}-${w}.${ext}`)} ${w}w`,
  );
  entries.push(`${imageSrc(url)} ${width}w`);
  return entries.length > 1 ? entries.join(", ") : undefined;
}
