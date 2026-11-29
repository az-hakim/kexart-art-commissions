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

## Phase 2 — Gallery + CMS ⬜ Next

Blocked on: nothing technical. Scope: gallery tables with `slug`, `status`,
`availability`, `price_minor`/`currency`, `deleted_at`, SEO fields; `artwork_images.alt_text`
(required) + dimensions; client image pipeline (480/960/1600 webp); admin publish /
unpublish / reorder with soft delete; public `/gallery` and detail page with lightbox and
per-artwork metadata.

## Phases 3–7 ⬜

Commission catalogue and request form; order management and customer tracking; payments
and delivery; content/SEO/polish; launch. See `AGENTS.md` §11 for the full scope.
