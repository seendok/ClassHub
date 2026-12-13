import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CalendarRange, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Menu, MessagesSquare, NotebookPen, Palmtree, Search, Settings as Cog, ShieldCheck, Sparkles, UserX, Users, X } from 'lucide-react'
import { useStore } from './lib/store'
import { useData } from './lib/data'
import { fmt, isoWeek, todayISO } from './lib/dates'
import { catOf, holOf } from './lib/types'
import { Modal, Dot, Logo } from './components/ui'
import { CHANGELOG, CURRENT_VERSION } from './lib/changelog'
import Dashboard from './pages/Dashboard'
import CalendarPage from './pages/Calendar'
import Timetable from './pages/Timetable'
import Exams from './pages/Exams'
import Absences from './pages/Absences'
import Grades from './pages/Grades'
import Holidays from './pages/Holidays'
import SettingsPage from './pages/Settings'
import MyEntries from './pages/MyEntries'
import Groups from './pages/Groups'
import Board from './pages/Board'
import Login, { ChangePassword } from './pages/Login'

export const ROUTES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'kalender', label: 'Kalender', icon: CalendarDays },
  { id: 'pinnwand', label: 'Pinnwand', icon: MessagesSquare },
  { id: 'eintraege', label: 'Meine Einträge', icon: NotebookPen },
  { id: 'stundenplan', label: 'Stundenplan', icon: CalendarRange },
  { id: 'pruefungen', label: 'Prüfungen', icon: ClipboardList },
  { id: 'gruppen', label: 'Gruppen', icon: Users },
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

const SEEN_KEY = 'ch-version-gesehen'
const readSeen = () => { try { return localStorage.getItem(SEEN_KEY) } catch { return null } }

