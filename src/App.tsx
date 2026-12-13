import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CalendarRange, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Menu, NotebookPen, Palmtree, Search, Settings as Cog, UserX, X } from 'lucide-react'
import { useStore } from './lib/store'
import { useData } from './lib/data'
import { fmt, isoWeek, todayISO } from './lib/dates'
import { catOf, holOf } from './lib/types'
import { Modal, Dot } from './components/ui'
import Dashboard from './pages/Dashboard'
import CalendarPage from './pages/Calendar'
import Timetable from './pages/Timetable'
import Exams from './pages/Exams'
import Absences from './pages/Absences'
import Grades from './pages/Grades'
import Holidays from './pages/Holidays'
import SettingsPage from './pages/Settings'
import MyEntries from './pages/MyEntries'
import Login, { ChangePassword } from './pages/Login'

export const ROUTES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'kalender', label: 'Kalender', icon: CalendarDays },
  { id: 'eintraege', label: 'Meine Einträge', icon: NotebookPen },
  { id: 'stundenplan', label: 'Stundenplan', icon: CalendarRange },
  { id: 'pruefungen', label: 'Prüfungen', icon: ClipboardList },
  { id: 'absenzen', label: 'Absenzen', icon: UserX },
  { id: 'noten', label: 'Notenrechner', icon: GraduationCap },
  { id: 'ferien', label: 'Ferien', icon: Palmtree },
  { id: 'einstellungen', label: 'Einstellungen', icon: Cog },
] as const
export type Route = (typeof ROUTES)[number]['id']
export const go = (r: Route, extra?: string) => { location.hash = r; if (extra) sessionStorage.setItem('ch-focus', extra) }

const readRoute = (): Route => {
  const h = location.hash.slice(1)
  return (ROUTES.find((r) => r.id === h)?.id ?? 'dashboard') as Route
}

export type Theme = 'system' | 'light' | 'dark'
export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

export default function App() {
  const { status, me } = useStore()
  useEffect(() => {
    let t: Theme = 'system'
    try { t = (localStorage.getItem('ch-theme') as Theme) || 'system' } catch { /* */ }
    applyTheme(t)
  }, [])
  if (status === 'loading') return <div className="grid min-h-screen place-items-center text-sm text-slate-400">ClassHub wird geladen …</div>
  if (status === 'login') return <Login />
  if (me?.must_change_pw) return <ChangePassword forced />
  return <Shell />
}

