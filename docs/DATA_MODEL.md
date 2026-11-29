# Data model

Two sections: what exists **now** (migrations `20261003074220`, `20261003074241`,
`20261005182316`, `20261129090000`) and the **target** model from `AGENTS.md` §5 that
later phases migrate towards.

## Current schema

### Auth & roles

| Table                                                                 | Notes                                                                                                                         |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `user_roles`                                                          | `user_id` → `auth.users(id)` on delete cascade, `role app_role`, unique per pair. RLS: a user reads own rows, staff read all. |
| `has_role(uuid, app_role)`                                            | `security definer`. EXECUTE granted to `authenticated` and `anon` (see AUDIT #1).                                             |
| `is_admin()`                                                          | True when the caller holds `admin` or `super_admin`; used by every studio policy.                                             |
| `claim_first_admin()`                                                 | Bootstrap only: allowed when the project has exactly one account and no staff role.                                           |
| `grant_admin_by_email(text)` / `revoke_admin(uuid)` / `list_admins()` | Team page RPCs; all require the caller to be staff. `revoke_admin` refuses self-removal and removing the last admin.          |

`app_role` values: `super_admin`, `admin`, `customer` (plus the legacy `user`). Enum values
are added in `20261129100000_phase1_role_values.sql` and only referenced through
`role::text` comparisons afterwards, because Postgres cannot use a new enum value in the
transaction that creates it.

### Content

| Table                    | Key columns                                                                                                                                                                                               | RLS                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `site_settings`          | single row `id = 1`: hero copy/image, about copy/image/quote, `process_steps jsonb`, `stats jsonb`, commission intro/availability/turnaround/price, contact email, socials, newsletter text, `updated_at` | public read, admin update                  |
| `artworks`               | `title, category, year, medium, description, image_url, sold, featured, for_sale, price text, dimensions, sort_order, created_at`                                                                         | public read, admin all                     |
| `artwork_images`         | `artwork_id (cascade), image_url, sort_order`                                                                                                                                                             | public read, admin all                     |
| `testimonials`           | `quote, author, role, visible, sort_order`                                                                                                                                                                | public read where `visible`, admin all     |
| `newsletter_subscribers` | `email unique, created_at`                                                                                                                                                                                | anon insert (validated), admin read/delete |

### Requests

| Table         | Key columns                                                                                                                                         | RLS                                                                |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `commissions` | `name, email, inquiry_type, message, status ('new','in_discussion','accepted','in_progress','completed','declined'), notes, artwork_id, created_at` | anon insert (`status='new'`, `notes=''`), admin read/update/delete |

### Storage

| Bucket     | Visibility  | Policies                                                                      |
| ---------- | ----------- | ----------------------------------------------------------------------------- |
| `artworks` | public read | public select; admin insert/update/delete. 10 MB limit, image MIME allowlist. |

## Gaps versus the target model

Nothing below exists yet; it is Phase 3–5 work and should be added as new migrations,
never by editing the files above.

- **Orders:** `commission_orders`, `order_line_items`, `order_messages`, `order_files`,
  `order_status_history`, `payments` — plus the `access_token` tracking link and
  `KX-YYYY-NNNN` order numbers.
- **Catalogue:** `commission_types`, `commission_options`, `categories`, `series`, `tags`.
- **Content:** `pages` (versioned terms), `faqs`, `contact_messages`, `admin_audit_log`.
- **Artwork fields:** `slug`, `status`, `availability`, `price_minor` + `currency`,
  `published_at`, `deleted_at`, SEO fields; `artwork_images.alt_text` (required),
  `width`, `height`, `is_cover`, `kind`.
- **Roles:** done in Phase 1 (values, `is_admin()`, cascade FK).
- **Storage:** private `order-references`, `order-deliverables`, `payment-proofs` buckets
  served through short-lived signed URLs, and a public `site-assets` bucket.

## Invariants

1. RLS enabled on every table, with no `using (true)` on writes.
2. Public reads see only published, non-deleted rows.
3. Roles are never stored on a user-editable table or column.
4. Money is integer minor units plus a currency code.
5. Applied migrations are immutable; changes ship as new timestamped files.
