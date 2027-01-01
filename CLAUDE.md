# CLAUDE.md — Project Documentation

<div dir="rtl" style="text-align: right">

## آخر تحديث: 2026-09-11

### توثيق هذا الملف أُعيد تنظيمه

كان `CLAUDE.md` قد تضخّم ليضم سجل التغييرات، وسجل القرارات المعمارية، والمرجع التقني الكامل، وجدول حل المشاكل — كل ذلك في ملف واحد. بما أن `graphify` يوفر استكشافاً للكود عبر `graphify query`، لم تعد الحاجة قائمة لوضع كل شيء هنا. الملف الآن تعريف سريع للمشروع فقط؛ التفاصيل انتقلت إلى:

- **[CHANGELOG.md](CHANGELOG.md)** — سجل "ماذا تغيّر" يوماً بيوم.
- **[docs/DECISIONS.md](docs/DECISIONS.md)** — لماذا اتُّخذ كل قرار معماري (اقرأه قبل "إصلاح" أي شيء يبدو كخطأ).
- **[docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)** — المهام الشائعة (إنشاء رحلة، منح صلاحية admin، إلخ) وجدول المشاكل وحلولها.
- **[docs/REFERENCE.md](docs/REFERENCE.md)** — هيكلية الملفات، نماذج البيانات، مرجع الدوال السحابية (API)، الاختبارات، والنشر.
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — القواعد الواجب اتباعها عند تعديل الكود.

---

## Project Overview

**Travel Wallet (لوحة مصاريف السفر)** is a Progressive Web App (PWA) for tracking and splitting group travel expenses. Built as a React SPA with full Arabic RTL support, multi-currency exchange rates, offline-first Firestore persistence, and real-time sync across devices.

**Target users:** Group travelers who need to track shared expenses, split costs, settle debts, and export reports — all in one place, without a server backend.

