import { createFileRoute, Link } from "@tanstack/react-router";
import workPortrait from "@/assets/work-portrait.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Artist — IsratArt" },
      {
        name: "description",
        content:
          "Israt Rahman is a contemporary painter based in Dhaka, working between abstraction and figure. Exhibited worldwide, collected across three continents.",
      },
      { property: "og:title", content: "About the Artist — IsratArt" },
      {
        property: "og:description",
        content:
          "Israt Rahman is a contemporary painter based in Dhaka, working between abstraction and figure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
        <div className="fade-up md:col-span-5">
          <img
            src={workPortrait}
            alt="Expressive painted portrait in muted earth tones"
            width={1024}
            height={1024}
            loading="lazy"
            className="aspect-[4/5] w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
          />
        </div>
        <div className="fade-up-1 md:col-span-7">
          <p className="eyebrow mb-4">The Artist</p>
          <h1 className="mb-6 font-display text-4xl font-medium md:text-5xl">
            Israt Rahman
          </h1>
          <p className="max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
            Working from a studio in Dhaka, Israt builds paintings that hold
            tension between abstraction and figure. Her practice begins with
            memory and ends in color — a slow, deliberate process of layering,
            scraping, and returning.
          </p>
          <p className="mt-4 max-w-[52ch] leading-relaxed text-muted-foreground">
            Each brushstroke tells a story; each canvas holds a piece of a
            larger conversation about identity and belonging. Her work has been
            shown in regional galleries and collected privately across three
            continents.
          </p>
          <blockquote className="mt-10 border-l-2 border-accent pl-6 font-display text-2xl italic leading-snug">
            "Art is not what you see, but what you make others see."
            <span className="mt-2 block text-sm not-italic text-muted-foreground">
              — Edgar Degas
            </span>
          </blockquote>
          <div className="mt-10">
            <Link
              to="/commission"
              className="inline-flex items-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent"
            >
              Commission a piece
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
