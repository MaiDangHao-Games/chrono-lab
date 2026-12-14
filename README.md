<div align="center">
  <img src="./public/chrono-lab-logo.jpg" alt="Chrono Lab: Kẻ Du Hành Thời Gian" width="220" style="border-radius: 24px;" />
  <h1>Chrono Lab: Kẻ Du Hành Thời Gian</h1>
  <p><strong>Web Game Giải Đố Đi Cảnh 2D (Puzzle-Platformer) kết hợp Nhân bản Thời gian 10s (Time-Clone) &amp; Học thuật STEM</strong></p>

  <p>
    <a href="https://chrono-lab.dangtrung78.workers.dev"><strong>🚀 Chơi Thử Online (.workers.dev)</strong></a>
    ·
    <a href="./GOAL.md">Mục tiêu (GOAL)</a>
    ·
    <a href="./SPEC.md">Đặc tả (SPEC)</a>
    ·
    <a href="./PLAN.md">Kiến trúc (PLAN)</a>
    ·
    <a href="./TASK.md">Tiến độ (TASK)</a>
  </p>
</div>

---

## 1. Giới thiệu & Giá trị Giáo dục STEM

**Chrono Lab: Kẻ Du Hành Thời Gian** đưa người chơi vào vai một nhà khoa học nhí bị kẹt trong phòng thí nghiệm đa kỷ nguyên. Thay vì làm bài tập trắc nghiệm khô khan, người chơi **trực tiếp điều chỉnh các định luật Vật lý – Quang học – Toán học ngay trên màn chơi** và phối hợp cùng **Bản sao Thời gian quá khứ (10 giây)** để mở khóa Lõi Thời Gian qua 3 Vùng đất:

