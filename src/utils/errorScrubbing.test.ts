// @vitest-environment node
import { describe, it, expect } from 'vitest'
import type { ErrorEvent, Breadcrumb } from '@sentry/react'
import { createRequire } from 'node:module'
import { scrubEvent, scrubBreadcrumb, SENTRY_DATA_COLLECTION } from './errorScrubbing'

// اختبار على دوال بحتة بمُدخلات جزئية عمداً — Sentry نفسها لا تستدعي هذه
// الدوال إلا بكائنات كاملة الشكل، لكن التنقية لا تهتم إلا بالحقول المذكورة.
const ev = (partial: Partial<ErrorEvent>) => partial as ErrorEvent
const bc = (partial: Partial<Breadcrumb>) => partial as Breadcrumb

describe('scrubEvent', () => {
  it('يحذف سياق المستخدم كاملاً', () => {
    const event = ev({ user: { id: 'u1', email: 'a@b.com' } })
    expect(scrubEvent(event).user).toBeUndefined()
  })

  it('يحذف تفاصيل الطلب كاملة', () => {
    const event = ev({ request: { url: 'https://x.com?token=secret' } })
    expect(scrubEvent(event).request).toBeUndefined()
  })

  it('ينقّي حقول extra الحساسة على المستوى العلوي', () => {
    const event = ev({ extra: { email: 'a@b.com', description: 'عشاء فاخر', amount: 250 } })
    expect(scrubEvent(event).extra).toEqual({
      email: '[محذوف]',
      description: '[محذوف]',
      amount: 250,
    })
  })

  it('ينقّي bankDetails المتداخل تكرارياً', () => {
    const event = ev({
      extra: {
        bankDetails: { bankName: 'بنك الرياض', beneficiary: 'أحمد الغامدي', iban: 'SA0000000000000000000000' },
      },
    })
    expect(scrubEvent(event).extra).toEqual({ bankDetails: '[محذوف]' })
  })

  it('ينقّي مصفوفة كائنات تكرارياً (مثال: قائمة مسافرين)', () => {
    const event = ev({
      extra: {
        travelers: [
          { id: 1, name: 'أحمد', deposited: 500 },
          { id: 2, name: 'سعد', deposited: 300 },
        ],
      },
    })
    expect(scrubEvent(event).extra).toEqual({
      travelers: [
        { id: 1, name: '[محذوف]', deposited: 500 },
        { id: 2, name: '[محذوف]', deposited: 300 },
      ],
    })
  })

  it('يُبقي الحقول غير الحساسة كما هي', () => {
    const event = ev({ extra: { code: 'permission-denied', retryable: false, count: 3 } })
    expect(scrubEvent(event).extra).toEqual({ code: 'permission-denied', retryable: false, count: 3 })
  })

  it('لا ينهار على extra فارغ أو غائب', () => {
    expect(scrubEvent(ev({}))).toEqual({})
    expect(scrubEvent(ev({ extra: {} })).extra).toEqual({})
  })
})

describe('scrubBreadcrumb', () => {
  it('ينقّي بيانات الأثر الحساسة', () => {
    const breadcrumb = bc({ category: 'fetch', data: { email: 'a@b.com', status: 403 } })
    expect(scrubBreadcrumb(breadcrumb)).toEqual({
      category: 'fetch',
      data: { email: '[محذوف]', status: 403 },
    })
  })

  it('يُبقي الأثر بلا data كما هو', () => {
    const breadcrumb = bc({ category: 'navigation' })
    expect(scrubBreadcrumb(breadcrumb)).toEqual({ category: 'navigation' })
  })
})

// 🆕 Sentry 11 جعل الجمع مفعّلاً افتراضياً — فما لا يُطفأ هنا صراحةً يُجمع.
describe('SENTRY_DATA_COLLECTION', () => {
  const leaves = (v: unknown, path = ''): [string, unknown][] =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.entries(v).flatMap(([k, x]) => leaves(x, path ? `${path}.${k}` : k))
      : [[path, v]]

  it('كل فئة من بيانات المستخدم مطفأة — لا true ولا قائمة غير فارغة', () => {
    for (const [path, v] of leaves(SENTRY_DATA_COLLECTION)) {
      if (path === 'frameContextLines') continue // أسطر من الكود، لا بيانات
      expect([path, v === false || (Array.isArray(v) && v.length === 0)]).toEqual([path, true])
    }
  })

  it('نسخة الخادم مطابقة حرفياً — لا وحدة مشتركة بين functions/ وsrc/', () => {
    const require = createRequire(import.meta.url)
    const { SERVER_DATA_COLLECTION } = require('../../functions/errorScrubbing.js')
    expect(SERVER_DATA_COLLECTION).toEqual(SENTRY_DATA_COLLECTION)
  })
})
