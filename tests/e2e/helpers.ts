import { expect, type Page } from '@playwright/test'

export async function answer(page: Page, job = 'שכיר/ה', yes: string[] = []) {
  await page.getByText(job, { exact: true }).click()
  for (const q of ['עובד/ת בתוך גזית?', 'מקבל/ת קצבה', 'יש לכם ילדים', 'גרים בשכירות']) {
    await page.getByRole('group', { name: q }).getByText(yes.some(y => q.startsWith(y)) ? 'כן' : 'לא', { exact: true }).click()
  }
  await page.getByRole('button', { name: 'לרשימה שלי' }).click()
  await expect(page.getByTestId('done-count')).toBeVisible()
}
export async function create(page: Page, name = 'נועם', job?: string, yes?: string[]) {
  await page.goto('/')
  await page.getByRole('button', { name: 'פתיחת משפחה חדשה' }).click()
  await page.getByLabel('שם המשפחה').fill('משפחת בדיקה')
  await page.getByLabel('השם שלך').fill(name)
  await page.getByLabel('קוד הזמנה').fill('gazit-dev')
  await page.getByRole('button', { name: 'פתיחת המשפחה' }).click()
  const code = await page.getByTestId('family-code').innerText()
  expect(code).toMatch(/^[A-Z]{6}$/)
  await page.getByRole('button', { name: 'המשך' }).click()
  await answer(page, job, yes)
  return code
}
export async function join(page: Page, code: string, name: string) {
  await page.goto('/')
  await page.getByLabel('יש לכם קוד משפחה?').fill(code.toLowerCase())
  await page.getByRole('button', { name: 'הצטרפות למשפחה' }).click()
  await page.getByLabel('עוד לא ברשימה?').fill(name)
  await page.getByRole('button', { name: 'הוספה וכניסה' }).click()
}
/** מדמה חזרה לאפליקציה, שמושכת מצב עדכני */
export const wake = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
export const tick = (page: Page, key: string) => page.getByTestId(`row-${key}`).getByRole('checkbox')
export const call = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(`/api/${p}`, { method: m as string, headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined })
  return { status: r.status, data: await r.json() as any }
}, [method, path, body] as const)
