import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { AREAS, TASKS } from './catalog'
import { personalize } from './directory'
import { CODE_ALPHABET, CODE_LENGTH, FAMILY, applies, normalizeCode } from '../shared/logic'
import type { AppState, Employment, Member, Status } from '../shared/types'

interface Env { DB: D1Database; INVITE_CODE: string }
interface Session { memberId: string; familyId: string; tokenHash: string }
type App = { Bindings: Env; Variables: { session: Session } }
type Ctx = Context<App>

const COOKIE = '__Host-klita'
const SESSION_SECONDS = 180 * 24 * 3600
const MAX_FAILURES = 10
const WINDOW_MS = 3600_000
const MAX_MEMBERS = 8

const app = new Hono<App>()

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const fail = (c: Ctx, status: 400 | 401 | 403 | 404 | 409 | 429, error: string) => c.json({ error }, status)

export function randomCode(): string {
  // דגימה עם דחייה, כדי שלכל אות תהיה אותה הסתברות
  const limit = 256 - (256 % CODE_ALPHABET.length)
  let out = ''
  while (out.length < CODE_LENGTH) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < limit && out.length < CODE_LENGTH) out += CODE_ALPHABET[b % CODE_ALPHABET.length]
    }
  }
  return out
}

async function body(c: Ctx): Promise<Record<string, unknown>> {
  const b: unknown = await c.req.json().catch(() => null)
  return b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : {}
}

const ipHash = (c: Ctx) => sha256(`${c.env.INVITE_CODE}|${c.req.header('cf-connecting-ip') ?? 'local'}`)

async function blocked(c: Ctx, ip: string) {
  const row = await c.env.DB.prepare('SELECT COUNT(*) n FROM join_attempts WHERE ip_hash = ? AND attempted_at > ?')
    .bind(ip, Date.now() - WINDOW_MS).first<{ n: number }>()
  return (row?.n ?? 0) >= MAX_FAILURES
}
const recordFailure = (c: Ctx, ip: string) => c.env.DB.batch([
  c.env.DB.prepare('DELETE FROM join_attempts WHERE attempted_at < ?').bind(Date.now() - WINDOW_MS),
  c.env.DB.prepare('INSERT INTO join_attempts VALUES (?, ?)').bind(ip, Date.now()),
])
const TOO_MANY = 'יותר מדי ניסיונות. נסו שוב בעוד שעה.'

async function startSession(c: Ctx, memberId: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    c.env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await sha256(token), memberId, Date.now() + SESSION_SECONDS * 1000),
  ])
  setCookie(c, COOKIE, token, { path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge: SESSION_SECONDS })
}

interface MemberRow { id: string; name: string; employment: Employment | null; works_in_gazit: number; gets_benefits: number }
const toMember = (m: MemberRow): Member => ({ ...m, works_in_gazit: !!m.works_in_gazit, gets_benefits: !!m.gets_benefits })
const bool = (v: number | null) => (v === null ? null : !!v)

async function loadState(c: Ctx): Promise<AppState> {
  const { familyId, memberId } = c.get('session')
  const [f, m, s, d] = await c.env.DB.batch<any>([
    c.env.DB.prepare('SELECT name, code, has_kids, is_renting FROM families WHERE id = ?').bind(familyId),
    c.env.DB.prepare('SELECT id, name, employment, works_in_gazit, gets_benefits FROM members WHERE family_id = ? ORDER BY created_at').bind(familyId),
    c.env.DB.prepare('SELECT task_key, subject, status, docs_ready, note FROM task_states WHERE family_id = ?').bind(familyId),
    c.env.DB.prepare('SELECT json FROM directory WHERE id = 1'),
  ])
  const fam = f.results[0]
  return {
    family: { name: fam.name, code: fam.code, has_kids: bool(fam.has_kids), is_renting: bool(fam.is_renting) },
    members: m.results.map(toMember),
    me: memberId,
    areas: AREAS,
    ...personalize(d.results[0] ? JSON.parse(d.results[0].json) : { contacts: {}, links: {} }),
    states: s.results.map((r: any) => ({ ...r, docs_ready: JSON.parse(r.docs_ready) })),
  }
}

