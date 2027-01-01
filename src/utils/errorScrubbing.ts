import type { ErrorEvent, Breadcrumb, ExhaustiveDataCollection } from '@sentry/react'

/**
 * 🆕 ما يجمعه Sentry تلقائياً — **لا شيء** من بيانات المستخدم.
 *
 * ⚠️ Sentry 11 أزال `sendDefaultPii` وجعل الجمع **مفعّلاً افتراضياً** لكل فئة:
 * `userInfo` والكوكيز والترويسات وأجسام الطلبات ومعاملات الرابط — وعلى الخادم
 * قيم المتغيّرات المحلية في إطارات المكدّس (`stackFrameVariables`)، أي IBAN
 * أو اسم أو وصف مصروف كان في متغيّر لحظة الخطأ. فكتابة `sendDefaultPii: false`
 * لم تعد تكفي، وحذفها وحده يفتح كل شيء.
 *
 * `satisfies ExhaustiveDataCollection` يُفشل فحص الأنواع حين يضيف تحديثٌ لـ
 * Sentry فئةً جديدة — فتُقرَّر هنا قبل أن تُجمَع، لا تُكتشف بعد تسرّبها.
 * `frameContextLines` أسطر من **الكود** حول موضع الخطأ، لا بيانات.
 *
 * النسخة الخادمية في functions/errorScrubbing.js، والاختبار يُثبت تطابقهما.
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  hostName: false, // 🆕 Sentry 11.30 — افتراضيه true: اسم جهاز الخادم
  stackFrameVariables: false,
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection

// تنقية أحداث Sentry من البيانات الحساسة (IBAN، البريد، الأسماء، وصف المصروف) —
// حزام أمان فوق `sendDefaultPii: false`.
//
// ⚠️ أسماء حقول لا مسارات عمداً: تُحذف أينما ظهرت، حتى في مكان جديد لم يُتوقَّع.
const SENSITIVE_KEYS = new Set([
  'iban', 'bankName', 'beneficiary', 'bankDetails', 'walletName', 'walletPhone',
  'email', 'displayName', 'changedByEmail',
  'description', 'name', 'shortName',
])

const REDACTED = '[محذوف]'

function deepScrub(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrub)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, SENSITIVE_KEYS.has(key) ? REDACTED : deepScrub(v)])
    )
  }
  return value
}

/**
 * `beforeSend` لـ Sentry — يُستدعى قبل إرسال أي حدث خطأ. يحذف سياق المستخدم
 * وتفاصيل الطلب كاملة (قد تحمل querystring حساساً)، وينقّي أي بيانات إضافية
 * (extra) تكرارياً.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user
  delete event.request
  if (event.extra) event.extra = deepScrub(event.extra) as Record<string, unknown>
  return event
}

/**
 * `beforeBreadcrumb` لـ Sentry — أثر XHR/fetch قد يحمل حمولة الطلب (مثال:
 * جسم كتابة Firestore ببيانات مصروف أو بروفايل). نُبقي نوع الأثر وفئته،
 * وننقّي أي بيانات مرفقة به فقط.
 */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  if (breadcrumb.data) breadcrumb.data = deepScrub(breadcrumb.data) as Record<string, unknown>
  return breadcrumb
}
