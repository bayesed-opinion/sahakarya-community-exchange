import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, Badge, Button, Card, Field, Input, MemberPicker, PageTitle, SampleBadge, Select, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { MEMBER_TYPE_LABEL } from '../lib/constants'
import { date, downloadCsv, errMsg, num } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { ExchangeType, MemberType, Profile, Role, SevaHours } from '../lib/types'
import { SEVA_SELECT } from './Seva'

type Tab = 'members' | 'add' | 'corner' | 'seva' | 'export'

function Members() {
  const { tr, lang, L } = useLang()
  const { isAdmin } = useAuth()
  const [rows, setRows] = useState<Profile[] | null>(null)
  const [phones, setPhones] = useState<Record<string, string>>({})
  const [q, setQ] = useState('')
  const [onlyUnverified, setOnlyUnverified] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('profile_contacts').select('profile_id, phone'),
    ])
    setRows((p.data as Profile[]) ?? [])
    setPhones(Object.fromEntries(((c.data as { profile_id: string; phone: string }[]) ?? []).map((x) => [x.profile_id, x.phone])))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function patch(id: string, p: Partial<Profile>) {
    setError('')
    const { error } = await supabase.from('profiles').update(p).eq('id', id)
    if (error) setError(errMsg(error))
    else load()
  }

  if (!rows) return <Spinner />
  const s = q.trim().toLowerCase()
  const shown = rows.filter(
    (m) =>
      (!onlyUnverified || !m.verified) &&
      (!s || m.full_name.toLowerCase().includes(s) || (m.college_id_no ?? '').toLowerCase().includes(s) || (phones[m.id] ?? '').includes(s) || (m.locality ?? '').toLowerCase().includes(s)),
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input className="!w-auto flex-1" placeholder={tr('Search name, ID, phone, locality…', 'নাম, আইডি, ফোন, এলাকা খুঁজুন…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-emerald-700" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} />
          {tr('Unverified only', 'শুধু অযাচাইকৃত')}
        </label>
      </div>
      <div className="text-sm text-stone-600">
        {num(shown.length, lang)} / {num(rows.length, lang)} {tr('members', 'সদস্য')}
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="space-y-2">
        {shown.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3 ring-1 ring-stone-200">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1 font-semibold text-stone-900">
                {m.full_name}
                {m.role !== 'member' && <Badge tone="violet">{m.role}</Badge>}
                {!m.user_id && <Badge tone="amber">{tr('assisted', 'সহায়তাপ্রাপ্ত')}</Badge>}
                {m.is_sample && <SampleBadge />}
              </div>
              <div className="text-xs text-stone-500">
                {L(MEMBER_TYPE_LABEL[m.member_type])}
                {m.college_id_no && ` · ${m.college_id_no}`}
                {m.locality && ` · ${m.locality}`}
                {phones[m.id] && ` · 📞 ${phones[m.id]}`} · {date(m.created_at, lang)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && m.user_id && (
                <Select className="!w-auto !py-1.5 text-sm" value={m.role} onChange={(e) => patch(m.id, { role: e.target.value as Role })}>
                  <option value="member">{tr('Member', 'সদস্য')}</option>
                  <option value="volunteer">{tr('Volunteer', 'স্বেচ্ছাসেবক')}</option>
                  <option value="admin">{tr('Admin', 'অ্যাডমিন')}</option>
                </Select>
              )}
              <Button variant={m.verified ? 'secondary' : 'primary'} className="!px-3 !py-1.5" onClick={() => patch(m.id, { verified: !m.verified })}>
                {m.verified ? `✓ ${tr('Verified', 'যাচাইকৃত')}` : tr('Verify', 'যাচাই করুন')}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AddMember() {
  const { tr, L } = useLang()
  const { profile } = useAuth()
  const blank = { full_name: '', member_type: 'resident' as MemberType, locality: '', college_id_no: '', phone: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setOk('')
    if (f.phone && !/^\d{10}$/.test(f.phone)) return setError(tr('Phone number must be 10 digits.', 'ফোন নম্বর ১০ সংখ্যার হতে হবে।'))
    setBusy(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          full_name: f.full_name.trim(),
          member_type: f.member_type,
          locality: f.locality.trim() || null,
          college_id_no: f.college_id_no.trim() || null,
          verified: true,
          added_by: profile!.id,
        })
        .select('id')
        .single()
      if (error) throw error
      if (f.phone) {
        const c = await supabase.from('profile_contacts').insert({ profile_id: data.id, phone: f.phone })
        if (c.error) throw c.error
      }
      setOk(`${f.full_name} ${tr('added.', 'যোগ করা হয়েছে।')}`)
      setF(blank)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <p className="mb-3 text-sm text-stone-600">
        {tr(
          'For people without a smartphone or email. A volunteer adds them and then lists, requests and records exchanges on their behalf.',
          'যাঁদের স্মার্টফোন বা ইমেল নেই তাঁদের জন্য। স্বেচ্ছাসেবক তাঁদের যোগ করে তাঁদের হয়ে তালিকা, অনুরোধ ও বিনিময় নথিভুক্ত করেন।',
        )}
      </p>
      <form onSubmit={submit} className="space-y-3">
        <Field label={tr('Full name', 'পুরো নাম')}>
          <Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Type', 'ধরন')}>
            <Select value={f.member_type} onChange={(e) => setF({ ...f, member_type: e.target.value as MemberType })}>
              {Object.entries(MEMBER_TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {L(v)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tr('Phone (10 digits)', 'ফোন (১০ সংখ্যা)')}>
            <Input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
          <Field label={tr('Locality', 'এলাকা')}>
            <Input value={f.locality} onChange={(e) => setF({ ...f, locality: e.target.value })} />
          </Field>
          <Field label={tr('College ID (if any)', 'কলেজ আইডি (যদি থাকে)')}>
            <Input value={f.college_id_no} onChange={(e) => setF({ ...f, college_id_no: e.target.value })} />
          </Field>
        </div>
        {error && <Alert>{error}</Alert>}
        {ok && <Alert tone="green">{ok}</Alert>}
        <Button type="submit" busy={busy} className="w-full">
          {tr('Add member', 'সদস্য যোগ করুন')}
        </Button>
      </form>
    </Card>
  )
}

function CornerLog() {
  const { tr } = useLang()
  const blank = { provider: '', receiver: '', type: 'give' as ExchangeType, what: '', amount: '', newPrice: '', weight: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setOk(false)
    if (f.provider === f.receiver) return setError(tr('Giver and receiver must be different people.', 'দাতা ও গ্রহীতা আলাদা হতে হবে।'))
    setBusy(true)
    const { error } = await supabase.from('exchanges').insert({
      provider_id: f.provider,
      receiver_id: f.receiver,
      exchange_type: f.type,
      message: f.what.trim(),
      amount_paid: f.type === 'give' ? 0 : Number(f.amount) || 0,
      replacement_value: Number(f.newPrice) || 0,
      weight_kg: Number(f.weight) || 0,
      status: 'completed',
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else {
      setOk(true)
      setF(blank)
    }
  }

  return (
    <Card>
      <p className="mb-3 text-sm text-stone-600">
        {tr(
          'Record an exchange that happened in person at the Sahakarya Corner without a listing in the app.',
          'অ্যাপে তালিকা ছাড়াই সহকার্য কর্নারে সরাসরি হওয়া বিনিময় নথিভুক্ত করুন।',
        )}
      </p>
      <form onSubmit={submit} className="space-y-3">
        <Field label={tr('Given by', 'দিয়েছেন')}>
          <MemberPicker value={f.provider} onChange={(v) => setF({ ...f, provider: v })} />
        </Field>
        <Field label={tr('Received by', 'নিয়েছেন')}>
          <MemberPicker value={f.receiver} onChange={(v) => setF({ ...f, receiver: v })} />
        </Field>
        <Field label={tr('What was exchanged?', 'কী বিনিময় হয়েছে?')}>
          <Input required value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} placeholder={tr('e.g. 3 Class 12 textbooks', 'যেমন দ্বাদশ শ্রেণির ৩টি বই')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Type', 'ধরন')}>
            <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as ExchangeType })}>
              <option value="give">{tr('Gift (free)', 'উপহার (বিনামূল্যে)')}</option>
              <option value="lend">{tr('Loan', 'ধার')}</option>
              <option value="sell">{tr('Sale (second-hand)', 'বিক্রি (পুরোনো)')}</option>
              <option value="service">{tr('Skill / service', 'দক্ষতা / পরিষেবা')}</option>
              <option value="product_sale">{tr('Remade product sale', 'পুনর্নির্মিত পণ্য বিক্রি')}</option>
            </Select>
          </Field>
          {f.type !== 'give' && (
            <Field label={tr('Amount paid ₹', 'প্রদত্ত ₹')}>
              <Input type="number" min="0" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
            </Field>
          )}
          <Field label={f.type === 'service' ? tr('Market rate ₹', 'বাজার দর ₹') : tr('Price if new ₹', 'নতুন দাম ₹')}>
            <Input type="number" min="0" value={f.newPrice} onChange={(e) => setF({ ...f, newPrice: e.target.value })} />
          </Field>
          {f.type !== 'service' && (
            <Field label={tr('Weight kg', 'ওজন কেজি')}>
              <Input type="number" min="0" step="0.1" value={f.weight} onChange={(e) => setF({ ...f, weight: e.target.value })} />
            </Field>
          )}
        </div>
        {error && <Alert>{error}</Alert>}
        {ok && <Alert tone="green">{tr('Recorded in the ledger.', 'হিসাবে নথিভুক্ত হয়েছে।')}</Alert>}
        <Button type="submit" busy={busy} disabled={!f.provider || !f.receiver} className="w-full">
          ✅ {tr('Record completed exchange', 'সম্পন্ন বিনিময় নথিভুক্ত করুন')}
        </Button>
      </form>
    </Card>
  )
}

function SevaApprovals() {
  const { tr, lang } = useLang()
  const { isAdmin } = useAuth()
  const [rows, setRows] = useState<SevaHours[] | null>(null)
  const load = useCallback(async () => {
    const { data } = await supabase.from('seva_hours').select(SEVA_SELECT).eq('approved', false).order('served_on')
    setRows((data as SevaHours[]) ?? [])
  }, [])
  useEffect(() => {
    load()
  }, [load])

  if (!isAdmin) return <Alert tone="amber">{tr('Only admins can approve seva hours.', 'শুধু অ্যাডমিন সেবা ঘণ্টা অনুমোদন করতে পারেন।')}</Alert>
  if (!rows) return <Spinner />
  if (rows.length === 0) return <Alert tone="green">{tr('Nothing pending.', 'কিছু অপেক্ষমাণ নেই।')}</Alert>
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-white p-3 ring-1 ring-stone-200">
          <div className="min-w-0 text-sm">
            <div className="font-medium">{r.activity}</div>
            <div className="text-xs text-stone-500">
              {r.volunteer?.full_name} · {date(r.served_on, lang)} · <b>{num(r.hours, lang, 1)} {tr('h', 'ঘ')}</b>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              className="!px-3 !py-1.5"
              onClick={async () => {
                await supabase.from('seva_hours').update({ approved: true }).eq('id', r.id)
                load()
              }}
            >
              {tr('Approve', 'অনুমোদন')}
            </Button>
            <Button
              variant="danger"
              className="!px-3 !py-1.5"
              onClick={async () => {
                await supabase.from('seva_hours').delete().eq('id', r.id)
                load()
              }}
            >
              ✕
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

function Export() {
  const { tr } = useLang()
  const [busy, setBusy] = useState('')
  const stamp = new Date().toISOString().slice(0, 10)

  async function run(name: string, fn: () => Promise<Record<string, unknown>[]>) {
    setBusy(name)
    try {
      downloadCsv(`sahakarya-${name}-${stamp}.csv`, await fn())
    } finally {
      setBusy('')
    }
  }

  const flat = (rows: Record<string, unknown>[] | null) =>
    (rows ?? []).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && typeof v === 'object' && 'full_name' in (v as object) ? (v as { full_name: string }).full_name : v])))

  const exports: [string, string, () => Promise<Record<string, unknown>[]>][] = [
    ['members', tr('Members (no phone numbers)', 'সদস্য (ফোন নম্বর ছাড়া)'), async () => (await supabase.from('profiles').select('id, full_name, member_type, locality, college_id_no, role, verified, is_sample, created_at')).data ?? []],
    ['listings', tr('Listings', 'তালিকা'), async () => flat((await supabase.from('listings').select('*, owner:profiles!listings_owner_id_fkey(full_name)')).data)],
    ['requests', tr('Requests', 'অনুরোধ'), async () => flat((await supabase.from('requests').select('*, requester:profiles!requests_requester_id_fkey(full_name)')).data)],
    [
      'exchanges',
      tr('Exchange ledger', 'বিনিময়ের খাতা'),
      async () =>
        flat(
          (
            await supabase
              .from('exchanges')
              .select('*, listing:listings(title), provider:profiles!exchanges_provider_id_fkey(full_name), receiver:profiles!exchanges_receiver_id_fkey(full_name)')
          ).data,
        ).map((r) => ({ ...r, listing: (r.listing as { title?: string } | null)?.title ?? '', saving: Math.max(0, Number(r.replacement_value) - Number(r.amount_paid)) })),
    ],
    ['material', tr('Waste-to-wealth batches', 'বর্জ্য থেকে সম্পদ ব্যাচ'), async () => flat((await supabase.from('material_batches').select('*, donor:profiles!material_batches_donor_id_fkey(full_name), maker:profiles!material_batches_maker_id_fkey(full_name)')).data)],
    ['seva', tr('Seva hours', 'সেবা ঘণ্টা'), async () => flat((await supabase.from('seva_hours').select(SEVA_SELECT)).data)],
    [
      'impact-summary',
      tr('Impact summary (excludes samples)', 'প্রভাবের সারাংশ (নমুনা বাদে)'),
      async () => {
        const { data } = await supabase.rpc('impact_stats', { include_samples: false })
        const out: Record<string, unknown>[] = []
        const walk = (o: Record<string, unknown>, prefix = '') =>
          Object.entries(o).forEach(([k, v]) => (v && typeof v === 'object' ? walk(v as Record<string, unknown>, `${prefix}${k}.`) : out.push({ metric: prefix + k, value: v })))
        walk((data ?? {}) as Record<string, unknown>)
        return out
      },
    ],
  ]

  return (
    <Card>
      <p className="mb-3 text-sm text-stone-600">
        {tr('Download records as spreadsheets (open in Excel / Google Sheets) for the proof-of-concept report.', 'প্রমাণপত্র প্রতিবেদনের জন্য তথ্য স্প্রেডশিট হিসেবে ডাউনলোড করুন (Excel / Google Sheets-এ খুলুন)।')}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {exports.map(([key, label, fn]) => (
          <Button key={key} variant="secondary" busy={busy === key} onClick={() => run(key, fn)}>
            ⬇️ {label}
          </Button>
        ))}
      </div>
    </Card>
  )
}

export default function Admin() {
  const { tr } = useLang()
  const { isStaff } = useAuth()
  const [tab, setTab] = useState<Tab>('members')
  if (!isStaff) return <Navigate to="/home" replace />

  const tabs: [Tab, string][] = [
    ['members', tr('Members', 'সদস্য')],
    ['add', tr('Add member', 'সদস্য যোগ')],
    ['corner', tr('Corner log', 'কর্নার খাতা')],
    ['seva', tr('Seva approvals', 'সেবা অনুমোদন')],
    ['export', tr('Export', 'ডাউনলোড')],
  ]

  return (
    <div>
      <PageTitle title={tr('Volunteer & admin desk', 'স্বেচ্ছাসেবক ও অ্যাডমিন ডেস্ক')} />
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-stone-200/60 p-1">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${tab === k ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'members' && <Members />}
      {tab === 'add' && <AddMember />}
      {tab === 'corner' && <CornerLog />}
      {tab === 'seva' && <SevaApprovals />}
      {tab === 'export' && <Export />}
    </div>
  )
}
