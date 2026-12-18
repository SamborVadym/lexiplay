-- English definitions of the big words, read by the "?" next to a word (up to two parts of speech, each one short text).
-- Run supabase/seed/word_definitions.sql after this to fill it. Words without one fall back to the free online dictionary.
alter table public.words
  add column definitions jsonb check (
    definitions is null
    or (
      jsonb_typeof(definitions) = 'array'
      and jsonb_array_length(definitions) between 1 and 2
      and pg_column_size(definitions) < 1000
    )
  );

comment on column public.words.definitions is 'Up to two {partOfSpeech, text} entries; null when the word has none.';

select private.record_migration('20261215200000_word_definitions');
