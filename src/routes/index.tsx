import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import heroPainting from "@/assets/hero-painting.jpg";
import workPortrait from "@/assets/work-portrait.jpg";
import { useSuspenseQuery } from "@tanstack/react-query";
import { siteQuery, defaultSettings, asSteps, asStats } from "@/lib/site.functions";
import { imageSrc } from "@/lib/images";
import { ArtworkCard } from "@/components/ArtworkCard";
import { CommissionDetails } from "@/components/CommissionDetails";
import { CommissionForm } from "@/components/CommissionForm";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IsratArt — Contemporary Artist & Commissions" },
      {
        name: "description",
        content:
          "Abstract and contemporary works by Israt Jahan exploring identity, memory, and the spaces between. Based in Rajshahi, exhibited worldwide. Commissions open.",
      },
      { property: "og:title", content: "IsratArt — Contemporary Artist & Commissions" },
      {
        property: "og:description",
        content:
          "Abstract and contemporary works exploring identity, memory, and the spaces between. Commissions open.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: siteOrigin() ? [{ rel: "canonical", href: siteOrigin() }] : [],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Israt Jahan",
          jobTitle: "Contemporary artist",
          ...(siteOrigin() ? { url: siteOrigin() } : {}),
          address: { "@type": "PostalAddress", addressLocality: "Rajshahi", addressCountry: "BD" },
          makesOffer: {
            "@type": "Offer",
            name: "Commissioned painting",
            category: "Art commission",
          },
        }),
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: Index,
});

/** Public origin for canonical/JSON-LD links; empty until SITE_URL is configured. */
function siteOrigin() {
  return (import.meta.env["VITE_SITE_URL"] ?? "").replace(/\/+$/, "");
}

/** Indicative timings shown under each process step; extra steps get no label. */
const processTimeframes = ["1–2 Days", "1 Week", "3–5 Weeks", "Tracked Shipping"];

const fadeClasses = ["fade-up", "fade-up-1", "fade-up-2", "fade-up-3"];