**Core features:**
- Multi-trip support (each trip has its own data)
- 🆕 Mandatory Google/Email sign-in via Firebase Auth + Custom Claims — no PIN, no anonymous sessions. 🆕 **One sign-in surface only (`AuthGate`)**: the second in-app sign-in modal («الدخول بحساب آخر») is gone, and after signing in the path is دخول ← رحلاتي ← الرحلة with no "account" detour — the account menu holds just who you are and sign out (see *Design Decisions*)
- 🆕 Trip membership: join an *existing* trip only via a signed invite link (`?invite=TOKEN`); start a *new* trip yourself any time — any signed-in account can self-serve create a trip and becomes its organizer immediately (see *Design Decisions*)
- 🆕 Per-user profile (`users/{uid}`: name + bank details) auto-fills bank details on trip creation, editable per trip afterward
- Real-time Firestore listeners with optimistic updates
- Offline-first: `persistentLocalCache` + `persistentMultipleTabManager`
- 🆕 Main screen is three sections only — Expenses → Balances (who-pays-whom) → Travelers; everything else (reports, charts, itinerary, monthly cycle, trip admin (which holds backup), trash) lives behind a "More" bottom sheet opened by **tapping the trip name** in the header (no separate ⋯ button; WhatsApp/Slack pattern) (see *Design Decisions*)
- Smart input bar for quick expense entry (bottom-fixed) — مبلغ + وصف فقط، والفئة تُشتقّ من الوصف
- 🆕 مسار المصروف الكامل خمس خطوات ظاهرة لا أكثر: المبلغ → ماذا كان؟ → **من دفع؟** → المشاركون → حفظ. العملة والتقسيم غير المتساوي والتاريخ لا تظهر إلا عند طلبها، والفئة تُشتقّ من الوصف (`utils/categoryGuess.ts`) بدل أن تُسأل (see *Design Decisions*)
- 160+ currencies with live exchange rates (open.er-api.com)
- Category-based spending breakdown (HTML/CSS charts — no Recharts)
- 🆕 تسجيل التحويلات: زرّ التسوية يكتب **قيد سداد** (`repayments/` عبر `recordSettlement`) — القيد الثالث في الدفتر، لا إيداع ولا مصروف: يرفع رصيد الدافع ويخفض رصيد المستلم ولا يمسّ «المودَع» ولا «إجمالي المصروف»، فيصلح لمن دفع من جيبه. يظهر تحت «الأرصدة» ويُحذف منها (يعود الدين)، وفي كشف الحساب والتقارير وExcel والنسخة الاحتياطية وسلة المهملات. متاح لمنظّم الرحلة أو المسؤول (see *Design Decisions*)
- Per-traveler account statements + PDF printing via Portal
- Full Excel export (pure-JS OOXML, no external deps)
- Haptic feedback (Web Vibration API + visual flash for iOS)
- Rate limiting on expense creation
- Trip itinerary (flights/car/train/bus) stored per-trip + "next segment" widget
- In-app admin/organizer panel: list all trips, create a trip, edit bank details and itinerary, delete an *empty* trip — 🆕 or a *completed/archived one whose balances are all zero* (see *Design Decisions*). Admins see every trip; a trip's **organizer** sees a limited panel for their own trip only
- 🆕 "My trips" picker: opening the app with no `?trip=` shows the trips you belong to instead of the default one. 🆕 Each card carries four things and no fifth — name, traveler count, total spent, status; not even the trip id, and not even for admins — and the two numbers come from server-side aggregation, not from reading each trip's collections (see *Design Decisions*)
- 🆕 Long-term trips: monthly cycles (`closeMonth` rolls balances over), mid-cycle traveler exit + refund (`exitTraveler`), and cycle-scoped reports/statements
- 🆕 Trip lifecycle advances itself: `active → completed → archived` derived from the itinerary, never deletion
- 🆕 Backup & restore: export a trip's full data, and re-create it from that backup (`restoreTrip`)
- 🆕 Optimistic locking on the itinerary (`itineraryRev`) — concurrent editors can no longer silently overwrite each other
- 🆕 Sync recovery: a fresh server read when the app returns to the foreground — 🆕 and *only* then, not on the browser's `online` event, which the Firestore SDK already handles itself (see `docs/DECISIONS.md`)
- 🆕 Error tracking via Sentry (client + Cloud Functions) — entirely optional, absent by default

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | React | ^19.3.0 |
| Language | TypeScript | ^5.9.3 (🆕 **not** 7.x — see *Design Decisions*) |
| Bundler | Vite (Rolldown) | ^8.3.0 |
| State | React Context (DataContext + UIActionsContext + UIFormContext) | — |
| Styling | Tailwind CSS | ^4.3.3 |
| Icons | Lucide React | ^1.44.0 |
| Animations | Motion (سابقاً Framer Motion) | ^13.2.0 |
| Virtual List | React Virtuoso | ^4.18.10 |
| Backend | Firebase Auth + Firestore | ^13.5.0 (🆕 needs Node 24.12+; the project floor is 24.15 — jsdom 31) |
| Offline | Firestore `persistentLocalCache` | — |
| Cloud Functions | Firebase v2 onCall (Node 24) | — |
| PWA | vite-plugin-pwa (generateSW) | ^1.3.0 |
| Testing (unit) | Vitest + React Testing Library | ^5.0.0 |
| Testing (rules) | @firebase/rules-unit-testing + Firestore emulator | ^6.0.0 |
| Testing (E2E) | Playwright (chromium) + Auth/Firestore/Functions emulators | ^1.63.0 |
| Component workshop | Storybook (react-vite) | ^10.5.7 (resolves to 10.6.0) |
| Linting | ESLint (flat config) — 🆕 no Prettier, removed 2026-09-12 | ^10.10.0 |
| Deployment (frontend) | Vercel SPA | — |
| Deployment (backend) | Firebase CLI | — |

🆕 **Tailwind v4 sets a browser floor, and that is a product decision, not a build detail.** The generated CSS uses `@property` and unprefixed `oklch()` colors, so the app now requires **Safari 16.4+ / Chrome 111+ / Firefox 128+** — on iPhone that means **iOS 16.4+**, which excludes any device that cannot pass iOS 16 (iPhone 7 and older). Opacity-modified colors (`bg-teal-50/60`) degrade gracefully through `@supports (color: color-mix(…))` with hex fallbacks, but `@property` does not. Check this against who actually uses the app before assuming it is free.

🆕 **Both `tailwind.config.js` and `postcss.config.js` are gone, deliberately.** The first held only `content` + an empty `theme.extend` + no plugins — nothing to translate, since v4 discovers templates itself and the default theme arrives with `@import 'tailwindcss'` in `src/index.css`. The second only loaded tailwind and autoprefixer, and v4 prefixes internally via Lightning CSS (`autoprefixer` and `postcss` were uninstalled with it). Tailwind is wired through `@tailwindcss/vite` in `vite.config.js`; any future theme customization belongs in a `@theme` block in CSS, not a JS config.

