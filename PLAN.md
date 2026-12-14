# PLAN.md — Kiến trúc Kỹ thuật & Lộ trình Triển khai Chrono Lab

## 1. Stack Công nghệ Chốt
- **Frontend**: `React 19 + Vite + TypeScript`
- **Game Rendering & Loop**: **HTML5 Canvas 2D thuần** + **Fixed Timestep 60Hz (`1/60s`)** (nhẹ, kiểm soát tuyệt đối vật lý đảo chiều, raycast laser và Time-Clone 600 frames).
- **State Management (UI/App)**: `Zustand` (chỉ dùng cho điều hướng màn hình, HUD snapshot được throttle/cập nhật khi thay đổi, cấu hình, tài khoản — tuyệt đối không chứa state 60fps của Canvas).
- **Styling**: CSS thuần hiện đại với hệ biến màu Sci-Fi Time Lab (`src/styles/theme.css`).
- **Backend & Database (Giai đoạn 4 & 6)**: `Cloudflare Workers` + `Cloudflare D1 (SQLite)`.

## 2. Cấu trúc Thư mục Dự án
```text
chrono-lab/                  (root workspace: c:\Chrono Lab)
├── GOAL.md                  # Mục tiêu sản phẩm & giáo dục STEM
├── SPEC.md                  # Đặc tả gameplay, vật lý, Time-Clone, UI & API
├── PLAN.md                  # Kiến trúc kỹ thuật & lộ trình triển khai
├── TASK.md                  # Checklist tiến độ từng giai đoạn
├── AGENTS.md                # Quy tắc bắt buộc cho AI trong suốt dự án
├── README.md                # Tài liệu giới thiệu GitHub, link live & hướng dẫn chạy/deploy
├── index.html
├── public/
│   ├── chrono-lab-logo.jpg  # Logo & favicon chính thức của Chrono Lab
│   └── manifest.webmanifest # Cấu hình PWA Fullscreen Landscape cho Mobile
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── wrangler.toml            # Cấu hình Cloudflare Workers + Static Assets + D1 binding
├── .dev.vars.example        # Mẫu biến môi trường JWT_SECRET (không commit .dev.vars)
├── .gitignore
├── src/
│   ├── main.tsx
│   ├── vite-env.d.ts
│   ├── App.tsx              # Bộ điều hướng 6 màn hình chính
│   ├── styles/
│   │   └── theme.css        # Design tokens & layout Sci-Fi Lab
│   ├── data/
│   │   └── zones.ts         # Dữ liệu khung 3 Khu vực & 9 màn chơi
│   ├── store/
│   │   └── useAppStore.ts   # Zustand store: navigation, settings, auth, progress, history, CMS
│   ├── services/
│   │   └── apiClient.ts     # Lớp gọi API Workers + fallback localStorage test offline
│   ├── config/
│   │   └── gameBalance.ts   # Toàn bộ hằng số cân bằng vật lý, Time-Clone, Laser & Sao
│   ├── engine/              # Engine 2D thuần TS tách hoàn toàn khỏi React/Zustand
│   │   ├── types.ts         # Định nghĩa kiểu thực thể, LevelDefinition, HudSnapshot
│   │   ├── timeClone.ts     # Bộ ghi/phát 600 frames (10s @ 60Hz) Time-Clone 50kg
│   │   ├── optics.ts        # Raycast tia laser & phản xạ gương i = i' (30°/45°/60°)
│   │   ├── vfx.ts           # Hệ thống hạt (particles), after-image trail & screen shake
│   │   ├── audioManager.ts  # Web Audio API BGM (Lobby/Arena) & SFX chống rè
│   │   ├── physicsEngine.ts # Fixed Timestep 60Hz, Character Controller, AABB, Camera
│   │   └── renderer.ts      # Bộ vẽ Canvas 2D hoạt họa 6 trạng thái, đồng hồ cân & VFX
│   ├── levels/
│   │   └── levelsData.ts    # Dữ liệu 9 màn chơi (3 Khu vực) + Sandbox Phòng Lab
│   └── components/          # Các màn hình & UI hoạt họa đã dựng ở GĐ 1
│       ├── TopNavBar.tsx
│       ├── LobbyScreen.tsx
│       ├── ZoneSelectScreen.tsx      # Bản đồ hành trình Overworld kiểu Mario
│       ├── GameArenaScreen.tsx       # Sân đấu 16:9 với nền hoạt họa 3 Vùng đất
│       ├── PhysicsLabScreen.tsx
│       ├── LeaderboardScreen.tsx     # Bảng Xếp Hạng + Challenge Room (mã 6 ký tự, polling 3s)
│       ├── ProfileScreen.tsx         # Cổng Người chơi: Auth/Guest, Avatar, Huy hiệu, Lịch sử 15 màn, Quests
│       ├── AdminCmsScreen.tsx        # Admin CMS: Thống kê, CRUD câu hỏi Trạm Lõi, Quản lý tài khoản
│       ├── SettingsScreen.tsx
│       ├── MobileGamepadOverlay.tsx  # Cụm phím ảo cảm ứng Mobile multi-touch
│       ├── RotatePrompt.tsx          # Nhắc xoay ngang thông minh Android/iOS
│       ├── ErrorBoundary.tsx         # Bắt lỗi giao diện & khôi phục an toàn
│       └── cartoon/                  # Bộ thành phần mỹ thuật hoạt họa 3D
│           ├── ChibiHero.tsx         # Nhân vật Chibi nhún nhảy + bản sao hologram
│           ├── StarRating.tsx        # Bộ 3 sao vàng lớn sắc nét
│           └── LevelThumbnail.tsx    # Thumbnail minh họa hoạt họa từng màn chơi
└── server/                  # Cloudflare Workers API & D1 Database
    ├── schema.sql           # 7 bảng D1 (users, level_progress, run_history, leaderboard, challenge_rooms, ...)
    └── index.ts             # REST API: PBKDF2 auth, chống hack thời gian, khóa quyền Admin ở server
```

