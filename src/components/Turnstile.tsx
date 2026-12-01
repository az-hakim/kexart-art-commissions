import { useEffect, useRef } from "react";

/** Public Turnstile site key. Absent in development or before the widget is set up. */
const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] as string | undefined;

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

function turnstileApi(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

/**
 * Renders the Cloudflare Turnstile widget and reports its token.
 *
 * The script is loaded once with explicit rendering so the widget can sit inside the form
 * rather than replacing a `.cf-turnstile` div. Nothing renders when no site key is set,
 * which keeps local development identical to today.
 */
export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!SITE_KEY || !holder.current) return;
    let cancelled = false;

    function mount() {
      if (cancelled || widget.current || !holder.current) return;
      const api = turnstileApi();
      if (!api) return;
      widget.current = api.render(holder.current, {
        sitekey: SITE_KEY,
        theme: "light",
        callback: (token: string) => onTokenRef.current(token),
        "expired-callback": () => onTokenRef.current(""),
        "error-callback": () => onTokenRef.current(""),
      });
    }

    const existing = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
    if (turnstileApi()) mount();
    else if (existing) existing.addEventListener("load", mount);
    else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.dataset["turnstile"] = "true";
      script.addEventListener("load", mount);
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      const api = turnstileApi();
      if (widget.current && api) api.remove(widget.current);
      widget.current = null;
    };
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={holder} className="min-h-[65px]" />;
}
