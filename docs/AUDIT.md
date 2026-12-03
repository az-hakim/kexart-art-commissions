# Phase 0 Audit

Audit of the repository as it stood when Phase 0 started. Findings are grouped by
severity: **P0** security/correctness, **P1** broken or incomplete behaviour that
affects users, **P2** polish.

Status legend: **Fixed** in this phase · **Open** tracked for a later phase.

---

## P0 — security and correctness

### 1. Anonymous reads could fail on `has_role()` — Fixed

Migration `20261003074241` revoked `EXECUTE` on `public.has_role(uuid, app_role)` from
`anon`, but the testimonials read policy evaluates
`visible or public.has_role(auth.uid(), 'admin')`. Postgres checks EXECUTE for the
calling role, so an anonymous visitor reading a _hidden_ testimonial (and potentially
other policies that call the helper) could hit `permission denied for function`.

Fix: migration `20261129090000_phase0_hardening.sql` grants `EXECUTE` back to `anon`. The
function is `stable security definer` and returns `false` for a null uid, so it reveals
nothing beyond "does this user have this role".

### 2. `.env` was committed — Fixed

`.env` was tracked in git while `.gitignore` did not list it. Inspection showed only
public values (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, project ref — duplicated with
`VITE_` prefixes). No `service_role` key, JWT secret or third-party key is present in
`.env` or in the single commit that touched it, so **no rotation is required**.

Fix: `.env` added to `.gitignore` (`*.env.*` except `.env.example`), removed from the
index with `git rm --cached`, and `.env.example` added with placeholders. History was
**not** rewritten (Lovable sync / `AGENTS.md` §0 rule 1).

### 3. Admin signup was public — Fixed (Phase 1)

`/auth` exposed `supabase.auth.signUp`, so anyone could create an account, and
`claim_first_admin()` was called automatically from the admin layout — the first caller
became admin on a project with an empty `user_roles`.

Fix: `/auth` is sign-in only (accounts are created by invitation from Supabase Auth, then
granted access on the Team page); the layout never calls the bootstrap RPC; and
`claim_first_admin()` now refuses unless the project has exactly one account and no admin,
and returns `false` instead of promoting anyone once staff exist. Verified in Postgres:
a signed-in customer calling it gets `false` and keeps exactly one role.

### 4. Order data model does not exist yet — Partly addressed (Phases 4–5)

`commissions` is a single inquiry table with `status` and `notes`. There is no quote,
deposit, token-based tracking, messaging, file upload or payment record. The state
machine and pricing are now written as pure modules (`src/lib/orders/`) with tests, but
are not wired to the database yet.

### 5. Public insert policies are broad — Fixed (insert guards)

`commissions` and `newsletter_subscribers` allow anonymous `insert` directly.
`AGENTS.md` §5 wants these behind a validated, rate-limited server function. Column
checks exist on `commissions` (`name` 1–120, `message` 1–5000, status pinned to `new`,
`notes` empty) and on the newsletter email, so the blast radius is spam rather than
injection. Moving them behind a server function plus honeypot/rate limit is Phase 3 work.

### 6. Storage policies assume a bucket that migrations never create — Fixed

The `artworks` bucket was configured outside migrations. The hardening migration now
creates it idempotently (public read, 10 MB limit, image MIME allowlist) so a fresh
project can upload.

---

## P1 — broken or incomplete behaviour

### 7. Admin guard was client-only — Fixed (Phase 1)

`src/routes/_authenticated/route.tsx` set `ssr: false` and only checked for a _session_ in
the browser; admin-ness was decided by a `claim_first_admin` query inside the layout.

Fix: `beforeLoad` now calls `getAdminSession()` — a server function behind
`requireSupabaseAuth` that reads `user_roles` under RLS — and redirects signed-out users
to `/auth` and signed-in non-admins to `/auth?denied=no-access`. Verified end to end
against a local stack: a customer account is bounced from `/admin`, an admin account
loads it.

