import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { getTrackedCommission, postTrackMessage, STATUS_LABELS } from "@/lib/commission.functions";

const steps = ["new", "in_discussion", "accepted", "in_progress", "completed"];

export const Route = createFileRoute("/track/$token")({
  head: () => ({
    meta: [
      { title: "Your commission — IsratArt" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "Follow the progress of your commission." },
    ],
  }),
  component: TrackPage,
});

function TrackPage() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["track", token],
    queryFn: () => getTrackedCommission({ data: { token } }),
  });
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError(null);
    const result = await postTrackMessage({ data: { token, body } });
    setSending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setBody("");
    qc.invalidateQueries({ queryKey: ["track", token] });
  }

  if (isLoading) {
    return (
      <p className="py-32 text-center text-sm text-muted-foreground">Loading your commission…</p>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-6 py-32 text-center">
        <h1 className="font-display text-3xl">This link isn't valid</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Check the link in your confirmation email, or write to the studio and I'll resend it.
        </p>
      </div>
    );
  }

  const declined = data.status === "declined";
  const currentStep = steps.indexOf(data.status);
  const quote = data.quoted_total || data.deposit_amount || data.eta;

  return (
    <section className="mx-auto max-w-3xl px-6 py-16 md:px-8">
      <p className="eyebrow mb-3">Your commission</p>
      <h1 className="font-display text-4xl font-medium">
        {STATUS_LABELS[data.status] ?? data.status}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {data.inquiry_type} · requested {new Date(data.created_at).toLocaleDateString()}
      </p>

      {declined ? (
        <p className="mt-8 rounded-lg border border-border bg-secondary/40 p-5 text-sm">
          This request wasn't taken on. {data.public_note}
        </p>
      ) : (
        <ol className="mt-10 space-y-4">
          {steps.map((s, i) => {
            const done = currentStep >= i;
            return (
              <li key={s} className="flex items-start gap-4">
                <span
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${done ? "bg-accent" : "bg-foreground/15"}`}
                />
                <span className={done ? "text-sm font-medium" : "text-sm text-muted-foreground"}>
                  {STATUS_LABELS[s] ?? s}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {quote && (
        <div className="mt-10 rounded-lg border border-border bg-card p-5">
          <p className="eyebrow mb-3">Quote</p>
          <dl className="space-y-2 text-sm">
            {data.quoted_total && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Total</dt>
                <dd>{data.quoted_total}</dd>
              </div>
            )}
            {data.deposit_amount && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Deposit</dt>
                <dd>{data.deposit_amount}</dd>
              </div>
            )}
            {data.eta && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd>{data.eta}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {data.public_note && !declined && (
        <div className="mt-6 whitespace-pre-line rounded-lg border border-border bg-secondary/40 p-5 text-sm leading-relaxed">
          {data.public_note}
        </div>
      )}

      <div className="mt-12">
        <h2 className="font-display text-2xl font-medium">Messages</h2>
        <div className="mt-4 space-y-3">
          {data.messages.length === 0 && (
            <p className="text-sm text-muted-foreground">No messages yet.</p>
          )}
          {data.messages.map((m, i) => (
            <div
              key={i}
              className={
                m.sender === "artist"
                  ? "rounded-lg bg-secondary/60 p-4 text-sm"
                  : "rounded-lg border border-border p-4 text-sm"
              }
            >
              <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">
                {m.sender === "artist" ? "Israt" : "You"} ·{" "}
                {new Date(m.created_at).toLocaleString()}
              </p>
              <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
            </div>
          ))}
        </div>

        {!declined && data.status !== "completed" && (
          <form onSubmit={send} className="mt-6 space-y-3">
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={4000}
              placeholder="Ask a question or send an update…"
              className="w-full rounded-md border border-input bg-transparent p-3 text-sm focus:border-accent focus:outline-none"
            />
            <div className="flex items-center justify-between gap-4">
              {error ? <p className="text-sm text-destructive">{error}</p> : <span />}
              <button
                disabled={sending || !body.trim()}
                className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary disabled:opacity-60"
              >
                {sending ? "Sending…" : "Send message"}
              </button>
            </div>
          </form>
        )}
      </div>

      <p className="mt-12 text-xs text-muted-foreground">
        This page is private to your link — please don't share it.
      </p>
    </section>
  );
}
