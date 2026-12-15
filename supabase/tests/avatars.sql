-- Cases for the profile photo rules, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: a player uploads photos into their own folder, up to three files
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
grant insert, select on storage.objects to authenticated; grant usage on sequence storage.objects_id_seq to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/a.webp');
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/b.webp');
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/c.webp');
select count(*) from storage.objects
-- case: FAIL a fourth file in the folder
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
grant insert, select on storage.objects to authenticated; grant usage on sequence storage.objects_id_seq to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/a.webp');
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/b.webp');
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/c.webp');
insert into storage.objects (bucket_id, name) values ('avatars', '11111111-1111-1111-1111-111111111111/d.webp')
-- case: FAIL a photo in someone else's folder
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
grant insert, select on storage.objects to authenticated; grant usage on sequence storage.objects_id_seq to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into storage.objects (bucket_id, name) values ('avatars', '22222222-2222-2222-2222-222222222222/a.webp')
-- case: the bucket keeps its size and type limits
select file_size_limit, allowed_mime_types from storage.buckets where id = 'avatars'
