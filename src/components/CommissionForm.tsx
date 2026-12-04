import { useState, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { siteQuery, defaultSettings } from "@/lib/site.functions";
import { submitCommission } from "@/lib/commission.functions";
import { Turnstile } from "@/components/Turnstile";

/** Mirrors the widget: a CAPTCHA is required only when a site key is configured. */
const captchaRequired = Boolean(import.meta.env["VITE_TURNSTILE_SITE_KEY"]);

const baseInquiryTypes = ["Portrait", "Abstract", "Custom Size", "General Inquiry"];

export function CommissionForm({
  artworkId,
  defaultType,
  placeholder,
}: { artworkId?: string; defaultType?: string; placeholder?: string } = {}) {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const [submitted, setSubmitted] = useState<{ link: string | null; emailed: boolean } | null>(
    null,
  );
  // Work pages pass a purchase/custom type that isn't one of the standard pills;
  // keep it selectable so those inquiries still read correctly.
  const inquiryTypes =
    defaultType && !baseInquiryTypes.includes(defaultType)
      ? [defaultType, ...baseInquiryTypes]
      : baseInquiryTypes;
  const [inquiryType, setInquiryType] = useState(defaultType ?? "Portrait");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSending(true);
    setError(null);
    try {
      const result = await submitCommission({
        data: {
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          inquiryType,
          message: String(f.get("message") ?? ""),
          artworkId: artworkId ?? null,
          website: String(f.get("website") ?? ""),
          turnstileToken: captchaToken,
        },
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSubmitted({ link: result.link, emailed: result.emailed });
    } catch {
      setError("Something went wrong sending your inquiry. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (st.commissions_open === false) {
    return (
      <div className="fade-up rounded-lg border border-border bg-secondary/40 p-8">
        <p className="font-display text-2xl font-medium">Commissions are closed</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {st.waitlist_text || "I'm not taking new commissions at the moment."}
        </p>
        <a
          href={`mailto:${st.contact_email}`}
          className="mt-6 inline-block rounded-full bg-accent px-6 py-3 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary"
        >
          Email the studio
        </a>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="fade-up rounded-lg border border-border bg-secondary/40 p-10 text-center">
        <p className="font-display text-2xl font-medium">Thank you!</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your inquiry has been received. I'll get back to you within 48 hours to discuss your piece
          {submitted.emailed
            ? " — a copy is in your inbox with a link to follow it."
            : ". Keep the link below to follow your commission."}
        </p>
        {submitted.link && (
          <a
            href={submitted.link}
            className="mt-6 inline-block rounded-full bg-accent px-6 py-3 text-sm font-medium text-accent-foreground transition-colors hover:bg-primary"
          >
            Follow your commission
          </a>
        )}
        <button
          onClick={() => setSubmitted(null)}
          className="mt-6 block w-full text-xs uppercase tracking-wider text-accent underline underline-offset-4 hover:text-foreground"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {/* Honeypot — hidden from people, filled by bots. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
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
          maxLength={120}
          autoComplete="name"
          placeholder="Your full name"
          className="min-h-11 w-full border-b border-input bg-transparent pb-2 text-base transition-colors focus:border-accent focus:outline-none md:text-sm"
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
          maxLength={255}
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          className="min-h-11 w-full border-b border-input bg-transparent pb-2 text-base transition-colors focus:border-accent focus:outline-none md:text-sm"
        />
      </div>
      <fieldset>
        <legend className="mb-2.5 block text-xs uppercase tracking-wider text-muted-foreground">
          Inquiry Type
        </legend>
        <div className="flex flex-wrap gap-2">
          {inquiryTypes.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={inquiryType === t}
              onClick={() => setInquiryType(t)}
              className={
                inquiryType === t
                  ? "min-h-10 rounded-full bg-primary px-4 py-2.5 text-xs uppercase tracking-wider text-primary-foreground"
                  : "min-h-10 rounded-full border border-foreground/15 px-4 py-2.5 text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
              }
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>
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
          rows={4}
          required
          minLength={10}
          maxLength={5000}
          placeholder={placeholder ?? "Describe your vision, dimensions, and budget..."}
          className="w-full resize-none border-b border-input bg-transparent pb-2 text-base transition-colors focus:border-accent focus:outline-none md:text-sm"
        />
      </div>
      <Turnstile onToken={setCaptchaToken} />
      <button
        type="submit"
        disabled={sending || (captchaRequired && captchaToken === "")}
        className="min-h-12 w-full rounded-full bg-accent px-6 py-3.5 text-base font-medium text-accent-foreground transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60 md:text-sm"
      >
        {sending ? "Sending..." : "Send Inquiry"}
      </button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        I reply to every inquiry within 48 hours.
      </p>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
