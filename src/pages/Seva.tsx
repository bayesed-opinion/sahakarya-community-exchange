import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Alert, Badge, Button, Card, Empty, Field, Input, PageTitle, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { date, errMsg, num } from '../lib/format'
import { useLang } from '../lib/i18n'
import { supabase } from '../lib/supabase'
import type { SevaHours } from '../lib/types'

export const SEVA_SELECT = '*, volunteer:profiles!seva_hours_volunteer_id_fkey(id, full_name)'

export default function Seva() {
  const { tr, lang } = useLang()
  const { profile } = useAuth()
  const [rows, setRows] = useState<SevaHours[] | null>(null)
  const [f, setF] = useState({ activity: '', hours: '', served_on: new Date().toISOString().slice(0, 10) })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('seva_hours').select(SEVA_SELECT).order('served_on', { ascending: false }).limit(200)
    setRows((data as SevaHours[]) ?? [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setOk(false)
    const { error } = await supabase.from('seva_hours').insert({
      volunteer_id: profile!.id,
      activity: f.activity.trim(),
      hours: Number(f.hours),
      served_on: f.served_on,
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else {
      setOk(true)
      setF({ ...f, activity: '', hours: '' })
      load()
    }
  }

  const mine = (rows ?? []).filter((r) => r.volunteer_id === profile?.id)
  const myApproved = mine.filter((r) => r.approved).reduce((s, r) => s + Number(r.hours), 0)

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={tr('Seva hours', 'সেবা ঘণ্টা')} subtitle={tr('Time given to run SAHAKARYA: staffing the Corner, helping members register, collecting material.', 'সহকার্য চালাতে দেওয়া সময়: কর্নারে থাকা, সদস্যদের নথিভুক্তিতে সাহায্য, উপকরণ সংগ্রহ।')} />
      <Card className="mb-4">
        <form onSubmit={submit} className="space-y-3">
          <Field label={tr('What did you do?', 'কী করেছেন?')}>
            <Input required value={f.activity} onChange={(e) => setF({ ...f, activity: e.target.value })} placeholder={tr('e.g. Staffed Sahakarya Corner, registered 6 residents', 'যেমন সহকার্য কর্নারে ছিলাম, ৬ জন বাসিন্দাকে নথিভুক্ত করেছি')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr('Hours', 'ঘণ্টা')}>
              <Input type="number" min="0.5" max="12" step="0.5" required value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} />
            </Field>
            <Field label={tr('Date', 'তারিখ')}>
              <Input type="date" required value={f.served_on} onChange={(e) => setF({ ...f, served_on: e.target.value })} />
            </Field>
          </div>
          {error && <Alert>{error}</Alert>}
          {ok && <Alert tone="green">{tr('Logged. It counts once an admin approves it.', 'নথিভুক্ত হয়েছে। অ্যাডমিন অনুমোদন দিলে গণনা হবে।')}</Alert>}
          <Button type="submit" busy={busy} className="w-full">
            {tr('Log hours', 'ঘণ্টা নথিভুক্ত করুন')}
          </Button>
        </form>
      </Card>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold text-stone-900">{tr('Seva log', 'সেবার খাতা')}</h2>
        <span className="text-sm text-stone-600">
          {tr('My approved hours', 'আমার অনুমোদিত ঘণ্টা')}: <b>{num(myApproved, lang, 1)}</b>
        </span>
      </div>
      {rows === null ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>{tr('No seva logged yet.', 'এখনও কোনো সেবা নথিভুক্ত হয়নি।')}</Empty>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-white p-3 text-sm ring-1 ring-stone-200">
              <div className="min-w-0">
                <div className="truncate font-medium text-stone-900">{r.activity}</div>
                <div className="text-xs text-stone-500">
                  {r.volunteer?.full_name} · {date(r.served_on, lang)}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <b>{num(r.hours, lang, 1)} {tr('h', 'ঘ')}</b>
                {r.approved ? <Badge tone="green">✓</Badge> : <Badge tone="amber">{tr('pending', 'অপেক্ষমাণ')}</Badge>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
