import { createFileRoute, Link } from "@tanstack/react-router";
import heroPainting from "@/assets/hero-painting.jpg";
import { useSuspenseQuery } from "@tanstack/react-query";
import { siteQuery, defaultSettings } from "@/lib/site.functions";
import { ArtworkCard } from "@/components/ArtworkCard";
import { CommissionForm } from "@/components/CommissionForm";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IsratArt — Contemporary Artist & Commissions" },
      {
        name: "description",
        content:
          "Abstract and contemporary works by Israt Rahman exploring identity, memory, and the spaces between. Based in Dhaka, exhibited worldwide. Commissions open.",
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
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: Index,
});

const stats = [
  { value: "120+", label: "Artworks" },
  { value: "18", label: "Exhibitions" },
  { value: "40+", label: "Collectors" },
];

const processSteps = [
  {
    n: "01",
    title: "Inquiry",
    text: "Share your vision, subject, and preferred medium through the commission form.",
  },
  {
    n: "02",
    title: "Concept",
    text: "I develop a mood board and sketch directions for your approval.",
  },
  {
    n: "03",
    title: "Creation",
    text: "The piece is painted or drawn, with progress updates shared along the way.",
  },
  {
    n: "04",
    title: "Delivery",
    text: "Final piece is prepared, framed, and shipped to your door.",
  },
];

function Index() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const featured = data.artworks.filter((w) => w.featured);
  const works = (featured.length ? featured : data.artworks).slice(0, 3);
  return (
    <div>
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-6 pb-16 pt-8 md:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="fade-up md:col-span-5">
            <p className="eyebrow mb-4">{st.hero_eyebrow}</p>
            <h1 className="mb-6 font-display text-6xl font-medium leading-[1.05]">
              {st.hero_first_name}
              <br />
              <span className="font-normal italic">{st.hero_last_name}</span>
            </h1>
            <p className="mb-8 max-w-sm text-lg leading-relaxed text-muted-foreground">
              {st.hero_intro}
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              {stats.map((s, i) => (
                <div key={s.label} className="flex items-center gap-6">
                  {i > 0 && <div className="h-10 w-px bg-foreground/10" />}
                  <div>
                    <span className="block font-display text-3xl font-semibold text-foreground">
                      {s.value}
                    </span>
                    <span className="text-xs uppercase tracking-wider">{s.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="fade-up-1 md:col-span-7">
            <img
              src={heroPainting}
              alt="Large abstract painting in terracotta and cream tones on a gallery wall"
              width={1088}
              height={1440}
              className="aspect-[3/4] w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
            />
          </div>
        </div>
      </section>

      {/* SELECTED WORKS */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
        <div className="mb-10 flex items-end justify-between">
          <h2 className="font-display text-4xl font-medium">Selected Works</h2>
          <Link
            to="/gallery"
            className="text-xs uppercase tracking-wider text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            View all
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {works.map((w, i) => (
            <ArtworkCard key={w.id} work={w} className={i === 0 ? "fade-up-1" : i === 1 ? "fade-up-2" : "fade-up-3"} />
          ))}
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-primary py-20 text-primary-foreground">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <h2 className="mb-12 font-display text-4xl font-medium">The Process</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((s, i) => (
              <div
                key={s.n}
                className={i === 0 ? "fade-up" : i === 1 ? "fade-up-1" : i === 2 ? "fade-up-2" : "fade-up-3"}
              >
                <span className="font-display text-5xl text-accent">{s.n}</span>
                <p className="mt-4 text-lg font-medium">{s.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/60">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMMISSION */}
      <section className="mx-auto max-w-7xl px-6 py-20 md:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <div className="fade-up">
            <p className="eyebrow mb-4">Commissions</p>
            <h2 className="mb-6 font-display text-4xl font-medium leading-tight">
              Let's create something together
            </h2>
            <p className="mb-8 leading-relaxed text-muted-foreground">
              I accept commissions for portraits, abstract pieces, and custom
              works. Tell me about your project and I'll respond within 48
              hours.
            </p>
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                Availability:{" "}
                <span className="font-medium text-foreground">Open for 2026</span>
              </p>
              <p>
                Typical turnaround:{" "}
                <span className="font-medium text-foreground">4–6 weeks</span>
              </p>
              <p>
                Starting from:{" "}
                <span className="font-medium text-foreground">$400</span>
              </p>
            </div>
          </div>
          <div className="fade-up-1">
            <CommissionForm />
          </div>
        </div>
      </section>
    </div>
  );
}
