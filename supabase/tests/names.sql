-- case: FAIL taking a nickname someone just gave up
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
update public.profiles set nickname = 'Ann_A' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set nickname = 'Ann_B' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set nickname = 'ann_a' where id = '22222222-2222-2222-2222-222222222222'
-- case: the person who gave a nickname up can take it back
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
update public.profiles set nickname = 'Ann_A' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set nickname = 'Ann_B' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set nickname = 'Ann_A' where id = '11111111-1111-1111-1111-111111111111' returning nickname
