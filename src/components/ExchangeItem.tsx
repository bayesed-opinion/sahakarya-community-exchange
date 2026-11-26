import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { STATUS_LABEL } from '../lib/constants'
import { date, errMsg, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Exchange, ExchangeStatus } from '../lib/types'
import { Alert, Badge, Button, Field, Input, SampleBadge } from './ui'

export const EXCHANGE_SELECT =
  '*, listing:listings(id, title, kind, photo_url), request:requests(id, title), provider:profiles!exchanges_provider_id_fkey(id, full_name), receiver:profiles!exchanges_receiver_id_fkey(id, full_name)'

const TYPE_LABEL = {
  give: { en: 'Gift', bn: 'উপহার' },
  lend: { en: 'Loan', bn: 'ধার' },
  sell: { en: 'Sale', bn: 'বিক্রি' },
  service: { en: 'Service', bn: 'পরিষেবা' },
  product_sale: { en: 'Product sale', bn: 'পণ্য বিক্রি' },
}

const STATUS_TONE: Record<ExchangeStatus, 'amber' | 'blue' | 'green' | 'red' | 'stone'> = {
  requested: 'amber',
  accepted: 'blue',
  completed: 'green',
  declined: 'red',
  cancelled: 'stone',
}

function Contact({ profileId }: { profileId: string }) {
  const { tr } = useLang()
  const [phone, setPhone] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    supabase
      .from('profile_contacts')
      .select('phone')
      .eq('profile_id', profileId)
      .maybeSingle()
      .then(({ data }) => setPhone(data?.phone ?? null))
  }, [profileId])
  if (phone === undefined) return null
  if (!phone) return <span className="text-xs text-stone-500">{tr('No phone number. Meet at the Sahakarya Corner.', 'ফোন নম্বর নেই। সহকার্য কর্নারে দেখা করুন।')}</span>
  return (
    <span className="flex flex-wrap gap-2 text-sm">
      <a href={`tel:+91${phone}`} className="font-semibold text-emerald-700">
        📞 {phone}
      </a>
      <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="font-semibold text-emerald-700">
        WhatsApp
      </a>
    </span>
  )
}

