import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock, Plus } from 'lucide-react'
import { useData, occurrences, onDay, timed, type Occ } from '../lib/data'
import { addDays, fmt, fmtShort, isoWeek, MONTHS, startOfWeek, todayISO, toMin, WD_SHORT, weekdayName, fmtLong } from '../lib/dates'
import { CATEGORIES, catOf, type ClassEvent, type Holiday, type Lesson } from '../lib/types'
import { useStore } from '../lib/store'
import { EventForm, HolidayForm, LessonForm, blankEvent } from '../components/forms'
import { Dot, ExportButtons, PageHeader, Segmented } from '../components/ui'
import { toICS } from '../lib/export'

type View = 'day' | 'week' | 'month'

export function useEditors() {
  const [ev, setEv] = useState<(Omit<ClassEvent, 'id'> & { id?: string }) | null>(null)
  const [ho, setHo] = useState<Holiday | null>(null)
  const [le, setLe] = useState<{ l: Lesson; d: string } | null>(null)
  const open = (o: Occ) => {
    if (o.kind === 'event') setEv(o.ref as ClassEvent)
    else if (o.kind === 'holiday') setHo(o.ref as Holiday)
    else setLe({ l: o.ref as Lesson, d: o.date })
  }
  const { isAdmin } = useStore()
  const ui = <>
    <EventForm open={!!ev} initial={ev} onClose={() => setEv(null)} />
    {isAdmin && <HolidayForm open={!!ho} initial={ho} onClose={() => setHo(null)} />}
    {!isAdmin && ho && <EventForm open initial={{ ...blankEvent(ho.start, 'ferien'), id: ho.id, private: false, title: ho.title, endDate: ho.end, description: ho.note }} onClose={() => setHo(null)} />}
    <LessonForm open={!!le} initial={le?.l ?? null} occurrenceDate={le?.d} onClose={() => setLe(null)} />
  </>
  return { open, newEvent: setEv, ui }
}