### 8. No `typecheck` or test script — Fixed

Added `bun run typecheck` (`tsc --noEmit`), `bun run test` and `bun run test:watch`
(Vitest), a `vitest.config.ts` limited to `src/**/*.test.ts`, and the pure order modules
under test.

### 9. `package.json` still had the template name — Fixed

Renamed `tanstack_start_ts` → `kexart-art-commissions`.

### 10. README was a Lovable stub — Fixed

Replaced with project description, stack, env vars, setup, migration notes, scripts,
routes, CMS walkthrough and deploy notes.

### 11. Placeholder content on the public site — Open (before launch)

Seeded rows ship stock demo copy: three artworks with generated images and a
`/public/artworks` fallback, invented stats (`120+`, `18`, `40+`), a Degas quote, two
demo testimonials, and a `studio@isratart.com` contact address. All are editable from
`/admin`, but they must be replaced with real content before launch.

### 12. No `docs/` folder — Fixed

Added `AUDIT`, `ARCHITECTURE`, `DATA_MODEL`, `ORDER_FLOW` and `DECISIONS`.

---

## P2 — polish

### 13. Missing SEO surface — Fixed

Per-route `head()` metadata exists on every page and `robots.txt` is present, but there
is no `sitemap.xml`, no canonical URLs, no OG image per artwork and no JSON-LD
(`VisualArtwork` / `Person` / `WebSite`).

### 14. Images are not optimised — Fixed

Gallery uploads now run through `src/lib/image-variants.ts`: the browser resizes the
photo to 480 / 960 / largest (max 1600, or 960 when the original is small) WebP copies
at quality 80, `src/lib/upload.ts` stores them as `gallery/<slug>-<width>.webp` and
records the largest copy's real size in `artworks.image_width` / `image_height`. Cards
and the detail hero therefore share the same `srcset` plus explicit width/height, and
`removeImage` clears every resized copy when a work is deleted.

### 15. Alt text is optional — Open (Phase 2)

`artwork_images` has no `alt_text` column; gallery cards derive alt text from the title
and thumbnails use `alt=""`. The CMS needs a required alt field per image.

### 16. No rate limiting or honeypot on public forms — Fixed

Both the inquiry form and the newsletter form post straight to Supabase.

### 17. Unused scaffold code — Open (Phase 6)

Many shadcn components (`menubar`, `carousel`, `resizable`, `command`, `calendar`,
`input-otp`, `chart`, `drawer`, `context-menu`, `hover-card`, `form`, `pagination`,
`breadcrumb`, `progress`, `slider`, `toggle-group`, `navigation-menu`, `collapsible`,
`aspect-ratio`, `scroll-area`, `sheet`, `sidebar`, `table`, `tabs`, `alert`, `avatar`,
`skeleton`, `tooltip`, `dialog`… many are unused) plus their Radix packages are
installed but never imported. Keep shadcn components, prune unused dependencies in one
reviewed commit after the feature set stabilises.

### 18. Soft delete not implemented — Fixed

`AGENTS.md` §0 rule 6 requires `deleted_at` for artworks and orders. The current
`artworks` delete is a hard delete that also removes storage objects. Add `deleted_at`
plus filtered public policies when the gallery schema is reworked (Phase 2).

### 19. Accessibility gaps — Open (Phase 6)

Focus handling and keyboard navigation in the gallery/photo switcher are basic (buttons
only, no arrow-key support), the lightbox pattern from the spec does not exist yet, and
several admin icon-only buttons rely on `aria-label` only.

### 20. The repo did not pass its own lint gate — Fixed

`bun run lint` reported **610 errors**, almost all Prettier drift in hand-written
components and routes (the code had never been formatted), plus generated files being
linted: `src/routeTree.gen.ts` and the `src/integrations/supabase/*` clients marked
"do not edit".

