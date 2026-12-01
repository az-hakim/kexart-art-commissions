-- Brand decision (2026-11-30): the studio is **IsratArt**, the artist is **Israt Jahan**.
--
-- The seeded row spelled the surname "Rahman". Only rows still holding the old values are
-- touched, so copy the owner has already edited in /admin/site is never overwritten.

alter table public.site_settings alter column hero_last_name set default 'Jahan';
alter table public.site_settings alter column about_title set default 'Israt Jahan';

update public.site_settings set hero_last_name = 'Jahan'
 where hero_last_name = 'Rahman';

update public.site_settings set about_title = 'Israt Jahan'
 where about_title = 'Israt Rahman';

update public.site_settings
   set about_bio = replace(about_bio, 'Israt Rahman', 'Israt Jahan')
 where about_bio like '%Israt Rahman%';
