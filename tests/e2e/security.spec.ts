import { expect, test } from '@playwright/test'
import { call, create, join, tick } from './helpers'
import reset from './reset'

test.beforeEach(() => reset())

test('משפחה זרה מבודדת, ובלי חיבור אין גישה', async ({ browser, page }) => {
  await page.goto('/')
  expect((await call(page, 'GET', 'state')).status).toBe(401)
  const codeA = await create(page)
  await tick(page, 'model-mail').click()
  const other = await (await browser.newContext()).newPage()
  await create(other, 'זר')
  const s = await call(other, 'GET', 'state')
  expect(JSON.stringify(s.data)).not.toContain(codeA)
  expect(s.data.states).toEqual([])
  expect(s.data.members).toHaveLength(1)
})

test('אי אפשר לסמן בשם בן הזוג', async ({ browser, page }) => {
  const code = await create(page)
  const b = await (await browser.newContext()).newPage()
  await join(b, code, 'מיה')
  await b.getByText('מה המצב התעסוקתי שלך?').waitFor()
  const before = (await call(b, 'GET', 'state')).data
  const partner = before.members.find((m: any) => m.id !== before.me).id
  await call(b, 'PUT', 'tasks/id-copy', { status: 'done', docs_ready: [], note: '', subject: partner })
  const after = (await call(b, 'GET', 'state')).data
  expect(after.states.map((s: any) => s.subject)).toEqual([before.me])
})

test('החלפת קוד מנתקת מכשיר אחר ומבטלת את הקוד הישן', async ({ browser, page }) => {
  const code = await create(page)
  const b = await (await browser.newContext()).newPage()
  await join(b, code, 'מיה')
  await b.getByText('מה המצב התעסוקתי שלך?').waitFor()
  await page.getByRole('button', { name: 'הגדרות' }).click()
  await page.getByRole('button', { name: /החלפת הקוד/ }).click()
  await expect(page.getByTestId('family-code')).not.toHaveText(code)
  expect((await call(b, 'GET', 'state')).status).toBe(401)
  expect((await call(b, 'POST', 'join', { code })).status).toBe(404)
  expect((await call(page, 'GET', 'state')).status).toBe(200)
})

test('מחיקת משפחה מוחקת הכול', async ({ page }) => {
  const code = await create(page)
  expect((await call(page, 'DELETE', 'family', { code: 'AAAAAA' })).status).toBe(400)
  await page.getByRole('button', { name: 'הגדרות' }).click()
  await page.getByLabel('קוד המשפחה').fill(code)
  await page.getByRole('button', { name: 'מחיקת המשפחה' }).click()
  await expect(page.getByText('התקבלתם.')).toBeVisible()
  expect((await call(page, 'POST', 'join', { code })).status).toBe(404)
})

test('ללא רשת: נפתח לקריאה בלבד', async ({ page, context }) => {
  await create(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('אין חיבור לרשת. אפשר לקרוא')).toBeVisible()
  await expect(tick(page, 'model-mail')).toBeDisabled()
})

test('בקשת כתיבה מאתר אחר נדחית', async ({ request }) => {
  expect((await request.post('/api/families', { headers: { origin: 'https://evil.example' }, data: {} })).status()).toBe(403)
})

test('10 קודים שגויים חוסמים גם קוד נכון', async ({ page }) => {
  const code = await create(page)
  for (let i = 0; i < 10; i++) expect((await call(page, 'POST', 'join', { code: 'ZZZZZZ' })).status).toBe(404)
  expect((await call(page, 'POST', 'join', { code })).status).toBe(429)
})

test('פתיחת משפחות מוגבלת ל-10 בשעה, וקודים שונים לכל משפחה', async ({ page }) => {
  await page.goto('/')
  const codes = new Set<string>()
  for (let i = 0; i < 10; i++) {
    expect((await call(page, 'POST', 'families', { familyName: 'א', memberName: 'ב' })).status).toBe(200)
    codes.add((await call(page, 'GET', 'state')).data.family.code)
  }
  expect(codes.size).toBe(10)
  expect((await call(page, 'POST', 'families', { familyName: 'א', memberName: 'ב' })).status).toBe(429)
})
