import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { useLang } from '../lib/i18n'
import { compressImage, supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'accent'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-emerald-700/50',
  accent: 'bg-amber-500 text-stone-900 hover:bg-amber-400 disabled:bg-amber-500/50',
  secondary: 'bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50 disabled:opacity-50',
  danger: 'bg-white text-red-700 ring-1 ring-red-300 hover:bg-red-50 disabled:opacity-50',
  ghost: 'text-emerald-800 hover:bg-emerald-50 disabled:opacity-50',
}

export function Button({
  variant = 'primary',
  className = '',
  busy,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${VARIANT[variant]} ${className}`}
    >
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200 ${className}`}>{children}</div>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ''}`} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} ${props.className ?? ''}`} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputCls} ${props.className ?? ''}`} />
}

export function Badge({ children, tone = 'stone' }: { children: ReactNode; tone?: 'stone' | 'green' | 'amber' | 'blue' | 'red' | 'violet' }) {
  const tones = {
    stone: 'bg-stone-100 text-stone-700',
    green: 'bg-emerald-100 text-emerald-800',
    amber: 'bg-amber-100 text-amber-900',
    blue: 'bg-sky-100 text-sky-800',
    red: 'bg-red-100 text-red-800',
    violet: 'bg-violet-100 text-violet-800',
  }
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-700 border-t-transparent" />
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border-2 border-dashed border-stone-200 p-8 text-center text-stone-500">{children}</div>
}

export function Alert({ children, tone = 'red' }: { children: ReactNode; tone?: 'red' | 'green' | 'amber' }) {
  const tones = {
    red: 'bg-red-50 text-red-800 ring-red-200',
    green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    amber: 'bg-amber-50 text-amber-900 ring-amber-200',
  }
  return <div className={`rounded-lg px-3 py-2 text-sm ring-1 ${tones[tone]}`}>{children}</div>
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-stone-900">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-stone-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function SampleBadge() {
  const { tr } = useLang()
  return <Badge tone="violet">{tr('Sample', 'নমুনা')}</Badge>
}

/** Photo picker with preview; compresses before handing the file back. */
export function PhotoInput({ value, onChange }: { value: File | null; onChange: (f: File | null) => void }) {
  const { tr } = useLang()
  const [preview, setPreview] = useState<string | null>(null)
  useEffect(() => {
    if (!value) return setPreview(null)
    const u = URL.createObjectURL(value)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [value])
  return (
    <div className="flex items-center gap-3">
      {preview ? (
        <img src={preview} alt="" className="h-20 w-20 rounded-lg object-cover ring-1 ring-stone-200" />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-stone-100 text-2xl text-stone-400">📷</div>
      )}
      <div className="flex flex-col gap-1">
        <label className="cursor-pointer rounded-lg bg-white px-3 py-2 text-sm font-semibold text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50">
          {value ? tr('Change photo', 'ছবি বদলান') : tr('Add photo', 'ছবি যোগ করুন')}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) onChange(await compressImage(f))
            }}
          />
        </label>
        {value && (
          <button type="button" className="text-left text-xs text-red-700" onClick={() => onChange(null)}>
            {tr('Remove', 'সরান')}
          </button>
        )}
      </div>
    </div>
  )
}

/** Volunteers use this to act on behalf of an assisted member. */
export function MemberPicker({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (id: string) => void
  placeholder?: string
}) {
  const { tr } = useLang()
  const [members, setMembers] = useState<Pick<Profile, 'id' | 'full_name' | 'locality' | 'college_id_no'>[]>([])
  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name, locality, college_id_no')
      .order('full_name')
      .then(({ data }) => setMembers(data ?? []))
  }, [])
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder ?? tr('Select member', 'সদস্য বেছে নিন')}</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>
          {m.full_name}
          {m.locality ? ` · ${m.locality}` : ''}
          {m.college_id_no ? ` · ${m.college_id_no}` : ''}
        </option>
      ))}
    </Select>
  )
}

export function Stat({ value, label, sub, tone = 'emerald' }: { value: string; label: string; sub?: string; tone?: 'emerald' | 'amber' | 'sky' | 'violet' | 'rose' }) {
  const tones = {
    emerald: 'text-emerald-800',
    amber: 'text-amber-700',
    sky: 'text-sky-800',
    violet: 'text-violet-800',
    rose: 'text-rose-800',
  }
  return (
    <Card className="!p-3">
      <div className={`text-2xl font-bold tabular-nums ${tones[tone]}`}>{value}</div>
      <div className="text-sm font-medium text-stone-700">{label}</div>
      {sub && <div className="text-xs text-stone-500">{sub}</div>}
    </Card>
  )
}
