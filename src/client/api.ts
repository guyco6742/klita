export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

/** status 0 = אין רשת */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('אין חיבור לרשת. נסו שוב כשתחזרו לאוויר.', 0)
  }
  const data = await res.json().catch(() => ({})) as T & { error?: string }
  if (!res.ok) throw new ApiError(data.error ?? 'משהו השתבש. נסו שוב.', res.status)
  return data
}