export default function CalendarPage() {
  const data = useData()
  const { isAdmin } = useStore()
  const focus = (() => { try { const f = sessionStorage.getItem('ch-focus'); sessionStorage.removeItem('ch-focus'); return f } catch { return null } })()
  const [view, setView] = useState<View>('week') // auf dem Handy als Liste der Woche
  const [cur, setCur] = useState(focus || todayISO())
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [showLessons, setShowLessons] = useState(true)
  const ed = useEditors()
  const today = todayISO()

  const range = useMemo(() => {
    if (view === 'day') return [cur, cur]
    if (view === 'week') { const s = startOfWeek(cur); return [s, addDays(s, 6)] }
    const first = cur.slice(0, 8) + '01'
    const s = startOfWeek(first)
    return [s, addDays(s, 41)]
  }, [view, cur])

  const occ = useMemo(() => occurrences(data, range[0], range[1], showLessons && view !== 'month').filter((o) => !hidden.has(o.category)),
    [data, range, hidden, showLessons, view])

  const step = (n: number) => {
    if (view === 'day') setCur(addDays(cur, n))
    else if (view === 'week') setCur(addDays(cur, 7 * n))
    else { const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5, 7)) - 1 + n; const d = new Date(Date.UTC(y, m, 1)); setCur(d.toISOString().slice(0, 10)) }
  }
  const title = view === 'day' ? fmtLong(cur) : view === 'week' ? `KW ${isoWeek(cur)} · ${fmtShort(range[0])} – ${fmt(range[1])}` : `${MONTHS[Number(cur.slice(5, 7)) - 1]} ${cur.slice(0, 4)}`
  const toggle = (c: string) => setHidden((h) => { const n = new Set(h); n.has(c) ? n.delete(c) : n.add(c); return n })
  const add = (date: string, start = '') => ed.newEvent({ ...blankEvent(date), start, end: start ? `${String(Number(start.slice(0, 2)) + 1).padStart(2, '0')}:${start.slice(3)}` : '' })

  const exportRows = data.events.map((e) => ({ Datum: fmt(e.date), Bis: fmt(e.endDate), Wochentag: weekdayName(e.date), KW: isoWeek(e.date), Start: e.start || '', Ende: e.end || '', Titel: e.title, Kategorie: catOf(e.category).label, 'Fach / HKB': e.subject, Raum: e.room, Lehrperson: e.teacher, Beschreibung: e.description }))

  return (
    <div>
      <PageHeader title="Kalender" subtitle="Termine, Prüfungen, Lektionen, Ferien und deine privaten Einträge an einem Ort."
        actions={<>
          <ExportButtons filename="THS1c-Kalender" sheets={[{ name: 'Termine', rows: exportRows }, { name: 'Ferien', rows: data.holidays.map((h) => ({ Von: fmt(h.start), Bis: fmt(h.end), Bezeichnung: h.title, Bemerkung: h.note })) }]}
            ics={() => toICS([...data.events.map((e) => ({ uid: e.id, title: e.title, date: e.date, endDate: e.endDate, start: e.start, end: e.end, location: e.room, description: [e.subject, e.teacher, e.description].filter(Boolean).join('\n') })),
              ...data.holidays.map((h) => ({ uid: 'h' + h.id, title: h.title, date: h.start, endDate: h.end, description: h.note }))])} />
          <button className="btn-primary" onClick={() => add(cur)}><Plus size={16} />{isAdmin ? 'Termin' : 'Eigener Eintrag'}</button>
        </>} />

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3 md:gap-3">
        <div className="flex items-center gap-1">
          <button className="btn-ghost !px-2" onClick={() => step(-1)} aria-label="Zurück"><ChevronLeft size={18} /></button>
          <button className="btn-outline" onClick={() => setCur(today)}>Heute</button>
          <button className="btn-ghost !px-2" onClick={() => step(1)} aria-label="Weiter"><ChevronRight size={18} /></button>
        </div>
        <p className="min-w-0 flex-1 text-sm font-semibold md:text-base">{title}</p>
        <input type="date" className="input !w-auto max-md:hidden" value={cur} onChange={(e) => e.target.value && setCur(e.target.value)} aria-label="Datum wählen" />
        <Segmented<View> value={view} onChange={setView} options={[{ id: 'day', label: 'Tag' }, { id: 'week', label: 'Woche' }, { id: 'month', label: 'Monat' }]} />
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&>*]:shrink-0" aria-label="Filter">
        <button onClick={() => setHidden(new Set())} className="chip min-h-[32px] border border-slate-200 px-3 dark:border-navy-700">Alle</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => toggle(c.id)} aria-pressed={!hidden.has(c.id)}
            className={`chip min-h-[32px] border px-3 transition ${hidden.has(c.id) ? 'border-slate-200 text-slate-400 line-through dark:border-navy-800' : 'border-transparent text-white'}`}
            style={hidden.has(c.id) ? undefined : { background: c.color }}>{c.label}</button>
        ))}
        <button onClick={() => setHidden(new Set(CATEGORIES.map((c) => c.id).filter((c) => c !== 'pruefung')))} className="chip min-h-[32px] border border-slate-200 px-3 dark:border-navy-700">Nur Prüfungen</button>
        {view !== 'month' && <label className="flex items-center gap-2 whitespace-nowrap text-sm md:ml-auto"><input type="checkbox" className="h-4 w-4" checked={showLessons} onChange={(e) => setShowLessons(e.target.checked)} />Stundenplan einblenden</label>}
      </div>

      {view === 'month' && <MonthView cur={cur} start={range[0]} occ={occ} today={today} onPick={(d) => { setCur(d); setView('day') }} onOpen={ed.open} />}
      {view === 'week' && <>
        <div className="hidden md:block"><TimeGrid days={Array.from({ length: 7 }, (_, i) => addDays(range[0], i))} occ={occ} today={today} onOpen={ed.open} onSlot={add} /></div>
        <div className="md:hidden"><Agenda days={Array.from({ length: 7 }, (_, i) => addDays(range[0], i))} occ={occ} today={today} onOpen={ed.open} /></div>
      </>}
      {view === 'day' && <TimeGrid days={[cur]} occ={occ} today={today} onOpen={ed.open} onSlot={add} />}
      {ed.ui}
    </div>
  )
}

