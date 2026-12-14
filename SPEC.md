# SPEC.md — Đặc tả Kỹ thuật & Thiết kế Gameplay Chrono Lab

## 1. Core Gameplay Loop (Chu kỳ 60 giây — Bước 1.1)
Mỗi màn chơi của **Chrono Lab** xoay quanh vòng lặp 4 pha mạch lạc:

1. **Pha 1 — Quan sát & Lập kế hoạch (~10–15s)**:
   - Người chơi quét bản đồ 16:9: xác định vị trí công tắc, bàn cân thủy lực (ngưỡng kg), bục cao, hố gai/laser, gương phản xạ, hộp khối lượng và cổng Trạm Lõi cuối màn.
   - Kiểm tra tài nguyên màn chơi: **Số lượt Bản sao (Clones)** và **Số lượt đổi Quy luật Vật lý (Physics Shifts)** giới hạn.
2. **Pha 2 — Ghi hình Bản sao 10s (~10–15s)**:
   - Bấm phím `R` (hoặc nút HUD) để bắt đầu ghi hình. Đồng hồ đếm ngược `10.0s` chạy trên thanh giữa HUD.
   - Người chơi thực hiện chuỗi hành động chuẩn bị: đẩy hộp lên bàn cân, đứng giữ công tắc, nhảy chặn tia laser hoặc đứng làm bệ nâng.
   - Hết `10s` hoặc bấm `R` sớm để **Tua lại**: nhân vật chính quay về điểm mốc kích hoạt, đồng thời sinh ra **Bản sao Hologram (50kg)** lặp lại y hệt chuỗi thao tác vừa ghi.
3. **Pha 3 — Phối hợp & Điều chỉnh Quy luật Vật lý (~20–25s)**:
   - Trong lúc Bản sao thực thi chuỗi hành động, nhân vật chính sử dụng **Physics HUD** để thay đổi:
     - **Trọng lực $g$** (`9.8` → `1.6` để nhảy cao vượt vực, hoặc `-9.8` để đảo ngược lên trần).
     - **Ma sát $\mu$** (`0.05` để đẩy hộp trượt xa qua bẫy, `0.8` để bám chắc khi nhảy bục).
     - **Góc gương phản xạ** (`30°`, `45°`, `60°`) dẫn tia laser tới cảm biến mở cửa.
4. **Pha 4 — Kích hoạt Trạm Lõi Thời Gian (~10s)**:
   - Tới cổng cuối màn, người chơi giải nhanh câu hỏi hiệu chỉnh Lõi Thời Gian (công thức vật lý, góc phản xạ hoặc quy luật dãy số).
   - **Đúng**: Cổng mở, rung màn hình nhẹ, chấm điểm 1–3 Sao và lưu tiến độ.
   - **Sai**: Nhiễu loạn thời gian — **đảo ngược phím trái/phải trong 8 giây** (vẫn có thể thử lại để vượt màn, không ép chơi lại từ đầu).

### Điều kiện Thắng / Thua & Chấm Sao
- **Thắng màn**: Chạm cổng đã mở sau khi hoàn thành Trạm Lõi Thời Gian.
- **Thua / Reset tức thì**: Chạm gai, trúng tia laser bẫy không được che chắn hoặc rơi khỏi biên bản đồ → nhân vật hồi sinh nhanh tại điểm xuất phát (bấm `Tab` / nút Reset để làm lại màn bất kỳ lúc nào).
- **Hệ thống 3 Sao**:
  - ⭐ 1 Sao: Hoàn thành màn chơi.
  - ⭐⭐ 2 Sao: Hoàn thành trong giới hạn thời gian chuẩn (`parTime`) hoặc không vượt ngưỡng số lượt Bản sao.
  - ⭐⭐⭐ 3 Sao: Hoàn thành tối ưu (≤ số lượt Bản sao chuẩn, ≤ `parTime` và trả lời đúng Trạm Lõi ngay lần đầu).

