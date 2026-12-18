-- Role: how someone uses Lexiplay, chosen at sign-up ("I want to learn" or "I'm a teacher").
-- Nothing depends on it yet; teacher features come later.
--
-- null = not chosen yet (people who signed up before this migration). The app treats that as "student" and asks once.
--
-- Only 'student' and 'teacher' can ever be stored here, by anyone: the check constraint holds for every write,
-- whoever makes it. A privileged role (admin, or a verified teacher) must NOT be added to this column, because people
-- can change their own role; it belongs in its own table or column that only the service role can write.

alter table public.profiles
  add column role text check (role in ('student', 'teacher'));

-- The person may change their own role (the "Update own profile" policy already limits writes to their own row).
grant update (role) on public.profiles to authenticated;

-- New accounts: take the role chosen in the sign-up form. It arrives as user metadata, which the person controls,
-- so anything but the two allowed values is ignored (the account then gets the default and is asked later).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, role)
  values (new.id, case when chosen in ('student', 'teacher') then chosen end);
  return new;
end;
$$;

select private.record_migration('20261215130000_roles');
