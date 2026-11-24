import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ListingCard from '../components/ListingCard'
import { Empty, Input, PageTitle, Select, Spinner } from '../components/ui'
import { CATEGORIES } from '../lib/constants'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Kind, Listing } from '../lib/types'
import { LISTING_SELECT } from './Home'

export default function Browse() {
  const { tr, L } = useLang()
  const [params, setParams] = useSearchParams()
  const kind = (params.get('kind') as Kind) || 'item'
  const [category, setCategory] = useState('')
  const [q, setQ] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [rows, setRows] = useState<Listing[] | null>(null)

  useEffect(() => {
    setRows(null)
    let query = supabase.from('listings').select(LISTING_SELECT).eq('kind', kind).order('created_at', { ascending: false }).limit(200)
    if (!showAll) query = query.eq('status', 'available')
    else query = query.neq('status', 'withdrawn')
    if (category) query = query.eq('category', category)
    query.then(({ data }) => setRows((data as Listing[]) ?? []))
  }, [kind, category, showAll])

  const filtered = (rows ?? []).filter((l) => {
    if (!q.trim()) return true
    const s = q.trim().toLowerCase()
    return l.title.toLowerCase().includes(s) || (l.description ?? '').toLowerCase().includes(s)
  })

  const tabs: { k: Kind; label: string }[] = [
    { k: 'item', label: tr('📦 Items', '📦 জিনিস') },
    { k: 'skill', label: tr('🛠️ Skills', '🛠️ দক্ষতা') },
    { k: 'product', label: tr('♻️ Marketplace', '♻️ বাজার') },
  ]

  return (
    <div>
      <PageTitle
        title={tr('Browse', 'খুঁজুন')}
        action={
          <Link to={`/new?kind=${kind}`} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">
            + {tr('Add', 'যোগ করুন')}
          </Link>
        }
      />
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-stone-200/60 p-1">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => {
              setCategory('')
              setParams({ kind: t.k })
            }}
            className={`rounded-lg py-2 text-sm font-semibold ${kind === t.k ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {kind === 'product' && (
        <p className="mb-3 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-900">
          {tr(
            'Ethical marketplace: every price shows material cost, maker share and platform fee (max 10%). Most of the money goes to the person who made it.',
            'নৈতিক বাজার: প্রতিটি দামে উপকরণ খরচ, কারিগরের অংশ ও প্ল্যাটফর্ম ফি (সর্বোচ্চ ১০%) দেখানো হয়। টাকার বেশিরভাগ যায় নির্মাতার কাছে।',
          )}
        </p>
      )}
      <div className="mb-4 grid grid-cols-2 gap-2">
        <Input placeholder={tr('Search…', 'খুঁজুন…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{tr('All categories', 'সব বিভাগ')}</option>
          {Object.entries(CATEGORIES[kind]).map(([k, v]) => (
            <option key={k} value={k}>
              {L(v)}
            </option>
          ))}
        </Select>
      </div>
      <label className="mb-3 flex items-center gap-2 text-xs text-stone-600">
        <input type="checkbox" className="accent-emerald-700" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
        {tr('Also show reserved and completed', 'সংরক্ষিত ও সম্পন্নগুলিও দেখান')}
      </label>
      {rows === null ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Empty>{tr('Nothing here yet.', 'এখানে এখনও কিছু নেই।')}</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </div>
  )
}
