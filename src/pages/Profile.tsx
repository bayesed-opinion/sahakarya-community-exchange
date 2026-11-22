import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Badge, Button, Card, Field, Input, PageTitle, Select, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { MEMBER_TYPE_LABEL } from '../lib/constants'
import { errMsg } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { MemberType } from '../lib/types'

export default function Profile() {
  const { tr, L } = useLang()
  const { profile, session, refreshProfile, signOut } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ full_name: '', member_type: 'student' as MemberType, locality: '', college_id_no: '', bio: '', phone: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)

  useEffect(() => {
    if (!profile) return
    supabase
      .from('profile_contacts')
      .select('phone')
      .eq('profile_id', profile.id)
      .maybeSingle()
      .then(({ data }) =>
        setF({
          full_name: profile.full_name,
          member_type: profile.member_type,
          locality: profile.locality ?? '',
          college_id_no: profile.college_id_no ?? '',
          bio: profile.bio ?? '',
          phone: data?.phone ?? '',
        }),
      )
  }, [profile])

  if (!profile) return null

  async function save(e: FormEvent) {
    e.preventDefault()
    setError('')
    setOk(false)
    if (f.phone && !/^\d{10}$/.test(f.phone)) return setError(tr('Phone number must be 10 digits.', 'ফোন নম্বর ১০ সংখ্যার হতে হবে।'))
    setBusy(true)
    try {
      const p = await supabase
        .from('profiles')
        .update({
          full_name: f.full_name.trim(),
          member_type: f.member_type,
          locality: f.locality.trim() || null,
          college_id_no: f.college_id_no.trim() || null,
          bio: f.bio.trim() || null,
        })
        .eq('id', profile!.id)
      if (p.error) throw p.error
      const c = await supabase.from('profile_contacts').upsert({ profile_id: profile!.id, phone: f.phone || null })
      if (c.error) throw c.error
      await refreshProfile()
      setOk(true)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title={tr('My profile', 'আমার প্রোফাইল')} />
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-bold">{profile.full_name}</span>
          {profile.verified ? <Badge tone="green">✓ {tr('Verified', 'যাচাইকৃত')}</Badge> : <Badge tone="amber">{tr('Not verified', 'অযাচাইকৃত')}</Badge>}
          {profile.role !== 'member' && <Badge tone="violet">{profile.role === 'admin' ? tr('Admin', 'অ্যাডমিন') : tr('Volunteer', 'স্বেচ্ছাসেবক')}</Badge>}
        </div>
        <div className="mt-1 text-sm text-stone-500">{session?.user.email}</div>
      </Card>
      <Card>
        <form onSubmit={save} className="space-y-3">
          <Field label={tr('Full name', 'পুরো নাম')}>
            <Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr('I am a', 'আমি একজন')}>
              <Select value={f.member_type} onChange={(e) => setF({ ...f, member_type: e.target.value as MemberType })}>
                {Object.entries(MEMBER_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {L(v)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={tr('Mobile', 'মোবাইল')}>
              <Input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </Field>
            <Field label={tr('Locality', 'এলাকা')}>
              <Input value={f.locality} onChange={(e) => setF({ ...f, locality: e.target.value })} />
            </Field>
            <Field label={tr('College ID', 'কলেজ আইডি')}>
              <Input value={f.college_id_no} onChange={(e) => setF({ ...f, college_id_no: e.target.value })} />
            </Field>
          </div>
          <Field label={tr('About me / my skills', 'আমার সম্পর্কে / দক্ষতা')}>
            <TextArea rows={2} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
          </Field>
          {error && <Alert>{error}</Alert>}
          {ok && <Alert tone="green">{tr('Saved.', 'সংরক্ষিত।')}</Alert>}
          <Button type="submit" busy={busy} className="w-full">
            {tr('Save', 'সংরক্ষণ')}
          </Button>
        </form>
      </Card>
      <Button
        variant="danger"
        className="mt-4 w-full"
        onClick={async () => {
          await signOut()
          nav('/')
        }}
      >
        {tr('Log out', 'লগ আউট')}
      </Button>
    </div>
  )
}
