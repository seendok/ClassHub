import { useEffect, useMemo, useState } from 'react'
import { BellRing, CalendarDays, CalendarRange, ChevronRight, Clock, Coffee, GraduationCap, MapPin, UserX, Utensils } from 'lucide-react'
import { useData, lessonsOn, freeDay } from '../lib/data'
import { countdownParts, diffDays, fmt, fmtLong, fmtShort, isoWeek, nowHM, todayISO, weekdayName, zurichHour } from '../lib/dates'
import { catOf, holOf } from '../lib/types'
import { Clamp, Dot, Empty, shortRoom } from '../components/ui'
import { useStore } from '../lib/store'
import { allDone, doneOf, myGroup } from './Groups'
import { PostCard } from './Board'
import { countLessons, daySchedule, durationMin, fmtMin, statusAt, type Slot } from '../lib/breaks'
import { clockHMS, isoWeekday, toMin, zurichMinutes } from '../lib/dates'
import { go } from '../App'

export function useNow(ms = 30000) {
  const [n, setN] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t) }, [ms])
  return n
}

export const upcomingExams = (events: ReturnType<typeof useData>['events'], today: string, hm: string) =>
  events.filter((e) => e.category === 'pruefung' && (e.date > today || (e.date === today && (!e.start || e.start >= hm))))

