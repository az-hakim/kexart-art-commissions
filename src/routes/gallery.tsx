import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { siteQuery } from "@/lib/site.functions";
import { ArtworkCard } from "@/components/ArtworkCard";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Gallery — IsratArt" },
      {
        name: "description",
        content:
          "Browse selected paintings by Israt Jahan — abstract, portrait, landscape, and minimalist works.",
      },
      { property: "og:title", content: "Gallery — IsratArt" },
      {
        property: "og:description",
        content:
          "Browse selected paintings by Israt Jahan — abstract, portrait, landscape, and minimalist works.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: GalleryPage,
});

function GalleryPage() {
  const { data } = useSuspenseQuery(siteQuery);
  const works = data.artworks;
  const categories = ["All", ...Array.from(new Set(works.map((w) => w.category)))];
  const [active, setActive] = useState("All");
  const visible = active === "All" ? works : works.filter((w) => w.category === active);

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:px-8 md:py-16">
      <div className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
        <Reveal>
          <p className="eyebrow mb-3">Collection</p>
          <h1 className="font-display text-3xl font-medium sm:text-4xl md:text-5xl">
            Selected Works
          </h1>
        </Reveal>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={
                active === c
                  ? "min-h-10 shrink-0 whitespace-nowrap rounded-full bg-primary px-4 py-2.5 text-xs uppercase tracking-wider text-primary-foreground"
                  : "min-h-10 shrink-0 whitespace-nowrap rounded-full border border-foreground/15 bg-transparent px-4 py-2.5 text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 ? (
        <motion.p
          key={`empty-${active}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="py-20 text-center text-sm text-muted-foreground"
        >
          No {active.toLowerCase()} pieces in the current selection — check back soon.
        </motion.p>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((w) => (
              <motion.div
                key={w.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              >
                <ArtworkCard work={w} detail />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