export default function ExchangeItem({ x, onChange }: { x: Exchange; onChange: () => void }) {
  const { tr, lang, L } = useLang()
  const { profile, isStaff } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [completing, setCompleting] = useState(false)
  const [vals, setVals] = useState({ amount_paid: String(x.amount_paid), replacement_value: String(x.replacement_value), weight_kg: String(x.weight_kg) })

  const me = profile?.id
  const iAmProvider = me === x.provider_id
  const iAmReceiver = me === x.receiver_id
  const other = iAmProvider ? x.receiver : x.provider
  const iInitiated = me === x.initiated_by
  const canRespond = x.status === 'requested' && (isStaff || ((iAmProvider || iAmReceiver) && !iInitiated))
  const canCancel = (x.status === 'requested' && (iInitiated || isStaff)) || (x.status === 'accepted' && (iAmProvider || iAmReceiver || isStaff))
  const canComplete = x.status === 'accepted' && (iAmProvider || isStaff)
  const title = x.listing?.title || x.request?.title || x.message || tr('Exchange', 'বিনিময়')

  async function update(patch: Partial<Exchange>) {
    setBusy(true)
    setError('')
    const { error } = await supabase.from('exchanges').update(patch).eq('id', x.id)
    setBusy(false)
    if (error) setError(errMsg(error))
    else {
      setCompleting(false)
      onChange()
    }
  }

  return (
    <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
      <div className="flex items-start gap-3">
        {x.listing?.photo_url ? (
          <img src={x.listing.photo_url} alt="" className="h-14 w-14 rounded-lg object-cover" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-stone-100 text-2xl">🔁</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <Badge tone={STATUS_TONE[x.status]}>{L(STATUS_LABEL[x.status])}</Badge>
            <Badge>{L(TYPE_LABEL[x.exchange_type])}</Badge>
            {x.is_sample && <SampleBadge />}
          </div>
          {x.listing ? (
            <Link to={`/listing/${x.listing.id}`} className="mt-0.5 block truncate font-semibold text-stone-900 hover:text-emerald-800">
              {title}
            </Link>
          ) : (
            <div className="mt-0.5 truncate font-semibold text-stone-900">{title}</div>
          )}
          <div className="text-xs text-stone-600">
            {x.provider?.full_name} → {x.receiver?.full_name} · {date(x.created_at, lang)}
          </div>
          <div className="mt-1 text-xs text-stone-600">
            {tr('Paid', 'প্রদত্ত')}: <b>{rupees(x.amount_paid, lang)}</b>
            {x.replacement_value > 0 && (
              <>
                {' · '}
                {tr('New price', 'নতুন দাম')}: {rupees(x.replacement_value, lang)}
              </>
            )}
            {x.status === 'completed' && x.replacement_value > x.amount_paid && (
              <span className="ml-1 font-semibold text-emerald-700">
                ({tr('saved', 'সাশ্রয়')} {rupees(x.replacement_value - x.amount_paid, lang)})
              </span>
            )}
          </div>
          {x.message && x.listing && <div className="mt-1 rounded bg-stone-50 px-2 py-1 text-xs italic text-stone-600">“{x.message}”</div>}
          {(x.status === 'accepted' || x.status === 'completed') && other && (iAmProvider || iAmReceiver) && (
            <div className="mt-1.5">
              <Contact profileId={other.id} />
            </div>
          )}
        </div>
      </div>

      {completing && (
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-emerald-50 p-2">
          <Field label={tr('Amount paid ₹', 'প্রদত্ত ₹')}>
            <Input type="number" min="0" value={vals.amount_paid} onChange={(e) => setVals({ ...vals, amount_paid: e.target.value })} />
          </Field>
          <Field label={tr('New price ₹', 'নতুন দাম ₹')}>
            <Input type="number" min="0" value={vals.replacement_value} onChange={(e) => setVals({ ...vals, replacement_value: e.target.value })} />
          </Field>
          <Field label={tr('Weight kg', 'ওজন কেজি')}>
            <Input type="number" min="0" step="0.1" value={vals.weight_kg} onChange={(e) => setVals({ ...vals, weight_kg: e.target.value })} />
          </Field>
          <div className="col-span-3 text-xs text-stone-600">{tr('Confirm the real figures. They go into the impact ledger.', 'আসল সংখ্যা নিশ্চিত করুন। এগুলি প্রভাবের হিসাবে যাবে।')}</div>
          <Button
            className="col-span-3"
            busy={busy}
            onClick={() =>
              update({
                status: 'completed',
                amount_paid: Number(vals.amount_paid) || 0,
                replacement_value: Number(vals.replacement_value) || 0,
                weight_kg: Number(vals.weight_kg) || 0,
              })
            }
          >
            ✅ {tr('Confirm completed', 'সম্পন্ন নিশ্চিত করুন')}
          </Button>
        </div>
      )}

      {error && <div className="mt-2"><Alert>{error}</Alert></div>}

      {(canRespond || canCancel || canComplete) && !completing && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canRespond && (
            <>
              <Button busy={busy} onClick={() => update({ status: 'accepted' })}>
                {tr('Accept', 'গ্রহণ করুন')}
              </Button>
              <Button variant="danger" busy={busy} onClick={() => update({ status: 'declined' })}>
                {tr('Decline', 'প্রত্যাখ্যান')}
              </Button>
            </>
          )}
          {canComplete && (
            <Button onClick={() => setCompleting(true)}>
              {tr('Mark as handed over', 'হস্তান্তর হয়েছে')}
            </Button>
          )}
          {canCancel && !canRespond && (
            <Button variant="ghost" busy={busy} onClick={() => update({ status: 'cancelled' })}>
              {tr('Cancel', 'বাতিল')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
