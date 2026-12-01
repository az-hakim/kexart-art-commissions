-- Intrinsic size of the uploaded artwork image, so the public pages can reserve the
-- right space before the bytes arrive and build a responsive srcset.
alter table public.artworks
  add column if not exists image_width int not null default 0,
  add column if not exists image_height int not null default 0;

comment on column public.artworks.image_width is 'Pixel width of the largest stored image variant.';
comment on column public.artworks.image_height is 'Pixel height of the largest stored image variant.';
