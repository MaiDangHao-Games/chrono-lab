# AGENTS.md — Quy tắc Bắt buộc cho AI khi Phát triển Chrono Lab

Mọi phiên làm việc với AI trong dự án **Chrono Lab: Kẻ Du Hành Thời Gian** phải tuân thủ nghiêm ngặt các nguyên tắc sau:

## 1. Kiến trúc Game Loop & Hiệu năng (Bắt buộc)
- **Tách tuyệt đối vòng lặp Canvas 60fps khỏi React & Zustand**:
  - Toàn bộ tọa độ nhân vật, vận tốc, va chạm AABB, mảng ghi hình 600 frames Time-Clone và tia laser phải nằm trong engine thuần TypeScript (`src/engine/`), tuyệt đối không `setState` hay cập nhật Zustand store mỗi frame.
  - Chỉ đẩy dữ liệu sang Zustand/React khi trạng thái HUD thực sự thay đổi (ví dụ: đổi số lượt Bản sao, đổi $g$/$\mu$, bật/tắt ghi hình, đổi giây đếm ngược theo bước 0.1s, mở modal Trạm Lõi).
- **Fixed Timestep 60Hz (`1 / 60s`)**:
  - Mọi tính toán vật lý và ghi/phát Time-Clone chạy trên bước thời gian cố định `1 / 60s` với accumulator để tốc độ chạy/nhảy và 600 frames bản sao giống hệt nhau trên màn `60Hz`, `120Hz` và `144Hz`.
- **Dọn dẹp tài nguyên**: Mọi `requestAnimationFrame`, event listener và interval/polling phải được hủy sạch trong cleanup khi rời màn chơi.

## 2. Bảo toàn Tính năng & Cân bằng Tập trung
- **Cấm phá vỡ tính năng cũ**: Trước khi kết thúc mỗi bước, bắt buộc chạy kiểm tra TypeScript (`npx tsc --noEmit`) và build (`npm run build`) không lỗi.
- **Tập trung hằng số cân bằng**: Từ Giai đoạn 2.4 trở đi, mọi thông số (tốc độ, lực nhảy, $g$, $\mu$, thời lượng 10s, ngưỡng sao) nằm duy nhất ở `src/config/gameBalance.ts`.

## 3. Tự động Đồng bộ 5 File Tài liệu Nền tảng (Yêu cầu Cốt lõi)
- Luôn giữ 5 file ở thư mục gốc: `GOAL.md`, `SPEC.md`, `PLAN.md`, `TASK.md`, `AGENTS.md`.
- **Sau khi hoàn thành mỗi giai đoạn (hoặc bước lớn)**, AI **bắt buộc tự động cập nhật** các file `.md` liên quan để phản ánh đúng những gì vừa build thực tế:
  - `TASK.md`: Đánh dấu `[x]` các bước đã xong và ghi dòng mới vào mục *Lịch sử Cập nhật Đồng bộ*.
  - `PLAN.md`: Cập nhật cây thư mục và danh sách module/file thực tế vừa tạo.
  - `SPEC.md`: Cập nhật nếu có thêm màn hình, cơ chế, hằng số hoặc API mới.
  - `GOAL.md` & `AGENTS.md`: Cập nhật nếu có quy tắc kỹ thuật hoặc phạm vi sản phẩm mới.

## 4. Bảo mật & Triển khai
- Không commit file nhạy cảm (`.env`, `.dev.vars`, file SQLite cục bộ, `node_modules`).
- Mật khẩu người dùng bắt buộc hash trước khi lưu D1; quyền Admin và xác thực thời gian hoàn thành màn chơi kiểm tra ở phía server.

---
*Trạng thái đồng bộ: Hoàn tất Giai đoạn 6 & 7 (Bước 6.1 – 7.2) — Đã kiểm toán bảo mật `server/index.ts` + `.gitignore`, xác minh 7/7 QA PASS và đồng bộ đủ 5 file `.md`.*
