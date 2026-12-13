import type { Occ } from './data'
import { toMin } from './dates'

export interface Slot {
  kind: 'lesson' | 'pause' | 'mittag'
  start: string
  end: string
  title: string
  occ?: Occ
}

export const isSOL = (o: Occ) => /^SOL\b/i.test(o.title.trim())
/** Anzahl Lektionen ohne SOL */
export const countLessons = (list: Occ[]) => list.filter((o) => !isSOL(o)).length
/** Mittagspause nur am Dienstag (2) und Mittwoch (3) */
const LUNCH_DAYS = [2, 3]
/** Ab dieser Lücke gilt es als Mittag statt als normale Pause */
const LUNCH_MIN = 30

/**
 * Tagesablauf mit Pausen. Die Pause ist die Lücke zwischen dem Ende einer Lektion und dem
 * Beginn der nächsten – ausser vor oder nach SOL. Lange Lücken sind nur Di/Mi eine Mittagspause.
 */
export function daySchedule(lessons: Occ[], weekday: number): Slot[] {
  const sorted = lessons.filter((o) => o.start && o.end && !o.cancelled).sort((a, b) => toMin(a.start) - toMin(b.start))
  const out: Slot[] = []
  sorted.forEach((o, i) => {
    out.push({ kind: 'lesson', start: o.start!, end: o.end!, title: o.title, occ: o })
    const next = sorted[i + 1]
    if (!next) return
    const gap = toMin(next.start) - toMin(o.end)
    if (gap <= 0 || isSOL(o) || isSOL(next)) return
    if (gap >= LUNCH_MIN) {
      if (LUNCH_DAYS.includes(weekday)) out.push({ kind: 'mittag', start: o.end!, end: next.start!, title: 'Mittagspause' })
    } else out.push({ kind: 'pause', start: o.end!, end: next.start!, title: 'Pause' })
  })
  return out
}

export const durationMin = (s: Slot) => toMin(s.end) - toMin(s.start)

export type Status =
  | { state: 'none' }
  | { state: 'before'; next: Slot; inMin: number }
  | { state: 'now'; slot: Slot; leftMin: number; progress: number; next?: Slot }
  | { state: 'gap'; next: Slot; inMin: number } // freie Zeit (z. B. Lücke ohne Pause)
  | { state: 'done'; last: Slot }

/** Was läuft gerade? `nowMin` = Minuten seit Mitternacht (mit Sekundenanteil) */
export function statusAt(slots: Slot[], nowMin: number): Status {
  if (!slots.length) return { state: 'none' }
  const first = slots[0], last = slots[slots.length - 1]
  if (nowMin < toMin(first.start)) return { state: 'before', next: first, inMin: toMin(first.start) - nowMin }
  if (nowMin >= toMin(last.end)) return { state: 'done', last }
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i], a = toMin(s.start), b = toMin(s.end)
    if (nowMin >= a && nowMin < b) {
      return { state: 'now', slot: s, leftMin: b - nowMin, progress: (nowMin - a) / (b - a), next: slots[i + 1] }
    }
  }
  const next = slots.find((s) => toMin(s.start) > nowMin)!
  return { state: 'gap', next, inMin: toMin(next.start) - nowMin }
}

export const fmtMin = (m: number) => {
  const r = Math.ceil(m)
  if (r < 60) return `${r} Min.`
  const h = Math.floor(r / 60), mm = r % 60
  return mm ? `${h} Std. ${mm} Min.` : `${h} Std.`
}
