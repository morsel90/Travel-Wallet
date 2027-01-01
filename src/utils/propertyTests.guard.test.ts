// @vitest-environment node
// 🆕 حارس: fast-check 5 جعل `fc.assert` غير متزامن (يُعيد Promise).
//
// اختبار يستدعيه بلا `await` **ينجح** حتى لو فشلت الخاصية: الفشل يصير
// «Unhandled Rejection» منفصلاً لا يُنسب إلى أي اختبار، وقد يضيع كلياً إن وصل
// بعد انتهاء الاختبار. جُرّب فعلاً: خاصية فاشلة عمداً ظهرت «passed». وهذه
// الاختبارات هي ثوابت الدفتر المالي (القاعدة ١٩) — أخطر مكان لحارسٍ صامت.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(__dirname, '..')
const testFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? testFiles(resolve(dir, e.name))
      : /\.test\.tsx?$/.test(e.name) ? [resolve(dir, e.name)] : [])

describe('اختبارات الخصائص (fast-check)', () => {
  it('كل fc.assert مسبوق بـ await — وإلا فشلُ الخاصية لا يُفشل اختبارها', () => {
    const offenders = testFiles(root).flatMap(f =>
      readFileSync(f, 'utf8').split('\n')
        .map((line, i) => ({ line, at: `${f.slice(root.length + 1)}:${i + 1}` }))
        .filter(({ line }) => /\bfc\.assert\(/.test(line) && !/\b(await|return)\s+fc\.assert\(/.test(line))
        .map(({ at }) => at))
    expect(offenders).toEqual([])
  })
})
