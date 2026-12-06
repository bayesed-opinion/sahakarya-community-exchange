import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ListingCard from '../components/ListingCard'
import { Alert, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { Listing } from '../lib/types'
import { useImpact } from './Impact'

export const LISTING_SELECT = '*, owner:profiles!listings_owner_id_fkey(id, full_name, member_type, verified, locality)'

export default function Home() {
  const { tr, lang } = useLang()
  const { profile } = useAuth()
  const { stats } = useImpact(false)
  const [recent, setRecent] = useState<Listing[] | null>(null)
  const [pending, setPending] = useState(0)

  useEffect(() => {
    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'available')
      .order('created_at', { ascending: false })
      .limit(6)
      .then(({ data }) => setRecent((data as Listing[]) ?? []))
    if (profile) {
      supabase
        .from('exchanges')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'requested')
        .or(`provider_id.eq.${profile.id},receiver_id.eq.${profile.id}`)
        .neq('initiated_by', profile.id)
        .then(({ count }) => setPending(count ?? 0))
    }
  }, [profile])

  const actions = [
    { to: '/new?kind=item', icon: '📦', t: tr('Share an item', 'জিনিস ভাগ করুন'), d: tr('Give, lend or sell', 'দিন, ধার দিন বা বিক্রি করুন'), c: 'bg-emerald-700 text-white' },
    { to: '/new?kind=skill', icon: '🛠️', t: tr('Offer a skill', 'দক্ষতা দিন'), d: tr('Tutoring, tailoring, repair…', 'টিউশন, সেলাই, মেরামত…'), c: 'bg-amber-500 text-stone-900' },
    { to: '/needs?new=1', icon: '🙋', t: tr('I need something', 'আমার কিছু দরকার'), d: tr('Post a request', 'অনুরোধ জানান'), c: 'bg-sky-700 text-white' },
    { to: '/new?kind=product', icon: '♻️', t: tr('Sell a product', 'পণ্য বিক্রি করুন'), d: tr('Handmade / remade goods', 'হাতে তৈরি / পুনর্নির্মিত পণ্য'), c: 'bg-violet-700 text-white' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-stone-900">
          {tr('Namaskar', 'নমস্কার')}, {profile?.full_name.split(' ')[0]} 🙏
        </h1>
        {profile && !profile.verified && (
          <div className="mt-2">
            <Alert tone="amber">
              {tr(
                'Your membership is not verified yet. Visit the Sahakarya Corner at the college with your ID, or ask a volunteer.',
                'আপনার সদস্যপদ এখনও যাচাই হয়নি। পরিচয়পত্র নিয়ে কলেজের সহকার্য কর্নারে আসুন বা স্বেচ্ছাসেবককে বলুন।',
              )}
            </Alert>
          </div>
        )}
        {pending > 0 && (
          <Link to="/activity" className="mt-2 block">
            <Alert tone="green">
              🔔 {num(pending, lang)} {tr('request(s) waiting for your reply →', 'টি অনুরোধ আপনার উত্তরের অপেক্ষায় →')}
            </Alert>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className={`rounded-xl p-4 shadow-sm transition hover:opacity-90 ${a.c}`}>
            <div className="text-2xl">{a.icon}</div>
            <div className="mt-1 font-bold">{a.t}</div>
            <div className="text-xs opacity-80">{a.d}</div>
          </Link>
        ))}
      </div>

      {stats && (
        <Link to="/impact" className="grid grid-cols-3 gap-2 rounded-xl bg-emerald-50 p-3 text-center ring-1 ring-emerald-200">
          <div>
            <div className="text-lg font-bold text-emerald-800">{num(stats.exchanges_completed, lang)}</div>
            <div className="text-[11px] text-stone-600">{tr('exchanges', 'বিনিময়')}</div>
          </div>
          <div>
            <div className="text-lg font-bold text-emerald-800">{rupees(stats.money_saved, lang)}</div>
            <div className="text-[11px] text-stone-600">{tr('saved together', 'একসঙ্গে সাশ্রয়')}</div>
          </div>
          <div>
            <div className="text-lg font-bold text-emerald-800">{num(stats.members, lang)}</div>
            <div className="text-[11px] text-stone-600">{tr('members', 'সদস্য')}</div>
          </div>
        </Link>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold text-stone-900">{tr('Recently shared', 'সাম্প্রতিক')}</h2>
          <Link to="/browse" className="text-sm font-semibold text-emerald-700">
            {tr('See all →', 'সব দেখুন →')}
          </Link>
        </div>
        {recent === null ? (
          <Spinner />
        ) : recent.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-stone-200 p-6 text-center text-sm text-stone-500">
            {tr('Nothing shared yet. Be the first!', 'এখনও কিছু ভাগ করা হয়নি। আপনিই প্রথম হোন!')}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {recent.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
