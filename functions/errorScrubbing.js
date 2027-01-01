/**
 * تنقية بيانات Sentry من الحقول الحساسة — نسخة خادمية من src/utils/errorScrubbing.ts.
 *
 * لا وحدة مشتركة بين functions/ (CommonJS) وsrc/ (ESM/TS) — نفس نمط
 * isValidNameKeyJs/deriveShortNameJs في index.js. القائمة يجب أن تبقى
 * مطابقة للنسخة العميلة عند تعديل أي منهما.
 */

const SENSITIVE_KEYS = new Set([
  'iban', 'bankName', 'beneficiary', 'bankDetails',
  'email', 'displayName', 'changedByEmail',
  'description', 'name', 'shortName',
]);

const REDACTED = '[محذوف]';

function deepScrub(value) {
  if (Array.isArray(value)) return value.map(deepScrub);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, SENSITIVE_KEYS.has(key) ? REDACTED : deepScrub(v)])
    );
  }
  return value;
}

function scrubServerEvent(event) {
  delete event.user;
  delete event.request;
  if (event.extra) event.extra = deepScrub(event.extra);
  return event;
}

/**
 * 🆕 Sentry 11: بديل `sendDefaultPii: false`، والافتراضي فيه جمع كل فئة — ومنها
 * `stackFrameVariables`: قيم المتغيّرات المحلية في إطارات المكدّس، أي بيانات
 * الرحلة نفسها لحظة الخطأ. مطابق لـ SENTRY_DATA_COLLECTION في
 * src/utils/errorScrubbing.ts (يُثبته errorScrubbing.test.ts هناك)، وتعليلها كاملاً هناك.
 */
const SERVER_DATA_COLLECTION = {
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
  hostName: false,
  stackFrameVariables: false,
  frameContextLines: 5,
};

module.exports = { scrubServerEvent, SERVER_DATA_COLLECTION };
