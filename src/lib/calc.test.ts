import { describe, expect, it } from 'vitest'
import { overallAvg, requiredForOverall, requiredGrade, simpleAvg, weightedAvg, verdict, best, worst } from './grades'
import { addDays, fmt, isoWeek, isoWeekday, lessonsFromDuration, todayISO, weekdayName } from './dates'
import { lessonsOn } from './data'
import type { Holiday, Lesson } from './types'

describe('Notenrechner', () => {
  const gs = [{ grade: 4 }, { grade: 5 }, { grade: 5.5, weight: 2 }]
  it('ungewichteter Schnitt', () => expect(simpleAvg(gs)).toBeCloseTo(14.5 / 3))
  it('gewichteter Schnitt', () => expect(weightedAvg(gs)).toBeCloseTo((4 + 5 + 11) / 4))
  it('fehlende/0-Gewichtung = 1', () => expect(weightedAvg([{ grade: 4, weight: 0 }, { grade: 6 }])).toBe(5))
  it('beste/tiefste', () => { expect(best(gs)).toBe(5.5); expect(worst(gs)).toBe(4) })
  it('leere Liste', () => { expect(weightedAvg([])).toBeNull(); expect(requiredGrade([], 4.5)).toBe(4.5) })
  it('benötigte Note', () => {
    // (4+5+11 + x)/5 = 4.5 → x = 2.5
    expect(requiredGrade(gs, 4.5, 1)).toBeCloseTo(2.5)
    // mit Gewicht 2: (20 + 2x)/6 = 5 → x = 5
    expect(requiredGrade(gs, 5, 2)).toBeCloseTo(5)
    const r = requiredGrade(gs, 4.5, 1)
    expect(weightedAvg([...gs, { grade: r }])).toBeCloseTo(4.5)
  })
  it('Urteil', () => { expect(verdict(6.3)).toBe('impossible'); expect(verdict(0.5)).toBe('secured'); expect(verdict(4)).toBe('ok') })
  it('Gesamtschnitt = Mittel der HKB-Schnitte', () => {
    const by = { A: [{ grade: 4 }], B: [{ grade: 5 }, { grade: 6 }], C: [] }
    expect(overallAvg(by)).toBeCloseTo((4 + 5.5) / 2)
    // Ziel 5.0 gesamt über A: avgA nötig = 10 - 5.5 = 4.5 → (4 + x)/2 = 4.5 → x = 5
    expect(requiredForOverall(by, 'A', 5)).toBeCloseTo(5)
    // neuer HKB C: k=3, avgC = 15 - 9.5 = 5.5
    expect(requiredForOverall(by, 'C', 5)).toBeCloseTo(5.5)
  })
})

describe('Datum & Kalenderwochen', () => {
  it('KW aus Prüfungsplan', () => {
    expect(isoWeek('2026-09-16')).toBe(38)
    expect(isoWeek('2026-12-02')).toBe(49)
    expect(isoWeek('2027-01-12')).toBe(2)
    expect(isoWeek('2027-01-25')).toBe(4)
    expect(isoWeek('2026-12-31')).toBe(53)
    expect(isoWeek('2027-01-01')).toBe(53)
    expect(isoWeek('2027-01-04')).toBe(1)
  })
  it('Wochentage', () => { expect(weekdayName('2026-09-16')).toBe('Mittwoch'); expect(isoWeekday('2026-12-13')).toBe(7) })
  it('Format', () => { expect(fmt('2026-08-17')).toBe('17.08.2026'); expect(addDays('2026-12-31', 1)).toBe('2027-01-01') })
  it('Zürich-Datum um Mitternacht', () => expect(todayISO(new Date('2026-12-12T23:30:00Z'))).toBe('2026-12-13'))
  it('Lektionen aus Dauer', () => { expect(lessonsFromDuration('08:15', '09:00')).toBe(1); expect(lessonsFromDuration('08:15', '09:45')).toBe(2); expect(lessonsFromDuration('13:15', '15:55')).toBe(4) })
})

describe('Stundenplan', () => {
  const l: Lesson = { id: 'x', kind: 'weekly', weekday: 3, start: '08:15', end: '09:00', subject: 'KD', teacher: '', room: '', color: '', validFrom: '2026-08-17', validTo: '', skip: ['2026-12-02'], note: '' }
  const ferien: Holiday[] = [{ id: 'h', title: 'Weihnachtsferien', type: 'schulferien', start: '2026-12-21', end: '2027-01-01', note: '' }]
  it('wiederkehrend', () => expect(lessonsOn([l], ferien, '2026-12-09')).toHaveLength(1))
  it('Ausfall', () => { expect(lessonsOn([l], ferien, '2026-12-02')).toHaveLength(0); expect(lessonsOn([l], ferien, '2026-12-02', true)[0].cancelled).toBe(true) })
  it('Ferien', () => expect(lessonsOn([l], ferien, '2026-12-23')).toHaveLength(0))
  it('vor Gültigkeit', () => expect(lessonsOn([l], ferien, '2026-08-12')).toHaveLength(0))
})

import { toUsername } from './backend'
describe('Login-Namen', () => {
  it('Name → Benutzername', () => {
    expect(toUsername('Besar Djelili')).toBe('besar.djelili')
    expect(toUsername('  Nicolas Füglister ')).toBe('nicolas.fueglister')
    expect(toUsername('Maximilian von Rechenberg')).toBe('maximilian.vonrechenberg')
    expect(toUsername('jan-felix.kapp')).toBe('jan-felix.kapp')
    expect(toUsername('BESAR.DJELILI')).toBe('besar.djelili')
  })
})