| Vùng đất | Kỷ nguyên | Trọng tâm STEM |
|---|---|---|
| **Vùng 1 — Xưởng Cơ Học Archimedes** | Cổ Đại (Archimedes & Newton) | Trọng lực $g$ (`9.8` / `1.6` / `-9.8 m/s²`), Ma sát $\mu$ (`0.8` / `0.05` mặt băng), Khối lượng hộp `30kg`/`50kg` & Bàn cân thủy lực |
| **Vùng 2 — Đỉnh Cao Quang Học** | Phục Hưng | Định luật phản xạ ánh sáng ($i = i'$), xoay gương `30° / 45° / 60°` dẫn tia laser tới cảm biến, dùng Bản sao chắn bẫy laser |
| **Vùng 3 — Tháp Lượng Tử** | Tương Lai | Đảo ngược trọng lực (`-9.8 m/s²`) đi trên trần, Bệ đá dãy Fibonacci / số nguyên tố & tổng hợp đa cơ chế |

---

## 2. Tính năng & Cơ chế Nổi bật

- **Engine Vật lý 2D chuẩn Platformer (Fixed Timestep `60Hz`)**:
  - Vòng lặp Canvas 2D thuần TypeScript tách biệt 100% khỏi React/Zustand, chạy trên bước thời gian cố định `1/60s` đảm bảo tốc độ nhảy và 600 frames bản sao đồng nhất tuyệt đối trên màn `60Hz`, `120Hz` và `144Hz`.
  - Hỗ trợ **Coyote Time (`100ms`)**, **Jump Buffering (`100ms`)**, **Wall Slide / Wall Jump**, đẩy hộp khối lượng và Smooth Camera Follow.
- **Nhân bản Thời gian 10 giây (Time-Clone 600 Frames)**:
  - Bấm `R` ghi hình chuỗi thao tác 10 giây; tua lại tạo **Bản sao Hologram 50kg** kèm hiệu ứng bóng ma (after-image) có thể đè bàn cân thủy lực, giữ công tắc, chắn tia laser hoặc làm bệ nâng.
- **Bảng Điều chỉnh Quy luật Vật lý, Trạm Lõi & Nạp Năng Lượng**:
  - Đổi Trọng lực $g$, Ma sát $\mu$, xoay gương $30^\circ/45^\circ/60^\circ$ ngay trong trận.
  - **Câu hỏi bổ sung nạp năng lượng**: Khi dùng hết lượt Bản sao hoặc Đổi Vật lý, trả lời nhanh câu hỏi STEM để phục hồi **+2 Bản sao & +2 Vật lý** mà không phải chơi lại từ đầu.
  - **Trạm Hiệu chỉnh Lõi Thời Gian** cuối màn (chấm 1–3 Sao; sai bị nhiễu loạn đảo phím Trái/Phải 8 giây).
- **Mỹ thuật Hoạt hình Phiêu lưu & Âm thanh Đa Nhạc Cụ**:
  - Giao diện tươi sáng (vibe *Super Mario Wonder / Celeste*), Bản đồ Hành trình Overworld có nhân vật Chibi nhún nhảy, đồ họa & VFX riêng 3 Vùng đất, bộ hòa âm Web Audio API (Marimba + Pad + Bass + Percussion) có nút Mute lưu `localStorage`.
- **Hệ sinh thái Đầy đủ & Tối ưu Mobile/PWA**:
  - **Cổng Người chơi**: Đăng ký/Đăng nhập/Guest, Avatar, Huy hiệu thành tựu, Lịch sử 15 màn gần nhất, Daily Quests.
  - **Bảng Xếp Hạng & Phòng Thử Thách (Challenge Room)**: Tạo/nhập mã phòng 6 ký tự thi đua tốc độ (polling 3s).
  - **Admin CMS**: Thống kê, Quản lý tài khoản & CRUD câu hỏi Trạm Lõi cập nhật ngay vào game (tài khoản demo: `admin` / `admin123`).
  - **Mobile & Hiệu năng**: Phím ảo cảm ứng multi-touch, nhắc xoay ngang (Android/iOS Safari), PWA Manifest Fullscreen, Auto-Pause khi rời tab và `engine.dispose()` chống rò rỉ bộ nhớ.

---

## 3. Công nghệ Sử dụng

- **Frontend**: React 19, Vite 6, TypeScript 5.8, Zustand 5, HTML5 Canvas 2D, Web Audio API, Lucide Icons
- **Backend & Database**: Cloudflare Workers (`server/index.ts`), Cloudflare D1 SQLite (`server/schema.sql`)
- **Bảo mật**: PBKDF2-SHA256 (100,000 vòng + salt ngẫu nhiên, so sánh hằng thời gian), HMAC-SHA256 Token, khóa quyền Admin kiểm tra trực tiếp D1, chống gian lận thời gian hoàn thành tối thiểu theo từng màn (`MIN_LEVEL_TIME_SEC`).

---

## 4. Phím Điều Khiển Nhanh

| Phím / Thao tác | Chức năng |
|---|---|
| `A / D` hoặc `← / →` | Di chuyển trái / phải & đẩy hộp |
| `Space` / `W` / `↑` | Nhảy (nhấn giữ nhảy cao) & Bật tường (Wall Jump) |
| `R` | Bắt đầu ghi hình 10s / Tua lại sinh Bản sao Hologram |
| `G` | Đổi Trọng lực (`9.8` → `1.6` → `-9.8 m/s²`) |
| `F` | Đổi Ma sát (`0.8` Tiêu chuẩn ↔ `0.05` Mặt băng trơn) |
| `E` hoặc **Click vào gương** | Xoay gương quang học (`30°` / `45°` / `60°`) |
| `Tab` | Reset nhanh màn chơi |

---

## 5. Hướng dẫn Cài đặt & Chạy Local

### Yêu cầu
- Node.js `>= 18` và `npm`

### Chạy môi trường phát triển (Local)
```bash
git clone https://github.com/MaiDangHao/chrono-lab.git
cd chrono-lab
npm install
npm run dev
```
Mở trình duyệt tại **http://localhost:5173**.

### Kiểm tra TypeScript & Build Production
```bash
npm run typecheck
npm run build
```

### Triển khai lên Cloudflare Workers + D1
```bash
npx wrangler login
npx wrangler d1 create chrono-lab-db   # Dán database_id vào wrangler.toml
npm run cf:migrate:remote
npm run cf:deploy
```

---

## 6. Cấu trúc Thư mục Chính

```text
chrono-lab/
├── public/                 # Logo, favicon & PWA manifest.webmanifest
├── src/
│   ├── config/             # gameBalance.ts (hằng số cân bằng tập trung)
│   ├── engine/             # physicsEngine, timeClone, optics, vfx, audioManager, renderer
│   ├── levels/             # levelsData.ts (9 màn chơi 3 Khu vực + Sandbox + Câu hỏi bổ sung)
│   ├── services/           # apiClient.ts (Cloudflare API + fallback offline)
│   ├── store/              # useAppStore.ts (Zustand)
│   └── components/         # Lobby, Overworld Map, Arena, Lab, BXH/Challenge, Profile, Admin CMS, Mobile Gamepad
├── server/                 # Cloudflare Workers API (index.ts) & D1 schema.sql
├── wrangler.toml           # Cấu hình Cloudflare Workers & D1
└── GOAL.md / SPEC.md / PLAN.md / TASK.md / AGENTS.md
```
