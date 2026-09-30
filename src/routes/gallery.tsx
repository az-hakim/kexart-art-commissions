import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { works } from "@/lib/works";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Gallery — IsratArt" },
      {
        name: "description",
        content:
          "Browse selected paintings by Israt Rahman — abstract, portrait, landscape, and minimalist works.",
      },
      { property: "og:title", content: "Gallery — IsratArt" },
      {
        property: "og:description",
        content:
          "Browse selected paintings by Israt Rahman — abstract, portrait, landscape, and minimalist works.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GalleryPage,
});

const categories = ["All", "Abstract", "Portrait", "Landscape", "Minimalist"] as const;

function GalleryPage() {
  const [active, setActive] = useState<(typeof categories)[number]>("All");
  const visible = active === "All" ? works : works.filter((w) => w.category === active);

  return (
    <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-3">Collection</p>
          <h1 className="font-display text-4xl font-medium md:text-5xl">Selected Works</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={
                active === c
                  ? "rounded-full bg-primary px-4 py-2 text-xs uppercase tracking-wider text-primary-foreground"
                  : "rounded-full border border-foreground/15 bg-transparent px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 ? (
        <p className="py-20 text-center text-sm text-muted-foreground">
          No {active.toLowerCase()} pieces in the current selection — check back soon.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((w, i) => (
            <div
              key={w.title}
              className={i % 3 === 0 ? "fade-up-1" : i % 3 === 1 ? "fade-up-2" : "fade-up-3"}
            >
              <img
                src={w.image}
                alt={`${w.title} — ${w.medium}`}
                width={1024}
                height={1024}
                loading="lazy"
                className="aspect-square w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
              />
              <p className="mt-3 font-display text-lg">{w.title}</p>
              <p className="text-xs text-muted-foreground">
                {w.category} · {w.medium} · {w.year}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
