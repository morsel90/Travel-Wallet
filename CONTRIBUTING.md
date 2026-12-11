# إرشادات المساهمة — Travel Wallet

<div dir="rtl" style="text-align: right">

قواعد يجب اتباعها عند تعديل الكود. للسياق العام راجع [CLAUDE.md](CLAUDE.md)؛ لأسباب هذه القواعد راجع [docs/DECISIONS.md](docs/DECISIONS.md).

---

1. **No direct `lucide-react` imports in components** — use `src/icons.ts` re-exports only.
2. **No `recharts`** — charts are pure HTML/CSS in `ChartsSection.tsx`.
3. **No `enableIndexedDbPersistence`** — use `persistentLocalCache` (modern API).
4. 🆕 **No hand-rolled `fetch` to a Cloud Function, and no literal function URL** — always `callable('name')` from `src/hooks/callables.ts` — the one file that calls `httpsCallable`, and where every function's request/response contract lives. The name is typed against that registry, so a misspelled function or a mismatched request no longer compiles; a new Cloud Function the client calls gets its contract added there, in the same PR that changes `functions/index.js`. A hardcoded URL (or a rewrite pointing at one) pins the build to one Firebase project and silently breaks staging; that is exactly the bug that forced this change.
5. **Soft delete only** — `deletedAt` timestamps, never permanent deletion (`allow delete: if false` in rules). Two exceptions, both deliberate: `travelerNames/{shortName}` is a claim rather than data (soft-deleting a traveler frees the name for reuse), and 🆕 an **empty** trip may be deleted through `manageTrip` server-side — never from the client, and never when it holds any traveler or expense.
6. **Traveler writes are batched with their name claim** — adding, trashing or restoring a traveler must write `travelers/{id}` and `travelerNames/{shortName}` in one `writeBatch`. A traveler without a claim is a traveler whose name nobody else is prevented from taking.
7. **Modals go in `src/components/modals/`**, are registered in `useModals.ts` (`ModalState` union) and rendered lazily by `ModalManager.tsx` — not directly in App.tsx.
8. **Pure logic in `utils/`** — testable without React/DOM.
9. **Arabic-first** — all UI text in Arabic, RTL layout, Arabic numeral conversion.
10. **Optimistic updates** — close form immediately on submit, show `_pending` flag until server confirms. Rollback is Firestore's job, not ours (see Design Decisions). Report write failures with `describeWriteError` and never blame the network: an offline write does not reject.
11. **Haptic feedback** — use `haptic` from `utils/haptics.ts` for all important interactions.
12. **Run scripts with Admin SDK** — `serviceAccountKey.json` required, never expose admin operations to clients.
13. **Never write `trips/{tripId}` without merge** — the doc holds independent sections (name, bankDetails, itinerary). Use `useTripAdminActions`, which always merges; a full `set()` silently drops whatever it omits.
14. **Secrets stay server-side** — 🆕 `tripInvites/{token}` is `read, write: if false` and must remain so (there is no `tripSecrets` anymore — PIN access was removed entirely, see `docs/DECISIONS.md`). Anything a client must never read or forge belongs in `functions/index.js` or an Admin SDK script, never in the client.
15. **CI pipeline** — all PRs must pass: lint → typecheck → test → rules → e2e → build. ESLint bans `any` (`no-explicit-any`) and empty `catch {}` blocks (`no-empty`), which are easy to introduce accidentally. 🆕 You no longer need to remember to run anything: `.githooks/pre-push` runs lint/typecheck/test before every push. **Do not reach for `--no-verify` as a habit** — the one commit that skipped this discipline (`c51e9f8`) left `main` red for two days. 🆕 And it no longer helps: a ruleset on `main` refuses direct pushes outright, so **all work goes through a PR**. This guideline finally describes what actually happens. See *The push gate* under *Testing*.

    🆕 **`npm run lint` runs with `--max-warnings=0`** (2026-08-15). Before this, ESLint's own exit code only reflects *errors* — a rule at `warn` severity (`react-refresh/only-export-components`, anything from `eslint-plugin-storybook`) could accumulate silently forever: not in the terminal you'd notice, not in `.githooks/pre-push`, not in CI's `lint` job. The repo had zero warnings when this was added, so nothing changed today — the fix is preventive, closing the exact gap a Final Release Audit flagged (H4) before anything used it. No other file needed changing: both the hook and CI already call `npm run lint`, so the flag closes both at once.
