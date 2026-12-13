import * as XLSX from 'xlsx'

export type Row = Record<string, string | number>

export function toXlsx(sheets: { name: string; rows: Row[] }[]): Uint8Array {
  const wb = XLSX.utils.book_new()
  for (const s of sheets) {
    const ws = XLSX.utils.json_to_sheet(s.rows.length ? s.rows : [{ Hinweis: 'Keine Einträge' }])
    const keys = Object.keys(s.rows[0] ?? { Hinweis: '' })
    ws['!cols'] = keys.map((k) => ({ wch: Math.min(40, Math.max(k.length, ...s.rows.map((r) => String(r[k] ?? '').length)) + 2) }))
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31))
  }
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer)
}

export function toTSV(rows: Row[]): string {
  if (!rows.length) return ''
  const keys = Object.keys(rows[0])
  const clean = (v: unknown) => String(v ?? '').replace(/[\t\n]/g, ' ')
  return [keys.join('\t'), ...rows.map((r) => keys.map((k) => clean(r[k])).join('\t'))].join('\n')
}

/** iCalendar-Datei (Zeitzone Europe/Zurich) */
export function toICS(items: { uid: string; title: string; date: string; endDate?: string; start?: string; end?: string; location?: string; description?: string }[]): string {
  const esc = (s = '') => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
  const d = (iso: string) => iso.replace(/-/g, '')
  const t = (hm: string) => hm.replace(':', '') + '00'
  const next = (iso: string) => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10) }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//THS 1c ClassHub//DE', 'CALSCALE:GREGORIAN']
  for (const i of items) {
    lines.push('BEGIN:VEVENT', `UID:${i.uid}@classhub-ths1c`, `SUMMARY:${esc(i.title)}`)
    if (i.start) {
      lines.push(`DTSTART;TZID=Europe/Zurich:${d(i.date)}T${t(i.start)}`)
      lines.push(`DTEND;TZID=Europe/Zurich:${d(i.endDate || i.date)}T${t(i.end || i.start)}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d(i.date)}`, `DTEND;VALUE=DATE:${d(next(i.endDate || i.date))}`)
    }
    if (i.location) lines.push(`LOCATION:${esc(i.location)}`)
    if (i.description) lines.push(`DESCRIPTION:${esc(i.description)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
