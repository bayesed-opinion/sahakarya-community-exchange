import { Link, Navigate } from 'react-router-dom'
import { LangToggle, Logo } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { COLLEGE } from '../lib/constants'
import { num, rupees } from '../lib/format'
import { useLang } from '../lib/i18n'
import { useImpact } from './Impact'

export default function Landing() {
  const { tr, lang, L } = useLang()
  const { session, loading } = useAuth()
  const { stats } = useImpact(false)

  if (!loading && session) return <Navigate to="/home" replace />

  const cycle = [
    { icon: '📦', t: tr('Reuse', 'পুনর্ব্যবহার'), d: tr('Give, lend or sell unused things to neighbours', 'অব্যবহৃত জিনিস প্রতিবেশীকে দিন, ধার দিন বা বিক্রি করুন') },
    { icon: '🛠️', t: tr('Repair', 'মেরামত'), d: tr('Find local tailors, tutors and repair workers', 'স্থানীয় দর্জি, শিক্ষক ও মিস্ত্রি খুঁজুন') },
    { icon: '♻️', t: tr('Remake', 'পুনর্নির্মাণ'), d: tr('Waste becomes new products made by local hands', 'বর্জ্য থেকে স্থানীয় হাতে তৈরি নতুন পণ্য') },
    { icon: '🤝', t: tr('Resell fairly', 'ন্যায্য বিক্রি'), d: tr('Transparent prices; the maker keeps the major share', 'স্বচ্ছ দাম; কারিগর পান মূল অংশ') },
    { icon: '📊', t: tr('Record', 'হিসাব'), d: tr('Every exchange measured: money saved, income, waste avoided', 'প্রতিটি বিনিময়ের হিসাব: সাশ্রয়, আয়, বর্জ্য হ্রাস') },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-stone-50">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Logo />
        <LangToggle />
      </header>

      <section className="mx-auto max-w-5xl px-4 pb-10 pt-6 text-center md:pt-12">
        <p className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          {L(COLLEGE)}
        </p>
        <h1 className="text-3xl font-extrabold leading-tight text-stone-900 md:text-5xl">
          {tr('Nothing wasted.', 'কিছুই নষ্ট নয়।')}
          <br />
          <span className="text-emerald-700">{tr('Everything measured.', 'সবকিছুর হিসাব।')}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-stone-600 md:text-lg">
          {tr(
            'A trusted neighbourhood exchange run with our college: share what you have, find the skills you need, turn waste into income, and see the difference it makes.',
            'কলেজের সঙ্গে পরিচালিত এক বিশ্বস্ত পাড়ার বিনিময় মঞ্চ: যা আছে ভাগ করুন, প্রয়োজনীয় দক্ষতা খুঁজুন, বর্জ্যকে আয়ে বদলান, আর দেখুন তার প্রভাব।',
          )}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/register" className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white shadow hover:bg-emerald-800">
            {tr('Join SAHAKARYA', 'সহকার্যে যোগ দিন')}
          </Link>
          <Link to="/login" className="rounded-xl bg-white px-6 py-3 font-semibold text-stone-800 shadow ring-1 ring-stone-200 hover:bg-stone-50">
            {tr('Log in', 'লগ ইন')}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-10">
        <div className="grid gap-3 md:grid-cols-5">
          {cycle.map((c, i) => (
            <div key={c.t} className="relative rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-stone-200">
              <div className="text-3xl">{c.icon}</div>
              <div className="mt-1 text-xs font-bold text-amber-700">{num(i + 1, lang)}</div>
              <div className="font-bold text-stone-900">{c.t}</div>
              <div className="mt-1 text-xs text-stone-600">{c.d}</div>
            </div>
          ))}
        </div>
      </section>

      {stats && (
        <section className="mx-auto max-w-5xl px-4 pb-10">
          <h2 className="mb-3 text-center text-sm font-bold uppercase tracking-wider text-stone-500">{tr('Live community impact', 'সম্প্রদায়ের প্রভাব — সরাসরি')}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { v: num(stats.members, lang), l: tr('Members', 'সদস্য') },
              { v: num(stats.exchanges_completed, lang), l: tr('Exchanges completed', 'সম্পন্ন বিনিময়') },
              { v: rupees(stats.money_saved, lang), l: tr('Saved by families', 'পরিবারের সাশ্রয়') },
              { v: num(stats.waste_diverted_kg, lang, 1) + ' kg', l: tr('Kept out of waste', 'বর্জ্য থেকে রক্ষা') },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-emerald-800 p-4 text-center text-white">
                <div className="text-2xl font-extrabold tabular-nums">{s.v}</div>
                <div className="text-xs text-emerald-100">{s.l}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="pb-8 text-center text-xs text-stone-500">
        {tr('Seva · Aparigraha · Cooperation · Integrity · Dignity of Labour', 'সেবা · অপরিগ্রহ · সহযোগিতা · সততা · শ্রমের মর্যাদা')}
      </footer>
    </div>
  )
}
