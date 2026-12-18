-- Profiles: one row per account, holding what follows the learner to every device.
-- A trigger creates the row at sign-up; the app only reads it and updates two columns.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- null = not chosen yet; the app then fills it from the visitor's current settings.
  english_level text check (
    english_level in ('beginner', 'elementary', 'pre-intermediate', 'intermediate', 'upper-intermediate', 'advanced')
  ),
  ui_language text check (ui_language in ('uk', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per account: English level and interface language.';

-- Row Level Security: nobody sees or changes another person's profile.
alter table public.profiles enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "Update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policy: the trigger below inserts, and deleting the account deletes the row.
-- Signed-in users may change only these two columns, never id or the timestamps.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (english_level, ui_language) on public.profiles to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Accounts created before this migration get their profile too.
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

select private.record_migration('20261215100000_profiles');
