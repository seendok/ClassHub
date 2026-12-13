-- Update: Gruppenarbeiten und Klassenchef.
-- Alle Angemeldeten lesen, nur der Admin schreibt.
-- Im Supabase «SQL Editor» einfügen und «Run» klicken. Kann mehrmals ausgeführt werden.

do $$
declare t text;
begin
  foreach t in array array['groups','classinfo'] loop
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
    execute format('create policy "lesen" on public.%I for select to authenticated using (true)', t);
    execute format('create policy "schreiben" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Klassenchef eintragen
insert into public.classinfo (id, owner, data)
select 'main', id, '{"klassenchef": "Jan-Felix Kapp"}'::jsonb
from public.profiles where username = 'besar.djelili'
on conflict (id) do update set data = public.classinfo.data || excluded.data, updated_at = now();

-- Kontrolle: muss «Jan-Felix Kapp» zeigen
select data->>'klassenchef' as klassenchef from public.classinfo where id = 'main';
