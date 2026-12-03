# IsratArt — Israt Jahan's Art Showcase & Commissions

Portfolio and commission site for the painter **Israt Jahan**, branded **IsratArt**.
Visitors browse the gallery, read about the artist, and send a commission inquiry; Israt
manages the gallery, site copy, testimonials, newsletter list and incoming requests from
a custom admin at `/admin`.

The brand is settled (see [`docs/DECISIONS.md`](docs/DECISIONS.md)); `isratart.com` has
not been registered or pointed at Vercel yet. Copy strings live in the `site_settings`
table and `src/lib/brand.ts`, so the name can change without touching components.

## Stack

| Concern   | Tech                                                               |
| --------- | ------------------------------------------------------------------ |
| Framework | TanStack Start (SSR) + TanStack Router (file-based routes)         |
| UI        | React 19, Tailwind CSS v4, shadcn/ui (Radix), lucide-react, sonner |
| Data      | Supabase (Postgres, Auth, Storage), cached with TanStack Query     |
| Tooling   | Bun, Vite, ESLint, Prettier, TypeScript, Vitest                    |

## Setup

```bash
bun install
cp .env.example .env    # then fill in your Supabase public values
bun run dev             # starts the Vite dev server
```

### Environment variables

Only **public** values belong in `.env`:

| Variable                                                     | Purpose                                    |
| ------------------------------------------------------------ | ------------------------------------------ |
| `SUPABASE_URL` / `VITE_SUPABASE_URL`                         | Supabase project URL                       |
| `SITE_URL` / `VITE_SITE_URL`                                 | Public origin (emails, canonical, sitemap) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `STUDIO_NOTIFY_EMAIL`        | Transactional email (optional)             |
| `VITE_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`            | CAPTCHA on the inquiry form (optional)     |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key                     |
| `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID`           | Project ref, used by tooling               |

`SUPABASE_SERVICE_ROLE_KEY` is **server-only**. Set it in the hosting environment,
never in git and never with a `VITE_` prefix — anything `VITE_`-prefixed is shipped to
the browser. See the security rules in `AGENTS.md` §0.

### Database

Migrations live in `supabase/migrations/` and are applied in filename order. Never edit
an applied migration; add a new timestamped one.

```bash
supabase db push          # apply pending migrations to the linked project
```

RLS is enabled on every table. Roles live in `user_roles`, checked through
`public.has_role(auth.uid(), 'admin')`.

## Scripts

| Command             | What it does                        |
| ------------------- | ----------------------------------- |
| `bun run dev`       | Vite dev server with SSR            |
| `bun run build`     | Production build (Nitro)            |
| `bun run lint`      | ESLint                              |
| `bun run typecheck` | `tsc --noEmit`                      |
| `bun run test`      | Vitest unit tests (pure logic only) |
| `bun run format`    | Prettier                            |

## Routes

| Route                         | Purpose                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| `/`                           | Hero, selected works, process, testimonials, inquiry form                  |
| `/gallery`                    | All published works, filter by category                                    |
| `/work/$id`                   | Artwork detail, extra photos, inquiry pre-filled for that piece            |
| `/about`                      | Artist story, portrait, quote                                              |
| `/process`                    | How a commission works                                                     |
| `/commission`                 | Offer details + inquiry form                                               |
| `/track/$token`               | Customer commission tracking, quote and messages (no account, `noindex`)   |
| `/auth`                       | Admin sign-in                                                              |
| `/admin`                      | Admin shell (requests, gallery, testimonials, newsletter, site copy, team) |
| `/sitemap.xml`, `/robots.txt` | Generated from published content                                           |

## How the CMS works

1. **Invite the account first.** Studio accounts are invite-only: create/invite the
   address from Supabase → Authentication → Users, then add that email on the **Team**
   page to give it access. There is no signup form on the site.
2. Sign in at `/auth`. On a fresh project with exactly one account, the sign-in page
   offers a one-time "make this the studio admin" action; after that it is disabled.
3. Non-admins are refused: `/admin` redirects to `/auth?denied=no-access`.
4. **Requests** — incoming inquiries with status, quote/deposit/ETA, public note, private
   notes, a two-way message thread, a copyable tracking link and an **Email update** action.
   The customer adds their bKash/Nagad transaction ID (and an optional proof note) from
   their tracking page; **Confirm deposit** in `/admin` marks the money as received.
