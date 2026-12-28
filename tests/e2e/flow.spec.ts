import { expect, test } from '@playwright/test'
import { answer, create, join, tick, wake } from './helpers'
import reset from './reset'

test.beforeEach(() => reset())

test('שני בני זוג, סימון אישי ומשפחתי מסתנכרנים', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  const code = await create(a)
  await join(b, code, 'מיה')
  await expect(b.getByText('מה המצב התעסוקתי שלך?')).toBeVisible()
  await answer(b, 'עצמאי/ת')

  await tick(a, 'model-mail').click()
  await tick(a, 'id-copy').click()
  await expect(a.getByTestId('done-count')).toHaveText('2')
  await a.waitForTimeout(500)
  await wake(b)
  await expect(tick(b, 'model-mail')).toHaveAttribute('aria-checked', 'true')
  await expect(tick(b, 'id-copy')).toHaveAttribute('aria-checked', 'false')
  await expect(b.getByTestId('row-id-copy')).toContainText('נועם: בוצע')

  // משימת מעסיק: של נועם בלבד. מיה רואה ולא יכולה לסמן
  await expect(tick(b, 'salary-employer')).toHaveCount(0)
  await expect(b.getByTestId('row-salary-employer')).toContainText('נועם: לביצוע')
  await expect(tick(b, 'self-hr')).toBeVisible()
})

test('פרטי משימה: מסמכים, מצב והערה נשמרים אחרי רענון', async ({ page }) => {
  await create(page)
  await page.getByTestId('row-salary-employer').getByRole('link').click()
  await page.getByText('פרטי חשבון הבנק של הקיבוץ').click()
  await page.getByRole('radio', { name: 'ממתין לתשובה' }).check()
  await page.getByLabel('הערה').fill('לחזור ביום ראשון')
  await page.goBack() // בלי לצאת מהשדה קודם
  const row = page.getByTestId('row-salary-employer')
  await expect(row).toContainText('ממתין לתשובה · מסמכים 1/4')
  await page.waitForTimeout(500)
  await page.reload()
  await row.getByRole('link').click()
  await expect(page.getByLabel('הערה')).toHaveValue('לחזור ביום ראשון')
  await expect(page.getByLabel('פרטי חשבון הבנק של הקיבוץ')).toBeChecked()
})

test('השאלון קובע אילו משימות מופיעות', async ({ page }) => {
  await create(page, 'נועם', 'לא עובד/ת כרגע', ['גרים בשכירות'])
  await expect(page.getByTestId('row-rent')).toBeVisible()
  for (const k of ['salary-employer', 'self-hr', 'edu-social', 'benefits']) await expect(page.getByTestId(`row-${k}`)).toHaveCount(0)
  await page.getByRole('button', { name: 'הגדרות' }).click()
  await page.getByText('שכיר/ה', { exact: true }).click()
  await page.getByRole('button', { name: 'שמירה' }).click()
  await expect(page.getByTestId('row-salary-employer')).toBeVisible()
})

test('קישורים למודל ולתיקיית הנהלים', async ({ page }) => {
  await create(page)
  await page.getByTestId('row-blue-book').getByRole('link').click()
  await expect(page.locator('.detail').getByRole('link', { name: 'חוברת המודל' })).toHaveAttribute('href', 'https://example.com/model')
  await expect(page.locator('.detail').getByRole('link', { name: 'נהלים ותקנונים' })).toHaveAttribute('href', 'https://example.com/folder')
})
