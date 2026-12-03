/**
 * Client-side image pipeline for the admin gallery upload.
 *
 * An uploaded photo is resized into the same WebP copies the existing collection
 * is served from (`-480`, `-960` and the largest copy), so every new artwork gets
 * the responsive `srcset` built by `imageSrcSet` instead of a full-size original.
 * The width rules are pure and unit tested in `image-variants.test.ts`.
 */

/** Copies written next to the largest one; only kept when genuinely smaller. */
export const SMALL_VARIANT_WIDTHS = [480, 960] as const;

/** Every width an older upload may have used, so deletion can clean them up. */
export const CLEANUP_WIDTHS = [480, 960, 1600] as const;

/** The largest copy never exceeds this, so 400 KB camera photos stay light. */
export const MAX_LARGEST_WIDTH = 1600;

/** Native images at or below this width are stored at 960 or their own width. */
export const SMALL_NATIVE_LIMIT = 1000;

const WEBP_QUALITY = 0.8;

/**
 * Widths to render for a native image: the largest copy last, then any of the
 * small copies that are genuinely smaller. Never upscales.
 */
export function variantWidths(nativeWidth: number): number[] {
  if (!Number.isFinite(nativeWidth) || nativeWidth <= 0) return [];
  const largest =
    nativeWidth <= SMALL_NATIVE_LIMIT
      ? Math.min(nativeWidth, 960)
      : Math.min(nativeWidth, MAX_LARGEST_WIDTH);
  return [...SMALL_VARIANT_WIDTHS.filter((w) => w < largest), largest];
}

/**
 * Storage paths to delete for a stored image: its own copy (whatever width the
 * largest one ended up at) plus the standard small copies written beside it.
 */
export function storedVariantPaths(url: string): string[] {
  const match = /^(.*)-(\d+)\.(?:jpe?g|png|webp)$/i.exec(url);
  if (!match) return [url];
  const [, base, ownWidth] = match;
  const widths = new Set<number>([...CLEANUP_WIDTHS, Number(ownWidth)]);
  return [...widths].map((width) => `${base}-${width}.webp`);
}

export type RenderedVariant = { width: number; height: number; blob: Blob };

export type ProcessedImage = {
  /** The copy `image_url` points at, and the dimensions stored with it. */
  largest: RenderedVariant;
  variants: RenderedVariant[];
};

async function loadImage(objectUrl: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("This file isn't an image we can read."));
    image.src = objectUrl;
  });
  return image;
}

async function renderVariant(image: HTMLImageElement, width: number): Promise<RenderedVariant> {
  const height = Math.max(1, Math.round((image.naturalHeight * width) / image.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process this image in your browser.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", WEBP_QUALITY),
  );
  if (!blob) throw new Error("Could not convert this image. Try a JPG or PNG.");
  return { width, height, blob };
}

/** Decode, resize and WebP-encode an upload in the browser before it is stored. */
export async function processImage(file: File): Promise<ProcessedImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const widths = variantWidths(image.naturalWidth);
    if (!widths.length) throw new Error("This image is too small to publish.");
    const variants: RenderedVariant[] = [];
    for (const width of widths) variants.push(await renderVariant(image, width));
    const largest = variants[variants.length - 1];
    if (!largest) throw new Error("This image is too small to publish.");
    return { largest, variants };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
