export type Status = 'todo' | 'waiting' | 'done' | 'na'
export type Employment = 'employed' | 'self' | 'both' | 'none'
export type Condition = 'employed' | 'self' | 'works_in_gazit' | 'gets_benefits' | 'has_kids' | 'is_renting'

export interface Role { id: string; role: string; area: string; name?: string }
export interface Person { name: string; short: string; ext?: string; phone?: string; email?: string }
export type LinkId = 'model' | 'folder'
export interface Link { title: string; url: string }
export interface Directory { contacts: Record<string, Person>; links: Partial<Record<LinkId, Link>> }
export interface Contact {
  id: string
  name: string
  role: string
  area: string
  phones: string[]
  email?: string
  missing?: string
}
/** tip = המלצה מעשית שלא כתובה בדף הקיבוץ */
export interface Line { text: string; tip?: boolean }
export interface Doc extends Line { id: string }
export interface Task {
  key: string
  title: string
  contact: string
  scope: 'member' | 'family'
  /** מספרי הצ'קבוקסים בדף המקורי שהמשימה מכסה */
  covers: number[]
  when?: Condition
  after?: string
  badge?: string
  verify?: string
  links?: LinkId[]
  steps: Line[]
  docs: Doc[]
  mail?: { subject: string; body: string }
  copyText?: string
}
export interface Member {
  id: string
  name: string
  employment: Employment | null
  works_in_gazit: boolean
  gets_benefits: boolean
}
export interface Family {
  name: string
  code: string
  has_kids: boolean | null
  is_renting: boolean | null
}
export interface TaskState {
  task_key: string
  subject: string
  status: Status
  docs_ready: string[]
  note: string
}
export interface AppState {
  family: Family
  members: Member[]
  me: string
  areas: string[]
  contacts: Contact[]
  tasks: Task[]
  links: Directory['links']
  states: TaskState[]
}
