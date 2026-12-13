-- Update: Coaching-Termine sind nur noch für die betroffene Person sichtbar.
-- Termine mit dem Feld «for» sieht nur diese Person (und der Admin).
-- Im Supabase «SQL Editor» einfügen und «Run» klicken. Kann mehrmals ausgeführt werden.

-- 1. Leseregel für Termine
drop policy if exists "lesen" on public.events;
create policy "lesen" on public.events for select to authenticated
  using (
    coalesce(data->>'for', '') = ''          -- für die ganze Klasse
    or data->>'for' = auth.uid()::text       -- nur für mich bestimmt
    or owner = auth.uid()                    -- selbst erstellt
    or public.is_admin()                     -- Admin sieht alles
  );

-- 2. Die 40 Coaching-Termine der jeweiligen Person zuordnen (Name aus dem Titel entfernen)
with m(idx, username) as (values
  (0, 'beril.alben'),
  (1, 'diego.archidiacono'),
  (2, 'antonio.bosnjak'),
  (3, 'besar.djelili'),
  (4, 'nicolas.fueglister'),
  (5, 'melvin.halilaj'),
  (6, 'yazel.has'),
  (7, 'ron.hes'),
  (8, 'magdalena.huber'),
  (9, 'jan-felix.kapp'),
  (10, 'eren.keser'),
  (11, 'mohadesehsadat.kousheshi'),
  (12, 'mike.kuster'),
  (13, 'zoe.marquez'),
  (14, 'florian.mueller'),
  (15, 'loris.reshani'),
  (16, 'samed.shehu'),
  (17, 'maiia.sushko'),
  (18, 'matteo.topalli'),
  (19, 'maximilian.vonrechenberg')
)
update public.events e
set data = e.data || jsonb_build_object(
  'for', p.id::text,
  'title', 'Einzelcoaching ' || split_part(e.id, '-', 3)
)
from m join public.profiles p on p.username = m.username
where e.id like 'coach-' || lpad(m.idx::text, 2, '0') || '-%';

-- 3. Kontrolle: muss 40 ergeben
select count(*) as coaching_termine_zugeordnet from public.events where data ? 'for';