function Shell() {
  const [route, setRoute] = useState<Route>(readRoute())
  const [nav, setNav] = useState(false)
  const [search, setSearch] = useState(false)
  const { preview, isAdmin, me, signOut } = useStore()
  const { stale } = useData()

  useEffect(() => {
    const f = () => { setRoute(readRoute()); setNav(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('hashchange', f); window.removeEventListener('keydown', k) }
  }, [])

  const today = todayISO()
  const Page = { dashboard: Dashboard, kalender: CalendarPage, eintraege: MyEntries, stundenplan: Timetable, pruefungen: Exams, absenzen: Absences, noten: Grades, ferien: Holidays, einstellungen: SettingsPage }[route]

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-3" aria-label="Hauptnavigation">
      <div className="mb-4 flex items-center gap-3 px-2 pt-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-navy-700 text-sm font-bold text-white dark:bg-navy-500">1c</div>
        <div className="leading-tight">
          <p className="font-semibold">ClassHub</p>
          <p className="muted text-xs">THS 1c · Benedict Zürich</p>
        </div>
      </div>
      {ROUTES.map((r) => {
        const active = r.id === route
        return (
          <a key={r.id} href={'#' + r.id} aria-current={active ? 'page' : undefined}
            className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${active ? 'bg-navy-700 text-white shadow-sm dark:bg-navy-600' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800'}`}>
            <r.icon size={18} />{r.label}
          </a>
        )
      })}
      <div className="mt-auto flex items-center gap-2 rounded-xl bg-slate-100 p-3 text-xs dark:bg-navy-800">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{me?.full_name}</p>
          <p className="muted mt-0.5">{isAdmin ? 'Administrator' : 'Schüler/in'}</p>
        </div>
        <button className="btn-ghost !min-h-[36px] !px-2" onClick={() => signOut()} aria-label="Abmelden" title="Abmelden"><LogOut size={16} /></button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900 md:block">{sidebar}</aside>
      {nav && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setNav(false)} />
          <aside className="animate-fade absolute inset-y-0 left-0 w-72 bg-white shadow-2xl dark:bg-navy-900">
            <button className="btn-ghost absolute right-2 top-3 !px-2" onClick={() => setNav(false)} aria-label="Menü schliessen"><X size={18} /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200 bg-white/80 px-4 py-2.5 backdrop-blur dark:border-navy-800 dark:bg-navy-950/80 md:px-8">
        <button className="btn-ghost !px-2 md:hidden" onClick={() => setNav(true)} aria-label="Menü öffnen"><Menu size={20} /></button>
        <button onClick={() => setSearch(true)} className="flex min-h-[40px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-left text-sm text-slate-400 hover:border-slate-300 dark:border-navy-800 dark:bg-navy-900 md:max-w-md">
          <Search size={16} /><span className="flex-1">Termine und Prüfungen suchen …</span><kbd className="hidden rounded border border-slate-200 px-1.5 text-[11px] dark:border-navy-700 sm:inline">Ctrl K</kbd>
        </button>
        <p className="muted ml-auto hidden text-sm sm:block">{fmt(today)} · KW {isoWeek(today)}</p>
      </header>
      {(preview || stale) && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200 md:px-8">
          {preview ? 'Vorschau ohne Datenbank: Supabase ist noch nicht verbunden, Änderungen gehen beim Neuladen verloren.'
            : 'Die Daten können gerade nicht geladen werden – bitte Verbindung prüfen.'}
        </div>
      )}
      <main key={route} className="animate-fade mx-auto max-w-[1280px] px-4 py-6 md:px-8 md:py-8"><Page /></main>
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </div>
  )
}

function SearchDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const { events, holidays } = useData()
  const [q, setQ] = useState('')
  useEffect(() => { if (open) setQ('') }, [open])
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const ev = events.filter((e) => [e.title, e.subject, e.room, e.teacher, e.description, catOf(e.category).label, fmt(e.date)].join(' ').toLowerCase().includes(s))
      .map((e) => ({ key: e.id, title: e.title, meta: `${fmt(e.date)}${e.start ? ' · ' + e.start : ''} · ${catOf(e.category).label}`, color: e.color || catOf(e.category).color, route: (e.private ? 'eintraege' : e.category === 'pruefung' ? 'pruefungen' : 'kalender') as Route, date: e.date }))
    const ho = holidays.filter((h) => [h.title, h.note, holOf(h.type).label].join(' ').toLowerCase().includes(s))
      .map((h) => ({ key: h.id, title: h.title, meta: `${fmt(h.start)}${h.end !== h.start ? ' – ' + fmt(h.end) : ''} · ${holOf(h.type).label}`, color: holOf(h.type).color, route: 'ferien' as Route, date: h.start }))
    return [...ev, ...ho].slice(0, 40)
  }, [q, events, holidays])
  return (
    <Modal open={open} onClose={onClose} title="Suche">
      <input className="input" placeholder="Titel, Fach, Raum, Lehrperson, Datum …" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-3 divide-y divide-slate-100 dark:divide-navy-800">
        {hits.map((h) => (
          <li key={h.key}>
            <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-navy-800" onClick={() => { go(h.route, h.date); onClose() }}>
              <Dot color={h.color} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{h.title}</span><span className="muted block text-xs">{h.meta}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {q && !hits.length && <p className="muted py-6 text-center text-sm">Keine Treffer.</p>}
    </Modal>
  )
}
