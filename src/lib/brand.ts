/**
 * Single source of truth for brand strings in code.
 *
 * The goal (AGENTS.md §1) is for these to live in `site_settings`; that needs a schema
 * change plus regenerated Supabase types, so it is tracked in docs/DECISIONS.md. Until
 * then every component imports from here instead of hard-coding the name.
 */
export const BRAND = {
  /** Short wordmark shown in the header and page titles. */
  name: "IsratArt",
  /** Secondary word after the wordmark. */
  suffix: "Studio",
  /** Longer form for copyright lines and prose. */
  legalName: "IsratArt Studio",
  /** Fallback when `site_settings.contact_email` is empty. */
  contactEmail: "ishratj500@gmail.com",
  /** Used in page titles as `<page> — <titleSuffix>`. */
  titleSuffix: "IsratArt",
} as const;
