import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Download, Trash2, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { toXlsx, type Row } from '../lib/export'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-6">
      <div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted mt-1 text-sm">{subtitle}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>.btn-primary]:max-sm:flex-1">{actions}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose(): void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea')?.focus(), 30)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-950/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`animate-fade flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl dark:bg-ink-900 sm:rounded-2xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-ink-800">
          <h2 className="text-base font-semibold">{title}</h2>
          <button className="btn-ghost !min-h-[36px] !px-2" onClick={onClose} aria-label="Schliessen"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 dark:border-ink-800 sm:pb-3">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-slate-400 dark:bg-ink-800 dark:text-slate-500">{icon}</div>
      <p className="font-medium">{title}</p>
      {text && <p className="muted mt-1 max-w-sm text-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stat({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: ReactNode; accent?: string }) {
  return (
    <div className="card p-4">
      <p className="muted text-xs font-medium">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums" style={accent ? { color: accent } : undefined}>{value}</p>
      {hint && <p className="muted mt-0.5 text-xs">{hint}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange(v: T): void; options: { id: NoInfer<T>; label: string }[] }) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-ink-800" role="tablist">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
          className={`min-h-[34px] rounded-lg px-3 text-sm font-medium transition ${value === o.id ? 'bg-white text-brand-700 shadow-sm dark:bg-ink-600 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Dot({ color }: { color: string }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
}

/** Löschen mit zweitem Klick zur Bestätigung (confirm() ist hier blockiert) */
export function DeleteButton({ onConfirm, label = 'Löschen' }: { onConfirm(): void; label?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (armed) { const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t) } }, [armed])
  return armed
    ? <button className="btn-danger" onClick={onConfirm}><Trash2 size={16} />Wirklich löschen?</button>
    : <button className="btn-ghost text-red-600 dark:text-red-400" onClick={() => setArmed(true)}><Trash2 size={16} />{label}</button>
}

export function ExportButtons({ filename, sheets, ics }: { filename: string; sheets: { name: string; rows: Row[] }[]; ics?: () => string }) {
  const { toast } = useStore()
  const download = (name: string, data: BlobPart, type: string) => {
    try {
      const url = URL.createObjectURL(new Blob([data], { type }))
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch { toast('Export nicht möglich', 'err') }
  }
  return (
    <>
      <button className="btn-outline" onClick={() => download(filename + '.xlsx', toXlsx(sheets), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}><Download size={16} />Excel</button>
      {ics && <button className="btn-outline" onClick={() => download(filename + '.ics', ics(), 'text/calendar')}><Download size={16} />Kalender (.ics)</button>}
    </>
  )
}

export function ReadOnlyNote({ text = 'Nur Administratoren können hier Änderungen vornehmen.' }: { text?: string }) {
  return <p className="muted rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-ink-800">{text}</p>
}

/** Rotes Logo im hellen Modus, dunkles Logo im Dark Mode (`variant="dark"` erzwingt das dunkle) */
export function Logo({ className = 'h-10 w-10', variant }: { className?: string; variant?: 'dark' }) {
  const base = import.meta.env.BASE_URL
  const cls = `shrink-0 rounded-[22%] ${className}`
  if (variant === 'dark') return <img src={`${base}logo-dark-lg.png`} alt="ClassHub" className={cls} draggable={false} />
  return <>
    <img src={`${base}logo.png`} alt="ClassHub" className={`${cls} dark:hidden`} draggable={false} />
    <img src={`${base}logo-dark.png`} alt="ClassHub" className={`${cls} hidden dark:block`} draggable={false} />
  </>
}

/** Text auf `words` Wörter kürzen, mit klickbarem «mehr» / «weniger» */
export function Clamp({ text, words = 10, className = '' }: { text?: string; words?: number; className?: string }) {
  const [open, setOpen] = useState(false)
  const t = (text || '').trim()
  if (!t) return null
  const parts = t.split(/\s+/)
  if (parts.length <= words) return <span className={className}>{t}</span>
  const toggle = (e: React.SyntheticEvent) => { e.stopPropagation(); e.preventDefault(); setOpen(!open) }
  return (
    <span className={className}>
      {open ? t : parts.slice(0, words).join(' ') + ' …'}{' '}
      <span role="button" tabIndex={0} aria-expanded={open} onClick={toggle} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggle(e)}
        className="cursor-pointer whitespace-nowrap font-medium text-brand-600 hover:underline dark:text-brand-300">{open ? 'weniger' : 'mehr'}</span>
    </span>
  )
}
/** «PH Zürich, Gebäude LAC, 6. Stock» → «PH Zürich» */
export const shortRoom = (r?: string) => (r || '').split(/[,(]/)[0].trim()
