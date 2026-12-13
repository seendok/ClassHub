import { useState } from 'react'
import { Lock, NotebookPen, Plus, Users } from 'lucide-react'
import { useData } from '../lib/data'
import { diffDays, fmt, isoWeek, todayISO, weekdayName } from '../lib/dates'
import { catOf, type ClassEvent } from '../lib/types'
import { EventForm, blankEvent } from '../components/forms'
import { Clamp, Empty, ExportButtons, PageHeader, Segmented } from '../components/ui'
import { useStore } from '../lib/store'
import { PostCard, PostForm, blankPost } from './Board'
import type { Post } from '../lib/types'
import { CalendarPlus, MessageSquarePlus } from 'lucide-react'
import { Modal } from '../components/ui'

export default function MyEntries() {
  const { events, posts } = useData()
  const [choose, setChoose] = useState(false)
  const [postEdit, setPostEdit] = useState<Partial<Post> | null>(null)
  const today = todayISO()
  const [tab, setTab] = useState<'next' | 'past'>('next')
  const [edit, setEdit] = useState<(Omit<ClassEvent, 'id'> & { id?: string }) | null>(null)
  const { uid } = useStore()
  const mine = events.filter((e) => e.private || (!!e.author && e.owner === uid))
  const [vis, setVis] = useState<'all' | 'p' | 'c'>('all')
  const shown = mine.filter((e) => vis === 'all' || (vis === 'p') === !!e.private)
  const list = tab === 'next' ? shown.filter((e) => (e.endDate || e.date) >= today) : shown.filter((e) => (e.endDate || e.date) < today).reverse()
  const newEntry = () => setChoose(true)
  const myPosts = posts.filter((p) => p.private || p.owner === uid)

  return (
    <div>
      <PageHeader title="Meine Einträge"
        subtitle="Präsentationen, Abgaben, Lernzeiten – privat nur für dich oder öffentlich für die ganze Klasse."
        actions={<>
          <ExportButtons filename="Meine-Eintraege" sheets={[{ name: 'Meine Einträge', rows: mine.map((e) => ({ Datum: fmt(e.date), Bis: fmt(e.endDate), Zeit: e.start ? `${e.start}${e.end ? '–' + e.end : ''}` : '', Titel: e.title, Sichtbarkeit: e.private ? 'Privat' : 'Öffentlich', Kategorie: catOf(e.category).label, 'Fach / HKB': e.subject, Beschreibung: e.description })) }]} />
          <button className="btn-primary" onClick={newEntry}><Plus size={16} />Eintrag</button>
        </>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Segmented<'next' | 'past'> value={tab} onChange={setTab} options={[{ id: 'next', label: 'Anstehend' }, { id: 'past', label: 'Vergangen' }]} />
        <Segmented<'all' | 'p' | 'c'> value={vis} onChange={setVis} options={[{ id: 'all', label: 'Alle' }, { id: 'p', label: 'Privat' }, { id: 'c', label: 'Öffentlich' }]} />
      </div>
      <div className="card divide-y divide-slate-100 dark:divide-ink-800">
        {list.length === 0 && <Empty icon={<NotebookPen size={22} />} title={tab === 'next' ? 'Noch nichts geplant' : 'Keine vergangenen Einträge'}
          text="Trag z. B. deine Englisch-Präsentation ein – privat für dich oder öffentlich für die ganze Klasse. Sie erscheint dann im Kalender und auf dem Dashboard."
          action={tab === 'next' && <button className="btn-primary" onClick={newEntry}><Plus size={16} />Ersten Eintrag erstellen</button>} />}
        {list.map((e) => {
          const dd = diffDays(today, e.date)
          return (
            <button key={e.id} onClick={() => setEdit(e)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition sm:gap-4 hover:bg-slate-50 dark:hover:bg-ink-800/50">
              <span className="mt-0.5 h-10 w-1.5 shrink-0 rounded-full" style={{ background: e.color || catOf(e.category).color }} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{e.title}</span>
                <span className="muted block text-sm">{weekdayName(e.date)}, {fmt(e.date)}{e.endDate ? ` – ${fmt(e.endDate)}` : ''} · KW {isoWeek(e.date)}{e.start ? ` · ${e.start}` : ''}{e.subject ? ` · ${e.subject}` : ''}</span>
                {e.description && <Clamp text={e.description} className="muted mt-0.5 block text-xs" />}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className={`chip ${e.private ? 'bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300' : 'bg-brand-100 text-brand-700 dark:bg-ink-700 dark:text-brand-100'}`}>
                  {e.private ? <><Lock size={11} />Privat</> : <><Users size={11} />Klasse</>}
                </span>
                {dd >= 0 && <span className="muted text-xs">{dd === 0 ? 'heute' : dd === 1 ? 'morgen' : `in ${dd} T.`}</span>}
              </span>
            </button>
          )
        })}
      </div>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Meine Beiträge</h2>
          <button className="btn-ghost text-sm" onClick={() => setPostEdit(blankPost())}><Plus size={16} />Beitrag</button></div>
        {myPosts.length ? <div className="space-y-3">{myPosts.map((p) => <PostCard key={p.id} post={p} onEdit={setPostEdit} />)}</div>
          : <p className="muted text-sm">Noch keine Beiträge. Teile z. B. Lernziele zu einer Prüfung.</p>}
      </section>
      <Modal open={choose} onClose={() => setChoose(false)} title="Was möchtest du erstellen?">
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="card flex flex-col items-start gap-2 p-4 text-left transition hover:ring-2 hover:ring-brand-400" onClick={() => { setChoose(false); setEdit(blankEvent(today, 'abgabe')) }}>
            <CalendarPlus size={22} className="text-brand-600 dark:text-brand-300" /><span className="font-semibold">Termin</span><span className="muted text-sm">Mit Datum – erscheint im Kalender, z. B. Präsentation oder Abgabe.</span>
          </button>
          <button className="card flex flex-col items-start gap-2 p-4 text-left transition hover:ring-2 hover:ring-brand-400" onClick={() => { setChoose(false); setPostEdit(blankPost()) }}>
            <MessageSquarePlus size={22} className="text-brand-600 dark:text-brand-300" /><span className="font-semibold">Beitrag</span><span className="muted text-sm">Text auf der Pinnwand, z. B. Lernziele zu einer Prüfung.</span>
          </button>
        </div>
      </Modal>
      <EventForm open={!!edit} initial={edit} onClose={() => setEdit(null)} />
      <PostForm initial={postEdit} onClose={() => setPostEdit(null)} />
    </div>
  )
}
