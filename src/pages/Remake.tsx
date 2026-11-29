import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Button, Card, Empty, Field, Input, MemberPicker, PageTitle, PhotoInput, SampleBadge, Select, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { MATERIAL_LABEL, STATUS_LABEL } from '../lib/constants'
import { date, errMsg, num } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase, uploadPhoto } from '../lib/supabase'
import type { MaterialBatch, MaterialType } from '../lib/types'

const BATCH_SELECT = '*, donor:profiles!material_batches_donor_id_fkey(id, full_name), maker:profiles!material_batches_maker_id_fkey(id, full_name)'

function LogBatch({ onDone }: { onDone: () => void }) {
  const { tr, L } = useLang()
  const { profile } = useAuth()
  const [f, setF] = useState({ donor: '', material_type: 'paper' as MaterialType, weight_kg: '', description: '' })
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const photo_url = photo ? await uploadPhoto(photo, 'batches') : null
      const { error } = await supabase.from('material_batches').insert({
        donor_id: f.donor || null,
        material_type: f.material_type,
        weight_kg: Number(f.weight_kg) || 0,
        description: f.description.trim() || null,
        photo_url,
        logged_by: profile!.id,
      })
      if (error) throw error
      setF({ donor: '', material_type: 'paper', weight_kg: '', description: '' })
      setPhoto(null)
      onDone()
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-3">
        <div className="font-semibold text-stone-900">➕ {tr('Log collected material', 'সংগৃহীত উপকরণ নথিভুক্ত করুন')}</div>
        <Field label={tr('Donated by (optional)', 'দান করেছেন (ঐচ্ছিক)')}>
          <MemberPicker value={f.donor} onChange={(v) => setF({ ...f, donor: v })} placeholder={tr('Anonymous / drop box', 'নামহীন / ড্রপ বক্স')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Material', 'উপকরণ')}>
            <Select value={f.material_type} onChange={(e) => setF({ ...f, material_type: e.target.value as MaterialType })}>
              {Object.entries(MATERIAL_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {L(v)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tr('Weight (kg)', 'ওজন (কেজি)')}>
            <Input type="number" min="0" step="0.1" required value={f.weight_kg} onChange={(e) => setF({ ...f, weight_kg: e.target.value })} />
          </Field>
        </div>
        <Field label={tr('Description', 'বিবরণ')}>
          <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder={tr('e.g. One-side-used A4 sheets', 'যেমন এক পাশ ব্যবহৃত A4 কাগজ')} />
        </Field>
        <Field label={tr('Photo', 'ছবি')}>
          <PhotoInput value={photo} onChange={setPhoto} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" busy={busy} className="w-full">
          {tr('Save', 'সংরক্ষণ')}
        </Button>
      </form>
    </Card>
  )
}

function BatchCard({ b, onChange }: { b: MaterialBatch; onChange: () => void }) {
  const { tr, lang, L } = useLang()
  const { isStaff } = useAuth()
  const [maker, setMaker] = useState('')
  const [error, setError] = useState('')

  async function assign() {
    const { error } = await supabase.from('material_batches').update({ maker_id: maker, status: 'with_maker' }).eq('id', b.id)
    if (error) setError(errMsg(error))
    else onChange()
  }

  const tone = b.status === 'converted' ? 'green' : b.status === 'with_maker' ? 'blue' : 'amber'
  return (
    <Card>
      <div className="flex gap-3">
        {b.photo_url ? (
          <img src={b.photo_url} alt="" className="h-16 w-16 rounded-lg object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-stone-100 text-3xl">♻️</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <Badge tone={tone}>{L(STATUS_LABEL[b.status])}</Badge>
            <Badge>{L(MATERIAL_LABEL[b.material_type])}</Badge>
            {b.is_sample && <SampleBadge />}
          </div>
          <div className="mt-1 font-semibold text-stone-900">
            {num(b.weight_kg, lang, 1)} kg {b.description && <span className="font-normal text-stone-600">· {b.description}</span>}
          </div>
          <div className="text-xs text-stone-500">
            {b.donor ? `${tr('From', 'দাতা')} ${b.donor.full_name}` : tr('Anonymous donation', 'নামহীন দান')} · {date(b.created_at, lang)}
            {b.maker && ` · ${tr('Maker', 'কারিগর')}: ${b.maker.full_name}`}
          </div>
        </div>
      </div>
      {error && <div className="mt-2"><Alert>{error}</Alert></div>}
      {isStaff && b.status === 'collected' && (
        <div className="mt-3 flex gap-2">
          <div className="flex-1">
            <MemberPicker value={maker} onChange={setMaker} placeholder={tr('Hand over to maker…', 'কারিগরকে দিন…')} />
          </div>
          <Button disabled={!maker} onClick={assign}>
            {tr('Assign', 'দিন')}
          </Button>
        </div>
      )}
      {isStaff && b.status === 'with_maker' && (
        <Link
          to={`/new?kind=product&batch=${b.id}${b.maker_id ? `&owner=${b.maker_id}` : ''}`}
          className="mt-3 inline-block rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white"
        >
          ✨ {tr('Product ready: list it in the marketplace', 'পণ্য তৈরি: বাজারে তালিকাভুক্ত করুন')}
        </Link>
      )}
    </Card>
  )
}

export default function Remake() {
  const { tr, lang } = useLang()
  const { isStaff } = useAuth()
  const [rows, setRows] = useState<MaterialBatch[] | null>(null)
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('material_batches').select(BATCH_SELECT).order('created_at', { ascending: false })
    setRows((data as MaterialBatch[]) ?? [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const total = (rows ?? []).reduce((s, b) => s + Number(b.weight_kg), 0)
  const converted = (rows ?? []).filter((b) => b.status === 'converted').length

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle
        title={tr('Waste to wealth', 'বর্জ্য থেকে সম্পদ')}
        subtitle={tr('Material that cannot be reused is collected and remade into products by local makers.', 'যা পুনর্ব্যবহার করা যায় না তা সংগ্রহ করে স্থানীয় কারিগররা নতুন পণ্য তৈরি করেন।')}
        action={
          isStaff && !showForm && (
            <Button className="!py-2" onClick={() => setShowForm(true)}>
              + {tr('Log', 'নথিভুক্ত')}
            </Button>
          )
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs text-stone-600">
        {[
          ['1', tr('Collect at the Corner', 'কর্নারে সংগ্রহ')],
          ['2', tr('Maker remakes it', 'কারিগর নতুন রূপ দেন')],
          ['3', tr('Sold fairly in the marketplace', 'বাজারে ন্যায্য দামে বিক্রি')],
        ].map(([n, t]) => (
          <div key={n} className="rounded-lg bg-white p-2 ring-1 ring-stone-200">
            <div className="text-base font-bold text-violet-700">{num(Number(n), lang)}</div>
            {t}
          </div>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-emerald-800 p-3 text-center text-white">
          <div className="text-xl font-bold">{num(total, lang, 1)} kg</div>
          <div className="text-xs text-emerald-100">{tr('collected', 'সংগৃহীত')}</div>
        </div>
        <div className="rounded-xl bg-violet-800 p-3 text-center text-white">
          <div className="text-xl font-bold">{num(converted, lang)}</div>
          <div className="text-xs text-violet-100">{tr('batches turned into products', 'ব্যাচ পণ্যে রূপান্তরিত')}</div>
        </div>
      </div>

      {showForm && (
        <div className="mb-4">
          <LogBatch
            onDone={() => {
              setShowForm(false)
              load()
            }}
          />
        </div>
      )}

      {rows === null ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>{tr('No material collected yet.', 'এখনও কোনো উপকরণ সংগৃহীত হয়নি।')}</Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((b) => (
            <BatchCard key={b.id} b={b} onChange={load} />
          ))}
        </div>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/browse?kind=product" className="font-semibold text-violet-700">
          {tr('See products in the marketplace →', 'বাজারে পণ্য দেখুন →')}
        </Link>
      </p>
    </div>
  )
}
