alter table public.site_settings
  add column if not exists hero_image_url text not null default '',
  add column if not exists about_image_url text not null default '',
  add column if not exists about_quote text not null default 'Art is not what you see, but what you make others see.',
  add column if not exists about_quote_author text not null default 'Edgar Degas',
  add column if not exists process_intro text not null default 'How I Work',
  add column if not exists process_steps jsonb not null default '[
    {"title":"Inquiry","text":"Share your vision, subject, and preferred medium through the commission form. Include dimensions, budget, and where the piece will live."},
    {"title":"Concept","text":"I develop a mood board and sketch directions for your approval. We refine the palette and composition together."},
    {"title":"Creation","text":"The piece is painted by hand, with progress updates shared at each stage."},
    {"title":"Delivery","text":"The final piece is varnished, signed, framed if requested, and shipped with a certificate of authenticity."}
  ]'::jsonb,
  add column if not exists stats jsonb not null default '[{"value":"120+","label":"Artworks"},{"value":"18","label":"Exhibitions"},{"value":"40+","label":"Collectors"}]'::jsonb,
  add column if not exists newsletter_text text not null default 'New works, exhibitions and open commission slots — a few times a year.';

alter table public.artworks
  add column if not exists price text not null default '',
  add column if not exists for_sale boolean not null default false,
  add column if not exists dimensions text not null default '';

alter table public.commissions
  add column if not exists artwork_id uuid references public.artworks(id) on delete set null;

create table public.artwork_images (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  image_url text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.artwork_images to anon, authenticated;
grant insert, update, delete on public.artwork_images to authenticated;
grant all on public.artwork_images to service_role;
alter table public.artwork_images enable row level security;
create policy "Public read artwork images" on public.artwork_images for select to anon, authenticated using (true);
create policy "Admins manage artwork images" on public.artwork_images for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  author text not null,
  role text not null default '',
  visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;
grant all on public.testimonials to service_role;
alter table public.testimonials enable row level security;
create policy "Public read visible testimonials" on public.testimonials for select to anon, authenticated
  using (visible or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage testimonials" on public.testimonials for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

insert into public.testimonials (quote, author, role, sort_order) values
  ('The portrait Israt painted of my mother is the most treasured thing in our home.', 'Nadia K.', 'Private collector, London', 1),
  ('She listened closely and turned a vague idea into a piece that feels made for our space.', 'Arif & Sara', 'Commission client, Dhaka', 2);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
alter table public.newsletter_subscribers enable row level security;
create policy "Anyone can subscribe" on public.newsletter_subscribers for insert to anon, authenticated
  with check (length(email) between 3 and 255 and position('@' in email) > 1);
create policy "Admins read subscribers" on public.newsletter_subscribers for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete subscribers" on public.newsletter_subscribers for delete to authenticated using (public.has_role(auth.uid(), 'admin'));