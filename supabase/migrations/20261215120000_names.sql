-- Name and nickname.
-- first_name and last_name are private (only their owner reads them); the nickname is public.
-- Others will see the nickname, or the first name when there is no nickname, and never the email or the last name.

alter table public.profiles
  add column first_name text
    constraint profiles_first_name_length check (first_name is null or char_length(first_name) between 1 and 40),
  add column last_name text
    constraint profiles_last_name_length check (last_name is null or char_length(last_name) between 1 and 40),
  -- 3 to 20 characters: Latin or Ukrainian letters, digits, "_", "." and "-" (the app checks the same rule).
  add column nickname text
    constraint profiles_nickname_format check (nickname is null or nickname ~ '^[A-Za-z0-9_.А-ЩЬЮЯЄІЇҐа-щьюяєіїґ-]{3,20}$');

-- A nickname belongs to one person, whatever the letter case ("Olena" and "olena" are the same).
create unique index profiles_nickname_unique on public.profiles (lower(nickname)) where nickname is not null;

grant update (first_name, last_name, nickname) on public.profiles to authenticated;

-- What other people may see of a profile (for leaderboards and statistics later): the public name and the photo.
-- It runs with the view owner's rights, so it can show other people's rows while exposing only these columns.
create view public.public_profiles as
  select id, coalesce(nickname, first_name) as public_name, avatar_path
  from public.profiles;

comment on view public.public_profiles is 'Public part of a profile: nickname (or first name) and photo. Never email or last name.';

revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;

select private.record_migration('20261215120000_names');
