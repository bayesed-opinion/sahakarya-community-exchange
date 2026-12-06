import { useCallback, useEffect, useState } from 'react'
import { Alert, Card, PageTitle, Spinner, Stat } from '../components/ui'
import { useAuth } from '../lib/auth'
import { MEMBER_TYPE_LABEL } from '../lib/constants'
import { num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { ImpactStats, MemberType } from '../lib/types'

export function useImpact(includeSamples: boolean) {
  const [stats, setStats] = useState<ImpactStats | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('impact_stats', { include_samples: includeSamples })
    if (error) setError(error.message)
    else setStats(data as ImpactStats)
  }, [includeSamples])
  useEffect(() => {
    load()
  }, [load])
  return { stats, error, reload: load }
}

export default function Impact() {
  const { tr, lang, L } = useLang()
  const { isStaff } = useAuth()
  const [withSamples, setWithSamples] = useState(false)
  const { stats, error } = useImpact(withSamples)

  if (error) return <Alert>{error}</Alert>
  if (!stats) return <Spinner />
  const v = stats.values
  const kept = v.integrity.kept
  const broken = v.integrity.broken
  const integrityPct = kept + broken > 0 ? Math.round((kept / (kept + broken)) * 100) : null

  const values = [
    {
      name: tr('Aparigraha', 'অপরিগ্রহ'),
      meaning: tr('Not holding on to what you do not need', 'অপ্রয়োজনীয় জিনিস আঁকড়ে না রাখা'),
      metric: `${num(v.aparigraha.gives, lang)} ${tr('items given free', 'জিনিস বিনামূল্যে দেওয়া')}`,
      sub: `${rupees(v.aparigraha.value_given, lang)} ${tr('worth', 'মূল্যের')}`,
      icon: '🎁',
    },
    {
      name: tr('Seva', 'সেবা'),
      meaning: tr('Selfless service to the community', 'সমাজের প্রতি নিঃস্বার্থ সেবা'),
      metric: `${num(v.seva.hours, lang, 1)} ${tr('volunteer hours', 'স্বেচ্ছাসেবা ঘণ্টা')}`,
      sub: `${num(v.seva.volunteers, lang)} ${tr('volunteers', 'স্বেচ্ছাসেবক')}`,
      icon: '🙏',
    },
    {
      name: tr('Cooperation', 'সহযোগিতা'),
      meaning: tr('Sharing and lending among neighbours', 'প্রতিবেশীদের মধ্যে ভাগাভাগি ও ধার'),
      metric: `${num(v.cooperation.connections, lang)} ${tr('people-to-people connections', 'মানুষে-মানুষে সংযোগ')}`,
      sub: `${num(v.cooperation.lends, lang)} ${tr('items lent', 'জিনিস ধার দেওয়া')}`,
      icon: '🤝',
    },
    {
      name: tr('Dignity of Labour', 'শ্রমের মর্যাদা'),
      meaning: tr('Fair pay for skills and handwork', 'দক্ষতা ও হাতের কাজের ন্যায্য মূল্য'),
      metric: `${num(v.dignity_of_labour.jobs, lang)} ${tr('paid jobs & product sales', 'পারিশ্রমিকের কাজ ও পণ্য বিক্রি')}`,
      sub: `${rupees(v.dignity_of_labour.income, lang)} ${tr('earned by local workers', 'স্থানীয় কর্মীদের আয়')}`,
      icon: '🧵',
    },
    {
      name: tr('Integrity', 'সততা'),
      meaning: tr('Keeping promises made to each other', 'পরস্পরকে দেওয়া কথা রাখা'),
      metric: integrityPct === null ? '—' : `${num(integrityPct, lang)}% ${tr('of agreed exchanges honoured', 'সম্মত বিনিময় রক্ষা করা হয়েছে')}`,
      sub: `${num(kept, lang)} ${tr('kept', 'রক্ষিত')} · ${num(broken, lang)} ${tr('broken', 'ভঙ্গ')}`,
      icon: '⚖️',
    },
  ]

  return (
    <div>
      <PageTitle
        title={tr('Community impact', 'সম্প্রদায়ের প্রভাব')}
        subtitle={tr('Calculated live from every recorded exchange.', 'প্রতিটি নথিভুক্ত বিনিময় থেকে সরাসরি হিসাব।')}
        action={
          isStaff && (
            <label className="flex items-center gap-2 text-xs text-stone-600">
              <input type="checkbox" className="accent-violet-700" checked={withSamples} onChange={(e) => setWithSamples(e.target.checked)} />
              {tr('Include sample data', 'নমুনা তথ্য সহ')}
            </label>
          )
        }
      />
      {withSamples && <div className="mb-3"><Alert tone="amber">{tr('Showing figures INCLUDING sample data. Do not use these numbers as evidence.', 'নমুনা তথ্য সহ দেখানো হচ্ছে। এই সংখ্যা প্রমাণ হিসেবে ব্যবহার করবেন না।')}</Alert></div>}

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-stone-500">{tr('Economic', 'অর্থনৈতিক')}</h2>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat value={rupees(stats.money_saved, lang)} label={tr('Money saved by families', 'পরিবারের সাশ্রয়')} sub={tr('new price − price paid', 'নতুন দাম − প্রদত্ত দাম')} />
        <Stat value={rupees(stats.income_earned, lang)} label={tr('Income to local workers', 'স্থানীয় কর্মীদের আয়')} sub={tr('skills + remade products', 'দক্ষতা + পুনর্নির্মিত পণ্য')} tone="amber" />
        <Stat value={num(stats.exchanges_completed, lang)} label={tr('Exchanges completed', 'সম্পন্ন বিনিময়')} tone="sky" />
        <Stat value={`${num(stats.requests_fulfilled, lang)} / ${num(stats.requests_posted, lang)}`} label={tr('Needs fulfilled', 'পূরণ হওয়া প্রয়োজন')} tone="violet" />
      </div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-stone-500">{tr('Environmental', 'পরিবেশগত')}</h2>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat value={`${num(stats.waste_diverted_kg, lang, 1)} kg`} label={tr('Kept out of waste', 'বর্জ্য থেকে রক্ষা')} />
        <Stat value={`${num(stats.material_collected_kg, lang, 1)} kg`} label={tr('Material collected for remaking', 'পুনর্নির্মাণের জন্য সংগৃহীত')} tone="amber" />
        <Stat value={num(stats.batches_converted, lang)} label={tr('Batches turned into products', 'পণ্যে রূপান্তরিত ব্যাচ')} tone="sky" />
        <Stat value={num(stats.products_listed, lang)} label={tr('Products in marketplace', 'বাজারে পণ্য')} tone="violet" />
      </div>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-stone-500">{tr('Participation', 'অংশগ্রহণ')}</h2>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat value={num(stats.members, lang)} label={tr('Members', 'সদস্য')} sub={`${num(stats.verified_members, lang)} ${tr('verified', 'যাচাইকৃত')}`} />
        <Stat value={num(stats.items_listed, lang)} label={tr('Items listed', 'তালিকাভুক্ত জিনিস')} tone="amber" />
        <Stat value={num(stats.skills_listed, lang)} label={tr('Skills listed', 'তালিকাভুক্ত দক্ষতা')} tone="sky" />
        <Stat value={num(stats.seva_hours, lang, 1)} label={tr('Seva hours', 'সেবা ঘণ্টা')} tone="rose" />
      </div>
      {Object.keys(stats.members_by_type).length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2 text-xs text-stone-600">
          {Object.entries(stats.members_by_type).map(([k, c]) => (
            <span key={k} className="rounded-full bg-white px-2.5 py-1 ring-1 ring-stone-200">
              {L(MEMBER_TYPE_LABEL[k as MemberType])}: <b>{num(c, lang)}</b>
            </span>
          ))}
        </div>
      )}

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-stone-500">{tr('Values → measurable outcomes', 'মূল্যবোধ → পরিমাপযোগ্য ফল')}</h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {values.map((x) => (
          <Card key={x.name}>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{x.icon}</span>
              <div>
                <div className="font-bold text-stone-900">{x.name}</div>
                <div className="text-xs text-stone-500">{x.meaning}</div>
              </div>
            </div>
            <div className="mt-3 text-lg font-bold text-emerald-800">{x.metric}</div>
            <div className="text-sm text-stone-600">{x.sub}</div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 text-sm text-stone-600">
        <div className="mb-1 font-semibold text-stone-800">{tr('How these numbers are calculated', 'এই সংখ্যাগুলি কীভাবে হিসাব করা হয়')}</div>
        <ul className="list-disc space-y-1 pl-5">
          <li>{tr('Only exchanges marked completed by the giver or a volunteer are counted.', 'শুধু দাতা বা স্বেচ্ছাসেবক যেগুলি সম্পন্ন চিহ্নিত করেছেন সেগুলিই গণনা হয়।')}</li>
          <li>{tr('Money saved = estimated price if bought new − amount actually paid.', 'সাশ্রয় = নতুন কিনলে আনুমানিক দাম − আসলে প্রদত্ত অর্থ।')}</li>
          <li>{tr('Worker income = service fees + maker share of product sales (price − material cost − platform fee).', 'কর্মীর আয় = পরিষেবা মূল্য + পণ্য বিক্রিতে কারিগরের অংশ (দাম − উপকরণ খরচ − প্ল্যাটফর্ম ফি)।')}</li>
          <li>{tr('Waste kept out = weight of reused items + weight of material collected for remaking.', 'বর্জ্য রক্ষা = পুনর্ব্যবহৃত জিনিসের ওজন + পুনর্নির্মাণে সংগৃহীত উপকরণের ওজন।')}</li>
          <li>{tr('Seva hours count only after admin approval. Sample/demo records are excluded.', 'সেবা ঘণ্টা শুধু অ্যাডমিনের অনুমোদনের পর গণনা হয়। নমুনা তথ্য বাদ দেওয়া হয়।')}</li>
        </ul>
      </Card>
    </div>
  )
}
