import type { Role, Task } from '../shared/types'

// מקור: "דף למתקבלים לחברות 8.26", קיבוץ גזית. tip: true = המלצה מעשית שאינה בדף.
// {payroll} וכדומה מוחלפים בשרת בשם הפרטי של איש הקשר. אין לכתוב כאן שמות או טלפונים.

const ACC = 'הנהלת חשבונות'
export const AREAS = [ACC, 'מול המעסיק', 'מזכירות', 'משאבי אנוש', 'בריאות', 'חינוך', 'דיור', 'פנסיה', 'מעקב עצמי']

/** התפקידים קבועים בקוד. השמות והטלפונים מגיעים מהמסד, כי הריפו ציבורי. */
export const ROLES: Role[] = [
  { id: 'payroll', role: 'חשבת שכר והפקת מודלים', area: ACC },
  { id: 'budgets', role: 'תקציבים וחיובים דרך גזית', area: ACC },
  { id: 'voting', role: 'יו"ר קלפי', area: ACC },
  { id: 'benefits', role: 'ביטוח לאומי ורישום אוכלוסין', area: ACC },
  { id: 'accounting', role: 'מנהלת הנהלת חשבונות', area: ACC },
  { id: 'employer', role: 'כל אחד מול המעסיק שלו', area: 'מול המעסיק', name: 'מחלקת השכר אצל המעסיק' },
  { id: 'office', role: 'מנהלת לשכה במזכירות', area: 'מזכירות' },
  { id: 'hr', role: 'מנהלת משאבי אנוש', area: 'משאבי אנוש' },
  { id: 'clinic', role: 'מזכירת המרפאה', area: 'בריאות' },
  { id: 'health', role: 'מנהלת בריאות ורווחה', area: 'בריאות' },
  { id: 'edu_subsidy', role: 'סבסודים בחינוך', area: 'חינוך' },
  { id: 'edu_social', role: 'מנהלת החינוך החברתי', area: 'חינוך' },
  { id: 'housing', role: 'אחראי השכרת דירות', area: 'דיור' },
  { id: 'pension', role: 'אחראי פנסיה', area: 'פנסיה' },
  { id: 'self', role: 'בלי איש קשר', area: 'מעקב עצמי', name: 'בדיקות שלכם' },
]

const tip = (text: string) => ({ text, tip: true })
const step = (text: string) => ({ text })

