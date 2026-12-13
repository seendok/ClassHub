import { useState } from 'react'
import { Lock, NotebookPen, Plus } from 'lucide-react'
import { useData } from '../lib/data'
import { diffDays, fmt, isoWeek, todayISO, weekdayName } from '../lib/dates'
import { catOf, type ClassEvent } from '../lib/types'
import { EventForm, blankEvent } from '../components/forms'
import { Empty, ExportButtons, PageHeader, Segmented } from '../components/ui'

export default function MyEntries() {
  const { events } = useData()
  const today = todayISO()
  const [tab, setTab] = useState<'next' | 'past'>('next')
  const [edit, setEdit] = useState<(Omit<ClassEvent, 'id'> & { id?: string }) | null>(null)
  const mine = events.filter((e) => e.private)
  const list = tab === 'next' ? mine.filter((e) => (e.endDate || e.date) >= today) : mine.filter((e) => (e.endDate || e.date) < today).reverse()
  const newEntry = () => setEdit({ ...blankEvent(today, 'abgabe'), private: true })

  return (
    <div>
      <PageHeader title="Meine Einträge"
        subtitle={<span className="inline-flex items-center gap-1"><Lock size={13} />Präsentationen, Abgaben, Lernzeiten – nur du siehst sie, auch der Admin nicht.</span>}
        actions={<>
          <ExportButtons filename="Meine-Eintraege" sheets={[{ name: 'Meine Einträge', rows: mine.map((e) => ({ Datum: fmt(e.date), Bis: fmt(e.endDate), Zeit: e.start ? `${e.start}${e.end ? '–' + e.end : ''}` : '', Titel: e.title, Kategorie: catOf(e.category).label, 'Fach / HKB': e.subject, Beschreibung: e.description })) }]} />
          <button className="btn-primary" onClick={newEntry}><Plus size={16} />Eintrag</button>
        </>} />
      <div className="mb-4"><Segmented<'next' | 'past'> value={tab} onChange={setTab} options={[{ id: 'next', label: 'Anstehend' }, { id: 'past', label: 'Vergangen' }]} /></div>
      <div className="card divide-y divide-slate-100 dark:divide-navy-800">
        {list.length === 0 && <Empty icon={<NotebookPen size={22} />} title={tab === 'next' ? 'Noch nichts geplant' : 'Keine vergangenen Einträge'}
          text="Trag z. B. deine Englisch-Präsentation oder eine Abgabe ein. Sie erscheint dann auch in deinem Kalender und auf dem Dashboard."
          action={tab === 'next' && <button className="btn-primary" onClick={newEntry}><Plus size={16} />Ersten Eintrag erstellen</button>} />}
        {list.map((e) => {
          const dd = diffDays(today, e.date)
          return (
            <button key={e.id} onClick={() => setEdit(e)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-navy-800/50">
              <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: e.color || catOf(e.category).color }} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{e.title}</span>
                <span className="muted block text-sm">{weekdayName(e.date)}, {fmt(e.date)}{e.endDate ? ` – ${fmt(e.endDate)}` : ''} · KW {isoWeek(e.date)}{e.start ? ` · ${e.start}` : ''}{e.subject ? ` · ${e.subject}` : ''}</span>
              </span>
              <span className="chip hidden bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300 sm:inline-flex">{catOf(e.category).label}</span>
              {dd >= 0 && <span className="muted w-16 shrink-0 text-right text-xs">{dd === 0 ? 'heute' : dd === 1 ? 'morgen' : `in ${dd} T.`}</span>}
            </button>
          )
        })}
      </div>
      <EventForm open={!!edit} initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
