-- Update: Alle dürfen öffentliche Einträge für die Klasse erstellen.
-- Jede/r kann eigene Einträge ändern und löschen, der Admin alle.
-- Im Supabase «SQL Editor» einfügen und «Run» klicken. Kann mehrmals ausgeführt werden.

drop policy if exists "schreiben" on public.events;
drop policy if exists "anlegen" on public.events;
drop policy if exists "ändern" on public.events;
drop policy if exists "löschen" on public.events;

create policy "anlegen" on public.events for insert to authenticated
  with check (owner = auth.uid() or public.is_admin());
create policy "ändern" on public.events for update to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());
create policy "löschen" on public.events for delete to authenticated
  using (owner = auth.uid() or public.is_admin());
