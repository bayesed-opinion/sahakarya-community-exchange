import { Link } from 'react-router-dom'
import { CATEGORIES, MODE_LABEL, STATUS_LABEL } from '../lib/constants'
import { rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import type { Listing } from '../lib/types'
import { Badge, SampleBadge } from './ui'

const KIND_ICON = { item: '📦', skill: '🛠️', product: '♻️' }

export default function ListingCard({ l }: { l: Listing }) {
  const { lang, tr, L } = useLang()
  const modeTone = l.mode === 'give' ? 'green' : l.mode === 'lend' ? 'blue' : l.mode === 'service' ? 'amber' : 'stone'
  return (
    <Link to={`/listing/${l.id}`} className="group flex overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200 transition hover:ring-emerald-400">
      <div className="h-28 w-28 shrink-0 bg-stone-100">
        {l.photo_url ? (
          <img src={l.photo_url} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl">{KIND_ICON[l.kind]}</div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <div className="flex flex-wrap items-center gap-1">
          <Badge tone={modeTone}>{L(MODE_LABEL[l.mode])}</Badge>
          {l.status !== 'available' && <Badge tone="red">{L(STATUS_LABEL[l.status])}</Badge>}
          {l.is_sample && <SampleBadge />}
        </div>
        <div className="mt-1 truncate font-semibold text-stone-900 group-hover:text-emerald-800">{l.title}</div>
        <div className="truncate text-xs text-stone-500">{L(CATEGORIES[l.kind][l.category])}</div>
        <div className="mt-auto flex items-end justify-between pt-1">
          <div className="text-sm">
            {l.mode === 'give' ? (
              <span className="font-bold text-emerald-700">{tr('Free', 'বিনামূল্যে')}</span>
            ) : l.price > 0 ? (
              <span className="font-bold text-stone-900">
                {rupees(l.price, lang)}
                {l.kind === 'skill' && <span className="font-normal text-stone-500"> {tr('/ job', '/ কাজ')}</span>}
              </span>
            ) : (
              <span className="font-bold text-emerald-700">{tr('Free', 'বিনামূল্যে')}</span>
            )}
            {l.replacement_value > l.price && l.kind !== 'skill' && (
              <span className="ml-1 text-xs text-stone-400 line-through">{rupees(l.replacement_value, lang)}</span>
            )}
          </div>
          <div className="truncate pl-2 text-xs text-stone-500">
            {l.owner?.full_name}
            {l.owner?.verified && ' ✓'}
          </div>
        </div>
      </div>
    </Link>
  )
}
