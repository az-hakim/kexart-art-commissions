import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Newsletter({ text }: { text?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "")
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
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-6 py-14 md:grid-cols-2 md:px-8">
        <div>
          <p className="eyebrow mb-3">Studio letter</p>
          <p className="font-display text-2xl leading-snug">
            {text || "Stay in touch with new work."}
          </p>
        </div>
        {state === "done" ? (
          <p className="text-sm text-muted-foreground">Thank you — you're on the list.</p>
        ) : (
          <form onSubmit={submit} className="flex gap-3">
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              aria-label="Email address"
              className="flex-1 border-b border-input bg-transparent pb-2 text-sm focus:border-accent focus:outline-none"
            />
            <button
              disabled={state === "sending"}
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-60"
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
