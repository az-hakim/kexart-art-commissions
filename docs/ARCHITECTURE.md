# Architecture

## Runtime shape

TanStack Start renders the site on the server (Nitro) and hydrates in the browser.
Routing is file-based under `src/routes/`; `src/routeTree.gen.ts` is generated and must
not be edited.

```
src/
  routes/
    index / gallery / work.$id / about / process / commission
    track.$token.tsx          customer tracking page (noindex, unguessable URL)
    sitemap[.]xml.ts          sitemap generated from live content
    robots[.]txt.ts           robots.txt with the sitemap reference
    api/client-error.ts       browser error sink (POST, throttled in the database)
    auth.tsx                  studio sign-in
    _authenticated/           server-guarded admin shell (admin*)
  components/                 ArtworkCard, SiteHeader/Footer, CommissionForm, Newsletter, Turnstile, ui/
  lib/
    auth/roles.ts             pure role helpers (unit tested)
    orders/                   pure state machine + pricing (unit tested)
    schemas/                  zod schemas shared by forms and server functions
    admin.functions.ts        server-verified admin session
    audit.functions.ts        admin-only activity log reader
    commission.functions.ts   submit / track / message / email-update server functions
    turnstile.ts              server-side CAPTCHA verification (optional)
    site.functions.ts         public data loader used by route loaders
    email.ts                  Resend REST client + plain HTML templates (no SDK)
    report-error.ts           client-side error reporter
    supabase-server.ts        publishable-key server client, siteUrl(), rpc() typing
    brand.ts                  brand strings (single source in code)
    slug.ts                   pure slug helpers (unit tested)
    images.ts                 storage path -> /img/* URL
    upload.ts                 artwork upload/remove helpers
  integrations/supabase/      generated client, auth middleware, types
scripts/grant-admin.ts        one-off role grant, run with a secret key on a laptop
supabase/migrations/          schema, RLS, storage policies, insert guards
```

### Data loading

Every public page calls `siteQuery` (`src/lib/site.functions.ts`), a `createServerFn`
that reads `site_settings`, `artworks`, `artwork_images` and visible `testimonials` with
the publishable key and no session. Route loaders prime the TanStack Query cache, and
`setupRouterSsrQueryIntegration` in `src/router.tsx` dehydrates it into the HTML, so the
first client render agrees with the server one.

This single query is deliberate: the site is small and the tables are tiny. When the
gallery grows, split it into per-domain query options (`src/lib/api/artworks.ts`, …) and
paginate rather than widening this loader.

### Auth and roles

Supabase Auth with email + password. **Accounts are invite-only:** there is no signup
form, the owner creates the account in Supabase → Authentication → Users, and the Team
page (`grant_admin_by_email`) gives it studio access. `scripts/grant-admin.ts` does the
same from a laptop with a secret key that never enters the app.

The generated `attachSupabaseAuth` middleware (`src/start.ts`) attaches the bearer token
to server-function RPCs; `requireSupabaseAuth` validates it server-side.

Admin routes live under `_authenticated`, whose `beforeLoad` calls `getAdminSession()`
(`src/lib/admin.functions.ts`) — a server function that reads the caller's `user_roles`
rows under RLS. No session → `/auth`; a session without a staff role →
`/auth?denied=no-access`. The browser cannot influence the answer.

Authorisation itself is in the database: `public.user_roles` stores roles, and
`public.is_admin()` (admin **or** super_admin) appears in every studio policy. Hiding a
button is never the control.

**First run:** with exactly one account and no admin, `/auth` offers a one-time "make this
the studio admin" action backed by `claim_first_admin()`. Once any admin exists the
function returns `false` and cannot promote anyone.

**Password change:** `/admin/team` re-authenticates with
`supabase.auth.signInWithPassword` (so the current password is checked by Supabase, not by
the browser) and then calls `supabase.auth.updateUser({ password })`. Validation lives in
`src/lib/schemas/account.ts`.

### Commissions

```
CommissionForm (client)
  -> submitCommission server function (zod validated, honeypot checked,
     Turnstile token verified when TURNSTILE_SECRET_KEY is set)
  -> generates a 64-char access_token client-side-of-the-server
  -> supabase.from("commissions").insert(...)
       guard_commission_insert (before insert):
         commissions_open? max active requests? per-IP / per-email throttle?
  -> sendEmail() x2 (customer confirmation + tracking link, studio alert)
  -> /admin request inbox · customer follows it at /track/<token>
```

Anonymous visitors may insert into `commissions` but may never select from it, so the
token is generated before the insert instead of being read back. The customer-facing read
path is two security-definer RPCs:

