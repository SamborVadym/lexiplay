-- Picture Match, a game for kids: a big picture (an emoji) and three English words; the child taps the right one. No
-- timer. A wrong word only greys out and the child tries again, so every round ends with all ten pictures named; a star
-- is a picture named on the first try.
--
-- Checked on the server in runs, like the quizzes: a run is one round of ten pictures. start_picture_run picks the ten
-- pictures and the two other words shown with each (from the same group, so a cat comes with a dog and a frog, not with
-- a bus) and hands them out without saying which word is right; answer_picture checks each tap. The picture bank is
-- closed to the API. A round that took at least 1.5 s a picture (a child's pace) counts: its stars are league points
-- and it counts for the achievements. Picture Match has no leaderboard: with no timer, every good round is 10 of 10.
-- Signed-out visitors play runs too; theirs aren't kept. Run once in the SQL Editor.

create table public.picture_words (
  -- The English word as the child sees it ("cat", "ice cream", "T-shirt").
  word text primary key check (word ~ '^[A-Za-z][A-Za-z '' -]*[A-Za-z]$' and length(word) <= 20),
  emoji text not null unique check (length(emoji) between 1 and 8),
  -- The Ukrainian word, shown once the picture is named.
  uk text not null check (uk ~ '^[а-щьюяєіїґʼ'' -]+$' and length(uk) <= 30),
  category text not null check (category in ('animals', 'food', 'things', 'nature', 'transport', 'clothes')),
  active boolean not null default true
);

alter table public.picture_words enable row level security;
-- No policy: the bank is read only by the functions below (the right word must not be readable during a round).
revoke all on public.picture_words from anon, authenticated;

insert into public.picture_words (word, emoji, uk, category) values
  ('cat', '🐱', 'кіт', 'animals'),
  ('dog', '🐶', 'собака', 'animals'),
  ('cow', '🐮', 'корова', 'animals'),
  ('pig', '🐷', 'свиня', 'animals'),
  ('horse', '🐴', 'кінь', 'animals'),
  ('sheep', '🐑', 'вівця', 'animals'),
  ('chicken', '🐔', 'курка', 'animals'),
  ('duck', '🦆', 'качка', 'animals'),
  ('rabbit', '🐰', 'кролик', 'animals'),
  ('mouse', '🐭', 'миша', 'animals'),
  ('frog', '🐸', 'жаба', 'animals'),
  ('fish', '🐟', 'риба', 'animals'),
  ('lion', '🦁', 'лев', 'animals'),
  ('tiger', '🐯', 'тигр', 'animals'),
  ('bear', '🐻', 'ведмідь', 'animals'),
  ('monkey', '🐵', 'мавпа', 'animals'),
  ('elephant', '🐘', 'слон', 'animals'),
  ('giraffe', '🦒', 'жирафа', 'animals'),
  ('zebra', '🦓', 'зебра', 'animals'),
  ('snake', '🐍', 'змія', 'animals'),
  ('owl', '🦉', 'сова', 'animals'),
  ('turtle', '🐢', 'черепаха', 'animals'),
  ('bee', '🐝', 'бджола', 'animals'),
  ('butterfly', '🦋', 'метелик', 'animals'),
  ('penguin', '🐧', 'пінгвін', 'animals'),
  ('fox', '🦊', 'лисиця', 'animals'),
  ('wolf', '🐺', 'вовк', 'animals'),
  ('whale', '🐳', 'кит', 'animals'),
  ('snail', '🐌', 'равлик', 'animals'),
  ('apple', '🍎', 'яблуко', 'food'),
  ('banana', '🍌', 'банан', 'food'),
  ('orange', '🍊', 'апельсин', 'food'),
  ('pear', '🍐', 'груша', 'food'),
  ('grapes', '🍇', 'виноград', 'food'),
  ('strawberry', '🍓', 'полуниця', 'food'),
  ('cherry', '🍒', 'вишня', 'food'),
  ('lemon', '🍋', 'лимон', 'food'),
  ('watermelon', '🍉', 'кавун', 'food'),
  ('pineapple', '🍍', 'ананас', 'food'),
  ('carrot', '🥕', 'морква', 'food'),
  ('tomato', '🍅', 'помідор', 'food'),
  ('potato', '🥔', 'картопля', 'food'),
  ('cucumber', '🥒', 'огірок', 'food'),
  ('corn', '🌽', 'кукурудза', 'food'),
  ('bread', '🍞', 'хліб', 'food'),
  ('cheese', '🧀', 'сир', 'food'),
  ('egg', '🥚', 'яйце', 'food'),
  ('milk', '🥛', 'молоко', 'food'),
  ('cake', '🎂', 'торт', 'food'),
  ('ice cream', '🍦', 'морозиво', 'food'),
  ('pizza', '🍕', 'піца', 'food'),
  ('cookie', '🍪', 'печиво', 'food'),
  ('honey', '🍯', 'мед', 'food'),
  ('candy', '🍬', 'цукерка', 'food'),
  ('chocolate', '🍫', 'шоколад', 'food'),
  ('house', '🏠', 'будинок', 'things'),
  ('chair', '🪑', 'стілець', 'things'),
  ('bed', '🛏️', 'ліжко', 'things'),
  ('door', '🚪', 'двері', 'things'),
  ('key', '🔑', 'ключ', 'things'),
  ('book', '📖', 'книжка', 'things'),
  ('pencil', '✏️', 'олівець', 'things'),
  ('ball', '⚽', 'мʼяч', 'things'),
  ('clock', '⏰', 'годинник', 'things'),
  ('phone', '📱', 'телефон', 'things'),
  ('umbrella', '☂️', 'парасолька', 'things'),
  ('scissors', '✂️', 'ножиці', 'things'),
  ('gift', '🎁', 'подарунок', 'things'),
  ('balloon', '🎈', 'повітряна кулька', 'things'),
  ('teddy bear', '🧸', 'плюшевий ведмедик', 'things'),
  ('cup', '☕', 'чашка', 'things'),
  ('spoon', '🥄', 'ложка', 'things'),
  ('backpack', '🎒', 'рюкзак', 'things'),
  ('computer', '💻', 'компʼютер', 'things'),
  ('television', '📺', 'телевізор', 'things'),
  ('guitar', '🎸', 'гітара', 'things'),
  ('drum', '🥁', 'барабан', 'things'),
  ('candle', '🕯️', 'свічка', 'things'),
  ('bell', '🔔', 'дзвоник', 'things'),
  ('sun', '☀️', 'сонце', 'nature'),
  ('moon', '🌙', 'місяць', 'nature'),
  ('star', '⭐', 'зірка', 'nature'),
  ('cloud', '☁️', 'хмара', 'nature'),
  ('rain', '🌧️', 'дощ', 'nature'),
  ('snowflake', '❄️', 'сніжинка', 'nature'),
  ('rainbow', '🌈', 'веселка', 'nature'),
  ('tree', '🌳', 'дерево', 'nature'),
  ('flower', '🌸', 'квітка', 'nature'),
  ('leaf', '🍁', 'листок', 'nature'),
  ('mountain', '⛰️', 'гора', 'nature'),
  ('fire', '🔥', 'вогонь', 'nature'),
  ('volcano', '🌋', 'вулкан', 'nature'),
  ('cactus', '🌵', 'кактус', 'nature'),
  ('mushroom', '🍄', 'гриб', 'nature'),
  ('wave', '🌊', 'хвиля', 'nature'),
  ('lightning', '⚡', 'блискавка', 'nature'),
  ('snowman', '⛄', 'сніговик', 'nature'),
  ('rose', '🌹', 'троянда', 'nature'),
  ('sunflower', '🌻', 'соняшник', 'nature'),
  ('palm tree', '🌴', 'пальма', 'nature'),
  ('car', '🚗', 'машина', 'transport'),
  ('bus', '🚌', 'автобус', 'transport'),
  ('train', '🚆', 'потяг', 'transport'),
  ('plane', '✈️', 'літак', 'transport'),
  ('ship', '🚢', 'корабель', 'transport'),
  ('boat', '⛵', 'човен', 'transport'),
  ('bike', '🚲', 'велосипед', 'transport'),
  ('truck', '🚚', 'вантажівка', 'transport'),
  ('taxi', '🚕', 'таксі', 'transport'),
  ('tractor', '🚜', 'трактор', 'transport'),
  ('helicopter', '🚁', 'гелікоптер', 'transport'),
  ('rocket', '🚀', 'ракета', 'transport'),
  ('police car', '🚓', 'поліцейська машина', 'transport'),
  ('ambulance', '🚑', 'швидка допомога', 'transport'),
  ('fire engine', '🚒', 'пожежна машина', 'transport'),
  ('scooter', '🛴', 'самокат', 'transport'),
  ('motorbike', '🏍️', 'мотоцикл', 'transport'),
  ('tram', '🚋', 'трамвай', 'transport'),
  ('cap', '🧢', 'кепка', 'clothes'),
  ('hat', '👒', 'капелюх', 'clothes'),
  ('T-shirt', '👕', 'футболка', 'clothes'),
  ('dress', '👗', 'сукня', 'clothes'),
  ('socks', '🧦', 'шкарпетки', 'clothes'),
  ('shoe', '👞', 'черевик', 'clothes'),
  ('boot', '👢', 'чобіт', 'clothes'),
  ('gloves', '🧤', 'рукавички', 'clothes'),
  ('scarf', '🧣', 'шарф', 'clothes'),
  ('jeans', '👖', 'джинси', 'clothes'),
  ('coat', '🧥', 'пальто', 'clothes'),
  ('glasses', '👓', 'окуляри', 'clothes'),
  ('crown', '👑', 'корона', 'clothes'),
  ('ring', '💍', 'каблучка', 'clothes'),
  ('bag', '👜', 'сумка', 'clothes'),
  ('shorts', '🩳', 'шорти', 'clothes')
on conflict (word) do nothing;

create table public.picture_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  -- The group the pictures came from; null for a mix of all of them.
  category text check (category in ('animals', 'food', 'things', 'nature', 'transport', 'clothes')),
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  ended_at timestamptz,
  finished_at timestamptz,
  -- The ten pictures (their words, in order) and the three words shown with each. Never readable during a round.
  served text[] not null,
  options jsonb not null,
  -- Pictures named so far, how many on the first try, and the wrong taps on the current picture.
  answered int not null default 0 check (answered between 0 and cardinality(served)),
  correct int not null default 0 check (correct between 0 and answered),
  tries int not null default 0 check (tries between 0 and 2),
  -- Finished at a child's pace (1.5 s a picture on average): only such a round counts for leagues and achievements.
  paced boolean not null default false,
  check (cardinality(served) = 10 and jsonb_array_length(options) = 10),
  check ((finished_at is null) = (answered < 10)),
  check (not paced or finished_at is not null)
);

