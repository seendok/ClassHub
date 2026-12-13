import { useEffect, useMemo, useState } from 'react'
import { Lock, Plus, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../lib/data'
import { backend } from '../lib/backend'
import { fmt, todayISO } from '../lib/dates'
import { FAECHER, HKBS, TEILBEREICHE, WPB, type Grade } from '../lib/types'
import { best, f2, overallAvg, requiredForOverall, requiredGrade, roundHalf, simpleAvg, validGrade, verdict, weightedAvg, worst } from '../lib/grades'
import { useStore, useWriter } from '../lib/store'
import { DeleteButton, ExportButtons, Field, Modal, PageHeader, Segmented, Stat } from '../components/ui'

const HKB_COLORS: Record<string, string> = { A: '#2f4f8a', B: '#0d9488', C: '#7c3aed', D: '#d97706', E: '#db2777', F: '#0284c7', WPB: '#be185d' }
type View = 'hkb' | 'fach'
interface Group { key: string; label: string; short: string; color: string }
const subjectName = (id?: string) => FAECHER.find((f) => f.id === id)?.name ?? ''
const gradeColor = (g: number | null) => (g === null ? undefined : g >= 5 ? '#16a34a' : g >= 4 ? '#2f4f8a' : '#dc2626')

export default function Grades() {
  const { grades, profile } = useData()
  const { uid, me, reloadProfile } = useStore()
  const [edit, setEdit] = useState<Partial<Grade> | null>(null)
  const [target, setTarget] = useState(4.5)
  const [view, setViewState] = useState<View>(() => { try { return (localStorage.getItem('ch-noten-ansicht') as View) || 'hkb' } catch { return 'hkb' } })
  const [scope, setScope] = useState<string>(view === 'hkb' ? 'A' : 'BF')
  const [mode, setMode] = useState<'hkb' | 'overall'>('hkb')
  const setView = (v: View) => { setViewState(v); setScope(v === 'hkb' ? 'A' : 'BF'); try { localStorage.setItem('ch-noten-ansicht', v) } catch { /* */ } }
  const keyOf = (g: Grade) => (view === 'hkb' ? g.hkb || '' : g.subject || '')
  const groups: Group[] = useMemo(() => {
    const base: Group[] = view === 'hkb'
      ? [...HKBS.map((h) => ({ key: h as string, label: `HKB ${h}`, short: h as string, color: HKB_COLORS[h] })),
         { key: WPB, label: 'WPB · Wahlpflichtbereich (KF)', short: 'WPB', color: HKB_COLORS.WPB }]
      : FAECHER.map((f) => ({ key: f.id, label: f.id === 'Sport' ? 'Sport' : `${f.id} · ${f.name}`, short: f.id === 'Sport' ? 'Sp' : f.id, color: f.color }))
    // Noten ohne Zuordnung in dieser Ansicht separat zeigen
    return grades.some((g) => !keyOf(g)) ? [...base, { key: '', label: view === 'hkb' ? 'Ohne HKB' : 'Ohne Fach', short: '–', color: '#64748b' }] : base
  }, [view, grades]) // eslint-disable-line
  const groupLabel = (k: string) => groups.find((g) => g.key === k)?.label ?? k
  const [nextW, setNextW] = useState(1)
  useEffect(() => { if (profile.targets?._) setTarget(profile.targets._) }, [profile.targets?._])

  const byHkb = useMemo(() => Object.fromEntries(groups.map((gr) => [gr.key, grades.filter((g) => keyOf(g) === gr.key)])), [grades, groups]) // eslint-disable-line
  // Gesamtschnitt: Mittel der Gruppen-Schnitte (ohne «ohne Zuordnung»)
  const overall = overallAvg(Object.fromEntries(Object.entries(byHkb).filter(([k]) => k)))
  const unit = view === 'hkb' ? 'HKB' : 'Fach'
  const allW = weightedAvg(grades)
  const allS = simpleAvg(grades)
  const req = mode === 'hkb' ? requiredGrade(byHkb[scope] ?? [], target, nextW) : requiredForOverall(Object.fromEntries(Object.entries(byHkb).filter(([k]) => k)), scope, target, nextW)
  const v = verdict(req)
  const saveTarget = (t: number) => { setTarget(t); if (uid && me) backend.updateSettings(uid, { ...me.settings, targets: { ...(me.settings.targets ?? {}), _: t } }).then(reloadProfile).catch(() => {}) }

  if (!uid) return (
    <div><PageHeader title="Notenrechner" />
      <div className="card flex items-center gap-3 p-6"><Lock size={20} className="text-slate-400" /><p className="text-sm">Bitte melde dich an, um den Notenrechner zu nutzen.</p></div>
    </div>
  )

  const chart = groups.filter((g) => g.key).map((g) => ({ name: view === 'hkb' && g.key !== WPB ? `HKB ${g.key}` : g.key, h: g.key, color: g.color, Schnitt: weightedAvg(byHkb[g.key]) }))
  return (
    <div>
      <PageHeader title="Notenrechner" subtitle={<span className="inline-flex items-center gap-1"><Lock size={13} />Deine Noten sind privat – nur du siehst sie, auch der Admin nicht.</span>}
        actions={<>
          <ExportButtons filename="Notenuebersicht" sheets={[
            { name: 'Noten', rows: grades.map((g) => ({ Fach: g.subject || '', Teilbereich: g.part || '', HKB: g.hkb, Bezeichnung: g.label, Note: g.grade, Gewichtung: g.weight || 1, Datum: fmt(g.date), Bemerkungen: g.note })) },
            { name: 'Nach HKB', rows: [...HKBS, WPB].map((h) => grades.filter((g) => g.hkb === h)).map((gs, i) => ({ HKB: [...HKBS, WPB][i], Anzahl: gs.length, Durchschnitt: Number(f2(simpleAvg(gs))) || '', 'Gewichteter Durchschnitt': Number(f2(weightedAvg(gs))) || '' })) },
            { name: 'Nach Fach', rows: FAECHER.map((f) => grades.filter((g) => g.subject === f.id)).map((gs, i) => ({ Fach: FAECHER[i].id, Anzahl: gs.length, Durchschnitt: Number(f2(simpleAvg(gs))) || '', 'Gewichteter Durchschnitt': Number(f2(weightedAvg(gs))) || '' })) },
            { name: 'Aktuelle Ansicht', rows: groups.map((gr) => gr.key).map((h) => ({ Gruppe: groupLabel(h), Anzahl: byHkb[h].length, Durchschnitt: Number(f2(simpleAvg(byHkb[h]))) || '', 'Gewichteter Durchschnitt': Number(f2(weightedAvg(byHkb[h]))) || '', Beste: best(byHkb[h]) ?? '', Schlechteste: worst(byHkb[h]) ?? '' })) },
          ]} />
          <button className="btn-primary" onClick={() => setEdit(view === 'hkb' ? (scope === WPB ? { hkb: WPB, subject: 'KF' } : { hkb: scope }) : { subject: scope, hkb: scope === 'KF' ? WPB : '' })}><Plus size={16} />Note</button>
        </>} />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented<View> value={view} onChange={setView} options={[{ id: 'hkb', label: 'Nach HKB' }, { id: 'fach', label: 'Nach Fach' }]} />
        <p className="muted text-xs">Jede Note zählt in beiden Ansichten – einmal bei ihrem HKB, einmal bei ihrem Fach.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Gesamtdurchschnitt" value={f2(overall)} accent={gradeColor(overall)} hint={`Mittel der ${unit}-Durchschnitte`} />
        <Stat label="Gewichtet (alle Noten)" value={f2(allW)} hint={`ungewichtet ${f2(allS)}`} />
        <Stat label="Anzahl Noten" value={grades.length} hint={`in ${groups.filter((g) => g.key && byHkb[g.key].length).length} ${view === 'hkb' ? 'HKB' : 'Fächern'}`} />
        <Stat label="Beste / Schlechteste" value={grades.length ? `${best(grades)!.toFixed(1)} / ${worst(grades)!.toFixed(1)}` : '–'} />
      </div>

      <section className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="rounded-2xl bg-ink-800 p-5 text-white dark:bg-brand-700">
          <p className="flex items-center gap-2 font-semibold"><Target size={18} />Ziel-Durchschnitt</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block"><span className="mb-1 block text-xs text-brand-200">Ziel</span>
              <input type="number" step="0.1" min={1} max={6} value={target} onChange={(e) => setTarget(Number(e.target.value))} onBlur={(e) => validGrade(Number(e.target.value)) && saveTarget(Number(e.target.value))}
                className="w-full rounded-xl border-0 bg-white/10 px-3 py-2 text-[16px] text-white focus:outline-none focus:ring-2 focus:ring-white/40" /></label>
            <label className="block"><span className="mb-1 block text-xs text-brand-200">Gewichtung nächste Prüfung</span>
              <input type="number" step="0.5" min={0.5} value={nextW} onChange={(e) => setNextW(Number(e.target.value))}
                className="w-full rounded-xl border-0 bg-white/10 px-3 py-2 text-[16px] text-white focus:outline-none focus:ring-2 focus:ring-white/40" /></label>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[4, 4.5, 5, 5.5].map((t) => <button key={t} onClick={() => saveTarget(t)} className={`min-h-[34px] rounded-lg px-3 text-sm font-medium ${target === t ? 'bg-white text-ink-800' : 'bg-white/10 hover:bg-white/20'}`}>{t.toFixed(1)}</button>)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block"><span className="mb-1 block text-xs text-brand-200">Bezug</span>
              <select value={mode} onChange={(e) => setMode(e.target.value as 'hkb' | 'overall')} className="w-full rounded-xl border-0 bg-white/10 px-3 py-2 text-[16px] text-white [&>option]:text-slate-900">
                <option value="hkb">Durchschnitt im {unit}</option><option value="overall">Gesamtdurchschnitt</option></select></label>
            <label className="block"><span className="mb-1 block text-xs text-brand-200">Nächste Prüfung in</span>
              <select value={scope} onChange={(e) => setScope(e.target.value)} className="w-full rounded-xl border-0 bg-white/10 px-3 py-2 text-[16px] text-white [&>option]:text-slate-900">
                {groups.filter((g) => g.key).map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}</select></label>
          </div>
          <div className="mt-5 rounded-xl bg-white/10 p-4">
            <p className="text-sm text-brand-200">Benötigte Note</p>
            <p className="text-4xl font-semibold tabular-nums">{v === 'secured' ? '1.0' : v === 'impossible' ? '> 6.0' : (Math.ceil(req * 100) / 100).toFixed(2)}</p>
            <p className="mt-1 text-sm text-brand-100">
              {v === 'impossible' ? `Mit einer Prüfung ist ${target.toFixed(1)} nicht mehr erreichbar (rechnerisch ${req.toFixed(2)}).`
                : v === 'secured' ? `Ziel ${target.toFixed(1)} ist schon mit der Note 1.0 erreicht.`
                  : `Mit mindestens ${(Math.ceil(req * 100) / 100).toFixed(2)} (Gewicht ${nextW}) in ${groupLabel(scope)} erreichst du ${mode === 'hkb' ? `einen ${unit}-Schnitt` : 'einen Gesamtschnitt'} von ${target.toFixed(1)}.`}
            </p>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Durchschnitt pro {unit}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} /><YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 12 }} formatter={(x: number) => x?.toFixed(2)} />
                <ReferenceLine y={4} stroke="#dc2626" strokeDasharray="4 4" label={{ value: '4.0', fill: '#dc2626', fontSize: 11, position: 'right' }} />
                <Bar dataKey="Schnitt" radius={[6, 6, 0, 0]}>{chart.map((c) => <Cell key={c.h} fill={c.color} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((gr) => {
          const h = gr.key
          const gs = byHkb[h]
          const wa = weightedAvg(gs), sa = simpleAvg(gs)
          const r = requiredGrade(gs, target, 1)
          return (
            <div key={h || 'none'} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: gr.color }}>{gr.short}</span>
                  <div className="min-w-0"><p className="truncate font-semibold" title={gr.label}>{view === 'fach' ? (FAECHER.find((f) => f.id === h)?.name ?? gr.label) : gr.label}</p><p className="muted text-xs">{gs.length} {gs.length === 1 ? 'Note' : 'Noten'}</p></div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-semibold tabular-nums" style={{ color: gradeColor(wa) }}>{f2(wa)}</p>
                  {wa !== null && <p className="muted text-xs">gerundet {roundHalf(wa).toFixed(1)}</p>}
                </div>
              </div>
              {gs.length > 0 && (
                <div className="muted mt-3 grid grid-cols-3 gap-2 text-xs">
                  <span>ungewichtet <b className="text-slate-700 dark:text-slate-200">{f2(sa)}</b></span>
                  <span>beste <b className="text-slate-700 dark:text-slate-200">{best(gs)!.toFixed(1)}</b></span>
                  <span>tiefste <b className="text-slate-700 dark:text-slate-200">{worst(gs)!.toFixed(1)}</b></span>
                </div>
              )}
              {view === 'fach' && TEILBEREICHE[h] && gs.some((g) => g.part) && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {TEILBEREICHE[h].map((t) => { const tg = gs.filter((g) => g.part === t); return tg.length ? (
                    <span key={t} className="chip bg-slate-100 text-slate-700 dark:bg-ink-800 dark:text-slate-200">{t} <b className="tabular-nums">{f2(weightedAvg(tg))}</b></span>
                  ) : null })}
                </div>
              )}
              <ul className="mt-3 flex-1 divide-y divide-slate-100 dark:divide-ink-800">
                {gs.map((g) => (
                  <li key={g.id}>
                    <button onClick={() => setEdit(g)} className="flex w-full items-center gap-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-ink-800/50">
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm">{g.label}</span><span className="muted block text-xs">{[view === 'hkb' ? [g.subject, g.part].filter(Boolean).join(' – ') : [g.part, g.hkb ? (g.hkb === WPB ? WPB : `HKB ${g.hkb}`) : ''].filter(Boolean).join(' · '), fmt(g.date), (g.weight || 1) !== 1 ? `Gewicht ${g.weight}` : ''].filter(Boolean).join(' · ')}</span></span>
                      <span className="text-base font-semibold tabular-nums" style={{ color: gradeColor(g.grade) }}>{g.grade.toFixed(1)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {gs.length > 0 && <p className="muted mt-2 text-xs">Für {target.toFixed(1)} nötig (nächste Note, Gewicht 1): <b className="text-slate-700 dark:text-slate-200">{verdict(r) === 'impossible' ? 'nicht erreichbar' : verdict(r) === 'secured' ? 'gesichert' : r.toFixed(2)}</b></p>}
              {h && <button className="btn-outline mt-3" onClick={() => setEdit(view === 'hkb' ? (h === WPB ? { hkb: WPB, subject: 'KF' } : { hkb: h }) : { subject: h, hkb: h === 'KF' ? WPB : '' })}><Plus size={16} />Note in {view === 'hkb' && h !== WPB ? `HKB ${h}` : h}</button>}
            </div>
          )
        })}
      </section>
      <GradeForm initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function GradeForm({ initial, onClose }: { initial: Partial<Grade> | null; onClose(): void }) {
  const { uid } = useStore()
  const { save, remove } = useWriter()
  const [g, setG] = useState<Partial<Grade> & { gradeStr?: string; weightStr?: string }>({})
  const [err, setErr] = useState('')
  useEffect(() => {
    if (initial) { setG({ label: '', hkb: '', subject: '', date: todayISO(), note: '', ...initial, gradeStr: initial.grade?.toString() ?? '', weightStr: initial.weight?.toString() ?? '' }); setErr('') }
  }, [initial])
  if (!initial || !uid) return null
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const grade = Number((g.gradeStr || '').replace(',', '.'))
    const weight = g.weightStr ? Number(g.weightStr.replace(',', '.')) : 1
    if (!g.label?.trim()) return setErr('Bitte eine Bezeichnung eingeben.')
    if (!validGrade(grade)) return setErr('Die Note muss zwischen 1.0 und 6.0 liegen.')
    if (!(weight > 0)) return setErr('Die Gewichtung muss grösser als 0 sein.')
    if (!g.hkb && !g.subject) return setErr('Bitte Fach oder HKB wählen (am besten beides).')
    if (await save('grades', { id: g.id, label: g.label.trim(), subject: g.subject || '', part: g.subject && TEILBEREICHE[g.subject] ? g.part || '' : '', hkb: g.subject === 'KF' ? WPB : (g.hkb === WPB ? '' : g.hkb || ''), grade, weight, date: g.date || '', note: g.note || '' })) onClose()
  }
  const up = (p: Partial<typeof g>) => setG((x) => ({ ...x, ...p }))
  return (
    <Modal open onClose={onClose} title={g.id ? 'Note bearbeiten' : 'Note hinzufügen'}
      footer={<>
        {g.id && <div className="mr-auto"><DeleteButton onConfirm={async () => { if (await remove('grades', g.id!)) onClose() }} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button><button className="btn-primary" form="grform">Speichern</button>
      </>}>
      <form id="grform" onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Bezeichnung der Prüfung / Leistung" className="col-span-2"><input className="input" value={g.label || ''} onChange={(e) => {
          const label = e.target.value
          // Fach aus der Bezeichnung erkennen, z. B. «KD · 3. Prüfung»
          const m = /\b(BF|BT|KD|KE|KF|TE)\b/.exec(label.toUpperCase())
          up({ label, ...(m && !g.subject ? { subject: m[1], ...(m[1] === 'KF' ? { hkb: WPB } : {}) } : {}) })
        }} placeholder="z. B. KD · 3. Prüfung" /></Field>
        <Field label="Fach"><select className="input" value={g.subject || ''} onChange={(e) => {
          const subject = e.target.value
          // KF gehört immer zum WPB; beim Wechsel weg von KF den WPB wieder entfernen
          up({ subject, part: TEILBEREICHE[subject]?.includes(g.part || '') ? g.part : '', hkb: subject === 'KF' ? WPB : g.hkb === WPB ? '' : g.hkb })
        }}>
          <option value="">– kein Fach –</option>{FAECHER.map((f) => <option key={f.id} value={f.id}>{f.id === 'Sport' ? 'Sport' : `${f.id} · ${f.name}`}</option>)}</select></Field>
        <Field label={g.subject === 'KF' ? 'Bereich' : 'HKB'}>
          {g.subject === 'KF'
            ? <select className="input" value={WPB} disabled><option value={WPB}>WPB · Wahlpflichtbereich</option></select>
            : <select className="input" value={g.hkb || ''} onChange={(e) => up({ hkb: e.target.value })}>
              <option value="">– kein HKB –</option>{HKBS.map((h) => <option key={h} value={h}>HKB {h}</option>)}</select>}
        </Field>
        {g.subject && TEILBEREICHE[g.subject] && (
          <Field label={`Teilbereich ${g.subject}`} className="col-span-2">
            <select className="input" value={g.part || ''} onChange={(e) => up({ part: e.target.value })}>
              <option value="">– bitte wählen –</option>{TEILBEREICHE[g.subject].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
        )}
        <Field label="Note (1.0 – 6.0)"><input className="input" inputMode="decimal" value={g.gradeStr} onChange={(e) => up({ gradeStr: e.target.value })} placeholder="4.5" /></Field>
        <Field label="Gewichtung (leer = 1)"><input className="input" inputMode="decimal" value={g.weightStr} onChange={(e) => up({ weightStr: e.target.value })} placeholder="1" /></Field>
        <Field label="Prüfungsdatum"><input type="date" className="input" value={g.date || ''} onChange={(e) => up({ date: e.target.value })} /></Field>
        <Field label="Bemerkungen" className="col-span-2"><input className="input" value={g.note || ''} onChange={(e) => up({ note: e.target.value })} /></Field>
        {err && <p className="col-span-2 text-sm text-red-600">{err}</p>}
      </form>
    </Modal>
  )
}