/* ---------- Zeitraster ---------- */
const gridLabel = (t: string) => { const i = t.indexOf(' – '); return i > 0 ? `${t.slice(i + 3)} · ${t.slice(0, i)}` : t }
/** Viele Coaching-Termine an einem Tag in der Monatsansicht zusammenfassen */
function collapse(list: Occ[]): Occ[] {
  const co = list.filter((o) => o.category === 'coaching')
  if (co.length <= 2) return list
  const first = co.reduce((a, b) => (toMin(a.start) <= toMin(b.start) ? a : b))
  return [...list.filter((o) => o.category !== 'coaching'), { ...first, key: first.key + '-grp', title: `Einzelcoaching (${co.length})`, start: first.start }]
    .sort((a, b) => toMin(a.start) - toMin(b.start))
}
function layout(items: Occ[]) {
  const sorted = [...items].sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(b.end) - toMin(a.end))
  const res: { o: Occ; col: number; cols: number }[] = []
  let group: { o: Occ; col: number; cols: number }[] = []
  let groupEnd = -1
  const flush = () => { const n = Math.max(...group.map((g) => g.col)) + 1; group.forEach((g) => (g.cols = n)); res.push(...group); group = [] }
  for (const o of sorted) {
    const s = toMin(o.start), e = Math.max(toMin(o.end) || s + 45, s + 15)
    if (group.length && s >= groupEnd) { flush(); groupEnd = -1 }
    const used = new Set(group.filter((g) => (toMin(g.o.end) || toMin(g.o.start) + 45) > s).map((g) => g.col))
    let col = 0; while (used.has(col)) col++
    group.push({ o, col, cols: 1 }); groupEnd = Math.max(groupEnd, e)
  }
  if (group.length) flush()
  return res
}

