-- Cancelling a duel you made that nobody has joined yet: it is removed with your turn, if you played one (the round
-- stays in your stats). Once someone has joined, the duel plays out.
create function public.cancel_duel(p_duel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.duels where id = p_duel and creator = auth.uid() and opponent is null;
  if not found then
    raise exception 'cannot cancel this duel' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.cancel_duel(uuid) from public, anon;
grant execute on function public.cancel_duel(uuid) to authenticated;

select private.record_migration('20261216230000_cancel_duel');
