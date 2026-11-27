import { useCallback, useEffect, useState } from 'react'
import ExchangeItem, { EXCHANGE_SELECT } from '../components/ExchangeItem'
import ListingCard from '../components/ListingCard'
import { Empty, PageTitle, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Exchange, Listing } from '../lib/types'
import { LISTING_SELECT } from './Home'

type Tab = 'todo' | 'exchanges' | 'listings'

export default function Activity() {
  const { tr, lang } = useLang()
  const { profile } = useAuth()
  const [tab, setTab] = useState<Tab>('todo')
  const [ex, setEx] = useState<Exchange[] | null>(null)
  const [listings, setListings] = useState<Listing[] | null>(null)

  const load = useCallback(async () => {
    if (!profile) return
    const [a, b] = await Promise.all([
      supabase
        .from('exchanges')
        .select(EXCHANGE_SELECT)
        .or(`provider_id.eq.${profile.id},receiver_id.eq.${profile.id}`)
        .order('created_at', { ascending: false }),
      supabase.from('listings').select(LISTING_SELECT).eq('owner_id', profile.id).order('created_at', { ascending: false }),
    ])
    setEx((a.data as Exchange[]) ?? [])
    setListings((b.data as Listing[]) ?? [])
  }, [profile])

  useEffect(() => {
    load()
  }, [load])

  if (!ex || !listings || !profile) return <Spinner />

  const todo = ex.filter(
    (x) =>
      (x.status === 'requested' && x.initiated_by !== profile.id) ||
      (x.status === 'accepted' && x.provider_id === profile.id),
  )
  const done = ex.filter((x) => x.status === 'completed')
  const saved = done.filter((x) => x.receiver_id === profile.id).reduce((s, x) => s + Math.max(0, x.replacement_value - x.amount_paid), 0)
  const earned = done.filter((x) => x.provider_id === profile.id).reduce((s, x) => s + Number(x.maker_earning), 0)
  const given = done.filter((x) => x.provider_id === profile.id).length

  const tabs: [Tab, string][] = [
    ['todo', `${tr('To do', 'করণীয়')}${todo.length ? ` (${num(todo.length, lang)})` : ''}`],
    ['exchanges', tr('All exchanges', 'সব বিনিময়')],
    ['listings', tr('My listings', 'আমার তালিকা')],
  ]

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={tr('My activity', 'আমার কাজ')} />
      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
          <div className="text-lg font-bold text-emerald-800">{num(given, lang)}</div>
          <div className="text-[11px] text-stone-600">{tr('times I shared', 'বার ভাগ করেছি')}</div>
        </div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
          <div className="text-lg font-bold text-emerald-800">{rupees(saved, lang)}</div>
          <div className="text-[11px] text-stone-600">{tr('I saved', 'আমার সাশ্রয়')}</div>
        </div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
          <div className="text-lg font-bold text-amber-700">{rupees(earned, lang)}</div>
          <div className="text-[11px] text-stone-600">{tr('I earned', 'আমার আয়')}</div>
        </div>
      </div>
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-stone-200/60 p-1">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg py-2 text-sm font-semibold ${tab === k ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'todo' &&
        (todo.length === 0 ? (
          <Empty>{tr('Nothing waiting for you. 🎉', 'আপনার জন্য কিছু অপেক্ষায় নেই। 🎉')}</Empty>
        ) : (
          <div className="space-y-2">
            {todo.map((x) => (
              <ExchangeItem key={x.id} x={x} onChange={load} />
            ))}
          </div>
        ))}

      {tab === 'exchanges' &&
        (ex.length === 0 ? (
          <Empty>{tr('No exchanges yet.', 'এখনও কোনো বিনিময় নেই।')}</Empty>
        ) : (
          <div className="space-y-2">
            {ex.map((x) => (
              <ExchangeItem key={x.id} x={x} onChange={load} />
            ))}
          </div>
        ))}

      {tab === 'listings' &&
        (listings.length === 0 ? (
          <Empty>{tr('You have not listed anything yet.', 'আপনি এখনও কিছু তালিকাভুক্ত করেননি।')}</Empty>
        ) : (
          <div className="grid gap-3">
            {listings.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        ))}
    </div>
  )
}
