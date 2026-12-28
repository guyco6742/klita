import type { AppState, Contact, Directory } from '../shared/types'
import { ROLES, TASKS } from './catalog'

/** בטלפוני הקיבוץ רשומה רק שלוחה בת 4 ספרות. הקידומת אומתה ב-12/2026. */
const EXT_PREFIX = '04-676'

/** מחבר את הקטלוג הציבורי עם השמות, הטלפונים והקישורים שבמסד */
export function personalize(dir: Directory): Pick<AppState, 'contacts' | 'tasks' | 'links'> {
  const contacts: Contact[] = ROLES.map(r => {
    const p = dir.contacts[r.id]
    // האתר פתוח לכולם, לכן לא מציגים ניידים פרטיים
    const phones = [p?.ext && EXT_PREFIX + p.ext, p?.phone].filter((x): x is string => !!x && !x.startsWith('05'))
    const missing = !r.name && !phones.length && !p?.email ? 'פרטי הקשר לא מופיעים בדף. אפשר לבקש במזכירות.' : undefined
    return { id: r.id, role: r.role, area: r.area, name: p?.name ?? r.name ?? r.role, phones, email: p?.email, missing }
  })
  const roleNames = new Map(ROLES.map(r => [r.id, dir.contacts[r.id]?.short ?? r.role]))
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (all, id: string) => roleNames.get(id) ?? all)
  return { contacts, links: dir.links, tasks: JSON.parse(JSON.stringify(TASKS), (_k, v) => (typeof v === 'string' ? fill(v) : v)) }
}
