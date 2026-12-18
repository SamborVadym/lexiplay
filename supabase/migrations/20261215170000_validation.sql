-- Stricter checks on what people type, the same rules as the app (src/utils/identity.ts), so a client that skips the
-- app's checks still can't store odd values. The new constraints are NOT VALID: they hold for every new or changed
-- row, and rows saved before them are left alone (so this runs even if an old value would not pass).

-- Names: letters (Latin, including accented ones, and Ukrainian), spaces between words, apostrophes and hyphens; at
-- least one letter; no spaces at the ends or two in a row. No emoji, digits, "<>" or invisible characters.
alter table public.profiles
  add constraint profiles_first_name_chars check (
    first_name is null or (
      first_name ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-žА-ЩЬЮЯЄІЇҐа-щьюяєіїґ''’ʼ .-]+$'
      and first_name ~ '[A-Za-zÀ-ÖØ-öø-ÿĀ-žА-ЩЬЮЯЄІЇҐа-щьюяєіїґ]'
      and first_name = btrim(first_name)
      and first_name !~ '  '
    )
  ) not valid,
  add constraint profiles_last_name_chars check (
    last_name is null or (
      last_name ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-žА-ЩЬЮЯЄІЇҐа-щьюяєіїґ''’ʼ .-]+$'
      and last_name ~ '[A-Za-zÀ-ÖØ-öø-ÿĀ-žА-ЩЬЮЯЄІЇҐа-щьюяєіїґ]'
      and last_name = btrim(last_name)
      and last_name !~ '  '
    )
  ) not valid;

-- Nicknames that would look official. Keep in step with RESERVED_NICKNAMES in src/utils/identity.ts.
alter table public.profiles
  add constraint profiles_nickname_reserved check (
    nickname is null or lower(nickname) not in (
      'admin', 'administrator', 'moderator', 'mod', 'support', 'help', 'staff', 'team', 'official', 'system',
      'root', 'owner', 'teacher', 'lexiplay', 'anonymous', 'player', 'null', 'undefined', 'гравець', 'адмін',
      'адміністратор', 'модератор', 'підтримка', 'вчитель'
    )
  ) not valid;

-- Grammar Quiz reports: besides one per question, at most 20 a day per person.
create function public.check_report_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.grammar_question_reports
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'too many reports today' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_report_limit() from public, anon, authenticated;

create trigger grammar_question_reports_limit before insert on public.grammar_question_reports
  for each row execute function public.check_report_limit();

-- Report comments: trimmed, and not just spaces.
alter table public.grammar_question_reports
  add constraint grammar_question_reports_comment_text check (
    comment is null or (comment = btrim(comment) and comment <> '')
  ) not valid;

select private.record_migration('20261215170000_validation');