export const TASKS: Task[] = [
  {
    key: 'salary-kibbutz', title: 'לקבל את פרטי חשבון הקיבוץ להעברת המשכורת', contact: 'payroll', scope: 'member', covers: [1], when: 'employed',
    verify: 'הדף מפנה ל"הנהלת חשבונות" בלי שם. השיוך ל{payroll} הוא הנחה, כי היא חשבת השכר.',
    steps: [
      step('לבקש את נספח פרטי חשבון הבנק של הקיבוץ.'),
      tip('לבקש אישור ניהול חשבון או מכתב רשמי. החשבון לא על שמכם, והמעסיק עשוי לדרוש הוכחה.'),
      tip('לשאול איך המעסיק צריך לזהות את ההעברה: שם, ת.ז. או מספר תקציב.'),
      tip('לסכם מאיזו משכורת מתחילים.'),
    ],
    docs: [],
    mail: { subject: 'העברת משכורת לחשבון הקיבוץ', body: 'שלום {payroll},\n\nהתקבלתי לחברות בגזית ואני רוצה להסדיר את העברת המשכורת לחשבון הקיבוץ.\nאפשר לקבל את פרטי החשבון ואישור רשמי עליו עבור המעסיק?\nאשמח לדעת גם איך לזהות את ההעברה ומאיזו משכורת להתחיל.\n\nתודה' },
  },
  {
    key: 'model-mail', title: 'להירשם לקבלת דף המודל במייל', contact: 'payroll', scope: 'family', covers: [4],
    steps: [step('לשלוח ל{payroll} את כתובות המייל שלכם. דף המודל (ההכנסות) מגיע ב-20 לכל חודש.')],
    docs: [{ id: 'mails', text: 'שמות מלאים וכתובות מייל' }],
    mail: { subject: 'כתובות מייל לקבלת דף המודל', body: 'שלום {payroll},\n\nהתקבלנו לחברות בגזית ונשמח לקבל את דף המודל בכל חודש.\nהשמות וכתובות המייל שלנו:\n\n\nתודה' },
  },
  {
    key: 'budget-mail', title: 'להירשם לקבלת דף התקציב במייל', contact: 'budgets', scope: 'family', covers: [4],
    steps: [step('לשלוח ל{budgets} את כתובות המייל שלכם, כדי לקבל בכל חודש את דף התקציב (ההוצאות).')],
    docs: [{ id: 'mails', text: 'שמות מלאים וכתובות מייל' }],
    mail: { subject: 'דף תקציב ומספרי תקציב', body: 'שלום {budgets},\n\nהתקבלנו לחברות בגזית ונשמח לקבל את דף התקציב בכל חודש.\nנשמח לקבל גם מספר תקציב אישי לכל אחד ומספר משפחתי, ולדעת אם המספר הנוכחי שלנו נשאר.\nהשמות וכתובות המייל שלנו:\n\n\nתודה' },
  },
  {
    key: 'budget-number', title: 'לקבל מספר תקציב אישי ומשפחתי', contact: 'budgets', scope: 'family', covers: [5],
    steps: [step('לבקש מספר אישי לכל אחד ומספר משפחתי. ייתכן שזה המספר הנוכחי שלכם.')],
    docs: [{ id: 'current', text: 'מספר התקציב הנוכחי, אם יש' }],
  },
  {
    key: 'voting', title: 'להירשם לקלפי הממוחשבת', contact: 'voting', scope: 'member', covers: [6], after: 'budget-number',
    steps: [step('למסור ל{voting} את מספר התקציב האישי, כדי שתרשום אתכם במערכת ההצבעה.'), tip('לבקש אישור שהרישום בוצע.')],
    docs: [{ id: 'number', text: 'מספר התקציב האישי' }],
    mail: { subject: 'רישום לקלפי הממוחשבת', body: 'שלום {voting},\n\nהתקבלתי לחברות בגזית ואשמח להירשם למערכת ההצבעה.\nמספר התקציב האישי שלי: \n\nתודה' },
  },
  {
    key: 'arnona-discount', title: 'לעדכן על זכאות להנחה בארנונה', contact: 'voting', scope: 'family', covers: [12], after: 'arnona-check', badge: 'רק אם יש זכאות',
    steps: [step('אם המועצה אישרה הנחה, לעדכן את {voting} כדי שהקיבוץ יגלגל אותה אליכם.'), step('אין זכאות? לסמן "לא רלוונטי".')],
    docs: [{ id: 'approval', text: 'אישור הזכאות מהמועצה', tip: true }],
  },
  {
    key: 'benefits', title: 'להעביר קצבאות ופיצויים לחשבון הקיבוץ', contact: 'benefits', scope: 'member', covers: [2], when: 'gets_benefits',
    steps: [
      step('לתשלומים מביטוח לאומי: למלא את טופס "שינוי פרטי חשבון בנק" ולמסור ל{benefits} יחד עם מכתב אישור החברות.'),
      tip('לתשלומים מחברת ביטוח, כמו אובדן כושר עבודה: לעדכן את פרטי החשבון ישירות מולה.'),
    ],
    docs: [
      { id: 'form', text: 'טופס "שינוי פרטי חשבון בנק" מלא' },
      { id: 'letter', text: 'מכתב אישור החברות' },
      { id: 'bank', text: 'פרטי חשבון הבנק של הקיבוץ' },
    ],
  },
  {
    key: 'self-accounting', title: 'להסדיר דיווח כעצמאים', contact: 'accounting', scope: 'member', covers: [], when: 'self',
    steps: [step('הדיווח של חברים עצמאים נעשה דרך הקיבוץ. לפנות ל{accounting} בהקדם.'), tip('לברר לאיזה חשבון לקוחות משלמים ומה מדווחים בכל חודש.')],
    docs: [
      { id: 'cert', text: 'תעודת עוסק או תאגיד', tip: true },
      { id: 'cpa', text: 'פרטי רואה החשבון', tip: true },
      { id: 'tax', text: 'אישור ניהול ספרים וניכוי מס במקור', tip: true },
    ],
    mail: { subject: 'הסדרת דיווח כחבר עצמאי', body: 'שלום {accounting},\n\nהתקבלתי לחברות בגזית ויש לי עסק עצמאי.\nאשמח לתאם שיחה כדי להסדיר את הדיווח דרך הקיבוץ.\n\nתודה' },
  },
  {
    key: 'salary-employer', title: 'לעדכן את חשבון הבנק אצל המעסיק', contact: 'employer', scope: 'member', covers: [1], when: 'employed', after: 'salary-kibbutz',
    steps: [
      tip('לברר מה המועד האחרון לשינוי באותו חודש, ואם יש טופס פנימי.'),
      tip('להגיש בקשה חתומה בכתב, ולבקש אישור שהשינוי נקלט.'),
      tip('לא לסגור את החשבון הפרטי. יתרת המודל מועברת אליו.'),
      tip('לוודא שיש בחשבון הפרטי כיסוי להוראות קבע, למשכנתא ולאשראי בחודש המעבר.'),
      tip('אחרי המשכורת הראשונה: להשוות את הנטו בתלוש לסכום בדף המודל. חסר? לפנות ל{payroll}.'),
      tip('מתחילים עבודה חדשה? לתת את חשבון הקיבוץ כבר בטפסי הקליטה.'),
    ],
    docs: [
      { id: 'bank', text: 'פרטי חשבון הבנק של הקיבוץ' },
      { id: 'proof', text: 'אישור רשמי על החשבון', tip: true },
      { id: 'ref', text: 'פרטי הזיהוי להעברה ש{payroll} נתנה', tip: true },
      { id: 'form', text: 'בקשה חתומה או הטופס של המעסיק', tip: true },
    ],
    copyText: 'שלום,\n\nהתקבלתי לחברות בקיבוץ גזית, ולכן אבקש להעביר את משכורתי לחשבון הקיבוץ החל ממשכורת חודש ____.\nמצורפים פרטי החשבון ואישור על החשבון.\nפרטי זיהוי להעברה: ____\n\nאשמח לדעת אם צריך טופס נוסף, ולקבל אישור כשהשינוי נקלט.\n\nתודה',
  },
  {
    key: 'id-copy', title: 'למסור צילום ת.ז. וספח', contact: 'office', scope: 'member', covers: [3],
    steps: [step('למסור את הצילומים ל{office} במזכירות הטכנית.')],
    docs: [{ id: 'id', text: 'צילום ת.ז.' }, { id: 'sefach', text: 'צילום הספח' }],
  },
  {
    key: 'subsidy-model', title: 'לבקש את מודל הסבסודים העדכני', contact: 'office', scope: 'family', covers: [7],
    steps: [step('לפנות במייל למזכירות ולבקש את המודל העדכני.'), tip('באותה הזדמנות לבקש את פרטי הקשר שחסרים בדף ולוודא שחוברת המודל שבקישור היא המעודכנת.')],
    docs: [],
    mail: { subject: 'מודל הסבסודים העדכני', body: 'שלום {office},\n\nהתקבלנו לחברות בגזית ונשמח לקבל את מודל הסבסודים העדכני.\nנשמח גם לפרטי הקשר של האחראים על סבסוד החינוך, השכרת הדירות והפנסיה.\n\nתודה' },
  },
  {
    key: 'internal-worker', title: 'לברר זכויות כעובדים בגזית', contact: 'hr', scope: 'member', covers: [13], when: 'works_in_gazit',
    links: ['model'],
    steps: [step('חברים שעובדים בגזית כפופים להסדר העבודה (פרק עבודת פנים בחוברת הכחולה). לפנות ל{hr}.')],
    docs: [{ id: 'contract', text: 'חוזה או תנאי העסקה, ותלוש אחרון', tip: true }],
  },
  {
    key: 'self-hr', title: 'להסדיר את העסק לפי תקנון יזמות', contact: 'hr', scope: 'member', covers: [], when: 'self',
    links: ['folder'],
    steps: [step('לפנות ל{hr} בהקדם. עצמאים כפופים לתקנון יזמות.'), tip('לבקש את התקנון לקריאה לפני השיחה.')],
    docs: [{ id: 'about', text: 'תיאור קצר של העסק וסוג ההתאגדות', tip: true }],
  },
  {
    key: 'dental', title: 'להחליט על הסדר טיפולי השיניים', contact: 'clinic', scope: 'member', covers: [8], badge: 'רשות',
    steps: [
      step('העלות היא 90 ש"ח לחודש לחבר, עם השתתפות של 80% בטיפול בגזית (נכון ל-8/26). ילדים כלולים בתשלום ההורים.'),
      step('מעוניינים? לקבוע אצל {clinic} בדיקה מקדימה. ההצטרפות מותנית בה. טלפון מרפאת השיניים: שלוחה 8810.'),
      step('טיפול מחוץ לגזית דורש אישור מהמרפאה לפני הביצוע.'),
      step('לא מעוניינים? לסמן "לא רלוונטי".'),
    ],
    docs: [{ id: 'xray', text: 'צילומי שיניים קודמים', tip: true }],
  },
  {
    key: 'meds-credit', title: 'לקבל הסבר על זיכוי שנתי לתרופות', contact: 'clinic', scope: 'family', covers: [7],
    links: ['model'],
    steps: [step('לבקש מ{clinic} הסבר על הזיכוי השנתי לתרופות כרוניות או במרשם.'), tip('לשאול מה הסף, מה נכלל ואיך מקבלים את הזיכוי.')],
    docs: [],
  },
  {
    key: 'health-insurance', title: 'להסדיר ביטוח בריאות', contact: 'health', scope: 'member', covers: [14],
    verify: 'הצ\'קליסט בדף מפנה ל{clinic}, אבל ההסבר המפורט מפנה ל{health}.',
    steps: [
      step('מבוטחים בהראל? להסדיר את הביטוח מול {health}.'),
      step('לא מבוטחים בהראל? {health} תבחן את הביטוח הנוכחי שלכם.'),
      step('לוודא שאין כפל ביטוחי.'),
      tip('לא לבטל ביטוח קיים לפני שהחדש אושר בכתב.'),
    ],
    docs: [{ id: 'policy', text: 'פוליסות הבריאות הקיימות', tip: true }],
  },
  {
    key: 'meds-net', title: 'להסדיר רשת ביטחון לתרופות', contact: 'health', scope: 'member', covers: [15],
    links: ['model'],
    steps: [step('הזכאות דורשת כללית מושלם או ביטוח מקביל, ואישור של {health}.')],
    docs: [{ id: 'supp', text: 'אישור על הביטוח המשלים של הקופה', tip: true }],
  },
  {
    key: 'edu-subsidy', title: 'לוודא חיוב מסובסד בחינוך מול {edu_subsidy}', contact: 'edu_subsidy', scope: 'family', covers: [7], when: 'has_kids',
    steps: [step('לוודא שהחיוב מהחודש כבר ניתן במחיר מסובסד.')],
    docs: [{ id: 'kids', text: 'שמות הילדים והמסגרות', tip: true }, { id: 'page', text: 'דף תקציב אחרון', tip: true }],
  },
  {
    key: 'edu-social', title: 'לוודא חיוב מסובסד בחינוך מול {edu_social}', contact: 'edu_social', scope: 'family', covers: [7], when: 'has_kids',
    steps: [step('לוודא שהחיוב מהחודש כבר ניתן במחיר מסובסד.'), tip('לשאול מי אחראית על כל מסגרת, {edu_subsidy} או {edu_social}.')],
    docs: [{ id: 'kids', text: 'שמות הילדים והמסגרות', tip: true }, { id: 'page', text: 'דף תקציב אחרון', tip: true }],
    mail: { subject: 'סבסוד חיובי חינוך', body: 'שלום {edu_social},\n\nהתקבלנו לחברות בגזית ונשמח לוודא שהחיוב על הילדים מהחודש ניתן במחיר מסובסד.\nשמות הילדים והמסגרות:\n\n\nתודה' },
  },
  {
    key: 'rent', title: 'להסדיר שכר דירה מול היורשים', contact: 'housing', scope: 'family', covers: [11], when: 'is_renting', badge: 'מ-1.1.27',
    steps: [
      step('עד 1.1.27 חברים מלאים לא מחויבים בשכר דירה. מהתאריך הזה הבתים עוברים ליורשים, והם קובעים את המחיר.'),
      step('משלמים ישירות ליורשים, והקיבוץ מחזיר לפי הסבסוד המאושר (30 ש"ח למטר, נכון ל-8/26).'),
      tip('לברר עם {housing} מי היורשים, מה הסכום ואיך מקבלים את ההחזר.'),
      tip('לבקש חוזה כתוב, ולשמור אישור על כל תשלום.'),
    ],
    docs: [{ id: 'size', text: 'שטח הדירה במ"ר', tip: true }, { id: 'lease', text: 'חוזה שכירות קיים, אם יש', tip: true }],
  },
  {
    key: 'pension', title: 'לבדוק את ההפרשה לפנסיה', contact: 'pension', scope: 'member', covers: [10],
    steps: [
      step('לקבוע פגישה עם {pension} ולוודא שההפרשה מספיקה ליעד: 5,427 ש"ח לחודש (נכון ל-2026).'),
      step('לחתום על מסלקה פנסיונית אם ועדת הפנסיה דורשת.'),
    ],
    docs: [{ id: 'reports', text: 'דוחות פנסיה שנתיים', tip: true }, { id: 'slips', text: 'תלושי שכר אחרונים', tip: true }],
  },
  {
    key: 'arnona-check', title: 'לבדוק זכאות להנחה בארנונה', contact: 'self', scope: 'family', covers: [12],
    steps: [step('לבדוק באתר המועצה האזורית עמק יזרעאל. יש הנחות למשל לגמלאים ולמקרי ביטוח לאומי.')],
    docs: [],
  },
  {
    key: 'subsidy-check', title: 'לוודא שהסבסודים הופעלו', contact: 'self', scope: 'family', covers: [7],
    steps: [step('לבדוק בדף התקציב שהסבסוד מופיע בענפים הרלוונטיים, כמו סידור רכב ובריאות ורווחה.')],
    docs: [{ id: 'page', text: 'דף תקציב' }, { id: 'model', text: 'מודל הסבסודים' }],
  },
  {
    key: 'arnona-charge', title: 'לוודא שהארנונה מופיעה בתקציב', contact: 'self', scope: 'family', covers: [12],
    steps: [step('החיוב חודשי, על הדירה שבה אתם גרים ועל בית שרכשתם.')],
    docs: [{ id: 'page', text: 'דף תקציב' }],
  },
  {
    key: 'profit-grants', title: 'לרשום תזכורת למענקי רווחים', contact: 'self', scope: 'member', covers: [9],
    links: ['model'],
    steps: [step('הזכאות מתחילה אחרי 5 שנות חברות. אין מה לעשות עד אז.'), tip('לרשום ביומן תזכורת ל-5 שנים מתאריך החברות.')],
    docs: [],
  },
  {
    key: 'blue-book', title: 'לקרוא את חוברת המודל הכחולה', contact: 'self', scope: 'member', covers: [],
    links: ['model', 'folder'],
    steps: [step('הדף לא מחליף את החוברת. היא המקור לזכויות ולחובות שלכם.')],
    docs: [],
  },
]
