-- English Grammar Quiz: the question bank, a function that serves 10 random questions for a level, and reports of mistakes.
--
-- The questions live in the database, not in the app's code. Everyone (also signed out) may read the active ones; nobody
-- can change them from the browser: they are added with SQL (the SQL Editor or a seed file), which bypasses the API rules.
-- Note that a question's correct answer is readable by everyone: it is a learning quiz, not an exam.

-- Helpers ------------------------------------------------------------------------------------------------------------

-- True when the options are exactly four different, non-empty texts.
create function public.grammar_options_ok(options text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(options) = 4
    and not exists (select 1 from unnest(options) as option where option is null or btrim(option) = '')
    and (select count(distinct option) from unnest(options) as option) = 4;
$$;

-- Questions ----------------------------------------------------------------------------------------------------------

create table public.grammar_questions (
  id uuid primary key default gen_random_uuid(),
  -- A short slug such as `present-perfect`. Results are grouped by it.
  topic text not null check (topic ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(topic) <= 40),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1')),
  prompt text not null check (length(btrim(prompt)) between 5 and 300),
  options text[] not null check (public.grammar_options_ok(options)),
  -- Index into `options`, from 0.
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation_uk text not null check (length(btrim(explanation_uk)) between 5 and 600),
  explanation_en text not null check (length(btrim(explanation_en)) between 5 and 600),
  -- false = hidden from the quiz (kept, for example while a reported mistake is checked).
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- The same sentence is never added twice (ignoring case and spacing).
create unique index grammar_questions_prompt_key on public.grammar_questions (lower(btrim(prompt)));
create index grammar_questions_level_idx on public.grammar_questions (level) where active;

alter table public.grammar_questions enable row level security;

create policy "Read active questions" on public.grammar_questions
  for select to anon, authenticated
  using (active);

revoke all on public.grammar_questions from anon, authenticated;
grant select on public.grammar_questions to anon, authenticated;

-- What a signed-in person has been asked, so the next quizzes prefer questions they haven't seen. Only the function
-- below reads or writes it (RLS is on and there is no policy, so the API can't touch it).
create table public.grammar_seen (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.grammar_questions (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.grammar_seen enable row level security;
revoke all on public.grammar_seen from anon, authenticated;

-- Random questions -----------------------------------------------------------------------------------------------------

-- `p_count` random active questions for a level: from the level and the one below it first, and within that the ones the
-- signed-in person hasn't seen, then the ones seen longest ago. If the level has too few questions, it tops up from
-- the nearest ones, so the result is always `p_count` rows while the bank is big enough. Signed-in callers get what they
-- were served recorded. It runs with its owner's rights because `grammar_seen` is closed to the API.
create function public.random_grammar_questions(p_level text, p_count int default 10)
returns table (
  id uuid,
  topic text,
  level text,
  prompt text,
  options text[],
  correct_index smallint,
  explanation_uk text,
  explanation_en text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  levels constant text[] := array['A1', 'A2', 'B1', 'B2', 'C1'];
  level_index int := array_position(levels, p_level);
  amount int := least(greatest(coalesce(p_count, 10), 1), 20);
  person uuid := auth.uid();
begin
  if level_index is null then
    raise exception 'Unknown level: %', p_level using errcode = '22023';
  end if;

  return query
    with picked as (
      select q.*
      from public.grammar_questions as q
      left join public.grammar_seen as s on s.question_id = q.id and s.user_id = person
      where q.active
      order by
        -- the level and the one below it first, then the nearest others
        case when array_position(levels, q.level) between level_index - 1 and level_index then 0 else 1 end,
        case when array_position(levels, q.level) between level_index - 1 and level_index then 0
             else abs(array_position(levels, q.level) - level_index) end,
        -- never seen first, then seen longest ago
        s.seen_at nulls first,
        random()
      limit amount
    ),
    -- Signed-in callers get what they were served recorded (runs even though nothing reads it).
    recorded as (
      insert into public.grammar_seen (user_id, question_id)
        select person, picked.id from picked where person is not null
      on conflict (user_id, question_id) do update set seen_at = now()
      returning 1
    )
    select p.id, p.topic, p.level, p.prompt, p.options, p.correct_index, p.explanation_uk, p.explanation_en
    from picked as p
    order by random();
end;
$$;

revoke all on function public.random_grammar_questions(text, int) from public;
grant execute on function public.random_grammar_questions(text, int) to anon, authenticated;

-- Reports of mistakes ------------------------------------------------------------------------------------------------

create table public.grammar_question_reports (
  id bigint generated always as identity primary key,
  question_id uuid not null references public.grammar_questions (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('wrong_answer', 'unclear', 'typo', 'other')),
  comment text check (comment is null or length(comment) <= 500),
  created_at timestamptz not null default now(),
  -- One report per person and question, so nobody can flood the list.
  unique (question_id, user_id)
);

alter table public.grammar_question_reports enable row level security;

-- Signed-in people send a report as themselves. Nobody reads or changes reports through the API; the owner reads them in
-- the dashboard.
create policy "Report a question" on public.grammar_question_reports
  for insert to authenticated
  with check (user_id = (select auth.uid()));

revoke all on public.grammar_question_reports from anon, authenticated;
grant insert (question_id, reason, comment) on public.grammar_question_reports to authenticated;