app.use('/api/*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('origin') !== new URL(c.req.url).origin) return fail(c, 403, 'מקור הבקשה לא מורשה.')
  await next()
  c.header('Cache-Control', 'no-store')
})

app.post('/api/families', async c => {
  const b = await body(c)
  const ip = await ipHash(c)
  if (await blocked(c, ip)) return fail(c, 429, TOO_MANY)
  if (!c.env.INVITE_CODE || text(b.invite, 60).toUpperCase() !== c.env.INVITE_CODE.toUpperCase()) {
    await recordFailure(c, ip)
    return fail(c, 403, 'קוד ההזמנה שגוי.')
  }
  const name = text(b.familyName, 40)
  const memberName = text(b.memberName, 30)
  if (!name || !memberName) return fail(c, 400, 'צריך למלא שם משפחה ואת השם שלכם.')
  const familyId = crypto.randomUUID()
  const memberId = crypto.randomUUID()
  for (let i = 0; ; i++) {
    try {
      await c.env.DB.batch([
        c.env.DB.prepare('INSERT INTO families (id, name, code, created_at) VALUES (?, ?, ?, ?)').bind(familyId, name, randomCode(), Date.now()),
        c.env.DB.prepare('INSERT INTO members (id, family_id, name, created_at) VALUES (?, ?, ?, ?)').bind(memberId, familyId, memberName, Date.now()),
      ])
      break
    } catch (e) {
      if (i >= 3) throw e // התנגשות קוד נדירה מאוד
    }
  }
  await startSession(c, memberId)
  return c.json({ ok: true })
})

app.post('/api/join', async c => {
  const b = await body(c)
  const ip = await ipHash(c)
  if (await blocked(c, ip)) return fail(c, 429, TOO_MANY)
  const family = await c.env.DB.prepare('SELECT id, name FROM families WHERE code = ?').bind(normalizeCode(text(b.code, 20))).first<{ id: string; name: string }>()
  if (!family) {
    await recordFailure(c, ip)
    return fail(c, 404, 'הקוד לא נמצא. בדקו שכל 6 האותיות נכונות.')
  }
  const { results } = await c.env.DB.prepare('SELECT id, name FROM members WHERE family_id = ? ORDER BY created_at').bind(family.id).all<{ id: string; name: string }>()
  if (b.memberId === undefined && b.newName === undefined) return c.json({ familyName: family.name, members: results })

  let memberId = results.find(m => m.id === b.memberId)?.id
  if (!memberId) {
    const name = text(b.newName, 30)
    if (!name) return fail(c, 400, 'צריך לבחור שם או להוסיף חדש.')
    if (results.some(m => m.name === name)) return fail(c, 409, 'השם כבר קיים במשפחה. בחרו אותו מהרשימה.')
    if (results.length >= MAX_MEMBERS) return fail(c, 409, 'המשפחה מלאה.')
    memberId = crypto.randomUUID()
    await c.env.DB.prepare('INSERT INTO members (id, family_id, name, created_at) VALUES (?, ?, ?, ?)').bind(memberId, family.id, name, Date.now()).run()
  }
  await startSession(c, memberId)
  return c.json({ ok: true })
})

// מכאן והלאה צריך להיות מחוברים. המשפחה נלקחת תמיד מה-session.
app.use('/api/*', async (c, next) => {
  const token = getCookie(c, COOKIE)
  if (!token) return fail(c, 401, 'צריך להתחבר.')
  const tokenHash = await sha256(token)
  const row = await c.env.DB.prepare('SELECT m.id memberId, m.family_id familyId FROM sessions s JOIN members m ON m.id = s.member_id WHERE s.token_hash = ? AND s.expires_at > ?')
    .bind(tokenHash, Date.now()).first<{ memberId: string; familyId: string }>()
  if (!row) return fail(c, 401, 'צריך להתחבר מחדש.')
  c.set('session', { ...row, tokenHash })
  await next()
})

app.get('/api/state', async c => c.json(await loadState(c)))

