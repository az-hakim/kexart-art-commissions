# Phase progress

Roadmap from `AGENTS.md` §11. One phase at a time; each entry records what exists and
what is verifiably working.

## Phase 0 — Audit & hardening ✅

- `docs/AUDIT.md` written and worked through P0 → P2.
- `.env` untracked, `.env.example` added, `.gitignore` fixed.
- README, `docs/` set, `package.json` renamed.
- `typecheck` / `test` scripts, Vitest, pure order + slug logic under test.
- Lint gate fixed (generated files excluded, formatter applied).
- `has_role` EXECUTE restored for anon; `artworks` bucket created by migration.

## Phase 1 — Foundation ✅

- Roles: `super_admin`, `admin`, `customer`; `is_admin()`; cascade FK on `user_roles`;
  `revoke_admin` cannot remove the last admin; `claim_first_admin` requires a single
  account and no staff.
- Admin login is invite-only; `/auth` is sign-in only and explains the invite flow.
- `/admin` guard is server-verified (`getAdminSession`), redirects signed-out users and
  non-admins.
- Site layout: brand strings in one module, mobile navigation menu, footer year/contact
  fallback.
- Verified: `supabase db reset` + RLS/role checks in Postgres, and the three
  `/admin` access paths in the browser (signed out / customer / admin).

## Phase 2 — Gallery + CMS 🟡 Partly done

Shipped: public `/gallery` and `/work/$id`, the admin gallery manager (create, edit,
reorder with `@dnd-kit`, extra images, feature toggle, publish/unpublish), the public
`artworks` bucket served through `/img/*`, `deleted_at` soft delete with **Removed** /
restore / double-confirmed permanent delete, and per-page SEO.

Still open: `slug`/`status`/`availability`/`price_minor` columns, required alt text per
image, the client-side image pipeline (480/960/1600 webp variants), categories/series/
tags.

## Phase 3 — Commission catalogue + request form 🟡 Partly done

Shipped: inquiry form on `/`, `/commission` and artwork pages, zod-validated server
function, 64-char tracking token, both confirmation emails, honeypot, and database-side
slot + throttle guards (`guard_commission_insert`) with the open/closed switch, maximum
active requests and closed message in `/admin/site`.

Still open: `commission_types` / `commission_options` catalogue with real pricing,
multi-step request form with reference uploads, terms acceptance and versioning.

## Phase 4 — Order management + customer tracking 🟡 Partly done

Shipped: admin request inbox with status, quote fields (`quoted_total`, `deposit_amount`,
`eta`), public note, internal notes, a two-way message thread, a copyable tracking link and
an **Email update** action; the customer-facing `/track/<token>` page (status, quote,
thread, reply) backed by two security-definer RPCs.

Still open: the database-enforced state machine and `order_status_history`, idempotent
transitions, quote expiry, reminders, revision counters, file uploads, kanban view,
`KX-YYYY-NNNN` order numbers.

## Phase 5 — Payments + delivery ⬜ Not started

Manual bKash/Nagad/bank proof submission and admin confirmation, the final-payment gate,
signed-URL delivery, refunds. Until this lands, **no payment is taken and no file is
delivered through the site** — the thread is where those arrangements happen.

## Phase 6 — Content + polish 🟡 Partly done

Shipped: site-content editor, testimonials, newsletter list with CSV export, generated
`sitemap.xml` / `robots.txt`, canonical links, OG tags, `Person` and `VisualArtwork`
JSON-LD, friendly 404 and error boundaries, client error reporting to `error_logs`, Vercel
Web Analytics, the admin password-change form, the admin activity log
(`/admin/activity`, written by a database trigger), and optional Cloudflare Turnstile in
front of the inquiry form.

Still open: editable Terms/Privacy/FAQ pages, contact inbox, dashboard charts, reminders,
the accessibility and performance pass (focus trap in the lightbox, alt text, image
variants), and an admin screen for `error_logs`.

## Phase 7 — Launch 🟡 In progress

- Hosted on Vercel at <https://kexart-art-commissions.vercel.app>; Supabase project
  `kluuaiphdxntelojlese` in production use.
- Owner account created and granted `admin`.
- Remaining before a public launch: real copy and artwork (the seeded pieces are demo
  content), a custom domain with `SITE_URL` / `VITE_SITE_URL` updated, Resend connected
  with a verified sending domain, a working `STUDIO_NOTIFY_EMAIL` mailbox (the current
  `studio@isratart.com` has no MX record), Web Analytics switched on, and the §10 security
  checklist walked through against production.
