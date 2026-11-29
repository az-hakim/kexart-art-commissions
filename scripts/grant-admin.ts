#!/usr/bin/env bun
/**
 * Grant (or confirm) studio admin for an existing account.
 *
 *   SUPABASE_URL=https://<ref>.supabase.co \
 *   SUPABASE_SECRET_KEY=sb_secret_… \
 *   bun run grant-admin someone@example.com
 *
 * The secret key is used only by this script, on your machine. It must never be added to
 * the app's environment or committed. Accounts are created in the Supabase dashboard
 * (Authentication → Users → Add user); this script only grants the role afterwards.
 */
const [, , emailArg] = process.argv;
const email = emailArg?.trim().toLowerCase();
const url = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
const key = process.env["SUPABASE_SECRET_KEY"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"];

if (!email || !email.includes("@")) {
  console.error("Usage: bun run grant-admin <email>");
  process.exit(1);
}
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in the environment first.");
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json" };

async function findUser() {
  for (let page = 1; page <= 10; page++) {
    const res = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=200`, { headers });
    if (!res.ok) throw new Error(`auth admin lookup failed: ${res.status} ${await res.text()}`);
    const payload = (await res.json()) as { users?: { id: string; email?: string }[] };
    const users = payload.users ?? [];
    const match = users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (match) return match;
    if (users.length < 200) return null;
  }
  return null;
}

const user = await findUser();
if (!user) {
  console.error(`No account with ${email}. Create it in Supabase → Authentication → Users first.`);
  process.exit(1);
}

const res = await fetch(`${url}/rest/v1/user_roles`, {
  method: "POST",
  headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
  body: JSON.stringify({ user_id: user.id, role: "admin" }),
});

if (!res.ok) {
  console.error(`Could not grant admin: ${res.status} ${await res.text()}`);
  process.exit(1);
}

console.log(`✓ ${email} is now a studio admin (user ${user.id}).`);
console.log("  Sign in at /auth — the CMS is at /admin.");