| RPC                                    | Access | Exposes                                                      |
| -------------------------------------- | ------ | ------------------------------------------------------------ |
| `get_commission_by_token(_token)`      | anon   | name, type, status, brief, quote, ETA, public note, messages |
| `post_commission_message(_token,body)` | anon   | appends a `customer` message, throttled per IP               |

`admin_notes`, the customer's email and every other row stay hidden. Admin replies and
status/quote edits go through RLS-protected table access, and **Email update** sends the
customer a notification through `sendEmail()`.

Slots and abuse rules are enforced by `before insert` triggers, not by the UI: a stale or
hand-crafted request cannot bypass them (see `docs/DATA_MODEL.md`).

### Email

`src/lib/email.ts` posts to Resend's REST API with `process.env.RESEND_API_KEY` and
`EMAIL_FROM`; there is no SDK. Both variables are server-only — never `VITE_`-prefixed.
When either is missing `sendEmail()` logs a skip and returns `{ skipped: true }`, so every
page keeps working before a domain is verified. Templates are inline-styled tables built
by `emailShell()`; all user text is escaped by `escapeHtml()` first.

### CAPTCHA

`src/components/Turnstile.tsx` renders the Cloudflare widget only when
`VITE_TURNSTILE_SITE_KEY` is present, loads the script once with explicit rendering, and
reports its token to the form. `src/lib/turnstile.ts` verifies that token server-side
against `TURNSTILE_SECRET_KEY`. With no secret the check is skipped entirely; with one it
fails closed (provider error or rejected token blocks the inquiry). The per-IP throttles
in Postgres stay in place as the backstop.

### Admin activity log

`admin_audit_log` is written by `public.log_admin_change()`, an `after insert or update or
delete` trigger on `artworks`, `artwork_images`, `commissions`, `commission_messages`,
`site_settings`, `testimonials`, `newsletter_subscribers` and `user_roles`. The trigger is
security definer and only records rows when the caller is signed in as staff, so customer
and anonymous writes never enter it. `updated_at`-only saves produce no row, the
`access_token` is stripped, and long text is truncated to 300 characters.

`/admin/activity` reads it through `listAdminActivity()` (`src/lib/audit.functions.ts`),
which re-checks the role and returns `available: false` if the migration has not been
applied to the database yet. Clients have no write grant: RLS allows admins `select` only.

### Error reporting and analytics

`reportClientError()` (`src/lib/report-error.ts`) is called from the root error boundary
and from `window` `error`/`unhandledrejection` listeners. It `sendBeacon`s a small JSON
body to `/api/client-error`, which inserts into `error_logs` with the publishable key;
`guard_error_insert` throttles 20 reports per IP per 10 minutes. Admins can select the
table under RLS, but there is no CMS screen for it yet — query it in the Supabase
dashboard.

`@vercel/analytics` is mounted in `__root.tsx`; it is a no-op in development and reports
to Vercel Web Analytics in production when that feature is enabled for the project.

### Images

Uploads go to the public `artworks` bucket. `uploadImage()` writes
`<uuid>.<ext>` and the row stores that path. `imageSrc()` turns a path into
`/img/<path>`, which streams the object from storage through a server route with an
immutable cache header. Seed images live in `/public/artworks` and `/src/assets` and are
referenced with a leading `/` or an imported URL, which `imageSrc()` passes through.

### SEO

Absolute URLs come from `SITE_URL` (server) and `VITE_SITE_URL` (client), both trimmed by
`siteUrl()`. `/sitemap.xml` and `/robots.txt` are route handlers built from published
content, not static files. Public pages set canonical links, OG/Twitter tags and JSON-LD
(`Person` on the home page, `VisualArtwork` on artwork pages).

### Styling

Tailwind CSS v4 with design tokens defined in `src/styles.css` (`--primary`, `--accent`,
`--muted-foreground`, …). Use tokens, never raw colours. `font-display` is Fraunces,
body text is Inter, loaded from Google Fonts in `__root.tsx`.

## Conventions that matter

- Server-only code in `*.server.ts` or inside `createServerFn` handlers — route files and
  `*.functions.ts` ship to the browser.
- Money as integer minor units + currency; format with `formatMoney()` from
  `src/lib/orders/pricing.ts`. Free-text quote fields on a live commission are the one
  exception: the studio types what the customer should read.
- Dates as UTC `timestamptz`, formatted with `date-fns` or `Intl`.
- Zod validates every form and server-function input (`src/lib/schemas/`), shared with the
  browser where the same rules make a better error message.
