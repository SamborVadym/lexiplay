-- Profile photos: at most 3 files in a person's folder, so storage can't be filled up by uploading over and over.
-- The app keeps one photo: it uploads the new one, then deletes the old one, so a folder briefly holds two.
-- The bucket already refuses files over 512 KB and anything but WebP or JPEG (20261215110000_avatars.sql);
-- this adds the count, which the bucket settings can't express.

-- How many files a person has in the avatars bucket. Security definer, so the count sees all of the folder's files
-- regardless of the caller's policies, and the policy below doesn't query its own table under RLS.
create function public.avatar_file_count(owner uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from storage.objects where bucket_id = 'avatars' and (storage.foldername(name))[1] = owner::text;
$$;

revoke execute on function public.avatar_file_count(uuid) from public, anon;
grant execute on function public.avatar_file_count(uuid) to authenticated;

drop policy "Avatars: owner uploads into own folder" on storage.objects;

create policy "Avatars: owner uploads into own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.avatar_file_count((select auth.uid())) < 3
  );

select private.record_migration('20261215160000_avatar_limits');