export default function Dashboard() {
  const d = useData()
  const now = useNow()
  const today = todayISO(now)
  const hm = nowHM(now)
  const hour = zurichHour(now)
  const greet = hour < 5 ? 'Guten Abend' : hour < 11 ? 'Guten Morgen' : hour < 17 ? 'Guten Tag' : 'Guten Abend'
  const reminder = d.profile.reminderDays ?? 7

  const exams = useMemo(() => upcomingExams(d.events, today, hm), [d.events, today, hm])
  const next = exams[0]
  const cd = next ? countdownParts(next.date, next.start, now) : null
  const soon = exams.filter((e) => diffDays(today, e.date) <= reminder)
  const otherEvents = d.events.filter((e) => e.category !== 'pruefung' && (e.endDate || e.date) >= today).slice(0, 5)
  const todayLessons = lessonsOn(d.lessons, d.holidays, today)
  const slots = useMemo(() => daySchedule(todayLessons, isoWeekday(today)), [d.lessons, d.holidays, today]) // eslint-disable-line
  const nowMin = zurichMinutes(now)
  const todayEvents = d.events.filter((e) => today >= e.date && today <= (e.endDate || e.date))
  const free = freeDay(d.holidays, today)
  const hols = d.holidays.filter((h) => h.end >= today && h.type !== 'veranstaltung').slice(0, 4)
  const { isAdmin, me: account } = useStore()
  const firstName = (account?.full_name || '').trim().split(/\s+/)[0] || 'THS 1c'
  const me = isAdmin ? undefined : d.profile.me
  const myAbs = me ? d.absences.filter((a) => a.student === me) : d.absences
  const total = myAbs.reduce((s, a) => s + (a.lessons || 0), 0)
  const exc = myAbs.filter((a) => a.excused).reduce((s, a) => s + (a.lessons || 0), 0)

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card flex flex-col justify-between p-6">
          <div>
            <p className="muted text-sm">{fmtLong(today)} · KW {isoWeek(today)}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{greet}, {firstName}!</h1>
            <p className="muted mt-2 max-w-lg">
              {free ? `Heute ist unterrichtsfrei: ${free.title}.` : countLessons(todayLessons) ? `Heute ${countLessons(todayLessons) === 1 ? 'steht 1 Lektion' : `stehen ${countLessons(todayLessons)} Lektionen`} auf dem Plan${todayLessons.length > countLessons(todayLessons) ? ' (plus SOL)' : ''}.` : todayLessons.length ? 'Heute steht nur SOL auf dem Plan.' : 'Für heute sind keine Lektionen eingetragen.'}
              {exams.length ? ` ${exams.length} Prüfungen stehen noch an.` : ''}
            </p>
            <LiveNow slots={slots} />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { r: 'kalender', l: 'Kalender', i: CalendarDays },
              { r: 'stundenplan', l: 'Stundenplan', i: CalendarRange },
              { r: 'absenzen', l: 'Absenzen', i: UserX },
              { r: 'noten', l: 'Notenrechner', i: GraduationCap },
            ].map((q) => (
              <a key={q.r} href={'#' + q.r} className="flex min-h-[64px] flex-col justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium transition hover:border-brand-300 hover:bg-brand-50 dark:border-ink-800 dark:hover:bg-ink-800">
                <q.i size={18} className="text-brand-600 dark:text-brand-300" />{q.l}
              </a>
            ))}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-ink-800 p-6 text-white shadow-sm dark:bg-brand-700">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
          <p className="text-sm text-brand-200">Nächste Prüfung</p>
          {next && cd ? (
            <>
              <p className="mt-1 text-xl font-semibold">{next.title}</p>
              <p className="text-sm text-brand-200">{weekdayName(next.date)}, {fmt(next.date)}{next.start ? ` · ${next.start} Uhr` : ' · gemäss Stundenplan'}{next.subject ? ` · ${next.subject}` : ''}</p>
              <div className="mt-5 flex gap-3">
                {[[cd.days, 'Tage'], [cd.hours, 'Std.'], [cd.minutes, 'Min.']].map(([v, l]) => (
                  <div key={l as string} className="min-w-[72px] rounded-xl bg-white/10 px-3 py-2 text-center">
                    <p className="text-3xl font-semibold tabular-nums">{v}</p><p className="text-xs text-brand-200">{l}</p>
                  </div>
                ))}
              </div>
              <button className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-white/90 hover:text-white" onClick={() => go('pruefungen')}>Alle Prüfungen <ChevronRight size={16} /></button>
            </>
          ) : <p className="mt-3 text-brand-200">Keine anstehenden Prüfungen eingetragen.</p>}
        </div>
      </section>

      <PinnedPosts />

      {soon.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <BellRing size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Erinnerung: {soon.length === 1 ? 'eine Prüfung' : `${soon.length} Prüfungen`} in den nächsten {reminder} Tagen</p>
            <p className="mt-0.5">{soon.map((e) => `${e.title} (${fmtShort(e.date)}${e.start ? ' ' + e.start : ''})`).join(' · ')}</p>
          </div>
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Heute" link="stundenplan" linkLabel="Stundenplan">
          {free && <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{free.title} – unterrichtsfrei</p>}
          {todayLessons.length + todayEvents.length === 0 && !free
            ? <Empty icon={<Clock size={20} />} title="Keine Lektionen heute" text="Lektionen erscheinen hier, sobald der Stundenplan erfasst ist." />
            : <ul className="space-y-1.5">
              {todayEvents.map((e) => <Row key={e.id} color={e.color || catOf(e.category).color} title={e.title} meta={e.start ? `${e.start}${e.end ? '–' + e.end : ''}` : 'ganztägig'} sub={e.room} />)}
              {slots.map((sl) => sl.kind === 'lesson'
                ? <Row key={sl.occ!.key} color={sl.occ!.color} title={sl.title} meta={`${sl.start}–${sl.end}`} sub={sl.occ!.subtitle} live={nowMin >= toMin(sl.start) && nowMin < toMin(sl.end)} done={nowMin >= toMin(sl.end)} />
                : <PauseRow key={'p' + sl.start} slot={sl} live={nowMin >= toMin(sl.start) && nowMin < toMin(sl.end)} done={nowMin >= toMin(sl.end)} />)}
            </ul>}
        </Panel>

        <Panel title="Nächste Prüfungen" link="pruefungen" linkLabel="Alle">
          {exams.length === 0 ? <Empty icon={<GraduationCap size={20} />} title="Keine Prüfungen geplant" /> :
            <ul className="space-y-1.5">{exams.slice(0, 5).map((e) => (
              <Row key={e.id} color={e.color || catOf('pruefung').color} title={e.title} meta={`${fmtShort(e.date)} · in ${diffDays(today, e.date)} T.`} sub={[e.subject, e.start ? e.start + ' Uhr' : 'gemäss Stundenplan'].filter(Boolean).join(' · ')} desc={e.description} tag={e.private ? 'privat' : undefined} />
            ))}</ul>}
        </Panel>

        <Panel title="Wichtige Termine" link="kalender" linkLabel="Kalender">
          {otherEvents.length === 0 ? <Empty icon={<CalendarDays size={20} />} title="Keine weiteren Termine" /> :
            <ul className="space-y-1.5">{otherEvents.map((e) => (
              <Row key={e.id} color={e.color || catOf(e.category).color} title={e.title} meta={fmtShort(e.date)} tag={e.private ? 'privat' : undefined}
                sub={[e.start && `${e.start}${e.end ? '–' + e.end : ''}`, shortRoom(e.room), e.author && `von ${e.author}`].filter(Boolean).join(' · ')}
                desc={[e.description, e.room && e.room !== shortRoom(e.room) ? `Ort: ${e.room}` : ''].filter(Boolean).join(' ')} />
            ))}</ul>}
        </Panel>

        <Panel title={me ? `Absenzen · ${me}` : 'Absenzen der Klasse'} link="absenzen" linkLabel="Verwalten">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="Lektionen" value={total} />
            <Mini label="Entschuldigt" value={exc} color="#16a34a" />
            <Mini label="Offen" value={total - exc} color={total - exc ? '#dc2626' : undefined} />
          </div>
          {myAbs.slice(0, 3).map((a) => <p key={a.id} className="muted mt-2 truncate text-xs">{fmt(a.date)} · {a.subject || 'ganzer Tag'} · {a.lessons} L. · {a.excused ? 'entschuldigt' : 'unentschuldigt'}{me ? '' : ` · ${a.student}`}</p>)}
          {!myAbs.length && <p className="muted mt-3 text-center text-sm">Noch keine Absenzen erfasst.</p>}
        </Panel>

        <Panel title="Kommende Ferien & freie Tage" link="ferien" linkLabel="Übersicht">
          {hols.length === 0 ? <Empty icon={<CalendarDays size={20} />} title="Keine Ferien eingetragen" /> :
            <ul className="space-y-1.5">{hols.map((h) => {
              const dd = diffDays(today, h.start)
              return <Row key={h.id} color={holOf(h.type).color} title={h.title} meta={dd <= 0 ? 'läuft' : `in ${dd} T.`} sub={h.start === h.end ? fmt(h.start) : `${fmt(h.start)} – ${fmt(h.end)}`} />
            })}</ul>}
        </Panel>

        <Panel title="Unsere Klasse" link="gruppen" linkLabel="Gruppen">
          <ClassPanel today={today} />
        </Panel>

        <Panel title="Diese Woche">
          <WeekStrip today={today} />
        </Panel>
      </section>
    </div>
  )
}

