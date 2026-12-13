import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, UserX } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData, lessonsOn } from '../lib/data'
import { fmt, isoWeek, isoWeekYear, lessonsFromDuration, monthKey, monthLabel, todayISO, weekdayName } from '../lib/dates'
import { REASONS, type Absence } from '../lib/types'
import { useStore, useWriter } from '../lib/store'
import { DeleteButton, Empty, ExportButtons, Field, Modal, PageHeader, Segmented, Stat } from '../components/ui'

const REASON_COLORS: Record<string, string> = { Krankheit: '#dc2626', Verspätung: '#d97706', Arzttermin: '#0891b2', Privat: '#7c3aed', Sonstiges: '#64748b' }
const tick = { fill: '#94a3b8', fontSize: 12 }

export default function Absences() {
  const { absences, students, profile } = useData()
  const [f, setF] = useState({ student: '', subject: '', month: '', week: '', status: '' })
  const [form, setForm] = useState<Partial<Absence> | null>(null)
  const { isAdmin } = useStore()

  const subjects = [...new Set(absences.map((a) => a.subject).filter(Boolean))].sort()
  const months = [...new Set(absences.map((a) => monthKey(a.date)))].sort().reverse()
  const weeks = [...new Set(absences.map((a) => `${isoWeekYear(a.date)}-${String(isoWeek(a.date)).padStart(2, '0')}`))].sort().reverse()
  const names = [...new Set([...students.map((s) => s.name), ...absences.map((a) => a.student)])].sort((a, b) => a.localeCompare(b, 'de'))

  const list = absences.filter((a) =>
    (!f.student || a.student === f.student) && (!f.subject || a.subject === f.subject) && (!f.month || monthKey(a.date) === f.month) &&
    (!f.week || `${isoWeekYear(a.date)}-${String(isoWeek(a.date)).padStart(2, '0')}` === f.week) &&
    (!f.status || (f.status === 'e' ? a.excused : !a.excused)))
  const sum = (xs: Absence[]) => xs.reduce((s, a) => s + (Number(a.lessons) || 0), 0)
  const total = sum(list), exc = sum(list.filter((a) => a.excused))

  const byMonth = useMemo(() => {
    const m = new Map<string, { e: number; u: number }>()
    for (const a of list) { const k = monthKey(a.date); const v = m.get(k) ?? { e: 0, u: 0 }; a.excused ? (v.e += a.lessons) : (v.u += a.lessons); m.set(k, v) }
    return [...m.entries()].sort().map(([k, v]) => ({ name: monthLabel(k).replace(/ \d{4}$/, (y) => ' ' + y.slice(3)), Entschuldigt: v.e, Unentschuldigt: v.u }))
  }, [list])
  const byReason = REASONS.map((r) => ({ name: r, value: sum(list.filter((a) => a.reason === r)) })).filter((x) => x.value)
  const bySubject = useMemo(() => {
    const m = new Map<string, number>(); for (const a of list) m.set(a.subject || 'Ganzer Tag', (m.get(a.subject || 'Ganzer Tag') ?? 0) + a.lessons)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, v]) => ({ name, Lektionen: v }))
  }, [list])
  const byStudent = useMemo(() => {
    const m = new Map<string, number>(); for (const a of list) m.set(a.student, (m.get(a.student) ?? 0) + a.lessons)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, v]) => ({ name: name.split(' ')[0], full: name, Lektionen: v }))
  }, [list])

  const rows = list.map((a) => ({ 'Schüler/in': a.student, Datum: fmt(a.date), Wochentag: weekdayName(a.date), KW: isoWeek(a.date), 'Fach / HKB': a.subject || (a.fullDay ? 'Ganzer Tag' : ''), Lehrperson: a.teacher, Lektionen: a.lessons, Grund: a.reason, Status: a.excused ? 'entschuldigt' : 'unentschuldigt', Bemerkungen: a.note }))
  const sel = (k: keyof typeof f, label: string, opts: { v: string; l: string }[]) => (
    <Field label={label}><select className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">Alle</option>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></Field>
  )

  return (
    <div>
      <PageHeader title="Absenzen" subtitle={isAdmin ? 'Alle Absenzen der Klasse (nur für dich als Admin sichtbar).' : 'Deine Absenzen – nur du und der Admin sehen sie.'}
        actions={<>
          <ExportButtons filename="THS1c-Absenzen" sheets={[{ name: 'Absenzen', rows }]} />
          <button className="btn-primary" onClick={() => setForm({ student: profile.me || '' })}><Plus size={16} />Absenz erfassen</button>
        </>} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Verpasste Lektionen" value={total} hint={`${list.length} Einträge`} />
        <Stat label="Entschuldigt" value={exc} accent="#16a34a" hint={total ? `${Math.round((exc / total) * 100)} %` : undefined} />
        <Stat label="Unentschuldigt" value={total - exc} accent={total - exc ? '#dc2626' : undefined} />
        <Stat label="Tagesabsenzen" value={list.filter((a) => a.fullDay).length} />
      </div>

      <div className={`card mb-4 grid grid-cols-2 gap-3 p-4 ${isAdmin ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
        {isAdmin && sel('student', 'Schüler/in', names.map((n) => ({ v: n, l: n })))}
        {sel('subject', 'Fach / HKB', subjects.map((s) => ({ v: s, l: s })))}
        {sel('month', 'Monat', months.map((m) => ({ v: m, l: monthLabel(m) })))}
        {sel('week', 'Kalenderwoche', weeks.map((w) => ({ v: w, l: `KW ${Number(w.slice(5))} / ${w.slice(0, 4)}` })))}
        {sel('status', 'Status', [{ v: 'e', l: 'Entschuldigt' }, { v: 'u', l: 'Unentschuldigt' }])}
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<UserX size={22} />} title="Keine Absenzen" text={absences.length ? 'Für diese Filter gibt es keine Einträge.' : 'Erfasse die erste Absenz über «Absenz erfassen».'} /> : (
          <div className="scroll">
            <table className="stack w-full">
              <thead><tr><th className="th">Schüler/in</th><th className="th">Datum</th><th className="th">KW</th><th className="th">Fach / HKB</th><th className="th">Lehrperson</th><th className="th text-right">Lekt.</th><th className="th">Grund</th><th className="th">Status</th><th className="th"></th></tr></thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="td font-medium" data-l="Schüler/in">{a.student}</td>
                    <td className="td tabular-nums" data-l="Datum">{weekdayName(a.date).slice(0, 2)}, {fmt(a.date)}</td>
                    <td className="td tabular-nums" data-l="KW">{isoWeek(a.date)}</td>
                    <td className="td" data-l="Fach / HKB">{a.subject || (a.fullDay ? 'Ganzer Tag' : '–')}{a.note && <span className="muted block text-xs">{a.note}</span>}</td>
                    <td className="td" data-l="Lehrperson">{a.teacher}</td>
                    <td className="td text-right tabular-nums md:text-right" data-l="Lektionen">{a.lessons}</td>
                    <td className="td" data-l="Grund"><span className="chip text-white" style={{ background: REASON_COLORS[a.reason] ?? '#64748b' }}>{a.reason}</span></td>
                    <td className="td" data-l="Status"><span className={`chip ${a.excused ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200'}`}>{a.excused ? 'entschuldigt' : 'unentschuldigt'}</span></td>
                    <td className="td" data-l=""><button className="btn-ghost !min-h-[36px] !px-2" onClick={() => setForm(a)} aria-label="Bearbeiten"><Pencil size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {list.length > 0 && (
        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <ChartCard title="Verpasste Lektionen pro Monat">
            <BarChart data={byMonth} margin={{ left: -20, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
              <XAxis dataKey="name" tick={tick} /><YAxis allowDecimals={false} tick={tick} />
              <Tooltip contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Entschuldigt" stackId="a" fill="#16a34a" /><Bar dataKey="Unentschuldigt" stackId="a" fill="#dc2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartCard>
          <ChartCard title="Nach Grund">
            <PieChart>
              <Pie isAnimationActive={false} data={byReason} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
                {byReason.map((r) => <Cell key={r.name} fill={REASON_COLORS[r.name]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ChartCard>
          <ChartCard title="Nach Fach / HKB">
            <BarChart data={bySubject} layout="vertical" margin={{ left: 10, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={tick} /><YAxis type="category" dataKey="name" width={110} tick={tick} />
              <Tooltip contentStyle={{ borderRadius: 12 }} /><Bar dataKey="Lektionen" fill="#2f4f8a" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ChartCard>
          {isAdmin && !f.student && byStudent.length > 1 && (
            <ChartCard title="Nach Schüler/in">
              <BarChart data={byStudent} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                <XAxis dataKey="name" tick={tick} interval={0} angle={-30} textAnchor="end" height={50} /><YAxis allowDecimals={false} tick={tick} />
                <Tooltip contentStyle={{ borderRadius: 12 }} labelFormatter={(_, p) => (p?.[0]?.payload as { full?: string })?.full ?? ''} /><Bar dataKey="Lektionen" fill="#4f6ea6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartCard>
          )}
        </section>
      )}
      <AbsenceForm initial={form} names={names} onClose={() => setForm(null)} />
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return <div className="card p-5"><h2 className="mb-3 font-semibold">{title}</h2><div className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></div>
}

type Mode = 'lessons' | 'day' | 'manual'
function AbsenceForm({ initial, names, onClose }: { initial: Partial<Absence> | null; names: string[]; onClose(): void }) {
  const { lessons, holidays } = useData()
  const { save, remove } = useWriter()
  const { isAdmin, me } = useStore()
  const { accounts } = useData()
  const editing = !!initial?.id
  const [a, setA] = useState<Partial<Absence>>({})
  const [mode, setMode] = useState<Mode>('lessons')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!initial) return
    setA({ date: todayISO(), lessons: 1, reason: 'Krankheit', excused: false, subject: '', teacher: '', note: '', fullDay: false, ...initial, ...(isAdmin ? {} : { student: me?.full_name || '' }) })
    setMode(editing ? 'manual' : 'lessons'); setPicked(new Set()); setErr('')
  }, [initial]) // eslint-disable-line
  const day = a.date ? lessonsOn(lessons, holidays, a.date) : []
  useEffect(() => { if (mode === 'day') setPicked(new Set(day.map((o) => o.key))) }, [mode, a.date]) // eslint-disable-line
  const effMode: Mode = mode === 'lessons' && !day.length ? 'manual' : mode
  const dayCount = day.filter((o) => picked.has(o.key)).reduce((s, o) => s + lessonsFromDuration(o.start!, o.end!), 0)
  const up = (p: Partial<Absence>) => setA((x) => ({ ...x, ...p }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!a.student?.trim()) return setErr('Bitte den Namen angeben.')
    if (!a.date) return setErr('Bitte ein Datum wählen.')
    const base = { student: a.student.trim(), date: a.date, reason: a.reason || 'Sonstiges', excused: !!a.excused, note: a.note || '' }
    // Absenz gehört dem Konto der Schülerin / des Schülers, damit nur sie/er und der Admin sie sehen
    const owner = isAdmin ? (accounts.find((p) => p.full_name === base.student)?.id ?? (a.owner || undefined)) : undefined
    setBusy(true)
    let ok = true
    if (effMode === 'lessons') {
      const sel = day.filter((o) => picked.has(o.key))
      if (!sel.length) { setBusy(false); return setErr('Bitte mindestens eine Lektion auswählen.') }
      for (const o of sel) ok = (await save('absences', { ...base, subject: o.title, teacher: o.teacher || '', lessons: lessonsFromDuration(o.start!, o.end!), fullDay: false }, '', owner)) && ok
    } else if (effMode === 'day') {
      const n = day.length ? dayCount : Number(a.lessons) || 0
      if (n < 1) { setBusy(false); return setErr('Anzahl Lektionen angeben.') }
      ok = await save('absences', { ...base, subject: '', teacher: '', lessons: n, fullDay: true }, '', owner)
    } else {
      const n = Number(a.lessons)
      if (!(n >= 1)) { setBusy(false); return setErr('Anzahl Lektionen muss mindestens 1 sein.') }
      ok = await save('absences', { ...base, id: a.id, subject: a.subject || '', teacher: a.teacher || '', lessons: n, fullDay: !!a.fullDay }, '', owner)
    }
    setBusy(false)
    if (ok) onClose()
  }
  if (!initial) return null
  return (
    <Modal open onClose={onClose} title={editing ? 'Absenz bearbeiten' : 'Absenz erfassen'} wide
      footer={<>
        {editing && <div className="mr-auto"><DeleteButton onConfirm={async () => { if (await remove('absences', a.id!)) onClose() }} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="abform" disabled={busy}>{busy ? 'Speichert …' : 'Speichern'}</button>
      </>}>
      <form id="abform" onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Name Schüler/in">
          <input className="input" list="ch-names" value={a.student || ''} readOnly={!isAdmin} onChange={(e) => up({ student: e.target.value })} placeholder="Name wählen oder eingeben" />
          <datalist id="ch-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        </Field>
        <Field label={a.date ? `Datum · ${weekdayName(a.date)}, KW ${isoWeek(a.date)}` : 'Datum'}><input type="date" className="input" value={a.date || ''} onChange={(e) => up({ date: e.target.value })} /></Field>
        {!editing && <div className="sm:col-span-2"><Segmented<Mode> value={mode} onChange={setMode} options={[{ id: 'lessons', label: 'Einzelne Lektionen' }, { id: 'day', label: 'Ganzer Tag' }, { id: 'manual', label: 'Manuell' }]} /></div>}

        {effMode === 'lessons' && (
          <div className="sm:col-span-2">
            <p className="label">Verpasste Lektionen am {fmt(a.date)}</p>
            <div className="space-y-1.5">
              {day.map((o) => (
                <label key={o.key} className="flex min-h-[44px] items-center gap-3 rounded-xl border border-slate-200 px-3 dark:border-navy-700">
                  <input type="checkbox" className="h-4 w-4" checked={picked.has(o.key)} onChange={() => setPicked((p) => { const n = new Set(p); n.has(o.key) ? n.delete(o.key) : n.add(o.key); return n })} />
                  <span className="muted w-24 text-sm tabular-nums">{o.start}–{o.end}</span><span className="flex-1 text-sm font-medium">{o.title}</span>
                  <span className="muted text-xs">{lessonsFromDuration(o.start!, o.end!)} L.</span>
                </label>
              ))}
            </div>
            <p className="muted mt-2 text-xs">Pro ausgewählter Lektion wird ein Eintrag erstellt (1 Lektion = 45 Min.).</p>
          </div>
        )}
        {mode === 'lessons' && !day.length && !editing && <p className="muted text-xs sm:col-span-2">Für diesen Tag sind keine Lektionen im Stundenplan – bitte manuell erfassen.</p>}
        {effMode === 'day' && (
          <div className="sm:col-span-2">
            {day.length ? <p className="text-sm">Tagesabsenz: <b>{dayCount} Lektionen</b> laut Stundenplan ({day.map((o) => o.title).join(', ')}).</p>
              : <Field label="Anzahl verpasster Lektionen (kein Stundenplan für diesen Tag)"><input type="number" min={1} max={20} className="input" value={a.lessons ?? ''} onChange={(e) => up({ lessons: Number(e.target.value) })} /></Field>}
          </div>
        )}
        {effMode === 'manual' && <>
          <Field label="Fach / HKB"><input className="input" value={a.subject || ''} onChange={(e) => up({ subject: e.target.value })} /></Field>
          <Field label="Lehrperson"><input className="input" value={a.teacher || ''} onChange={(e) => up({ teacher: e.target.value })} /></Field>
          <Field label="Anzahl Lektionen"><input type="number" min={1} max={20} className="input" value={a.lessons ?? ''} onChange={(e) => up({ lessons: Number(e.target.value) })} /></Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={!!a.fullDay} onChange={(e) => up({ fullDay: e.target.checked })} />Ganzer Tag</label>
        </>}
        <Field label="Grund"><select className="input" value={a.reason} onChange={(e) => up({ reason: e.target.value })}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Status"><select className="input" value={a.excused ? 'e' : 'u'} onChange={(e) => up({ excused: e.target.value === 'e' })}><option value="u">Unentschuldigt</option><option value="e">Entschuldigt</option></select></Field>
        <Field label="Bemerkungen" className="sm:col-span-2"><input className="input" value={a.note || ''} onChange={(e) => up({ note: e.target.value })} /></Field>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      </form>
    </Modal>
  )
}
