// Schweizer Notensystem 1.0 – 6.0. Gewichtung frei, Standard 1.
export interface G { grade: number; weight?: number }

const w = (g: G) => (g.weight && g.weight > 0 ? g.weight : 1)

export function simpleAvg(gs: G[]): number | null {
  if (!gs.length) return null
  return gs.reduce((s, g) => s + g.grade, 0) / gs.length
}
export function weightedAvg(gs: G[]): number | null {
  if (!gs.length) return null
  const W = gs.reduce((s, g) => s + w(g), 0)
  return gs.reduce((s, g) => s + g.grade * w(g), 0) / W
}
export function best(gs: G[]) { return gs.length ? Math.max(...gs.map((g) => g.grade)) : null }
export function worst(gs: G[]) { return gs.length ? Math.min(...gs.map((g) => g.grade)) : null }

/** Note, die bei der nächsten Prüfung (Gewicht nextWeight) nötig ist, um avg = target zu erreichen. */
export function requiredGrade(gs: G[], target: number, nextWeight = 1): number {
  const nw = nextWeight > 0 ? nextWeight : 1
  const W = gs.reduce((s, g) => s + w(g), 0)
  const S = gs.reduce((s, g) => s + g.grade * w(g), 0)
  return (target * (W + nw) - S) / nw
}

/** Mittel der HKB-Schnitte (nur HKB mit Noten). */
export function overallAvg(byHkb: Record<string, G[]>): number | null {
  const avgs = Object.values(byHkb).map(weightedAvg).filter((x): x is number => x !== null)
  return avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null
}

/** Nötige Note in HKB `hkb`, damit der Gesamtschnitt (Mittel der HKB-Schnitte) = target wird. */
export function requiredForOverall(byHkb: Record<string, G[]>, hkb: string, target: number, nextWeight = 1): number {
  const others = Object.entries(byHkb)
    .filter(([k, v]) => k !== hkb && v.length)
    .map(([, v]) => weightedAvg(v) as number)
  const k = others.length + 1
  const neededHkbAvg = target * k - others.reduce((a, b) => a + b, 0)
  return requiredGrade(byHkb[hkb] ?? [], neededHkbAvg, nextWeight)
}

export type Verdict = 'ok' | 'secured' | 'impossible'
export function verdict(req: number): Verdict {
  if (req > 6) return 'impossible'
  if (req <= 1) return 'secured'
  return 'ok'
}
export const roundHalf = (x: number) => Math.round(x * 2) / 2
export const f2 = (x: number | null) => (x === null ? '–' : x.toFixed(2))
export const validGrade = (x: number) => Number.isFinite(x) && x >= 1 && x <= 6
