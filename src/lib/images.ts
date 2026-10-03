// Seed images live in /public; uploaded images are storage paths served via /img/*.
export function imageSrc(url: string) {
  if (!url) return "";
  if (url.startsWith("/") || url.startsWith("http")) return url;
  return `/img/${url}`;
}