function Index() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const featured = data.artworks.filter((w) => w.featured);
  const stats = asStats(st.stats);
  const processSteps = asSteps(st.process_steps).map((x, i) => ({
    ...x,
    n: String(i + 1).padStart(2, "0"),
  }));
  const [active, setActive] = useState("All");
  const categories = ["All", ...Array.from(new Set(data.artworks.map((w) => w.category)))];
  const works = (featured.length ? featured : data.artworks).slice(0, 3);
  const visible = (
    active === "All" ? works : data.artworks.filter((w) => w.category === active)
  ).slice(0, 6);
  const heroWork = featured[0] ?? data.artworks[0];
  const bioParagraph = (st.about_bio ?? "").split(/\n\s*\n/)[0]?.trim();

  return (
    <div>
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-6 sm:pt-8 md:px-8 md:pb-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8">
          <div className="fade-up md:col-span-5">
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="eyebrow">{st.hero_eyebrow}</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/5 px-3 py-1 text-[10px] uppercase tracking-wider text-accent">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                </span>
                {st.commissions_open === false
                  ? "Commissions Closed"
                  : "Available for 2026 Commissions"}
              </span>
            </div>
            <h1 className="mb-5 font-display text-5xl font-medium leading-[1.05] sm:text-6xl">
              {st.hero_first_name}
              <br />
              <span className="font-normal italic">{st.hero_last_name}</span>
            </h1>
            <p className="mb-7 max-w-sm text-base leading-relaxed text-muted-foreground sm:text-lg">
              {st.hero_intro}
            </p>
            <div className="flex flex-wrap items-start text-sm text-muted-foreground">
              {stats.map((s, i) => (
                <div key={s.label} className="flex items-center gap-5 pr-5 sm:gap-6 sm:pr-6">
                  {i > 0 && <div className="hidden h-10 w-px shrink-0 bg-foreground/10 sm:block" />}
                  <div>
                    <span className="block font-display text-2xl font-semibold leading-none text-foreground sm:text-3xl">
                      {s.value}
                    </span>
                    <span className="mt-1.5 block text-[10px] uppercase tracking-wider sm:text-xs">
                      {s.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                to="/gallery"
                className="inline-flex min-h-12 items-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Explore Works
              </Link>
              <Link
                to="/commission"
                className="inline-flex min-h-12 items-center rounded-full border border-foreground/20 px-6 py-3 text-sm font-medium text-foreground transition-colors hover:border-foreground hover:bg-secondary"
              >
                Commission a Piece
              </Link>
            </div>
          </div>
          <div className="fade-up-1 md:col-span-7">
            <figure className="group relative overflow-hidden rounded-lg">
              <img
                src={st.hero_image_url ? imageSrc(st.hero_image_url) : heroPainting}
                alt="Large abstract painting in terracotta and cream tones on a gallery wall"
                width={1088}
                height={1440}
                className="aspect-[3/4] w-full object-cover outline-1 -outline-offset-1 outline-black/5 transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
              {heroWork && (
                <figcaption className="pointer-events-none absolute inset-x-3 bottom-3 rounded-md bg-background/85 px-3 py-2 backdrop-blur-sm">
                  <p className="font-display text-sm font-medium text-foreground">
                    {heroWork.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {[heroWork.medium, heroWork.dimensions].filter(Boolean).join(" · ")}
                  </p>
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </section>

      {/* SELECTED WORKS */}
      <section className="mx-auto max-w-7xl border-t border-border px-5 py-14 sm:px-6 md:px-8 md:py-20">
        <Reveal className="mb-7 flex items-end justify-between gap-4 md:mb-8">
          <h2 className="font-display text-3xl font-medium sm:text-4xl">Selected Works</h2>
          <Link
            to="/gallery"
            className="text-xs uppercase tracking-wider text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            View all
          </Link>
        </Reveal>
        <Reveal className="mb-8 md:mb-10" delay={0.05}>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActive(c)}
                aria-pressed={active === c}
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
        </Reveal>
        {visible.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No {active.toLowerCase()} pieces in the current selection — check back soon.
          </p>
        ) : (
          <div key={active} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((w, i) => (
              <ArtworkCard key={w.id} work={w} meta className={fadeClasses[i % 4] ?? "fade-up"} />
            ))}
          </div>
        )}
      </section>

      {/* ABOUT */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 md:px-8 md:py-20">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-12">
            <Reveal className="md:col-span-5">
              <img
                src={st.about_image_url ? imageSrc(st.about_image_url) : workPortrait}
                alt="Israt Jahan, a painted portrait of the artist wearing a mauve headscarf and glasses"
                width={1024}
                height={1280}
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
              />
            </Reveal>
            <Reveal className="md:col-span-7" delay={0.08}>
              <p className="eyebrow mb-4">The Artist</p>
              <h2 className="mb-5 font-display text-3xl font-medium sm:text-4xl">
                {st.about_title}
              </h2>
              <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground">
                {bioParagraph ||
                  "Working from a studio in Rajshahi, Israt builds paintings that hold tension between abstraction and figure. Her practice begins with memory and ends in color."}
              </p>
              <Link
                to="/about"
                className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-accent"
              >
                Read Full Bio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-primary py-14 text-primary-foreground md:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 md:px-8">
          <h2 className="mb-9 font-display text-3xl font-medium sm:text-4xl md:mb-12">
            The Process
          </h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((s, i) => (
              <div
                key={s.n}
                className={`relative border-t border-primary-foreground/15 pt-7 ${fadeClasses[i % 4]}`}
              >
                <span className="absolute -top-px left-0 h-px w-10 bg-accent" aria-hidden="true" />
                <span className="font-display text-5xl text-accent">{s.n}</span>
                <p className="mt-4 text-lg font-medium">{s.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/60">{s.text}</p>
                {processTimeframes[i] && (
                  <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-accent">
                    {processTimeframes[i]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      {data.testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 md:px-8 md:py-20">
          <Reveal>
            <p className="eyebrow mb-6 md:mb-8">Kind words</p>
          </Reveal>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
            {data.testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.08}>
                <blockquote className="relative border-l-2 border-accent pl-5 md:pl-6">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 right-0 select-none font-display text-7xl leading-none text-accent/20"
                  >
                    ”
                  </span>
                  <p className="font-display text-xl italic leading-snug sm:text-2xl">
                    "{t.quote}"
                  </p>
                  <footer className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    {t.role && (
                      <span className="rounded-full border border-foreground/10 px-2.5 py-1 text-[10px] uppercase tracking-wider">
                        {t.role}
                      </span>
                    )}
                    <span>— {t.author}</span>
                  </footer>
                </blockquote>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* COMMISSION */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 md:px-8 md:py-20">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
            <Reveal>
              <p className="eyebrow mb-4">Commissions</p>
              <h2 className="mb-6 font-display text-3xl font-medium leading-tight sm:text-4xl">
                Let's create something together
              </h2>
              <CommissionDetails st={st} />
            </Reveal>
            <Reveal delay={0.08}>
              <CommissionForm />
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
