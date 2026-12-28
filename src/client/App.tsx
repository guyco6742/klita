import { useEffect, useRef, useState } from 'react'
import { FAMILY, subjectsOf } from '../shared/logic'
import type { AppState, Contact, Status, Task } from '../shared/types'
import { api } from './api'
import { CodeCard, Profile, Welcome } from './Entry'
import { Check, Gear, Mail, Out, Phone } from './icons'
import { stateOf, useStore, type Store } from './store'

const STATUS: Record<Status, string> = { todo: 'לביצוע', waiting: 'ממתין לתשובה', done: 'בוצע', na: 'לא רלוונטי' }

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}
const go = (hash: string) => { location.hash = hash }

interface Row { task: Task; subjects: string[]; mine: string | null }
function rowsOf(app: AppState): Row[] {
  return app.tasks.map(task => {
    const subjects = subjectsOf(task, app.family, app.members)
    return { task, subjects, mine: subjects.includes(FAMILY) ? FAMILY : subjects.includes(app.me) ? app.me : null }
  }).filter(r => r.subjects.length)
}

export function App() {
  const store = useStore()
  const hash = useHash()
  const { app } = store
  let page: React.ReactNode = null
  if (!store.ready) page = <main className="entry"><p className="lead">טוען...</p></main>
  else if (!app) page = <Welcome store={store} />
  else if (!app.members.find(m => m.id === app.me)?.employment) page = <Onboarding app={app} store={store} />
  else if (hash === '#settings') page = <Settings app={app} store={store} />
  else page = <Board app={app} store={store} selected={hash.startsWith('#task/') ? hash.slice(6) : null} />
  return <>
    {app && store.offline && <div className="offline" role="status">אין חיבור לרשת. אפשר לקרוא, אבל לא לשנות.</div>}
    {page}
    <div className="toast" role="status" data-show={!!store.message}>{store.message}</div>
  </>
}

function Onboarding({ app, store }: { app: AppState; store: Store }) {
  const [step, setStep] = useState(app.members.length === 1 ? 'code' : 'profile')
  return (
    <main className="entry">
      {step === 'code' ? <>
        <h1>המשפחה נפתחה</h1>
        <CodeCard app={app} store={store} />
        <button className="btn primary" onClick={() => setStep('profile')}>המשך</button>
      </> : <>
        <h1>כמה שאלות לפני שמתחילים</h1>
        <p className="lead">לפי התשובות נציג רק משימות שרלוונטיות לך.</p>
        <Profile app={app} store={store} submitLabel="לרשימה שלי" onDone={() => go('')} />
      </>}
    </main>
  )
}

