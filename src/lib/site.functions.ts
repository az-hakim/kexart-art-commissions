import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type Artwork = Database["public"]["Tables"]["artworks"]["Row"];
export type SiteSettings = Database["public"]["Tables"]["site_settings"]["Row"];

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [s, a] = await Promise.all([
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("artworks").select("*").order("sort_order").order("created_at", { ascending: false }),
  ]);
  if (s.error) console.error(s.error);
  if (a.error) console.error(a.error);
  return { settings: (s.data ?? null) as SiteSettings | null, artworks: (a.data ?? []) as Artwork[] };
});

export const siteQuery = queryOptions({
  queryKey: ["site"],
  queryFn: () => getSiteData(),
});

export const defaultSettings = {
  hero_eyebrow: "Contemporary Artist",
  hero_first_name: "Israt",
  hero_last_name: "Rahman",
  hero_intro: "",
  about_title: "Israt Rahman",
  about_bio: "",
  commission_intro: "",
  availability: "",
  turnaround: "",
  starting_price: "",
  contact_email: "studio@isratart.com",
  instagram_url: "",
  behance_url: "",
} as const;
