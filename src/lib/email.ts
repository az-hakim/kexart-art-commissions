/**
 * Transactional email.
 *
 * Uses Resend's REST API directly (no SDK). When `RESEND_API_KEY` or `EMAIL_FROM` is
 * missing the send is skipped and logged, so the site keeps working before the owner has
 * connected a provider — nothing silently fails from the visitor's point of view.
 */

const ENDPOINT = "https://api.resend.com/emails";

export function emailConfigured() {
  return Boolean(process.env["RESEND_API_KEY"] && process.env["EMAIL_FROM"]);
}

export type EmailResult = { ok: boolean; skipped?: boolean; error?: string };

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | undefined;
}): Promise<EmailResult> {
  const key = process.env["RESEND_API_KEY"];
  const from = process.env["EMAIL_FROM"];
  if (!key || !from) {
    console.warn("[email] skipped — RESEND_API_KEY and EMAIL_FROM must be set");
    return { ok: false, skipped: true };
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error("[email] provider rejected the message", res.status, await res.text());
      return { ok: false, error: `status ${res.status}` };
    }
    return { ok: true };
  } catch (error) {
    console.error("[email] send failed", error);
    return { ok: false, error: String(error) };
  }
}

export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

/** Plain, branded email shell. Inline styles only — email clients ignore stylesheets. */
export function emailShell(opts: { heading: string; body: string; footer?: string }) {
  return `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#f6f3ee;font-family:Georgia,'Times New Roman',serif;color:#231f1c">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e6ded3;border-radius:12px">
    <tr><td style="padding:32px">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#9a8b78">IsratArt Studio</p>
      <h1 style="margin:0 0 16px;font-size:24px;font-weight:500;line-height:1.3">${opts.heading}</h1>
      <div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#3d3730">
        ${opts.body}
      </div>
      <p style="margin:28px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#8a7d6d">
        ${opts.footer ?? "IsratArt Studio — portraits, abstracts and commissions."}
      </p>
    </td></tr>
  </table>
</body></html>`;
}
