import { useMemo, useState } from 'react'
import { CalendarRange, ChevronLeft, ChevronRight, Coffee, Plus, Utensils } from 'lucide-react'
import { daySchedule, durationMin } from '../lib/breaks'
import { useData, lessonsOn, freeDay, type Occ } from '../lib/data'
import { addDays, fmt, fmtShort, isoWeek, isoWeekday, startOfWeek, todayISO, toMin, WD_LONG } from '../lib/dates'
import type { Lesson } from '../lib/types'
import { useStore } from '../lib/store'
import { LessonForm, blankLesson } from '../components/forms'
import { Empty, ExportButtons, PageHeader, ReadOnlyNote } from '../components/ui'

export default function Timetable() {
  const { lessons, holidays } = useData()
  const { isAdmin } = useStore()
  const today = todayISO()
  // Am Wochenende gleich die kommende Woche zeigen
  const weekend = isoWeekday(today) > 5
  const [ws, setWs] = useState(weekend ? addDays(startOfWeek(today), 7) : startOfWeek(today))
  const [edit, setEdit] = useState<{ l: Omit<Lesson, 'id'> & { id?: string }; d?: string } | null>(null)
  const [mDay, setMDay] = useState(weekend ? 1 : isoWeekday(today))

  const hasSat = lessons.some((l) => (l.kind === 'weekly' ? l.weekday === 6 : l.date && isoWeekday(l.date) === 6))
  const days = Array.from({ length: hasSat ? 6 : 5 }, (_, i) => addDays(ws, i))
  const byDay = useMemo(() => days.map((d) => lessonsOn(lessons, holidays, d, true)), [lessons, holidays, ws, hasSat]) // eslint-disable-line
  const weekly = lessons.filter((l) => l.kind === 'weekly').sort((a, b) => a.weekday - b.weekday || toMin(a.start) - toMin(b.start))
  const singles = lessons.filter((l) => l.kind === 'single').sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  const open = (o: Occ) => setEdit({ l: o.ref as Lesson, d: o.date })
  const card = (o: Occ) => (
    <button key={o.key} onClick={() => open(o)}
      className={`w-full rounded-xl border-l-4 bg-white p-2.5 text-left shadow-sm transition hover:shadow-md dark:bg-navy-900 ${o.cancelled ? 'opacity-50' : ''}`} style={{ borderColor: o.color }}>
      <p className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">{o.start}–{o.end}</p>
      <p className={`mt-0.5 text-sm font-semibold ${o.cancelled ? 'line-through' : ''}`}>{o.title}</p>
      <p className="muted text-xs">{[o.room && `Zi. ${o.room}`, o.teacher].filter(Boolean).join(' · ')}</p>
      {(o.ref as Lesson).kind === 'single' && <span className="chip mt-1 bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">Sonderstunde</span>}
      {o.cancelled && <span className="chip mt-1 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200">fällt aus</span>}
    </button>
  )

  return (
    <div>
      <PageHeader title="Stundenplan" subtitle="Wiederkehrende Lektionen, Sonderstunden und Ausfälle der THS 1c."
        actions={<>
          <ExportButtons filename="THS1c-Stundenplan" sheets={[{ name: 'Stundenplan', rows: weekly.map((l) => ({ Wochentag: WD_LONG[l.weekday - 1], Beginn: l.start, Ende: l.end, 'Fach / HKB': l.subject, Lehrperson: l.teacher, Zimmer: l.room, 'Gültig ab': fmt(l.validFrom), 'Gültig bis': fmt(l.validTo) })) }]} />
          {isAdmin && <button className="btn-outline" onClick={() => setEdit({ l: { ...blankLesson(), kind: 'single', date: today } })}><Plus size={16} />Sonderstunde</button>}
          {isAdmin && <button className="btn-primary" onClick={() => setEdit({ l: blankLesson(mDay) })}><Plus size={16} />Lektion</button>}
        </>} />

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <button className="btn-ghost !px-2" onClick={() => setWs(addDays(ws, -7))} aria-label="Vorherige Woche"><ChevronLeft size={18} /></button>
        <button className="btn-outline" onClick={() => setWs(weekend ? addDays(startOfWeek(today), 7) : startOfWeek(today))}>{weekend ? 'Nächste Woche' : 'Diese Woche'}</button>
        <button className="btn-ghost !px-2" onClick={() => setWs(addDays(ws, 7))} aria-label="Nächste Woche"><ChevronRight size={18} /></button>
        <p className="font-semibold">KW {isoWeek(ws)} · {fmtShort(ws)} – {fmt(addDays(ws, 4))}</p>
      </div>

      {lessons.length === 0 ? (
        <div className="card"><Empty icon={<CalendarRange size={22} />} title="Noch keine Lektionen erfasst"
          text={isAdmin ? 'Lege die wöchentlichen Lektionen einmal an – sie erscheinen dann automatisch jede Woche, ausser in den Ferien.' : 'Sobald ein Administrator den Stundenplan erfasst, erscheint er hier.'}
          action={isAdmin && <button className="btn-primary" onClick={() => setEdit({ l: blankLesson(1) })}><Plus size={16} />Erste Lektion anlegen</button>} /></div>
      ) : <>
        {/* Mobile: Tage als Tabs */}
        <div className="md:hidden">
          <div className="mb-3 flex gap-1 overflow-x-auto">
            {days.map((d, i) => (
              <button key={d} onClick={() => setMDay(i + 1)} className={`min-h-[44px] flex-1 rounded-xl px-3 text-sm font-medium ${mDay === i + 1 ? 'bg-navy-700 text-white' : 'bg-white dark:bg-navy-900'}`}>
                {WD_LONG[i].slice(0, 2)}<span className="block text-[11px] opacity-70">{fmtShort(d)}</span>
              </button>
            ))}
          </div>
          <DayCol d={days[mDay - 1] ?? days[0]} list={byDay[mDay - 1] ?? []} card={card} holidays={holidays} today={today} />
        </div>
        <div className="hidden gap-3 md:grid" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>
          {days.map((d, i) => <DayCol key={d} d={d} list={byDay[i]} card={card} holidays={holidays} today={today} head />)}
        </div>
      </>}

      {lessons.length > 0 && (
        <div className="card mt-6 overflow-hidden">
          <h2 className="border-b border-slate-100 px-4 py-3 font-semibold dark:border-navy-800">Alle Lektionen</h2>
          <div className="scroll">
            <table className="stack w-full">
              <thead><tr><th className="th">Tag</th><th className="th">Zeit</th><th className="th">Fach / HKB</th><th className="th">Lehrperson</th><th className="th">Zimmer</th><th className="th">Gültigkeit</th></tr></thead>
              <tbody>
                {[...weekly, ...singles].map((l) => (
                  <tr key={l.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-navy-800/50" onClick={() => setEdit({ l })}>
                    <td className="td" data-l="Tag">{l.kind === 'single' ? `${fmt(l.date)} (Sonder)` : WD_LONG[l.weekday - 1]}</td>
                    <td className="td tabular-nums" data-l="Zeit">{l.start}–{l.end}</td>
                    <td className="td font-medium" data-l="Fach / HKB"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />{l.subject}</td>
                    <td className="td" data-l="Lehrperson">{l.teacher}</td>
                    <td className="td" data-l="Zimmer">{l.room}</td>
                    <td className="td muted" data-l="Gültigkeit">{l.kind === 'single' ? '' : `ab ${fmt(l.validFrom)}${l.validTo ? ' bis ' + fmt(l.validTo) : ''}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!isAdmin && lessons.length > 0 && <div className="mt-4"><ReadOnlyNote /></div>}
      <LessonForm open={!!edit} initial={edit?.l ?? null} occurrenceDate={edit?.d} onClose={() => setEdit(null)} />
    </div>
  )
}

function DayCol({ d, list, card, holidays, today, head }: { d: string; list: Occ[]; card(o: Occ): React.ReactNode; holidays: ReturnType<typeof useData>['holidays']; today: string; head?: boolean }) {
  const free = freeDay(holidays, d)
  return (
    <div className={`rounded-2xl p-2 ${d === today ? 'bg-navy-50 dark:bg-navy-800/50' : 'bg-slate-100/70 dark:bg-navy-900/50'}`}>
      {head && <p className="px-1 pb-2 text-sm font-semibold">{WD_LONG[isoWeekday(d) - 1]} <span className="muted font-normal">{fmtShort(d)}</span></p>}
      {free && <p className="mb-2 rounded-xl bg-amber-100 px-2.5 py-2 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">{free.title}</p>}
      <div className="space-y-2">
        {[...list.map((o) => ({ t: toMin(o.start), o })), ...daySchedule(list, isoWeekday(d)).filter((x) => x.kind !== 'lesson').map((p) => ({ t: toMin(p.start) + 0.5, p }))]
          .sort((a, b) => a.t - b.t)
          .map((x) => 'o' in x ? card(x.o) : (
            <div key={'p' + x.p.start} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-[11px] text-slate-500 dark:border-navy-700 dark:text-slate-400">
              <span className="flex items-center gap-1.5 whitespace-nowrap font-medium">{x.p.kind === 'mittag' ? <Utensils size={12} /> : <Coffee size={12} />}{x.p.title} · {durationMin(x.p)}′</span>
              <span className="ml-auto whitespace-nowrap tabular-nums">{x.p.start}–{x.p.end}</span>
            </div>
          ))}
      </div>
      {!list.length && !free && <p className="muted px-1 py-4 text-center text-xs">Keine Lektionen</p>}
    </div>
  )
}