16. 🆕 **Store fields go where their volatility says**, not where their topic says — see `src/store/tripStore.ts`. A changing value placed in the `actions` slice reintroduces the per-keystroke re-render with no visible symptom.
17. 🆕 **Never gate a screen on a condition that excludes the person who uses it.** The "my trips" picker originally required `needsTripPin && !isAdmin`, which hid it from every member of the default trip *and* from admins entirely — i.e. from everyone who would ever open it. Ask "who does this condition exclude?" before shipping visibility logic.
18. 🆕 **Verify the negative case for anything that reports success/failure.** The emulator wrapper (`scripts/run-with-emulators.mjs`) had three separate bugs — including one where failing tests reported success — and none would have surfaced by only checking that a passing run exits 0.
19. 🆕 **Money never enters the app unvalidated, and never leaves the pure functions non-finite.** Any new numeric input path needs `Number.isFinite` at the boundary; any new calculation must hold the four rules in `utils/calculations.invariants.test.ts`. Add the rule there before the code, and never weaken a rule to make it pass — either the behaviour is wrong, or the rule is worded wrong and needs a comment explaining the correct wording.
20. 🆕 **Keep `App.tsx` to routing and composition.** New hook wiring or derived state goes in one of the coordinator's three groups — `useAppSession` (who am I / may I enter), `useAppTrip` (which trip / who manages it), or `useTripWorkspace` (what's inside it) — not in `useAppCoordinator.ts` itself, which only aggregates them; new store fields go in `store/tripStore.ts` / `store/TripStoreProvider.tsx` (placed by volatility, per guideline 16); new layout goes in a `*Panel.tsx` component. If `App.tsx` starts growing again, something was put in the wrong place.
21. 🆕 **Before refactoring anything untested, pin it first.** Write the characterization test against the *current* code and prove it green **before** moving a line — see `src/App.test.tsx`. A test written after the move only proves the new code agrees with itself.
22. 🆕 **Scope a bug before explaining it.** For anything failing in production, first establish *where* it fails: another device, another browser, another network. A theory explains one observation; a scope test eliminates whole families of them at once. Skipping this cost two hours and five wrong theories on 2026-08-13 — see *Diagnosing a failing Cloud Function call*.
23. 🆕 **Before debugging production behaviour, confirm the fix is actually deployed** (`git log origin/main..main`). A meaningful amount of time was lost diagnosing a bug that was already fixed locally but never pushed.
24. 🆕 **One word per thing — check the dictionary before inventing a synonym.** The UI says **مسافر** (never عضو), **منظّم الرحلة** (never المسؤول), **مصروف** (never عملية/معاملة), **المودع** (never الدفع المسبق/وديعة), **نصيب** (never حصة), **كشف الحساب** (never حركة الحساب), **الرصيد** (never المتبقي — the number is signed, and a negative «متبقٍّ» contradicts itself), **الشهر** (never الفترة/الدورة). Spell it **المودَع** with the fatha: without it the word reads as المُودِع, the depositor rather than the deposited amount. Internal names are free — `members`, `isAdmin`, `periodCount` are all fine — but the moment a string is *rendered*, it uses the dictionary. Two words for one thing make a user believe there are two things. Where a message must name a permission the reader does not have, describe the limit («ليس من صلاحيات منظّم الرحلة») rather than naming a second role. See *Design Decisions*.
25. 🆕 **لا تُضف مخالفة جديدة من طقم React Compiler — والثمانية عشر القائمة تُترك كما هي.** الطقم مدمج في `eslint-plugin-react-hooks@7.1.1` ومعطَّل عمداً في `eslint.config.js` (انظر التعليق هناك لسبب ذلك وللعدّ الحالي). القاعدتان اللتان تُخالَفان بلا انتباه: **`set-state-in-effect`** — نداء `setState` متزامن أعلى `useEffect`؛ في خطّاف اشتراك جديد اضبط راية التحميل داخل ردّ نداء `onSnapshot` أو من قيمة `useState` الابتدائية بدل أعلى التأثير. و**`refs`** — قراءة أو كتابة `ref.current` أثناء الرسم؛ للتهيئة الكسولة استعمل `useState(() => …)` لا `useRef.current ??=` (انظر `store/TripStoreProvider.tsx`). و**`purity`**: لا `Date.now()` ولا `Math.random()` كوسيط لـ`useRef`/`useState` بلا مُهيّئ كسول — الوسيط يُقيَّم في كل تصيير وتُهمَل قيمته بعد الأول.

    **والقصد منع النموّ لا فرض الإصلاح.** الثمانية عشر الباقية صنفان: 16 في خطّافات `onSnapshot` (بديلها `useSyncExternalStore`، أي إعادة كتابة طبقة البيانات — قرار مستقل لا يُتَّخذ قبل سبب أدائي **مقاس**، ولا قبل تشغيل المترجم وقياس تغطيته الفعلية: المترجم يتخطّى ما لا يترجمه ولا يشترط صفر مخالفات)، و2 إيجابيتان كاذبتان (`window.location.href` داخل معالج حدث، ومرجع ذاتي في مغلّف مؤجَّل) **لا تُعالَجان إطلاقاً** — التفافٌ يُخفي كوداً سليماً عن أداة تحليل يجعل الكود أسوأ لا أفضل.

    للقياس: انظر مدخلة `2026-09-11 (١٢)` في [CHANGELOG.md](CHANGELOG.md) — فيها الإعداد التشخيصي المؤقّت وطريقة تشغيله بلا تثبيت شيء وبلا لمس `eslint.config.js`.

