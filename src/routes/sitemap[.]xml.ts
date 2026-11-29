import { createFileRoute } from "@tanstack/react-router";
import { serverPublicClient, siteUrl } from "@/lib/supabase-server";

/**
 * Runtime sitemap: artworks are added from the CMS, so the list has to come from the
 * database rather than the build.
 */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const origin = siteUrl() || "https://kexart-art-commissions.vercel.app";
        const pages = ["/", "/gallery", "/about", "/process", "/commission"];

        let works: { id: string; created_at: string }[] = [];
        try {
          const sb = serverPublicClient();
          const { data } = await sb
            .from("artworks")
            .select("id, created_at")
            .is("deleted_at", null)
            .order("sort_order");
          works = data ?? [];
        } catch (error) {
          console.error("[sitemap] could not list artworks", error);
        }

        const url = (path: string, lastmod?: string) =>
          `  <url><loc>${origin}${path}</loc>${
            lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""
          }</url>`;

        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...pages.map((p) => url(p)),
          ...works.map((w) => url(`/work/${w.id}`, w.created_at)),
          "</urlset>",
        ].join("\n");

        return new Response(body, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});