**No external charting library** — all charts are pure HTML/CSS. **No external XLSX library** — OOXML generated inline via `src/utils/xlsx.ts`. 🆕 **No QR library either** — `qrcode-generator` was removed once nothing imported it; if QR comes back (e.g. for invite links), *Design Decisions* explains why it should be a dependency rather than hand-rolled.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        App.tsx                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │  AuthGate    │  │   Header     │  │  SmartInputBar  │ │
│  │  (Google/    │  │  (stats +    │  │  (quick add)   │ │
│  │   Email)     │  │   collapse)  │  │                │ │
│  └─────────────┘  └──────────────┘  └────────────────┘ │
│  ┌────────────────────────────────────────────────────┐ │
│  │  <main> (PullToRefresh wrapper)                    │ │
│  │  🆕 ثلاثة أقسام لا أكثر — بهذا الترتيب:            │ │
│  │  ┌────────────────────────────────────────────────┐│ │
│  │  │ ExpensesPanel  (search + sort + virtual list)  ││ │
│  │  ├────────────────────────────────────────────────┤│ │
│  │  │ SettlementsPanel  «الأرصدة — من يدفع لمن»      ││ │
│  │  ├────────────────────────────────────────────────┤│ │
│  │  │ TravelersPanel   (cards + add form)            ││ │
│  │  └────────────────────────────────────────────────┘│ │
│  └────────────────────────────────────────────────────┘ │
│  ┌──────────────┐ ┌───────────────┐ ┌────────────┐     │
│  │ ModalManager │ │ UserProfile   │ │   Toast    │     │
│  │ (+ MoreMenu: │ │ Modal (lazy)  │ │            │     │
│  │  اسم الرحلة) │ │               │ │            │     │
│  │ (lazy, from  │ │               │ │            │     │
│  │  useModals)  │ │               │ │            │     │
│  └──────────────┘ └───────────────┘ └────────────┘     │
└─────────────────────────────────────────────────────────┘
          │                      │
     ┌────▼────┐          ┌──────▼──────┐
     │  Auth   │          │  Firestore  │
     │(Google/ │          │ (real-time) │
     │ Email)  │          └─────────────┘
     │ AuthGate│
     │  وحدها  │
     └─────────┘
```

**Data flow:** React Context (reads + actions) → Hooks (useExpenses, useTravelers, etc.) → Firestore onSnapshot listeners → Optimistic updates with `_pending` flags.

**Three contexts — split by *how often they change*, not by topic:**
- `DataContext` — read-only data (travelers, expenses, user, currencies)
- `UIActionsContext` — handler functions only; identity is stable in practice
- `UIFormContext` — the volatile expense-form state, and the handlers bound to it

🆕 The UI split is load-bearing for performance, not cosmetic — see *Design Decisions* below. 🆕 The contexts are now one Zustand store (`src/store/tripStore.ts`) with **two** slices, `data` and `actions` — the volatile form slice left for `ExpenseForm`'s props (see `docs/DECISIONS.md`). Only two components read it, both repeated per row/card: `ExpenseListItem` and `TravelerCard`.

**Trip identification:** `TRIP_ID` from `?trip=xyz` query param → used to build Firestore paths at `artifacts/{TRIP_ID}/public/data/{expenses|travelers|rateLimits}/...`

🆕 `HAS_EXPLICIT_TRIP_ID` (same module) records whether the URL actually named a trip. Opening the app *bare* means no trip was intended, so the "my trips" picker is shown instead of the default trip.

**Modal state:** 🆕 the general modals are seven *destinations the user opens on purpose* — reports, trash bin, user profile, edit trip, charts, itinerary, «هذا الشهر» — held in one discriminated union (`ModalState` in `useModals.ts`) so only one can be open at a time, and rendered by `ModalManager.tsx` (except the user profile, rendered by `App.tsx` so it also works on the "my trips" screen). **Confirmations and edits are not in the union; they live inside the window they belong to**: closing the month is a step inside «هذا الشهر», a long-term traveler's exit and a deposit edit are sections inside the traveler profile, and deleting an expense or a traveler is a soft delete with an «تراجع» toast, no confirmation at all. Five states have left the union this way — read the header of `useModals.ts` before adding one back. The one remaining exception is the "More" sheet (`MoreMenu.tsx`): it owns only its own open/closed state and opens no data. (The admin sign-in modal and the expense delete confirmation that this paragraph used to list as exceptions no longer exist.)

---

## Development Setup

```bash
# Prerequisites: Node.js v24.15+ (أو 26+ — يفرضها jsdom 31 فوق firebase 13)، Firebase CLI، Vercel CLI

