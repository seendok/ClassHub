export type Category =
  | 'lektion' | 'coaching' | 'sport' | 'pruefung' | 'ferien' | 'abgabe' | 'veranstaltung' | 'sonstiges'

export const CATEGORIES: { id: Category; label: string; color: string }[] = [
  { id: 'lektion', label: 'Schulstunde', color: '#3b5b9a' },
  { id: 'coaching', label: 'Coaching', color: '#0d9488' },
  { id: 'sport', label: 'Sportunterricht', color: '#16a34a' },
  { id: 'pruefung', label: 'Prüfung', color: '#dc2626' },
  { id: 'ferien', label: 'Ferien / Feiertag', color: '#d97706' },
  { id: 'abgabe', label: 'Abgabetermin', color: '#9333ea' },
  { id: 'veranstaltung', label: 'Klassenveranstaltung', color: '#db2777' },
  { id: 'sonstiges', label: 'Sonstiges', color: '#64748b' },
]
export const catOf = (c: string) => CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[7]

export interface ClassEvent {
  id: string
  title: string
  subject: string
  date: string // YYYY-MM-DD
  endDate?: string
  start?: string // HH:MM ('' = ganztägig / gemäss Stundenplan)
  end?: string
  room: string
  teacher: string
  description: string
  category: Category
  color: string
  private?: boolean // nur für mich sichtbar (Tabelle personal)
  owner?: string | null // Konto, das den Eintrag erstellt hat
  author?: string // Name, wenn ein/e Schüler/in für die Klasse postet
  for?: string // nur für dieses Konto sichtbar (z. B. Einzelcoaching)
}

export type HolidayType = 'schulferien' | 'feiertag' | 'frei' | 'semesterferien' | 'veranstaltung'
export const HOLIDAY_TYPES: { id: HolidayType; label: string; color: string; free: boolean }[] = [
  { id: 'schulferien', label: 'Schulferien', color: '#d97706', free: true },
  { id: 'feiertag', label: 'Feiertag', color: '#e11d48', free: true },
  { id: 'frei', label: 'Unterrichtsfrei', color: '#0891b2', free: true },
  { id: 'semesterferien', label: 'Semesterferien', color: '#7c3aed', free: true },
  { id: 'veranstaltung', label: 'Schulische Veranstaltung', color: '#475569', free: false },
]
export const holOf = (t: string) => HOLIDAY_TYPES.find((x) => x.id === t) ?? HOLIDAY_TYPES[4]

export interface Holiday {
  id: string
  title: string
  type: HolidayType
  start: string
  end: string
  note: string
}

export interface Lesson {
  id: string
  kind: 'weekly' | 'single'
  weekday: number // 1=Mo … 5=Fr (6=Sa)
  date?: string // für Sonderstunden
  start: string
  end: string
  subject: string
  teacher: string
  room: string
  color: string
  validFrom: string
  validTo: string
  skip: string[] // ausgefallene Daten
  note: string
}

export const REASONS = ['Krankheit', 'Verspätung', 'Arzttermin', 'Privat', 'Sonstiges'] as const
export interface Absence {
  id: string
  owner?: string | null
  student: string
  date: string
  subject: string
  teacher: string
  lessons: number
  reason: string
  excused: boolean
  fullDay: boolean
  note: string
}

export const HKBS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
/** Französisch (KF) zählt nicht zu einem HKB, sondern zum Wahlpflichtbereich */
export const WPB = 'WPB'
/** Teilbereiche pro Fach (Dropdown im Notenformular) */
export const TEILBEREICHE: Record<string, string[]> = {
  BF: ['Rechnungswesen', 'Verträge', 'Sonstiges'],
}
export const areaOfSubject = (subject?: string) => (subject === 'KF' ? WPB : '')
/** Fächer (Lernbereiche) gemäss Stundenplan */
export const FAECHER = [
  { id: 'BF', name: 'Business Finance', color: '#3b5b9a' },
  { id: 'BT', name: 'Business Technology', color: '#0284c7' },
  { id: 'KD', name: 'Kommunikation Deutsch', color: '#7c3aed' },
  { id: 'KE', name: 'Kommunikation Englisch', color: '#0d9488' },
  { id: 'KF', name: 'Kommunikation Französisch', color: '#db2777' },
  { id: 'TE', name: 'Trainingseinheiten', color: '#ca8a04' },
  { id: 'Sport', name: 'Sport', color: '#16a34a' },
] as const
export interface Grade {
  id: string
  label: string
  hkb: string // '' = keinem HKB zugeordnet
  subject?: string // Fach, z. B. 'KD'; '' = keinem Fach zugeordnet
  part?: string // Teilbereich, z. B. 'Rechnungswesen' bei BF
  grade: number
  weight: number
  date: string
  note: string
}

export interface Student { id: string; name: string }

export interface Profile { me?: string; reminderDays?: number; targets?: Record<string, number> }

/** Gruppenarbeit mit Gruppen (nur Admin erstellt, alle sehen sie) */
export interface Member { id: string; name: string }
export interface WorkGroup { name: string; topic: string; members: Member[] }
export interface GroupWork {
  id: string
  title: string
  subject: string
  date: string // Abgabe / Präsentation
  description: string
  groups: WorkGroup[]
}
/** Allgemeine Infos zur Klasse (ein Dokument mit id «main») */
export interface ClassInfo { id: string; klassenchef?: string; stellvertretung?: string }

/** Beitrag auf der Pinnwand (öffentlich in «posts», privat in «personal» mit kind «post») */
export type PostKind = 'beitrag' | 'lernziele'
export interface Post {
  id: string
  owner?: string | null
  kind: 'post'
  type: PostKind
  title: string
  body: string
  examId?: string // bei Lernzielen: die Prüfung
  subject?: string
  author?: string
  createdAt: string // ISO
  private?: boolean
}
/** Erledigte Gruppe einer Gruppenarbeit */
export interface GroupDone { id: string; owner?: string | null; workId: string; group: string; by: string; at: string }
