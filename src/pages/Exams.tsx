import { useMemo, useState } from 'react'
import { ClipboardList, Info, Plus, Search } from 'lucide-react'
import { useData } from '../lib/data'
import { countdownParts, diffDays, fmt, isoWeek, nowHM, todayISO, weekdayName } from '../lib/dates'
import { catOf, type ClassEvent } from '../lib/types'
import { useStore } from '../lib/store'
import { EventForm, blankEvent } from '../components/forms'
import { Clamp, Empty, ExportButtons, PageHeader, Segmented, Stat } from '../components/ui'
import { useNow, upcomingExams } from './Dashboard'

export default function Exams() {
  const { events } = useData()
  const { isAdmin } = useStore()
  const now = useNow()
  const today = todayISO(now)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'next' | 'past' | 'all'>('next')
  const [edit, setEdit] = useState<(Omit<ClassEvent, 'id'> & { id?: string }) | null>(null)

  const all = events.filter((e) => e.category === 'pruefung')
  const upcoming = upcomingExams(events, today, nowHM(now))
  const nextE = upcoming[0]
  const cd = nextE ? countdownParts(nextE.date, nextE.start, now) : null
  const list = useMemo(() => {
    const base = tab === 'next' ? upcoming : tab === 'past' ? all.filter((e) => !upcoming.includes(e)).reverse() : all
    const s = q.trim().toLowerCase()
    return s ? base.filter((e) => [e.title, e.subject, e.description, e.room, e.teacher, fmt(e.date)].join(' ').toLowerCase().includes(s)) : base
  }, [tab, upcoming, all, q])

  return (
    <div>
      <PageHeader title="Prüfungen" subtitle="Prüfungsplan Herbstsemester 2026/27 und weitere Prüfungstermine."
        actions={<>
          <ExportButtons filename="THS1c-Pruefungen" sheets={[{ name: 'Prüfungen', rows: all.map((e) => ({ Datum: fmt(e.date), Wochentag: weekdayName(e.date), KW: isoWeek(e.date), Zeit: e.start || 'gemäss Stundenplan', Prüfung: e.title, 'Fach / HKB': e.subject, Raum: e.room, Bemerkung: e.description })) }]} />
          {isAdmin && <button className="btn-primary" onClick={() => setEdit(blankEvent(today, 'pruefung'))}><Plus size={16} />Prüfung</button>}
        </>} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Anstehend" value={upcoming.length} />
        <Stat label="Bereits geschrieben" value={all.length - upcoming.length} />
        <Stat label="Nächste Prüfung" value={nextE ? `${cd!.days} T. ${cd!.hours} Std.` : '–'} hint={nextE ? `${nextE.title} · ${fmt(nextE.date)}` : undefined} accent={catOf('pruefung').color} />
        <Stat label="Diese & nächste Woche" value={upcoming.filter((e) => diffDays(today, e.date) <= 13).length} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<'next' | 'past' | 'all'> value={tab} onChange={setTab} options={[{ id: 'next', label: 'Anstehend' }, { id: 'past', label: 'Vergangen' }, { id: 'all', label: 'Alle' }]} />
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Prüfungen suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="card divide-y divide-slate-100 dark:divide-navy-800">
        {list.length === 0 && <Empty icon={<ClipboardList size={22} />} title="Keine Prüfungen gefunden" />}
        {list.map((e) => {
          const dd = diffDays(today, e.date)
          return (
            <button key={e.id} onClick={() => setEdit(e)} className="flex w-full flex-wrap items-center gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-navy-800/50">
              <div className="w-14 shrink-0 rounded-xl py-1.5 text-center text-white" style={{ background: e.color || catOf('pruefung').color }}>
                <p className="text-lg font-semibold leading-none">{e.date.slice(8)}</p>
                <p className="text-[11px] opacity-90">{e.date.slice(5, 7)}.{e.date.slice(2, 4)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{e.title}</p>
                <p className="muted text-sm">{weekdayName(e.date)} · KW {isoWeek(e.date)} · {e.start ? `${e.start} Uhr` : 'gemäss Stundenplan'}{e.subject ? ` · ${e.subject}` : ''}</p>
                {e.description && <Clamp text={e.description} className="muted mt-0.5 block text-xs" />}
                {e.author && <p className="muted mt-0.5 text-xs">Eingetragen von {e.author}</p>}
              </div>
              <span className={`chip ${dd < 0 ? 'bg-slate-100 text-slate-500 dark:bg-navy-800' : dd <= 7 ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200' : 'bg-navy-50 text-navy-700 dark:bg-navy-800 dark:text-navy-200'}`}>
                {dd < 0 ? 'vorbei' : dd === 0 ? 'heute' : dd === 1 ? 'morgen' : `in ${dd} Tagen`}
              </span>
            </button>
          )
        })}
      </div>

      <div className="card mt-6 flex gap-3 p-5 text-sm">
        <Info size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <div className="space-y-1.5">
          <p className="font-medium">Hinweise aus dem Prüfungsplan</p>
          <p className="muted">Prüfungen finden wenn möglich in den Lektionen gemäss Stundenplan statt; die Dauer geben die Lehrpersonen bekannt. Mit * markierte Prüfungen sind kombinierte Prüfungen über mehrere Lernbereiche. Voci-Tests kommunizieren die Lehrpersonen direkt.</p>
          <p className="muted">Nachholprüfungen: am Freitag der Folgewoche um 16:45 Uhr in Zimmer 112, nur mit gültigem Arzt-/Amtszeugnis und ausgefülltem Formular (Büro 18). Ausweis mitbringen. Verpasste Prüfungen werden sonst mit der Note 1.0 bewertet.</p>
        </div>
      </div>
      <EventForm open={!!edit} initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
