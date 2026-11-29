# Build bản Android (APK để cài thử)

Việc chỉ grace làm được (một lần):
1. Tạo tài khoản miễn phí tại expo.dev.
2. Trên máy có Node: `npm i -g eas-cli`, rồi `eas login`.
3. Trong thư mục `apps/mobile`: `eas init`, rồi `eas build -p android --profile preview`.
4. Khi xong, EAS đưa link tải APK. Mở link trên điện thoại Android để cài.

Khóa Supabase đặt trong EAS: `eas env:create` (chỉ URL và publishable key, không bao giờ service-role key).
Nhắc học và ghi âm chỉ chạy trên bản cài, không chạy trên web.
