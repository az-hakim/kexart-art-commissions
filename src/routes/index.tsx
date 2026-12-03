import { createFileRoute, Link } from "@tanstack/react-router";
import heroPainting from "@/assets/hero-painting.jpg";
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

function Index() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const featured = data.artworks.filter((w) => w.featured);
  const stats = asStats(st.stats);
  const processSteps = asSteps(st.process_steps).map((x, i) => ({
    ...x,
    n: String(i + 1).padStart(2, "0"),
  }));
  const works = (featured.length ? featured : data.artworks).slice(0, 3);
  return (
    <div>
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-6 sm:pt-8 md:px-8 md:pb-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8">
          <div className="fade-up md:col-span-5">
            <p className="eyebrow mb-4">{st.hero_eyebrow}</p>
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
          </div>
          <div className="fade-up-1 md:col-span-7">
            <img
              src={st.hero_image_url ? imageSrc(st.hero_image_url) : heroPainting}
              alt="Large abstract painting in terracotta and cream tones on a gallery wall"
              width={1088}
              height={1440}
              className="aspect-[3/4] w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
            />
          </div>
        </div>
      </section>

      {/* SELECTED WORKS */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:px-8 md:py-16">
        <Reveal className="mb-8 flex items-end justify-between gap-4 md:mb-10">
          <h2 className="font-display text-3xl font-medium sm:text-4xl">Selected Works</h2>
          <Link
            to="/gallery"
            className="text-xs uppercase tracking-wider text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            View all
          </Link>
        </Reveal>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {works.map((w, i) => (
            <ArtworkCard
              key={w.id}
              work={w}
              className={i === 0 ? "fade-up-1" : i === 1 ? "fade-up-2" : "fade-up-3"}
            />
          ))}
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-primary py-14 text-primary-foreground md:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 md:px-8">
          <h2 className="mb-9 font-display text-3xl font-medium sm:text-4xl md:mb-12">
            The Process
          </h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((s, i) => (
              <div
                key={s.n}
                className={
                  i === 0 ? "fade-up" : i === 1 ? "fade-up-1" : i === 2 ? "fade-up-2" : "fade-up-3"
                }
              >
                <span className="font-display text-5xl text-accent">{s.n}</span>
                <p className="mt-4 text-lg font-medium">{s.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/60">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      {data.testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-14 sm:px-6 md:px-8 md:pt-20">
          <p className="eyebrow mb-6 md:mb-8">Kind words</p>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
            {data.testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.08}>
                <blockquote className="border-l-2 border-accent pl-5 md:pl-6">
                  <p className="font-display text-xl italic leading-snug sm:text-2xl">
                    "{t.quote}"
                  </p>
                  <footer className="mt-3 text-sm text-muted-foreground">
                    — {t.author}
                    {t.role ? `, ${t.role}` : ""}
                  </footer>
                </blockquote>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* COMMISSION */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 md:px-8 md:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
          <div className="fade-up">
            <p className="eyebrow mb-4">Commissions</p>
            <h2 className="mb-6 font-display text-3xl font-medium leading-tight sm:text-4xl">
              Let's create something together
            </h2>
            <CommissionDetails st={st} />
          </div>
          <div className="fade-up-1">
            <CommissionForm />
          </div>
        </div>
      </section>
    </div>
  );
}
