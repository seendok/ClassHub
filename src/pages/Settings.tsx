import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { useData } from '../lib/data'
import { useStore, useWriter } from '../lib/store'
import { backend } from '../lib/backend'
import { CATEGORIES } from '../lib/types'
import { Dot, Field, PageHeader, Segmented } from '../components/ui'
import { ChangePassword } from './Login'
import { AdminSwitch, applyTheme, type Theme } from '../App'

export default function SettingsPage() {
  const { accounts, classInfo } = useData()
  const { save } = useWriter()
  const [chef, setChef] = useState('')
  const [vize, setVize] = useState('')
  useEffect(() => { setChef(classInfo.klassenchef || ''); setVize(classInfo.stellvertretung || '') }, [classInfo.klassenchef, classInfo.stellvertretung])
  const { uid, me, isAdmin, realAdmin, reloadProfile, signOut, toast } = useStore()
  const [theme, setTheme] = useState<Theme>(() => { try { return (localStorage.getItem('ch-theme') as Theme) || 'system' } catch { return 'system' } })
  const [days, setDays] = useState(me?.settings.reminderDays ?? 7)
  useEffect(() => setDays(me?.settings.reminderDays ?? 7), [me?.settings.reminderDays])

  const pickTheme = (t: Theme) => { setTheme(t); try { localStorage.setItem('ch-theme', t) } catch { /* */ } applyTheme(t) }
  const saveDays = async () => {
    if (!uid || !me || days < 1 || days === me.settings.reminderDays) return
    try { await backend.updateSettings(uid, { ...me.settings, reminderDays: days }); await reloadProfile(); toast('Gespeichert') } catch { toast('Speichern fehlgeschlagen', 'err') }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Einstellungen" actions={<button className="btn-outline" onClick={() => signOut()}><LogOut size={16} />Abmelden</button>} />
      <div className="space-y-4">
        <section className="card p-5">
          <h2 className="font-semibold">Mein Konto</h2>
          <p className="mt-1 text-sm">{me?.full_name} · Benutzername <b>{me?.username}</b> · {realAdmin ? 'Administrator' : 'Schüler/in'}</p>
          {realAdmin && (
            <div className="mt-4 max-w-sm">
              <AdminSwitch />
              <p className="muted mt-2 text-xs">In der normalen Ansicht siehst du ClassHub wie alle anderen und kannst nichts für die Klasse ändern. Schalte die Admin-Ansicht nur ein, wenn du etwas bearbeiten willst. Nach dem Abmelden startest du wieder in der normalen Ansicht.</p>
            </div>
          )}
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div><p className="label">Passwort ändern</p><ChangePassword /></div>
            <Field label="Prüfungs-Erinnerung (Tage vorher)">
              <input type="number" min={1} max={60} className="input" value={days} onChange={(e) => setDays(Number(e.target.value))} onBlur={saveDays} />
            </Field>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Darstellung</h2>
          <p className="muted mb-3 text-sm">Hell, Dunkel oder automatisch nach Gerät.</p>
          <Segmented<Theme> value={theme} onChange={pickTheme} options={[{ id: 'light', label: 'Hell' }, { id: 'dark', label: 'Dunkel' }, { id: 'system', label: 'System' }]} />
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Wer sieht was?</h2>
          <ul className="muted mt-2 list-disc space-y-1 pl-5 text-sm">
            <li><b>Alle</b> sehen Klassentermine, Prüfungen, Stundenplan, Ferien und öffentliche Einträge (mit dem Namen der Person, die sie erstellt hat).</li>
            <li><b>Nur du</b> siehst deine privaten Einträge und deine Noten – auch der Admin nicht.</li>
            <li><b>Du und der Admin</b> sehen deine Absenzen.</li>
            <li>Öffentliche Einträge ändern kann die Person, die sie erstellt hat, und der Admin.</li>
            <li><b>Nur der Admin</b> (Besar Djelili) ändert Prüfungsplan, Stundenplan und Ferien.</li>
          </ul>
        </section>

        {isAdmin && (
          <section className="card p-5">
            <h2 className="font-semibold">Klassenchef</h2>
            <p className="muted mb-3 text-sm">Wird allen auf dem Dashboard angezeigt.</p>
            <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); save('classinfo', { id: 'main', klassenchef: chef.trim(), stellvertretung: vize.trim() }) }}>
              <Field label="Klassenchef">
                <input className="input" list="ch-accounts" value={chef} onChange={(e) => setChef(e.target.value)} />
              </Field>
              <Field label="Stellvertretung (optional)">
                <input className="input" list="ch-accounts" value={vize} onChange={(e) => setVize(e.target.value)} />
              </Field>
              <datalist id="ch-accounts">{accounts.map((a) => <option key={a.id} value={a.full_name} />)}</datalist>
              <button className="btn-primary">Speichern</button>
            </form>
          </section>
        )}

        {isAdmin && (
          <section className="card p-5">
            <h2 className="font-semibold">Klassenliste</h2>
            <p className="muted mb-3 text-sm">{accounts.length} Konten. Neue Konten und vergessene Passwörter: siehe Anleitung (README), Abschnitt «Konten verwalten».</p>
            <ul className="grid gap-1 sm:grid-cols-2">
              {accounts.map((s) => (
                <li key={s.id} className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-2 text-sm hover:bg-slate-50 dark:hover:bg-ink-800/50">
                  <span className="min-w-0 truncate">{s.full_name} <span className="muted text-xs">({s.username})</span></span>
                  <span className={`chip shrink-0 ${s.is_admin ? 'bg-brand-700 text-white' : s.must_change_pw ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'}`}>
                    {s.is_admin ? 'Admin' : s.must_change_pw ? 'noch nie angemeldet' : 'aktiv'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Kategorien & Farben</h2>
          <div className="flex flex-wrap gap-3">{CATEGORIES.map((c) => <span key={c.id} className="flex items-center gap-2 text-sm"><Dot color={c.color} />{c.label}</span>)}</div>
          <p className="muted mt-3 text-xs">Datumsformat TT.MM.JJJJ, Zeitzone Europe/Zurich, Kalenderwochen nach ISO 8601.</p>
        </section>
      </div>
    </div>
  )
}
