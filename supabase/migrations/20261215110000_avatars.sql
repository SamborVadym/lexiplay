-- Profile photos: a public Storage bucket "avatars" where each person may write only inside their own folder
-- (<user id>/...), and the current photo's path on the profile.
-- The app shrinks every photo to a 256 px square (WebP, or JPEG where the browser can't write WebP) before uploading.

-- 1. The bucket: anyone can view a photo by its URL; uploads are limited to small WebP/JPEG files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Who may do what with the files (storage.objects already has Row Level Security on).
-- Viewing goes through the public URL, so the read policy only lets the owner list and manage their own files.
create policy "Avatars: owner reads own files" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatars: owner uploads into own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatars: owner replaces own files" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatars: owner deletes own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. The current photo on the profile: a path inside the owner's own folder, or null for none.
alter table public.profiles
  add column avatar_path text
  constraint profiles_avatar_path_own_folder check (
    avatar_path is null or (avatar_path like id::text || '/%' and length(avatar_path) <= 200)
  );

grant update (avatar_path) on public.profiles to authenticated;

select private.record_migration('20261215110000_avatars');