5. **Gallery** — add/edit artworks, drag cards to reorder, extra photos per piece.
   Uploaded images go to the public `artworks` bucket and are served through `/img/*`.
6. **Site content** — every headline, bio paragraph, stat, process step and social link.
7. **Testimonials** — write, reorder, show/hide.
8. **Newsletter** — subscriber list with CSV export.
9. **Team** — add or remove studio admins, and change the password of the account you are
   signed in as (current password required; the change is made by Supabase Auth).
10. **Activity** — an append-only log of what studio accounts changed (requests, gallery,
    content, testimonials, newsletter, team roles), with the old and new values.
    Anonymous and customer traffic is never logged.

Roles live in `user_roles` (`admin`, `super_admin`, `customer`) and every studio policy
checks `public.is_admin()`. See `docs/ARCHITECTURE.md` for the guard.

## Deploy

The app is a plain Vite + TanStack Start build; Nitro emits the server output. `bun run
build` and `bun run lint` must pass before pushing to `main`. Never force-push, rebase or
amend pushed commits (see `AGENTS.md` §0).

### Vercel

Production lives at <https://kexart-art-commissions.vercel.app> (project
`tlessnoobs-projects/kexart-art-commissions`). The GitHub repo and the Vercel project keep
that slug — only the package name and the site's brand were renamed to `isratart`.

- `vite.config.ts` switches Nitro to the `vercel` preset when `VERCEL` is set, which is what
  makes the build emit `.vercel/output`. Vercel sets it for its own builds.
- These Production variables must exist in Vercel or the app renders without data:
  `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (read at runtime), `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_PUBLISHABLE_KEY` (inlined at build time — a change needs a rebuild),
  `SITE_URL`, `VITE_SITE_URL` and `STUDIO_NOTIFY_EMAIL`. Copy them **without** the
  surrounding quotes used in `.env`. `RESEND_API_KEY` and `EMAIL_FROM` are optional until
  email is connected; adding them also needs a redeploy because they are read at runtime.
- Data lives on the Supabase project `kluuaiphdxntelojlese`
  (`https://kluuaiphdxntelojlese.supabase.co`). That project is **shared with another app**:
  only the objects created by `supabase/migrations` and the `artworks` storage bucket belong
  to this site. Never drop, rewrite or reset its other schemas or tables.
- Only public values may reach the browser (URL + publishable key). `service_role` / secret
  keys exist for server-side jobs only and must never be committed or bundled.

```bash
vercel link                    # once per clone
vercel --prod --yes            # build + deploy production
vercel logs --deployment <url> # runtime logs
vercel domains add <domain>    # after the domain is bought and its DNS points at Vercel
```

Set `SITE_URL` and `VITE_SITE_URL` to the custom domain after adding it, then redeploy —
canonical links, the sitemap and customer emails all read that value.

### Giving someone studio access

Accounts are invite-only. Create the account in Supabase → Authentication → Users, then
run the script with a **secret** key in the environment (never commit it, never put it in
the app's env):

```bash
SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_… \
  bun run grant-admin someone@example.com
```

The person can then sign in at `/auth` and use `/admin`.

### Email

Commission inquiries email the customer a confirmation (with their private tracking link)
and the studio an alert. Emails go through Resend's REST API; with no `RESEND_API_KEY` the
site keeps working and only skips sending. `EMAIL_FROM` must be on a domain verified in
Resend, and `STUDIO_NOTIFY_EMAIL` is where new inquiries are announced.

Connecting Resend:

1. Create an account at <https://resend.com> and add the sending domain (Domains → Add
   Domain). Add the DNS records Resend shows — SPF, DKIM (`resend._domainkey`) and the
   `send.` MX record — then wait for the domain to read **Verified**.
2. Create an API key (API Keys → Create, sending permission only). It looks like
   `re_…`; it is shown once.
