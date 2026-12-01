import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Newsletter({ text }: { text?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // Honeypot: bots fill hidden fields, people never see them.
    if (String(form.get("website") ?? "").trim() !== "") {
      setState("done");
      return;
    }
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 255);
    if (!email) return;
    setState("sending");
    const { error } = await supabase.from("newsletter_subscribers").insert({ email });
    // A duplicate email means they're already on the list — treat as success.
    setState(error && error.code !== "23505" ? "error" : "done");
  }

  return (
    <section className="border-t border-border bg-secondary/40">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-5 py-12 sm:px-6 md:grid-cols-2 md:px-8 md:py-14">
        <div>
          <p className="eyebrow mb-3">Studio letter</p>
          <p className="font-display text-xl leading-snug sm:text-2xl">
            {text || "Stay in touch with new work."}
          </p>
        </div>
        {state === "done" ? (
          <p className="text-sm text-muted-foreground">Thank you — you're on the list.</p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label htmlFor="nl-website">Website</label>
              <input id="nl-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              aria-label="Email address"
              autoComplete="email"
              inputMode="email"
              className="min-h-11 flex-1 border-b border-input bg-transparent pb-2 text-base focus:border-accent focus:outline-none md:text-sm"
            />
            <button
              disabled={state === "sending"}
              className="min-h-11 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-60"
            >
              {state === "sending" ? "..." : "Subscribe"}
            </button>
            {state === "error" && <p className="text-xs text-destructive">Try again.</p>}
          </form>
        )}
      </div>
    </section>
  );
}
