import { useState } from 'react'
import { Palmtree, Plus } from 'lucide-react'
import { useData } from '../lib/data'
import { diffDays, fmt, isoWeek, todayISO, weekdayName } from '../lib/dates'
import { HOLIDAY_TYPES, holOf, type Holiday } from '../lib/types'
import { useStore } from '../lib/store'
import { HolidayForm, blankHoliday } from '../components/forms'
import { Empty, ExportButtons, PageHeader, ReadOnlyNote } from '../components/ui'

export default function Holidays() {
  const { holidays } = useData()
  const { isAdmin } = useStore()
  const today = todayISO()
  const [edit, setEdit] = useState<(Omit<Holiday, 'id'> & { id?: string }) | null>(null)
  const [type, setType] = useState('')
  const list = holidays.filter((h) => !type || h.type === type)
  const upcoming = list.filter((h) => h.end >= today)
  const past = list.filter((h) => h.end < today)
  const nextBreak = holidays.find((h) => h.start > today && (h.type === 'schulferien' || h.type === 'semesterferien'))
  const current = holidays.find((h) => holOf(h.type).free && today >= h.start && today <= h.end)

  const row = (h: Holiday) => {
    const days = diffDays(h.start, h.end) + 1
    const dd = diffDays(today, h.start)
    return (
      <button key={h.id} onClick={() => isAdmin && setEdit(h)} disabled={!isAdmin} className="flex w-full items-center gap-4 px-4 py-3 text-left transition enabled:hover:bg-slate-50 dark:enabled:hover:bg-navy-800/50">
        <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: holOf(h.type).color }} />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{h.title}</span>
          <span className="muted block text-sm">{h.start === h.end ? `${weekdayName(h.start)}, ${fmt(h.start)}` : `${fmt(h.start)} – ${fmt(h.end)} · ${days} Tage`} · KW {isoWeek(h.start)}{h.note ? ` · ${h.note}` : ''}</span>
        </span>
        <span className="chip hidden text-white sm:inline-flex" style={{ background: holOf(h.type).color }}>{holOf(h.type).label}</span>
        {h.end >= today && <span className="muted w-20 shrink-0 text-right text-xs">{dd <= 0 ? 'läuft' : `in ${dd} T.`}</span>}
      </button>
    )
  }

  return (
    <div>
      <PageHeader title="Ferien & Feiertage" subtitle="Schulferien Tageshandelsschule 2026/27. An freien Tagen fallen Lektionen im Stundenplan automatisch weg."
        actions={<>
          <ExportButtons filename="THS1c-Ferien" sheets={[{ name: 'Ferien', rows: holidays.map((h) => ({ Bezeichnung: h.title, Art: holOf(h.type).label, Von: fmt(h.start), Bis: fmt(h.end), Bemerkung: h.note })) }]} />
          {isAdmin && <button className="btn-primary" onClick={() => setEdit(blankHoliday())}><Plus size={16} />Eintrag</button>}
        </>} />

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-amber-500 p-5 text-white">
          <p className="text-sm text-amber-50">{current ? 'Gerade' : 'Nächste Ferien'}</p>
          {current ? <p className="mt-1 text-2xl font-semibold">{current.title} – bis {fmt(current.end)}</p>
            : nextBreak ? <><p className="mt-1 text-2xl font-semibold">{nextBreak.title}</p><p className="text-amber-50">{fmt(nextBreak.start)} – {fmt(nextBreak.end)} · noch {diffDays(today, nextBreak.start)} Tage</p></>
              : <p className="mt-1">Keine weiteren Ferien eingetragen.</p>}
        </div>
        <div className="card p-5">
          <p className="muted text-sm">Unterrichtsfreie Tage bis Semesterende</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {holidays.filter((h) => holOf(h.type).free && h.end >= today && h.start <= '2027-02-28').reduce((s, h) => {
              let n = 0; for (let d = h.start < today ? today : h.start; d <= h.end; d = new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10)) if (!['Samstag', 'Sonntag'].includes(weekdayName(d))) n++
              return s + n
            }, 0)} Schultage
          </p>
          <p className="muted text-xs">Werktage in Ferien und an Feiertagen bis 28.02.2027</p>
        </div>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 [&>*]:shrink-0">
        <button onClick={() => setType('')} className={`chip min-h-[32px] px-3 ${!type ? 'bg-navy-700 text-white' : 'border border-slate-200 dark:border-navy-700'}`}>Alle</button>
        {HOLIDAY_TYPES.map((t) => <button key={t.id} onClick={() => setType(t.id)} className={`chip min-h-[32px] px-3 ${type === t.id ? 'text-white' : 'border border-slate-200 dark:border-navy-700'}`} style={type === t.id ? { background: t.color } : undefined}>{t.label}</button>)}
      </div>

      <div className="card divide-y divide-slate-100 dark:divide-navy-800">
        {!list.length && <Empty icon={<Palmtree size={22} />} title="Keine Einträge" />}
        {upcoming.map(row)}
        {past.length > 0 && <p className="muted bg-slate-50 px-4 py-2 text-xs font-medium dark:bg-navy-950/40">Vergangen</p>}
        {past.slice().reverse().map(row)}
      </div>
      {!isAdmin && <div className="mt-4"><ReadOnlyNote /></div>}
      <HolidayForm open={!!edit} initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