# 1. Install dependencies
npm install

# 1b. Firebase config (required — the app refuses to start without it)
cp .env.example .env.local
# then fill the values from Firebase Console › Project settings › Your apps

# 2. Set up Firebase
firebase login
firebase use travelapp-87206

# 3. Create a trip (interactive)
node scripts/create-trip.mjs

# 4. Deploy Firestore rules + Cloud Function (after creating a trip)
firebase deploy --only firestore:rules
firebase deploy --only functions

# 5. Grant admin privileges to a user who has logged in at least once
node scripts/set-admin.mjs grant admin@example.com

# 6. Start dev server
npm run dev

# 7. Open http://localhost:5173/?trip=YOUR_TRIP_ID, sign in (Google/Email),
#    then generate an invite link from the trip's admin panel ("المسافرون" tab)
#    to bring other members in — there is no PIN to share.

# 8. (optional) Prepare the E2E browser — first time only
npm run e2e:install
```

**Important:** The app reads `TRIP_ID` from `?trip=xyz` in the URL. Without it, it defaults to `?trip=travelapp-87206` — and 🆕 if you already belong to trips, the "my trips" picker is shown instead of that trip.

🆕 **Prerequisite for the rules and E2E suites: a JDK at version 25 or newer.** The Firestore emulator is a JVM process; without any JDK both fail with «Unable to locate a Java Runtime» buried in `firebase-debug.log`. 🆕 And with a JDK *older than 25* they fail differently — «firebase-tools no longer supports Java version before 25» — because `firebase-tools` 16 raised its floor (`MIN_SUPPORTED_JAVA_MAJOR_VERSION = 25`; it was 21 in v15). CI pins the version explicitly via `actions/setup-java` rather than relying on whatever the runner image ships.

🆕 **Cloud Function calls work under `npm run dev` with no proxy of any kind.** The client calls functions through `httpsCallable`, which derives the URL from `projectId`, so the dev server has nothing to forward. The old `/api/*` dev proxy — and the `vercel.json` rewrite it mirrored — are both gone; see *Environment Variables*.

### استخدام graphify أثناء العمل على المشروع

هذا المشروع لديه رسم معرفي (knowledge graph) في `graphify-out/` يضم العُقد المحورية (god nodes)، وبنية المجتمعات (community structure)، والعلاقات بين الملفات.

- لأسئلة عن الكود، شغّل `graphify query "<question>"` أولاً عند وجود `graphify-out/graph.json`. استخدم `graphify path "<A>" "<B>"` للعلاقات، و`graphify explain "<concept>"` لمفاهيم محددة. هذه الأوامر تُعيد رسماً فرعياً مركّزاً، أصغر بكثير عادةً من `GRAPH_REPORT.md` أو نتائج grep الخام.
- إذا وُجد `graphify-out/wiki/index.md`، استخدمه للتنقّل الواسع بدلاً من تصفح المصدر مباشرة.
- اقرأ `graphify-out/GRAPH_REPORT.md` فقط لمراجعة معمارية واسعة، أو عندما لا تكفي نتائج query/path/explain.
- بعد تعديل الكود، شغّل `graphify update .` لإبقاء الرسم محدّثاً (استخراج AST فقط، بلا تكلفة API).

---

## Environment Variables

Firebase client config now comes from **build-time** env vars (`import.meta.env`), not from hardcoded values. Copy `.env.example` to `.env.local` and fill it from Firebase Console › Project settings › Your apps.

```
VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID,
VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID,
VITE_FIREBASE_APP_ID          # all required — the app throws at startup if any is missing
VITE_FIREBASE_MEASUREMENT_ID  # optional (analytics only)
```

These are not secrets — a Firebase client config is public by design and ships in the JS bundle. Security lives in `firestore.rules` and the functions. The env vars exist so a build can be pointed at a different project without editing tracked code.

**Missing vars fail loudly at startup, by design.** The only sensible fallback would be the production config, and silently falling back to it means a misconfigured staging build writes to the production database. `src/firebase.ts` throws and names the missing variables instead.

🆕 **Error tracking (Sentry) is the one deliberate exception to that rule — it's fully optional.** `VITE_SENTRY_DSN` (client) and a Firebase secret `SENTRY_DSN` (Cloud Functions, `firebase functions:secrets:set SENTRY_DSN`) both default to absent, and `src/sentry.ts`/`functions/index.js`'s `initSentryOnce` simply skip initialization when unset — the app and functions work identically either way. See `docs/DECISIONS.md` for why Sentry was added and why it's unified across client + functions instead of relying on GCP's free automatic Error Reporting alone. Source-map upload (`@sentry/vite-plugin` in `vite.config.js`) needs three more build-time-only vars — `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` — and no-ops silently when `SENTRY_AUTH_TOKEN` is absent (true for every CI run; only Vercel's real build has it once configured).

**Vite substitutes `VITE_*` at build time, not runtime.** They must exist in the build environment: `.env.local` locally, and Vercel › Project Settings › Environment Variables for deploys. Adding them to Vercel *after* a deploy does nothing until you redeploy.

🆕 **A second environment now works from the env vars alone.** Everything the client touches — Firestore, Auth **and Cloud Functions** — follows `VITE_FIREBASE_PROJECT_ID`.

This used not to be true. The client called functions through `fetch('/api/verifyTripPin')`, a `vercel.json` rewrite pointing at a **literal** function URL, and Vercel does not interpolate env vars in rewrite destinations. So a preview build authenticated against staging while calling production's functions: the function received a token issued by a different project and rejected it as `unauthenticated`, and read `tripSecrets` from the wrong database. Staging was not merely awkward, it could not work.

The fix was to stop hand-rolling the call. `httpsCallable` derives the function URL from the app's `projectId`, so it follows the environment for free — and `getFunctions` was already exported from `src/firebase.ts`, unused, since the beginning. `vercel.json` no longer needs any rewrite, and the `/api` dev proxy is gone with it.

Two things still need setting per environment, but both accept it now:

| Place | How to point it at another project |
|---|---|
| `.firebaserc` | 🆕 multi-project: `firebase use staging` or `--project staging` |
| admin scripts | 🆕 `FIREBASE_SERVICE_ACCOUNT=serviceAccountKey.staging.json node scripts/…` |

Unrelated but easy to confuse: `DEFAULT_TRIP_ID` in `src/utils/tripId.ts` is the string `travelapp-87206`, which happens to match the project id. It is a *trip* id, not a project id — changing it breaks existing trip links.

### Setting up a staging environment (🆕)

1. Create a second Firebase project; enable **Google** and **Email/Password** auth (🆕 no Anonymous provider needed — see *Design Decisions*), and create a Firestore database.
2. Put its id in `.firebaserc` under `staging`, then deploy the backend to it:
   `npx firebase deploy --only firestore:rules,functions --project staging`
3. Download that project's service-account key as `serviceAccountKey.staging.json` (git-ignored by the `serviceAccountKey*.json` pattern), then seed it:
   `FIREBASE_SERVICE_ACCOUNT=serviceAccountKey.staging.json node scripts/create-trip.mjs`
4. In Vercel › Settings › Environment Variables, set the six `VITE_FIREBASE_*` values for the **Preview** environment only, pointing at the staging project. Leave **Production** on the production project.
5. Redeploy. Preview deployments now read and write staging exclusively.

Every admin script prints the project id it is about to touch before doing anything — the last guard against running a seeding script against production while believing you are on staging.

For deployment:
- `.env.local` is **git-ignored** (`*.local` in `.gitignore`) and holds the real values. `.env.example` is tracked as the template.
- A service-account key is required for all admin scripts. The default is `serviceAccountKey.json`; override per environment with `FIREBASE_SERVICE_ACCOUNT`. All `serviceAccountKey*.json` files are git-ignored. **Never commit one.**
- 🆕 No `.npmrc` / `legacy-peer-deps` anymore. `npm install` resolves cleanly with npm's default (strict) peer-dependency resolution. (The conflict that once needed it was `@vitest/ui`, which has since been removed — no script used it.)

---

## Contributing Guidelines

للمساهمة وكتابة الكود، يرجى مراجعة ملف [`CONTRIBUTING.md`](CONTRIBUTING.md) — 26 قاعدة يجب اتباعها عند تعديل الكود.

</div>
