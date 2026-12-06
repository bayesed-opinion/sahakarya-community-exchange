import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Label } from './constants'

export type Lang = 'en' | 'bn'

interface LangCtx {
  lang: Lang
  setLang: (l: Lang) => void
  /** Inline translation: tr('English text', 'বাংলা লেখা') */
  tr: (en: string, bn: string) => string
  /** Pick the right language from a {en, bn} label */
  L: (label: Label | undefined) => string
}

const Ctx = createContext<LangCtx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'bn')

  useEffect(() => {
    localStorage.setItem('lang', lang)
    document.documentElement.lang = lang
  }, [lang])

  const value: LangCtx = {
    lang,
    setLang,
    tr: (en, bn) => (lang === 'bn' ? bn : en),
    L: (label) => (label ? label[lang] : ''),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLang() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useLang outside LangProvider')
  return c
}
