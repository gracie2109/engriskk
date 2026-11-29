# Kế hoạch 90 ngày: Giao tiếp + TOEIC (từ 250-300 lên mục tiêu 500-550)

Người học: grace (full-stack developer, 3 giờ/ngày)
Ngày 1: 23/11/2026 · Ngày 90: 20/02/2027
Trình độ đầu vào: TOEIC khoảng 250-300 (grace tự nói, chưa làm bài kiểm tra).
Mục tiêu: TOEIC 500, cố gắng tốt 550. Mức 650 chuyển thành mục tiêu tháng thứ 6.

**Web học (bản chính, có tick tiến độ + theo dõi điểm):** https://claude.ai/artifact/WpjCUVQabPLjmPnfVvn67K
Bản sao file: [web/index.html](web/index.html) (v2: giao diện mới, dark mode, bảng tiến độ, bộ đếm giờ)
Web ứng dụng luyện tập (bản chạy được, lưu trên thiết bị): https://claude.ai/artifact/ScYDjdf9JF53jcjyMMgwtw · mã nguồn [app/index.html](app/index.html) · kế hoạch [04-ke-hoach-web.md](04-ke-hoach-web.md)

## Tiến độ các phần

| # | Phần | Trạng thái | File |
|---|---|---|---|
| 1 | Bài kiểm tra đầu vào | Tùy chọn (chưa làm) | [01-diagnostic-test.md](01-diagnostic-test.md) |
| 2-3 | Chiến lược tổng thể + lộ trình 13 tuần | Xong | [02-chien-luoc-va-lo-trinh.md](02-chien-luoc-va-lo-trinh.md) |
| 4 | Lịch học chi tiết 90 ngày | Xong | [03-lich-90-ngay.md](03-lich-90-ngay.md) |
| 5 | Ngữ pháp | Bản tóm tắt trong web, bản chi tiết chưa viết | |
| 6 | Từ vựng + Anki | Bản tóm tắt trong web | |
| 7 | Luyện nói | Bản tóm tắt trong web | |
| 8 | Chiến lược TOEIC Part 1-7 | Bản tóm tắt trong web | |
| 9 | Kho tài liệu (16 nguồn đã kiểm tra 19/11/2026, lọc theo level/kỹ năng) | Xong (trong web); chưa có đề ETS có audio miễn phí | |
| 10 | Bảng theo dõi | Xong (trong web) | |
| 11 | Thi thử + quy tắc điều chỉnh | Xong (trong web); chưa có nguồn đề có audio | |
| 12 | Bài học Ngày 1 | Xong (trong web) | |

## Phát triển app Expo (monorepo)

Web tĩnh `app/` và `web/` vẫn chạy bình thường trên GitHub Pages. Code app mới nằm ở `apps/mobile` (Expo SDK 58) và `packages/*`.

```bash
npm ci
npm run lint && npm run typecheck && npm test   # giống CI
npm run web                                     # mở app Expo bằng trình duyệt
```

Cần Node 22 (xem `.nvmrc`). Dependency app Expo cài bằng `npx expo install <gói>` trong `apps/mobile`.