/** Knopf mit Versionsnummer – öffnet die Liste aller Updates. Roter Punkt, solange die neue Version ungelesen ist. */
export function VersionButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(readSeen)
  const unseen = seen !== CURRENT_VERSION
  const show = () => { setOpen(true); setSeen(CURRENT_VERSION); try { localStorage.setItem(SEEN_KEY, CURRENT_VERSION) } catch { /* */ } window.dispatchEvent(new Event('ch-version-seen')) }
  return (
    <>
      <button onClick={show} className={`relative inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-ink-800 dark:hover:text-slate-100 ${className}`}
        aria-label={`Version ${CURRENT_VERSION} – Neuigkeiten anzeigen`}>
        <Sparkles size={14} />Version {CURRENT_VERSION}
        {unseen && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="neu" />}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Was ist neu?">
        <ol className="relative space-y-5 border-l-2 border-slate-100 pl-5 dark:border-ink-700">
          {CHANGELOG.map((p, i) => (
            <li key={p.version} className="relative">
              <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-ink-900 ${i === 0 ? 'bg-brand-600' : 'bg-slate-300 dark:bg-ink-600'}`} />
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className={`chip ${i === 0 ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300'}`}>v{p.version}</span>
                <span className="font-semibold">{p.title}</span>
                <span className="muted text-xs">{fmt(p.date)}</span>
              </div>
              <ul className="muted mt-1.5 list-disc space-y-0.5 pl-5 text-sm">
                {p.changes.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </Modal>
    </>
  )
}

/** Umschalter Admin-/normale Ansicht – nur sichtbar für Konten mit Admin-Rechten */
export function AdminSwitch({ compact }: { compact?: boolean }) {
  const { realAdmin, adminMode, setAdminMode, toast } = useStore()
  if (!realAdmin) return null
  const toggle = () => { setAdminMode(!adminMode); toast(adminMode ? 'Normale Ansicht' : 'Admin-Ansicht – Änderungen für die ganze Klasse möglich') }
  return (
    <button role="switch" aria-checked={adminMode} onClick={toggle}
      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition ${adminMode ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100' : 'bg-slate-100 text-slate-700 dark:bg-ink-800 dark:text-slate-200'}`}>
      <ShieldCheck size={18} className="shrink-0" />
      <span className="min-w-0 flex-1">{compact ? 'Admin-Ansicht' : adminMode ? 'Admin-Ansicht aktiv' : 'Admin-Ansicht'}</span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition ${adminMode ? 'bg-amber-500' : 'bg-slate-300 dark:bg-ink-600'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${adminMode ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

const MOBILE_TABS: Route[] = ['dashboard', 'kalender', 'pinnwand', 'stundenplan']

function Shell() {
  const [route, setRoute] = useState<Route>(readRoute())
  const [more, setMore] = useState(false)
  const [newVersion, setNewVersion] = useState(() => readSeen() !== CURRENT_VERSION)
  useEffect(() => { const f = () => setNewVersion(false); window.addEventListener('ch-version-seen', f); return () => window.removeEventListener('ch-version-seen', f) }, [])
  const [search, setSearch] = useState(false)
  const { preview, isAdmin, adminMode, realAdmin, setAdminMode, me, signOut } = useStore()
  const { stale } = useData()

  useEffect(() => {
    const f = () => { setRoute(readRoute()); setMore(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('hashchange', f); window.removeEventListener('keydown', k) }
  }, [])

  const today = todayISO()
  const Page = { dashboard: Dashboard, kalender: CalendarPage, pinnwand: Board, eintraege: MyEntries, stundenplan: Timetable, pruefungen: Exams, gruppen: Groups, absenzen: Absences, noten: Grades, ferien: Holidays, einstellungen: SettingsPage }[route]
  const label = ROUTES.find((r) => r.id === route)!.label

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 overflow-y-auto p-3" aria-label="Hauptnavigation">
      <div className="mb-4 flex items-center gap-3 px-2 pt-2">
        <Logo className="h-11 w-11" />
        <div className="leading-tight">
          <p className="font-semibold">ClassHub</p>
          <p className="muted text-xs">THS 1c · Benedict Zürich</p>
        </div>
      </div>
      {ROUTES.map((r) => {
        const active = r.id === route
        return (
          <a key={r.id} href={'#' + r.id} aria-current={active ? 'page' : undefined}
            className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${active ? 'bg-brand-700 text-white shadow-sm dark:bg-brand-600' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-ink-800'}`}>
            <r.icon size={18} />{r.label}
          </a>
        )
      })}
      <div className="mt-auto space-y-2 pt-4">
        <AdminSwitch />
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-3 text-xs dark:bg-ink-800">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{me?.full_name}</p>
            <p className="muted mt-0.5">{isAdmin ? 'Administrator' : realAdmin ? 'Normale Ansicht' : 'Schüler/in'}</p>
          </div>
          <button className="btn-ghost !min-h-[36px] !px-2" onClick={() => signOut()} aria-label="Abmelden" title="Abmelden"><LogOut size={16} /></button>
        </div>
        <VersionButton className="w-full justify-center" />
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white dark:border-ink-800 dark:bg-ink-900 md:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-ink-800 dark:bg-ink-950/85">
        <div className="flex items-center gap-2 px-4 py-2.5 md:px-8">
          <div className="flex min-w-0 items-center gap-2 md:hidden">
            <Logo className="h-8 w-8" />
            <p className="truncate font-semibold">{label}</p>
          </div>
          <button onClick={() => setSearch(true)} aria-label="Suchen"
            className="ml-auto grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-ink-800 md:ml-0 md:flex md:h-auto md:min-h-[40px] md:w-auto md:max-w-md md:flex-1 md:items-center md:gap-2 md:border md:border-slate-200 md:bg-slate-50 md:px-3 md:text-left md:text-sm md:text-slate-400 md:dark:border-ink-800 md:dark:bg-ink-900">
            <Search size={18} className="md:h-4 md:w-4" /><span className="hidden flex-1 md:inline">Termine und Prüfungen suchen …</span><kbd className="hidden rounded border border-slate-200 px-1.5 text-[11px] dark:border-ink-700 lg:inline">Ctrl K</kbd>
          </button>
          <p className="muted ml-auto hidden text-sm sm:block">{fmt(today)} · KW {isoWeek(today)}</p>
        </div>
        {adminMode && realAdmin && (
          <div className="flex items-center justify-between gap-3 bg-amber-400 px-4 py-1.5 text-xs font-semibold text-amber-950 md:px-8">
            <span>Admin-Ansicht: Änderungen gelten für die ganze Klasse</span>
            <button className="rounded-md bg-amber-950/10 px-2 py-1 hover:bg-amber-950/20" onClick={() => setAdminMode(false)}>Beenden</button>
          </div>
        )}
      </header>
      {(preview || stale) && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200 md:px-8">
          {preview ? 'Vorschau ohne Datenbank: Supabase ist noch nicht verbunden, Änderungen gehen beim Neuladen verloren.'
            : 'Die Daten können gerade nicht geladen werden – bitte Verbindung prüfen.'}
        </div>
      )}
      <main key={route} className="animate-fade mx-auto max-w-[1280px] px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-5 md:px-8 md:py-8"><Page /></main>

      {/* Handy: Leiste unten */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-ink-800 dark:bg-ink-900/95 md:hidden" aria-label="Navigation">
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map((id) => {
            const r = ROUTES.find((x) => x.id === id)!
            const active = route === id
            return (
              <a key={id} href={'#' + id} aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? 'text-brand-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${active ? 'bg-brand-100 dark:bg-ink-700' : ''}`}><r.icon size={20} /></span>
                {id === 'eintraege' ? 'Einträge' : id === 'dashboard' ? 'Start' : r.label}
              </a>
            )
          })}
          <button onClick={() => setMore(true)} aria-expanded={more}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${!MOBILE_TABS.includes(route) ? 'text-brand-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
            <span className={`relative grid h-8 w-12 place-items-center rounded-full ${!MOBILE_TABS.includes(route) ? 'bg-brand-100 dark:bg-ink-700' : ''}`}><Menu size={20} />{newVersion && <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-brand-600" />}</span>Mehr
          </button>
        </div>
      </nav>

      {/* Handy: «Mehr»-Blatt */}
      {more && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mehr">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setMore(false)} />
          <div className="animate-fade absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-2xl dark:bg-ink-900">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-ink-700" />
            <div className="mb-3 flex items-center justify-between">
              <div><p className="font-semibold">{me?.full_name}</p><p className="muted text-xs">{isAdmin ? 'Administrator' : realAdmin ? 'Normale Ansicht' : 'Schüler/in'}</p></div>
              <button className="btn-ghost !px-2" onClick={() => setMore(false)} aria-label="Schliessen"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ROUTES.filter((r) => !MOBILE_TABS.includes(r.id)).map((r) => (
                <a key={r.id} href={'#' + r.id} className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl text-xs font-medium ${route === r.id ? 'bg-brand-700 text-white' : 'bg-slate-100 dark:bg-ink-800'}`}>
                  <r.icon size={22} />{r.label}
                </a>
              ))}
            </div>
            {realAdmin && <div className="mt-3"><AdminSwitch /></div>}
            <button className="btn-outline mt-3 w-full" onClick={() => signOut()}><LogOut size={16} />Abmelden</button>
            <div className="mt-2 flex justify-center"><VersionButton /></div>
          </div>
        </div>
      )}
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </div>
  )
}

function SearchDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const { events, holidays, posts } = useData()
  const [q, setQ] = useState('')
  useEffect(() => { if (open) setQ('') }, [open])
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const ev = events.filter((e) => [e.title, e.subject, e.room, e.teacher, e.description, catOf(e.category).label, fmt(e.date)].join(' ').toLowerCase().includes(s))
      .map((e) => ({ key: e.id, title: e.title, meta: `${fmt(e.date)}${e.start ? ' · ' + e.start : ''} · ${catOf(e.category).label}`, color: e.color || catOf(e.category).color, route: (e.private ? 'eintraege' : e.category === 'pruefung' ? 'pruefungen' : 'kalender') as Route, date: e.date }))
    const ho = holidays.filter((h) => [h.title, h.note, holOf(h.type).label].join(' ').toLowerCase().includes(s))
      .map((h) => ({ key: h.id, title: h.title, meta: `${fmt(h.start)}${h.end !== h.start ? ' – ' + fmt(h.end) : ''} · ${holOf(h.type).label}`, color: holOf(h.type).color, route: 'ferien' as Route, date: h.start }))
    const po = posts.filter((p) => [p.title, p.body, p.subject, p.author].join(' ').toLowerCase().includes(s))
      .map((p) => ({ key: 'p' + p.id, title: p.title, meta: `${p.type === 'lernziele' ? 'Lernziele' : 'Beitrag'}${p.author ? ' · ' + p.author : ''}`, color: p.type === 'lernziele' ? '#d97706' : '#d90235', route: 'pinnwand' as Route, date: '' }))
    return [...ev, ...po, ...ho].slice(0, 40)
  }, [q, events, holidays, posts])
  return (
    <Modal open={open} onClose={onClose} title="Suche">
      <input className="input" placeholder="Titel, Fach, Raum, Lehrperson, Datum …" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-3 divide-y divide-slate-100 dark:divide-ink-800">
        {hits.map((h) => (
          <li key={h.key}>
            <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-ink-800" onClick={() => { go(h.route, h.date); onClose() }}>
              <Dot color={h.color} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{h.title}</span><span className="muted block text-xs">{h.meta}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {q && !hits.length && <p className="muted py-6 text-center text-sm">Keine Treffer.</p>}
    </Modal>
  )
}
