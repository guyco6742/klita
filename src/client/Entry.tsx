import { useState, type FormEvent } from 'react'
import { CODE_LENGTH, normalizeCode } from '../shared/logic'
import type { AppState, Employment, Member } from '../shared/types'
import { api } from './api'
import type { Store } from './store'

function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = (fn: () => Promise<unknown>) => async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true); setError('')
    try { await fn() } catch (x) { setError((x as Error).message) } finally { setBusy(false) }
  }
  return { busy, error, run }
}
const Err = ({ text }: { text: string }) => <p className="error" role="alert">{text}</p>

export function Welcome({ store }: { store: Store }) {
  const [view, setView] = useState<'join' | 'create'>('join')
  const [code, setCode] = useState('')
  const [found, setFound] = useState<{ familyName: string; members: Pick<Member, 'id' | 'name'>[] } | null>(null)
  const [newName, setNewName] = useState('')
  const [form, setForm] = useState({ familyName: '', memberName: '', invite: '' })
  const { busy, error, run } = useSubmit()

  const find = run(async () => setFound(await api('POST', 'join', { code })))
  const enter = (who: { memberId?: string; newName?: string }) => run(async () => { await api('POST', 'join', { code, ...who }); await store.refresh() })
  const create = run(async () => { await api('POST', 'families', form); await store.refresh() })
  const field = (key: keyof typeof form, label: string, hint?: string) => (
    <label className="field">{label}
      <input value={form[key]} required maxLength={40} autoComplete="off" onChange={e => setForm({ ...form, [key]: e.target.value })} />
      {hint && <small>{hint}</small>}
    </label>
  )

  if (found) return (
    <main className="entry">
      <h1>{found.familyName}</h1>
      <p className="lead">מי נכנס עכשיו?</p>
      {found.members.map(m => <button key={m.id} className="btn" disabled={busy} onClick={enter({ memberId: m.id })}>{m.name}</button>)}
      <form className="panel" onSubmit={enter({ newName })}>
        <label className="field">עוד לא ברשימה?
          <input value={newName} required maxLength={30} placeholder="השם שלך" onChange={e => setNewName(e.target.value)} />
        </label>
        <button className="btn primary" disabled={busy}>הוספה וכניסה</button>
      </form>
      {error && <Err text={error} />}
      <button className="text" onClick={() => setFound(null)}>חזרה</button>
    </main>
  )

  if (view === 'create') return (
    <main className="entry">
      <h1>משפחה חדשה</h1>
      <form className="panel" onSubmit={create}>
        {field('familyName', 'שם המשפחה')}
        {field('memberName', 'השם שלך')}
        {field('invite', 'קוד הזמנה', 'הקוד שקיבלתם יחד עם הקישור לאפליקציה.')}
        <button className="btn primary" disabled={busy}>פתיחת המשפחה</button>
      </form>
      {error && <Err text={error} />}
      <button className="text" onClick={() => setView('join')}>חזרה</button>
    </main>
  )

  return (
    <main className="entry">
      <div className="hero">
        <h1>התקבלתם.<br />עכשיו הטפסים.</h1>
        <p className="lead">כל מה שצריך להסדיר עם הקיבוץ, לפי האדם שמטפל בזה.</p>
      </div>
      {store.offline && <Err text="אין חיבור לרשת. כדי להיכנס צריך להיות מחוברים." />}
      <form className="panel" onSubmit={find}>
        <label className="field">יש לכם קוד משפחה?
          <input className="code-input" dir="ltr" value={code} required minLength={CODE_LENGTH} placeholder="ABCDEF" autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onChange={e => setCode(normalizeCode(e.target.value))} />
        </label>
        <button className="btn primary" disabled={busy || code.length < CODE_LENGTH}>הצטרפות למשפחה</button>
      </form>
      {error && <Err text={error} />}
      <button className="btn" onClick={() => setView('create')}>פתיחת משפחה חדשה</button>
    </main>
  )
}

export function CodeCard({ app, store }: { app: AppState; store: Store }) {
  const text = `הצטרפו למשפחה שלנו באפליקציית הקליטה: ${location.origin}\nקוד המשפחה: ${app.family.code}`
  return (
    <div className="stack">
      <div className="code" dir="ltr" data-testid="family-code">{app.family.code}</div>
      <p className="muted">מי שמקליד את הקוד מצטרף למשפחה ורואה את אותה רשימה. שמרו אותו כמו סיסמה.</p>
      <div className="pair">
        <a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>שליחה בוואטסאפ</a>
        <button className="btn" onClick={() => navigator.clipboard.writeText(app.family.code).then(() => store.setMessage('הקוד הועתק.'), () => store.setMessage('ההעתקה נחסמה. אפשר לסמן את הקוד ולהעתיק.'))}>העתקת הקוד</button>
      </div>
    </div>
  )
}

const JOBS: [Employment, string][] = [['employed', 'שכיר/ה'], ['self', 'עצמאי/ת'], ['both', 'גם וגם'], ['none', 'לא עובד/ת כרגע']]

export function Profile({ app, store, onDone, submitLabel }: { app: AppState; store: Store; onDone: () => void; submitLabel: string }) {
  const me = app.members.find(m => m.id === app.me)!
  const [job, setJob] = useState<Employment | null>(me.employment)
  const first = me.employment === null
  const [q, setQ] = useState<Record<string, boolean | null>>({
    works_in_gazit: first ? null : me.works_in_gazit, gets_benefits: first ? null : me.gets_benefits,
    has_kids: app.family.has_kids, is_renting: app.family.is_renting,
  })
  const { busy, error, run } = useSubmit()
  const save = run(async () => { store.setApp(await api<AppState>('PATCH', 'profile', { employment: job, ...q })); onDone() })
  const ask = (key: string, label: string, hint?: string) => (
    <fieldset className="ask">
      <legend>{label}{hint && <small>{hint}</small>}</legend>
      <div>{([[true, 'כן'], [false, 'לא']] as const).map(([v, t]) => (
        <label key={t} className="chip"><input type="radio" name={key} checked={q[key] === v} onChange={() => setQ({ ...q, [key]: v })} />{t}</label>
      ))}</div>
    </fieldset>
  )
  const complete = job !== null && Object.values(q).every(v => v !== null)
  return (
    <form className="stack" onSubmit={save}>
      <fieldset className="jobs">
        <legend>מה המצב התעסוקתי שלך?</legend>
        {JOBS.map(([v, t]) => <label key={v} className="chip big"><input type="radio" name="job" checked={job === v} onChange={() => setJob(v)} />{t}</label>)}
      </fieldset>
      <div className="panel asks">
        {ask('works_in_gazit', 'עובד/ת בתוך גזית?')}
        {ask('gets_benefits', 'מקבל/ת קצבה או פיצוי?', 'ביטוח לאומי, אובדן כושר עבודה וכדומה')}
        {ask('has_kids', 'יש לכם ילדים בחינוך בגזית?', 'תשובה משותפת לכל המשפחה')}
        {ask('is_renting', 'גרים בשכירות בגזית?', 'תשובה משותפת לכל המשפחה')}
      </div>
      {error && <Err text={error} />}
      <button className="btn primary" disabled={!complete || busy || store.offline}>{submitLabel}</button>
      {!complete && <p className="muted center">צריך לענות על כל השאלות כדי להמשיך.</p>}
    </form>
  )
}
