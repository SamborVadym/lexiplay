-- Cases for the platform's new name (20261218170000_sokeeable_name), run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: FAIL the new platform name can't be a nickname, whatever the case
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set nickname = 'SoKeeable'
-- case: FAIL the old platform name stays reserved
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set nickname = 'Lexiplay'
-- case: neither name is offered at sign-up, but a nickname that only contains one is
set local role anon;
select not public.nickname_available('Sokeeable') and not public.nickname_available('LEXIPLAY')
  and public.nickname_available('sokeeable_fan') as ok
