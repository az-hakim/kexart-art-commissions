# Data model

Two sections: what exists **now** (migrations `20261003074220`, `20261003074241`,
`20261005182316`, `20261129090000`, `20261129100000`, `20261129100500`,
`20261129120000`, `20261130090000`) and the **target** model from `AGENTS.md` §5 that
later phases migrate towards.

`20261129120000_followups.sql` is the post-launch migration: soft delete, commission
slots, insert throttling, the quote/tracking columns and RPCs, and `error_logs`.
`20261130090000_admin_audit_log.sql` adds the admin activity log and its triggers.

## Current schema

### Auth & roles

| Table                                                                 | Notes                                                                                                                                                                                               |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_roles`                                                          | `user_id` → `auth.users(id)` on delete cascade, `role app_role`, unique per pair. RLS: a user reads own rows, staff read all.                                                                       |
| `has_role(uuid, app_role)`                                            | `security definer`. EXECUTE granted to `authenticated` and `anon` (see AUDIT #1).                                                                                                                   |
| `is_admin()`                                                          | True when the caller holds `admin` or `super_admin`; used by every studio policy.                                                                                                                   |
| `claim_first_admin()`                                                 | Bootstrap only: allowed when the project has exactly one account and no staff role.                                                                                                                 |
| `grant_admin_by_email(text)` / `revoke_admin(uuid)` / `list_admins()` | Team page RPCs; all require the caller to be staff. `revoke_admin` refuses self-removal and removing the last admin.                                                                                |
| `request_ip()` / `throttle_hit(bucket, identifier, max, window)`      | Read the caller's forwarded IP and record one hit per allowed submission. `throttle_hit` raises `P0001` when a window is full; EXECUTE is revoked from every API role so only the triggers call it. |

`app_role` values: `super_admin`, `admin`, `customer` (plus the legacy `user`). Enum values
are added in `20261129100000_phase1_role_values.sql` and only referenced through
`role::text` comparisons afterwards, because Postgres cannot use a new enum value in the
transaction that creates it.

### Content

| Table                    | Key columns                                                                                                                                                                                                                                                                                                                           | RLS                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `site_settings`          | single row `id = 1`: hero copy/image, about copy/image/quote, `process_steps jsonb`, `stats jsonb`, commission intro/availability/turnaround/price, contact email, socials, newsletter text, `commissions_open boolean`, `max_active_commissions int` (default 4, `0` = unlimited), `waitlist_text` (shown when closed), `updated_at` | public read, admin update                             |
| `artworks`               | `title, category, year, medium, description, image_url, sold, featured, for_sale, price text, dimensions, sort_order, created_at, deleted_at`                                                                                                                                                                                         | public read **where `deleted_at is null`**, admin all |
| `artwork_images`         | `artwork_id (cascade), image_url, sort_order`                                                                                                                                                                                                                                                                                         | public read, admin all                                |
| `testimonials`           | `quote, author, role, visible, sort_order`                                                                                                                                                                                                                                                                                            | public read where `visible`, admin all                |
| `newsletter_subscribers` | `email unique, created_at`                                                                                                                                                                                                                                                                                                            | anon insert (validated), admin read/delete            |

### Requests

| Table                 | Key columns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | RLS                                                                                                                                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `commissions`         | `name, email, inquiry_type, message, status ('new','in_discussion','accepted','deposit_review','in_progress','completed','declined'), notes, artwork_id, created_at` plus the tracking columns: `access_token text not null unique` (64 chars), `quoted_total`, `deposit_amount`, `eta`, `public_note` (all `text`, default `''`), `updated_at`, and the deposit columns `deposit_method ('','bkash','nagad')`, `deposit_reference` (≤60), `deposit_proof` (≤500), `deposit_submitted_at`, `deposit_confirmed_at`, `deposit_rejected_at` | anon insert (`status='new'`, `notes=''`) behind `guard_commission_insert`; deposits arrive only through `submit_commission_deposit(token, method, reference, proof)`; admin read/update/delete |
| `commission_messages` | `commission_id (cascade), sender ('customer','artist'), body (1–4000), created_at`                                                                                                                                                                                                                                                                                                                                                                                                                                                       | admin all; customers reach it only through the token RPCs, never by table access                                                                                                               |
| `submission_throttle` | `bucket, identifier, created_at`, pruned to 2 days on every hit                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | **no policies** — only the security-definer functions touch it                                                                                                                                 |
| `error_logs`          | `message (1–2000), stack (≤8000), path (≤300), user_agent (≤500), created_at`                                                                                                                                                                                                                                                                                                                                                                                                                                                            | anon/authenticated insert behind `guard_error_insert`, admin read                                                                                                                              |
| `admin_audit_log`     | `actor_id, actor_email, action ('insert','update','delete'), entity, entity_id, changed jsonb, created_at` (append-only, indexed by `created_at desc`)                                                                                                                                                                                                                                                                                                                                                                                   | admin read only; **no** client insert/update/delete — `log_admin_change()` writes it                                                                                                           |

### Insert guards

| Trigger                   | Table                    | Enforces                                                                                                                                           |
| ------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `guard_commission_insert` | `commissions`            | `commissions_open`, active count < `max_active_commissions`, 4 per IP per hour, 1 per email per 2 minutes                                          |
| `guard_newsletter_insert` | `newsletter_subscribers` | 12 per IP per hour, 1 per email per 30 seconds                                                                                                     |
| `guard_error_insert`      | `error_logs`             | 20 per IP per 10 minutes                                                                                                                           |
| `log_admin_change`        | 8 studio tables          | Logs staff inserts/updates/deletes to `admin_audit_log`; skips non-staff callers, `updated_at`-only saves, `access_token`, and text over 300 chars |

### Customer-facing RPCs

| Function                              | Granted to          | Notes                                                                                                                                       |
| ------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_commission_by_token(text)`       | anon, authenticated | Returns JSON with name, type, status, brief, quote fields, public note and messages. Null for tokens shorter than 32 chars or unknown rows. |
| `post_commission_message(text, text)` | anon, authenticated | Appends a `customer` message; refuses closed (`completed`, `declined`) commissions and throttles 20 per IP per hour.                        |

