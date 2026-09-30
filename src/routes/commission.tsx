import { createFileRoute } from "@tanstack/react-router";
import { CommissionForm } from "@/components/CommissionForm";

export const Route = createFileRoute("/commission")({
  head: () => ({
    meta: [
      { title: "Commission a Piece — IsratArt" },
      {
        name: "description",
        content:
          "Request a custom painting from Israt Rahman — portraits, abstract pieces, and custom works. Response within 48 hours.",
      },
      { property: "og:title", content: "Commission a Piece — IsratArt" },
      {
        property: "og:description",
        content:
          "Request a custom painting from Israt Rahman — portraits, abstract pieces, and custom works.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommissionPage,
});

function CommissionPage() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 md:px-8">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
        <div className="fade-up">
          <p className="eyebrow mb-4">Commissions</p>
          <h1 className="mb-6 font-display text-4xl font-medium leading-tight md:text-5xl">
            Let's create something together
          </h1>
          <p className="mb-8 leading-relaxed text-muted-foreground">
            I accept commissions for portraits, abstract pieces, and custom
            works. Tell me about your project and I'll respond within 48 hours.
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
            <p>
              Direct email:{" "}
              <a
                href="mailto:studio@isratart.com"
                className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
              >
                studio@isratart.com
              </a>
            </p>
          </div>
        </div>
        <div className="fade-up-1">
          <CommissionForm />
        </div>
      </div>
    </section>
  );
}