type Filter = 'all' | 'mine' | 'waiting'
function Board({ app, store, selected }: { app: AppState; store: Store; selected: string | null }) {
  const [filter, setFilter] = useState<Filter>('all')
  const rows = rowsOf(app)
  const mine = rows.filter(r => r.mine).map(r => ({ ...r, status: stateOf(app, r.task.key, r.mine!).status }))
  const relevant = mine.filter(r => r.status !== 'na')
  const done = relevant.filter(r => r.status === 'done').length
  const count = (area: string) => {
    const inArea = relevant.filter(r => app.contacts.find(c => c.id === r.task.contact)?.area === area)
    return `${inArea.filter(r => r.status === 'done').length}/${inArea.length}`
  }
  const visible = rows.filter(r =>
    filter === 'all' || (filter === 'mine' && r.mine === app.me) || (filter === 'waiting' && r.subjects.some(s => stateOf(app, r.task.key, s).status === 'waiting')))
  const groups = app.areas.map(area => ({
    area,
    cards: app.contacts.filter(c => c.area === area).map(contact => ({ contact, rows: visible.filter(r => r.task.contact === contact.id) })).filter(c => c.rows.length),
  })).filter(g => g.cards.length)
  const open = rows.find(r => r.task.key === selected)

  return (
    <div className="board" data-open={!!open}>
      <header className="side">
        <div className="side-top">
          <h1>{app.family.name}</h1>
          <button className="icon dark" aria-label="הגדרות" onClick={() => go('settings')}><Gear /></button>
        </div>
        <p className="score"><b data-testid="done-count">{done}</b> מתוך {relevant.length} משימות בוצעו</p>
        <div className="bar" role="progressbar" aria-label="התקדמות" aria-valuemin={0} aria-valuemax={relevant.length} aria-valuenow={done}><i style={{ width: `${relevant.length ? done / relevant.length * 100 : 0}%` }} /></div>
        <nav className="areas" aria-label="אזורים">
          {groups.map(g => <button key={g.area} onClick={() => document.getElementById(`area-${g.area}`)?.scrollIntoView({ block: 'start' })}><span>{g.area}</span><span>{count(g.area)}</span></button>)}
        </nav>
        <Links app={app} />
      </header>
      <main className="list">
        <div className="filters" role="group" aria-label="סינון">
          {([['all', 'הכול'], ['mine', 'אישי שלי'], ['waiting', 'ממתין לתשובה']] as const).map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        {groups.map(g => (
          <section key={g.area} id={`area-${g.area}`}>
            <h2>{g.area}</h2>
            {g.cards.map(c => (
              <article key={c.contact.id} className="card">
                <ContactHead contact={c.contact} />
                {c.rows.map(r => <TaskRow key={r.task.key} app={app} store={store} row={r} active={r.task.key === selected} />)}
              </article>
            ))}
          </section>
        ))}
        {!groups.length && <p className="empty">{filter === 'waiting' ? 'אף משימה לא ממתינה לתשובה.' : 'אין כאן משימות.'}</p>}
        <div className="only-mobile"><Links app={app} /></div>
      </main>
      <aside className="detail">
        {open ? <Detail key={open.task.key} app={app} store={store} row={open} /> : <p className="empty">בחרו משימה כדי לראות מה עושים ומה מביאים.</p>}
      </aside>
    </div>
  )
}

function Links({ app }: { app: AppState }) {
  const links = Object.values(app.links)
  if (!links.length) return null
  return (
    <div className="links"><h2>מסמכי הקיבוץ</h2>
      {links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noreferrer"><Out />{l.title}</a>)}
    </div>
  )
}

function ContactHead({ contact }: { contact: Contact }) {
  return (
    <div className="contact">
      <div><h3>{contact.name}</h3><p>{contact.role}</p>{contact.missing && <p className="warn">{contact.missing}</p>}</div>
      <div className="contact-actions">
        {contact.phones[0] && <a className="icon" href={`tel:${contact.phones[0].replace(/-/g, '')}`} aria-label={`התקשרות אל ${contact.name}`}><Phone /></a>}
        {contact.email && <a className="icon" href={`mailto:${contact.email}`} aria-label={`מייל אל ${contact.name}`}><Mail /></a>}
      </div>
    </div>
  )
}

const nameOf = (app: AppState, id: string) => app.members.find(m => m.id === id)?.name ?? ''

function TaskRow({ app, store, row, active }: { app: AppState; store: Store; row: Row; active: boolean }) {
  const { task, mine } = row
  const st = mine ? stateOf(app, task.key, mine) : null
  const after = app.tasks.find(t => t.key === task.after)
  const afterRow = rowsOf(app).find(r => r.task.key === task.after)
  const blocked = afterRow?.mine && !['done', 'na'].includes(stateOf(app, afterRow.task.key, afterRow.mine).status)
  const others = row.subjects.filter(s => s !== FAMILY && s !== app.me).map(s => `${nameOf(app, s)}: ${STATUS[stateOf(app, task.key, s).status]}`)
  const sub = [
    mine === FAMILY ? 'משפחתי' : mine ? 'אישי' : null,
    st && ['waiting', 'na'].includes(st.status) ? STATUS[st.status] : null,
    st && st.status === 'todo' && blocked ? `אחרי: ${after!.title}` : null,
    st && st.status !== 'done' && task.docs.length ? `מסמכים ${st.docs_ready.length}/${task.docs.length}` : null,
    ...others,
  ].filter(Boolean).join(' · ')
  return (
    <div className="row" data-status={st?.status ?? 'other'} data-active={active} data-testid={`row-${task.key}`}>
      {st ? (
        <button className="tick" role="checkbox" aria-checked={st.status === 'done'} aria-label={task.title} disabled={store.offline}
          onClick={() => store.updateTask(task, { status: st.status === 'done' ? 'todo' : 'done' })}><span>{st.status === 'done' && <Check />}</span></button>
      ) : <span className="tick" aria-hidden="true"><span /></span>}
      <a href={`#task/${task.key}`}>
        <span className="title">{task.title}{task.badge && <em>{task.badge}</em>}</span>
        <span className="sub">{sub}</span>
      </a>
    </div>
  )
}

function Detail({ app, store, row }: { app: AppState; store: Store; row: Row }) {
  const { task, mine } = row
  const contact = app.contacts.find(c => c.id === task.contact)!
  const st = stateOf(app, task.key, mine ?? '')
  const locked = !mine || store.offline
  const [note, setNote] = useState(st.note)
  const saved = useRef(st.note)
  const heading = useRef<HTMLHeadingElement>(null)
  const saveNote = () => {
    if (locked || note.trim() === saved.current) return
    saved.current = note.trim()
    store.updateTask(task, { note: note.trim() })
  }
  const flush = useRef(saveNote)
  flush.current = saveNote
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (matchMedia('(max-width: 999px)').matches) scrollTo(0, 0)
    return () => flush.current() // יציאה באמצע הקלדה לא מאבדת את ההערה
  }, [])
  const tips = [...task.steps, ...task.docs].some(l => l.tip)
  const mail = task.mail && contact.email && `mailto:${contact.email}?subject=${encodeURIComponent(task.mail.subject)}&body=${encodeURIComponent(task.mail.body.replace(/\n/g, '\r\n'))}`
  return (
    <div className="stack">
      <a className="back" href="#">חזרה לרשימה</a>
      <div><p className="muted">{contact.name}, {task.scope === 'family' ? 'משימה משפחתית' : 'משימה אישית'}</p><h2 className="detail-title" tabIndex={-1} ref={heading}>{task.title}</h2></div>
      {!mine && <p className="notice">המשימה הזו לא רלוונטית לך. אפשר לקרוא, והסימון נשאר אצל {row.subjects.map(s => nameOf(app, s)).join(', ')}.</p>}
      {task.verify && <p className="notice"><b>דורש אימות:</b> {task.verify}</p>}
      <div><h3>מה עושים</h3><ol>{task.steps.map((s, i) => <li key={i}>{s.text}{s.tip && <sup>*</sup>}</li>)}</ol></div>
      {task.docs.length > 0 && <div><h3>מה מביאים</h3>{task.docs.map(d => {
        const on = st.docs_ready.includes(d.id)
        return <label key={d.id} className="doc"><input type="checkbox" checked={on} disabled={locked}
          onChange={() => store.updateTask(task, { docs_ready: on ? st.docs_ready.filter(x => x !== d.id) : [...st.docs_ready, d.id] })} /><span className="box"><Check /></span><span>{d.text}{d.tip && <sup>*</sup>}</span></label>
      })}</div>}
      {tips && <p className="muted">* המלצה מעשית שלא כתובה בדף הקיבוץ. כדאי לאמת מול איש הקשר.</p>}
      <div className="actions">
        {contact.phones.map(p => <a key={p} className="btn" href={`tel:${p.replace(/-/g, '')}`}><Phone /><span dir="ltr">{p}</span></a>)}
        {(mail || contact.email) && <a className="btn" href={mail || `mailto:${contact.email}`}><Mail />{mail ? 'מייל עם נוסח מוכן' : 'שליחת מייל'}</a>}
        {task.copyText && <button className="btn" onClick={() => navigator.clipboard.writeText(task.copyText!).then(() => store.setMessage('הנוסח הועתק. אפשר להדביק במייל למעסיק.'), () => store.setMessage('ההעתקה נחסמה בדפדפן.'))}>העתקת נוסח מוכן למעסיק</button>}
        {task.links?.map(id => app.links[id]).filter(l => !!l).map(l => <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer"><Out />{l.title}</a>)}
      </div>
      {contact.missing && <p className="notice">{contact.missing}</p>}
      {mine && <>
        <fieldset className="status" disabled={locked}><legend>מצב</legend>
          {(Object.keys(STATUS) as Status[]).map(s => <label key={s} className="chip"><input type="radio" name="status" checked={st.status === s} onChange={() => store.updateTask(task, { status: s })} />{STATUS[s]}</label>)}
        </fieldset>
        <label className="field">הערה
          <textarea rows={3} maxLength={500} value={note} disabled={locked} placeholder="למשל: לחזור לשכר ב-5 לחודש" onChange={e => setNote(e.target.value)} onBlur={saveNote} />
          <small>בלי מספרי חשבון, ת.ז. או מידע רפואי. {task.scope === 'member' && 'גם שאר המשפחה יכולה לראות.'}</small>
        </label>
      </>}
      {row.subjects.filter(s => s !== FAMILY && s !== app.me).map(s => {
        const o = stateOf(app, task.key, s)
        return <p key={s} className="other"><b>{nameOf(app, s)}:</b> {STATUS[o.status]}{o.note && `. ${o.note}`}</p>
      })}
    </div>
  )
}

function Settings({ app, store }: { app: AppState; store: Store }) {
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const act = async (fn: () => Promise<void>) => {
    setBusy(true)
    try { await fn() } catch (e) { store.setMessage((e as Error).message) } finally { setBusy(false) }
  }
  const leave = () => { store.setApp(null); go('') }
  const off = busy || store.offline
  return (
    <main className="entry settings">
      <a className="back" href="#">חזרה לרשימה</a>
      <h1>הגדרות</h1>
      <section className="stack"><h2>קוד המשפחה</h2><CodeCard app={app} store={store} />
        <button className="btn" disabled={off} onClick={() => act(async () => { store.setApp(await api<AppState>('POST', 'family/rotate-code', {})); store.setMessage('הקוד הוחלף, ושאר המכשירים נותקו.') })}>החלפת הקוד וניתוק שאר המכשירים</button>
      </section>
      <section className="stack"><h2>הפרטים שלך, {nameOf(app, app.me)}</h2><Profile app={app} store={store} submitLabel="שמירה" onDone={() => { store.setMessage('נשמר.'); go('') }} /></section>
      <section className="stack"><h2>יציאה</h2>
        <button className="btn" disabled={off} onClick={() => act(async () => { await api('POST', 'logout', {}); leave() })}>ניתוק המכשיר הזה</button>
      </section>
      <section className="stack"><h2>מחיקת המשפחה</h2>
        <p className="muted">כל הסימונים וההערות של כולכם יימחקו, בלי אפשרות לשחזר. כדי לאשר, הקלידו את קוד המשפחה.</p>
        <label className="field">קוד המשפחה<input dir="ltr" value={confirm} autoComplete="off" onChange={e => setConfirm(e.target.value.toUpperCase())} /></label>
        <button className="btn danger" disabled={off || confirm !== app.family.code} onClick={() => act(async () => { await api('DELETE', 'family', { code: confirm }); leave() })}>מחיקת המשפחה</button>
      </section>
    </main>
  )
}
