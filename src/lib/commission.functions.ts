import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasAdminAccess } from "@/lib/auth/roles";
import { commissionInput, trackMessage, trackToken } from "@/lib/schemas/commission";
import { rpc, serverPublicClient, siteUrl } from "@/lib/supabase-server";
import { emailConfigured, emailShell, escapeHtml, sendEmail } from "@/lib/email";
import { verifyTurnstile } from "@/lib/turnstile";

export type TrackedMessage = { sender: "customer" | "artist"; body: string; created_at: string };
export type TrackedCommission = {
  name: string;
  inquiry_type: string;
  status: string;
  message: string;
  quoted_total: string;
  deposit_amount: string;
  eta: string;
  public_note: string;
  created_at: string;
  updated_at: string;
  messages: TrackedMessage[];
};

export const STATUS_LABELS: Record<string, string> = {
  new: "Being reviewed",
  in_discussion: "In discussion",
  accepted: "Accepted — waiting for deposit",
  in_progress: "In progress",
  completed: "Completed",
  declined: "Declined",
};

/** Turn a Postgres/RLS error into something a visitor can act on. */
function friendly(message: string) {
  if (/commissions are closed/i.test(message)) return "Commissions are closed right now.";
  if (/slots are taken/i.test(message)) return "All commission slots are full right now.";
  if (/too many submissions/i.test(message)) return "Please wait a moment before sending again.";
  return "Something went wrong sending your inquiry. Please try again.";
}

export type SubmitResult =
  /** `emailed` is false while the studio has no email provider connected. */
  { ok: true; link: string | null; emailed: boolean } | { ok: false; message: string };

export const submitCommission = createServerFn({ method: "POST" })
  .validator((input: unknown) => commissionInput.parse(input))
  .handler(async ({ data }): Promise<SubmitResult> => {
    // Honeypot hit: pretend it worked so the bot does not retry.
    if (data.website && data.website.trim() !== "") return { ok: true, link: null, emailed: false };

    // CAPTCHA. Skipped when the site has no Turnstile secret configured; otherwise a
    // missing, expired or rejected token stops the insert before it reaches the database.
    const captcha = await verifyTurnstile(data.turnstileToken);
    if (!captcha.ok) {
      return {
        ok: false as const,
        message: "Please complete the quick human check and send it again.",
      };
    }

    // Two UUIDs stripped of dashes: a 64-character token nobody can guess. It is
    // generated here rather than read back, because anonymous visitors may insert into
    // `commissions` but may never select from it.
    const token = `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "")}`;

    const sb = serverPublicClient();
    const { error } = await sb.from("commissions").insert({
      name: data.name,
      email: data.email,
      inquiry_type: data.inquiryType,
      message: data.message,
      artwork_id: data.artworkId ?? null,
      access_token: token,
    });

    if (error) {
      console.error("[commission] insert failed", error.message);
      return { ok: false as const, message: friendly(error.message) };
    }

    const origin = siteUrl();
    const link = origin ? `${origin}/track/${token}` : null;
    const studio = process.env["STUDIO_NOTIFY_EMAIL"] ?? process.env["CONTACT_EMAIL"] ?? "";

    let emailed = false;
    if (emailConfigured()) {
      const results = await Promise.allSettled([
        sendEmail({
          to: data.email,
          subject: "Your commission inquiry — IsratArt",
          replyTo: studio || undefined,
          html: emailShell({
            heading: "Thank you — your inquiry arrived",
            body: `<p>Hello ${escapeHtml(data.name.split(" ")[0] ?? "there")},</p>
              <p>Your ${escapeHtml(data.inquiryType.toLowerCase())} request is with me. I read every message myself and reply within 48 hours.</p>
              ${link ? `<p style="margin:24px 0"><a href="${link}" style="background:#231f1c;color:#fffdf9;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">Follow your commission</a></p><p style="font-size:13px;color:#8a7d6d">Keep this link — it is how you can follow progress and message me.</p>` : ""}
              <p style="margin-top:24px;padding-top:16px;border-top:1px solid #e6ded3;white-space:pre-line">${escapeHtml(data.message)}</p>`,
          }),
        }),
        studio
          ? sendEmail({
              to: studio,
              subject: `New commission inquiry — ${data.name}`,
              replyTo: data.email,
              html: emailShell({
                heading: "New commission inquiry",
                body: `<p><strong>${escapeHtml(data.name)}</strong> &lt;${escapeHtml(data.email)}&gt;</p>
                  <p style="color:#8a7d6d;font-size:13px">${escapeHtml(data.inquiryType)}</p>
                  <p style="white-space:pre-line">${escapeHtml(data.message)}</p>
                  ${link ? `<p><a href="${link}">Open the tracking link</a></p>` : ""}`,
              }),
            })
          : Promise.resolve({ ok: false, skipped: true }),
      ]);
      for (const r of results) {
        if (r.status === "rejected") console.error("[commission] email failed", r.reason);
      }
      const first = results[0];
      emailed = first?.status === "fulfilled" && first.value.ok === true;
    }

    // The form gets a relative path so it opens on whatever host the reader is
    // on, and is not stuck when no email provider is connected yet.
    return { ok: true, link: `/track/${token}`, emailed };
  });

