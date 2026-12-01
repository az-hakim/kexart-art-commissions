import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type Artwork = Database["public"]["Tables"]["artworks"]["Row"];

/**
 * An artwork as the public site reads it: generated Supabase types predate the
 * `image_width` / `image_height` columns (schema changes are never hand-edited into
 * `src/integrations/supabase/types.ts`), so they are added here.
 */
export type ArtworkFull = Artwork & { image_width: number; image_height: number };
export type ArtworkImage = Database["public"]["Tables"]["artwork_images"]["Row"];
export type Testimonial = Database["public"]["Tables"]["testimonials"]["Row"];
export type SiteSettings = Database["public"]["Tables"]["site_settings"]["Row"];
export type Step = { title: string; text: string };
export type Stat = { value: string; label: string };

/**
 * Generated Supabase types predate the `achievements` table (schema changes are never
 * hand-edited into `src/integrations/supabase/types.ts`), so it is typed locally.
 */
export type Achievement = {
  id: string;
  title: string;
  description: string;
  year: string;
  image_url: string;
  sort_order: number;
  visible: boolean;
  created_at: string;
  updated_at: string;
};

type AchievementQuery = {
  select: (columns: string) => {
    eq: (
      column: string,
      value: boolean,
    ) => {
      order: (
        column: string,
        options: { ascending: boolean },
      ) => PromiseLike<{ data: Achievement[] | null; error: { message: string } | null }>;
    };
  };
};

export function achievementTable(client: unknown) {
  return (client as { from: (table: string) => AchievementQuery }).from("achievements");
}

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
  const [s, a, img, t, ach] = await Promise.all([
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    sb
      .from("artworks")
      .select("*")
      .is("deleted_at", null)
      .order("sort_order")
      .order("created_at", { ascending: false }),
    sb.from("artwork_images").select("*").order("sort_order"),
    sb.from("testimonials").select("*").eq("visible", true).order("sort_order"),
    achievementTable(sb).select("*").eq("visible", true).order("sort_order", { ascending: true }),
  ]);
  for (const r of [s, a, img, t, ach]) if (r.error) console.error(r.error);
  return {
    settings: (s.data ?? null) as SiteSettings | null,
    artworks: (a.data ?? []) as ArtworkFull[],
    images: (img.data ?? []) as ArtworkImage[],
    testimonials: (t.data ?? []) as Testimonial[],
    achievements: (ach.data ?? []) as Achievement[],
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

/**
 * Fallback copy used when the `site_settings` row cannot be read (first deploy, empty
 * database, or an unreachable backend). Mirrors the seeded row so a page never renders
 * with blank headings; real settings always win.
 */
export const defaultSettings = {
  hero_eyebrow: "Contemporary Artist",
  hero_first_name: "Israt",
  hero_last_name: "Jahan",
  hero_intro:
    "Abstract and contemporary works exploring identity, memory, and the spaces between. Based in Rajshahi, exhibited worldwide.",
  hero_image_url: "",
  about_title: "Israt Jahan",
  about_bio:
    "Working from a studio in Rajshahi, Israt builds paintings that hold tension between abstraction and figure. Her practice begins with memory and ends in color — a slow, deliberate process of layering, scraping, and returning.",
  about_image_url: "",
  about_quote: "Art is not what you see, but what you make others see.",
  about_quote_author: "Edgar Degas",
  process_intro: "How I Work",
  process_steps: defaultSteps,
  stats: [
    { value: "120+", label: "Artworks" },
    { value: "18", label: "Exhibitions" },
    { value: "40+", label: "Collectors" },
  ] as Stat[],
  newsletter_text: "New works, exhibitions and open commission slots — a few times a year.",
  commission_intro:
    "I accept commissions for portraits, abstract pieces, and custom works. Tell me about your project and I'll respond within 48 hours.",
  availability: "Open for 2026",
  commissions_open: true,
  max_active_commissions: 4,
  waitlist_text: "Commissions are closed for now. Get in touch and I'll write when a slot opens.",
  turnaround: "4–6 weeks",
  starting_price: "$400",
  contact_email: "ishratj500@gmail.com",
  instagram_url: "",
  behance_url: "",
};
