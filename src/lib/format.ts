import type { Lang } from './i18n'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function num(n: number | string | null | undefined, lang: Lang, digits = 0): string {
  const v = Number(n ?? 0)
  const s = v.toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
  return lang === 'bn' ? s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : s
}

export function rupees(n: number | string | null | undefined, lang: Lang): string {
  return '₹' + num(n, lang)
}

export function date(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Download rows as a CSV file (opens fine in Excel; BOM keeps Bengali text intact). */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) rows = [{ note: 'no records' }]
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return ''
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

export function errMsg(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}
