import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Pencil, Plus, RotateCcw, Shuffle, Trash2, Users, X } from 'lucide-react'
import { useData } from '../lib/data'
import { useStore, useWriter } from '../lib/store'
import { diffDays, fmt, isoWeek, todayISO, weekdayName } from '../lib/dates'
import { FAECHER, type GroupDone, type GroupWork, type Member, type WorkGroup } from '../lib/types'
import { Clamp, DeleteButton, Empty, ExportButtons, Field, Modal, PageHeader, Segmented } from '../components/ui'

export const myGroup = (w: GroupWork, uid: string | null) => w.groups.find((g) => g.members.some((m) => m.id === uid))
export const doneId = (workId: string, group: string) => `${workId}__${group}`.replace(/[^A-Za-z0-9_-]/g, '_')
export const doneOf = (done: GroupDone[], w: GroupWork, g: WorkGroup) => done.find((d) => d.workId === w.id && d.group === g.name)
export const allDone = (done: GroupDone[], w: GroupWork) => w.groups.length > 0 && w.groups.every((g) => doneOf(done, w, g))

export default function Groups() {
  const { groupWorks, groupDone } = useData()
  const { isAdmin, uid, me } = useStore()
  const { save, remove } = useWriter()
  const [armed, setArmed] = useState<string | null>(null)
  useEffect(() => { if (armed) { const t = setTimeout(() => setArmed(null), 3500); return () => clearTimeout(t) } }, [armed])
  const markDone = async (w: GroupWork, g: WorkGroup) => {
    if (await save('group_done', { id: doneId(w.id, g.name), workId: w.id, group: g.name, by: me?.full_name || '', at: new Date().toISOString() }, `${g.name} ist erledigt`)) setArmed(null)
  }
  const today = todayISO()
  const [tab, setTab] = useState<'next' | 'past'>('next')
  const [onlyMine, setOnlyMine] = useState(false)
  const [edit, setEdit] = useState<Partial<GroupWork> | null>(null)

  const list = groupWorks
    // Erledigt (alle Gruppen fertig) oder Datum vorbei → «Vergangen»
    .filter((w) => { const past = allDone(groupDone, w) || (!!w.date && w.date < today); return tab === 'next' ? !past : past })
    .filter((w) => !onlyMine || myGroup(w, uid))
  if (tab === 'past') list.reverse()

  const rows = groupWorks.flatMap((w) => w.groups.map((g) => ({
    Gruppenarbeit: w.title, Fach: w.subject, Datum: fmt(w.date), Gruppe: g.name, Thema: g.topic, Mitglieder: g.members.map((m) => m.name).join(', '),
  })))

  return (
    <div>
      <PageHeader title="Gruppen" subtitle="Gruppenarbeiten und Präsentationen – wer mit wem und zu welchem Thema."
        actions={<>
          <ExportButtons filename="THS1c-Gruppen" sheets={[{ name: 'Gruppen', rows }]} />
          {isAdmin && <button className="btn-primary" onClick={() => setEdit({ title: '', subject: '', date: '', description: '', groups: [] })}><Plus size={16} />Gruppenarbeit</button>}
        </>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<'next' | 'past'> value={tab} onChange={setTab} options={[{ id: 'next', label: 'Anstehend' }, { id: 'past', label: 'Vergangen' }]} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />Nur wo ich dabei bin</label>
      </div>

      {list.length === 0 && (
        <div className="card"><Empty icon={<Users size={22} />} title={tab === 'next' ? 'Keine anstehenden Gruppenarbeiten' : 'Keine vergangenen Gruppenarbeiten'}
          text={isAdmin ? 'Erstelle eine Gruppenarbeit und teile die Klasse in Gruppen ein – von Hand oder zufällig.' : 'Sobald der Admin Gruppen einteilt, siehst du hier deine Gruppe.'} /></div>
      )}

      <div className="space-y-4">
        {list.map((w) => {
          const mine = myGroup(w, uid)
          const dd = w.date ? diffDays(today, w.date) : null
          return (
            <article key={w.id} className="card p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold">{w.title}</h2>
                  <p className="muted text-sm">
                    {[w.subject, w.date && `${weekdayName(w.date)}, ${fmt(w.date)} · KW ${isoWeek(w.date)}`, `${w.groups.length} ${w.groups.length === 1 ? 'Gruppe' : 'Gruppen'}`].filter(Boolean).join(' · ')}
                  </p>
                  {w.description && <Clamp text={w.description} words={20} className="muted mt-1 block text-sm" />}
                </div>
                {dd !== null && dd >= 0 && <span className={`chip ${dd <= 7 ? 'bg-brand-100 text-brand-700 dark:bg-brand-700 dark:text-white' : 'bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300'}`}>{dd === 0 ? 'heute' : dd === 1 ? 'morgen' : `in ${dd} Tagen`}</span>}
                {isAdmin && <button className="btn-ghost !min-h-[36px] !px-2" onClick={() => setEdit(w)} aria-label="Bearbeiten"><Pencil size={16} /></button>}
              </div>
              {allDone(groupDone, w) && <p className="mt-3 flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-900/30 dark:text-green-200"><CheckCircle2 size={16} />Alle Gruppen sind fertig.</p>}
              {mine && !doneOf(groupDone, w, mine) && (
                <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800 dark:bg-brand-700/30 dark:text-brand-100">
                  Du bist in <b>{mine.name}</b>{mine.topic ? <> · Thema: <b>{mine.topic}</b></> : null}
                </p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {w.groups.map((g) => {
                  const isMine = g === mine
                  const done = doneOf(groupDone, w, g)
                  const key = doneId(w.id, g.name)
                  const canMark = isMine || isAdmin
                  return (
                    <div key={g.name} className={`flex flex-col rounded-xl border p-3 ${done ? 'border-green-200 bg-green-50/50 opacity-70 dark:border-green-900 dark:bg-green-900/10' : isMine ? 'border-brand-400 bg-brand-50/60 ring-1 ring-brand-300 dark:border-brand-500 dark:bg-brand-700/20 dark:ring-brand-600' : 'border-slate-200 dark:border-ink-700'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className={`font-semibold ${done ? 'line-through' : ''}`}>{g.name}</p>
                        {done ? <span className="chip bg-green-600 text-white"><CheckCircle2 size={11} />Erledigt</span>
                          : isMine && <span className="chip bg-brand-600 text-white">Deine Gruppe</span>}
                      </div>
                      {g.topic && <p className="muted text-xs">Thema: {g.topic}</p>}
                      <ul className="mt-2 space-y-0.5 text-sm">
                        {g.members.map((m) => <li key={m.id} className={m.id === uid ? 'font-semibold' : ''}>{m.name}</li>)}
                        {!g.members.length && <li className="muted text-xs">noch niemand</li>}
                      </ul>
                      {done && <p className="muted mt-2 text-xs">Erledigt{done.by ? ` von ${done.by}` : ''} am {fmt(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' }).format(new Date(done.at)))}</p>}
                      {canMark && (
                        <div className="mt-auto pt-3">
                          {done
                            ? <button className="btn-ghost !min-h-[34px] w-full text-xs" onClick={() => remove('group_done', key, 'Wieder offen')}><RotateCcw size={14} />Rückgängig</button>
                            : armed === key
                              ? <button className="btn !min-h-[38px] w-full bg-green-600 text-white hover:bg-green-500" onClick={() => markDone(w, g)}><CheckCircle2 size={16} />Wirklich abschliessen?</button>
                              : <button className="btn-outline !min-h-[38px] w-full" onClick={() => setArmed(key)}><CheckCircle2 size={16} />Erledigt</button>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </article>
          )
        })}
      </div>
      <GroupWorkForm initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

function GroupWorkForm({ initial, onClose }: { initial: Partial<GroupWork> | null; onClose(): void }) {
  const { accounts } = useData()
  const { save, remove } = useWriter()
  const [w, setW] = useState<Partial<GroupWork>>({})
  const [size, setSize] = useState(3)
  const [err, setErr] = useState('')
  useEffect(() => { if (initial) { setW(structuredClone({ ...initial, groups: initial.groups ?? [] })); setErr('') } }, [initial])
  const people: Member[] = useMemo(() => accounts.map((a) => ({ id: a.id, name: a.full_name })).sort((a, b) => a.name.localeCompare(b.name, 'de')), [accounts])
  if (!initial) return null
  const groups = w.groups ?? []
  const setGroups = (g: WorkGroup[]) => setW((x) => ({ ...x, groups: g }))
  const assigned = new Map<string, string>()
  groups.forEach((g) => g.members.forEach((m) => assigned.set(m.id, g.name)))
  const unassigned = people.filter((p) => !assigned.has(p.id))

  const addGroup = () => setGroups([...groups, { name: `Gruppe ${groups.length + 1}`, topic: '', members: [] }])
  const toggle = (gi: number, p: Member) => setGroups(groups.map((g, i) => {
    const has = g.members.some((m) => m.id === p.id)
    if (i === gi) return { ...g, members: has ? g.members.filter((m) => m.id !== p.id) : [...g.members, p].sort((a, b) => a.name.localeCompare(b.name, 'de')) }
    return { ...g, members: g.members.filter((m) => m.id !== p.id) } // eine Person nur in einer Gruppe
  }))
  const randomize = () => {
    const n = Math.max(1, Math.ceil(people.length / Math.max(1, size)))
    const mixed = shuffle(people)
    const next: WorkGroup[] = Array.from({ length: n }, (_, i) => ({ name: groups[i]?.name || `Gruppe ${i + 1}`, topic: groups[i]?.topic || '', members: [] }))
    mixed.forEach((p, i) => next[i % n].members.push(p))
    next.forEach((g) => g.members.sort((a, b) => a.name.localeCompare(b.name, 'de')))
    setGroups(next)
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!w.title?.trim()) return setErr('Bitte einen Titel eingeben.')
    if (!groups.length) return setErr('Bitte mindestens eine Gruppe anlegen.')
    const names = groups.map((g) => g.name.trim())
    if (names.some((n) => !n)) return setErr('Jede Gruppe braucht einen Namen.')
    if (new Set(names).size !== names.length) return setErr('Zwei Gruppen haben denselben Namen.')
    const data = { title: w.title.trim(), subject: w.subject || '', date: w.date || '', description: w.description || '', groups: groups.map((g) => ({ ...g, name: g.name.trim(), topic: g.topic.trim() })) }
    if (await save('groups', { id: w.id, ...data })) onClose()
  }

  return (
    <Modal open onClose={onClose} title={w.id ? 'Gruppenarbeit bearbeiten' : 'Neue Gruppenarbeit'} wide
      footer={<>
        {w.id && <div className="mr-auto"><DeleteButton onConfirm={async () => { if (await remove('groups', w.id!)) onClose() }} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="gwform">Speichern</button>
      </>}>
      <form id="gwform" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Titel" className="sm:col-span-2"><input className="input" value={w.title || ''} onChange={(e) => setW({ ...w, title: e.target.value })} placeholder="z. B. Englisch-Präsentation Social Media" /></Field>
          <Field label="Fach">
            <select className="input" value={w.subject || ''} onChange={(e) => setW({ ...w, subject: e.target.value })}>
              <option value="">–</option>{FAECHER.map((f) => <option key={f.id} value={f.id}>{f.id === 'Sport' ? 'Sport' : `${f.id} · ${f.name}`}</option>)}
            </select>
          </Field>
          <Field label="Abgabe / Präsentation"><input type="date" className="input" value={w.date || ''} onChange={(e) => setW({ ...w, date: e.target.value })} /></Field>
          <Field label="Beschreibung" className="sm:col-span-2"><textarea className="input min-h-[70px] py-2" value={w.description || ''} onChange={(e) => setW({ ...w, description: e.target.value })} /></Field>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 dark:bg-ink-800/60">
          <p className="mb-2 text-sm font-semibold">Zufällig einteilen</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm">Personen pro Gruppe
              <input type="number" min={1} max={20} className="input !w-20" value={size} onChange={(e) => setSize(Number(e.target.value))} />
            </label>
            <button type="button" className="btn-outline" onClick={randomize}><Shuffle size={16} />Einteilen ({people.length} Personen)</button>
          </div>
          <p className="muted mt-1.5 text-xs">Überschreibt die aktuelle Einteilung. Danach kannst du von Hand anpassen.</p>
        </div>

        <div className="space-y-3">
          {groups.map((g, gi) => (
            <div key={gi} className="rounded-xl border border-slate-200 p-3 dark:border-ink-700">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                <input className="input" value={g.name} onChange={(e) => setGroups(groups.map((x, i) => (i === gi ? { ...x, name: e.target.value } : x)))} aria-label="Gruppenname" />
                <input className="input" value={g.topic} placeholder="Thema (optional)" onChange={(e) => setGroups(groups.map((x, i) => (i === gi ? { ...x, topic: e.target.value } : x)))} aria-label="Thema" />
                <button type="button" className="btn-ghost text-red-600" onClick={() => setGroups(groups.filter((_, i) => i !== gi))} aria-label={`${g.name} entfernen`}><Trash2 size={16} /></button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {g.members.map((m) => (
                  <button key={m.id} type="button" onClick={() => toggle(gi, m)} className="chip min-h-[30px] bg-brand-600 px-2.5 text-white">{m.name}<X size={12} /></button>
                ))}
                <select className="input !min-h-[32px] !w-auto !py-0 text-sm" value="" onChange={(e) => { const p = people.find((x) => x.id === e.target.value); if (p) toggle(gi, p) }} aria-label="Person hinzufügen">
                  <option value="">+ Person</option>
                  {people.filter((p) => !g.members.some((m) => m.id === p.id)).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}{assigned.get(p.id) ? ` (in ${assigned.get(p.id)})` : ''}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
          <button type="button" className="btn-outline w-full" onClick={addGroup}><Plus size={16} />Gruppe hinzufügen</button>
          {groups.length > 0 && unassigned.length > 0 && <p className="muted text-xs">Noch ohne Gruppe: {unassigned.map((p) => p.name).join(', ')}</p>}
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
      </form>
    </Modal>
  )
}