export function TimeGrid({ days, occ, today, onOpen, onSlot }: { days: string[]; occ: Occ[]; today: string; onOpen(o: Occ): void; onSlot?(d: string, t: string): void }) {
  const PX = 52 // pro Stunde
  const tItems = occ.filter(timed)
  const minH = Math.min(7, ...tItems.map((o) => Math.floor(toMin(o.start) / 60)))
  const maxH = Math.max(18, ...tItems.map((o) => Math.ceil((toMin(o.end) || toMin(o.start) + 45) / 60)))
  const hours = Array.from({ length: maxH - minH }, (_, i) => minH + i)
  const cols = `56px repeat(${days.length}, minmax(${days.length > 1 ? 96 : 0}px, 1fr))`
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <div style={{ minWidth: days.length > 1 ? 760 : undefined }}>
          <div className="grid border-b border-slate-200 dark:border-navy-800" style={{ gridTemplateColumns: cols }}>
            <div className="muted p-2 text-[11px]">KW {isoWeek(days[0])}</div>
            {days.map((d) => (
              <div key={d} className={`border-l border-slate-100 p-2 text-center dark:border-navy-800 ${d === today ? 'bg-navy-50 dark:bg-navy-800/60' : ''}`}>
                <p className="muted text-xs">{WD_SHORT[(new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7]}</p>
                <p className={`text-sm font-semibold ${d === today ? 'text-navy-600 dark:text-navy-300' : ''}`}>{fmtShort(d)}</p>
              </div>
            ))}
          </div>
          {/* Ganztägig */}
          <div className="grid border-b border-slate-200 dark:border-navy-800" style={{ gridTemplateColumns: cols }}>
            <div className="muted p-2 text-[11px]">ganzt.</div>
            {days.map((d) => (
              <div key={d} className="min-h-[32px] space-y-1 border-l border-slate-100 p-1 dark:border-navy-800">
                {onDay(occ, d).filter((o) => !timed(o)).map((o) => (
                  <button key={o.key} onClick={() => onOpen(o)} className="block w-full truncate rounded-md px-1.5 py-0.5 text-left text-xs font-medium text-white" style={{ background: o.color }} title={o.title}>{o.title}</button>
                ))}
              </div>
            ))}
          </div>
          <div className="grid" style={{ gridTemplateColumns: cols }}>
            <div>{hours.map((h) => <div key={h} className="muted h-[52px] pr-2 pt-0.5 text-right text-[11px] tabular-nums">{String(h).padStart(2, '0')}:00</div>)}</div>
            {days.map((d) => (
              <div key={d} className={`relative border-l border-slate-100 dark:border-navy-800 ${d === today ? 'bg-navy-50/40 dark:bg-navy-800/30' : ''}`} style={{ height: hours.length * PX }}>
                {hours.map((h) => (
                  <button key={h} aria-label={`Neuer Termin ${fmt(d)} ${h}:00`} onClick={() => onSlot?.(d, `${String(h).padStart(2, '0')}:00`)}
                    className="block h-[52px] w-full border-t border-slate-100 hover:bg-slate-50 dark:border-navy-800/70 dark:hover:bg-navy-800/40" tabIndex={-1} />
                ))}
                {layout(onDay(occ, d).filter(timed)).map(({ o, col, cols: n }) => {
                  const s = toMin(o.start), e = toMin(o.end) || s + 45
                  const top = ((s - minH * 60) / 60) * PX, h = Math.max(((e - s) / 60) * PX - 2, 20)
                  return (
                    <button key={o.key} onClick={() => onOpen(o)} title={`${o.title} ${o.start}–${o.end || ''}`}
                      className={`absolute overflow-hidden rounded-lg border-l-4 px-1.5 py-0.5 text-left text-[11px] leading-tight shadow-sm transition hover:z-10 hover:shadow-md ${o.kind === 'lesson' ? 'bg-white dark:bg-navy-900' : ''}`}
                      style={{ top, height: h, left: `calc(${(col / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)`, borderColor: o.color, background: o.kind === 'lesson' ? undefined : o.color + '22' }}>
                      <span className="block truncate font-semibold">{o.private && <Lock size={10} className="mr-0.5 inline align-[-1px]" />}{gridLabel(o.title)}</span>
                      {h > 30 && <span className="muted block truncate">{o.start}{o.end ? '–' + o.end : ''}{o.room ? ' · ' + o.room : ''}</span>}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Agenda({ days, occ, today, onOpen }: { days: string[]; occ: Occ[]; today: string; onOpen(o: Occ): void }) {
  return (
    <div className="space-y-3">
      {days.map((d) => {
        const list = onDay(occ, d).sort((a, b) => toMin(a.start) - toMin(b.start))
        return (
          <div key={d} className="card p-3">
            <p className={`mb-2 text-sm font-semibold ${d === today ? 'text-navy-600 dark:text-navy-300' : ''}`}>{weekdayName(d)}, {fmt(d)}</p>
            {!list.length && <p className="muted text-sm">Keine Einträge</p>}
            {list.map((o) => (
              <button key={o.key} onClick={() => onOpen(o)} className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left hover:bg-slate-50 dark:hover:bg-navy-800">
                <Dot color={o.color} />
                <span className="muted w-24 shrink-0 text-xs tabular-nums">{timed(o) ? `${o.start}${o.end ? '–' + o.end : ''}` : 'ganztägig'}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{o.title}</span>
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function MonthView({ cur, start, occ, today, onPick, onOpen }: { cur: string; start: string; occ: Occ[]; today: string; onPick(d: string): void; onOpen(o: Occ): void }) {
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)))
  const month = cur.slice(0, 7)
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-[32px_repeat(7,minmax(0,1fr))] border-b border-slate-200 text-center text-xs font-medium dark:border-navy-800 sm:grid-cols-[44px_repeat(7,minmax(0,1fr))]">
        <div className="muted py-2">KW</div>
        {WD_SHORT.map((w) => <div key={w} className="muted py-2">{w}</div>)}
      </div>
      {weeks.map((wk) => (
        <div key={wk[0]} className="grid grid-cols-[32px_repeat(7,minmax(0,1fr))] border-b border-slate-100 last:border-0 dark:border-navy-800 sm:grid-cols-[44px_repeat(7,minmax(0,1fr))]">
          <div className="muted pt-2 text-center text-xs tabular-nums">{isoWeek(wk[0])}</div>
          {wk.map((d) => {
            const list = collapse(onDay(occ, d))
            return (
              <div key={d} className={`min-h-[84px] border-l border-slate-100 p-1 dark:border-navy-800 sm:min-h-[108px] ${d.slice(0, 7) !== month ? 'bg-slate-50/70 dark:bg-navy-950/40' : ''}`}>
                <button onClick={() => onPick(d)} className={`mb-1 grid h-7 w-7 place-items-center rounded-full text-xs font-medium ${d === today ? 'bg-navy-700 text-white' : d.slice(0, 7) !== month ? 'text-slate-400' : 'hover:bg-slate-100 dark:hover:bg-navy-800'}`}>{Number(d.slice(8))}</button>
                <div className="space-y-0.5">
                  {list.slice(0, 3).map((o) => (
                    <button key={o.key} onClick={() => (o.key.endsWith('-grp') ? onPick(d) : onOpen(o))} title={o.title} className="flex w-full items-center gap-1 truncate rounded px-1 text-left text-[11px] hover:bg-slate-100 dark:hover:bg-navy-800">
                      {o.kind === 'holiday' ? <span className="block w-full truncate rounded px-1 text-white" style={{ background: o.color }}>{o.title}</span>
                        : <><Dot color={o.color} /><span className="hidden truncate sm:inline">{o.start ? o.start + ' ' : ''}{o.title}</span></>}
                    </button>
                  ))}
                  {list.length > 3 && <button onClick={() => onPick(d)} className="muted px-1 text-[11px]">+{list.length - 3} weitere</button>}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
