import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { siteQuery, defaultSettings, asSteps } from "@/lib/site.functions";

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
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: ProcessPage,
});

function ProcessPage() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const steps = asSteps(st.process_steps).map((x, i) => ({ ...x, n: String(i + 1).padStart(2, "0") }));
  return (
    <section className="bg-primary py-20 text-primary-foreground">
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <p className="eyebrow mb-4">{st.process_intro}</p>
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
