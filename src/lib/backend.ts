import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Alle Tabellen haben dieselbe Form: id, owner, data (JSON). */
export type Table = 'events' | 'holidays' | 'lessons' | 'absences' | 'grades' | 'personal' | 'groups' | 'classinfo' | 'posts' | 'pins' | 'group_done'
export interface Row { id: string; owner: string | null; data: Record<string, unknown> }
export interface Profile {
  id: string
  username: string
  full_name: string
  is_admin: boolean
  must_change_pw: boolean
  settings: { reminderDays?: number; targets?: Record<string, number> }
}

export interface Backend {
  kind: 'supabase' | 'preview'
  list(t: Table): Promise<Row[]>
  subscribe(t: Table, onChange: () => void): () => void
  upsert(t: Table, id: string, data: Record<string, unknown>, owner?: string): Promise<void>
  remove(t: Table, id: string): Promise<void>
  signIn(username: string, password: string): Promise<string | null> // Fehlertext oder null
  signOut(): Promise<void>
  currentUserId(): Promise<string | null>
  onAuthChange(cb: () => void): () => void
  getProfile(id: string): Promise<Profile | null>
  listProfiles(): Promise<Profile[]>
  updateSettings(id: string, settings: Profile['settings']): Promise<void>
  changePassword(id: string, pw: string): Promise<string | null>
}

/** «Besar Djelili» → «besar.djelili», «Nicolas Füglister» → «nicolas.fueglister» */
export function toUsername(input: string): string {
  const s = input.trim().toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (s.includes('.') && !s.includes(' ')) return s.replace(/[^a-z0-9.-]/g, '')
  const parts = s.split(/\s+/).filter(Boolean)
  if (parts.length < 2) return s.replace(/[^a-z0-9.-]/g, '')
  return (parts[0] + '.' + parts.slice(1).join('')).replace(/[^a-z0-9.-]/g, '')
}
export const EMAIL_DOMAIN = 'classhub.example.com'
export const usernameToEmail = (u: string) => `${toUsername(u)}@${EMAIL_DOMAIN}`

/* ---------------- Supabase ---------------- */
function supabaseBackend(sb: SupabaseClient): Backend {
  const err = (e: { message?: string; code?: string } | null) => { if (e) throw Object.assign(new Error(e.message), { code: e.code }) }
  return {
    kind: 'supabase',
    async list(t) {
      const { data, error } = await sb.from(t).select('id, owner, data')
      err(error)
      return (data ?? []) as Row[]
    },
    subscribe(t, onChange) {
      const ch = sb.channel('ch-' + t + '-' + Math.random().toString(36).slice(2))
        .on('postgres_changes', { event: '*', schema: 'public', table: t }, () => onChange())
        .subscribe()
      return () => { sb.removeChannel(ch) }
    },
    async upsert(t, id, data, owner) {
      const row: Record<string, unknown> = { id, data, updated_at: new Date().toISOString() }
      if (owner) row.owner = owner
      const { error } = await sb.from(t).upsert(row)
      err(error)
    },
    async remove(t, id) {
      const { error } = await sb.from(t).delete().eq('id', id)
      err(error)
    },
    async signIn(username, password) {
      const { error } = await sb.auth.signInWithPassword({ email: usernameToEmail(username), password })
      return error ? 'Benutzername oder Passwort ist falsch.' : null
    },
    async signOut() { await sb.auth.signOut() },
    async currentUserId() { const { data } = await sb.auth.getSession(); return data.session?.user.id ?? null },
    onAuthChange(cb) { const { data } = sb.auth.onAuthStateChange(() => cb()); return () => data.subscription.unsubscribe() },
    async getProfile(id) {
      const { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle()
      return (data as Profile) ?? null
    },
    async listProfiles() {
      const { data } = await sb.from('profiles').select('*').order('full_name')
      return (data ?? []) as Profile[]
    },
    async updateSettings(id, settings) {
      const { error } = await sb.from('profiles').update({ settings }).eq('id', id)
      err(error)
    },
    async changePassword(id, pw) {
      const { error } = await sb.auth.updateUser({ password: pw })
      if (error) return error.message.includes('different') ? 'Das neue Passwort muss sich vom alten unterscheiden.' : 'Passwort konnte nicht geändert werden.'
      await sb.from('profiles').update({ must_change_pw: false }).eq('id', id)
      return null
    },
  }
}

/* ---------------- Vorschau ohne Server (nur zum Ausprobieren) ---------------- */
function previewBackend(): Backend {
  const tables = new Map<string, Map<string, Row>>()
  const subs = new Map<string, Set<() => void>>()
  const tab = (t: string) => { if (!tables.has(t)) tables.set(t, new Map()); return tables.get(t)! }
  const seed = typeof window === 'undefined' ? [] : ((window as unknown as { __CH_SEED?: { path: string; data: Record<string, unknown> }[] }).__CH_SEED ?? [])
  for (const o of seed) { const [t, id] = o.path.split('/'); tab(t).set(id, { id, owner: 'preview', data: o.data }) }
  const student = typeof location !== 'undefined' && location.search.includes('rolle=schueler')
  const me: Profile = { id: 'preview', username: student ? 'beril.alben' : 'besar.djelili', full_name: student ? 'Beril Alben' : 'Besar Djelili', is_admin: !student, must_change_pw: false, settings: {} }
  let signedIn = true
  const authSubs = new Set<() => void>()
  const emit = (t: string) => subs.get(t)?.forEach((f) => f())
  return {
    kind: 'preview',
    async list(t) { return [...tab(t).values()] },
    subscribe(t, cb) { if (!subs.has(t)) subs.set(t, new Set()); subs.get(t)!.add(cb); return () => subs.get(t)!.delete(cb) },
    async upsert(t, id, data, owner) { tab(t).set(id, { id, owner: owner ?? me.id, data: structuredClone(data) }); emit(t) },
    async remove(t, id) { tab(t).delete(id); emit(t) },
    async signIn() { signedIn = true; authSubs.forEach((f) => f()); return null },
    async signOut() { signedIn = false; authSubs.forEach((f) => f()) },
    async currentUserId() { return signedIn ? me.id : null },
    onAuthChange(cb) { authSubs.add(cb); return () => authSubs.delete(cb) },
    async getProfile() { return me },
    async listProfiles() { return [me, ...((typeof window !== 'undefined' && (window as unknown as { __CH_ACCOUNTS?: Profile[] }).__CH_ACCOUNTS) || [])] },
    async updateSettings(_id, s) { me.settings = s },
    async changePassword() { return null },
  }
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const backend: Backend = URL_ && KEY ? supabaseBackend(createClient(URL_, KEY)) : previewBackend()
export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