function WeekStrip({ today }: { today: string }) {
  const d = useData()
  const days = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(today + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + i); return x.toISOString().slice(0, 10)
  })
  return (
    <ul className="space-y-1">
      {days.map((day) => {
        const ev = d.events.filter((e) => day >= e.date && day <= (e.endDate || e.date))
        const all = lessonsOn(d.lessons, d.holidays, day)
        const n = countLessons(all)
        const sol = all.length - n
        return (
          <li key={day} className="flex items-start gap-3 rounded-lg px-2 py-1.5 text-sm">
            <span className={`w-[5.5rem] shrink-0 whitespace-nowrap font-medium ${day === today ? 'text-brand-600 dark:text-brand-300' : ''}`}>{weekdayName(day).slice(0, 2)} {fmtShort(day)}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="muted whitespace-nowrap text-xs">{n ? `${n} ${n === 1 ? 'Lektion' : 'Lektionen'}${sol ? ' + SOL' : ''}` : sol ? 'nur SOL' : '–'}</span>
              {ev.length > 0 && <span className="flex min-w-0 flex-wrap gap-1">
                {ev.map((e) => <span key={e.id} className="chip block max-w-full truncate text-white" style={{ background: e.color || catOf(e.category).color }} title={e.title}>{e.title}</span>)}
              </span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Panel({ title, link, linkLabel, children }: { title: string; link?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {link && <a href={'#' + link} className="inline-flex items-center text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">{linkLabel}<ChevronRight size={16} /></a>}
      </div>
      {children}
    </div>
  )
}
function Row({ color, title, meta, sub, live, desc, tag, done }: { color: string; title: string; meta: string; sub?: string; live?: boolean; desc?: string; tag?: string; done?: boolean }) {
  return (
    <li className={`flex items-start gap-3 rounded-xl px-2 py-2 ${live ? 'bg-brand-50 ring-1 ring-brand-200 dark:bg-ink-800 dark:ring-brand-600' : ''} ${done ? 'opacity-45' : ''}`}>
      <span className="mt-1.5"><Dot color={color} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}{live && <span className="chip ml-2 bg-brand-600 text-white">jetzt</span>}{tag && <span className="chip ml-2 bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">{tag}</span>}</p>
        {sub && <p className="muted flex items-center gap-1 truncate text-xs">{sub.includes('Zi.') && <MapPin size={12} />}{sub}</p>}
        {desc && <Clamp text={desc} className="muted mt-0.5 block text-xs leading-relaxed" />}
      </div>
      <span className="muted shrink-0 text-xs tabular-nums">{meta}</span>
    </li>
  )
}
function Mini({ label, value, color }: { label: string; value: number; color?: string }) {
  return <div className="rounded-xl bg-slate-50 py-3 dark:bg-ink-800"><p className="text-2xl font-semibold tabular-nums" style={color ? { color } : undefined}>{value}</p><p className="muted text-xs">{label}</p></div>
}

function PauseRow({ slot, live, done }: { slot: Slot; live: boolean; done: boolean }) {
  const lunch = slot.kind === 'mittag'
  return (
    <li className={`flex items-center gap-3 rounded-xl border border-dashed px-2 py-1.5 text-xs ${live ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100' : 'border-slate-200 text-slate-500 dark:border-ink-700 dark:text-slate-400'} ${done ? 'opacity-45' : ''}`}>
      {lunch ? <Utensils size={14} className="ml-0.5 shrink-0" /> : <Coffee size={14} className="ml-0.5 shrink-0" />}
      <span className="flex-1 font-medium">{slot.title} · {durationMin(slot)} Min.{live && <span className="chip ml-2 bg-amber-400 text-amber-950">jetzt</span>}</span>
      <span className="tabular-nums">{slot.start}–{slot.end}</span>
    </li>
  )
}

/** Live-Uhr mit «Jetzt läuft» und «Als Nächstes» – tickt jede Sekunde */
function LiveNow({ slots }: { slots: Slot[] }) {
  const now = useNow(1000)
  const st = statusAt(slots, zurichMinutes(now))
  const label = (s: Slot) => s.kind === 'lesson' ? s.title : s.title
  let main = '', sub = '', progress: number | null = null, tone = 'brand'
  if (st.state === 'before') { main = `Unterricht beginnt um ${st.next.start}`; sub = `in ${fmtMin(st.inMin)} · ${label(st.next)}` }
  else if (st.state === 'now') {
    const isBreak = st.slot.kind !== 'lesson'
    tone = isBreak ? 'amber' : 'navy'
    main = isBreak ? `${st.slot.title} bis ${st.slot.end}` : `${st.slot.title}`
    sub = `noch ${fmtMin(st.leftMin)}${!isBreak ? ` · bis ${st.slot.end}` : ''}${st.next ? ` · danach ${st.next.kind === 'lesson' ? st.next.title : st.next.title}` : ' · danach Schluss'}`
    progress = st.progress
  } else if (st.state === 'gap') { main = `Frei bis ${st.next.start}`; sub = `danach ${label(st.next)}` }
  else if (st.state === 'done') { main = 'Schluss für heute'; sub = `letzte Lektion bis ${st.last.end}` }
  return (
    <div className={`mt-5 rounded-2xl p-4 ${tone === 'amber' ? 'bg-amber-50 dark:bg-amber-900/25' : 'bg-slate-50 dark:bg-ink-800/60'}`}>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="muted text-xs font-medium">{st.state === 'now' ? (st.slot.kind === 'lesson' ? 'Jetzt läuft' : 'Jetzt') : st.state === 'none' ? 'Heute' : 'Als Nächstes'}</p>
          <p className="font-semibold leading-snug">{st.state === 'none' ? 'Kein Unterricht' : main}</p>
          {sub && <p className="muted text-xs">{sub}</p>}
        </div>
        <p className="order-first shrink-0 text-3xl font-semibold tabular-nums tracking-tight sm:order-none md:text-4xl" aria-label="Aktuelle Uhrzeit">{clockHMS(now)}</p>
      </div>
      {progress !== null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-ink-700">
          <div className={`h-full rounded-full ${tone === 'amber' ? 'bg-amber-500' : 'bg-brand-600 dark:bg-brand-300'}`} style={{ width: `${Math.min(100, progress * 100)}%` }} />
        </div>
      )}
    </div>
  )
}

function ClassPanel({ today }: { today: string }) {
  const { classInfo, groupWorks, groupDone } = useData()
  const { uid } = useStore()
  const mine = groupWorks.filter((w) => { const g = myGroup(w, uid); return (!w.date || w.date >= today) && g && !doneOf(groupDone, w, g) && !allDone(groupDone, w) }).slice(0, 3)
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-ink-800/60">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
          {(classInfo.klassenchef || '?').split(/\s+/).map((x) => x[0]).slice(0, 2).join('')}
        </span>
        <div className="min-w-0">
          <p className="muted text-xs">Klassenchef</p>
          <p className="truncate font-semibold">{classInfo.klassenchef || 'noch nicht eingetragen'}</p>
          {classInfo.stellvertretung && <p className="muted truncate text-xs">Stellvertretung: {classInfo.stellvertretung}</p>}
        </div>
      </div>
      {mine.length > 0 ? (
        <ul className="space-y-2">
          {mine.map((w) => { const g = myGroup(w, uid)!; return (
            <li key={w.id} className="text-sm">
              <p className="font-medium">{w.title}{w.date && <span className="muted font-normal"> · {fmtShort(w.date)}</span>}</p>
              <p className="muted text-xs">{g.name}{g.topic ? ` · ${g.topic}` : ''} · mit {g.members.filter((m) => m.id !== uid).map((m) => m.name.split(' ')[0]).join(', ') || 'niemandem'}</p>
            </li>
          ) })}
        </ul>
      ) : <p className="muted text-sm">Du bist gerade in keiner Gruppenarbeit eingeteilt.</p>}
    </div>
  )
}

function PinnedPosts() {
  const { posts, pinned } = useData()
  const list = posts.filter((p) => pinned.has(p.id))
  if (!list.length) return null
  return (
    <section aria-label="Angepinnt" className="grid gap-3 md:grid-cols-2">
      {list.slice(0, 4).map((p) => <PostCard key={p.id} post={p} compact />)}
    </section>
  )
}
