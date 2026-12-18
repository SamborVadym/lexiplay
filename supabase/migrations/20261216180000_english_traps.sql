-- English Traps: the bank of traps (false friends, calques, prepositions, mixed-up pairs and typical slips of Ukrainian
-- speakers) and a function that serves 10 random ones. Built like `grammar_questions`: everyone (also signed out) may
-- read the active traps; nobody can change them from the browser. They are added with SQL (supabase/seed/english_traps.sql).

create table public.traps (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('false-friend', 'calque', 'preposition', 'confused-pair', 'grammar')),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1')),
  prompt text not null check (length(btrim(prompt)) between 5 and 300),
  options text[] not null check (public.grammar_options_ok(options)),
  -- Index into `options`, from 0.
  correct_index smallint not null check (correct_index between 0 and 3),
  -- One line on the trap, in Ukrainian.
  explanation_uk text not null check (length(btrim(explanation_uk)) between 5 and 600),
  -- An English sentence that uses the right form.
  example_en text not null check (length(btrim(example_en)) between 5 and 300),
  -- false = hidden from the game (kept, for example while a reported mistake is checked).
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- The same sentence is never added twice (ignoring case and spacing), so the seed can be run again.
create unique index traps_prompt_key on public.traps (lower(btrim(prompt)));

alter table public.traps enable row level security;

create policy "Read active traps" on public.traps
  for select to anon, authenticated
  using (active);

revoke all on public.traps from anon, authenticated;
grant select on public.traps to anon, authenticated;

-- `p_count` random active traps (at most 20), with no two of the same prompt.
create function public.random_traps(p_count int default 10)
returns table (
  id uuid,
  topic text,
  level text,
  prompt text,
  options text[],
  correct_index smallint,
  explanation_uk text,
  example_en text
)
language sql
volatile
security invoker
set search_path = ''
as $$
  select t.id, t.topic, t.level, t.prompt, t.options, t.correct_index, t.explanation_uk, t.example_en
  from public.traps t
  where t.active
  order by random()
  limit least(greatest(p_count, 1), 20);
$$;

revoke execute on function public.random_traps(int) from public;
grant execute on function public.random_traps(int) to anon, authenticated;

select private.record_migration('20261216180000_english_traps');