### Lộ trình Độ khó Tăng tiến qua 3 Khu vực (9–12 màn chơi)
- **Khu 1 — Xưởng Cơ Học Cổ Đại (Archimedes & Newton)** *(3–4 màn)*: Làm quen nhảy bục, đẩy hộp 30kg/50kg, bàn cân thủy lực, Time-Clone 10s, đổi trọng lực $g$ và ma sát $\mu$. Màn 1 kèm Interactive Tutorial 4 bước.
- **Khu 2 — Đài Thiên Văn & Quang Học (Phục Hưng)** *(3–4 màn)*: Kết hợp Time-Clone + gương xoay `30°/45°/60°` + tia laser ($i = i'$), dùng bản sao chắn tia hoặc giữ công tắc mở đường ánh sáng.
- **Khu 3 — Phòng Thí Nghiệm Lượng Tử** *(3–4 màn)*: Phối hợp toàn bộ (đảo trọng lực `-9.8`, băng trơn `0.05`, laser nhiều gương, bệ đá mật mã Fibonacci/nguyên tố và Time-Clone đa nhiệm).

---

## 2. Đặc tả Vật lý 2D & Character Controller
- **Vòng lặp mô phỏng**: **Fixed Timestep `dt = 1 / 60` giây (60Hz)** dùng accumulator bên trong `requestAnimationFrame` để tốc độ vật lý và Time-Clone 600 frames đồng nhất 100% trên mọi màn hình (`60Hz`, `120Hz`, `144Hz`).
- **Tỷ lệ Sân đấu**: Canvas nội bộ cố định `1280 × 720` (tỷ lệ `16:9`), tự co giãn responsive giữ nguyên tỷ lệ khung hình.
- **Thông số Nhân vật**:
  - Chạy trái/phải có gia tốc & giảm tốc phụ thuộc hệ số ma sát $\mu$.
  - Nhảy biến thiên theo thời gian giữ phím nhảy.
  - **Coyote Time**: `100ms` (6 frames) sau khi rời mép bục vẫn nhảy được.
  - **Jump Buffering**: `100ms` (6 frames) ghi nhận lệnh nhảy trước khi chạm đất.
  - **Wall Slide & Wall Jump**: Trượt chậm khi áp tường và bật nhảy ngược hướng tường.
- **Thông số Quy luật Phòng**:
  - Trọng lực $g$: Trái Đất `9.8 m/s²` (chuẩn), Mặt Trăng `1.6 m/s²` (nhảy cao, rơi chậm), Đảo chiều `-9.8 m/s²` (rơi lên trần, đảo chiều nhảy).
  - Hệ số ma sát $\mu$: Mặt băng `0.05` (hộp & nhân vật trượt dài), Tiêu chuẩn `0.8`.
- **Thực thể Va chạm AABB**:
  - Bục tĩnh, bục di chuyển theo quỹ đạo, thang nâng điều khiển bằng công tắc.
  - Hộp đẩy có khối lượng (`30kg`, `50kg`), chịu ảnh hưởng $g$ và $\mu$.
  - Bàn cân thủy lực: tổng khối lượng đặt lên (Hộp + Nhân vật `50kg` + Bản sao `50kg`) ≥ ngưỡng sẽ hạ kim và kích hoạt cổng/thang.
  - Gai, tia laser bẫy, cảm biến quang học, cổng dịch chuyển/Trạm Lõi.

---

## 3. Cơ chế Time-Clone (600 Frames = 10s @ 60fps)
- Mỗi frame cố định (`1/60s`) khi đang ghi hình, lưu 1 bản ghi:
  ```ts
  interface CloneFrame {
    frame: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    action: 'idle' | 'run' | 'jump' | 'fall' | 'wall_slide' | 'push';
  }
  ```
- Dung lượng tối đa: `600` frames (`10.0s`).
- Khi kết thúc ghi hình (hết `600` frames hoặc nhấn `R` sớm):
  - Nhân vật chính dịch chuyển về tọa độ mốc bắt đầu ghi hình.
  - Bản sao Hologram xanh dương (`50kg`) bắt đầu phát lại mảng `CloneFrame` từ index `0` đến cuối rồi biến mất.
  - Bản sao có hitbox vật lý: đè bàn cân, giữ công tắc, chặn tia laser, làm bục đứng nâng đỡ nhân vật chính.

---

## 4. Hệ thống Quang học, Toán Quy luật & Trạm Lõi
- **Quang học (Khu 2 & 3)**:
  - Tia laser phát từ nguồn theo vector hướng, raycast va chạm với tường, hộp, bản sao và gương.
  - Gương cho phép xoay góc `30°`, `45°`, `60°` (hoặc góc phản xạ tương ứng theo $i = i'$), đổi hướng tia bằng công thức phản xạ vector $\vec{r} = \vec{d} - 2(\vec{d} \cdot \vec{n})\vec{n}$.
  - Khi tia trúng cảm biến quang học đủ thời gian quy định → kích hoạt cửa/cầu.
- **Phục hồi Năng lượng (Câu hỏi Bổ sung)**: Khi dùng hết lượt Bản sao (`0`) hoặc lượt đổi Quy luật Vật lý (`0`), người chơi có thể bấm nút **Nạp Lại** (hoặc bấm trực tiếp nút kỹ năng) để trả lời câu hỏi STEM bổ sung và phục hồi ngay **+2 lượt Bản sao & +2 lượt Đổi Vật lý** mà không phải chơi lại màn.
- **Mật mã Bệ đá & Trạm Lõi Cuối Màn**:
  - Bệ đá số yêu cầu kích hoạt theo đúng dãy quy luật (Fibonacci, số nguyên tố…).
  - Trạm Lõi hiện modal trắc nghiệm/nhập thông số ngắn gọn; trả lời sai gây hiệu ứng nhiễu loạn **đảo ngược phím trái/phải trong 8 giây**.

---

## 5. Phòng Lab Thử nghiệm Vật lý Tự do (Sandbox)
- Màn chơi tự do không giới hạn lượt Bản sao hay lượt đổi vật lý.
- Cho phép người chơi/giáo viên tự bật/tắt trọng lực ($g$), ma sát ($\mu$), thả thêm hộp (`30kg`/`50kg`), xoay gương laser và test Time-Clone 10s để minh họa trực quan các định luật vật lý trước lớp.

---

## 6. Giao diện Màn hình & API / Database
### 6 Màn hình Chính & Phong cách Mỹ thuật Hoạt hình Phiêu lưu (Giai đoạn 1)
- **Art Style**: Hoạt hình phiêu lưu tươi sáng (vibe *Super Mario Wonder / Celeste / Rayman Legends*), font `Fredoka` + `Nunito`, viền đen dày 3–4px, nút bấm 3D nổi khối lún xuống khi nhấn (`translateY(4px)`), ruy băng tiêu đề 3 Vùng đất, chuyển màn tức thì mượt mà.
1. **Trang chủ (Lobby)**: Nền trời mây sáng, Chibi nhà khoa học + bản sao hologram nhún nhảy, nút 3D Chơi ngay, Bản đồ thế giới, Phòng Lab tự do, Bảng Xếp Hạng.
2. **Bản đồ Hành trình Overworld (Chọn Khu vực & Màn chơi)**: 3 Vùng đất minh họa (*Xưởng Cơ Học Archimedes*, *Đỉnh Cao Quang Học*, *Tháp Lượng Tử*) có đường mòn đứt quãng nối các cột mốc, Chibi đứng nhún nhảy trên màn đang chọn, thumbnail hoạt họa từng màn, sao vàng sắc nét & kỷ lục thời gian.
3. **Sân đấu Platformer (16:9)**: Canvas 1280×720 có phông nền hoạt họa riêng cho từng Vùng đất (bánh răng quay, trời sao + laser, ống bong bóng lượng tử) + HUD 3D 4 góc.
4. **Phòng Lab Thử nghiệm Vật lý tự do**: Sân thử nghiệm sandbox tươi sáng kèm công tắc 3D chỉnh $g$, $\mu$, góc gương.
5. **Bảng Xếp Hạng**: Bảng vinh danh hoạt họa theo Tổng Sao, ít Bản sao nhất, thời gian nhanh nhất + lối vào Phòng Thử Thách.
6. **Cài đặt**: Âm thanh BGM/SFX, tùy chọn phím điều khiển, phím ảo mobile & hiển thị FPS (lưu `localStorage`).

### API & Database (Cloudflare Workers + D1 — Giai đoạn 4 & 6)
- **Bảng D1**: `users`, `level_progress`, `leaderboard`, `challenge_rooms`, `core_questions`.
- **Nhóm API**:
  - `/api/auth/*`: Đăng ký, đăng nhập (hash mật khẩu), phiên đăng nhập, Guest sync.
  - `/api/progress/*`: Lưu tiến độ & sao (có xác thực thời gian tối thiểu chống gian lận).
  - `/api/leaderboard`: Truy vấn BXH theo khu vực.
  - `/api/challenges/*`: Tạo phòng mã 6 ký tự, tham gia, cập nhật trạng thái (polling 3s).
  - `/api/admin/*`: Thống kê & CRUD câu hỏi Trạm Lõi, quản lý người chơi (khóa quyền Admin ở server).

---
*Trạng thái đồng bộ: Hoàn tất Giai đoạn 6 & 7 (Bước 6.1 – 7.2) — Đã cấu hình `wrangler.toml`, kiểm toán bảo mật API/chống gian lận `server/index.ts`, xác minh 7/7 hạng mục QA tự động PASS và 0 lỗi build production.*
