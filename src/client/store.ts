import { useCallback, useEffect, useRef, useState } from 'react'
import { FAMILY } from '../shared/logic'
import type { AppState, Status, Task, TaskState } from '../shared/types'
import { ApiError, api } from './api'

const CACHE = 'klita-state'
const POLL_MS = 20_000

function readCache(): AppState | null {
  try { return JSON.parse(localStorage.getItem(CACHE) ?? 'null') } catch { return null }
}
function writeCache(s: AppState | null) {
  try { s ? localStorage.setItem(CACHE, JSON.stringify(s)) : localStorage.removeItem(CACHE) } catch { /* מצב פרטי */ }
}

export const emptyState = (task_key: string, subject: string): TaskState => ({ task_key, subject, status: 'todo' as Status, docs_ready: [], note: '' })
export const stateOf = (app: AppState, key: string, subject: string) =>
  app.states.find(s => s.task_key === key && s.subject === subject) ?? emptyState(key, subject)

export function useStore() {
  const [app, setAppRaw] = useState<AppState | null>(readCache)
  const [ready, setReady] = useState(() => readCache() !== null)
  const [offline, setOffline] = useState(false)
  const [message, setMessage] = useState('')
  const latest = useRef(app)
  const edits = useRef(0)
  const pending = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const setApp = useCallback((s: AppState | null) => { latest.current = s; writeCache(s); setAppRaw(s) }, [])

  const refresh = useCallback(async () => {
    const before = edits.current
    try {
      const s = await api<AppState>('GET', 'state')
      setOffline(false)
      // תשובה שיצאה לפני שינוי מקומי כבר לא מעודכנת
      if (before === edits.current && !pending.current) setApp(s)
    } catch (e) {
      const status = (e as ApiError).status
      if (status === 401) { setOffline(false); setApp(null) }
      if (status === 0) setOffline(true)
    } finally { setReady(true) }
  }, [setApp])

  useEffect(() => {
    void refresh()
    const wake = () => { if (document.visibilityState === 'visible') void refresh() }
    const timer = setInterval(() => { if (latest.current) wake() }, POLL_MS)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('offline', wake)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      window.removeEventListener('offline', wake)
    }
  }, [refresh])

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(t)
  }, [message])

  const updateTask = useCallback((task: Task, change: Partial<Pick<TaskState, 'status' | 'docs_ready' | 'note'>>) => {
    const cur = latest.current
    if (!cur) return
    const subject = task.scope === 'family' ? FAMILY : cur.me
    const next = { ...stateOf(cur, task.key, subject), ...change }
    setApp({ ...cur, states: [...cur.states.filter(s => !(s.task_key === task.key && s.subject === subject)), next] })
    edits.current++
    pending.current++
    // תור, כדי ששינויים מהירים יישמרו לפי הסדר
    queue.current = queue.current.then(async () => {
      let failed = false
      try { await api('PUT', `tasks/${task.key}`, { status: next.status, docs_ready: next.docs_ready, note: next.note }) }
      catch (e) {
        failed = true
        setMessage(`השינוי לא נשמר. ${(e as Error).message}`)
        if ((e as ApiError).status === 0) setOffline(true)
      }
      pending.current--
      if (failed) void refresh()
    })
  }, [refresh, setApp])

  return { app, ready, offline, message, setApp, setMessage, refresh, updateTask }
}
export type Store = ReturnType<typeof useStore>
