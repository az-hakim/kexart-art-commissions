import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

const inquiryTypes = [
  "Purchase Inquiry",
  "Portrait Commission",
  "Abstract Piece",
  "Custom Work",
  "General Inquiry",
];

export function CommissionForm({
  artworkId,
  defaultType,
  placeholder,
}: { artworkId?: string; defaultType?: string; placeholder?: string } = {}) {
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSending(true);
    setError(null);
    const { error } = await supabase.from("commissions").insert({
      name: String(f.get("name") ?? "")
        .trim()
        .slice(0, 120),
      email: String(f.get("email") ?? "")
        .trim()
        .slice(0, 255),
      inquiry_type: String(f.get("type") ?? "General Inquiry").slice(0, 60),
      message: String(f.get("message") ?? "")
        .trim()
        .slice(0, 5000),
      artwork_id: artworkId ?? null,
    });
    setSending(false);
    if (error) {
      setError("Something went wrong sending your inquiry. Please try again.");
      return;
    }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="fade-up rounded-lg border border-border bg-secondary/40 p-10 text-center">
        <p className="font-display text-2xl font-medium">Thank you!</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your inquiry has been received. I'll get back to you within 48 hours to discuss your
          piece.
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="mt-6 text-xs uppercase tracking-wider text-accent underline underline-offset-4 hover:text-foreground"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div>
        <label
          htmlFor="name"
          className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground"
        >
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Your full name"
          className="w-full border-b border-input bg-transparent pb-2 text-sm transition-colors focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="w-full border-b border-input bg-transparent pb-2 text-sm transition-colors focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label
          htmlFor="type"
          className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground"
        >
          Inquiry Type
        </label>
        <select
          id="type"
          name="type"
          defaultValue={defaultType ?? "Portrait Commission"}
          className="w-full border-b border-input bg-transparent pb-2 text-sm text-muted-foreground transition-colors focus:border-accent focus:outline-none"
        >
          {inquiryTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="message"
          className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground"
        >
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          required
          placeholder={placeholder ?? "Describe your vision, dimensions, and budget..."}
          className="w-full resize-none border-b border-input bg-transparent pb-2 text-sm transition-colors focus:border-accent focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={sending}
        className="w-full rounded-full bg-accent py-3.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary"
      >
        {sending ? "Sending..." : "Send Inquiry"}
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
