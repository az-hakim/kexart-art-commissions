import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listAdminActivity, type AuditEntry } from "@/lib/audit.functions";

export const Route = createFileRoute("/_authenticated/admin/activity")({
  component: ActivityAdmin,
});

const ENTITY_LABELS: Record<string, string> = {
  artworks: "Artwork",
  artwork_images: "Artwork photo",
  commissions: "Commission request",
  commission_messages: "Message",
  site_settings: "Site content",
  testimonials: "Testimonial",
  newsletter_subscribers: "Newsletter",
  user_roles: "Team role",
};

const ACTION_LABELS: Record<AuditEntry["action"], string> = {
  insert: "added",
  update: "changed",
  delete: "deleted",
};

function short(value: unknown): string {
  if (value === null || value === undefined) return "empty";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

function summary(entry: AuditEntry): string {
  const changed = entry.changed ?? {};
  const keys = Object.keys(changed);
  if (!keys.length) return "";
  return keys
    .slice(0, 3)
    .map((key) => {
      const value = changed[key];
      if (value && typeof value === "object" && "from" in (value as object)) {
        const diff = value as { from: unknown; to: unknown };
        return `${key}: ${short(diff.from)} → ${short(diff.to)}`;
      }
      return `${key}: ${short(value)}`;
    })
    .join(" · ");
}

function ActivityAdmin() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-activity"],
    queryFn: () => listAdminActivity(),
  });

  const rows = data?.rows ?? [];

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-medium">Activity</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes made by studio accounts, newest first.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : error ? (
        <p className="rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          The activity log could not be loaded. Please refresh.
        </p>
      ) : data && data.available === false ? (
        <p className="rounded-lg border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
          The activity log is not installed on this database yet. Apply
          <code className="mx-1">supabase/migrations/20261130090000_admin_audit_log.sql</code>
          and reload.
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No activity recorded yet. Edits to requests, gallery, content, testimonials and team
          access will appear here.
        </p>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {rows.map((entry) => (
            <details key={entry.id} className="group px-5 py-3 text-sm">
              <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-foreground">
                  {ENTITY_LABELS[entry.entity] ?? entry.entity} {ACTION_LABELS[entry.action]}
                </span>
                <span className="text-muted-foreground">by {entry.actor_email ?? "an admin"}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {new Date(entry.created_at).toLocaleString()}
                </span>
              </summary>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <p className="break-all">
                  {ENTITY_LABELS[entry.entity] ?? entry.entity} id: {entry.entity_id ?? "—"}
                </p>
                {summary(entry) && <p className="break-words">{summary(entry)}</p>}
                <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-secondary/60 p-3 text-[11px] leading-relaxed">
                  {JSON.stringify(entry.changed ?? {}, null, 2)}
                </pre>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
