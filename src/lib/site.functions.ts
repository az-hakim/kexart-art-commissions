import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type Artwork = Database["public"]["Tables"]["artworks"]["Row"];
export type ArtworkImage = Database["public"]["Tables"]["artwork_images"]["Row"];
export type Testimonial = Database["public"]["Tables"]["testimonials"]["Row"];
export type SiteSettings = Database["public"]["Tables"]["site_settings"]["Row"];
export type Step = { title: string; text: string };
export type Stat = { value: string; label: string };

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [s, a, img, t] = await Promise.all([
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("artworks").select("*").order("sort_order").order("created_at", { ascending: false }),
    sb.from("artwork_images").select("*").order("sort_order"),
    sb.from("testimonials").select("*").eq("visible", true).order("sort_order"),
  ]);
  for (const r of [s, a, img, t]) if (r.error) console.error(r.error);
  return {
    settings: (s.data ?? null) as SiteSettings | null,
    artworks: (a.data ?? []) as Artwork[],
    images: (img.data ?? []) as ArtworkImage[],
    testimonials: (t.data ?? []) as Testimonial[],
  };
});

export const siteQuery = queryOptions({
  queryKey: ["site"],
  queryFn: () => getSiteData(),
});

export const defaultSteps: Step[] = [
  { title: "Inquiry", text: "Share your vision through the commission form." },
  { title: "Concept", text: "I sketch directions for your approval." },
  { title: "Creation", text: "The piece is painted, with progress updates." },
  { title: "Delivery", text: "Framed and shipped to your door." },
];

export const asSteps = (v: unknown): Step[] => (Array.isArray(v) ? (v as Step[]) : defaultSteps);
export const asStats = (v: unknown): Stat[] => (Array.isArray(v) ? (v as Stat[]) : []);

export const defaultSettings = {
  hero_eyebrow: "Contemporary Artist",
  hero_first_name: "Israt",
  hero_last_name: "Rahman",
  hero_intro: "",
  hero_image_url: "",
  about_title: "Israt Rahman",
  about_bio: "",
  about_image_url: "",
  about_quote: "",
  about_quote_author: "",
  process_intro: "How I Work",
  process_steps: defaultSteps,
  stats: [] as Stat[],
  newsletter_text: "",
  commission_intro: "",
  availability: "",
  turnaround: "",
  starting_price: "",
  contact_email: "studio@isratart.com",
  instagram_url: "",
  behance_url: "",
};
