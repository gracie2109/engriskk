# Kế hoạch kỹ thuật: khung Expo + Supabase cho Lộ Trình 90 TOEIC

Ngày viết: 29/11/2026 · Người viết: tech-lead (Opus) · Trạng thái: bản nháp chờ grace duyệt
Ký hiệu: **[Nguồn]** = lấy từ tài liệu chính thức hoặc từ code hiện có trong repo. **[Suy luận]** = đánh giá của tech-lead, cần kiểm khi làm.

Tài liệu này là kế hoạch để giao Sonnet code từng milestone. Chưa có dòng code app nào được viết.

---

## 1. Tóm tắt quyết định và giả định

### 1.1 Quyết định chính

| # | Quyết định | Lý do ngắn |
|---|---|---|
| D1 | Một app **Expo (Expo Router, TypeScript)** cho web + Android + iOS, backend là **Supabase** (Auth OTP email, Postgres + RLS), không BE riêng | Theo khuyến nghị PR #2 (`docs/kien-truc-web-app.md`, nhánh `claude/project-thread-q33doj`), coi như đã đồng ý |
| D2 | Monorepo **npm workspaces**, không Turborepo/Nx | Ít cấu hình nhất; đủ cho 1 app + 3 package. Có thể thêm Turbo sau |
| D3 | Package dùng chung ở dạng **mã nguồn TS** (không build bước riêng); Metro, Vitest, tsc đọc thẳng `src/` | Bỏ được bước build/watch; Expo hỗ trợ monorepo tự động [Nguồn: Expo docs "Work with monorepos", từ SDK 52 Metro tự nhận workspace] |
| D4 | **Nội dung học nằm trong JSON đóng gói** (`packages/content`), không lưu trong DB ở giai đoạn 1 | Chạy offline, không tốn băng thông/DB, review nội dung bằng PR. Bảng content chỉ khi cần CMS |
| D5 | **Offline-first**: kho cục bộ là nguồn sự thật trên máy; Supabase là bản sao để đồng bộ nhiều máy | Giữ trải nghiệm như web tĩnh hiện tại (không cần mạng, không cần đăng nhập) |
| D6 | Kho cục bộ: **AsyncStorage** (`@react-native-async-storage/async-storage`) trên cả native và web | Chạy được trong Expo Go và web (web dùng localStorage). Phương án bị loại: xem 6.1 |
| D7 | Chế độ **khách** mặc định; đăng nhập OTP là tùy chọn để đồng bộ | Người dùng mới học ngay; dữ liệu khách được gộp lên tài khoản khi đăng nhập |
| D8 | Quản lý state không dùng thư viện: store tự viết + `useSyncExternalStore` | Ít phụ thuộc, dễ test, học được nhiều |
| D9 | Style bằng `StyleSheet` + token theme, không NativeWind/Tamagui | Ít cấu hình Metro/Babel; token lấy từ Stitch |
| D10 | Test: **Vitest** cho `packages/*`, **jest-expo** chỉ cho vài component, **Playwright** cho bản web | Vitest nhanh và chạy TS sẵn; Jest chỉ dùng ở chỗ cần preset RN |
| D11 | Web xuất dạng **SPA** (`web.output: "single"`) lên Vercel ở M8; SSG để sau khi làm landing | Màn học phụ thuộc dữ liệu cục bộ, SSG dễ lỗi `window is not defined` [Suy luận] |
| D12 | Ghi âm **chỉ trên máy**; DB chỉ lưu metadata (điểm tự chấm, thời lượng) | Storage free 1 GB [Nguồn: PR #2]; quyền riêng tư |
| D13 | Xóa tài khoản bằng **Edge Function `delete-account`** gọi Admin API | Cách được Supabase hướng dẫn; service-role chỉ nằm trong env của function |
| D14 | `app/` và `web/` tĩnh **giữ nguyên, chạy song song** trên GitHub Pages cho tới ngày tắt (mục 7.4) | Không làm mất dữ liệu `lt90v1` của grace |

### 1.2 Bốn câu hỏi chưa chốt (từ PR #2) và giả định đang dùng

| Câu hỏi | Giả định trong plan | Nếu grace trả lời khác |
|---|---|---|
| Q1. Có muốn học Next.js như mục tiêu riêng? | **Không**, ưu tiên Expo. Monorepo vẫn chừa chỗ `apps/web` | Thêm `apps/web` (Next.js) sau M8, dùng lại `core`, `content`, `data-access`; không đổi gì ở M0–M7 |
| Q2. Có cần trang công khai/SEO? | **Chỉ 1 trang giới thiệu** + chính sách riêng tư, làm ở M9 | Nếu cần nhiều trang bài học công khai: chuyển sang SSG hoặc Next.js |
| Q3. Có lên App Store? | Thứ tự **web (Vercel) → Android (Play, 25 USD) → iOS (99 USD/năm)**; iOS ngoài phạm vi plan này, chỉ chuẩn bị (xóa tài khoản, privacy) | Nếu lên iOS sớm: thêm M10 build iOS qua EAS |
| Q4. Thiết bị học chính? | **iPad (Safari/web) và điện thoại**; layout phải ổn ở 768–1024 px và 360–430 px | Nếu chủ yếu điện thoại: đưa dev build Android lên trước M8 |

---

## 2. Cấu trúc monorepo

### 2.1 Cây thư mục đích

```
/ (gốc repo)
├─ index.html                 # giữ nguyên: chuyển hướng sang app/ (GitHub Pages)
├─ .nojekyll                  # MỚI (M0): tắt Jekyll để Pages không xử lý docs/*.md, node_modules...
├─ app/index.html             # web tĩnh v1, chỉ sửa nhỏ: nút tải file sao lưu (M5)
├─ web/index.html             # giữ nguyên
├─ docs/                      # tài liệu (file này)
├─ package.json               # "private": true, "workspaces": ["apps/*","packages/*"], scripts gốc
├─ package-lock.json
├─ tsconfig.base.json         # strict, moduleResolution "bundler", resolveJsonModule
├─ vitest.workspace.ts        # chạy test của packages/*
├─ eslint.config.mjs          # flat config, luật ranh giới import (2.2)
├─ .editorconfig, .prettierrc
├─ .env.example               # biến cho scripts chạy local (placeholder)
├─ .github/workflows/
│  ├─ ci.yml                  # lint + typecheck + test + content:check
│  ├─ keep-alive.yml          # ping Supabase mỗi 3 ngày (M3)
│  └─ e2e-web.yml             # Playwright trên bản web export (M8)
├─ apps/
│  └─ mobile/                 # Expo app (tên package: @lt90/mobile)
│     ├─ app.config.ts        # cấu hình Expo, đọc EXPO_PUBLIC_*
│     ├─ .env.example
│     ├─ metro.config.js      # chỉ thêm nếu cần (mặc định Expo tự nhận monorepo)
│     ├─ app/                 # route Expo Router (mục 8)
│     ├─ src/ui/              # component dùng chung
│     ├─ src/theme/           # token màu, chữ, khoảng cách
│     ├─ src/features/<tên>/  # hook + logic màn hình theo tính năng
│     ├─ src/platform/        # speech, audio, notifications (.native.ts / .web.ts)
│     └─ e2e/                 # Playwright (web)
├─ packages/
│  ├─ core/                   # @lt90/core: types + logic thuần, KHÔNG phụ thuộc gì
│  ├─ content/                # @lt90/content: JSON nội dung + zod schema + validator
│  └─ data-access/            # @lt90/data-access: local store, sync, Supabase client, migrate v1
├─ supabase/
│  ├─ config.toml             # supabase init
│  ├─ migrations/             # SQL có timestamp
│  ├─ seed.sql                # dữ liệu mẫu local (không có user)
│  └─ functions/delete-account/index.ts
└─ scripts/
   ├─ extract-content.mjs     # D trong app/index.html -> packages/content/data/*.json
   ├─ check-content.ts        # gọi validator (chạy bằng tsx)
   ├─ create-test-user.mjs    # tạo tài khoản test đã xác nhận (service-role, chỉ local)
   └─ check-pages.sh          # kiểm GitHub Pages vẫn phục vụ app/ (M0)
```

GitHub Pages: nguồn vẫn là `main` / root [Nguồn: skill deploy-pages]. Thêm thư mục code không làm hỏng Pages vì `index.html` gốc và `app/` giữ nguyên; `node_modules` không được commit (`.gitignore`). Rủi ro duy nhất là Jekyll xử lý file `.md` có `{{ }}` (cú pháp Liquid, ví dụ `{{ .Token }}` trong mục 5) và làm build Pages lỗi, nên **M0 thêm `.nojekyll`** [Suy luận].

### 2.2 Ranh giới phụ thuộc

```
apps/mobile ──> @lt90/data-access ──> @lt90/core
     │                                   ^
     └──────> @lt90/content ─────────────┘ (chỉ import type)
```

| Package | Được import | Cấm |
|---|---|---|
| `core` | không gì (chỉ TS chuẩn) | React, RN, supabase-js, `Date.now()` ẩn trong hàm logic (ngày phải truyền vào) |
| `content` | `core` (type), `zod` | React, RN, supabase-js |
| `data-access` | `core`, `@supabase/supabase-js`, AsyncStorage (qua interface `KeyValueStorage` truyền vào) | React, component UI |
| `apps/mobile` | cả ba package, Expo libs | gọi `supabase.from(...)` trực tiếp trong component |

Thực thi bằng ESLint `no-restricted-imports`:
- trong `packages/core/**`: cấm `react*`, `expo*`, `@supabase/*`, `@lt90/*`.
- trong `apps/mobile/app/**` và `apps/mobile/src/ui/**`: cấm `@supabase/supabase-js`.

### 2.3 Cấu hình workspace

- **package.json gốc**: `"workspaces": ["apps/*", "packages/*"]`; scripts: `lint`, `typecheck` (`npm run typecheck --workspaces --if-present`), `test` (`vitest run`), `content:extract`, `content:check`, `web` (`npm -w @lt90/mobile run web`).
- **Package nội bộ**: `package.json` có `"name": "@lt90/core"`, `"private": true`, `"main": "src/index.ts"`, `"types": "src/index.ts"`, `"exports": { ".": "./src/index.ts" }`. App khai báo `"@lt90/core": "*"` trong dependencies.
- **TypeScript**: `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `moduleResolution: "bundler"`, `resolveJsonModule`, `isolatedModules`). Mỗi package `extends` file này; app extends `expo/tsconfig.base` rồi bật lại `strict`. Không dùng `paths` (symlink của npm workspaces là đủ).
- **Metro**: từ SDK 52, Expo tự cấu hình monorepo, không cần `watchFolders`/`nodeModulesPaths` thủ công [Nguồn: Expo docs monorepos]. Chỉ thêm `metro.config.js` nếu gặp lỗi resolve; khi thêm, dùng `getDefaultConfig(__dirname)` của `expo/metro-config`.
- **Trùng phiên bản React**: chỉ `apps/mobile` khai báo `react`, `react-native`. Packages không khai báo React. CI chạy `npm ls react` và báo lỗi nếu có hơn 1 bản [Suy luận: lỗi phổ biến nhất khi dùng monorepo với RN].
- **Vitest**: `vitest.workspace.ts` gồm `packages/*`; môi trường `node`. Không chạy Vitest trong `apps/mobile`.
- **jest-expo**: chỉ trong `apps/mobile` cho 3–5 test component (QuizOption, DiffText). Tùy chọn, có thể bỏ nếu tốn công.
- **Phiên bản Expo SDK**: **không đoán**. Lúc làm M0, chạy `npx create-expo-app@latest apps/mobile --template default` rồi ghi phiên bản SDK thật vào PR. PR #2 có nhắc tài liệu `v57.0.0` của expo-audio, nhưng cần tra trang changelog Expo lúc làm. Mọi thư viện Expo cài bằng `npx expo install <pkg>` để lấy bản khớp SDK.
- Node: ghi `"engines": { "node": ">=20" }` và `.nvmrc` theo bản LTS hiện hành lúc làm.

---

## 3. Package `core`

Nguyên tắc: hàm thuần, **ngày "hôm nay" và hàm ngẫu nhiên luôn là tham số**, không đọc đồng hồ hay `Math.random` bên trong. Mỗi file < 300 dòng (dự kiến 40–150 dòng).

### 3.1 Danh sách module

```
packages/core/src/
├─ index.ts                 # re-export
├─ types/
│  ├─ date.ts               # Ymd
│  ├─ content.ts            # kiểu nội dung (Day, P5Item, ...)
│  ├─ question.ts           # Question, Part, QuestionBank
│  └─ state.ts              # UserState v2 và các phần con
├─ date/ymd.ts              # helper ngày địa phương
├─ plan/day.ts              # dayN, started, tasksFor
├─ review/wrong-srs.ts      # lịch ôn câu sai 1/3/7/14/30
├─ vocab/card-srs.ts        # rateCard, vocabQueue
├─ stats/streak.ts          # streak, xp, bump
├─ stats/scoring.ts         # estimate, accuracy theo phần/chủ điểm
├─ quiz/question-bank.ts    # buildQuestionBank từ content
├─ quiz/mock.ts             # mockIds, gradeQuiz
├─ quiz/shuffle.ts          # shuffle(rng), shuffleOptions
├─ dictation/diff.ts        # normalizeWords, lcsDiff, dictationScore
└─ speech/speaker.ts        # tách "Woman:/Man:" để chọn cao độ giọng
```

### 3.2 Chữ ký hàm (TypeScript)

```ts
// types/date.ts
export type Ymd = string & { readonly __brand: 'Ymd' }; // 'YYYY-MM-DD'

// date/ymd.ts — tính bằng Date.UTC trên (y,m,d) để không lệch do DST
export function toYmd(d: Date): Ymd;                // dùng getFullYear/getMonth/getDate (giờ máy)
export function isYmd(s: string): s is Ymd;          // regex + ngày hợp lệ
export function parseYmd(s: Ymd): { y: number; m: number; d: number };
export function addDays(s: Ymd, n: number): Ymd;
export function diffDays(a: Ymd, b: Ymd): number;    // a - b, số nguyên
export function formatDdMm(s: Ymd): string;          // '05/12'

// types/question.ts
export type Part = 'p2' | 'p3' | 'p5' | 'p7';
export type QuestionId = string;                     // 'p5-0', 'p2-3', 'p3-1-0', 'p7-2-1'
export interface Question {
  id: QuestionId; part: Part; topic: string; stem: string;
  options: string[]; answer: number; explanation: string;
  context?: { audio?: string[]; title?: string; text?: string };
}
export type QuestionBank = Readonly<Record<QuestionId, Question>>;

// types/state.ts (UserState v2 — xem 7.3)
export interface Profile { name: string; level: string; target: number; dailyMinutes: number; start: Ymd }
export interface WrongItem { step: number; due: Ymd; n: number; resolvedAt?: Ymd; updatedAt: string }
export interface Attempt { id: string; day: Ymd; part: Part; topic: string; ok: boolean; qid?: QuestionId }
export interface MockResult { id: string; day: Ymd; mode: 'quick' | 'full'; n: number; ok: number;
  lo: number; hi: number; byPart: Partial<Record<Part, [number, number]>>; durationSec: number }
export interface CardState { ivl: number; ease: number; due: Ymd; born: Ymd; updatedAt: string }
export type Rating = 0 | 1 | 2 | 3;                  // Lại / Khó / Được / Dễ

// plan/day.ts
export const PLAN_DAYS = 90;
export function dayN(profile: Profile | null, today: Ymd): number;      // kẹp 1..90; null -> 1
export function started(profile: Profile | null, today: Ymd): boolean;  // today >= start
export type TaskKey = 'vocab' | 'listen' | 'gram' | 'read' | 'speak' | 'log';
export function tasksFor(dailyMinutes: number): TaskKey[];              // <=60 -> vocab, listen, speak
export function taskDoneKey(day: Ymd, k: TaskKey): string;              // 'YYYY-MM-DD:k' (tương thích v1)

// review/wrong-srs.ts
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;
export function recordWrong(prev: WrongItem | undefined, today: Ymd, nowIso: string): WrongItem;
export function reviewAnswer(prev: WrongItem, ok: boolean, today: Ymd, nowIso: string): WrongItem;
export function dueWrongIds(wrong: Record<QuestionId, WrongItem>, today: Ymd, bank: QuestionBank): QuestionId[];
export function isResolved(w: WrongItem): boolean;

// vocab/card-srs.ts
export const NEW_CARDS_PER_DAY = 15;
export const DEFAULT_EASE = 2.3;
export const MIN_EASE = 1.3;
export function rateCard(prev: CardState | undefined, r: Rating, today: Ymd, nowIso: string): CardState;
export function vocabQueue<T extends { word: string }>(deck: T[], srs: Record<string, CardState>,
  today: Ymd, rng: () => number): { due: T[]; fresh: T[] };
export function knownCount(srs: Record<string, CardState>): number;    // ivl >= 7

// stats/streak.ts
export function streak(act: Record<Ymd, number>, today: Ymd): number;
export function totalActivity(rows: { day: Ymd; count: number }[]): Record<Ymd, number>; // gộp theo ngày

// stats/scoring.ts
export function estimate(acc: number): [lo: number, hi: number];
export function accuracyByPart(attempts: Attempt[]): Partial<Record<Part, [ok: number, n: number]>>;
export function topWrongTopics(attempts: Attempt[], limit?: number): [topic: string, n: number][];

// quiz/*
export function buildQuestionBank(c: ContentBundle): QuestionBank;
export function shuffle<T>(a: readonly T[], rng: () => number): T[];
export function shuffleOptions(q: Question, rng: () => number): { order: number[]; answerIndex: number };
export function mockIds(bank: QuestionBank, mode: 'quick' | 'full', rng: () => number): QuestionId[];
export function gradeQuiz(qs: { q: Question; picked: number | null; answerIndex: number }[]):
  { ok: number; n: number; byPart: Partial<Record<Part, [number, number]>>; wrongIds: QuestionId[] };

// dictation/diff.ts
export type DiffToken = ['ok' | 'miss' | 'no', string];
export function normalizeWords(s: string): string[];
export function lcsDiff(ref: string[], got: string[]): DiffToken[];
export function dictationScore(ref: string, got: string): { tokens: DiffToken[]; acc: number; missed: string[] };

// speech/speaker.ts
export function parseSpeakerLine(line: string): { speaker: 'woman' | 'man' | 'other' | null; text: string; pitch: number };
```

Ghi chú hành vi phải giữ đúng như v1 [Nguồn: `app/index.html` dòng 176–190, 336–340, 386–394, 411–440]:

| Hàm | Hành vi v1 cần giữ |
|---|---|
| `recordWrong` | Sai: `step=0`, `due=today+1`, `n=(prev.n||0)+1`. Trả lời **đúng ở bài luyện thường không đụng** vào `wrong` |
| `reviewAnswer` | Đúng: `step++`; nếu `step>=5` thì đánh dấu đã thuộc (v1 xóa; v2 đặt `resolvedAt` để đồng bộ được), ngược lại `due=today+IV[step]` (3, 7, 14, 30). Sai: `step=0`, `due=today+1`. Câu không có trong `wrong`: chỉ ghi attempt |
| Attempt | Mỗi câu (luyện, ôn, thi) ghi một attempt. Cục bộ giữ **tối đa 800**, cắt bản cũ nhất |
| `rateCard` | Mặc định `{ivl:0, ease:2.3, due:today, born:today}`. r=0: `ivl=1`, `ease=max(1.3, ease-0.2)`, `due=today`, đưa thẻ lại cuối hàng. r=1: `ivl=max(1, round((ivl||1)*1.2))`. r=2: `ivl=max(2, round((ivl||1)*ease))`. r=3: `ivl=max(4, round((ivl||1)*ease*1.4)+1)`, `ease+=0.1`. r>0: `due=today+ivl` |
| `vocabQueue` | `due` = thẻ có srs và `due<=today` (xáo trộn); `fresh` = thẻ chưa có srs, lấy theo thứ tự bộ từ, tối đa `15 - số thẻ có born==today` |
| `streak` | Nếu hôm nay chưa hoạt động thì bắt đầu đếm từ hôm qua; đếm lùi tới ngày đầu tiên không có hoạt động |
| `estimate` | `mid=round((100+acc*750)/5)*5`; trả `[max(10,mid-40), min(990,mid+40)]`. acc=0 -> [60,140]; acc=1 -> [810,890] |
| `mockIds` | quick: p2×4, p3×4, p5×8, p7×4 = 20 câu (ngẫu nhiên). full: toàn bộ p2(15) + p3(8) + p5(40) + p7(12) = 75, xáo trong từng phần, giữ thứ tự phần |
| `dictationScore` | `normalizeWords`: chữ thường, bỏ ký tự ngoài `[a-z0-9' ]`, gộp khoảng trắng. `acc=round(ok/ref.length*100)`. `missed` = từ `miss` duy nhất, dài > 2 ký tự. Điểm lưu = max(cũ, mới) |
| XP (để ở `streak.ts`, hằng số) | đánh dấu nhiệm vụ +15; mỗi câu đúng +10; thẻ từ r>0 +5; tự chấm nói +20; chép chính tả lần đầu `10+round(acc/10)`. Mỗi lần cộng XP tăng `act[today]` thêm 1. Bỏ đánh dấu nhiệm vụ **không trừ XP** |
| `tasksFor` | `dailyMinutes<=60` chỉ còn `vocab, listen, speak` |

### 3.3 Ngày và múi giờ

- Mọi ngày học là chuỗi `Ymd` theo **giờ máy người dùng** (giống v1). So sánh bằng chuỗi (`a <= b`), vì định dạng `YYYY-MM-DD` sắp xếp đúng theo thứ tự chữ.
- `addDays`/`diffDays` tính qua `Date.UTC(y, m-1, d)` để không bị lệch khi đổi giờ mùa hè (v1 dùng `Math.round` với giờ địa phương, chạy được nhưng mong manh).
- Thời điểm cập nhật (`updatedAt`) là ISO UTC (`new Date().toISOString()`), chỉ dùng để giải quyết xung đột, không dùng để tính ngày học.
- Trong DB: ngày học lưu kiểu `date` (không múi giờ), thời điểm lưu kiểu `timestamptz`. `profiles.timezone` (IANA, ví dụ `Asia/Ho_Chi_Minh`) chỉ để tham khảo và hẹn giờ nhắc.
- App lấy "hôm nay" tại một chỗ duy nhất (`apps/mobile/src/features/clock.ts`: `todayYmd()`), tính lại khi app quay về foreground (qua nửa đêm).

### 3.4 Kế hoạch test (Vitest)

Một file test cạnh mỗi module (`*.test.ts`). Ca biên bắt buộc:

| Module | Ca thử |
|---|---|
| `ymd` | cuối tháng (31/01 + 1), năm nhuận (28/02/2028 + 1 = 29/02), cuối năm, `diffDays` âm, `isYmd('2026-02-30')` = false, chạy với `TZ=America/New_York` qua mốc DST (đặt `process.env.TZ` trong script test) |
| `day` | profile null -> 1; trước ngày bắt đầu -> 1 và `started=false`; ngày 90 và 120 -> 90; `tasksFor(60)` = 3 nhiệm vụ, `tasksFor(180)` = 6 |
| `wrong-srs` | sai -> due +1; đúng liên tiếp 5 lần: due +3, +7, +14, +30, rồi resolved; sai ở bậc 3 -> về bậc 0; `n` tăng dồn; bỏ nhiều ngày (due quá hạn vẫn nằm trong `dueWrongIds`); id không còn trong bank bị lọc |
| `card-srs` | thẻ mới mỗi mức đánh giá; ease không xuống dưới 1.3; r=0 thì due hôm nay; giới hạn 15 thẻ mới khi đã học 10 hôm nay -> còn 5; ngày khác -> lại 15 |
| `streak` | không có hoạt động -> 0; chỉ hôm qua -> 1; hôm nay + 2 ngày trước liền -> 3; bị ngắt 1 ngày |
| `scoring` | acc 0, 0.5, 1, giá trị lẻ (0.333) chia hết cho 5; kẹp 10..990 |
| `mock` | quick đúng 4/4/8/4 và không trùng; full đủ 75; `rng` cố định -> kết quả lặp lại được |
| `diff` | giống hệt -> 100; chuỗi rỗng; thiếu từ; thừa từ; dấu câu và chữ hoa; ref rỗng không chia 0 (trả acc 0) |
| `question-bank` | tạo đúng 15+8+40+12 = 75 câu với id `p3-i-j`, `p7-i-j`; đáp án p2/p3/p7 = 0 như v1 |

Mục tiêu: phủ dòng ≥ 90% cho `core` (`vitest --coverage`, dùng `@vitest/coverage-v8`).

Ngoài ra có **test đối chiếu v1** (`packages/core/test/parity.test.ts`): chép nguyên văn các hàm `record`, `reviewResult`, `rateCard`, `estimate`, `lcsDiff` từ `app/index.html` vào `test/fixtures/v1-logic.js` (chỉ dùng trong test), chạy cùng 200 chuỗi thao tác ngẫu nhiên có `seed`, so kết quả với core mới.

---

## 4. Package `content`

### 4.1 Cấu trúc

```
packages/content/
├─ data/
│  ├─ days.json           # 90 mục
│  ├─ p2.json  p3.json  p5.json  p7.json
│  ├─ dictation.json      # 40 câu
│  ├─ vocab.json          # 100 từ
│  ├─ grammar.json        # 17 chủ điểm
│  ├─ speaking.json       # 6 đề nói
│  └─ labels.json         # tên phần (PARTN), tên chủ điểm (TOPICN), tên giai đoạn
├─ src/
│  ├─ schema.ts           # zod schema cho từng file
│  ├─ index.ts            # import JSON, parse 1 lần, export ContentBundle đã kiểm
│  └─ validate.ts         # luật chéo giữa các file (id, tham chiếu, độ dài)
└─ test/validate.test.ts
```

### 4.2 Schema (dạng chuẩn hóa, có `id` rõ ràng)

| File | Dạng mỗi mục | Ghi chú chuyển từ D |
|---|---|---|
| `days.json` | `{ n, week, phase, grammar, listening, reading, speaking, sunday: boolean }` | Bỏ trường `d` (ngày cố định 2026-11-23 của riêng grace); ngày thật = `profile.start + n - 1` |
| `p5.json` | `{ id:'p5-<i>', topic, stem, options[4], answer:0..3, explanation }` | từ `[stem, opts, ans, topic, exp]` |
| `p2.json` | `{ id:'p2-<i>', prompt, options[3], answer:0, explanation }` | `answer` luôn 0 trong v1 (app xáo khi hiển thị) |
| `p3.json` | `{ id:'p3-<i>', lines[], questions:[{ id:'p3-<i>-<j>', stem, options[4], answer:0, explanation }] }` | |
| `p7.json` | `{ id:'p7-<i>', title, text, questions:[...] }` | |
| `dictation.json` | `{ id:'dict-<i>', level:'A2'|'B1'|..., text, vi }` | khóa `S.dict[i]` của v1 -> `dict-<i>` |
| `vocab.json` | `{ id:'v-<slug>', word, pos, meaningVi, exampleEn, exampleVi?, ipa?, topic? }` | theo skill vocab-srs; SRS vẫn khóa bằng `word` (như v1) |
| `grammar.json` | `{ id: topicKey, title, body, examples[] }` | `id` trùng `topic` của p5 |
| `speaking.json` | `{ id:'speak-<i>', title, task, script[] }` | khóa `S.speak[i]` -> `speak-<i>` |

**Id là bất biến**: sau lần trích xuất đầu tiên, id không bao giờ được đổi hay đánh lại số, vì tiến độ của người dùng (`wrong`, `dictation`, `speaking`) khóa theo id. Câu mới thêm id mới ở cuối (`p5-40`, ...). Câu bị bỏ thì thêm `"retired": true`, không xóa.

Kiểu TS nằm trong `core/types/content.ts`; `content/src/schema.ts` kiểm tra khớp bằng khẳng định kiểu:
`type _Check = Assert<Equal<z.infer<typeof P5Schema>, P5Item>>;`

### 4.3 Validator (`npm run content:check`, chạy trong CI)

Lỗi (làm CI đỏ):
1. Parse zod mọi file; không có chuỗi rỗng, chuỗi đã `trim`.
2. Id duy nhất trên **toàn bộ** nội dung; id đúng mẫu theo từng loại.
3. `answer` nằm trong `0..options.length-1`; số lựa chọn đúng: p5/p3/p7 = 4, p2 = 3; không có 2 lựa chọn giống nhau (so sau khi `trim` + viết thường).
4. `days`: đúng 90 mục, `n` liên tục 1..90, `phase ∈ {1,2,3}`, `week` 1..13.
5. Mọi `topic` của p5 có trong `grammar.json` và `labels.json`.
6. Độ dài: `stem` ≤ 300, `explanation` ≤ 400, `text` (p7) ≤ 3000, `dictation.text` ≤ 200 ký tự và 3–30 từ, `options` mỗi cái ≤ 120.
7. `vocab.word` duy nhất khi so chữ thường.

Cảnh báo (không chặn): `explanation` không có chữ tiếng Việt có dấu; p3 `lines` không bắt đầu bằng `Woman:`/`Man:`/`Speaker X:`.

Việc kiểm tra đáp án đúng/sai về mặt ngôn ngữ và nội dung có phải tự soạn hay không là việc của agent **qc**, không tự động được.

### 4.4 Script trích xuất D (`scripts/extract-content.mjs`)

1. Đọc `app/index.html`, tìm dòng bắt đầu bằng `const D=` (hiện là dòng 112, một dòng JSON hợp lệ khoảng 46 KB [Nguồn: kiểm bằng `JSON.parse` khi viết plan]).
2. Cắt `const D=` và dấu `;` cuối, `JSON.parse`. Nếu lỗi thì dừng, in vị trí lỗi.
3. Ánh xạ sang dạng ở 4.2, gán id theo chỉ số mảng **đúng như QB của v1** (`p5-i`, `p2-i`, `p3-i-j`, `p7-i-j`) để dữ liệu `wrong` cũ vẫn khớp.
4. Ghi `packages/content/data/*.json` (2 dấu cách thụt lề, sắp key cố định, xuống dòng ở cuối file) rồi in bảng số lượng: days 90, p5 40, p2 15, p3 4 (8 câu), p7 4 (12 câu), dict 40, vocab 100, gram 17, speak 6.
5. `labels.json`: trích `PARTN`, `TOPICN` bằng regex trên dòng `const PARTN=`/`const TOPICN=`, nếu không được thì báo lỗi để làm tay một lần (đây là 2 object nhỏ).
6. Chế độ `--check`: không ghi file, chỉ so với JSON hiện có và báo khác biệt (dùng cho đến khi tắt web tĩnh, nếu nội dung v1 còn được sửa).

Chỉ chạy script này một lần ở M2. Sau đó **JSON là nguồn chính**; mọi nội dung mới sửa trong `packages/content/data`, không sửa `D` trong `app/index.html` nữa.

### 4.5 Cách thêm nội dung mới

1. Agent qc/pm soạn nội dung gốc (không chép ETS hay trang khác) theo skill `toeic-content`.
2. Thêm vào cuối file JSON tương ứng với id mới.
3. `npm run content:check` phải xanh.
4. PR riêng `content(<phần>): ...`, có qc review.
5. Nội dung lớn sau này (audio thật): để ở `packages/content/assets/audio/<id>.m4a`, tham chiếu bằng trường `audio?: string`; chưa làm ở plan này.

---

## 5. Schema Supabase

### 5.1 Nguyên tắc

- Mọi bảng ở schema `public`, có cột `user_id uuid not null references auth.users(id) on delete cascade` (trừ `profiles` dùng `id`).
- Bật RLS ở mọi bảng; policy riêng cho từng thao tác, `to authenticated`, so sánh bằng `(select auth.uid())` (bọc `select` để Postgres chỉ tính một lần, theo khuyến nghị của performance advisor) [Nguồn: Supabase RLS performance docs].
- Không cấp quyền gì cho `anon` ngoài hàm `ping()`.
- Mọi bảng dữ liệu đồng bộ có `updated_at timestamptz` do **client** gửi (giờ thao tác) và `server_updated_at timestamptz default now()` do trigger cập nhật (dùng để kéo thay đổi theo mốc thời gian).
- Không lưu nội dung học trong DB ở giai đoạn 1 (D4). Bảng `content_*` chỉ thêm khi cần CMS hoặc cập nhật nội dung không qua bản app mới.

### 5.2 Migration 1: `supabase/migrations/<ts>_init_schema.sql`

```sql
-- helper: cập nhật server_updated_at
create or replace function public.touch_server_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.server_updated_at := now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  level text not null default '250-300' check (level in ('0-250','250-300','300-400','400+')),
  target smallint not null default 500 check (target between 10 and 990),
  daily_minutes smallint not null default 180 check (daily_minutes between 15 and 480),
  start_date date,
  timezone text not null default 'Asia/Ho_Chi_Minh' check (char_length(timezone) <= 64),
  xp_base integer not null default 0 check (xp_base >= 0),   -- XP nhập từ v1
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'auto' check (theme in ('auto','light','dark')),
  tts_rate numeric(3,2) not null default 1.00 check (tts_rate between 0.5 and 1.5),
  reminder_enabled boolean not null default false,
  reminder_time time,                                          -- giờ địa phương
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);

create table public.daily_tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  task_key text not null check (task_key in ('vocab','listen','gram','read','speak','log')),
  done boolean not null default true,                          -- false = đã bỏ đánh dấu (tombstone)
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, day, task_key)
);

-- G-counter: mỗi thiết bị một dòng mỗi ngày; tổng = sum theo ngày
create table public.activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  device_id text not null check (char_length(device_id) between 1 and 64),
  count integer not null default 0 check (count between 0 and 10000),
  xp integer not null default 0 check (xp between 0 and 100000),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, day, device_id)
);

create table public.wrong_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  qid text not null check (qid ~ '^p[2357]-[0-9]+(-[0-9]+)?$'),
  step smallint not null default 0 check (step between 0 and 5),
  due date not null,
  wrong_count integer not null default 1 check (wrong_count >= 0),
  resolved_on date,                                            -- thay cho delete của v1
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, qid)
);
create index wrong_items_due_idx on public.wrong_items (user_id, due) where resolved_on is null;

create table public.attempts (
  id uuid primary key,                                         -- client tạo (crypto.randomUUID)
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  part text not null check (part in ('p2','p3','p5','p7')),
  topic text not null check (char_length(topic) <= 32),
  qid text check (char_length(qid) <= 32),
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index attempts_user_created_idx on public.attempts (user_id, created_at desc);

create table public.mock_results (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  mode text not null check (mode in ('quick','full')),
  n smallint not null check (n between 1 and 200),
  ok smallint not null check (ok between 0 and n),
  est_lo smallint not null check (est_lo between 10 and 990),
  est_hi smallint not null check (est_hi between est_lo and 990),
  by_part jsonb not null default '{}' check (pg_column_size(by_part) <= 1024),
  duration_sec integer check (duration_sec between 0 and 36000),
  created_at timestamptz not null default now()
);
create index mock_results_user_day_idx on public.mock_results (user_id, day);

create table public.vocab_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) between 1 and 64),
  ivl integer not null check (ivl between 0 and 3650),
  ease numeric(4,2) not null check (ease between 1.3 and 5),
  due date not null,
  born date not null,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, word)
);
create index vocab_srs_due_idx on public.vocab_srs (user_id, due);

create table public.user_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) between 1 and 64),
  pos text not null default '' check (char_length(pos) <= 32),
  meaning_vi text not null default '' check (char_length(meaning_vi) <= 300),
  example text not null default '' check (char_length(example) <= 300),
  source text not null default 'dictation' check (source in ('dictation','manual','import-v1')),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, word)
);

create table public.dictation (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (item_id ~ '^dict-[0-9]+$'),
  best_acc smallint not null check (best_acc between 0 and 100),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- chỉ metadata, KHÔNG có cột audio/đường dẫn file
create table public.speaking_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt_id text not null check (prompt_id ~ '^speak-[0-9]+$'),
  rating smallint not null check (rating between 1 and 3),
  day date not null,
  duration_sec integer check (duration_sec between 0 and 600),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);
```

Trigger `touch_server_updated_at` gắn `before insert or update` cho các bảng có cột `server_updated_at` (viết một khối `do $$ ... $$` lặp qua danh sách tên bảng, hoặc 9 câu `create trigger` rõ ràng; ưu tiên rõ ràng). Thêm index `(user_id, server_updated_at)` cho các bảng đó để kéo thay đổi nhanh.

### 5.3 Migration 2: `<ts>_rls_policies.sql`

Mẫu cho bảng có `user_id` (lặp cho từng bảng, viết rõ, không sinh động):

```sql
alter table public.wrong_items enable row level security;
create policy "wrong_items_select_own" on public.wrong_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "wrong_items_insert_own" on public.wrong_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "wrong_items_update_own" on public.wrong_items
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "wrong_items_delete_own" on public.wrong_items
  for delete to authenticated using ((select auth.uid()) = user_id);
```

| Bảng | select | insert | update | delete |
|---|---|---|---|---|
| profiles | own (`id`) | không (trigger tạo) | own | không (xóa qua xóa tài khoản) |
| settings | own | không (trigger tạo) | own | không |
| daily_tasks, activity, wrong_items, vocab_srs, user_words, dictation, speaking_notes | own | own | own | own (dùng cho "Xóa toàn bộ tiến độ") |
| attempts, mock_results | own | own | **không** (chỉ thêm) | own |

### 5.4 Migration 3: `<ts>_triggers_limits.sql`

```sql
-- tạo profile + settings khi có user mới
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- giữ tối đa 2000 attempts mỗi người (client giữ 800)
create or replace function public.trim_attempts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.attempts a
  where a.user_id = new.user_id
    and a.id in (select id from public.attempts where user_id = new.user_id
                 order by created_at desc offset 2000);
  return null;
end $$;
create trigger attempts_trim after insert on public.attempts
  for each row execute function public.trim_attempts();
```

Giới hạn số dòng khác (trigger `before insert` báo lỗi `check_violation` khi vượt): `mock_results` ≤ 500, `user_words` ≤ 2000, `vocab_srs` ≤ 5000, `activity` ≤ 3000. Mục đích: một tài khoản không thể làm đầy DB 500 MB của free tier [Suy luận]. Hàm `security definer` phải `revoke execute ... from public, anon, authenticated` vì chỉ trigger gọi.

Hàm ping cho keep-alive:

```sql
create or replace function public.ping() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.ping() to anon;
```

### 5.5 Seed, tài khoản test, advisors

- `supabase/seed.sql`: không chứa user; chỉ chạy được với local. Dữ liệu mẫu cho tài khoản test do script tạo.
- `scripts/create-test-user.mjs` (chạy bằng `node --env-file=.env.local scripts/create-test-user.mjs`):
  - đọc `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` từ env; thiếu thì dừng.
  - từ chối chạy nếu URL không phải `localhost`/`127.0.0.1`, trừ khi có cờ `--allow-remote` (dùng cho project dev của grace).
  - `auth.admin.createUser({ email, password, email_confirm: true })`; nếu đã có thì bỏ qua.
  - tùy chọn `--with-sample`: chèn 30 ngày activity, 10 wrong_items, 20 vocab_srs mẫu qua client đăng nhập bằng mật khẩu của user test (không dùng service-role cho dữ liệu).
- `.env.example` gốc chỉ có placeholder; `.env.local` nằm trong `.gitignore`. Service-role **không bao giờ** xuất hiện trong `apps/` hay biến `EXPO_PUBLIC_*`.
- Đăng nhập bằng mật khẩu chỉ dùng cho tài khoản test trong test tích hợp chạy bằng Node (`packages/data-access/test/integration/*`), không có nút này trong app.
- Sau mỗi migration: `supabase db reset` (local) -> test tích hợp RLS -> áp lên remote (`supabase db push`) -> chạy **security advisor và performance advisor** (Supabase MCP `get_advisors` hoặc dashboard) và sửa hết mục mức WARN trở lên trước khi merge.
- Test RLS (`packages/data-access/test/integration/rls.test.ts`, chỉ chạy khi có `SUPABASE_URL` local): user A không đọc/sửa được dòng của user B ở mọi bảng; anon không đọc được bảng nào; insert với `user_id` của người khác bị từ chối; update `attempts` bị từ chối.

### 5.6 Auth OTP

- `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })` rồi `supabase.auth.verifyOtp({ email, token, type: 'email' })`.
- Mẫu email phải dùng `{{ .Token }}` (mã 6 số) thay vì link. Local: sửa trong `supabase/config.toml` (`[auth.email.template.magic_link]` trỏ tới file HTML trong `supabase/templates/`). Remote: **grace sửa trong Dashboard > Authentication > Email Templates** (dán nội dung cùng file).
- Cấu hình tập trung ở `apps/mobile/src/config/auth.ts`: `OTP_LENGTH = 6`, `RESEND_COOLDOWN_SEC = 60`, thông báo lỗi tiếng Việt. Thời hạn OTP đặt ở dashboard/config.toml (mặc định 3600 giây; đề xuất 600).
- Phiên đăng nhập lưu bằng AsyncStorage (`auth.storage`), `autoRefreshToken: true`, `persistSession: true`, `detectSessionInUrl: false`. Làm theo hướng dẫn Expo trong tài liệu Supabase hiện hành lúc làm (có thể cần `react-native-url-polyfill`, cần kiểm) [Suy luận].
- SMTP: giai đoạn thử dùng email mặc định của Supabase (giới hạn số mail mỗi giờ). Trước khi mở công khai (M9): grace tạo tài khoản **Resend**, xác minh domain, rồi nhập host/user/mật khẩu SMTP vào Dashboard > Authentication > SMTP Settings. Không lưu khóa Resend trong repo.

### 5.7 Chống Supabase tạm dừng

`.github/workflows/keep-alive.yml`: `schedule: cron '0 3 */3 * *'` + `workflow_dispatch`; bước duy nhất:
`curl -fsS -X POST "$SUPABASE_URL/rest/v1/rpc/ping" -H "apikey: $SUPABASE_PUBLISHABLE_KEY" -H "Content-Type: application/json" -d '{}'`.
Secret `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` do grace thêm ở GitHub Settings > Secrets (khóa publishable vốn công khai, nhưng để trong secret cho gọn). Chưa chắc lệnh gọi REST có được tính là "hoạt động" để Supabase không dừng project hay không; nếu sau 2 tuần vẫn bị dừng thì đổi sang truy vấn đọc một bảng [Suy luận].

### 5.8 Xóa tài khoản (Apple và Google yêu cầu)

- `supabase/functions/delete-account/index.ts`: nhận `Authorization: Bearer <jwt>`, gọi `supabase.auth.getUser(jwt)` để lấy id, rồi `admin.auth.admin.deleteUser(id)`; mọi bảng có `on delete cascade` nên dữ liệu đi theo. Chỉ chấp nhận `POST`, trả 401 nếu không có JWT hợp lệ.
- Service-role nằm trong env mặc định của Edge Function (Supabase tự cấp), không có trong repo.
- App: màn Cài đặt > "Xóa tài khoản" -> hộp xác nhận gõ chữ `XOA` -> gọi function -> đăng xuất -> xóa kho cục bộ.
- Phương án bị loại: RPC `security definer` xóa thẳng `auth.users`. Gọn hơn nhưng dựa vào quyền của owner trên schema `auth`, không phải đường được tài liệu hóa chính thức [Suy luận].

---

## 6. Offline-first và đồng bộ

### 6.1 Kho cục bộ

- Interface trong `data-access/src/local/storage.ts`:
  `interface KeyValueStorage { getItem(k): Promise<string|null>; setItem(k, v): Promise<void>; removeItem(k): Promise<void> }`.
  App truyền AsyncStorage vào; test truyền bản Map trong bộ nhớ.
- Khóa lưu: `lt90:v2:state` (UserState v2, JSON), `lt90:v2:outbox` (hàng đợi), `lt90:v2:meta` (`deviceId`, `lastPulledAt`, `ownerUserId`). Kích thước dự kiến < 300 KB (attempts 800 dòng khoảng 60 KB).
- Ghi theo kiểu debounce 300 ms sau mỗi thay đổi; đọc 1 lần lúc khởi động (màn splash chờ đọc xong).
- **Phương án bị loại**:
  - *SQLite (expo-sqlite) làm bản sao quan hệ đầy đủ*: truy vấn mạnh nhưng phải viết migration cục bộ thứ hai, bản web còn hạn chế; quá nặng với vài trăm KB dữ liệu [Suy luận].
  - *MMKV*: nhanh nhưng là module native, **không chạy trong Expo Go**, làm chậm M4 [Suy luận, cần kiểm lại theo SDK hiện hành].
  - Có thể đổi sang SQLite sau mà không sửa UI, vì UI chỉ dùng store qua interface.

### 6.2 Store trong app

- `data-access/src/store/store.ts`: `createStore(initial: UserState)` trả `{ getState, subscribe, dispatch(action) }`. Mọi thay đổi đi qua `dispatch` với action có kiểu (`'task/toggle'`, `'quiz/answer'`, `'review/answer'`, `'vocab/rate'`, `'dict/score'`, `'speak/rate'`, `'profile/set'`, `'settings/set'`, `'words/add'`, `'reset'`).
- `reducer.ts` gọi hàm thuần của `core`, đồng thời **sinh bản ghi outbox** cho mỗi dòng bị thay đổi.
- App dùng `useAppState(selector)` dựa trên `useSyncExternalStore`.

### 6.3 Hàng đợi thay đổi (outbox)

```ts
type OutboxOp =
  | { table: 'daily_tasks' | 'activity' | 'wrong_items' | 'vocab_srs' | 'user_words'
             | 'dictation' | 'speaking_notes' | 'profiles' | 'settings'; kind: 'upsert'; key: string; row: object }
  | { table: 'attempts' | 'mock_results'; kind: 'insert'; key: string; row: object }
  | { table: string; kind: 'delete-all' };          // "Xóa toàn bộ tiến độ"
```

- Gộp theo `table + key`: chỉ giữ bản mới nhất cho upsert (hàng đợi không phình khi offline lâu).
- Đẩy khi: có phiên đăng nhập và (app khởi động, app về foreground, có mạng trở lại, hoặc 30 giây sau thay đổi cuối).
- Đẩy theo lô ≤ 200 dòng mỗi bảng, `upsert(..., { onConflict: <pk> })`; attempts/mocks dùng `upsert` với `ignoreDuplicates: true` theo `id` để gửi lại không bị trùng.
- Thành công thì xóa op khỏi outbox; lỗi mạng thì giữ và thử lại với giãn cách 5 s, 30 s, 2 phút; lỗi 4xx (vi phạm check) thì ghi log cục bộ, bỏ op và báo nhẹ trên UI "1 mục không đồng bộ được".

### 6.4 Kéo thay đổi và giải quyết xung đột

Kéo: với mỗi bảng, `select * where server_updated_at > lastPulledAt` (attempts/mocks theo `created_at`), rồi gộp vào state theo luật:

| Bảng | Luật gộp | Lý do |
|---|---|---|
| profiles, settings | last-write-wins theo `updated_at` (giờ client) | ít khi sửa cùng lúc |
| daily_tasks | LWW theo `updated_at`, giữ cả `done=false` | bỏ đánh dấu phải đồng bộ được |
| activity | **không xung đột**: mỗi `device_id` một dòng, chỉ thiết bị đó ghi; tổng theo ngày = sum | 2 máy offline cùng ngày cộng đúng, gửi lại không bị đếm đôi |
| wrong_items | LWW theo `updated_at`; `wrong_count = max`; nếu một bên đã `resolved_on` và bên kia mới hơn thì theo bên mới hơn | Không dùng `max(step)` vì sẽ nuốt mất lần trả lời sai (reset về 0) |
| vocab_srs | LWW theo `updated_at`; `born = min` | |
| user_words | LWW, `deleted` là tombstone | |
| dictation | `best_acc = max` | điểm tốt nhất không giảm |
| speaking_notes | LWW | |
| attempts, mock_results | hợp theo `id` (chỉ thêm) | |

Giờ client có thể sai; chấp nhận rủi ro (một người, vài thiết bị) [Suy luận]. Thứ tự ổn định khi `updated_at` bằng nhau: bên server thắng.

### 6.5 Khách rồi đăng nhập

1. Lần đầu mở app: tạo `deviceId` (UUID), `ownerUserId = null`, dữ liệu chỉ ở máy. Outbox vẫn ghi nhưng không đẩy.
2. Đăng nhập OTP thành công:
   - Nếu `ownerUserId == null` (dữ liệu khách): kéo dữ liệu server; nếu server rỗng thì đẩy toàn bộ dữ liệu khách lên; nếu server có dữ liệu thì hỏi: "Gộp dữ liệu trên máy này vào tài khoản" (mặc định, dùng luật 6.4) hoặc "Bỏ dữ liệu trên máy, dùng dữ liệu tài khoản".
   - Đặt `ownerUserId = user.id`; mọi dòng gửi lên gắn `user_id` này.
   - Nếu `ownerUserId` khác user mới đăng nhập (đổi tài khoản trên cùng máy): **không gộp**; xóa state cục bộ rồi kéo của tài khoản mới (hỏi xác nhận trước).
3. Đăng xuất: hỏi "Giữ dữ liệu trên máy dưới dạng khách?" mặc định **không** (máy dùng chung); xóa phiên và state.

---

## 7. Chuyển dữ liệu từ web tĩnh

### 7.1 Xuất ở `app/index.html` (v1)

Hiện đã có mục "Sao lưu dữ liệu" dạng ô văn bản sao chép/dán (`bkcopy`/`bkimport`) [Nguồn: `app/index.html` dòng 502, 552]. Thêm một thay đổi nhỏ (PR riêng, M5):
- Nút "Tải file sao lưu (.json)": tạo `Blob` từ `JSON.stringify({ ...S, exportedAt: new Date().toISOString(), app: 'lt90-static' })`, tên `lo-trinh-90-YYYY-MM-DD.json`.
- Không đổi khóa `lt90v1`, không đổi `v:1`. Bản nhập cũ (`bkimport`) chấp nhận trường thừa `exportedAt`, `app` vì nó dùng `Object.assign`.
- Đây là lần sửa duy nhất vào `app/index.html` trong plan này.

### 7.2 Nhập trong app mới (Cài đặt > "Nhập dữ liệu từ bản web cũ")

Luồng: chọn file (`expo-document-picker`) hoặc dán văn bản -> **kiểm tra** -> **xem trước (dry-run)** -> xác nhận -> ghi.

`data-access/src/migrate/v1.ts`:

```ts
export interface V1State { v: 1; profile: {...} | null; done: Record<string, 1>; xp: number; act: Record<string, number>;
  wrong: Record<string, { step: number; due: string; n: number }>; attempts: { t: string; p: string; c: string; ok: 0|1 }[];
  mocks: { t: string; mode: string; n: number; ok: number; lo: number; hi: number; by?: object; sec?: number }[];
  srs: Record<string, { ivl: number; ease: number; due: string; born: string }>;
  words: { w: string; p: string; vn: string; ex: string }[]; dict: Record<string, number>;
  speak: Record<string, { v: number; t: string }>; theme: 'auto' | 'light' | 'dark' }
export function parseV1(raw: string): { ok: true; data: V1State } | { ok: false; errors: string[] };
export function migrateV1toV2(v1: V1State, ctx: { deviceId: string; nowIso: string }): { state: UserStateV2; report: ImportReport };
export interface ImportReport { counts: Record<string, number>; dropped: { field: string; reason: string }[]; warnings: string[] }
```

Kiểm tra: kích thước ≤ 1 MB; `v === 1`; mỗi trường đúng kiểu (zod); ngày đúng `Ymd`; bỏ trường lạ; bỏ qid không còn trong ngân hàng câu hỏi (ghi vào `dropped`). Dry-run hiển thị bảng số lượng sẽ nhập ("90 ngày hoạt động, 37 câu sai đang ôn, 412 lượt làm, 3 bài thi thử, 120 thẻ từ...") và các mục bị bỏ, trước khi ghi.

### 7.3 Ánh xạ trường S (v1) -> v2

| v1 | Kho cục bộ v2 | Bảng Supabase | Biến đổi |
|---|---|---|---|
| `v:1` | `v:2` | không | |
| `profile{name,level,target,daily,start}` | `profile` | `profiles` | `target`, `daily` từ chuỗi sang số (`'500'` -> 500); `daily` -> `daily_minutes`; `name` -> `display_name` (cắt 40 ký tự) |
| `theme` | `settings.theme` | `settings` | |
| `done{'YYYY-MM-DD:key':1}` | `done` giữ cùng dạng khóa | `daily_tasks(day, task_key, done=true)` | tách khóa theo dấu `:` đầu tiên; bỏ khóa sai định dạng |
| `act{date:n}` | `activity[deviceId='import-v1'][date]` | `activity(day, device_id='import-v1', count=n, xp=0)` | |
| `xp` | `xpBase` | `profiles.xp_base` | v1 không có XP theo ngày nên gộp vào `xp_base`; tổng XP = `xp_base + sum(activity.xp)` |
| `wrong{qid:{step,due,n}}` | `wrong` | `wrong_items` | `n` -> `wrong_count`; `updated_at = nowIso` |
| `attempts[{t,p,c,ok}]` | `attempts` (≤ 800) | `attempts` | tạo `id` UUID; `ok` 0/1 -> boolean; `created_at` = `t` + `T12:00:00Z` cộng thứ tự để giữ trình tự |
| `mocks[{t,mode,n,ok,lo,hi,by,sec}]` | `mocks` | `mock_results` | `mode`: chuỗi tiếng Việt ('Thi thử đầy đủ'/'Thi thử ngắn') -> `'full'`/`'quick'` (dựa vào `n>=75` nếu chuỗi lạ); `by` -> `by_part`; `sec` -> `duration_sec` |
| `srs{word:{ivl,ease,due,born}}` | `srs` | `vocab_srs` | kẹp `ease` vào 1.3..5 |
| `words[{w,p,vn,ex}]` | `userWords` | `user_words` | `source='import-v1'`; `p` -> `pos`, `vn` -> `meaning_vi`, `ex` -> `example` |
| `dict{i:acc}` | `dictation{'dict-i':acc}` | `dictation` | |
| `speak{i:{v,t}}` | `speaking{'speak-i':{rating:v, day:t}}` | `speaking_notes` | |

Kho cục bộ v2 có `schemaVersion: 2`; hàm `migrateLocal(raw)` trong `data-access/src/migrate/index.ts` đọc bất kỳ phiên bản nào và nâng lên bản mới nhất theo chuỗi `v1 -> v2 -> ...`. Mỗi bản nâng là một file riêng có test bằng file mẫu thật.

### 7.4 Chạy song song và ngày tắt web tĩnh

| Giai đoạn | Web tĩnh (GitHub Pages) | App mới |
|---|---|---|
| M0–M5 | dùng chính thức | thử nghiệm |
| Sau M6 (đủ màn hình) | vẫn chạy; thêm dải thông báo "Đã có bản mới" + link (PR nhỏ) | grace dùng hằng ngày tối thiểu 2 tuần |
| Sau M8 (web Vercel ổn 2 tuần, không mất dữ liệu) | thay `index.html` gốc bằng trang hướng dẫn chuyển dữ liệu; **giữ `app/` truy cập được thêm 60 ngày** để còn xuất dữ liệu | chính thức |
| Sau 60 ngày | `app/` chỉ còn màn xuất dữ liệu (hoặc giữ nguyên, chi phí 0) | |

Ngày tắt cụ thể do grace chốt; đề xuất không trước khi grace học xong 90 ngày, vì đổi công cụ giữa chừng dễ đứt chuỗi học [Suy luận].

### 7.5 Rủi ro mất dữ liệu và cách kiểm

| Rủi ro | Cách giảm | Cách kiểm |
|---|---|---|
| Nhập sai, ghi đè dữ liệu mới | dry-run + xác nhận; trước khi ghi, lưu bản sao `lt90:v2:backup-<ts>` (giữ 3 bản) | test: nhập 2 lần cho kết quả giống nhau (idempotent) |
| qid/khóa nội dung lệch | id giữ đúng chỉ số v1 (4.4); báo cáo `dropped` | test với file xuất thật của grace (grace tự chạy, không commit file thật) |
| Mất XP | `xp_base` | so tổng XP trước/sau trong dry-run |
| localStorage web bị trình duyệt xóa | khuyến khích đăng nhập để có bản trên server; nút xuất JSON ở app mới | |
| Lỗi sync xóa dữ liệu server | không có thao tác xóa ngoài "Xóa toàn bộ tiến độ" (cần xác nhận 2 lần) | test tích hợp |

File mẫu cho test: `packages/data-access/test/fixtures/v1-sample.json` do script tạo (dữ liệu giả, không phải của grace), có đủ các trường kể cả trường hợp lạ (`profile:null`, `wrong` trỏ qid không tồn tại, `attempts` 800 dòng).

---

## 8. Điều hướng, màn hình và nền tảng

### 8.1 Route Expo Router

```
apps/mobile/app/
├─ _layout.tsx                    # nạp font, theme, đọc kho cục bộ, provider store/sync
├─ onboarding.tsx                 # khi chưa có profile
├─ (tabs)/_layout.tsx             # 5 tab: dưới màn hình trên điện thoại, cột trái khi rộng >= 900 px
├─ (tabs)/index.tsx               # Hôm nay
├─ (tabs)/path.tsx                # Lộ trình
├─ (tabs)/practice/index.tsx      # Luyện (menu)
├─ (tabs)/practice/dictation.tsx  # Nghe chép
├─ (tabs)/practice/vocab.tsx      # Thẻ từ
├─ (tabs)/practice/grammar/index.tsx, [topic].tsx
├─ (tabs)/practice/reading.tsx
├─ (tabs)/practice/speaking/index.tsx, [id].tsx
├─ (tabs)/practice/mock.tsx       # chọn thi thử + lịch sử
├─ (tabs)/review.tsx              # Ôn câu sai
├─ (tabs)/progress.tsx            # Tiến độ
├─ quiz.tsx                       # màn làm bài (modal toàn màn hình), tham số mode + ids
├─ settings/index.tsx             # hồ sơ, giao diện, nhắc ôn, sao lưu, xóa dữ liệu
├─ settings/import.tsx            # nhập dữ liệu v1
├─ settings/account.tsx           # đăng nhập OTP, đăng xuất, xóa tài khoản
└─ about.tsx                      # giới thiệu, nội dung tự soạn, chính sách riêng tư (M9)
```

Ánh xạ từ hash v1: `#home`→`/`, `#path`→`/path`, `#practice`→`/practice`, `#dict`→`/practice/dictation`, `#vocab`→`/practice/vocab`, `#gram`→`/practice/grammar`, `#read`→`/practice/reading`, `#speak`→`/practice/speaking`, `#mock`→`/practice/mock`, `#review`→`/review`, `#progress`→`/progress`, `#about`→`/settings`.

Mỗi file route chỉ ghép component và hook (< 150 dòng); logic nằm ở `src/features/<tên>/use<Tên>.ts`.

### 8.2 Component dùng chung (`apps/mobile/src/ui/`)

`Screen` (vùng an toàn, cuộn, độ rộng tối đa 720 px), `Card`, `Button` (primary/secondary/danger, vùng chạm ≥ 44 pt), `Pill`, `StatCard`, `SegmentedControl`, `ProgressBar`, `TaskRow` (checkbox + mô tả), `QuizOption` (trạng thái chọn/đúng/sai, có chữ A–D, không chỉ dựa vào màu), `DiffText` (ok/miss/no), `Heatmap` (13×7), `ScoreChart` (`react-native-svg`), `Icon` (chép đường SVG của `IC` trong v1 sang `react-native-svg`), `Toast`, `ConfirmDialog`, `EmptyState`.

### 8.3 Theme từ Stitch

- Agent **design** dùng Stitch MCP lấy token của project "Lộ Trình 90" (màu, bo góc, khoảng cách, cỡ chữ), ghi vào `apps/mobile/src/theme/tokens.ts`: `primary #0f6b72` (teal), `accent` amber, `good`, `bad`, `bg`, `fg`, `muted`, bản sáng và tối. Giá trị chính xác lấy từ Stitch, không đoán.
- Font **Be Vietnam Pro** qua `@expo-google-fonts/be-vietnam-pro` (400/600/700/800) + `expo-font`.
- `useTheme()` theo `settings.theme` (`auto` dùng `useColorScheme()`).
- Kiểm độ tương phản WCAG AA cho chữ trên nền teal và amber (skill `ui-a11y-ipad`).

### 8.4 Audio, TTS, ghi âm, nhắc ôn

| Tính năng | Thư viện | Web | Android/iOS | Ghi chú |
|---|---|---|---|---|
| Đọc câu (TTS) cho Part 2/3, nghe chép | `expo-speech` | có (dùng Web Speech API của trình duyệt) [Suy luận, cần kiểm] | có, giọng máy, không cần mạng | `src/platform/speech.ts`: `speakLines(lines, rate)` dùng `parseSpeakerLine` để đổi cao độ Woman/Man như v1; nút chậm 0.75× |
| Phát file audio (sau này) | `expo-audio` | có | có | chưa có file audio ở giai đoạn 1 |
| Ghi âm luyện nói | `expo-audio` (recorder) | có nhưng cần HTTPS; WebM trên Chrome thiếu thời lượng [Nguồn: PR #2] | có | Web: giữ trong bộ nhớ như v1 (mất khi tải lại). Native: lưu vào thư mục tài liệu của app, giữ 30 bản mới nhất, không upload |
| Nhắc ôn hằng ngày | `expo-notifications` (lịch cục bộ) | **không** (web không có ở giai đoạn này) | có; thông báo cục bộ có thể chạy trong Expo Go nhưng làm chính thức trên **development build** [Nguồn: PR #2] | `src/platform/reminders.native.ts` + `reminders.web.ts` (rỗng, UI ẩn mục này trên web) |
| Chọn file nhập | `expo-document-picker` | có | có | |

Quyền micro/thông báo: chỉ xin khi người dùng bấm vào tính năng, có câu giải thích tiếng Việt trong `app.config.ts` (`NSMicrophoneUsageDescription`).

---

## 9. Milestone

Quy ước ước lượng: 1 tối khoảng 2 giờ, 1 buổi cuối tuần khoảng 5 giờ (Claude code, grace review). Mỗi milestone là **một hoặc vài PR nhỏ** vào `main`, nhánh theo `<type>/<scope>-<mô-tả>`, commit tiếng Anh Conventional Commits.

Cột "grace tự làm" là việc Claude **không** được làm (tạo tài khoản, nhập secret, đổi cài đặt repo).

### M0. Workspace + CI (1 cuối tuần)
- **Mục tiêu**: gốc repo thành npm workspaces, Pages vẫn chạy.
- **Việc**: `package.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `.editorconfig`, `.gitignore` (node_modules, .env*, dist, .expo), `.nojekyll`, `.nvmrc`; `packages/core` rỗng có 1 test mẫu; `npx create-expo-app@latest apps/mobile` (ghi phiên bản SDK); `.github/workflows/ci.yml` (`npm ci`, `lint`, `typecheck`, `test`); `scripts/check-pages.sh` (kiểm `index.html` gốc và `app/index.html` còn, link tương đối).
- **Xong khi**: `npm ci && npm run lint && npm run typecheck && npm test` xanh ở local và CI; `npx expo start --web` mở được trang mẫu; trang GitHub Pages `/app/` vẫn mở được sau khi merge; `npm ls react` chỉ có 1 bản.
- **Rủi ro**: phiên bản Node/Expo lệch; Pages bị Jekyll xử lý (đã thêm `.nojekyll`).
- **PR**: `chore(repo): set up npm workspaces and ci`, `chore(mobile): scaffold expo app`.
- **grace tự làm**: không.

### M1. Core + tests (2 tối + 1 cuối tuần)
- **Việc**: mọi file ở 3.1, test ở 3.4, test đối chiếu v1.
- **Xong khi**: Vitest xanh, coverage `core` ≥ 90%, không có import ngoài TS chuẩn (ESLint), mỗi file < 300 dòng.
- **Rủi ro**: lệch hành vi so với v1 (đã có test đối chiếu).
- **PR**: `feat(core): add date and plan helpers`, `feat(core): add review and vocab srs`, `feat(core): add scoring, mock and dictation diff`.

### M2. Content JSON + validator (2 tối)
- **Việc**: `scripts/extract-content.mjs`, `packages/content` (schema, index, validate), `scripts/check-content.ts`, bước `content:check` trong CI; `buildQuestionBank` dùng content thật.
- **Xong khi**: script in đúng số lượng ở 4.4; `content:check` xanh; test: 75 câu, id khớp mẫu v1; `--check` không báo khác biệt.
- **Rủi ro**: trích `TOPICN`/`PARTN` bằng regex thất bại (làm tay một lần).
- **PR**: `feat(content): extract static content to json`, `feat(content): add schema and validator`.
- **Agent qc**: rà nhanh nội dung đã trích (không sửa nội dung trong PR này).

### M3. Supabase schema + RLS + auth (1 cuối tuần + 1 tối)
- **Việc**: `supabase init`; 3 migration ở 5.2–5.4; mẫu email OTP; `scripts/create-test-user.mjs`; `.env.example`; test tích hợp RLS; `keep-alive.yml`; `packages/data-access/src/supabase/client.ts` (`createSupabase(url, key, storage)`), `auth.ts` (`sendOtp`, `verifyOtp`, `signOut`, `onAuthChange`); sinh kiểu `supabase gen types typescript --local > packages/data-access/src/supabase/database.types.ts`.
- **Xong khi**: `supabase db reset` chạy sạch; test RLS xanh với local; advisors không còn WARN; tạo được user test; ping chạy được bằng `workflow_dispatch`.
- **Rủi ro**: Docker không có trên máy grace (chạy local Supabase cần Docker) -> làm thẳng trên project dev riêng, cẩn thận hơn.
- **PR**: `feat(db): add initial schema and rls`, `feat(data-access): add supabase client and otp auth`, `ci(db): add keep-alive ping`.
- **grace tự làm**: tạo project Supabase (region Singapore), lấy URL + publishable key cho `apps/mobile/.env.local`; `supabase link` (cần đăng nhập CLI của grace); dán mẫu email OTP; thêm secret GitHub `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`; cài Docker nếu muốn chạy local.

### M4. App shell + Hôm nay + Nghe chép (2 cuối tuần)
- **Việc**: theme + font + `src/ui/*` cần cho 2 màn; `app/_layout.tsx`, `(tabs)/_layout.tsx` (3 tab còn lại để màn "Sắp có"); `onboarding.tsx`; `data-access/src/local/*` + `store/*` (chưa sync); `(tabs)/index.tsx` (lời chào, ngày N/90, chuỗi ngày, XP, câu cần ôn, danh sách nhiệm vụ đánh dấu được); `practice/dictation.tsx` (nghe TTS, gõ, chấm, `DiffText`, lưu từ sai vào bộ từ).
- **Xong khi**: chạy được trên web (`expo start --web`) và Expo Go (Android/iOS) cùng một code; dữ liệu còn sau khi tải lại; số liệu Hôm nay khớp với web tĩnh khi dùng cùng dữ liệu nhập tay; Playwright smoke test (mở app, onboarding, đánh dấu 1 nhiệm vụ, tải lại vẫn còn).
- **Rủi ro**: font/SVG khác nhau giữa web và native; TTS trên web phải đợi `voiceschanged`.
- **PR**: `feat(mobile): add theme and ui primitives`, `feat(mobile): add app shell and onboarding`, `feat(mobile): add today screen`, `feat(mobile): add dictation screen`.
- **Agent design** làm trước: lấy token Stitch, đặc tả 2 màn.

### M5. Đồng bộ + nhập dữ liệu cũ (1 cuối tuần + 2 tối)
- **Việc**: `data-access/src/sync/{outbox,push,pull,merge}.ts`, `migrate/{v1,index}.ts`; `settings/account.tsx`, `settings/import.tsx`; nút tải file sao lưu trong `app/index.html` (PR riêng); fixture v1.
- **Xong khi**: test hợp nhất cho mọi luật ở 6.4; 2 máy (web + điện thoại) cùng tài khoản thấy dữ liệu của nhau sau khi kéo; nhập file v1 mẫu: dry-run đúng số lượng, nhập 2 lần không nhân đôi; khách -> đăng nhập -> dữ liệu lên server.
- **Rủi ro**: lỗi gộp làm mất tiến độ (giảm bằng bản sao trước khi ghi).
- **PR**: `feat(data-access): add outbox and sync`, `feat(data-access): add v1 import`, `feat(mobile): add account and import screens`, `feat(app): add json backup download`.
- **grace tự làm**: xuất file từ web tĩnh và nhập thử trên máy mình.

### M6. Các màn còn lại (2–3 cuối tuần)
- **Việc**: Lộ trình, Luyện (menu), Thẻ từ, Ngữ pháp, Đọc hiểu, Nói (chưa ghi âm), Thi thử, màn `quiz.tsx` (3 chế độ instant/deferred/review), Ôn câu sai, Tiến độ (heatmap, biểu đồ, độ chính xác theo phần), Cài đặt.
- **Xong khi**: mọi luồng của v1 làm được trên app mới (checklist từ PM); Playwright cho 4 luồng: làm 1 bài thi thử ngắn, ôn câu sai, thẻ từ, đổi giao diện; kiểm iPad 1024×768 và điện thoại 390×844.
- **PR**: mỗi màn 1 PR.

### M7. Nhắc ôn, ghi âm, dev build (1 cuối tuần + 1 tối)
- **Việc**: `src/platform/reminders.*`, `src/platform/recorder.*`, mục nhắc ôn trong Cài đặt; `eas.json` (profile `development`, `preview` APK); build Android development.
- **Xong khi**: trên Android dev build: đặt giờ nhắc, nhận thông báo đúng giờ, bấm vào mở màn Ôn câu sai; ghi âm 60 giây phát lại được, giữ tối đa 30 file; web ẩn mục nhắc ôn, ghi âm chạy qua HTTPS.
- **Rủi ro**: hạn mức EAS free (15 build Android/tháng) [Nguồn: PR #2]; có thể build local bằng `npx expo run:android` nếu có Android Studio.
- **grace tự làm**: tạo tài khoản Expo, `eas login`, cài APK lên máy.

### M8. Deploy web (Vercel) + CI (1 tối + 1 cuối tuần)
- **Việc**: `apps/mobile/vercel.json` (rewrite mọi đường dẫn về `/index.html`), lệnh build `npx expo export -p web` ra `dist`; `e2e-web.yml` chạy Playwright trên bản export; preview deploy cho mỗi PR.
- **Xong khi**: URL Vercel chạy được, tải lại ở route con không bị 404; Playwright xanh trên CI; không có khóa nào ngoài `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong bundle (CI grep `service_role` và `sb_secret_` trên `dist/`).
- **grace tự làm**: tạo project Vercel nối repo, Root Directory `apps/mobile`, nhập 2 biến `EXPO_PUBLIC_*` trong dashboard Vercel; thêm URL Vercel vào Supabase Auth > URL Configuration.

### M9. Chuẩn bị publish (2 cuối tuần)
- **Việc**: trang `about.tsx` + chính sách riêng tư (dữ liệu nào lưu, ở đâu, ghi âm không rời máy, cách xóa); Edge Function `delete-account` + màn xóa tài khoản; giới hạn gửi OTP; build Android `production` (AAB); chuẩn bị ảnh chụp màn hình; rà soát agent security.
- **Xong khi**: xóa tài khoản test thì mọi bảng sạch dòng của user đó; email OTP gửi qua SMTP riêng; advisors sạch; security review không còn mục mức cao.
- **grace tự làm**: tài khoản Resend + xác minh domain + nhập SMTP vào Supabase; tài khoản Google Play Console (25 USD); `supabase functions deploy delete-account` (hoặc cho phép CI làm với token của grace lưu trong secret); điền form Data safety của Play.

### Tổng ước lượng
Khoảng **11–13 cuối tuần + 10 tối** cho M0–M9 [Suy luận]; bản dùng được hằng ngày (M0–M6) khoảng 7–8 tuần nếu làm đều.

---

## 10. Phân công, kiểm thử, chất lượng, rủi ro

### 10.1 Agent và model

| Milestone | Lập kế hoạch/duyệt (Opus) | Code (Sonnet) | Kiểm (Sonnet trừ khi ghi khác) |
|---|---|---|---|
| M0 | tech-lead | devops | qc code: frontend-reviewer |
| M1 | tech-lead | backend | qa (chạy test), tech-lead review |
| M2 | tech-lead | backend + dba | qc (nội dung) |
| M3 | tech-lead | dba (SQL, RLS), backend (client/auth) | security (Opus), devops (keep-alive) |
| M4 | design (Opus) đặc tả trước | frontend | frontend-reviewer, qa (Playwright) |
| M5 | tech-lead | backend | security (Opus: nhập file), qa |
| M6 | pm (checklist so với v1), design | frontend | frontend-reviewer, qa, qc (chuỗi tiếng Việt) |
| M7 | tech-lead | frontend + devops (EAS) | qa trên máy thật (grace) |
| M8 | tech-lead | devops | qa, security (bundle không có secret) |
| M9 | pm (privacy policy), security (Opus) | backend (function), frontend | security, qa |

Orchestrator (Opus) điều phối mỗi milestone theo `.agents/orchestrator.md`, bàn giao ghi ở `.agents/_work/<task>/` theo `handoff-format.md`. Các file `.claude/agents/*.md` hiện mô tả web tĩnh (localStorage, GitHub Pages); ở M0 cần cập nhật mô tả backend/dba/devops/frontend cho Expo + Supabase (PR `docs(agents): ...` riêng) và gỡ dòng "CHƯA ÁP DỤNG" trong skill personal-supabase-standards.

### 10.2 Kiểm thử

Vitest cho logic `core`/`content`/`data-access` (CI mỗi PR); Vitest + Supabase local cho RLS và sync (local, CI tùy chọn từ M5); jest-expo cho vài component (tùy chọn); Playwright trên bản `expo export` (local từ M4, CI từ M8); thử tay trên Expo Go/dev build theo checklist (grace); advisors sau mỗi migration; `content:check` + agent qc cho nội dung.

### 10.3 Tiêu chí chất lượng (mọi PR)

- File code < 300 dòng; route < 150 dòng; không có `any` (trừ khi có comment lý do).
- `lint`, `typecheck`, `test`, `content:check` xanh.
- Không gọi `supabase.from` ngoài `packages/data-access`.
- Không có secret trong repo hay bundle; chỉ `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Chuỗi hiển thị tiếng Việt có dấu; tên biến/comment tiếng Anh.
- Truy cập: vùng chạm ≥ 44 pt, nhãn `accessibilityLabel` cho nút chỉ có icon, không truyền đạt đúng/sai chỉ bằng màu.
- Mô tả PR nêu rõ đã kiểm gì và chưa kiểm gì (web/Android/iOS).

### 10.4 Rủi ro

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Thời gian của một người, bỏ dở giữa chừng | Cao | M4 cho ra thứ dùng được sớm; web tĩnh vẫn chạy nên không bị chặn việc học |
| Lỗi đồng bộ làm mất tiến độ | Cao | offline-first, bản sao trước khi ghi, test merge, không xóa dữ liệu khi lỗi |
| Monorepo + Metro trùng React | Trung bình | chỉ app khai báo React, `npm ls react` trong CI |
| react-native-web khác native về font/bố cục | Trung bình | Playwright + kiểm tay iPad |
| Supabase free dừng project | Thấp–trung bình | keep-alive (chưa chắc hiệu quả) |
| Giới hạn gửi email mặc định của Supabase | Trung bình khi publish | SMTP Resend ở M9 |
| Giọng TTS khác nhau theo máy, không giống đề thật | Trung bình | ghi chú trong app; audio thật là việc sau |
| Bản quyền nội dung | Cao khi publish | chỉ nội dung tự soạn, qc rà; ghi rõ không liên kết ETS/IIG |

### 10.5 Câu hỏi mở

1. [Suy luận] Bốn giả định ở 1.2 (không Next.js, SEO tối thiểu, web → Android → iOS, ưu tiên iPad + điện thoại): grace xác nhận hay sửa.
2. [Suy luận] Phiên bản Expo SDK, cách cấu hình supabase-js cho Expo (có cần polyfill URL không), và việc `expo-speech` chạy trên web: phải tra tài liệu lúc làm M0/M3/M4.
3. [Suy luận] AsyncStorage đủ nhanh khi state ~300 KB không; nếu chậm ở khởi động thì tách khóa theo phần (`state:srs`, `state:attempts`) hoặc chuyển SQLite.
4. [Suy luận] Gọi RPC `ping` có giữ được project khỏi bị dừng không.
5. [Nguồn: PR #2] Thông báo cục bộ có chạy trong Expo Go; plan vẫn dùng dev build cho M7 để chắc chắn.
6. [Suy luận] Có giữ ngày cố định trong `days[].d` (lịch riêng của grace bắt đầu 23/11/2026) không; plan bỏ trường này và tính theo `profile.start`.
7. [Suy luận] Domain riêng cho web và cho email (Resend cần domain đã xác minh): grace có domain chưa.
8. [Suy luận] Có cần bảng xếp hạng/chia sẻ giữa người dùng không; plan hiện không có dữ liệu chung nào giữa các user (mọi bảng là dữ liệu riêng).
