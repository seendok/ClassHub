-- Update: Pinnwand (Beiträge), Anpinnen (nur Admin) und erledigte Gruppen.
-- Im Supabase «SQL Editor» einfügen und «Run» klicken. Kann mehrmals ausgeführt werden.

do $$
declare t text;
begin
  foreach t in array array['posts','pins','group_done'] loop
    execute format($f$
      create table if not exists public.%I (
        id text primary key,
        owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
        data jsonb not null,
        updated_at timestamptz not null default now()
      )$f$, t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lesen" on public.%I', t);
    execute format('drop policy if exists "schreiben" on public.%I', t);
    execute format('drop policy if exists "anlegen" on public.%I', t);
    execute format('drop policy if exists "ändern" on public.%I', t);
    execute format('drop policy if exists "löschen" on public.%I', t);
    execute format('create policy "lesen" on public.%I for select to authenticated using (true)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Beiträge: alle dürfen posten, eigene ändern/löschen, der Admin alles
create policy "anlegen" on public.posts for insert to authenticated with check (owner = auth.uid() or public.is_admin());
create policy "ändern" on public.posts for update to authenticated using (owner = auth.uid() or public.is_admin()) with check (owner = auth.uid() or public.is_admin());
create policy "löschen" on public.posts for delete to authenticated using (owner = auth.uid() or public.is_admin());

-- Anpinnen: nur der Admin
create policy "schreiben" on public.pins for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Gruppe erledigt: nur Mitglieder dieser Gruppe (oder der Admin)
create or replace function public.is_group_member(work_id text, group_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.groups g
    cross join lateral jsonb_array_elements(g.data->'groups') grp
    cross join lateral jsonb_array_elements(grp->'members') m
    where g.id = work_id and grp->>'name' = group_name and m->>'id' = auth.uid()::text
  )
$$;
grant execute on function public.is_group_member(text, text) to authenticated;

create policy "anlegen" on public.group_done for insert to authenticated
  with check (public.is_admin() or (owner = auth.uid() and public.is_group_member(data->>'workId', data->>'group')));
create policy "ändern" on public.group_done for update to authenticated
  using (public.is_admin() or public.is_group_member(data->>'workId', data->>'group'))
  with check (public.is_admin() or public.is_group_member(data->>'workId', data->>'group'));
create policy "löschen" on public.group_done for delete to authenticated
  using (public.is_admin() or public.is_group_member(data->>'workId', data->>'group'));

-- Kontrolle: muss 3 Tabellen zeigen
select table_name from information_schema.tables where table_schema = 'public' and table_name in ('posts','pins','group_done');
