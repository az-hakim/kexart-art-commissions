import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Server-side Supabase client using only the publishable key, so RLS still applies.
 * The publishable key is sent as `apikey` without a bearer Authorization header (the
 * newer `sb_publishable_…` keys are opaque, not JWTs).
 */
export function serverPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** Absolute site origin used in emails and SEO output. */
export function siteUrl() {
  const raw = process.env["SITE_URL"] ?? process.env["VITE_SITE_URL"] ?? "";
  return raw.replace(/\/+$/, "");
}

/** Minimal RPC typing: generated types do not know the new database functions yet. */
export type RpcResult<T> = { data: T | null; error: { message: string } | null };
export function rpc<T>(
  sb: unknown,
  fn: string,
  args: Record<string, unknown>,
): PromiseLike<RpcResult<T>> {
  const client = sb as {
    rpc: (name: string, params?: Record<string, unknown>) => PromiseLike<RpcResult<T>>;
  };
  return client.rpc(fn, args);
}
