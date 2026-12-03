import { supabase } from "@/integrations/supabase/client";
import { processImage } from "@/lib/image-variants";
import { uniqueSlug } from "@/lib/slug";

const BUCKET = "artworks";
const FOLDER = "gallery";
/** Every width `processImage` can write, used when removing an image again. */
const CLEANUP_WIDTHS = [480, 960, 1600] as const;

export type UploadedImage = {
  /** Storage path of the largest copy; gets published through `/img/*`. */
  url: string;
  width: number;
  height: number;
};

/** `gallery/cosmos-in-blue-960.webp` → `cosmos-in-blue`, so a new upload can add `-2`. */
function baseName(path: string): string {
  return path.replace(`${FOLDER}/`, "").replace(/-\d+\.(?:jpe?g|png|webp)$/i, "");
}

async function existingBases(): Promise<Set<string>> {
  const [artworks, images] = await Promise.all([
    supabase.from("artworks").select("image_url"),
    supabase.from("artwork_images").select("image_url"),
  ]);
  return new Set(
    [...(artworks.data ?? []), ...(images.data ?? [])]
      .map((row) => row.image_url ?? "")
      .filter((path) => path.startsWith(`${FOLDER}/`))
      .map(baseName),
  );
}

/**
 * Compress an upload and store the 480 / 960 / largest WebP copies, returning
 * the largest one. `title` names the files (`gallery/<slug>-960.webp`); without
 * it the names are random, which is what extra detail photos use.
 */
export async function uploadImage(file: File, title?: string): Promise<UploadedImage> {
  const image = await processImage(file);
  const base = `${FOLDER}/${uniqueSlug(title ?? crypto.randomUUID(), await existingBases())}`;
  const uploaded: string[] = [];
  try {
    for (const variant of image.variants) {
      const path = `${base}-${variant.width}.webp`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, variant.blob, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) throw error;
      uploaded.push(path);
    }
  } catch (error) {
    // Don't leave half an upload behind when a later variant fails.
    if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded);
    throw error;
  }
  return {
    url: `${base}-${image.largest.width}.webp`,
    width: image.largest.width,
    height: image.largest.height,
  };
}

/** Remove an image and every resized copy written beside it. */
export async function removeImage(url: string) {
  if (!url || url.startsWith("/") || url.startsWith("http")) return;
  const match = /^(.*)-\d+\.(?:jpe?g|png|webp)$/i.exec(url);
  const paths = match ? CLEANUP_WIDTHS.map((width) => `${match[1]}-${width}.webp`) : [url];
  await supabase.storage.from(BUCKET).remove(paths);
}