export const getTrackedCommission = createServerFn({ method: "GET" })
  .validator((input: unknown) => trackToken.parse(input))
  .handler(async ({ data }): Promise<TrackedCommission | null> => {
    const sb = serverPublicClient();
    const { data: result, error } = await rpc<TrackedCommission>(sb, "get_commission_by_token", {
      _token: data.token,
    });
    if (error) {
      console.error("[track] lookup failed", error.message);
      return null;
    }
    return result;
  });

export const postTrackMessage = createServerFn({ method: "POST" })
  .validator((input: unknown) => trackMessage.parse(input))
  .handler(async ({ data }) => {
    const sb = serverPublicClient();
    const { error } = await rpc<void>(sb, "post_commission_message", {
      _token: data.token,
      _body: data.body,
    });
    if (error) return { ok: false as const, message: friendly(error.message) };
    return { ok: true as const };
  });

const updateInput = z.object({
  id: z.string().uuid(),
  note: z.string().trim().max(2000).optional(),
});

/**
 * Emails the customer a status/quote update with their tracking link. Admin-only; the
 * caller has already saved the change, this only notifies.
 */
export const emailCommissionUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateInput.parse(input))
  .handler(async ({ context, data }) => {
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!hasAdminAccess((roles ?? []).map((r) => r.role))) throw new Error("Forbidden");
    if (!emailConfigured()) return { ok: false as const, message: "Email is not configured yet." };

    const { data: row, error } = await context.supabase
      .from("commissions")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error || !row) return { ok: false as const, message: "Could not load the request." };

    const c = row as unknown as {
      name: string;
      email: string;
      status: string;
      quoted_total: string;
      deposit_amount: string;
      eta: string;
      public_note: string;
      access_token: string;
    };
    const link = siteUrl() ? `${siteUrl()}/track/${c.access_token}` : null;

    const result = await sendEmail({
      to: c.email,
      subject: `Your commission update — ${STATUS_LABELS[c.status] ?? c.status}`,
      html: emailShell({
        heading: `Update: ${STATUS_LABELS[c.status] ?? c.status}`,
        body: `<p>Hello ${escapeHtml(c.name.split(" ")[0] ?? "there")},</p>
          ${c.public_note ? `<p style="white-space:pre-line">${escapeHtml(c.public_note)}</p>` : ""}
          ${c.quoted_total ? `<p><strong>Quote:</strong> ${escapeHtml(c.quoted_total)}${c.deposit_amount ? ` · <strong>Deposit:</strong> ${escapeHtml(c.deposit_amount)}` : ""}</p>` : ""}
          ${c.eta ? `<p><strong>Estimated delivery:</strong> ${escapeHtml(c.eta)}</p>` : ""}
          ${link ? `<p style="margin:24px 0"><a href="${link}" style="background:#231f1c;color:#fffdf9;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">Open your commission</a></p>` : ""}`,
      }),
    });
    return result.ok
      ? { ok: true as const }
      : { ok: false as const, message: "The email provider rejected the message." };
  });
