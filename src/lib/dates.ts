// Alle Daten als 'YYYY-MM-DD'-Strings, gerechnet in UTC-Tagen, "heute" in Europe/Zurich.
export const TZ = 'Europe/Zurich'

export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function nowHM(now = new Date()): string {
  return new Intl.DateTimeFormat('de-CH', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(now)
}
export function zurichHour(now = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(now)) % 24
}
const toUTC = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const fromUTC = (t: number) => new Date(t).toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => fromUTC(toUTC(iso) + n * 86400000)
export const diffDays = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86400000)
/** 1 = Montag … 7 = Sonntag */
export const isoWeekday = (iso: string) => ((new Date(toUTC(iso)).getUTCDay() + 6) % 7) + 1
export const startOfWeek = (iso: string) => addDays(iso, 1 - isoWeekday(iso))

/** ISO-8601-Kalenderwoche (wie in der Schweiz gebräuchlich) */
export function isoWeek(iso: string): number {
  const thursday = addDays(iso, 4 - isoWeekday(iso))
  const yearStart = thursday.slice(0, 4) + '-01-01'
  return Math.floor(diffDays(yearStart, thursday) / 7) + 1
}
export const isoWeekYear = (iso: string) => Number(addDays(iso, 4 - isoWeekday(iso)).slice(0, 4))

export const WD_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
export const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
export const weekdayName = (iso: string) => WD_LONG[isoWeekday(iso) - 1]

/** TT.MM.JJJJ */
export function fmt(iso?: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}
export const fmtShort = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
export function fmtLong(iso: string): string {
  return `${weekdayName(iso)}, ${Number(iso.slice(8, 10))}. ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}
export function fmtRange(a: string, b?: string): string {
  if (!b || a === b) return fmt(a)
  return `${fmt(a)} – ${fmt(b)}`
}
export const monthKey = (iso: string) => iso.slice(0, 7)
export const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`

export const toMin = (hm?: string) => {
  if (!hm) return 0
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + (m || 0)
}
export function inRange(d: string, a: string, b?: string) {
  return d >= a && d <= (b || a)
}
/** Lektionen à 45 Minuten aus einer Zeitspanne, mindestens 1 */
export function lessonsFromDuration(start: string, end: string): number {
  const mins = toMin(end) - toMin(start)
  if (mins <= 0) return 1
  return Math.max(1, Math.round(mins / 45))
}
export function countdownParts(targetIso: string, targetHM: string | undefined, now = new Date()) {
  const today = todayISO(now)
  const days = diffDays(today, targetIso)
  const mins = days * 1440 + toMin(targetHM || '00:00') - toMin(nowHM(now))
  const m = Math.max(0, mins)
  return { days: Math.floor(m / 1440), hours: Math.floor((m % 1440) / 60), minutes: m % 60, calendarDays: days }
}
/** Minuten seit Mitternacht in Zürich, mit Sekundenanteil */
export function zurichMinutes(now = new Date()): number {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    .format(now).split(':').map(Number)
  return (h % 24) * 60 + m + s / 60
}
export function clockHMS(now = new Date()): string {
  return new Intl.DateTimeFormat('de-CH', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now)
}