app.patch('/api/profile', async c => {
  const b = await body(c)
  const { memberId, familyId } = c.get('session')
  if (!['employed', 'self', 'both', 'none'].includes(b.employment as string)) return fail(c, 400, 'צריך לבחור מצב תעסוקתי.')
  if (![b.works_in_gazit, b.gets_benefits, b.has_kids, b.is_renting].every(v => typeof v === 'boolean')) return fail(c, 400, 'צריך לענות על כל השאלות.')
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE members SET employment = ?, works_in_gazit = ?, gets_benefits = ? WHERE id = ?').bind(b.employment, +(b.works_in_gazit as boolean), +(b.gets_benefits as boolean), memberId),
    c.env.DB.prepare('UPDATE families SET has_kids = ?, is_renting = ? WHERE id = ?').bind(+(b.has_kids as boolean), +(b.is_renting as boolean), familyId),
  ])
  return c.json(await loadState(c))
})

app.put('/api/tasks/:key', async c => {
  const task = TASKS.find(t => t.key === c.req.param('key'))
  if (!task) return fail(c, 404, 'המשימה לא נמצאה.')
  const b = await body(c)
  if (!['todo', 'waiting', 'done', 'na'].includes(b.status as string)) return fail(c, 400, 'מצב לא תקין.')
  const { memberId, familyId } = c.get('session')
  // משימה אישית נשמרת תמיד על המשתמש המחובר, כך שאי אפשר לסמן בשם מישהו אחר
  const subject = task.scope === 'family' ? FAMILY : memberId
  if (task.scope === 'member') {
    const state = await loadState(c)
    if (!applies(task, state.family, state.members.find(m => m.id === memberId)!)) return fail(c, 403, 'המשימה לא רלוונטית לך.')
  }
  const docs = Array.isArray(b.docs_ready) ? task.docs.map(d => d.id).filter(id => (b.docs_ready as unknown[]).includes(id)) : []
  await c.env.DB.prepare(`INSERT INTO task_states VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (family_id, task_key, subject) DO UPDATE SET status = excluded.status, docs_ready = excluded.docs_ready,
    note = excluded.note, updated_by = excluded.updated_by, updated_at = excluded.updated_at`)
    .bind(familyId, task.key, subject, b.status as Status, JSON.stringify(docs), text(b.note, 500), memberId, Date.now()).run()
  return c.json({ ok: true })
})

app.post('/api/family/rotate-code', async c => {
  const { familyId, tokenHash } = c.get('session')
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE families SET code = ? WHERE id = ?').bind(randomCode(), familyId),
    c.env.DB.prepare('DELETE FROM sessions WHERE token_hash <> ? AND member_id IN (SELECT id FROM members WHERE family_id = ?)').bind(tokenHash, familyId),
  ])
  return c.json(await loadState(c))
})

app.post('/api/logout', async c => {
  await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(c.get('session').tokenHash).run()
  deleteCookie(c, COOKIE, { path: '/', secure: true })
  return c.json({ ok: true })
})

app.delete('/api/family', async c => {
  const { familyId } = c.get('session')
  const b = await body(c)
  const row = await c.env.DB.prepare('SELECT code FROM families WHERE id = ?').bind(familyId).first<{ code: string }>()
  if (normalizeCode(text(b.code, 20)) !== row?.code) return fail(c, 400, 'הקוד לא תואם. המשפחה לא נמחקה.')
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sessions WHERE member_id IN (SELECT id FROM members WHERE family_id = ?)').bind(familyId),
    c.env.DB.prepare('DELETE FROM task_states WHERE family_id = ?').bind(familyId),
    c.env.DB.prepare('DELETE FROM members WHERE family_id = ?').bind(familyId),
    c.env.DB.prepare('DELETE FROM families WHERE id = ?').bind(familyId),
  ])
  deleteCookie(c, COOKIE, { path: '/', secure: true })
  return c.json({ ok: true })
})

app.all('/api/*', c => fail(c, 404, 'לא נמצא.'))
app.onError((e, c) => { console.error(e); return c.json({ error: 'משהו השתבש. נסו שוב.' }, 500) })

export default app