3. Set three variables in Vercel → Settings → Environment Variables (Production):

   | Name                  | Value                             |
   | --------------------- | --------------------------------- |
   | `RESEND_API_KEY`      | `re_…` (mark it sensitive)        |
   | `EMAIL_FROM`          | `IsratArt <hello@yourdomain.com>` |
   | `STUDIO_NOTIFY_EMAIL` | where new inquiries should land   |

4. Redeploy (`vercel --prod --yes`) so the runtime picks them up, then submit a real
   inquiry on `/commission` and confirm both the customer and studio emails arrive.

Until the domain is verified you can test with `EMAIL_FROM=onboarding@resend.dev`, but
Resend only delivers that sender to the address that owns the Resend account.

### Commission flow

`/commission` (and the forms on the home and artwork pages) create a `commissions` row
with a random `access_token`. The customer's confirmation email links to `/track/<token>`,
which shows status, quote, deposit, delivery estimate, a two-way message thread and, once
the quote is accepted, the deposit form — no account needed. In `/admin` the studio sets status, quote fields and replies; **Email
update** notifies the customer.

Commission slots are controlled in `/admin/site`: **Accepting new commissions**, a
maximum number of active requests, and the message shown when closed. The database
enforces all three, so a stale page cannot slip a request through.

Artworks are soft-deleted: removing one in the CMS moves it to **Removed**, where it can be
restored or deleted permanently (confirmed twice).

### Abuse protection

Nothing here relies on the browser behaving. `before insert` triggers on `commissions`,
`newsletter_subscribers` and `error_logs` reject a request when commissions are closed,
when every slot is taken, or when the sender is over the limit (4 inquiries per IP per
hour, 1 per address per 2 minutes; separate windows for the newsletter and error
reports). Rejections surface as plain sentences — "All commission slots are full right
now." — and both public forms also carry a hidden honeypot field that swallows bot
submissions silently.

The inquiry form can additionally require **Cloudflare Turnstile**. Create a widget in the
Cloudflare dashboard (Turnstile → Add site) for the production hostname and the custom
domain once it exists, then set `VITE_TURNSTILE_SITE_KEY` (public) and
`TURNSTILE_SECRET_KEY` (server-only) in Vercel and redeploy. The widget appears above the
submit button and the server function verifies the token before the insert; verification
fails closed, so a missing or rejected token blocks the inquiry. With no secret the check
is skipped and the database throttles above remain the only guard — the app works either
way, and local development needs no keys.

### SEO

`/sitemap.xml` and `/robots.txt` are generated from live content, every public page sets a
canonical link and OG/Twitter tags, and the home page and each artwork emit JSON-LD
(`Person`, `VisualArtwork`). Every absolute URL comes from `SITE_URL` /
`VITE_SITE_URL`, so moving to a custom domain is two variables and a redeploy.

### Error visibility and analytics

Unhandled browser errors and promise rejections are sent to `/api/client-error`, which
writes them to the `error_logs` table (message, stack, path, user agent; throttled per IP).
There is no admin screen for it yet — read it in the Supabase SQL editor:

```sql
select created_at, path, left(message, 160) as message
from public.error_logs
order by created_at desc
limit 50;
```

`@vercel/analytics` is mounted in the root route. Page views only show up once **Web
Analytics** is enabled for the project in the Vercel dashboard.

### Admin password

`/admin/team` has a **Your password** card: current password, new password, confirm. It
re-authenticates with Supabase before calling `updateUser`, so the current password is
verified server-side rather than trusted from the form.

### Activity log

Every studio write is recorded in `admin_audit_log` by a database trigger, so the history is
complete even if a change is made outside the CMS. The trigger skips anonymous and customer
traffic, removes the commission tracking token, and truncates long paragraphs to keep the
log readable. Read it at `/admin/activity` (newest first, expand a row for the exact
before/after values). The table is append-only for clients: RLS grants admins `select`
only, and only the security-definer trigger can insert.

## Docs

- [`docs/AUDIT.md`](docs/AUDIT.md) — prioritised findings from the Phase 0 audit
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — how the app is put together
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — current schema and target schema
- [`docs/ORDER_FLOW.md`](docs/ORDER_FLOW.md) — commission ladder and state machine
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — open questions for the owner
- [`docs/PHASES.md`](docs/PHASES.md) — phase progress and what is left