26. 🆕 **Firebase stays inside `src/hooks/`.** Components and the store never import `firebase/*`, `../firebase` or `../firestore` — `no-restricted-imports` in `eslint.config.js` fails the build if they do. Need a Firebase value in the UI? Declare the shape you actually read in `types.ts` (see `AppUser`, which is only `uid`) and pass it through a hook. Do not answer the rule by adding a repository layer above the hooks; see *Design Decisions* for why that was rejected.
## آخر تحديث: 2026-12-11

### What changed on 2026-12-11 — ترقية التبعيات: شجرة الإنتاج بلا ثغرات، وNode 24 أرضيةً جديدة

ثلاث دفعات في PR ‏#132 (مدموج) و#134 (حلّ محلّ #133 المغلق). القصد صيانة أمنية لا ميزة: `npm audit` على `main` كان قد عاد إلى **61 ثغرة (5 critical)**، منها **6 في شجرة الإنتاج** بعد أن كانت صفراً.

**١) تحديثات داخل النطاقات (#132).** `npm update` ثم `npm audit fix` **بلا `--force`** في الجذر وفي `functions/`. الحصيلة: 61 ← **23، وصفر critical**.
- 🐛 **وكسرت فحص الأنواع بلا أن تُغيّر نسخة مباشرة واحدة:** `@types/node` (تبعية غير مباشرة) انتقل 22 ← 26، والقديم كان يعرّف `Array.prototype.at` فيغطّي على `lib: ES2020`. ثلاثة أخطاء في `useTripWorkspace.test.ts`. صار `lib` و`target` في `tsconfig.json` **`ES2022`** — آمن لأن أرضية المتصفح (Safari 16.4+) تدعم ES2022 كاملاً، و`tsconfig` لا يُنتج ملفات أصلاً (`--noEmit`)؛ Vite هو من يحوّل الكود.

**٢) الدوال: `firebase-admin` 12.7 ← 14.6، و`firebase-functions` 7.3 ← 7.4.**
- 🐛 **v14 حذف الواجهة المسمّاة كلياً** — `admin.firestore()` و`admin.auth()` لم تعودا موجودتين. فكان `functions/index.js` يفشل **عند التحميل**: `TypeError: admin.firestore is not a function` — أي كل الدوال معطّلة لو نُشرت. صارت `getFirestore()` من `firebase-admin/firestore` و`getAuth()` من `firebase-admin/auth` (10 مواضع)؛ `admin.initializeApp()` باقٍ كما هو.
- ثغرات `functions/`: 15 (2 critical) ← **صفر**.
- ⚠️ **يحتاج نشر الدوال:** `firebase deploy --only functions`.

**٣) `firebase` 12.19 ← 13.5، و`@firebase/rules-unit-testing` 5 ← 6.**
- 13.5 يرفع `@grpc/grpc-js` من `~1.9` إلى `~1.14.7`، فيُغلق **آخر 4 ثغرات high في شجرة الإنتاج ← صفر**. (13.4 ما زال على `~1.9.0`.)
- الحزمتان معاً: `rules-unit-testing` 6 يشترط `firebase@^13`.
- الثمن: حزمة `firebase-sdk` ‏189.5 ← **201.2 kB** مضغوطة (+6%).
- ⚠️ **لا تتبع اقتراح `npm audit`:** كان يقترح إصلاح ثغرة gRPC **بالرجوع إلى `firebase@9.14.0`**.

**٤) أرضية Node: 22.12 ← 24.12.** كل حزم `@firebase/*` في الإصدار 13 و`rules-unit-testing` 6 تعلن `engines.node: ">=24.12.0"`. صار `engines` ← `"^24.12.0 || >=26.0.0"`، وCI ← `node-version: '24'` في الوظائف الست، وVercel يقرأ النسخة من `engines`.
- **الدوال باقية على `nodejs22`**: إيقافها في Cloud Functions **2027-04-30**، وإزالتها **2027-10-31**. نقلها إلى `nodejs24` بند قادم.

**٥) `allowScripts` في `package.json`** لست حزم، بدل `allow-scripts` في `.npmrc` محلي. ⚠️ المفاتيح مقيّدة بالنسخة: ترقية أيٍّ منها تعيدها «غير مراجَعة».

**ما بقي:** TypeScript 7 (ينتظر `typescript-eslint`)، و`tar` (تطوير فقط، ينتظر `firebase-tools`)، وترقيات رئيسية اختيارية (Sentry 11، Storybook 11، `motion` 15، `vite-plugin-pwa` 2)، وتذبذب `e2e/organizer-role.spec.ts` القائم قبل الترقية.

**التحقق (Node 24.24):** lint وtypecheck ×3 نظيفة · **899** اختبار وحدة · **166** اختبار قواعد · E2E ‏**45 من 46** (`critical-flow` يفشل بالمثل على `main` لسبب في بيئة الفحص) · بناء الإنتاج · `npm audit --omit=dev`: **صفر**.

---

</div>