Fix: generated files added to the ESLint and Prettier ignore lists (so regenerating them
cannot break lint), then the project formatter applied. Lint now passes with only the 6
pre-existing `react-refresh/only-export-components` warnings that ship with shadcn.

### 21. Bundle/HTML gaps — Open

`/img/*` sets `Cache-Control: immutable` for any path, which is correct only because
upload paths are random UUIDs; document the invariant or hash filenames. No CSP or
security headers are configured; TanStack Start's CSRF middleware is enabled for server
functions in `src/start.ts`.

---

## Verification run for this phase

| Check                                                    | Result                                                                             |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `bun run typecheck`                                      | pass                                                                               |
| `bun run test`                                           | pass — pure order/slug/role logic                                                  |
| `bun run lint`                                           | pass                                                                               |
| `bun run build`                                          | pass                                                                               |
| `supabase db reset` (local stack)                        | pass — all migrations apply cleanly                                                |
| RLS checks in Postgres (anon / customer / admin / super) | pass — see below                                                                   |
| `/admin` guard in the browser                            | pass — signed out → `/auth`; customer → `/auth?denied=no-access`; admin → `/admin` |

Local-database checks: anon reads visible testimonials and zero commissions; a customer
sees only their own role row, cannot insert an artwork, cannot update `site_settings`, and
cannot revoke an admin; an `admin` and a `super_admin` both read commissions and write
settings; role rows cascade when the auth user is deleted.

Not verified: email, payments, storage uploads, and anything against the **production**
Supabase project — all SQL was exercised on a local stack.

---

## Post-launch follow-ups (2026-11-29)

Work done after the site went live on Vercel. Each item was verified, not just written.

| #   | Finding                                | Outcome                                                                                                                                                                                                                                                                                               |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5   | Broad public inserts                   | `guard_commission_insert`, `guard_newsletter_insert` and `guard_error_insert` enforce closed slots, slot caps and per-IP/per-email throttles inside Postgres. Honeypots added to both public forms. Verified by attempting a direct INSERT while closed (`P0001: Commissions are closed right now.`). |
| 13  | Missing SEO surface                    | `/sitemap.xml` and `/robots.txt` are generated route handlers (the static `public/robots.txt` was removed), canonical links and absolute `og:image` added, `Person` JSON-LD on the home page and `VisualArtwork` on artwork pages. Checked in the served HTML.                                        |
| 16  | No rate limiting or honeypot           | See #5. Throttles are per IP and per email, and the tables are pruned to two days.                                                                                                                                                                                                                    |
| 18  | Soft delete not implemented            | `artworks.deleted_at` plus a filtered public read policy; the CMS shows **Removed** with restore and a double-confirmed permanent delete.                                                                                                                                                             |
| 4   | No order model                         | A lean flow on `commissions` now covers status, quote, deposit, ETA, public note, a two-way thread and a token tracking page. Payments, deliverables and the enforced state machine remain open (Phase 5).                                                                                            |
| —   | Email was silently absent              | `src/lib/email.ts` sends through Resend's REST API (customer confirmation + studio alert, plus an admin **Email update** action). Inert until `RESEND_API_KEY` and `EMAIL_FROM` are set; it degrades to a logged skip.                                                                                |
| —   | No visibility into client failures     | `/api/client-error` stores unhandled errors in `error_logs` (throttled, admin-readable, no CMS screen yet); `@vercel/analytics` added for page views.                                                                                                                                                 |
| —   | Owner locked into a generated password | `/admin/team` gained a **Your password** form that re-authenticates and calls `supabase.auth.updateUser`; verified by changing the password, reverting it and signing in again.                                                                                                                       |

Still open from this audit: #11 (demo copy and stock artwork), #14 (no image variants or
compression), #15 (alt text optional), #17 (unused shadcn packages), #19 (lightbox and
keyboard accessibility), #21 (CSP and security headers).
