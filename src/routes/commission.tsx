import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CommissionForm } from "@/components/CommissionForm";
import { CommissionDetails } from "@/components/CommissionDetails";
import { siteQuery, defaultSettings } from "@/lib/site.functions";

export const Route = createFileRoute("/commission")({
  head: () => ({
    meta: [
      { title: "Commission a Piece — IsratArt" },
      {
        name: "description",
        content:
          "Request a custom painting from Israt Jahan — portraits, abstract pieces, and custom works. Response within 48 hours.",
      },
      { property: "og:title", content: "Commission a Piece — IsratArt" },
      {
        property: "og:description",
        content:
          "Request a custom painting from Israt Jahan — portraits, abstract pieces, and custom works.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: CommissionPage,
});

function CommissionPage() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  return (
    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:px-8 md:py-20">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
        <div className="fade-up">
          <p className="eyebrow mb-4">Commissions</p>
          <h1 className="mb-6 font-display text-3xl font-medium leading-tight sm:text-4xl md:text-5xl">
            Let's create something together
          </h1>
          <CommissionDetails st={st} showEmail />
        </div>
        <div className="fade-up-1">
          <CommissionForm />
        </div>
      </div>
    </section>
  );
}
