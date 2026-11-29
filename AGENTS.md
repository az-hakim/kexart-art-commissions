# AGENTS.md — Israt's Art Showcase & Commissions

> Instructions for AI coding agents (Lovable, Claude Code, Codex, Cursor, etc.) working in this repo.
> Read this whole file before changing anything. When this file and a user prompt conflict, the user prompt wins, except for the **Hard rules** below.

---

## 0. Hard rules (never break these)

1. **Lovable git safety.** This repo is connected to [Lovable](https://lovable.dev). Never force-push, rebase, amend, or squash commits that are already pushed. History rewrites break the Lovable sync and the owner can lose project history.
2. **Keep `main` working.** Every commit pushed to the connected branch syncs back to Lovable. `bun run build` and `bun run lint` must pass before you push.
3. **No secrets in the client or in git.** Only the Supabase URL and the publishable (anon) key may ever reach the browser. The `service_role` key, payment secrets, email API keys, and webhook secrets live only in server-side env or Supabase secrets. Anything prefixed `VITE_` is public by definition.
4. **RLS on every table, always.** No table ships without Row Level Security and explicit policies. Admin power comes from RLS plus roles, never from hiding a button.
5. **Never edit applied migrations.** Add a new timestamped migration in `supabase/migrations/`. Never hand-edit generated files (e.g. generated Supabase types); regenerate them.
6. **Don't delete user data destructively.** Use soft delete (`deleted_at`) for artworks and orders. Hard deletes are admin-only and confirmed twice.
7. **Ask before big dependency or architecture changes.** The stack below is deliberate. Don't swap frameworks.

---

## 1. Project overview

A portfolio and commission website for the artist **Israt**.

- **Public visitors** browse the gallery, read about the artist, check commission info and prices, and submit a commission request.
- **Customers** track their order, approve quotes and sketches, message the artist, pay, and download the final art.
- **Israt (admin)** manages everything from a custom CMS at `/admin`: gallery, commission offerings, orders, messages, site content, settings. She is not a developer. The admin UI must be friendly, forgiving, and mobile-usable.

Brand/domain: the README references `kexart.com` and the working name "isratart". Confirm final brand name with the owner and keep it in one place (`site_settings`), not hard-coded across components.

### Stack (confirmed from `package.json`)

| Concern | Tech |
|---|---|
| Framework | TanStack Start (SSR) + TanStack Router (file-based routes) |
| UI | React 19, Tailwind CSS v4, shadcn/ui (Radix primitives, `components.json`), `lucide-react`, `sonner` toasts |
| Data | Supabase (Postgres, Auth, Storage) via `@supabase/supabase-js`, cached with TanStack Query |
| Forms/validation | `react-hook-form` + `zod` (`@hookform/resolvers`) |
| Drag & drop | `@dnd-kit/*` (use it for gallery ordering) |
| Charts | `recharts` (admin dashboard) |
| Tooling | Bun (`bun.lock`), Vite, ESLint, Prettier, TypeScript |
| Hosting build | Nitro via `@lovable.dev/vite-tanstack-config` |

Commands:

```bash
bun install
bun run dev        # vite dev
bun run lint
bun run build
bunx tsc --noEmit  # type-check (add as `bun run typecheck`)
bun run format
```

---

## 2. Phase 0 — Audit and fix existing issues (do this first)

Before building features, audit the repo and write findings to `docs/AUDIT.md`. Fix what is safe to fix immediately; list the rest.

### Known issues (confirmed from the repo root)

- [ ] **`.env` is committed** even though `.gitignore` exists. Inspect it: the Supabase URL and publishable key are public by design, but confirm there is **no** `service_role` key, JWT secret, or third-party key in it or in git history. Then `git rm --cached .env`, make sure `.env` is in `.gitignore`, and add `.env.example` with placeholder values. Do **not** scrub history (see Hard rule 1). If a real secret was ever committed, tell the owner to rotate it.
- [ ] **`package.json` name is the template default** (`tanstack_start_ts`). Rename to the project slug.
- [ ] **README is a Lovable stub** (one-line prompt, no description, no setup). Replace with a real README: what the project is, env vars, setup, scripts, deploy notes, how the CMS works.
- [ ] **No `typecheck` or test script.** Add `typecheck` and set up Vitest for pure logic (order state machine, price calculation, slug generation).
- [ ] **No repo description/topics**, no `docs/` folder. Add `docs/` for AUDIT, ARCHITECTURE, DATA_MODEL, and ORDER_FLOW.

### Audit checklist (inspect `src/` and `supabase/` and record results)

- [ ] Are there tables without RLS, or policies like `USING (true)` on write operations?
- [ ] Are roles stored on a user-editable table/column? (They must live in a separate `user_roles` table. See §4.)
- [ ] Is any admin route protected only on the client? (Needs server-side/RLS enforcement.)
- [ ] Is placeholder/demo content (lorem ipsum, stock images, fake prices) still present?
- [ ] Are images stored in public buckets that should be private (order references, deliverables)?
- [ ] Missing per-route `head()` metadata, OG tags, `sitemap.xml`, `robots.txt`, 404/error boundaries?
- [ ] Unoptimised images (no sizes, no lazy loading, layout shift)?
- [ ] Accessibility: alt text, focus states, contrast, keyboard navigation in lightbox/menus?
- [ ] Unused dependencies and dead components from the shadcn scaffold.
- [ ] Console errors, hydration warnings, failing lint/build.

Output: a prioritised list (P0 security, P1 broken, P2 polish) in `docs/AUDIT.md`, then work through it P0 → P2.

---

## 3. Code conventions

- **Routes:** file-based under `src/routes/`. Public routes at the top level, admin under `src/routes/admin/` with a shared layout route that guards access in `beforeLoad` (redirect to `/admin/login` if no session or no `admin` role).
- **Data access:** one module per domain (`src/lib/api/artworks.ts`, `orders.ts`, ...) exporting typed functions and TanStack Query hooks. No raw Supabase calls scattered in components.
- **Server-only logic** (payments, emails, signed URLs with elevated rights, webhook handlers, order-number generation): TanStack Start server functions or Supabase Edge Functions. Never in client components.
- **Validation:** every form and every server function input has a `zod` schema. Share schemas between client and server.
- **Types:** TypeScript strict. No `any` without a comment. Use Supabase generated types; regenerate rather than hand-edit.
- **UI:** reuse shadcn components in `src/components/ui`. Use design tokens (CSS variables / Tailwind theme), not hard-coded colors. Mobile-first. Every async view has loading, empty, and error states.
- **Money:** store as integer minor units (`amount_minor`) plus `currency` (default `BDT`). Never floats. Format with `Intl.NumberFormat`.
- **Dates:** store UTC `timestamptz`; format with `date-fns`.
- **Errors:** user-facing errors are plain-language toasts; log technical detail, don't show it.
- **Commits:** small, conventional (`feat:`, `fix:`, `chore:`, `docs:`). One concern per commit.
- **Copy:** warm, human, concise. The artist's voice, not corporate.

Suggested layout:

```
src/
  routes/            # public + /admin routes
  components/
    ui/              # shadcn
    gallery/ commissions/ admin/ layout/
  lib/
    api/             # data modules + query hooks
    schemas/         # zod
    orders/          # state machine, pricing (pure, unit-tested)
    images/          # compression, variants, srcset helpers
  integrations/supabase/   # client + generated types
supabase/migrations/
docs/
```

---

## 4. Auth and roles

- Supabase Auth. **Admin accounts are invite-only** (no public admin signup). Israt is the `admin`; the developer may hold `super_admin`.
- Roles live in a dedicated table, never on `profiles`:

```sql
create type public.app_role as enum ('super_admin', 'admin', 'customer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
```

- Use `public.has_role(auth.uid(), 'admin')` inside RLS policies. A user must never be able to insert or update their own role.
- **Customers do not need accounts.** Orders are accessed with an unguessable token link (see §7). Optional later: email magic-link login to see all of one's orders.

---

## 5. Data model

Create via migrations. All tables: RLS on, `created_at`/`updated_at` (with an `updated_at` trigger). Names below are the target; adapt to what already exists rather than duplicating.

**Gallery**

- `artworks`: `id, slug (unique), title, description, medium, year, width_cm, height_cm, status (draft|published|archived), availability (display_only|for_sale|sold|commission_example), price_minor?, currency, is_featured, sort_order, category_id?, series_id?, published_at, deleted_at, seo_title?, seo_description?`
- `artwork_images`: `id, artwork_id, storage_path, alt_text (required), width, height, is_cover, kind (final|process|detail), sort_order`
- `categories` (`id, name, slug, sort_order`), `series` (collections: `id, title, slug, description, cover_image`), `tags` + `artwork_tags`

**Commissions**

- `commission_types`: `id, name, slug, description, base_price_minor, currency, turnaround_days, revision_limit, is_active, sort_order, example_artwork_ids[]` (e.g. portrait, full-body, couple, pet, digital, traditional)
- `commission_options`: size/characters/background/rush/commercial-license add-ons linked to a type: `id, type_id, label, price_minor, kind (add_on|size|characters)`
- `commission_orders`: `id, order_number (KX-2026-0001), access_token (random, unique), status (enum, §6), customer_name, customer_email, customer_phone?, contact_pref?, type_id, brief (text), style_notes?, usage (personal|commercial), deadline_wanted?, quoted_total_minor?, deposit_minor?, currency, quote_expires_at?, revisions_used, revision_limit, terms_accepted_at, terms_version, admin_notes (admin-only), cancelled_reason?, created_at, updated_at, deleted_at`
- `order_line_items`: `order_id, label, amount_minor` (base, add-ons, adjustments)
- `order_messages`: `id, order_id, sender (customer|artist|system), body, created_at, read_at`
- `order_files`: `id, order_id, kind (reference|wip|revision_request|final), storage_path, uploaded_by, message_id?, created_at`
- `order_status_history`: `id, order_id, from_status, to_status, changed_by, note?, created_at` (append-only audit trail)
- `payments`: `id, order_id, kind (deposit|final|refund), method (bkash|nagad|bank|card|paypal|other), amount_minor, currency, reference/trx_id, proof_path?, status (pending|confirmed|rejected), confirmed_by?, confirmed_at?`

**Site content**

- `site_settings` (single row/JSON): brand name, tagline, hero image + text, about text + portrait, social links, contact email, **commissions_open (bool)**, max active orders, waitlist on/off, default deposit %, currency, payment instructions per method, SEO defaults, announcement banner
- `pages` (editable rich text for About, Commission Terms, FAQ intro, Privacy, Refund policy) with a `version` for terms acceptance
- `faqs` (`question, answer, sort_order`), `testimonials` (`name, quote, artwork_id?, is_published`)
- `contact_messages` (`name, email, subject, body, status, handled_at`)
- `newsletter_subscribers` (optional, with double opt-in)
- `admin_audit_log` (`actor_id, action, entity, entity_id, diff, created_at`)

### Storage buckets

| Bucket | Visibility | Contents | Writes |
|---|---|---|---|
| `artworks` | public read | gallery images and variants | admin only |
| `site-assets` | public read | hero, about portrait, OG images | admin only |
| `order-references` | **private** | customer reference uploads | anyone with a valid order token, via a server function, with type/size limits |
| `order-deliverables` | **private** | WIP previews and final files | admin only |
| `payment-proofs` | **private** | payment screenshots | token holder via server function |

Private files are served only through short-lived signed URLs generated server-side after checking order access. Enforce MIME allowlist (jpg/png/webp/gif/pdf; zip for finals) and size limits (e.g. 10 MB references, larger for finals).

### RLS principles

- Public `select` only on rows that are `published` and not deleted (artworks, FAQs, testimonials, pages, active commission types, public settings).
- Public `insert` on `commission_orders` and `contact_messages` only through server functions (validated, rate-limited), not open table policies.
- Customers never read tables directly. Order access goes through a server function that verifies `order_number + access_token`.
- Admin: full access via `has_role(auth.uid(), 'admin')`.
- `admin_notes`, internal payment data, and other customers' data are never exposed through any public path.

---

## 6. Commission order flow

Orders move through a **state machine enforced in the database** (a transition-checking function or trigger) and mirrored in `src/lib/orders/` as pure, unit-tested code. The UI only offers valid next actions. Every transition writes an `order_status_history` row and fires the matching notification.

```
submitted ──▶ under_review ──▶ quoted ──▶ accepted ──▶ awaiting_deposit
                  │               │           │               │
                  ▼               ▼           ▼               ▼
              declined        expired     cancelled      deposit_review ──▶ in_progress
                                                                              │
        ┌────────────── revisions_requested ◀── sketch_review ◀───────────────┘
        │                      │                      │
        └──────────────────────┴──────▶ (back to) in_progress
                                                      │ (sketch/WIP approved)
                                                      ▼
                       awaiting_final_payment ──▶ final_payment_review ──▶ ready_to_deliver ──▶ delivered ──▶ completed

   any active state ──▶ on_hold | cancelled ;  cancelled/completed ──▶ refunded (partial/full, via payments)
```

| Step | Customer sees / does | Artist (admin) does | Notification |
|---|---|---|---|
| **Request** | Fills commission form: type, options, brief, references, usage, deadline, contact, accepts terms | — | Customer: confirmation + tracking link. Artist: new request |
| **Review** | Status: "Being reviewed" | Accept, ask questions, or decline with a reason | Customer on decision |
| **Quote** | Sees itemised quote, deposit amount, ETA, expiry; **Accept** or **Ask a change** | Builds quote from line items, sets deposit % and expiry | Customer: quote ready |
| **Deposit** | Payment instructions per method; submits transaction ID and optional screenshot | Confirms or rejects payment | Artist: proof submitted. Customer: confirmed |
| **In progress** | Status and queue position | Uploads WIP/sketch previews (low-res, optional watermark) | Customer: new preview |
| **Review/Revisions** | Approve or request revisions (counter shows used/limit) | Marks revisions done; extra revisions can be a paid add-on | Both ways |
| **Final payment** | Pays the balance | Confirms payment | Customer: ready after confirmation |
| **Delivery** | Downloads the final via signed URL; license summary | Uploads final files (full-res), marks delivered | Customer: delivered |
| **Complete** | Optional testimonial prompt; may be featured in gallery with consent | Archives; can add artwork to gallery from the order | — |

Rules:

- **Commission slots.** If `commissions_open` is false or active orders ≥ `max_active_orders`, the form shows a closed/waitlist message and stops accepting requests (enforced server-side too).
- **No final file before final payment is confirmed.** Final deliverables stay private until `ready_to_deliver`.
- **Customer actions** are limited to: submit, message, accept/decline quote, upload references, submit payment proof, approve/request revision, download. Nothing else.
- **Idempotent transitions** (double-click or retried webhook must not double-advance).
- **Quote expiry** is checked on read and by a scheduled job.
- **Reminders** (scheduled): unpaid quote, unpaid deposit, awaiting customer feedback, upcoming deadline for the artist.
- **Cancellation/refund policy** text comes from the editable policy page; the order stores which `terms_version` was accepted.
- **Order number** format `KX-YYYY-NNNN`, generated server-side from a sequence, never client-side.

### Payments

Design a `PaymentProvider` abstraction so providers can be added without touching the order flow.

- **v1 (default): manual confirmation.** The customer pays by bKash/Nagad/bank transfer using the instructions in `site_settings`, then submits the transaction ID (+ optional screenshot). Israt confirms in the CMS. This is realistic for a solo artist in Bangladesh.
- **v2 (optional, if international clients matter):** card/PayPal via a hosted checkout with signed webhooks (verify signature, idempotent handler, store raw event id).
- Never trust the client for amounts: totals are computed server-side from `order_line_items`.

> **Open decision for the owner:** which payment methods does Israt actually want to accept, and what deposit % (default 50%)?

---

## 7. Public site (customer-facing)

Each route sets its own `head()` (title, description, OG/Twitter tags, canonical).

| Route | Purpose |
|---|---|
| `/` | Hero, featured works, commission status badge ("Open"/"Closed"/"Waitlist"), short about, CTA, testimonials |
| `/gallery` | Masonry/grid, filter by category/series/tag, search, pagination or infinite scroll with URL-synced filters |
| `/gallery/$slug` | Artwork detail, lightbox with keyboard/swipe nav, process images, related works, "Commission something like this" CTA (prefills type) |
| `/series/$slug` | Collection pages |
| `/commissions` | What's offered, price list from `commission_types`, process steps, turnaround, FAQs, terms summary |
| `/commissions/request` | Multi-step request form (type → options → brief + references → contact → terms → review). Autosave draft locally, show live price estimate |
| `/order/$orderNumber?token=` | Customer tracking page: status timeline, quote accept, messages, uploads, payment, downloads |
| `/about` | Artist story, portrait, social links |
| `/contact` | Contact form with spam protection |
| `/faq`, `/terms`, `/privacy`, `/refunds` | Editable content pages |
| `/sitemap.xml`, `/robots.txt` | Generated from published content |
| `*` | Friendly 404; route-level error boundaries |

Cross-cutting requirements:

- **SEO:** SSR metadata per page, JSON-LD (`VisualArtwork`/`Person`/`WebSite`), OG image per artwork, sitemap including artworks and series.
- **Image performance:** responsive `srcset`/`sizes`, `loading="lazy"` below the fold, explicit width/height or `aspect-ratio` (no layout shift), blur/dominant-color placeholder. Lighthouse targets: Performance ≥ 90 mobile, Accessibility ≥ 95.
- **Accessibility:** meaningful `alt` (required in CMS), visible focus rings, trap focus in dialogs/lightbox, `prefers-reduced-motion`, contrast AA, form errors announced.
- **Anti-spam:** honeypot + server-side rate limiting on request/contact forms; add Cloudflare Turnstile (or similar) if abuse appears.
- **Image theft deterrent (light):** optional watermark on previews and right-click-free large views are cosmetic, so keep full-res originals private. Gallery serves web-size variants only.
- **Privacy:** minimal customer data, a privacy page, no analytics beyond a privacy-friendly one (e.g. Plausible/Umami), and a cookie notice only if cookies require it.

---

## 8. Admin CMS (`/admin`)

Guided by one principle: **Israt can run the whole site without a developer.** Plain labels, big tap targets, undo/confirm for destructive actions, helpful empty states, works on a phone.

### Modules

1. **Dashboard:** counts of new requests, quotes awaiting response, payments to confirm, orders due this week, unread messages; revenue chart (`recharts`); "Needs your attention" list as the home screen.
2. **Gallery manager**
   - Grid/list with search, filters (status, category, series), bulk select (publish, unpublish, archive, move category, delete).
   - **Create/edit artwork:** multi-image drag-and-drop upload, reorder with `@dnd-kit`, choose cover, required alt text per image, process/detail image kinds, title/slug (auto, editable), description, medium, year, size, category/series/tags, availability (display only / for sale / sold / commission example), optional price, featured toggle, draft → published (+ optional scheduled publish), SEO fields with a live preview.
   - **Client-side image pipeline:** validate type/size, compress and generate variants (e.g. 480 / 960 / 1600 px webp) before upload; store dimensions.
   - **Drag to reorder** whole gallery and featured list; persist `sort_order`.
   - Categories, series, and tags management.
3. **Commission settings:** open/closed toggle and max active orders, waitlist, deposit %, edit commission types and options (price, turnaround, revision limit, example artworks), reorder, activate/deactivate.
4. **Orders:** table + kanban by status, filters, search by order number/name/email. Order detail with status timeline, brief, references, line items/quote builder, messaging thread with attachments, WIP/final uploads, payment confirm/reject, internal notes, revision counter, "create gallery artwork from this order" action, export order summary (PDF/print).
5. **Messages:** contact-form inbox with status (new/handled), reply by email link.
6. **Content:** rich-text editors for About, Terms (versioned), Privacy, Refunds, FAQ list, testimonials (approve/feature), hero and announcement banner, social links.
7. **Settings:** brand name/tagline, contact email, payment instructions, currency, SEO defaults, email templates (preview + edit text), user management (invite/remove admins), backup/export (CSV of orders, JSON of content).
8. **Audit log:** read-only list of admin actions.

### Admin UX standards

- Autosave drafts; "unsaved changes" guard.
- Optimistic updates with rollback on failure.
- Toasts for success/failure; inline field validation.
- Every list: loading skeletons, empty state with a primary action, pagination.
- Keyboard-accessible tables and dialogs.
- Never expose raw IDs or JSON to the user.

---

## 9. Notifications and email

Transactional email via a provider (e.g. Resend/Postmark) called from a server function or Edge Function. API key in server secrets only.

| Event | To |
|---|---|
| Request received (with tracking link) | Customer |
| New request / payment proof / customer message / quote accepted | Artist |
| Quote sent, deposit confirmed, new WIP preview, revision done, final ready, delivered | Customer |
| Reminders (unpaid quote/deposit, awaiting feedback, deadline soon) | Customer / Artist |
| Contact form message | Artist |

Templates are plain, branded, mobile-friendly, and include the tracking link. Never put the access token in logs. Include an unsubscribe/reply-to where relevant. In-app unread badges in admin complement email.

---

## 10. Security checklist (run before every release)

- [ ] RLS enabled and tested for each table with anon, customer-token, admin, and unrelated-user perspectives.
- [ ] No `service_role` or provider secret in client bundle, git, or `.env` committed.
- [ ] Storage buckets have correct public/private settings and policies; signed URLs expire quickly (≤ 15 min).
- [ ] All inputs validated with zod server-side; uploads checked for MIME, size, and count.
- [ ] Order access tokens are long (≥ 32 bytes random), unique, compared safely, and revocable (admin can regenerate).
- [ ] Rate limits on order, contact, token-lookup, and login endpoints.
- [ ] Rich text is sanitised before render (no raw `dangerouslySetInnerHTML` of user content).
- [ ] Security headers set (CSP, X-Content-Type-Options, Referrer-Policy, frame protections).
- [ ] Admin actions logged. Admin invite flow cannot be used to self-escalate.
- [ ] Dependencies reviewed; pin versions you rely on.

---

## 11. Phased roadmap

Work in phases. Finish and verify a phase before starting the next. At the end of each phase, update `docs/` and the README.

**Phase 0: Audit & hardening** (§2). *Done when:* AUDIT.md written, `.env` untracked, `.env.example` added, README rewritten, typecheck/lint/build pass.

**Phase 1: Foundation.** Roles + `has_role`, `site_settings`, admin login (invite-only), guarded `/admin` layout, base layout/nav/footer, design tokens. *Done when:* only an admin can reach `/admin`, verified with a non-admin account.

**Phase 2: Gallery + CMS.** Gallery tables, buckets, image pipeline, admin gallery manager, public `/gallery` and detail pages with lightbox, SEO metadata. *Done when:* Israt can upload, reorder, publish, and unpublish artwork with no code, and it appears correctly on the public site.

**Phase 3: Commission catalogue + request form.** Commission types/options CMS, public commissions page, multi-step request form, slot limits, confirmation email, order record created. *Done when:* a test request creates an order, emails both sides, and respects the closed/slot rules.

**Phase 4: Order management + customer tracking.** State machine, admin orders (table/kanban/detail), quote builder, messaging, file uploads, token-based tracking page, status history. *Done when:* a full order can travel request → quote → accepted using only the UI, and invalid transitions are rejected by the DB.

**Phase 5: Payments + delivery.** Payment methods, proof submission, admin confirm/reject, final-payment gate, signed-URL delivery, refunds. *Done when:* a final file cannot be downloaded before the final payment is confirmed (tested).

**Phase 6: Content + polish.** About/FAQ/Terms/testimonials editors, contact inbox, reminders, dashboard charts, audit log, sitemap/robots/JSON-LD, performance and accessibility pass, 404/error pages.

**Phase 7: Launch.** Production Supabase project, env/secrets, custom domain, transactional-email domain verification (SPF/DKIM), backups, analytics, final security checklist (§10), owner handover.

### Optional later

Prints/shop for finished works, waitlist signup, commission gift cards, Bangla/English language toggle, customer accounts with order history, Instagram feed embed, discount codes, per-artwork likes/views.

---

## 12. Definition of done (every task)

1. Feature works on mobile and desktop, with loading/empty/error states.
2. Inputs validated (zod) client- and server-side; RLS verified for the touched tables.
3. `bun run lint`, `bunx tsc --noEmit`, and `bun run build` pass.
4. Pure logic (state machine, pricing, slugs) has Vitest tests.
5. No new `any`, no hard-coded colors/secrets, no dead code or leftover console logs.
6. Docs updated (README/`docs/`) if behavior, env vars, or schema changed.
7. Small, conventional commit(s); no history rewrites.

## 13. Questions to confirm with the owner (don't guess; ask once, record answers in `docs/DECISIONS.md`)

- Final brand name and domain (Isratart vs Kexart).
- Payment methods and deposit percentage; currency display (BDT only, or also USD).
- Commission types, price ranges, turnaround, and revision policy.
- Maximum concurrent commissions, and whether a waitlist is wanted.
- Usage/licensing terms (personal vs commercial) and refund/cancellation policy text.
- Whether prints or ready-made artworks will be sold.
- Languages (English only or English + Bangla).
- Who receives notification emails, and which email address sends them.
