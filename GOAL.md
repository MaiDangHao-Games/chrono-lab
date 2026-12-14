# GOAL.md — Mục tiêu Dự án Chrono Lab: Kẻ Du Hành Thời Gian

## 1. Tầm nhìn Sản phẩm
**Chrono Lab: Kẻ Du Hành Thời Gian** là web game giải đố đi cảnh 2D (2D Puzzle-Platformer) kết hợp cơ chế **Nhân bản Thời gian 10 giây (Time-Clone)** với các quy luật **STEM (Vật lý Cơ học – Quang học – Toán quy luật)**.

Người chơi vào vai một nhà khoa học du hành thời gian kẹt trong phòng thí nghiệm đa kỷ nguyên, buộc phải phối hợp với chính "bản sao quá khứ" của mình và trực tiếp điều chỉnh các hằng số vật lý của căn phòng để giải mã câu đố, mở khóa Lõi Thời Gian và khôi phục dòng lịch sử phát minh.

## 2. Mục tiêu Giáo dục STEM
- **Vật lý Cơ học (Khu 1 — Xưởng Cơ Học Cổ Đại: Archimedes & Newton)**:
  - Hiểu trực quan tác động của **trọng lực $g$** (Trái Đất `9.8 m/s²`, Mặt Trăng `1.6 m/s²`, Đảo chiều `-9.8 m/s²`) lên độ cao nhảy, quỹ đạo rơi và trạng thái lơ lửng.
  - Hiểu tác động của **hệ số ma sát $\mu$** (Băng trơn `0.05` vs Tiêu chuẩn `0.8`) lên quãng đường trượt của hộp và phanh của nhân vật.
  - Vận dụng **khối lượng & cân bằng lực** (hộp `30kg`, `50kg`, bản sao `50kg` đè bàn cân thủy lực đạt ngưỡng kích hoạt).
- **Quang học (Khu 2 — Đài Thiên Văn & Quang Học: Phục Hưng)**:
  - Vận dụng **định luật phản xạ ánh sáng ($i = i'$)** bằng cách xoay gương `30°`, `45°`, `60°` để dẫn tia laser tới cảm biến mở cửa.
  - Phối hợp bản sao thời gian để chặn tia laser bẫy hoặc giữ gương/công tắc đúng thời điểm.
- **Toán Quy luật & Tư duy Thuật toán (Khu 3 — Phòng Thí Nghiệm Lượng Tử)**:
  - Giải **mật mã bệ đá** theo dãy số quy luật (Fibonacci, số nguyên tố, cấp số nhân) và **Trạm hiệu chỉnh Lõi Thời Gian** cuối mỗi màn.
  - Kết hợp đồng thời toàn bộ cơ chế Cơ học + Quang học + Time-Clone theo trình tự tối ưu.

## 3. Đối tượng Người chơi
- **Chính**: Học sinh THCS, THPT và sinh viên yêu thích game giải đố trí tuệ, cần môi trường thực hành STEM sinh động thay cho bài tập lý thuyết khô khan.
- **Phụ**: Giáo viên vật lý/toán học sử dụng chế độ **Phòng Lab tự do**, **Phòng Thử Thách (Challenge Room)** và **Admin CMS** để tùy biến câu hỏi Trạm Lõi và tổ chức thi đua trong lớp.

## 4. Tiêu chí Thành công Sản phẩm
1. **Chơi sướng tay (Game Feel chuẩn 60fps)**: Điều khiển platformer nhạy (Coyote Time, Jump Buffering, Wall Jump), bản sao 10s lặp lại chính xác tuyệt đối trên mọi tần số quét màn hình (`60Hz`/`120Hz`).
2. **Học qua hành động**: Không biến thành game trắc nghiệm đơn thuần; mọi thông số vật lý ($g$, $\mu$, góc gương) thay đổi ngay lập tức trên sân chơi.
3. **Đa thiết bị & Chạy thật online**: Chơi mượt trên PC và điện thoại xoay ngang (PWA + phím ảo cảm ứng), triển khai production trên Cloudflare Workers + D1 Database.

---
*Trạng thái đồng bộ: Hoàn tất Giai đoạn 6 & 7 (Bước 6.1 – 7.2) — Sẵn sàng triển khai Cloudflare Workers + D1 và đã vượt qua 7/7 kiểm thử QA tự động.*
