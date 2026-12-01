/**
 * Cloudflare Turnstile verification (server only).
 *
 * The site key is public (`VITE_TURNSTILE_SITE_KEY`); the secret never leaves the server.
 * When no secret is configured the check is skipped so local development and a fresh
 * deployment keep working — the database insert guards are still in place. Once
 * `TURNSTILE_SECRET_KEY` is set, a missing or failed token blocks the submission:
 * verification fails closed, including on a provider error, because silently accepting
 * every submission is what the CAPTCHA exists to prevent.
 */

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileConfigured() {
  return Boolean(process.env["TURNSTILE_SECRET_KEY"]);
}

export type TurnstileResult = { ok: true; skipped?: boolean } | { ok: false };

export async function verifyTurnstile(token: string | undefined): Promise<TurnstileResult> {
  const secret = process.env["TURNSTILE_SECRET_KEY"];
  if (!secret) return { ok: true, skipped: true };
  if (!token || token.trim() === "") return { ok: false };

  try {
    const body = new URLSearchParams({ secret, response: token });
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded" },
    });
    if (!res.ok) {
      console.error("[turnstile] verify failed with status", res.status);
      return { ok: false };
    }
    const json = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (json.success !== true) {
      console.warn("[turnstile] rejected", json["error-codes"] ?? []);
      return { ok: false };
    }
    return { ok: true };
  } catch (error) {
    console.error("[turnstile] verify threw", error);
    return { ok: false };
  }
}
