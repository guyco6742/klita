# קליטה

אפליקציית צ'קליסט למתקבלים לחברות בקיבוץ גזית. PWA בעברית, לטלפון ולמחשב. בני משפחה מצטרפים עם קוד בן 6 אותיות ורואים את אותה רשימה, מסודרת לפי אזור ואיש קשר.

Cloudflare Worker (Hono), D1, React, Vite.

## הריפו ציבורי

שמות, טלפונים, מיילים וקישורי Drive לא נכנסים לקוד. הם נשמרים ב-D1, ומוזנים מהקובץ `private/directory.json` שנמצא ב-`.gitignore`. המבנה מופיע ב-`directory.example.json`. בקטלוג המשימות כותבים `{payroll}` במקום שם.

## פיתוח מקומי

```
npm ci
npm run db:local
npm run seed -- --example
npm run dev
```

בדיקות: `npm run typecheck`, `npm test`, `npm run e2e` (לפני הפעם הראשונה: `npx playwright install chromium`).

## העלאה ראשונה

1. `npx wrangler login`
2. `npx wrangler d1 create klita`, ולהעתיק את המזהה אל `database_id` ב-`wrangler.jsonc`. המזהה אינו סוד.
3. לשים את `directory.json` בתיקיית `private`.
4. `npm run deploy`
5. `npm run seed -- --remote`

הכתובת `klita.work-it.uk` מוגדרת ב-`wrangler.jsonc` ונוצרת בהעלאה.

## עדכונים

- משימה או ניסוח: `src/server/catalog.ts`, ואז `npm run deploy`.
- טלפון, שם או קישור: `private/directory.json`, ואז `npm run seed -- --remote`. לא צריך להעלות מחדש.

## פרטיות

לא נשמרים צילומי ת.ז., פרטי חשבון בנק או מידע רפואי. קוד המשפחה הוא סיסמה משותפת: מי שמחזיק בו נכנס. 10 קודים שגויים בשעה מאותה כתובת חוסמים אותה.

פתיחת משפחה פתוחה לכל מי שמגיע לאתר, עד 10 בשעה מאותה כתובת. לכן ניידים פרטיים (05) לא נשלחים לדפדפן, גם אם הם במסד.