## 3. Lộ trình 8 Giai đoạn
- **Giai đoạn 1 (Bước 1.1 – 1.3)**: Chốt Core Loop, tạo 5 file `.md`, khởi tạo Vite + React + TS + Zustand và dựng khung 6 màn hình điều hướng kèm khung Canvas 16:9.
- **Giai đoạn 2 (Bước 2.1 – 2.4)**: Engine vật lý 2D Fixed Timestep, Character Controller, Time-Clone 10s, Physics HUD + Quang học + Trạm Lõi, 3 Khu vực màn chơi & `gameBalance.ts`.
- **Giai đoạn 3 (Bước 3.1 – 3.3)**: Đồ họa đồng bộ 3 Kỷ nguyên, HUD nâng cao, Animation nhân vật & hiệu ứng hạt/rung màn hình, Audio Manager (BGM & SFX).
- **Giai đoạn 4 (Bước 4.1 – 4.3)**: Cổng Người chơi (Auth/Profile/Quests), Bảng Xếp Hạng & Challenge Room, Admin CMS kết nối D1.
- **Giai đoạn 5 (Bước 5.1 – 5.2)**: Phím ảo Mobile, nhắc xoay ngang, PWA/Fullscreen, dọn bộ nhớ chống Memory Leak & Auto-Pause.
- **Giai đoạn 6 (Bước 6.1 – 6.2)**: Deploy Cloudflare Workers + D1 production, kiểm toán bảo mật API & chống gian lận thời gian.
- **Giai đoạn 7 (Bước 7.1 – 7.2)**: QA thực tế, debug vật lý/UI và đối chiếu rubric giảng viên.
- **Giai đoạn 8 (Bước 8.1 – 8.2)**: Chuẩn hóa GitHub, viết `README.md`, báo cáo học thuật, sơ đồ Mermaid & kịch bản demo 5 phút.

---
*Trạng thái đồng bộ: Hoàn tất Giai đoạn 6 & 7 (Bước 6.1 – 7.2). Chờ kiểm tra tổng quát trước khi sang Giai đoạn 8 (GitHub & Báo cáo).*
