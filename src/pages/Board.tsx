import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Lock, MessageSquareText, Pencil, Pin, PinOff, Plus, Users } from 'lucide-react'
import { useData } from '../lib/data'
import { useStore, useWriter } from '../lib/store'
import { fmt, todayISO, weekdayName } from '../lib/dates'
import { FAECHER, type ClassEvent, type Post, type PostKind } from '../lib/types'
import { DeleteButton, Empty, Field, Modal, PageHeader, Segmented } from '../components/ui'

export const TYPE_LABEL: Record<PostKind, string> = { beitrag: 'Beitrag', lernziele: 'Lernziele' }

const ago = (iso: string) => {
  const d = new Date(iso), now = new Date()
  const min = Math.round((now.getTime() - d.getTime()) / 60000)
  if (min < 1) return 'gerade eben'
  if (min < 60) return `vor ${min} Min.`
  if (min < 60 * 24) return `vor ${Math.round(min / 60)} Std.`
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' }).format(d)
  return fmt(day)
}

export const examLabel = (e?: ClassEvent) => (e ? `${e.title} (${fmt(e.date)})` : '')

/** Ein Beitrag als Karte – mit Anpinnen (nur Admin), Bearbeiten (Autor/Admin) und «mehr» bei langem Text */
export function PostCard({ post, onEdit, compact }: { post: Post; onEdit?(p: Post): void; compact?: boolean }) {
  const { events, pinned } = useData()
  const { isAdmin, uid } = useStore()
  const { save, remove } = useWriter()
  const [open, setOpen] = useState(false)
  const isPinned = pinned.has(post.id)
  const exam = post.examId ? events.find((e) => e.id === post.examId) : undefined
  const mine = post.private || (!!post.owner && post.owner === uid)
  const long = post.body.length > 280 || post.body.split('\n').length > 5
  const togglePin = () => (isPinned ? remove('pins', post.id, 'Losgelöst') : save('pins', { id: post.id }, 'Angepinnt'))
  return (
    <article className={`card p-4 ${isPinned ? 'ring-2 ring-brand-500/60' : ''}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${post.type === 'lernziele' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' : 'bg-brand-50 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100'}`}>
          {post.type === 'lernziele' ? <BookOpen size={18} /> : <MessageSquareText size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {isPinned && <span className="chip bg-brand-600 text-white"><Pin size={11} />Angepinnt</span>}
            <span className="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">{TYPE_LABEL[post.type]}</span>
            {post.private && <span className="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300"><Lock size={11} />Privat</span>}
            {post.subject && <span className="muted text-xs">{post.subject}</span>}
          </div>
          <h3 className="mt-1 font-semibold">{post.title}</h3>
          {exam && <p className="muted text-xs">für {examLabel(exam)}</p>}
          {!compact || open ? (
            <p className={`mt-1.5 whitespace-pre-line text-sm leading-relaxed ${long && !open ? 'line-clamp-5' : ''}`}>{post.body}</p>
          ) : (
            <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm">{post.body}</p>
          )}
          {(long || compact) && post.body && (
            <button className="mt-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-300" onClick={() => setOpen(!open)}>{open ? 'weniger' : 'mehr'}</button>
          )}
          <p className="muted mt-2 text-xs">{post.private ? 'Nur für dich' : post.author ? `von ${post.author}` : 'ClassHub-Admin'} · {ago(post.createdAt)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {isAdmin && !post.private && (
            <button className="btn-ghost !min-h-[34px] !px-2" onClick={togglePin} title={isPinned ? 'Loslösen' : 'Oben anpinnen'} aria-label={isPinned ? 'Loslösen' : 'Anpinnen'}>
              {isPinned ? <PinOff size={16} /> : <Pin size={16} />}
            </button>
          )}
          {onEdit && (mine || isAdmin) && <button className="btn-ghost !min-h-[34px] !px-2" onClick={() => onEdit(post)} aria-label="Bearbeiten"><Pencil size={16} /></button>}
        </div>
      </div>
    </article>
  )
}

export const blankPost = (type: PostKind = 'beitrag', examId = ''): Partial<Post> => ({ kind: 'post', type, title: '', body: '', examId, subject: '' })

export function PostForm({ initial, onClose }: { initial: Partial<Post> | null; onClose(): void }) {
  const { events, pinned } = useData()
  const { isAdmin, me, uid } = useStore()
  const { save, remove } = useWriter()
  const [p, setP] = useState<Partial<Post>>({})
  const [priv, setPriv] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (initial) { setP(initial); setPriv(!!initial.private); setErr('') } }, [initial])
  const exams = useMemo(() => events.filter((e) => e.category === 'pruefung' && !e.private), [events])
  if (!initial) return null
  const up = (x: Partial<Post>) => setP((o) => ({ ...o, ...x }))
  const editingOther = !!p.id && !p.private && p.owner !== uid
  const pickExam = (id: string) => {
    const ex = exams.find((e) => e.id === id)
    const subj = ex ? (ex.subject.split(/[·\s]/)[0] || '') : ''
    up({ examId: id, subject: p.subject || subj, title: p.title || (ex ? `Lernziele ${ex.title}` : '') })
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!p.title?.trim()) return setErr('Bitte einen Titel eingeben.')
    if (!p.body?.trim()) return setErr('Bitte einen Text schreiben.')
    if (p.type === 'lernziele' && !p.examId) return setErr('Bitte die Prüfung wählen.')
    const data = {
      kind: 'post', type: p.type || 'beitrag', title: p.title.trim(), body: p.body.trim(), examId: p.type === 'lernziele' ? p.examId || '' : '',
      subject: p.subject || '', createdAt: p.createdAt || new Date().toISOString(),
      author: priv ? '' : (p.author || (isAdmin ? '' : me?.full_name || '')),
    }
    if (p.id && !!p.private !== priv) { // privat ↔ öffentlich verschoben
      if (!(await remove(p.private ? 'personal' : 'posts', p.id, ''))) return
      if (pinned.has(p.id)) await remove('pins', p.id, '')
    }
    if (await save(priv ? 'personal' : 'posts', { id: p.id, ...data }, priv ? 'Privat gespeichert' : 'Veröffentlicht')) onClose()
  }
  const del = async () => {
    if (await remove(p.private ? 'personal' : 'posts', p.id!)) { if (pinned.has(p.id!)) await remove('pins', p.id!, ''); onClose() }
  }
  return (
    <Modal open onClose={onClose} title={p.id ? 'Beitrag bearbeiten' : 'Neuer Beitrag'} wide
      footer={<>
        {p.id && <div className="mr-auto"><DeleteButton onConfirm={del} /></div>}
        <button className="btn-ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn-primary" form="poform">{priv ? 'Speichern' : 'Veröffentlichen'}</button>
      </>}>
      <form id="poform" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <Segmented<PostKind> value={(p.type as PostKind) || 'beitrag'} onChange={(t) => up({ type: t })} options={[{ id: 'beitrag', label: 'Beitrag' }, { id: 'lernziele', label: 'Lernziele zu einer Prüfung' }]} />
          {!editingOther && <Segmented<'p' | 'c'> value={priv ? 'p' : 'c'} onChange={(v) => setPriv(v === 'p')} options={[{ id: 'c', label: 'Öffentlich' }, { id: 'p', label: 'Privat' }]} />}
        </div>
        <p className="muted flex items-center gap-1.5 text-xs sm:col-span-2">{priv ? <><Lock size={13} />Nur du siehst diesen Beitrag.</> : <><Users size={13} />Alle in der Klasse sehen diesen Beitrag{!isAdmin ? ' mit deinem Namen' : ''}.</>}</p>
        {p.type === 'lernziele' && (
          <Field label="Prüfung" className="sm:col-span-2">
            <select className="input" value={p.examId || ''} onChange={(e) => pickExam(e.target.value)}>
              <option value="">– Prüfung wählen –</option>
              {exams.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => (
                <option key={e.id} value={e.id}>{e.date >= todayISO() ? '' : '(vorbei) '}{e.title} · {weekdayName(e.date).slice(0, 2)} {fmt(e.date)}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Titel"><input className="input" value={p.title || ''} onChange={(e) => up({ title: e.target.value })} placeholder={p.type === 'lernziele' ? 'z. B. Lernziele KD · 3. Prüfung' : 'z. B. Dossier für Freitag'} /></Field>
        <Field label="Fach (optional)">
          <select className="input" value={p.subject || ''} onChange={(e) => up({ subject: e.target.value })}>
            <option value="">–</option>{FAECHER.map((f) => <option key={f.id} value={f.id}>{f.id === 'Sport' ? 'Sport' : `${f.id} · ${f.name}`}</option>)}
          </select>
        </Field>
        <Field label="Text" className="sm:col-span-2">
          <textarea className="input min-h-[160px] py-2 leading-relaxed" value={p.body || ''} onChange={(e) => up({ body: e.target.value })}
            placeholder={p.type === 'lernziele' ? '- Kapitel 3: Konjunktiv II\n- Wortschatz Dossier S. 12–18\n- Textanalyse üben' : 'Was möchtest du teilen?'} />
        </Field>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      </form>
    </Modal>
  )
}

export default function Board() {
  const { posts, pinned } = useData()
  const { uid } = useStore()
  const [filter, setFilter] = useState<'all' | 'beitrag' | 'lernziele' | 'mine'>('all')
  const [edit, setEdit] = useState<Partial<Post> | null>(null)
  const shown = posts.filter((p) => filter === 'all' ? true : filter === 'mine' ? p.private || p.owner === uid : p.type === filter)
  const pinnedPosts = shown.filter((p) => pinned.has(p.id))
  const rest = shown.filter((p) => !pinned.has(p.id))
  return (
    <div className="max-w-3xl">
      <PageHeader title="Pinnwand" subtitle="Beiträge und Lernziele der Klasse. Wichtiges pinnt der Admin oben an."
        actions={<button className="btn-primary" onClick={() => setEdit(blankPost())}><Plus size={16} />Beitrag</button>} />
      <div className="-mx-4 mb-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <Segmented<typeof filter> value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Alle' }, { id: 'beitrag', label: 'Beiträge' }, { id: 'lernziele', label: 'Lernziele' }, { id: 'mine', label: 'Meine' }]} />
      </div>
      {shown.length === 0 && <div className="card"><Empty icon={<MessageSquareText size={22} />} title="Noch keine Beiträge" text="Teile z. B. die Lernziele für die nächste Prüfung – alle in der Klasse sehen sie dann auch bei der Prüfung." action={<button className="btn-primary" onClick={() => setEdit(blankPost('lernziele'))}><Plus size={16} />Lernziele teilen</button>} /></div>}
      <div className="space-y-3">
        {pinnedPosts.map((p) => <PostCard key={p.id} post={p} onEdit={setEdit} />)}
        {rest.map((p) => <PostCard key={p.id} post={p} onEdit={setEdit} />)}
      </div>
      <PostForm initial={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
