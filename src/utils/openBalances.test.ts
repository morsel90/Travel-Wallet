import { describe, it, expect } from 'vitest'
import { summarizeOpenBalances } from './openBalances'
import { calculateBalances, calculateSettlements } from './calculations'
import type { Expense, Repayment, Traveler } from '../types'

const exp = (id: string, amount: number, paidBy: number | 'fund', participants: number[]): Expense => ({
  id, date: '2026-12-01', description: id, amount, originalAmount: amount, currency: 'SAR',
  exchangeRate: 1, participants, paidBy, category: 'أخرى', createdAt: 0,
} as Expense)

describe('summarizeOpenBalances', () => {
  it('رحلة البحرين: تحويل الصديق سُجّل إيداعاً — لا تسويات، لكن الحسابات ليست مصفّاة', () => {
    const travelers: Traveler[] = [
      { id: 1, name: 'محمد العاثم', shortName: 'محمد', deposited: 0 },
      { id: 2, name: 'عبدالمجيد الدبيخي', shortName: 'الدبيخي', deposited: 87 },
    ]
    const expenses = [exp('a', 98.74, 1, [1, 2]), exp('b', 16.5, 1, [1, 2]), exp('c', 60, 1, [1, 2])]
    const repayments: Repayment[] = [{ id: 'r', fromId: 2, toId: 1, amount: 0.62, date: '2026-12-01', createdAt: 0, createdByUid: 'u' }]
    const balances = calculateBalances(travelers, expenses, repayments)

    expect(calculateSettlements(balances)).toEqual([])
    const s = summarizeOpenBalances(balances)
    expect(s.open).toEqual([{ id: 1, name: 'محمد', amount: 87 }])
    expect(s.fundResidue).toBe(87)
  })

  it('بعد خصم الإيداع وتسجيل التحويل قيدَ سداد: لا رصيد مفتوح', () => {
    const travelers: Traveler[] = [
      { id: 1, name: 'محمد', shortName: 'محمد', deposited: 0 },
      { id: 2, name: 'الدبيخي', shortName: 'الدبيخي', deposited: 0 },
    ]
    const repayments: Repayment[] = [{ id: 'r', fromId: 2, toId: 1, amount: 87.62, date: '2026-12-01', createdAt: 0, createdByUid: 'u' }]
    const balances = calculateBalances(travelers, [exp('a', 175.24, 1, [1, 2])], repayments)
    expect(summarizeOpenBalances(balances)).toEqual({ open: [], fundResidue: 0 })
  })

  it('صندوق صُرف منه أكثر مما أُودع: أرصدة سالبة بلا دائن', () => {
    const travelers: Traveler[] = [
      { id: 1, name: 'أ', shortName: 'أ', deposited: 100 },
      { id: 2, name: 'ب', shortName: 'ب', deposited: 100 },
    ]
    const balances = calculateBalances(travelers, [exp('a', 300, 'fund', [1, 2])])
    expect(calculateSettlements(balances)).toEqual([])
    const s = summarizeOpenBalances(balances)
    expect(s.open.map(o => o.amount)).toEqual([-50, -50])
    expect(s.fundResidue).toBe(-100)
  })

  it('كسور الفاصلة العائمة تحت الهللة ليست رصيداً — نفس حدّ الخادم', () => {
    const s = summarizeOpenBalances([
      { id: 1, name: 'أ', shortName: 'أ', remaining: 0.004 },
      { id: 2, name: 'ب', shortName: 'ب', remaining: -0.004 },
      { id: 3, name: 'ج', shortName: 'ج', remaining: NaN },
    ])
    expect(s).toEqual({ open: [], fundResidue: 0 })
    expect(Object.is(s.fundResidue, -0)).toBe(false)
  })
})
