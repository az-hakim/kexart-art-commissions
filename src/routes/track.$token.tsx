import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  DEPOSIT_METHODS,
  getTrackedCommission,
  postTrackMessage,
  STATUS_LABELS,
  submitDeposit,
  type TrackedCommission,
} from "@/lib/commission.functions";

const steps = ["new", "in_discussion", "accepted", "deposit_review", "in_progress", "completed"];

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

      {!declined && <DepositStep token={token} data={data} />}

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

/** Deposit sits between "accepted" and "in progress"; the studio still confirms it. */
function DepositStep({ token, data }: { token: string; data: TrackedCommission }) {
  const qc = useQueryClient();
  const [method, setMethod] = useState<"bkash" | "nagad">("bkash");
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmed = Boolean(data.deposit_confirmed_at);
  const rejected =
    Boolean(data.deposit_rejected_at) &&
    (!data.deposit_submitted_at ||
      new Date(data.deposit_rejected_at!) >= new Date(data.deposit_submitted_at));
  const waiting = Boolean(data.deposit_submitted_at) && !rejected;

  if (confirmed) {
    return (
      <div className="mt-6 rounded-lg border border-border bg-card p-5 text-sm">
        <p className="eyebrow mb-2">Deposit confirmed</p>
        <p>
          Thank you — the {DEPOSIT_METHODS[data.deposit_method] ?? data.deposit_method} payment
          {data.deposit_reference ? ` (${data.deposit_reference})` : ""} is confirmed, so work has
          started.
        </p>
      </div>
    );
  }

  if (waiting) {
    return (
      <div className="mt-6 rounded-lg border border-border bg-card p-5 text-sm">
        <p className="eyebrow mb-2">Deposit sent — being checked</p>
        <p>
          {DEPOSIT_METHODS[data.deposit_method] ?? data.deposit_method} ·{" "}
          <span className="font-medium">{data.deposit_reference}</span>
        </p>
        {data.deposit_proof && (
          <p className="mt-2 whitespace-pre-line text-muted-foreground">{data.deposit_proof}</p>
        )}
        <p className="mt-2 text-muted-foreground">
          I'll confirm it shortly and the status above will change.
        </p>
      </div>
    );
  }

  // The form only makes sense once a quote has been accepted.
  if (data.status !== "accepted") return null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reference.trim()) return;
    setSending(true);
    setError(null);
    const result = await submitDeposit({ data: { token, method, reference, proof } });
    setSending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setReference("");
    setProof("");
    qc.invalidateQueries({ queryKey: ["track", token] });
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <p className="eyebrow mb-2">Send your deposit</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Send {data.deposit_amount ? `the ${data.deposit_amount} deposit` : "the deposit"} by bKash
          or Nagad, then add the transaction ID from the confirmation message.
        </p>
      </div>

      {rejected && (
        <p className="rounded-md border border-border bg-secondary/50 p-3 text-sm">
          The last reference wasn't matched to a payment. Please check the transaction ID and send
          it again.
        </p>
      )}

      <div className="flex gap-2">
        {(["bkash", "nagad"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMethod(m)}
            aria-pressed={method === m}
            className={
              method === m
                ? "rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-foreground"
                : "rounded-full border border-border px-5 py-2 text-sm transition-colors hover:border-accent"
            }
          >
            {DEPOSIT_METHODS[m]}
          </button>
        ))}
      </div>

      <label className="block space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
        Transaction ID
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          maxLength={60}
          required
          placeholder="e.g. 8N7A2K9Q1M"
          className="w-full rounded-md border border-input bg-transparent p-3 text-sm normal-case tracking-normal text-foreground focus:border-accent focus:outline-none"
        />
      </label>

      <label className="block space-y-1 text-xs uppercase tracking-wider text-muted-foreground">
        Proof{" "}
        <span className="normal-case tracking-normal">(optional — a screenshot link or note)</span>
        <textarea
          rows={2}
          value={proof}
          onChange={(e) => setProof(e.target.value)}
          maxLength={500}
          placeholder="A link to your screenshot, or the payer number you sent from"
          className="w-full rounded-md border border-input bg-transparent p-3 text-sm normal-case tracking-normal text-foreground focus:border-accent focus:outline-none"
        />
      </label>

      <div className="flex items-center justify-between gap-4">
        {error ? <p className="text-sm text-destructive">{error}</p> : <span />}
        <button
          disabled={sending || reference.trim().length < 4}
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send deposit details"}
        </button>
      </div>
    </form>
  );
}
