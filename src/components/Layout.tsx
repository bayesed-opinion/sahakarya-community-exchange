import type { ReactNode } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'

export function LangToggle() {
  const { lang, setLang } = useLang()
  return (
    <div className="flex rounded-lg bg-stone-100 p-0.5 text-sm font-semibold">
      {(['bn', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-md px-2.5 py-1 ${lang === l ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-500'}`}
        >
          {l === 'bn' ? 'বাং' : 'EN'}
        </button>
      ))}
    </div>
  )
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-lg font-bold text-white">স</span>
      <span className="leading-tight">
        <span className="block text-base font-bold text-stone-900">সহকার্য</span>
        <span className="block text-[11px] font-semibold tracking-widest text-emerald-700">SAHAKARYA</span>
      </span>
    </Link>
  )
}

export default function Layout({ children }: { children?: ReactNode }) {
  const { tr } = useLang()
  const { profile, isStaff } = useAuth()

  const nav = [
    { to: '/home', icon: '🏠', label: tr('Home', 'হোম') },
    { to: '/browse', icon: '🔍', label: tr('Browse', 'খুঁজুন') },
    { to: '/needs', icon: '🙋', label: tr('Needs', 'প্রয়োজন') },
    { to: '/impact', icon: '📊', label: tr('Impact', 'প্রভাব') },
    { to: '/activity', icon: '👤', label: tr('My activity', 'আমার কাজ') },
  ]
  const extra = [
    { to: '/remake', label: tr('Remake', 'পুনর্নির্মাণ') },
    { to: '/seva', label: tr('Seva hours', 'সেবা ঘণ্টা') },
    ...(isStaff ? [{ to: '/admin', label: tr('Admin', 'অ্যাডমিন') }] : []),
  ]

  return (
    <div className="min-h-screen bg-stone-50 pb-20 md:pb-8">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {[...nav, ...extra].map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-stone-600 hover:bg-stone-100'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LangToggle />
            {profile && (
              <Link to="/profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-900" title={profile.full_name}>
                {profile.full_name.charAt(0).toUpperCase()}
              </Link>
            )}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-stone-100 px-4 py-1.5 md:hidden">
          {extra.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${isActive ? 'bg-emerald-700 text-white' : 'bg-stone-100 text-stone-700'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        {children ?? <Outlet />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-stone-200 bg-white md:hidden">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) => `flex flex-col items-center py-2 text-[11px] font-medium ${isActive ? 'text-emerald-800' : 'text-stone-500'}`}
          >
            <span className="text-lg leading-none">{n.icon}</span>
            <span className="mt-1">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
