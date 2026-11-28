import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ListingCard from '../components/ListingCard'
import { Alert, Badge, Button, Card, Empty, Field, Input, MemberPicker, PageTitle, SampleBadge, Select, Spinner, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATEGORIES, KIND_LABEL, STATUS_LABEL } from '../lib/constants'
import { date, errMsg, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Kind, Listing, Mode, Request } from '../lib/types'

const REQ_SELECT = '*, requester:profiles!requests_requester_id_fkey(id, full_name, member_type, verified, locality)'

function NewRequest({ onDone }: { onDone: () => void }) {
  const { tr, L } = useLang()
  const { profile, isStaff } = useAuth()
  const [f, setF] = useState({ kind: 'item' as Kind, category: '', title: '', description: '', max_budget: '', requester: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.from('requests').insert({
      requester_id: f.requester || profile!.id,
      kind: f.kind,
      category: f.category,
      title: f.title.trim(),
      description: f.description.trim() || null,
      max_budget: Number(f.max_budget) || 0,
      created_by: profile!.id,
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else onDone()
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-3">
        <div className="font-semibold text-stone-900">{tr('What do you need?', 'আপনার কী দরকার?')}</div>
        {isStaff && (
          <Field label={tr('Request on behalf of', 'কার পক্ষ থেকে')}>
            <MemberPicker value={f.requester} onChange={(v) => setF({ ...f, requester: v })} placeholder={tr('Myself', 'আমি নিজে')} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Type', 'ধরন')}>
            <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind, category: '' })}>
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <option key={k} value={k}>
                  {L(KIND_LABEL[k])}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tr('Category', 'বিভাগ')}>
            <Select required value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              <option value="">{tr('Choose…', 'বেছে নিন…')}</option>
              {Object.entries(CATEGORIES[f.kind]).map(([k, v]) => (
                <option key={k} value={k}>
                  {L(v)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label={tr('Title', 'শিরোনাম')}>
          <Input required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={tr('e.g. Need Class 11 Physics book', 'যেমন একাদশ শ্রেণির পদার্থবিদ্যা বই দরকার')} />
        </Field>
        <Field label={tr('Details', 'বিস্তারিত')}>
          <TextArea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
        <Field label={tr('Max you can pay ₹ (0 = looking for free)', 'সর্বোচ্চ কত দিতে পারবেন ₹ (০ = বিনামূল্যে খুঁজছি)')}>
          <Input type="number" min="0" value={f.max_budget} onChange={(e) => setF({ ...f, max_budget: e.target.value })} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" busy={busy} className="w-full">
          {tr('Post request', 'অনুরোধ পোস্ট করুন')}
        </Button>
      </form>
    </Card>
  )
}

function Offer({ r, onDone }: { r: Request; onDone: () => void }) {
  const { tr } = useLang()
  const { profile } = useAuth()
  const [mine, setMine] = useState<Listing[]>([])
  const [listingId, setListingId] = useState('')
  const [mode, setMode] = useState<Mode>(r.kind === 'skill' ? 'service' : 'give')
  const [amount, setAmount] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!profile) return
    supabase
      .from('listings')
      .select('*')
      .eq('owner_id', profile.id)
      .eq('kind', r.kind)
      .eq('status', 'available')
      .then(({ data }) => setMine((data as Listing[]) ?? []))
  }, [profile, r.kind])

  async function send() {
    setBusy(true)
    setError('')
    const base = { request_id: r.id, provider_id: profile!.id, receiver_id: r.requester_id, message: r.title }
    const row: Record<string, unknown> = listingId
      ? { ...base, listing_id: listingId, exchange_type: 'give' }
      : {
          ...base,
          exchange_type: r.kind === 'skill' ? 'service' : r.kind === 'product' ? 'product_sale' : mode,
          amount_paid: Number(amount) || 0,
          replacement_value: Number(newPrice) || 0,
        }
    const { error } = await supabase.from('exchanges').insert(row)
    setBusy(false)
    if (error) setError(errMsg(error))
    else onDone()
  }

  return (
    <div className="mt-3 space-y-2 rounded-lg bg-emerald-50 p-3">
      {mine.length > 0 && (
        <Field label={tr('Offer one of your listings', 'আপনার তালিকা থেকে দিন')}>
          <Select value={listingId} onChange={(e) => setListingId(e.target.value)}>
            <option value="">{tr('— Something not listed —', '— তালিকায় নেই এমন কিছু —')}</option>
            {mine.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {!listingId && (
        <div className="grid grid-cols-3 gap-2">
          {r.kind === 'item' && (
            <Field label={tr('How', 'কীভাবে')}>
              <Select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
                <option value="give">{tr('Give free', 'বিনামূল্যে')}</option>
                <option value="lend">{tr('Lend', 'ধার')}</option>
                <option value="sell">{tr('Sell', 'বিক্রি')}</option>
              </Select>
            </Field>
          )}
          {mode !== 'give' && (
            <Field label={tr('Price ₹', 'দাম ₹')}>
              <Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          )}
          <Field label={r.kind === 'skill' ? tr('Market rate ₹', 'বাজার দর ₹') : tr('New price ₹', 'নতুন দাম ₹')}>
            <Input type="number" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
          </Field>
        </div>
      )}
      {error && <Alert>{error}</Alert>}
      <Button busy={busy} onClick={send}>
        {tr('Send offer', 'প্রস্তাব পাঠান')}
      </Button>
    </div>
  )
}

function RequestCard({ r, onChange }: { r: Request; onChange: () => void }) {
  const { tr, lang, L } = useLang()
  const { profile, isStaff } = useAuth()
  const [matches, setMatches] = useState<Listing[] | null>(null)
  const [offering, setOffering] = useState(false)
  const [offered, setOffered] = useState(false)
  const mine = profile?.id === r.requester_id

  useEffect(() => {
    if ((mine || isStaff) && r.status === 'open')
      supabase.rpc('find_matches', { p_request: r.id }).then(async ({ data }) => {
        const ids = ((data as Listing[]) ?? []).map((l) => l.id)
        if (ids.length === 0) return setMatches([])
        const full = await supabase.from('listings').select('*, owner:profiles!listings_owner_id_fkey(id, full_name, member_type, verified, locality)').in('id', ids)
        setMatches((full.data as Listing[]) ?? [])
      })
  }, [mine, isStaff, r.id, r.status])

  async function close() {
    await supabase.from('requests').update({ status: 'closed' }).eq('id', r.id)
    onChange()
  }

  return (
    <Card>
      <div id={r.id} className="flex flex-wrap items-center gap-1">
        <Badge tone="blue">{L(KIND_LABEL[r.kind])}</Badge>
        <Badge>{L(CATEGORIES[r.kind][r.category])}</Badge>
        {r.status !== 'open' && <Badge tone="green">{L(STATUS_LABEL[r.status])}</Badge>}
        {r.is_sample && <SampleBadge />}
      </div>
      <div className="mt-1 font-semibold text-stone-900">{r.title}</div>
      {r.description && <div className="text-sm text-stone-600">{r.description}</div>}
      <div className="mt-1 text-xs text-stone-500">
        {r.requester?.full_name}
        {r.requester?.verified && ' ✓'}
        {r.requester?.locality && ` · ${r.requester.locality}`} · {date(r.created_at, lang)}
        {' · '}
        {r.max_budget > 0 ? `${tr('budget', 'বাজেট')} ${rupees(r.max_budget, lang)}` : tr('looking for free', 'বিনামূল্যে খুঁজছেন')}
      </div>

      {!mine && r.status === 'open' && profile && (
        <>
          {offered ? (
            <div className="mt-2"><Alert tone="green">{tr('Offer sent! Track it in My activity.', 'প্রস্তাব পাঠানো হয়েছে! "আমার কাজ"-এ দেখুন।')}</Alert></div>
          ) : (
            !offering && (
              <Button variant="secondary" className="mt-3" onClick={() => setOffering(true)}>
                🤝 {tr('I can help', 'আমি সাহায্য করতে পারি')}
              </Button>
            )
          )}
          {offering && !offered && (
            <Offer
              r={r}
              onDone={() => {
                setOffering(false)
                setOffered(true)
              }}
            />
          )}
        </>
      )}

      {matches && matches.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-semibold text-emerald-800">✨ {tr('Possible matches', 'সম্ভাব্য মিল')}</div>
          <div className="grid gap-2">
            {matches.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        </div>
      )}
      {mine && r.status === 'open' && (
        <button onClick={close} className="mt-3 text-xs text-stone-500 underline">
          {tr('Close this request', 'অনুরোধ বন্ধ করুন')}
        </button>
      )}
    </Card>
  )
}

export default function Needs() {
  const { tr } = useLang()
  const [params, setParams] = useSearchParams()
  const showForm = params.get('new') === '1'
  const [tab, setTab] = useState<'open' | 'mine'>('open')
  const { profile } = useAuth()
  const [rows, setRows] = useState<Request[] | null>(null)

  const load = useCallback(async () => {
    let q = supabase.from('requests').select(REQ_SELECT).order('created_at', { ascending: false }).limit(200)
    if (tab === 'open') q = q.eq('status', 'open')
    else if (profile) q = q.eq('requester_id', profile.id)
    const { data } = await q
    setRows((data as Request[]) ?? [])
  }, [tab, profile])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle
        title={tr('Community needs', 'সম্প্রদায়ের প্রয়োজন')}
        subtitle={tr('Post what you need. Help where you can.', 'যা দরকার জানান। যেখানে পারেন সাহায্য করুন।')}
        action={
          !showForm && (
            <Button onClick={() => setParams({ new: '1' })} className="!py-2">
              + {tr('Request', 'অনুরোধ')}
            </Button>
          )
        }
      />
      {showForm && (
        <div className="mb-4">
          <NewRequest
            onDone={() => {
              setParams({})
              setTab('mine')
              load()
            }}
          />
        </div>
      )}
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-stone-200/60 p-1">
        {(
          [
            ['open', tr('Open needs', 'খোলা প্রয়োজন')],
            ['mine', tr('My requests', 'আমার অনুরোধ')],
          ] as const
        ).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg py-2 text-sm font-semibold ${tab === k ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'}`}>
            {label}
          </button>
        ))}
      </div>
      {rows === null ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>
          {tr('No requests yet.', 'এখনও কোনো অনুরোধ নেই।')}{' '}
          <Link to="/needs?new=1" className="font-semibold text-emerald-700">
            {tr('Post one', 'একটি পোস্ট করুন')}
          </Link>
        </Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <RequestCard key={r.id} r={r} onChange={load} />
          ))}
        </div>
      )}
    </div>
  )
}
