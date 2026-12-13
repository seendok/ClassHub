import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { backend, newId, type Profile, type Table } from './backend'

type Status = 'loading' | 'login' | 'ready'
interface Ctx {
  status: Status
  uid: string | null
  me: Profile | null
  isAdmin: boolean // Admin-Rechte UND Admin-Ansicht eingeschaltet
  realAdmin: boolean // hat Admin-Rechte (unabhängig von der Ansicht)
  adminMode: boolean
  setAdminMode(v: boolean): void
  preview: boolean
  toast(msg: string, kind?: 'ok' | 'err'): void
  reloadProfile(): Promise<void>
  signOut(): Promise<void>
}
const StoreCtx = createContext<Ctx>(null as unknown as Ctx)
export const useStore = () => useContext(StoreCtx)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [uid, setUid] = useState<string | null>(null)
  const [me, setMe] = useState<Profile | null>(null)
  const [adminMode, setAdminModeState] = useState(() => { try { return localStorage.getItem('ch-admin-mode') === '1' } catch { return false } })
  const setAdminMode = useCallback((v: boolean) => { setAdminModeState(v); try { localStorage.setItem('ch-admin-mode', v ? '1' : '0') } catch { /* */ } }, [])
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: string }[]>([])

  const toast = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const load = useCallback(async () => {
    const id = await backend.currentUserId()
    setUid(id)
    if (!id) { setMe(null); setStatus('login'); return }
    setMe(await backend.getProfile(id))
    setStatus('ready')
  }, [])

  useEffect(() => { load(); return backend.onAuthChange(() => { load() }) }, [load])

  const value = useMemo<Ctx>(() => ({
    status, uid, me, realAdmin: !!me?.is_admin, adminMode, setAdminMode,
    isAdmin: !!me?.is_admin && adminMode, preview: backend.kind === 'preview', toast,
    reloadProfile: load, signOut: () => { setAdminMode(false); return backend.signOut() },
  }), [status, uid, me, toast, load, adminMode, setAdminMode])

  return (
    <StoreCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 right-4 z-[80] flex flex-col items-center gap-2 md:bottom-4 md:left-auto md:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-fade rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${t.kind === 'err' ? 'bg-red-600' : 'bg-ink-800 ring-1 ring-white/10 dark:bg-ink-700'}`}>{t.msg}</div>
        ))}
      </div>
    </StoreCtx.Provider>
  )
}

/** Lädt eine Tabelle und hält sie aktuell. Jede Zeile wird zu {...data, id, owner}. */
export function useCol<T extends { id: string }>(table: Table | null) {
  const { uid } = useStore()
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!table || !uid) { setItems([]); return }
    let alive = true
    const fetch = () => backend.list(table)
      .then((rows) => { if (alive) { setItems(rows.map((r) => ({ ...r.data, id: r.id, owner: r.owner }) as unknown as T)); setFailed(false) } })
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false))
    fetch()
    const unsub = backend.subscribe(table, fetch)
    const onFocus = () => document.visibilityState === 'visible' && fetch()
    document.addEventListener('visibilitychange', onFocus)
    const refresh = (e: Event) => (e as CustomEvent).detail === table && fetch()
    window.addEventListener('ch-refresh', refresh)
    return () => { alive = false; unsub(); document.removeEventListener('visibilitychange', onFocus); window.removeEventListener('ch-refresh', refresh) }
  }, [table, uid])
  return { items, loading, failed }
}

export function useWriter() {
  const { toast } = useStore()
  const fail = (e: unknown) => {
    const m = String((e as Error)?.message || '')
    toast(m.includes('row-level security') || m.includes('permission') ? 'Keine Berechtigung für diese Änderung.' : 'Speichern fehlgeschlagen. Bitte erneut versuchen.', 'err')
    return false
  }
  const refresh = (t: Table) => window.dispatchEvent(new CustomEvent('ch-refresh', { detail: t }))
  const save = useCallback(async (table: Table, item: { id?: string; owner?: unknown } & Record<string, unknown>, msg = 'Gespeichert', owner?: string) => {
    const { id, owner: _o, ...rest } = item
    try {
      await backend.upsert(table, id || newId(), JSON.parse(JSON.stringify(rest)), owner)
      refresh(table); if (msg) toast(msg); return true
    } catch (e) { return fail(e) }
  }, [toast]) // eslint-disable-line
  const remove = useCallback(async (table: Table, id: string, msg = 'Gelöscht') => {
    try { await backend.remove(table, id); refresh(table); if (msg) toast(msg); return true } catch (e) { return fail(e) }
  }, [toast]) // eslint-disable-line
  return { save, remove }
}