### Storage

| Bucket     | Visibility  | Policies                                                                      |
| ---------- | ----------- | ----------------------------------------------------------------------------- |
| `artworks` | public read | public select; admin insert/update/delete. 10 MB limit, image MIME allowlist. |

## Gaps versus the target model

Nothing below exists yet; it is Phase 3–5 work and should be added as new migrations,
never by editing the files above.

- **Orders:** `commission_orders`, `order_line_items`, `order_files`,
  `order_status_history`, `payments` — plus `KX-YYYY-NNNN` order numbers. The token-based
  tracking link and the customer↔artist message thread exist in the lean form described
  above (`access_token`, `commission_messages`), not as `order_messages`.
- **Catalogue:** `commission_types`, `commission_options`, `categories`, `series`, `tags`.
- **Content:** `pages` (versioned terms), `faqs`, `contact_messages`. (`admin_audit_log`
  exists; it stores a per-row change log rather than the `diff` shape sketched in the
  target model.)
- **Artwork fields:** `slug`, `status`, `availability`, `price_minor` + `currency`,
  `published_at`, SEO fields; `artwork_images.alt_text` (required), `width`, `height`,
  `is_cover`, `kind`. (`deleted_at` and its filtered public policy are done.)
- **Roles:** done in Phase 1 (values, `is_admin()`, cascade FK).
- **Storage:** private `order-references`, `order-deliverables`, `payment-proofs` buckets
  served through short-lived signed URLs, and a public `site-assets` bucket.

## Invariants

1. RLS enabled on every table, with no `using (true)` on writes.
2. Public reads see only published, non-deleted rows.
3. Roles are never stored on a user-editable table or column.
4. Money is integer minor units plus a currency code.
5. Applied migrations are immutable; changes ship as new timestamped files.
