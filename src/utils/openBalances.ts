// 🆕 الأرصدة المفتوحة — ما يمنع «الحسابات مصفّاة» فعلاً، لا ما يظهر كتحويل.
//
// البلاغ الذي أوجد هذا (رحلة البحرين bhryn-snlw): دفع محمد كل المصاريف من جيبه،
// وحوّل له صديقه نصيبه، فسُجّل التحويل **إيداعاً** في «المودَع» بدل قيد سداد.
// النتيجة: لا مَدين في الرحلة، فـcalculateSettlements تُعيد قائمة فارغة، والواجهة
// تقول «🎉 الحسابات مصفّاة» — بينما الخادم يرى 87 ريالاً في الصندوق لصالح محمد
// ويرفض حذف الرحلة. التسويات وحدها لا تكفي للحكم: تحتاج **طرفَين**، ورصيدٌ من
// طرف واحد (مال في الصندوق لم يُعَد، أو صندوق صُرف منه أكثر مما أُودع) لا يظهر
// فيها أبداً.
//
// ⚠️ نفس الحدّ والتقريب اللذين يستعملهما الخادم في settledClosureBlock
// (Math.round(v*100)/100 ثم |v| > 0.01) — وإلا قالت الواجهة «مصفّاة» لرحلة
// يرفض الخادم حذفها، وهو الخلل نفسه.
import type { TravelerBalance } from '../types'

/** هللة — نفس EPSILON في calculateSettlements و ROLLOVER_EPSILON في الخادم. */
const EPSILON = 0.01

export interface OpenBalance {
  id: number
  name: string
  /** مقرَّب لهللتين؛ موجب = له، سالب = عليه. */
  amount: number
}

export interface OpenBalancesSummary {
  /** المسافرون الذين رصيدهم ليس صفراً — بترتيب الأرصدة نفسه. */
  open: OpenBalance[]
  /** صافي الصندوق = مجموع الأرصدة. موجب = مال باقٍ فيه، سالب = صُرف منه أكثر مما أُودع. */
  fundResidue: number
}

const round2 = (v: number) => Math.round(v * 100) / 100

export function summarizeOpenBalances(
  balances: Pick<TravelerBalance, 'id' | 'name' | 'shortName' | 'remaining'>[],
): OpenBalancesSummary {
  const open: OpenBalance[] = []
  let total = 0
  for (const b of balances) {
    const v = Number.isFinite(b.remaining) ? b.remaining : 0
    total += v
    const amount = round2(v)
    if (Math.abs(amount) > EPSILON) open.push({ id: b.id, name: b.shortName || b.name, amount })
  }
  // `+ 0` يحوّل ‎-0 إلى 0 فلا يُطبع «‎-0.00».
  return { open, fundResidue: round2(total) + 0 }
}
