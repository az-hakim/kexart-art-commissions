import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/process")({
  head: () => ({
    meta: [
      { title: "The Process — IsratArt" },
      {
        name: "description",
        content:
          "How an IsratArt commission works: inquiry, concept, creation, and delivery — with progress updates at every stage.",
      },
      { property: "og:title", content: "The Process — IsratArt" },
      {
        property: "og:description",
        content:
          "How an IsratArt commission works: inquiry, concept, creation, and delivery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProcessPage,
});

const steps = [
  {
    n: "01",
    title: "Inquiry",
    text: "Share your vision, subject, and preferred medium through the commission form. Include dimensions, budget, and where the piece will live.",
  },
  {
    n: "02",
    title: "Concept",
    text: "I develop a mood board and sketch directions for your approval. We refine the palette and composition together before any paint touches canvas.",
  },
  {
    n: "03",
    title: "Creation",
    text: "The piece is painted or drawn by hand, with progress updates shared at each stage so you can watch it come to life.",
  },
  {
    n: "04",
    title: "Delivery",
    text: "The final piece is varnished, signed, framed if requested, and shipped to your door with a certificate of authenticity.",
  },
];

function ProcessPage() {
  return (
    <section className="bg-primary py-20 text-primary-foreground">
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <p className="eyebrow mb-4">How I Work</p>
        <h1 className="mb-14 font-display text-4xl font-medium md:text-5xl">
          The Process
        </h1>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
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
        <div className="mt-16">
          <Link
            to="/commission"
            className="inline-flex items-center rounded-full bg-accent px-6 py-3 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary-foreground hover:text-primary"
          >
            Start a commission
          </Link>
        </div>
      </div>
    </section>
  );
}
