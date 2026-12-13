import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useCol, useStore } from './store'
import { backend, type Profile as AccountProfile } from './backend'
import type { Absence, ClassEvent, ClassInfo, Grade, GroupDone, GroupWork, Holiday, Lesson, Post, Profile, Student } from './types'
import { catOf, holOf } from './types'
import { addDays, inRange, isoWeekday, toMin } from './dates'

interface Data {
  events: ClassEvent[] // Klassentermine + eigene private Einträge
  holidays: Holiday[]; lessons: Lesson[]; students: Student[]; absences: Absence[]
  grades: Grade[]; profile: Profile; groupWorks: GroupWork[]; classInfo: ClassInfo;
  posts: Post[]; pinned: Set<string>; groupDone: GroupDone[]; accounts: AccountProfile[]; loading: boolean; stale: boolean
}
const DataCtx = createContext<Data>(null as unknown as Data)
export const useData = () => useContext(DataCtx)

const fillEvent = (e: ClassEvent, priv: boolean): ClassEvent => ({
  ...e, subject: e.subject ?? '', endDate: e.endDate ?? '', start: e.start ?? '', end: e.end ?? '', room: e.room ?? '',
  teacher: e.teacher ?? '', description: e.description ?? '', color: e.color ?? '', private: priv, author: e.author ?? '',
})

export function DataProvider({ children }: { children: ReactNode }) {
  const { me, isAdmin, realAdmin, uid } = useStore()
  const ev = useCol<ClassEvent>('events')
  const pe = useCol<ClassEvent>('personal')
  const ho = useCol<Holiday>('holidays')
  const le = useCol<Lesson>('lessons')
  const ab = useCol<Absence>('absences')
  const gr = useCol<Grade>('grades')
  const gw = useCol<GroupWork>('groups')
  const ci = useCol<ClassInfo>('classinfo')
  const po = useCol<Post>('posts')
  const pi = useCol<{ id: string }>('pins')
  const gd = useCol<GroupDone>('group_done')
  const [accounts, setAccounts] = useState<AccountProfile[]>([])
  useEffect(() => { if (realAdmin && uid) backend.listProfiles().then(setAccounts).catch(() => {}) }, [realAdmin, uid])

  const value = useMemo<Data>(() => ({
    // Persönliche Klassentermine (z. B. Coaching) nur für die betroffene Person – der Admin sieht alle nur in der Admin-Ansicht
    events: [...ev.items.filter((e) => !e.for || e.for === uid || isAdmin).map((e) => fillEvent(e, false)), ...pe.items.filter((e) => (e as unknown as { kind?: string }).kind !== 'post').map((e) => fillEvent(e, true))]
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))),
    holidays: ho.items.map((h) => ({ ...h, note: h.note ?? '', end: h.end || h.start })).sort((a, b) => a.start.localeCompare(b.start)),
    lessons: le.items.map((l) => ({ ...l, skip: l.skip ?? [] })),
    students: (isAdmin ? accounts : me ? [me] : []).map((p) => ({ id: p.id, name: p.full_name })),
    // In der normalen Ansicht sieht auch der Admin nur die eigenen Absenzen
    absences: ab.items.filter((a) => isAdmin || !a.owner || a.owner === uid).sort((a, b) => b.date.localeCompare(a.date)),
    grades: [...gr.items].sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    profile: { me: me?.full_name, ...(me?.settings ?? {}) },
    groupWorks: gw.items.map((g) => ({ ...g, groups: g.groups ?? [], description: g.description ?? '', subject: g.subject ?? '' })).sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    classInfo: ci.items.find((c) => c.id === 'main') ?? { id: 'main' },
    posts: [
      ...po.items.map((p) => ({ ...p, body: p.body ?? '', private: false })),
      ...(pe.items as unknown as Post[]).filter((p) => p.kind === 'post').map((p) => ({ ...p, body: p.body ?? '', private: true })),
    ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    pinned: new Set(pi.items.map((p) => p.id)),
    groupDone: gd.items,
    accounts,
    loading: ev.loading || ho.loading,
    stale: ev.failed || ho.failed,
  }), [ev.items, pe.items, ho.items, le.items, ab.items, gr.items, gw.items, ci.items, po.items, pi.items, gd.items, me, isAdmin, uid, accounts, ev.loading, ho.loading, ev.failed, ho.failed])
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>
}

/* ---------- Kalender-Vorkommen ---------- */
export interface Occ {
  key: string
  kind: 'event' | 'holiday' | 'lesson'
  title: string
  subtitle: string
  date: string
  endDate?: string
  start?: string
  end?: string
  color: string
  category: string
  room?: string
  teacher?: string
  description?: string
  ref: ClassEvent | Holiday | Lesson
  cancelled?: boolean
  private?: boolean
}

export function freeDay(holidays: Holiday[], d: string) {
  return holidays.find((h) => holOf(h.type).free && inRange(d, h.start, h.end))
}

export function lessonsOn(lessons: Lesson[], holidays: Holiday[], d: string, includeCancelled = false): Occ[] {
  const free = freeDay(holidays, d)
  const out: Occ[] = []
  for (const l of lessons) {
    let hit = false
    if (l.kind === 'single') hit = l.date === d
    else hit = l.weekday === isoWeekday(d) && d >= (l.validFrom || '0000') && d <= (l.validTo || '9999') && !free
    if (!hit) continue
    const cancelled = (l.skip || []).includes(d)
    if (cancelled && !includeCancelled) continue
    out.push({
      key: `l-${l.id}-${d}`, kind: 'lesson', title: l.subject || 'Lektion', subtitle: [l.room && `Zi. ${l.room}`, l.teacher].filter(Boolean).join(' · '),
      date: d, start: l.start, end: l.end, color: l.color || catOf('lektion').color, category: 'lektion',
      room: l.room, teacher: l.teacher, description: l.note, ref: l, cancelled,
    })
  }
  return out.sort((a, b) => toMin(a.start) - toMin(b.start))
}

export function occurrences(d: Pick<Data, 'events' | 'holidays' | 'lessons'>, from: string, to: string, withLessons = true): Occ[] {
  const out: Occ[] = []
  for (const e of d.events) {
    const end = e.endDate || e.date
    if (end < from || e.date > to) continue
    out.push({
      key: (e.private ? 'p-' : 'e-') + e.id, kind: 'event', title: e.title, subtitle: [e.subject, e.room && `Zi. ${e.room}`].filter(Boolean).join(' · '),
      date: e.date, endDate: e.endDate, start: e.start, end: e.end, color: e.color || catOf(e.category).color,
      category: e.category, room: e.room, teacher: e.teacher, description: e.description, ref: e, private: e.private,
    })
  }
  for (const h of d.holidays) {
    if (h.end < from || h.start > to) continue
    out.push({
      key: 'h-' + h.id, kind: 'holiday', title: h.title, subtitle: holOf(h.type).label, date: h.start, endDate: h.end,
      color: holOf(h.type).color, category: 'ferien', description: h.note, ref: h,
    })
  }
  if (withLessons) {
    for (let x = from; x <= to; x = addDays(x, 1)) out.push(...lessonsOn(d.lessons, d.holidays, x))
  }
  return out
}

export const onDay = (occ: Occ[], d: string) => occ.filter((o) => inRange(d, o.date, o.endDate))
export const timed = (o: Occ) => !!o.start && (!o.endDate || o.endDate === o.date)
