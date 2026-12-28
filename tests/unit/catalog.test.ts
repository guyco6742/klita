import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AREAS, ROLES, TASKS } from '../../src/server/catalog'
import { personalize } from '../../src/server/directory'
import { randomCode } from '../../src/server/index'
import { FAMILY, normalizeCode, subjectsOf } from '../../src/shared/logic'
import type { Directory, Member } from '../../src/shared/types'

const member = (id: string, x: Partial<Member> = {}): Member => ({ id, name: id, employment: 'employed', works_in_gazit: false, gets_benefits: false, ...x })
const example: Directory = JSON.parse(readFileSync('directory.example.json', 'utf8'))
const task = (key: string) => TASKS.find(t => t.key === key)!
const none = { has_kids: false, is_renting: false }

describe('קטלוג', () => {
  it('מכסה את כל 15 הצ\'קבוקסים בדף', () => {
    const covered = new Set(TASKS.flatMap(t => t.covers))
    expect([...covered].sort((a, b) => a - b)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1))
  })
  it('26 משימות, מפתחות ייחודיים והפניות תקינות', () => {
    const keys = TASKS.map(t => t.key)
    expect(new Set(keys).size).toBe(26)
    for (const t of TASKS) {
      expect(ROLES.some(r => r.id === t.contact), t.key).toBe(true)
      if (t.after) expect(keys).toContain(t.after)
      expect(new Set(t.docs.map(d => d.id)).size).toBe(t.docs.length)
    }
    for (const r of ROLES) expect(AREAS).toContain(r.area)
  })
  it('הקוד הציבורי לא מכיל טלפונים, מיילים או קישורי Drive', () => {
    const src = readFileSync('src/server/catalog.ts', 'utf8') + readFileSync('directory.example.json', 'utf8')
    expect(src).not.toMatch(/\b0\d{1,2}-?\d{7}\b|@(?!example\.com)[\w-]+\.|drive\.google/)
  })
  it('שמות אנשי הקשר מוחלפים בכל הטקסטים', () => {
    const out = personalize(example)
    expect(JSON.stringify(out)).not.toMatch(/\{(\w+)\}(?!")/)
    expect(out.tasks.find(t => t.key === 'model-mail')!.mail!.body).toContain('קשר1')
    expect(out.contacts[0].phones[0]).toBe('04-6769000')
  })
  it('לא מציג ניידים פרטיים', () => {
    const p = { name: 'א', short: 'א', phone: '050-0000000' }
    const [a, b] = personalize({ contacts: { payroll: p, budgets: { ...p, ext: '9001' } }, links: {} }).contacts
    expect(a.phones).toEqual([])
    expect(b.phones).toEqual(['04-6769001'])
  })
  it('עובד גם בלי אנשי קשר במסד', () => {
    const out = personalize({ contacts: {}, links: {} })
    expect(out.contacts[0].name).toBe(ROLES[0].role)
    expect(out.contacts[0].missing).toBeTruthy()
  })
})

describe('התאמת משימות', () => {
  it('שכיר, עצמאי, שניהם ולא עובד', () => {
    const of = (key: string, employment: Member['employment']) => subjectsOf(task(key), none, [member('a', { employment })])
    expect(of('salary-employer', 'employed')).toEqual(['a'])
    expect(of('salary-employer', 'both')).toEqual(['a'])
    expect(of('salary-employer', 'self')).toEqual([])
    expect(of('self-hr', 'self')).toEqual(['a'])
    expect(of('self-hr', 'employed')).toEqual([])
    expect(of('self-hr', 'none')).toEqual([])
    expect(of('id-copy', 'none')).toEqual(['a'])
  })
  it('משימה משפחתית מופיעה פעם אחת, ולפי תשובות המשפחה', () => {
    const two = [member('a'), member('b')]
    expect(subjectsOf(task('model-mail'), none, two)).toEqual([FAMILY])
    expect(subjectsOf(task('rent'), none, two)).toEqual([])
    expect(subjectsOf(task('rent'), { ...none, is_renting: true }, two)).toEqual([FAMILY])
  })
})

describe('קוד משפחה', () => {
  it('6 אותיות בלי I, L, O', () => { for (let i = 0; i < 500; i++) expect(randomCode()).toMatch(/^[A-HJKMNP-Z]{6}$/) })
  it('מנקה הקלדה', () => expect(normalizeCode(' kt-rm wbx')).toBe('KTRMWB'))
})
