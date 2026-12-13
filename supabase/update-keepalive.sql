-- Keep-alive: kleine Funktion, die GitHub alle 2 Tage aufruft,
-- damit Supabase das Projekt in den Ferien nicht pausiert.
-- Sie liefert nur eine Zahl (Anzahl Ferieneinträge) und gibt keine Daten preis.
create or replace function public.keepalive()
returns integer
language sql
security definer
set search_path = public
as $$ select count(*)::int from public.holidays $$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;

-- Test: muss eine Zahl ausgeben (z. B. 17)
select public.keepalive();
