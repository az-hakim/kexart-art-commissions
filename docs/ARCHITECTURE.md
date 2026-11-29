# Architecture

## Runtime shape

TanStack Start renders the site on the server (Nitro) and hydrates in the browser.
Routing is file-based under `src/routes/`; `src/routeTree.gen.ts` is generated and must
not be edited.

```
src/
  routes/                  public pages + /_authenticated/admin
  components/              ArtworkCard, SiteHeader/Footer, CommissionForm, Newsletter, ui/
  lib/
    api/                   (planned) one module per domain with typed query hooks
    orders/                pure state machine + pricing (unit tested)
    auth/roles.ts          pure role helpers (unit tested)
    admin.functions.ts     server-verified admin session
    brand.ts               brand strings (single source in code)
    slug.ts                pure slug helpers (unit tested)
    site.functions.ts      public data loader used by route loaders
    images.ts              storage path -> /img/* URL
    upload.ts              artwork upload/remove helpers
  integrations/supabase/   generated client, server client, auth middleware, types
supabase/migrations/       schema, RLS, storage policies
```

### Data loading

Every public page calls `siteQuery` (`src/lib/site.functions.ts`), a `createServerFn`
that reads `site_settings`, `artworks`, `artwork_images` and visible `testimonials` with
the publishable key and no session. Route loaders prime the TanStack Query cache so the
first render is server-rendered and the client reuses it.

This single query is deliberate: the site is small and the tables are tiny. When the
gallery grows, split it into per-domain query options (`src/lib/api/artworks.ts`, …) and
paginate rather than widening this loader.

### Auth and roles

Supabase Auth with email + password. **Accounts are invite-only:** there is no signup
form, the owner invites an address from Supabase → Authentication → Users, and the Team
page (`grant_admin_by_email`) gives that account studio access.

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

### Images

Uploads go to the public `artworks` bucket. `uploadImage()` writes
`<uuid>.<ext>` and the row stores that path. `imageSrc()` turns a path into
`/img/<path>`, which streams the object from storage through a server route with an
immutable cache header. Seed images live in `/public/artworks` and `/src/assets` and are
referenced with a leading `/` or an imported URL, which `imageSrc()` passes through.

### Styling

Tailwind CSS v4 with design tokens defined in `src/styles.css` (`--primary`, `--accent`,
`--muted-foreground`, …). Use tokens, never raw colours. `font-display` is Fraunces,
body text is Inter, loaded from Google Fonts in `__root.tsx`.

## Data flow for a commission inquiry

```
CommissionForm (client)
  -> supabase.from("commissions").insert({name,email,inquiry_type,message,artwork_id})
  -> RLS "Anyone can submit" (status pinned to 'new', notes empty)
  -> /admin (admin Select/notes)
```

Phase 3 replaces the direct insert with a validated server function, a real
`commission_orders` record, an access token and emails.

## Conventions that matter

- Server-only code in `*.server.ts` or inside `createServerFn` handlers — route files and
  `*.functions.ts` ship to the browser.
- Money as integer minor units + currency; format with `formatMoney()` from
  `src/lib/orders/pricing.ts`.
- Dates as UTC `timestamptz`, formatted with `date-fns` or `Intl`.
- Zod validates every form and server-function input (to be adopted as new forms land).
