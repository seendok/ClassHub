import { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { backend, toUsername } from '../lib/backend'
import { useStore } from '../lib/store'
import { Logo } from '../components/ui'

export default function Login() {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!u.trim() || !p) return setErr('Bitte Benutzername und Passwort eingeben.')
    setBusy(true); setErr('')
    const res = await backend.signIn(u, p)
    setBusy(false)
    if (res) setErr(res)
  }
  return (
    <div className="grid min-h-screen place-items-center bg-ink-900 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3 text-white">
          <Logo variant="dark" className="h-20 w-20 shadow-lg ring-1 ring-white/10" />
          <div><p className="text-xl font-semibold">ClassHub</p><p className="text-sm text-brand-200">THS 1c · Benedict-Schule Zürich</p></div>
        </div>
        <form onSubmit={submit} className="card space-y-4 p-6">
          <h1 className="text-lg font-semibold">Anmelden</h1>
          <label className="block"><span className="label">Benutzername</span>
            <input className="input" autoComplete="username" autoCapitalize="none" value={u} onChange={(e) => setU(e.target.value)} placeholder="vorname.nachname" />
            {u.includes(' ') && <span className="muted mt-1 block text-xs">wird zu «{toUsername(u)}»</span>}
          </label>
          <label className="block"><span className="label">Passwort</span>
            <span className="relative block">
              <input className="input pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-slate-400" aria-label={show ? 'Passwort verbergen' : 'Passwort anzeigen'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </span>
          </label>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Anmelden …' : 'Anmelden'}</button>
          <p className="muted text-xs">Passwort vergessen? Melde dich beim Admin (Besar Djelili).</p>
        </form>
      </div>
    </div>
  )
}

export function ChangePassword({ forced, onDone }: { forced?: boolean; onDone?(): void }) {
  const { uid, reloadProfile, signOut, toast } = useStore()
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (p1.length < 8) return setErr('Mindestens 8 Zeichen.')
    if (/1234$/.test(p1) || /^(.)\1+$/.test(p1)) return setErr('Bitte ein Passwort wählen, das nicht leicht zu erraten ist.')
    if (p1 !== p2) return setErr('Die Passwörter stimmen nicht überein.')
    setBusy(true)
    const res = await backend.changePassword(uid!, p1)
    setBusy(false)
    if (res) return setErr(res)
    setP1(''); setP2(''); setErr(''); toast('Passwort geändert')
    await reloadProfile(); onDone?.()
  }
  const form = (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="label">Neues Passwort</span><input className="input" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} /></label>
      <label className="block"><span className="label">Wiederholen</span><input className="input" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} /></label>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? 'Speichert …' : 'Passwort speichern'}</button>
    </form>
  )
  if (!forced) return form
  return (
    <div className="grid min-h-screen place-items-center bg-ink-900 px-4">
      <div className="card w-full max-w-sm space-y-3 p-6">
        <p className="flex items-center gap-2 text-lg font-semibold"><Lock size={18} />Eigenes Passwort festlegen</p>
        <p className="muted text-sm">Du meldest dich zum ersten Mal an. Wähle ein eigenes Passwort, damit niemand sonst deine Einträge, Absenzen und Noten sehen kann.</p>
        {form}
        <button className="btn-ghost w-full" onClick={() => signOut()}>Abmelden</button>
      </div>
    </div>
  )
}
