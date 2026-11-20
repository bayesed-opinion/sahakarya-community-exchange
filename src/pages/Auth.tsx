import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LangToggle, Logo } from '../components/Layout'
import { Alert, Button, Card, Field, Input, Select } from '../components/ui'
import { useAuth } from '../lib/auth'
import { MEMBER_TYPE_LABEL } from '../lib/constants'
import { errMsg } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { MemberType } from '../lib/types'

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-stone-50">
      <header className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
        <Logo />
        <LangToggle />
      </header>
      <main className="mx-auto max-w-md px-4 pb-10 pt-4">{children}</main>
    </div>
  )
}

export function Login() {
  const { tr } = useLang()
  const { session } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to="/home" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(tr('Wrong email or password.', 'ইমেল বা পাসওয়ার্ড ভুল।'))
    else nav('/home')
  }

  return (
    <Shell>
      <Card>
        <h1 className="mb-4 text-xl font-bold">{tr('Log in', 'লগ ইন')}</h1>
        <form onSubmit={submit} className="space-y-3">
          <Field label={tr('Email', 'ইমেল')}>
            <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label={tr('Password', 'পাসওয়ার্ড')}>
            <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" busy={busy} className="w-full">
            {tr('Log in', 'লগ ইন')}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-stone-600">
          {tr('New here?', 'নতুন?')}{' '}
          <Link to="/register" className="font-semibold text-emerald-700">
            {tr('Create an account', 'অ্যাকাউন্ট খুলুন')}
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-stone-500">
          {tr('Forgot your password? Ask a SAHAKARYA volunteer at the college.', 'পাসওয়ার্ড ভুলে গেছেন? কলেজে সহকার্য স্বেচ্ছাসেবকের সঙ্গে যোগাযোগ করুন।')}
        </p>
      </Card>
    </Shell>
  )
}

export function Register() {
  const { tr, L } = useLang()
  const { session } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    member_type: 'student' as MemberType,
    locality: '',
    college_id_no: '',
  })
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)

  if (session) return <Navigate to="/home" replace />
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (f.phone && !/^\d{10}$/.test(f.phone)) return setError(tr('Phone number must be 10 digits.', 'ফোন নম্বর ১০ সংখ্যার হতে হবে।'))
    if (f.password.length < 6) return setError(tr('Password must be at least 6 characters.', 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'))
    setBusy(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: f.email.trim(),
        password: f.password,
        options: {
          data: {
            full_name: f.full_name.trim(),
            phone: f.phone.trim(),
            member_type: f.member_type,
            locality: f.locality.trim(),
            college_id_no: f.college_id_no.trim(),
          },
        },
      })
      if (error) throw error
      if (data.session) nav('/home')
      else setCheckEmail(true)
    } catch (err) {
      const m = errMsg(err)
      setError(/registered/i.test(m) ? tr('This email is already registered. Please log in.', 'এই ইমেল আগেই নথিভুক্ত। লগ ইন করুন।') : m)
    } finally {
      setBusy(false)
    }
  }

  if (checkEmail)
    return (
      <Shell>
        <Card>
          <Alert tone="green">{tr('Account created. Check your email to confirm, then log in.', 'অ্যাকাউন্ট তৈরি হয়েছে। ইমেল দেখে নিশ্চিত করুন, তারপর লগ ইন করুন।')}</Alert>
          <Link to="/login" className="mt-4 block text-center font-semibold text-emerald-700">
            {tr('Go to log in', 'লগ ইনে যান')}
          </Link>
        </Card>
      </Shell>
    )

  return (
    <Shell>
      <Card>
        <h1 className="text-xl font-bold">{tr('Join SAHAKARYA', 'সহকার্যে যোগ দিন')}</h1>
        <p className="mb-4 mt-1 text-sm text-stone-600">{tr('Takes one minute.', 'এক মিনিট লাগবে।')}</p>
        <form onSubmit={submit} className="space-y-3">
          <Field label={tr('Full name', 'পুরো নাম')}>
            <Input required value={f.full_name} onChange={set('full_name')} autoComplete="name" />
          </Field>
          <Field label={tr('I am a', 'আমি একজন')}>
            <Select value={f.member_type} onChange={set('member_type')}>
              {Object.entries(MEMBER_TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {L(v)}
                </option>
              ))}
            </Select>
          </Field>
          {(f.member_type === 'student' || f.member_type === 'staff') && (
            <Field label={tr('College roll / ID number', 'কলেজ রোল / আইডি নম্বর')} hint={tr('Used by volunteers to verify you.', 'স্বেচ্ছাসেবকরা যাচাই করতে ব্যবহার করবেন।')}>
              <Input value={f.college_id_no} onChange={set('college_id_no')} />
            </Field>
          )}
          <Field label={tr('Locality / para', 'এলাকা / পাড়া')}>
            <Input value={f.locality} onChange={set('locality')} placeholder={tr('e.g. Bonhooghly, Baranagar', 'যেমন বনহুগলি, বরানগর')} />
          </Field>
          <Field label={tr('Mobile number (10 digits)', 'মোবাইল নম্বর (১০ সংখ্যা)')} hint={tr('Shared only with people you exchange with.', 'শুধু যাঁর সঙ্গে বিনিময় করবেন তিনিই দেখতে পাবেন।')}>
            <Input inputMode="numeric" maxLength={10} value={f.phone} onChange={set('phone')} autoComplete="tel-national" />
          </Field>
          <Field label={tr('Email', 'ইমেল')}>
            <Input type="email" required value={f.email} onChange={set('email')} autoComplete="email" />
          </Field>
          <Field label={tr('Choose a password', 'পাসওয়ার্ড দিন')} hint={tr('At least 6 characters.', 'অন্তত ৬ অক্ষর।')}>
            <Input type="password" required value={f.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
          <label className="flex items-start gap-2 text-sm text-stone-700">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-700" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              {tr(
                'I agree that my exchange records (without my phone number) may be used by the college to study and report the community impact of SAHAKARYA.',
                'আমি সম্মত যে আমার বিনিময়ের তথ্য (ফোন নম্বর ছাড়া) কলেজ সহকার্যের সামাজিক প্রভাব বিশ্লেষণ ও প্রতিবেদনের জন্য ব্যবহার করতে পারবে।',
              )}
            </span>
          </label>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" busy={busy} disabled={!consent} className="w-full">
            {tr('Create account', 'অ্যাকাউন্ট খুলুন')}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-stone-600">
          {tr('Already a member?', 'আগেই সদস্য?')}{' '}
          <Link to="/login" className="font-semibold text-emerald-700">
            {tr('Log in', 'লগ ইন')}
          </Link>
        </p>
      </Card>
    </Shell>
  )
}
