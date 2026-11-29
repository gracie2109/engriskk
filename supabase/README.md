# Supabase (Lộ Trình 90)

Migrations nằm trong `migrations/` và được kiểm bằng test RLS chạy trên Postgres nhúng (PGlite), không cần Docker:
`npm test` (xem `packages/data-access/test/rls.test.ts`).

## Việc grace tự làm (một lần)
1. Tạo project Supabase (free, region Singapore) tại https://supabase.com/dashboard.
2. Áp migration lên project: cài Supabase CLI, `supabase login`, `supabase link --project-ref <ref>`, `supabase db push`
   (hoặc dán lần lượt 3 file trong `migrations/` vào SQL Editor).
3. Dashboard > Authentication > Email Templates > "Magic Link": dán nội dung `templates/otp.html`
   (bắt buộc có `{{ .Token }}` để email gửi mã 6 số thay vì link). Đặt OTP expiry 600 giây.
4. Lấy Project URL và **publishable key** (Settings > API Keys), đặt vào `apps/mobile/.env.local`
   (xem `apps/mobile/.env.example`). Không dán khóa vào chat hay commit.
5. GitHub repo > Settings > Secrets and variables > Actions: thêm `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY`
   rồi chạy thử workflow "Supabase keep-alive" bằng nút Run workflow.
6. Sau khi push migration, chạy Advisors (Dashboard > Advisors) và báo lại nếu có mục WARN.

Tài khoản test (tùy chọn): `node --env-file=.env.local scripts/create-test-user.mjs --allow-remote`
với `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` trong `.env.local`.
Service-role key không bao giờ được vào `apps/` hay biến `EXPO_PUBLIC_*`.