create index picture_runs_user on public.picture_runs (user_id, finished_at desc);
create index picture_runs_anonymous on public.picture_runs (last_at) where user_id is null;

alter table public.picture_runs enable row level security;
create policy "Read own picture runs" on public.picture_runs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.picture_runs from anon, authenticated;
-- Never the pictures and their words: a round in play would give its answers away.
grant select (id, category, started_at, ended_at, finished_at, answered, correct, paced) on public.picture_runs to authenticated;

-- The caller's open run, locked; an error when it isn't theirs, is over, or went quiet for 30 minutes. Internal.
create function public.picture_run_for(p_run uuid)
returns public.picture_runs
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.picture_runs;
begin
  select * into run from public.picture_runs r where r.id = p_run and r.user_id is not distinct from auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  if run.ended_at is not null or run.finished_at is not null or run.last_at < now() - interval '30 minutes' then
    raise exception 'run over' using errcode = '22023';
  end if;
  return run;
end;
$$;

/*
  Starts a round of ten pictures from a group ('animals', 'food', 'things', 'nature', 'transport', 'clothes', or null for
  all), ending the caller's earlier rounds. Reply: { run, pictures: [{ id, emoji, options }] }, where `id` is the
  picture's number in the round (1-10) and `options` its three words in a random order, the right one among them.
  The other two words come from the picture's own group.
*/
create function public.start_picture_run(p_category text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  picked text[];
  opts jsonb;
  run_id uuid;
begin
  if p_category is not null and p_category not in ('animals', 'food', 'things', 'nature', 'transport', 'clothes') then
    raise exception 'Unknown group: %', p_category using errcode = '22023';
  end if;
  if me is null then
    -- Signed-out rounds are kept only while they are played.
    delete from public.picture_runs where user_id is null and last_at < now() - interval '2 hours';
  else
    if (select count(*) from public.picture_runs where user_id = me and started_at > now() - interval '1 day') >= 200 then
      raise exception 'too many rounds today' using errcode = '54000';
    end if;
    update public.picture_runs set ended_at = now() where user_id = me and ended_at is null and finished_at is null;
  end if;

  select array_agg(w.word order by w.n) into picked
  from (
    select p.word, row_number() over (order by random()) as n
    from public.picture_words p
    where p.active and (p_category is null or p.category = p_category)
    order by n
    limit 10
  ) as w;
  if coalesce(cardinality(picked), 0) < 10 then
    raise exception 'not enough pictures' using errcode = '22023';
  end if;

  select jsonb_agg(
    (select jsonb_agg(o.word order by random())
     from (
       select a.word
       union all
       (select d.word from public.picture_words d
        where d.active and d.category = a.category and d.word <> a.word
        order by random() limit 2)
     ) as o)
    order by p.n)
  into opts
  from unnest(picked) with ordinality as p(word, n)
  join public.picture_words a on a.word = p.word;

  insert into public.picture_runs (user_id, category, served, options)
  values (me, p_category, picked, opts)
  returning id into run_id;

  return jsonb_build_object('run', run_id, 'pictures', (
    select jsonb_agg(jsonb_build_object('id', p.n, 'emoji', w.emoji, 'options', opts -> (p.n::int - 1)) order by p.n)
    from unnest(picked) with ordinality as p(word, n)
    join public.picture_words w on w.word = p.word
  ));
end;
$$;

/*
  A tap on one of the current picture's words (p_picture is its number in the round, 1-10). A wrong word: { correct:
  false } and the child tries again (the right word is not given away). The right word: { correct: true, word, uk,
  first_try, stars, finished }. Only the first tap of a picture can earn its star. The tenth right word ends the round.
*/
create function public.answer_picture(p_run uuid, p_picture int, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.picture_runs := public.picture_run_for(p_run);
  right_word text;
  shown jsonb;
  w public.picture_words;
  first boolean;
  done boolean;
begin
  if p_picture is distinct from run.answered + 1 then
    raise exception 'not the current picture' using errcode = '22023';
  end if;
  right_word := run.served[run.answered + 1];
  shown := run.options -> run.answered;
  if p_answer is null or not (shown ? p_answer) then
    raise exception 'not an option' using errcode = '22023';
  end if;
  if p_answer <> right_word then
    update public.picture_runs set tries = least(tries + 1, 2), last_at = now() where id = run.id;
    return jsonb_build_object('correct', false);
  end if;
  first := run.tries = 0;
  done := run.answered + 1 = cardinality(run.served);
  select * into w from public.picture_words p where p.word = right_word;
  update public.picture_runs set
    answered = answered + 1,
    correct = correct + first::int,
    tries = 0,
    last_at = now(),
    finished_at = case when done then now() end,
    paced = done and now() - started_at >= interval '1.5 seconds' * cardinality(served)
  where id = run.id;
  return jsonb_build_object('correct', true, 'word', w.word, 'uk', w.uk, 'first_try', first,
    'stars', run.correct + first::int, 'finished', done);
end;
$$;

-- Ends a round the child leaves. Ending an ended or finished round does nothing.
create function public.end_picture_run(p_run uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.picture_runs set ended_at = coalesce(ended_at, now())
  where id = p_run and user_id is not distinct from auth.uid();
$$;

revoke execute on function public.picture_run_for(uuid) from public, anon, authenticated;
revoke execute on function public.start_picture_run(text), public.answer_picture(uuid, int, text), public.end_picture_run(uuid) from public;
grant execute on function public.start_picture_run(text), public.answer_picture(uuid, int, text), public.end_picture_run(uuid) to anon, authenticated;

-- Picture Match in the weekly leagues: each star (a picture named on the first try) of a round finished at a child's
-- pace is a point, inside the same 300-a-day cap. The other games are as before.
create or replace function public.league_points(p_user uuid, p_week date)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select (p_week::timestamp at time zone 'Europe/Kyiv') as since, ((p_week + 7)::timestamp at time zone 'Europe/Kyiv') as until
  ),
  scored as (
    select (r.played_at at time zone 'Europe/Kyiv')::date as day, r.words_found::numeric as points
    from public.word_builder_rounds r, bounds b
    where r.user_id = p_user and not r.deferred and r.played_at >= b.since and r.played_at < b.until
    union all
    -- A typing test: speed times accuracy, a third of it (60 wpm at 95% is 19 points).
    select (t.played_at at time zone 'Europe/Kyiv')::date, floor(t.wpm * t.accuracy / 300)
    from public.typing_tests t, bounds b
    where t.user_id = p_user and not t.deferred and t.played_at >= b.since and t.played_at < b.until
    union all
    select (x.started_at at time zone 'Europe/Kyiv')::date, x.correct
    from public.traps_runs x, bounds b
    where x.user_id = p_user and x.started_at >= b.since and x.started_at < b.until
    union all
    select (g.started_at at time zone 'Europe/Kyiv')::date, g.correct
    from public.grammar_runs g, bounds b
    where g.user_id = p_user and g.started_at >= b.since and g.started_at < b.until
    union all
    -- Sentence Builder: each sentence built right on the first try (practice runs score nothing).
    select (s.started_at at time zone 'Europe/Kyiv')::date, s.correct
    from public.sentence_runs s, bounds b
    where s.user_id = p_user and not s.practice and s.started_at >= b.since and s.started_at < b.until
    union all
    -- Memory Match: a cleared board at a person's pace.
    select (m.finished_at at time zone 'Europe/Kyiv')::date, 8
    from public.memory_runs m, bounds b
    where m.user_id = p_user and m.paced and m.finished_at >= b.since and m.finished_at < b.until
    union all
    -- Picture Match: the stars of a round finished at a child's pace.
    select (p.finished_at at time zone 'Europe/Kyiv')::date, p.correct
    from public.picture_runs p, bounds b
    where p.user_id = p_user and p.paced and p.finished_at >= b.since and p.finished_at < b.until
  )
  select coalesce(sum(least(300, daily)), 0)::int
  from (select sum(points) as daily from scored group by day) as days;
$$;

/*
  The achievement counts with Picture Match: a finished round is a result (for the streak of days, results and games
  tried), and two new counts: picture_rounds (rounds finished at a child's pace) and picture_perfect (such rounds with
  all ten stars). Everything else is as before.
*/
create or replace function public.my_achievements()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  memory jsonb;
begin
  if me is null then
    return null;
  end if;
  memory := public.memory_progress();
  return (
    with activity as (
      select r.played_at as at, 'word-builder' as game from public.word_builder_rounds r where r.user_id = me
      union all
      select t.played_at, 'typing-speed-test' from public.typing_tests t where t.user_id = me
      union all
      select r.last_at, 'english-traps' from public.traps_runs r where r.user_id = me and r.answered > 0
      union all
      select r.last_at, 'grammar-quiz' from public.grammar_runs r where r.user_id = me and r.answered > 0
      union all
      select r.last_at, 'sentence-builder' from public.sentence_runs r where r.user_id = me and r.answered > 0 and not r.practice
      union all
      select r.finished_at, 'memory-match' from public.memory_runs r where r.user_id = me and r.finished_at is not null
      union all
      select r.finished_at, 'picture-match' from public.picture_runs r where r.user_id = me and r.finished_at is not null
    ),
    local as (
      select (a.at at time zone 'Europe/Kyiv') as at, a.game from activity a
    ),
    days as (
      select distinct l.at::date as day from local l
    ),
    -- Days in a row share the same day minus their position.
    runs as (
      select d.day - (row_number() over (order by d.day))::int as run from days d
    )
    select jsonb_build_object(
      'results', (select count(*) from local),
      'games', (select count(distinct l.game) from local l),
      'streak', coalesce((select max(n) from (select count(*) as n from runs group by run) as lengths), 0),
      'early', (select count(*) from local l where extract(hour from l.at) between 4 and 7),
      'night', (select count(*) from local l where extract(hour from l.at) >= 22),
      'photo', (select case when p.avatar_path is null then 0 else 1 end from public.profiles p where p.id = me),
      'duel_wins', (public.my_duels('all', 1, 0) ->> 'won')::int,
      'words', (select coalesce(sum(r.words_found), 0) from public.word_builder_rounds r where r.user_id = me),
      'long_word', (select coalesce(max(length(w)), 0) from public.word_builder_rounds r, unnest(r.found_words) as w
        where r.user_id = me and not r.deferred),
      'daily', (select count(*) from public.word_builder_rounds r where r.user_id = me and r.daily_date is not null),
      'typing_wpm', (select coalesce(floor(max(t.wpm)), 0)::int from public.typing_tests t where t.user_id = me and not t.deferred),
      'typing_perfect', (select count(*) from public.typing_tests t where t.user_id = me and not t.deferred and t.accuracy = 100),
      'traps_best', (select coalesce(max(r.best), 0) from public.traps_runs r where r.user_id = me),
      'grammar_best', (select coalesce(max(r.best), 0) from public.grammar_runs r where r.user_id = me),
      'sentences', (select count(*) from public.sentence_answers a where a.user_id = me and a.first_try and not a.practice),
      'memory_boards', memory -> 'boards',
      'memory_clean', memory -> 'clean',
      'memory_fastest_ms', memory -> 'fastest_ms',
      'picture_rounds', (select count(*) from public.picture_runs r where r.user_id = me and r.paced),
      'picture_perfect', (select count(*) from public.picture_runs r where r.user_id = me and r.paced and r.correct = 10)
    )
  );
end;
$$;

-- Deleting your results takes your Picture Match rounds too.
create or replace function public.delete_my_results()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.picture_runs where user_id = me;
  delete from public.memory_runs where user_id = me;
  delete from public.sentence_answers where user_id = me;
  delete from public.sentence_runs where user_id = me;
  delete from public.grammar_seen where user_id = me;
  delete from public.grammar_runs where user_id = me;
  delete from public.traps_runs where user_id = me;
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me and duel_id is null;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
  delete from public.typing_runs where user_id = me;
end;
$$;

select private.record_migration('20261219190000_picture_match');
