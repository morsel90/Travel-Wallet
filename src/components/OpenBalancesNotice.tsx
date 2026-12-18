// 🆕 تنبيه «الحسابات لم تُصفَّ بعد» حين لا تظهر تسويات لكن الأرصدة ليست صفراً.
//
// عرضي بالكامل. يُعرض مكان «🎉 الحسابات مصفّاة» في قسم «الأرصدة» وفي التقارير،
// لأن تلك العبارة كانت تُبنى على `settlements.length === 0` وحده — وغياب
// التسويات يعني فقط أن الرصيد في طرف واحد. انظر utils/openBalances.ts.
import type { OpenBalancesSummary } from '../utils/openBalances'

const fmt = (v: number) => Math.abs(v).toFixed(2)

export default function OpenBalancesNotice({ summary }: { summary: OpenBalancesSummary }) {
  const { open, fundResidue } = summary
  const list = open.map(o => `${o.name} ${fmt(o.amount)} ﷼`).join('، ')
  return (
    <div role="status" className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900 space-y-1.5">
      <p className="font-bold">لا تحويلات بين المسافرين، لكن الحسابات لم تُصفَّ بعد</p>
      {fundResidue > 0 ? (
        <>
          <p>
            في الصندوق <span className="font-black tabular-nums">{fmt(fundResidue)} ﷼</span> لم تُصرف، وهي لصالح: {list}.
          </p>
          <p className="text-xs text-amber-800">
            إن أُعيد هذا المال لأصحابه، أو كان تحويلاً من مسافر إلى من دفع من جيبه وسُجّل إيداعاً،
            فاخصمه من «المودَع» في بطاقة المسافر — وتظهر هنا بعدها التحويلات المستحقة إن بقي منها شيء.
          </p>
        </>
      ) : fundResidue < 0 ? (
        <>
          <p>
            صُرف من الصندوق <span className="font-black tabular-nums">{fmt(fundResidue)} ﷼</span> أكثر مما أُودع فيه، وهي على: {list}.
          </p>
          <p className="text-xs text-amber-800">أضف الإيداع الناقص في «المودَع» من بطاقة المسافر.</p>
        </>
      ) : (
        <p>أرصدة غير صفرية: {list}.</p>
      )}
    </div>
  )
}
