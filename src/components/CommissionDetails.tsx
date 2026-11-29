import type { SiteSettings } from "@/lib/site.functions";

type S = Pick<
  SiteSettings,
  "commission_intro" | "availability" | "turnaround" | "starting_price" | "contact_email"
>;

export function CommissionDetails({ st, showEmail }: { st: S; showEmail?: boolean }) {
  const rows = [
    ["Availability", st.availability],
    ["Typical turnaround", st.turnaround],
    ["Starting from", st.starting_price],
  ].filter(([, v]) => v);
  return (
    <>
      <p className="mb-8 whitespace-pre-line leading-relaxed text-muted-foreground">
        {st.commission_intro}
      </p>
      <div className="space-y-4 text-sm text-muted-foreground">
        {rows.map(([k, v]) => (
          <p key={k}>
            {k}: <span className="font-medium text-foreground">{v}</span>
          </p>
        ))}
        {showEmail && st.contact_email && (
          <p>
            Direct email:{" "}
            <a
              href={`mailto:${st.contact_email}`}
              className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
            >
              {st.contact_email}
            </a>
          </p>
        )}
      </div>
    </>
  );
}
