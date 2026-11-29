import { supabase } from "@/integrations/supabase/client";

export async function uploadImage(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("artworks")
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function removeImage(url: string) {
  if (url && !url.startsWith("/") && !url.startsWith("http")) {
    await supabase.storage.from("artworks").remove([url]);
  }
}
