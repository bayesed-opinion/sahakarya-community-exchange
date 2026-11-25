import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExchangeItem, { EXCHANGE_SELECT } from '../components/ExchangeItem'
import { Alert, Badge, Button, Card, Field, Input, MemberPicker, SampleBadge, Spinner, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATEGORIES, CONDITION_LABEL, MATERIAL_LABEL, MEMBER_TYPE_LABEL, MODE_LABEL, STATUS_LABEL } from '../lib/constants'
import { date, errMsg, num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Exchange, Listing, MaterialBatch, Request } from '../lib/types'
import { LISTING_SELECT } from './Home'

export default function ListingDetail() {
  const { id } = useParams()
  const { tr, lang, L } = useLang()
  const { profile, isStaff } = useAuth()
  const [l, setL] = useState<Listing | null | undefined>(undefined)
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [needs, setNeeds] = useState<Request[]>([])
  const [batch, setBatch] = useState<MaterialBatch | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [corner, setCorner] = useState({ open: false, receiver: '', amount: '' })

  const load = useCallback(async () => {
    const { data } = await supabase.from('listings').select(LISTING_SELECT).eq('id', id!).maybeSingle()
    const listing = data as Listing | null
    setL(listing)
    if (!listing) return
    const ex = await supabase.from('exchanges').select(EXCHANGE_SELECT).eq('listing_id', listing.id).order('created_at', { ascending: false })
    setExchanges((ex.data as Exchange[]) ?? [])
    const nd = await supabase.rpc('find_needs', { p_listing: listing.id })
    setNeeds((nd.data as Request[]) ?? [])
    if (listing.made_from_batch) {
      const b = await supabase.from('material_batches').select('*').eq('id', listing.made_from_batch).maybeSingle()
      setBatch(b.data as MaterialBatch | null)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (l === undefined) return <Spinner />
  if (l === null) return <Alert>{tr('Listing not found.', 'তালিকা পাওয়া যায়নি।')}</Alert>

  const isOwner = profile?.id === l.owner_id
  const canManage = isOwner || isStaff
  const myOpen = exchanges.find((x) => x.receiver_id === profile?.id && (x.status === 'requested' || x.status === 'accepted'))
  const makerShare = l.price - l.material_cost - l.platform_fee

  async function requestIt() {
    if (!profile || !l) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('exchanges').insert({
      listing_id: l.id,
      provider_id: l.owner_id,
      receiver_id: profile.id,
      exchange_type: l.kind === 'skill' ? 'service' : l.kind === 'product' ? 'product_sale' : l.mode,
      message: message.trim() || null,
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else {
      setSent(true)
      load()
    }
  }

  async function recordAtCorner() {
    if (!l || !corner.receiver) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('exchanges').insert({
      listing_id: l.id,
      provider_id: l.owner_id,
      receiver_id: corner.receiver,
      exchange_type: l.kind === 'skill' ? 'service' : l.kind === 'product' ? 'product_sale' : l.mode,
      amount_paid: corner.amount === '' ? 0 : Number(corner.amount),
      status: 'completed',
      message: tr('Recorded at Sahakarya Corner', 'সহকার্য কর্নারে নথিভুক্ত'),
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else {
      setCorner({ open: false, receiver: '', amount: '' })
      load()
    }
  }

  async function setStatus(status: 'available' | 'withdrawn') {
    if (!l) return
    const { error } = await supabase.from('listings').update({ status }).eq('id', l.id)
    if (error) setError(errMsg(error))
    else load()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="!p-0 overflow-hidden">
        {l.photo_url ? (
          <img src={l.photo_url} alt="" className="max-h-80 w-full object-cover" />
        ) : (
          <div className="flex h-40 items-center justify-center bg-stone-100 text-6xl">{l.kind === 'item' ? '📦' : l.kind === 'skill' ? '🛠️' : '♻️'}</div>
        )}
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-1">
            <Badge tone="green">{L(MODE_LABEL[l.mode])}</Badge>
            <Badge>{L(CATEGORIES[l.kind][l.category])}</Badge>
            {l.condition && <Badge tone="blue">{L(CONDITION_LABEL[l.condition])}</Badge>}
            {l.status !== 'available' && <Badge tone="red">{L(STATUS_LABEL[l.status])}</Badge>}
            {l.is_sample && <SampleBadge />}
          </div>
          <h1 className="mt-2 text-xl font-bold text-stone-900">{l.title}</h1>
          <div className="mt-1 text-2xl font-extrabold text-emerald-800">
            {l.mode === 'give' || l.price === 0 ? tr('Free', 'বিনামূল্যে') : rupees(l.price, lang)}
            {l.kind === 'skill' && l.price > 0 && <span className="text-sm font-normal text-stone-500"> {tr('/ job', '/ কাজ')}</span>}
            {l.replacement_value > l.price && (
              <span className="ml-2 text-sm font-normal text-stone-500">
                {l.kind === 'skill' ? tr('market rate', 'বাজার দর') : tr('new', 'নতুন')}: <span className="line-through">{rupees(l.replacement_value, lang)}</span>
              </span>
            )}
          </div>
          {l.description && <p className="mt-3 whitespace-pre-line text-stone-700">{l.description}</p>}
          <div className="mt-3 text-sm text-stone-600">
            {tr('By', 'দিয়েছেন')} <b>{l.owner?.full_name}</b>
            {l.owner?.verified && <span className="ml-1 text-emerald-700">✓ {tr('verified', 'যাচাইকৃত')}</span>}
            {l.owner && ` · ${L(MEMBER_TYPE_LABEL[l.owner.member_type])}`}
            {l.owner?.locality && ` · ${l.owner.locality}`}
            <span className="text-stone-400"> · {date(l.created_at, lang)}</span>
          </div>

          {l.kind === 'product' && l.price > 0 && (
            <div className="mt-4 rounded-xl bg-violet-50 p-3 text-sm">
              <div className="mb-2 font-semibold text-violet-900">{tr('Where your money goes', 'আপনার টাকা কোথায় যায়')}</div>
              <div className="flex h-3 overflow-hidden rounded-full bg-stone-200">
                <div className="bg-emerald-600" style={{ width: `${(makerShare / l.price) * 100}%` }} />
                <div className="bg-amber-400" style={{ width: `${(l.material_cost / l.price) * 100}%` }} />
                <div className="bg-stone-500" style={{ width: `${(l.platform_fee / l.price) * 100}%` }} />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                <div><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-600" />{tr('Maker', 'কারিগর')}: <b>{rupees(makerShare, lang)}</b></div>
                <div><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-400" />{tr('Material', 'উপকরণ')}: <b>{rupees(l.material_cost, lang)}</b></div>
                <div><span className="mr-1 inline-block h-2 w-2 rounded-full bg-stone-500" />{tr('Platform', 'প্ল্যাটফর্ম')}: <b>{rupees(l.platform_fee, lang)}</b></div>
              </div>
              {batch && (
                <div className="mt-2 text-xs text-violet-900">
                  ♻️ {tr('Made from', 'তৈরি')} {num(batch.weight_kg, lang, 1)} kg {tr('of donated', 'দান করা')} {L(MATERIAL_LABEL[batch.material_type])}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {error && <Alert>{error}</Alert>}

      {!isOwner && l.status === 'available' && profile && (
        <Card>
          {myOpen || sent ? (
            <Alert tone="green">
              {tr('Your request has been sent. You will see the contact number here once it is accepted. Track it in My activity.', 'আপনার অনুরোধ পাঠানো হয়েছে। গৃহীত হলে এখানে যোগাযোগ নম্বর দেখতে পাবেন। "আমার কাজ"-এ দেখুন।')}
            </Alert>
          ) : (
            <div className="space-y-3">
              <Field label={tr('Message (optional)', 'বার্তা (ঐচ্ছিক)')}>
                <TextArea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={tr('When can you hand it over?', 'কখন দিতে পারবেন?')} />
              </Field>
              <Button className="w-full" busy={busy} onClick={requestIt}>
                {l.kind === 'skill' ? tr('Request this service', 'এই পরিষেবা চাই') : l.kind === 'product' ? tr('Buy this', 'এটি কিনুন') : tr('I would like this', 'আমি এটি চাই')}
              </Button>
            </div>
          )}
        </Card>
      )}

      {canManage && (
        <Card>
          <div className="flex flex-wrap gap-2">
            <Link to={`/new?edit=${l.id}`} className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 ring-1 ring-stone-300">
              ✏️ {tr('Edit', 'সম্পাদনা')}
            </Link>
            {l.status === 'available' ? (
              <Button variant="danger" onClick={() => setStatus('withdrawn')}>
                {tr('Withdraw', 'প্রত্যাহার')}
              </Button>
            ) : (
              l.status !== 'reserved' && (
                <Button variant="secondary" onClick={() => setStatus('available')}>
                  {tr('Make available again', 'আবার উপলব্ধ করুন')}
                </Button>
              )
            )}
            {isStaff && l.status === 'available' && (
              <Button variant="accent" onClick={() => setCorner({ ...corner, open: !corner.open, amount: String(l.price) })}>
                🏪 {tr('Record hand-over at Corner', 'কর্নারে হস্তান্তর নথিভুক্ত')}
              </Button>
            )}
          </div>
          {corner.open && (
            <div className="mt-3 space-y-2 rounded-lg bg-amber-50 p-3">
              <Field label={tr('Received by', 'গ্রহণ করেছেন')}>
                <MemberPicker value={corner.receiver} onChange={(v) => setCorner({ ...corner, receiver: v })} />
              </Field>
              <Field label={tr('Amount paid ₹', 'প্রদত্ত ₹')}>
                <Input type="number" min="0" value={corner.amount} onChange={(e) => setCorner({ ...corner, amount: e.target.value })} />
              </Field>
              <Button busy={busy} disabled={!corner.receiver} onClick={recordAtCorner}>
                ✅ {tr('Record as completed', 'সম্পন্ন হিসেবে নথিভুক্ত')}
              </Button>
            </div>
          )}
        </Card>
      )}

      {canManage && needs.length > 0 && (
        <Card>
          <div className="mb-2 font-semibold text-stone-900">🙋 {tr('People who need something like this', 'যাঁদের এরকম কিছু দরকার')}</div>
          <ul className="space-y-1 text-sm">
            {needs.map((r) => (
              <li key={r.id}>
                <Link to={`/needs#${r.id}`} className="text-emerald-700 hover:underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {exchanges.length > 0 && (canManage || exchanges.some((x) => x.receiver_id === profile?.id)) && (
        <div className="space-y-2">
          <h2 className="font-bold text-stone-900">{tr('Requests & exchanges', 'অনুরোধ ও বিনিময়')}</h2>
          {exchanges.map((x) => (
            <ExchangeItem key={x.id} x={x} onChange={load} />
          ))}
        </div>
      )}
    </div>
  )
}
