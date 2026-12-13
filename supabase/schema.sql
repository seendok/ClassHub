-- ClassHub THS 1c – Datenbank einrichten
-- Im Supabase-Dashboard unter «SQL Editor» einfügen und auf «Run» klicken.
-- Kann gefahrlos mehrmals ausgeführt werden.

-- ---------- Profile (ein Eintrag pro Konto) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null,
  is_admin boolean not null default false,
  must_change_pw boolean not null default true,
  settings jsonb not null default '{}'::jsonb
);

-- Ist die angemeldete Person Admin? (security definer, damit die Regeln sich nicht selbst blockieren)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

alter table public.profiles enable row level security;
drop policy if exists "profil lesen" on public.profiles;
create policy "profil lesen" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "eigenes profil ändern" on public.profiles;
create policy "eigenes profil ändern" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- Nur Einstellungen und «Passwort geändert» dürfen selbst geändert werden – nicht Name, Benutzername oder Admin-Recht
revoke update on public.profiles from authenticated, anon;
grant update (settings, must_change_pw) on public.profiles to authenticated;

-- ---------- Datentabellen: alle gleich aufgebaut ----------
do $$
declare t text;
begin
  foreach t in array array['events','holidays','lessons','absences','grades','personal','groups','classinfo'] loop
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
  end loop;
end $$;

-- Klassendaten: alle Angemeldeten lesen, nur der Admin schreibt (Ferien, Stundenplan)
do $$
declare t text;
begin
  foreach t in array array['holidays','lessons','groups','classinfo'] loop
    execute format('create policy "lesen" on public.%I for select to authenticated using (true)', t);
    execute format('create policy "schreiben" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Termine: alle lesen; alle dürfen öffentliche Einträge erstellen und die eigenen ändern, der Admin alle
create policy "lesen" on public.events for select to authenticated
  using (coalesce(data->>'for', '') = '' or data->>'for' = auth.uid()::text or owner = auth.uid() or public.is_admin());
create policy "anlegen" on public.events for insert to authenticated with check (owner = auth.uid() or public.is_admin());
create policy "ändern" on public.events for update to authenticated using (owner = auth.uid() or public.is_admin()) with check (owner = auth.uid() or public.is_admin());
create policy "löschen" on public.events for delete to authenticated using (owner = auth.uid() or public.is_admin());

-- Absenzen: jede/r sieht und bearbeitet nur die eigenen, der Admin alle
create policy "lesen" on public.absences for select to authenticated
  using (owner = auth.uid() or public.is_admin());
create policy "schreiben" on public.absences for all to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());

-- Noten und «Meine Einträge»: streng privat – nur die Person selbst, auch nicht der Admin
create policy "lesen" on public.grades for select to authenticated using (owner = auth.uid());
create policy "schreiben" on public.grades for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "lesen" on public.personal for select to authenticated using (owner = auth.uid());
create policy "schreiben" on public.personal for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- Rechte für die Schnittstelle (nötig, falls das Projekt Tabellen nicht automatisch freigibt)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on function public.is_admin() to authenticated, service_role;

-- Ohne Anmeldung: kein Zugriff auf irgendetwas
revoke all on public.events, public.holidays, public.lessons, public.absences, public.grades, public.personal, public.groups, public.classinfo, public.profiles from anon;
grant select, insert, update, delete on public.events, public.holidays, public.lessons, public.absences, public.grades, public.personal, public.groups, public.classinfo to authenticated;
grant select on public.profiles to authenticated;

-- Live-Aktualisierung (Änderungen erscheinen sofort bei allen)
do $$
declare t text;
begin
  foreach t in array array['events','holidays','lessons','absences','grades','personal','groups','classinfo'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
