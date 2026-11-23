import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, Field, Input, MemberPicker, PageTitle, PhotoInput, Select, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATEGORIES, CONDITION_LABEL, MATERIAL_LABEL, MAX_PLATFORM_FEE_SHARE } from '../lib/constants'
import { errMsg, num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase, uploadPhoto } from '../lib/supabase'
import type { Kind, Listing, MaterialBatch, Mode } from '../lib/types'

export default function NewListing() {
  const { tr, lang, L } = useLang()
  const { profile, isStaff } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const editId = params.get('edit')
  const [kind, setKind] = useState<Kind>((params.get('kind') as Kind) || 'item')
  const [ownerId, setOwnerId] = useState(params.get('owner') || '')
  const [f, setF] = useState({
    mode: 'give' as Mode,
    category: '',
    title: '',
    description: '',
    condition: 'good',
    price: '',
    replacement_value: '',
    weight_kg: '',
    material_cost: '',
    platform_fee: '',
    made_from_batch: params.get('batch') || '',
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null)
  const [batches, setBatches] = useState<MaterialBatch[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile && !ownerId) setOwnerId(profile.id)
  }, [profile, ownerId])

  useEffect(() => {
    if (kind === 'product')
      supabase
        .from('material_batches')
        .select('*')
        .neq('status', 'collected')
        .order('created_at', { ascending: false })
        .then(({ data }) => setBatches((data as MaterialBatch[]) ?? []))
  }, [kind])

  useEffect(() => {
    if (!editId) return
    supabase
      .from('listings')
      .select('*')
      .eq('id', editId)
      .single()
      .then(({ data }) => {
        const l = data as Listing | null
        if (!l) return
        setKind(l.kind)
        setOwnerId(l.owner_id)
        setExistingPhoto(l.photo_url)
        setF({
          mode: l.mode,
          category: l.category,
          title: l.title,
          description: l.description ?? '',
          condition: l.condition ?? 'good',
          price: String(l.price || ''),
          replacement_value: String(l.replacement_value || ''),
          weight_kg: String(l.weight_kg || ''),
          material_cost: String(l.material_cost || ''),
          platform_fee: String(l.platform_fee || ''),
          made_from_batch: l.made_from_batch ?? '',
        })
      })
  }, [editId])

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const mode: Mode = kind === 'skill' ? 'service' : kind === 'product' ? 'sell' : f.mode
  const price = mode === 'give' ? 0 : Number(f.price) || 0
  const material = Number(f.material_cost) || 0
  const fee = Number(f.platform_fee) || 0
  const makerShare = price - material - fee

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!f.category) return setError(tr('Please choose a category.', 'একটি বিভাগ বেছে নিন।'))
    if (kind === 'product') {
      if (fee > price * MAX_PLATFORM_FEE_SHARE) return setError(tr('Platform fee cannot be more than 10% of the price.', 'প্ল্যাটফর্ম ফি দামের ১০%-এর বেশি হতে পারে না।'))
      if (makerShare < 0) return setError(tr('Price must cover material cost and fee.', 'দামে উপকরণ খরচ ও ফি থাকতে হবে।'))
    }
    setBusy(true)
    try {
      let photo_url = existingPhoto
      if (photo) photo_url = await uploadPhoto(photo, 'listings')
      const row = {
        owner_id: ownerId || profile!.id,
        kind,
        mode,
        category: f.category,
        title: f.title.trim(),
        description: f.description.trim() || null,
        condition: kind === 'item' ? f.condition : null,
        photo_url,
        price,
        replacement_value: Number(f.replacement_value) || 0,
        weight_kg: Number(f.weight_kg) || 0,
        material_cost: kind === 'product' ? material : 0,
        platform_fee: kind === 'product' ? fee : 0,
        made_from_batch: kind === 'product' && f.made_from_batch ? f.made_from_batch : null,
      }
      const res = editId
        ? await supabase.from('listings').update(row).eq('id', editId).select('id').single()
        : await supabase.from('listings').insert({ ...row, created_by: profile!.id }).select('id').single()
      if (res.error) throw res.error
      if (kind === 'product' && f.made_from_batch) {
        await supabase.from('material_batches').update({ status: 'converted' }).eq('id', f.made_from_batch)
      }
      nav(`/listing/${res.data.id}`, { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const heading = editId
    ? tr('Edit listing', 'তালিকা সম্পাদনা')
    : kind === 'item'
      ? tr('Share an item', 'জিনিস ভাগ করুন')
      : kind === 'skill'
        ? tr('Offer a skill', 'দক্ষতা দিন')
        : tr('Sell a product', 'পণ্য বিক্রি করুন')

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title={heading} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          {!editId && (
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1">
              {(['item', 'skill', 'product'] as Kind[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => {
                    setKind(k)
                    setF({ ...f, category: '' })
                  }}
                  className={`rounded-lg py-2 text-sm font-semibold ${kind === k ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'}`}
                >
                  {k === 'item' ? tr('📦 Item', '📦 জিনিস') : k === 'skill' ? tr('🛠️ Skill', '🛠️ দক্ষতা') : tr('♻️ Product', '♻️ পণ্য')}
                </button>
              ))}
            </div>
          )}

          {isStaff && (
            <Field label={tr('Listed on behalf of', 'কার পক্ষ থেকে')} hint={tr('Volunteers: choose the member if you are entering this for them.', 'স্বেচ্ছাসেবক: অন্য কারও হয়ে লিখলে সেই সদস্যকে বেছে নিন।')}>
              <MemberPicker value={ownerId} onChange={setOwnerId} />
            </Field>
          )}

          {kind === 'item' && (
            <Field label={tr('How do you want to share it?', 'কীভাবে ভাগ করবেন?')}>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['give', tr('🎁 Give free', '🎁 বিনামূল্যে দিন')],
                    ['lend', tr('🔁 Lend', '🔁 ধার দিন')],
                    ['sell', tr('🏷️ Sell cheap', '🏷️ কম দামে বিক্রি')],
                  ] as [Mode, string][]
                ).map(([m, label]) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setF({ ...f, mode: m })}
                    className={`rounded-lg px-2 py-2.5 text-sm font-semibold ring-1 ${f.mode === m ? 'bg-emerald-700 text-white ring-emerald-700' : 'bg-white text-stone-700 ring-stone-300'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>
          )}

          <Field label={tr('Category', 'বিভাগ')}>
            <Select value={f.category} onChange={set('category')} required>
              <option value="">{tr('Choose…', 'বেছে নিন…')}</option>
              {Object.entries(CATEGORIES[kind]).map(([k, v]) => (
                <option key={k} value={k}>
                  {L(v)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={tr('Title', 'শিরোনাম')}>
            <Input
              required
              minLength={2}
              maxLength={120}
              value={f.title}
              onChange={set('title')}
              placeholder={
                kind === 'item'
                  ? tr('e.g. B.Com Sem 3 Economics textbook', 'যেমন বি.কম সেম ৩ অর্থনীতি বই')
                  : kind === 'skill'
                    ? tr('e.g. Maths tuition for Class 9–10', 'যেমন নবম–দশম শ্রেণির অঙ্ক টিউশন')
                    : tr('e.g. Cloth bag made from old saree', 'যেমন পুরোনো শাড়ি থেকে তৈরি কাপড়ের ব্যাগ')
              }
            />
          </Field>

          <Field label={kind === 'skill' ? tr('Details & when you are available', 'বিবরণ ও কখন সময় পাবেন') : tr('Description', 'বিবরণ')}>
            <TextArea value={f.description} onChange={set('description')} />
          </Field>

          {kind === 'item' && (
            <Field label={tr('Condition', 'অবস্থা')}>
              <Select value={f.condition} onChange={set('condition')}>
                {Object.entries(CONDITION_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {L(v)}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            {mode !== 'give' && (
              <Field
                label={
                  kind === 'skill' ? tr('Your charge ₹ (0 = free seva)', 'আপনার পারিশ্রমিক ₹ (০ = বিনামূল্যে সেবা)') : mode === 'lend' ? tr('Deposit / fee ₹ (optional)', 'জামানত / ফি ₹ (ঐচ্ছিক)') : tr('Price ₹', 'দাম ₹')
                }
              >
                <Input type="number" min="0" value={f.price} onChange={set('price')} required={kind === 'product'} />
              </Field>
            )}
            <Field
              label={kind === 'skill' ? tr('Usual market rate ₹', 'বাজারে সাধারণ দর ₹') : tr('Price if bought new ₹', 'নতুন কিনলে দাম ₹')}
              hint={tr('Used to calculate money saved.', 'সাশ্রয়ের হিসাবে ব্যবহার হয়।')}
            >
              <Input type="number" min="0" value={f.replacement_value} onChange={set('replacement_value')} />
            </Field>
            {kind !== 'skill' && (
              <Field label={tr('Approx. weight (kg)', 'আনুমানিক ওজন (কেজি)')} hint={tr('Textbook ≈ 0.5, shirt ≈ 0.25', 'বই ≈ ০.৫, শার্ট ≈ ০.২৫')}>
                <Input type="number" min="0" step="0.05" value={f.weight_kg} onChange={set('weight_kg')} />
              </Field>
            )}
          </div>

          {kind === 'product' && (
            <div className="space-y-3 rounded-xl bg-violet-50 p-3">
              <div className="text-sm font-semibold text-violet-900">{tr('Fair price breakdown', 'ন্যায্য দামের হিসাব')}</div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={tr('Material cost ₹', 'উপকরণ খরচ ₹')} hint={tr('Thread, glue etc. Donated waste = 0', 'সুতো, আঠা ইত্যাদি। দান করা বর্জ্য = ০')}>
                  <Input type="number" min="0" value={f.material_cost} onChange={set('material_cost')} />
                </Field>
                <Field label={tr('Platform fee ₹ (max 10%)', 'প্ল্যাটফর্ম ফি ₹ (সর্বোচ্চ ১০%)')}>
                  <Input type="number" min="0" value={f.platform_fee} onChange={set('platform_fee')} />
                </Field>
              </div>
              {price > 0 && (
                <div className="text-sm">
                  <div className="flex h-3 overflow-hidden rounded-full bg-stone-200">
                    <div className="bg-emerald-600" style={{ width: `${Math.max(0, (makerShare / price) * 100)}%` }} />
                    <div className="bg-amber-400" style={{ width: `${(material / price) * 100}%` }} />
                    <div className="bg-stone-500" style={{ width: `${(fee / price) * 100}%` }} />
                  </div>
                  <div className={`mt-1 font-semibold ${makerShare < 0 ? 'text-red-700' : 'text-emerald-800'}`}>
                    {tr('Maker receives', 'কারিগর পাবেন')} {rupees(makerShare, lang)} ({num(price ? (makerShare / price) * 100 : 0, lang)}%)
                  </div>
                </div>
              )}
              {batches.length > 0 && (
                <Field label={tr('Made from collected material (waste-to-wealth)', 'সংগৃহীত উপকরণ থেকে তৈরি (বর্জ্য থেকে সম্পদ)')}>
                  <Select value={f.made_from_batch} onChange={set('made_from_batch')}>
                    <option value="">{tr('Not from a batch', 'কোনো ব্যাচ থেকে নয়')}</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {L(MATERIAL_LABEL[b.material_type])} · {num(b.weight_kg, lang, 1)} kg · {b.description ?? ''}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          )}

          <Field label={tr('Photo', 'ছবি')}>
            {existingPhoto && !photo && <img src={existingPhoto} alt="" className="mb-2 h-20 w-20 rounded-lg object-cover" />}
            <PhotoInput value={photo} onChange={setPhoto} />
          </Field>

          {error && <Alert>{error}</Alert>}
          <Button type="submit" busy={busy} className="w-full">
            {editId ? tr('Save changes', 'পরিবর্তন সংরক্ষণ') : tr('Publish', 'প্রকাশ করুন')}
          </Button>
        </form>
      </Card>
    </div>
  )
}
