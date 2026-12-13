import { useEffect, useState } from 'react'
import { CATEGORIES, HOLIDAY_TYPES, catOf, type ClassEvent, type Holiday, type Lesson } from '../lib/types'
import { useStore, useWriter } from '../lib/store'
import { useData } from '../lib/data'
import { fmt, isoWeek, isoWeekday, todayISO, toMin, WD_LONG, weekdayName } from '../lib/dates'
import { DeleteButton, Field, Modal, Segmented } from './ui'
import { Lock, Users } from 'lucide-react'

const SWATCHES = ['#3b5b9a', '#0d9488', '#16a34a', '#dc2626', '#d97706', '#9333ea', '#db2777', '#64748b', '#0284c7', '#ca8a04']

export function ColorPicker({ value, onChange }: { value: string; onChange(c: string): void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {SWATCHES.map((c) => (
        <button key={c} type="button" aria-label={`Farbe ${c}`} onClick={() => onChange(c)}
          className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-ink-900 ${value === c ? 'ring-2 ring-brand-500' : ''}`} style={{ background: c }} />
      ))}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" aria-label="Eigene Farbe" />
    </div>
  )
}

export const blankEvent = (date = todayISO(), category: ClassEvent['category'] = 'sonstiges'): Omit<ClassEvent, 'id'> & { id?: string } => ({
  title: '', subject: '', date, endDate: '', start: '', end: '', room: '', teacher: '', description: '', category, color: catOf(category).color,
})

export function EventForm({ open, onClose, initial }: { open: boolean; onClose(): void; initial: (Omit<ClassEvent, 'id'> & { id?: string }) | null }) {
  const { isAdmin, uid, me } = useStore()
  const { accounts } = useData()
  const { save, remove } = useWriter()
  const [f, setF] = useState(initial ?? blankEvent())
  const [allDay, setAllDay] = useState(!initial?.start)
  const [priv, setPriv] = useState(true)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (initial) { setF(initial); setAllDay(!initial.start); setErr(''); setPriv(initial.id ? !!initial.private : !isAdmin) }
  }, [initial, isAdmin])
  const up = (p: Partial<ClassEvent>) => setF((x) => ({ ...x, ...p }))
  // Eigene Einträge (privat oder für die Klasse) darf man selbst bearbeiten, fremde nur der Admin
  const mine = !f.id || !!f.private || (!!f.author && !!f.owner && f.owner === uid) // offizielle Termine nur in der Admin-Ansicht
  const ro = !(mine || isAdmin)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.title.trim()) return setErr('Bitte einen Titel eingeben.')
    if (f.endDate && f.endDate < f.date) return setErr('Das Enddatum liegt vor dem Startdatum.')
    if (!allDay && f.start && f.end && toMin(f.end) <= toMin(f.start)) return setErr('Die Endzeit muss nach der Startzeit liegen.')
    const isPriv = mine ? priv : !!f.private
    const { private: wasPriv, owner: _owner, ...rest } = f
    const author = isPriv ? '' : (f.author || (isAdmin ? '' : me?.full_name || '')) // in der Admin-Ansicht: offizieller Klassentermin ohne Namen
    const forWhom = isPriv ? '' : isAdmin ? (f.for || '') : (f.for && f.for === uid ? f.for : '')
    const data = { ...rest, author, for: forWhom, title: f.title.trim(), start: allDay ? '' : f.start, end: allDay ? '' : f.end, endDate: f.endDate && f.endDate !== f.date ? f.endDate : '' }
    if (f.id && !!wasPriv !== isPriv) { // zwischen «privat» und «Klasse» verschoben
      if (!(await remove(wasPriv ? 'personal' : 'events', f.id, ''))) return
    }
    if (await save(isPriv ? 'personal' : 'events', data, isPriv ? 'Privat gespeichert' : 'Für die Klasse gespeichert')) onClose()
  }
  const title = f.id ? (ro ? 'Termin' : 'Termin bearbeiten') : 'Neuer Eintrag'
  return (
    <Modal open={open} onClose={onClose} title={title} wide
      footer={ro ? <button className="btn-outline" onClick={onClose}>Schliessen</button> : <>
        {f.id && <div className="mr-auto"><DeleteButton onConfirm={async () => { if (await remove(f.private ? 'personal' : 'events', f.id!)) onClose() }} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="evform">Speichern</button>
      </>}>
      <form id="evform" onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <fieldset disabled={ro} className="contents">
          {mine && !ro && (
            <div className="sm:col-span-2">
              <Segmented<'c' | 'p'> value={priv ? 'p' : 'c'} onChange={(v) => setPriv(v === 'p')}
                options={[{ id: 'p', label: 'Privat (nur ich)' }, { id: 'c', label: 'Öffentlich (ganze Klasse)' }]} />
              <p className="muted mt-1.5 flex items-center gap-1.5 text-xs">{priv ? <><Lock size={13} />Nur du siehst diesen Eintrag.</> : <><Users size={13} />Alle in der Klasse sehen diesen Eintrag{!isAdmin ? ' mit deinem Namen' : ''}.</>}</p>
            </div>
          )}
          {f.author && !f.private && <p className="muted text-xs sm:col-span-2">Eingetragen von {f.author}</p>}
          {isAdmin && !priv && (
            <Field label="Sichtbar für" className="sm:col-span-2">
              <select className="input" value={f.for || ''} onChange={(e) => up({ for: e.target.value })}>
                <option value="">Ganze Klasse</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>Nur {a.full_name}</option>)}
              </select>
            </Field>
          )}
          {!isAdmin && f.for && f.for === uid && <p className="muted flex items-center gap-1.5 text-xs sm:col-span-2"><Lock size={13} />Dieser Termin ist nur für dich sichtbar.</p>}
          <Field label="Titel" className="sm:col-span-2"><input className="input" value={f.title} onChange={(e) => up({ title: e.target.value })} placeholder="z. B. Englisch-Präsentation" /></Field>
          <Field label="Kategorie">
            <select className="input" value={f.category} onChange={(e) => { const c = e.target.value as ClassEvent['category']; up({ category: c, color: catOf(c).color }) }}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Fach / HKB"><input className="input" value={f.subject} onChange={(e) => up({ subject: e.target.value })} placeholder="z. B. KE · HKB D" /></Field>
          <Field label={`Datum${f.date ? ` · ${weekdayName(f.date)}, KW ${isoWeek(f.date)}` : ''}`}><input type="date" className="input" value={f.date} required onChange={(e) => up({ date: e.target.value })} /></Field>
          <Field label="Bis (optional, mehrtägig)"><input type="date" className="input" value={f.endDate || ''} min={f.date} onChange={(e) => up({ endDate: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-4 w-4" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />Ganztägig / Zeit gemäss Stundenplan</label>
          {!allDay && <>
            <Field label="Startzeit"><input type="time" className="input" value={f.start || ''} onChange={(e) => up({ start: e.target.value })} /></Field>
            <Field label="Endzeit"><input type="time" className="input" value={f.end || ''} onChange={(e) => up({ end: e.target.value })} /></Field>
          </>}
          <Field label="Raum"><input className="input" value={f.room} onChange={(e) => up({ room: e.target.value })} /></Field>
          <Field label="Lehrperson"><input className="input" value={f.teacher} onChange={(e) => up({ teacher: e.target.value })} /></Field>
          <Field label="Beschreibung" className="sm:col-span-2"><textarea className="input min-h-[80px] py-2" value={f.description} onChange={(e) => up({ description: e.target.value })} /></Field>
          <Field label="Farbe" className="sm:col-span-2"><ColorPicker value={f.color} onChange={(color) => up({ color })} /></Field>
        </fieldset>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      </form>
    </Modal>
  )
}

export const blankHoliday = (): Omit<Holiday, 'id'> & { id?: string } => ({ title: '', type: 'schulferien', start: todayISO(), end: todayISO(), note: '' })

export function HolidayForm({ open, onClose, initial }: { open: boolean; onClose(): void; initial: (Omit<Holiday, 'id'> & { id?: string }) | null }) {
  const { save, remove } = useWriter()
  const [f, setF] = useState(initial ?? blankHoliday())
  const [err, setErr] = useState('')
  useEffect(() => { if (initial) { setF(initial); setErr('') } }, [initial])
  const up = (p: Partial<Holiday>) => setF((x) => ({ ...x, ...p }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.title.trim()) return setErr('Bitte eine Bezeichnung eingeben.')
    const end = f.end && f.end >= f.start ? f.end : f.start
    if (await save('holidays', { ...f, end })) onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={f.id ? 'Eintrag bearbeiten' : 'Ferien / freien Tag eintragen'}
      footer={<>
        {f.id && <div className="mr-auto"><DeleteButton onConfirm={async () => { if (await remove('holidays', f.id!)) onClose() }} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="hoform">Speichern</button>
      </>}>
      <form id="hoform" onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Bezeichnung" className="sm:col-span-2"><input className="input" value={f.title} onChange={(e) => up({ title: e.target.value })} placeholder="z. B. Herbstferien" /></Field>
        <Field label="Art" className="sm:col-span-2">
          <select className="input" value={f.type} onChange={(e) => up({ type: e.target.value as Holiday['type'] })}>
            {HOLIDAY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}{t.free ? ' (unterrichtsfrei)' : ''}</option>)}
          </select>
        </Field>
        <Field label="Von"><input type="date" className="input" value={f.start} required onChange={(e) => up({ start: e.target.value, end: f.end < e.target.value ? e.target.value : f.end })} /></Field>
        <Field label="Bis"><input type="date" className="input" value={f.end} min={f.start} onChange={(e) => up({ end: e.target.value })} /></Field>
        <Field label="Bemerkung" className="sm:col-span-2"><input className="input" value={f.note} onChange={(e) => up({ note: e.target.value })} /></Field>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      </form>
    </Modal>
  )
}

export const blankLesson = (weekday = 1): Omit<Lesson, 'id'> & { id?: string } => ({
  kind: 'weekly', weekday, date: '', start: '08:15', end: '09:00', subject: '', teacher: '', room: '', color: '#3b5b9a',
  validFrom: todayISO(), validTo: '', skip: [], note: '',
})

export function LessonForm({ open, onClose, initial, occurrenceDate }: { open: boolean; onClose(): void; initial: (Omit<Lesson, 'id'> & { id?: string }) | null; occurrenceDate?: string }) {
  const { isAdmin } = useStore()
  const { save, remove } = useWriter()
  const [f, setF] = useState(initial ?? blankLesson())
  const [err, setErr] = useState('')
  useEffect(() => { if (initial) { setF(initial); setErr('') } }, [initial])
  const up = (p: Partial<Lesson>) => setF((x) => ({ ...x, ...p }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.subject.trim()) return setErr('Bitte Fach / HKB eingeben.')
    if (toMin(f.end) <= toMin(f.start)) return setErr('Die Endzeit muss nach der Startzeit liegen.')
    if (f.kind === 'single' && !f.date) return setErr('Bitte das Datum der Sonderstunde wählen.')
    const data = { ...f, weekday: f.kind === 'single' && f.date ? isoWeekday(f.date) : f.weekday }
    if (await save('lessons', data)) onClose()
  }
  const skipped = occurrenceDate ? f.skip.includes(occurrenceDate) : false
  const toggleSkip = async () => {
    if (!f.id || !occurrenceDate) return
    const skip = skipped ? f.skip.filter((d) => d !== occurrenceDate) : [...f.skip, occurrenceDate]
    if (await save('lessons', { ...f, skip }, skipped ? 'Lektion findet wieder statt' : `Ausfall am ${fmt(occurrenceDate)} eingetragen`)) onClose()
  }
  const ro = !isAdmin
  return (
    <Modal open={open} onClose={onClose} title={f.id ? (ro ? 'Lektion' : 'Lektion bearbeiten') : 'Neue Lektion'} wide
      footer={ro ? <button className="btn-outline" onClick={onClose}>Schliessen</button> : <>
        {f.id && <div className="mr-auto"><DeleteButton label={f.kind === 'weekly' ? 'Serie löschen' : 'Löschen'} onConfirm={async () => { if (await remove('lessons', f.id!)) onClose() }} /></div>}
        {f.id && f.kind === 'weekly' && occurrenceDate && <button className="btn-outline" onClick={toggleSkip}>{skipped ? 'Ausfall aufheben' : `Fällt am ${fmt(occurrenceDate)} aus`}</button>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="leform">Speichern</button>
      </>}>
      <form id="leform" onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <fieldset disabled={ro} className="contents">
          <Field label="Art" className="sm:col-span-2">
            <select className="input" value={f.kind} onChange={(e) => up({ kind: e.target.value as Lesson['kind'] })}>
              <option value="weekly">Wöchentlich wiederkehrend</option>
              <option value="single">Sonderstunde / einmalige Änderung</option>
            </select>
          </Field>
          <Field label="Fach / HKB"><input className="input" value={f.subject} onChange={(e) => up({ subject: e.target.value })} placeholder="z. B. KD (HKB B)" /></Field>
          <Field label="Lehrperson"><input className="input" value={f.teacher} onChange={(e) => up({ teacher: e.target.value })} /></Field>
          {f.kind === 'weekly'
            ? <Field label="Wochentag"><select className="input" value={f.weekday} onChange={(e) => up({ weekday: Number(e.target.value) })}>{WD_LONG.slice(0, 6).map((w, i) => <option key={w} value={i + 1}>{w}</option>)}</select></Field>
            : <Field label="Datum"><input type="date" className="input" value={f.date || ''} onChange={(e) => up({ date: e.target.value })} /></Field>}
          <Field label="Zimmer"><input className="input" value={f.room} onChange={(e) => up({ room: e.target.value })} /></Field>
          <Field label="Beginn"><input type="time" className="input" value={f.start} onChange={(e) => up({ start: e.target.value })} /></Field>
          <Field label="Ende"><input type="time" className="input" value={f.end} onChange={(e) => up({ end: e.target.value })} /></Field>
          {f.kind === 'weekly' && <>
            <Field label="Gültig ab"><input type="date" className="input" value={f.validFrom} onChange={(e) => up({ validFrom: e.target.value })} /></Field>
            <Field label="Gültig bis (leer = unbefristet)"><input type="date" className="input" value={f.validTo} onChange={(e) => up({ validTo: e.target.value })} /></Field>
          </>}
          <Field label="Bemerkung" className="sm:col-span-2"><input className="input" value={f.note} onChange={(e) => up({ note: e.target.value })} /></Field>
          <Field label="Farbe" className="sm:col-span-2"><ColorPicker value={f.color} onChange={(color) => up({ color })} /></Field>
          {f.kind === 'weekly' && f.skip.length > 0 && <p className="muted text-xs sm:col-span-2">Ausfälle: {f.skip.slice().sort().map(fmt).join(', ')}</p>}
          {f.kind === 'weekly' && <p className="muted text-xs sm:col-span-2">Wiederkehrende Lektionen erscheinen automatisch jede Woche im Stundenplan und Kalender – ausser an Ferien und Feiertagen.</p>}
        </fieldset>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      </form>
    </Modal>
  )
}
