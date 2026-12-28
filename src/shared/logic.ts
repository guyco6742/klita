import type { Family, Member, Task } from './types'

export const FAMILY = 'family'

type FamilyFlags = Pick<Family, 'has_kids' | 'is_renting'>

export function applies(task: Task, family: FamilyFlags, member: Member): boolean {
  switch (task.when) {
    case undefined: return true
    case 'has_kids': return !!family.has_kids
    case 'is_renting': return !!family.is_renting
    case 'employed': return member.employment === 'employed' || member.employment === 'both'
    case 'self': return member.employment === 'self' || member.employment === 'both'
    default: return member[task.when]
  }
}

/** למי שייכת המשימה: 'family', או מזהי בני המשפחה שהיא רלוונטית להם */
export function subjectsOf(task: Task, family: FamilyFlags, members: Member[]): string[] {
  if (task.scope === 'family') return members.some(m => applies(task, family, m)) ? [FAMILY] : []
  return members.filter(m => m.employment && applies(task, family, m)).map(m => m.id)
}

/** בלי I, L, O שמתבלבלות עם ספרות */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ'
export const CODE_LENGTH = 6

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH)
}
