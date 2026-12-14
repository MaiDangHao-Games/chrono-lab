# TASK.md — Bảng Theo dõi Tiến độ Chrono Lab

> **Quy tắc bắt buộc**: Sau mỗi bước/giai đoạn hoàn thành, AI phải đánh dấu `[x]` tại đây và đồng bộ lại `GOAL.md`, `SPEC.md`, `PLAN.md`, `AGENTS.md` với những gì vừa triển khai thực tế.

## Giai đoạn 1: Khởi tạo Kiến trúc & Bộ 5 Tài liệu Nền tảng
- [x] **Bước 1.1**: Chốt Core Gameplay Loop 60s, điều kiện thắng/thua & lộ trình độ khó 3 Khu vực.
- [x] **Bước 1.2**: Sinh trọn bộ 5 file nền tảng (`GOAL.md`, `SPEC.md`, `PLAN.md`, `TASK.md`, `AGENTS.md`).
- [x] **Bước 1.3**: Khởi tạo dự án `chrono-lab` (Vite + React + TypeScript + Zustand) và dựng khung 6 màn hình điều hướng (Lobby, Chọn Khu vực & Màn chơi, Sân đấu 16:9, Phòng Lab tự do, Bảng Xếp Hạng, Cài đặt) — đã kiểm tra `tsc -b && vite build` 0 lỗi.

## Giai đoạn 2: Xây dựng Engine đi cảnh 2D, Bản sao 10s & Học thuật Vật lý
- [x] **Bước 2.1**: Character Controller 2D (Fixed Timestep 60Hz, Coyote Time 100ms, Jump Buffering 100ms, Wall Slide/Jump) & Va chạm AABB (bục tĩnh/di chuyển/thang nâng/cửa, gai, hộp 30kg/50kg, bàn cân thủy lực) + Smooth Camera.
- [x] **Bước 2.2**: Hệ thống Ghi hình & Tua lại Bản sao Thời gian (`src/engine/timeClone.ts` — 600 frames = 10s @ 60fps, hologram 50kg đè cân/công tắc/chặn laser/làm bệ đỡ).
- [x] **Bước 2.3**: Physics HUD ($g \in \{9.8, 1.6, -9.8\}$, $\mu \in \{0.8, 0.05\}$), Quang học (`src/engine/optics.ts` gương xoay `30°/45°/60°` & tia laser $i = i'$), Bệ đá dãy Fibonacci, Trạm Lõi cuối màn (phạt đảo phím 8s khi sai) & Interactive Tutorial 4 bước (Màn 1-1).
- [x] **Bước 2.4**: Thiết kế đủ 3 Khu vực (9 màn chơi thông suốt trong `src/levels/levelsData.ts` + Sandbox Phòng Lab) & tách toàn bộ thông số vào `src/config/gameBalance.ts`.

## Giai đoạn 3: Nâng cấp Mỹ thuật (Game UI/HUD), Animation & Âm thanh
- [x] **Bước 3.1**: Game HUD 4 góc gọn gàng, bộ đồ họa hoạt họa đồng bộ 3 Kỷ nguyên, logo mới (`public/chrono-lab-logo.jpg`) gắn favicon/TopNavBar/Lobby (bấm Logo luôn về Trang chủ).
- [x] **Bước 3.2**: Hệ thống Animation nhân vật 6 trạng thái (`idle`, `run`, `jump`, `fall`, `wall_slide`, `push`) & Game Feel (`src/engine/vfx.ts`: after-image trail cho Bản sao, hạt tua ngược thời gian, tia lửa laser, bụi nhảy, kim đồng hồ bàn cân thủy lực & screen shake).
- [x] **Bước 3.3**: Audio Manager Web Audio API (`src/engine/audioManager.ts`) có BGM riêng cho Trang chủ & Màn chơi, trọn bộ SFX theo ngữ cảnh (chống rè khi lặp nhanh) + nút Mute nhanh trên `TopNavBar` lưu `localStorage`.

## Giai đoạn 4: Hệ sinh thái Web Game (Portal · Phòng Lab · Admin CMS)
- [x] **Bước 4.1**: Cổng Người chơi (`src/components/ProfileScreen.tsx`) — Đăng ký/Đăng nhập/Đăng xuất/Guest Mode, chọn Avatar nhà khoa học, tổng Sao 3 Khu vực, Huy hiệu thành tựu, Lịch sử 15 lần hoàn thành màn gần nhất & Daily Quests.
- [x] **Bước 4.2**: Bảng Xếp Hạng Tốc Độ & Challenge Room (`src/components/LeaderboardScreen.tsx`) — xếp hạng theo Tổng Sao / ít Bản sao / thời gian nhanh; tạo & nhập mã phòng 6 ký tự viết hoa, polling 3s (dọn sạch `clearInterval`), cảnh báo rõ khi chạy `localhost`.
- [x] **Bước 4.3**: Admin CMS & Ngân hàng câu hỏi Trạm Lõi (`src/components/AdminCmsScreen.tsx`, `server/index.ts`, `server/schema.sql`) — thống kê tổng quan & lỗi hay sai, CRUD câu hỏi Trạm Lõi cập nhật trực tiếp vào màn chơi, quản lý/khóa tài khoản, xác thực quyền Admin & chống hack thời gian ở server.

## Giai đoạn 5: Tối ưu Đa thiết bị (Mobile / Landscape) & Hiệu năng
- [x] **Bước 5.1**: Phím ảo cảm ứng Mobile (`src/components/MobileGamepadOverlay.tsx`: D-pad Trái/Phải + Nhảy/Ghi 10s/Đổi $g$/$\mu$/Xoay gương hỗ trợ multi-touch), màn hình nhắc xoay ngang (`src/components/RotatePrompt.tsx` cho Android & iOS Safari), PWA Manifest (`public/manifest.webmanifest` + thẻ `apple-mobile-web-app-capable`) & nút Fullscreen trên `TopNavBar`.
- [x] **Bước 5.2**: Dọn dẹp triệt để bộ nhớ (`engine.dispose()` giải phóng mảng 600 frames/VFX/thực thể, hủy sạch `rAF`/listeners/polling), **Auto-Pause** khi chuyển tab/tắt màn hình điện thoại (kèm tạm dừng BGM & reset phím) và Fixed Timestep `1/60s` đồng nhất 60Hz/120Hz.

## Giai đoạn 6: Triển khai Đám mây (Cloudflare Workers + D1) & Bảo mật
- [x] **Bước 6.1**: Cấu hình `wrangler.toml`, `server/schema.sql` (7 bảng + 3 index tối ưu), `.dev.vars.example` và các script Cloudflare (`cf:migrate:local`, `cf:migrate:remote`, `cf:dev`, `cf:deploy`) sẵn sàng deploy `.workers.dev`.
- [x] **Bước 6.2**: Kiểm toán bảo mật API (`server/index.ts`: băm mật khẩu PBKDF2-SHA256 + so sánh hằng thời gian, chống hack kỷ lục theo ngưỡng tối thiểu từng màn `MIN_LEVEL_TIME_SEC`, khóa toàn bộ `/api/admin/*` kiểm tra trực tiếp D1, gắn security headers) & xác minh `.gitignore` loại sạch `.env`, `.dev.vars`, `*.sqlite`, `node_modules/`.

## Giai đoạn 7: Kiểm thử Thực tế (QA Debugging) & Nghiệm thu
- [x] **Bước 7.1**: Chạy bộ QA tự động 7/7 hạng mục PASS (60Hz vs 120Hz Fixed Timestep khớp `357.9` vs `357.9`, Time-Clone 600 frames & hologram 50kg, Quang học $i = i'$ `o-1`/`o-3`/`q-3`, Trọng lực âm `q-1`, Trượt băng `m-3`, Phục hồi năng lượng & `engine.dispose()`, `.gitignore`).
- [x] **Bước 7.2**: Đối chiếu tiêu chí toàn bộ Giai đoạn 1–6 (0 lỗi TypeScript cho cả Frontend + `server/index.ts`, build production sạch `2.14s`), sẵn sàng cho kiểm tra tổng quát của người dùng.

## Giai đoạn 8: Đóng gói GitHub, Tài liệu Học thuật & Thuyết trình
- [x] **Bước 8.1**: Chuẩn hóa Git/GitHub, khởi tạo nhánh `main`, viết `README.md` chuyên nghiệp (đầy đủ logo, link chơi thử `.workers.dev`, giá trị STEM, cơ chế, phím điều khiển & hướng dẫn chạy/deploy).
- [ ] **Bước 8.2**: Xuất Báo cáo Đồ án, sơ đồ Mermaid, kịch bản Demo 5 phút & 10 câu hỏi phản biện.

---
## Lịch sử Cập nhật Đồng bộ
- **2026-12-14 (Giai đoạn 1 — Bước 1.1 & 1.2)**: Chốt Core Gameplay Loop, chốt HTML5 Canvas 2D thuần + Fixed Timestep 60Hz và khởi tạo 5 file nền tảng.
- **2026-12-14 (Giai đoạn 1 — Bước 1.3 hoàn tất)**: Khởi tạo dự án Vite 6 + React 19 + TypeScript 5.8 + Zustand 5 + Lucide Icons; dựng đủ 6 màn hình (`LobbyScreen`, `ZoneSelectScreen`, `GameArenaScreen` 16:9 với vòng lặp Canvas tách rời React, `PhysicsLabScreen` có mô phỏng gương `i = i'`, `LeaderboardScreen`, `SettingsScreen` lưu `localStorage`) + `TopNavBar` (bấm Logo về Trang chủ); xác minh `npm run build` (`tsc -b && vite build`) thành công 0 lỗi.
- **2026-12-14 (Giai đoạn 1 — Nâng cấp Art Style Hoạt hình Phiêu lưu & Con trỏ game)**: Chuyển toàn bộ giao diện sang phong cách tươi sáng (*Super Mario Wonder / Celeste / Rayman Legends*): font `Fredoka + Nunito`, nút bấm 3D nổi khối lún khi nhấn, ruy băng 3 Vùng đất, Bản đồ Overworld với đường mòn đứt quãng + nhân vật `ChibiHero` nhún nhảy + `LevelThumbnail` minh họa + `StarRating` sao vàng đứng yên sắc nét + bộ con trỏ chuột SVG hoạt họa (vàng mặc định, xanh dương khi rê vào nút/thẻ); đã sửa sạch `tsconfig.app.json` và xác minh `npm run typecheck && npm run build` 0 lỗi.
- **2026-12-14 (Giai đoạn 2 — Bước 2.1 – 2.4 hoàn tất)**: Xây dựng Engine vật lý 2D thuần TypeScript Fixed Timestep 60Hz (`src/engine/physicsEngine.ts`, `timeClone.ts`, `optics.ts`, `renderer.ts`, `types.ts`), gom toàn bộ thông số cân bằng vào `src/config/gameBalance.ts`, hoàn thiện 9 màn chơi ở 3 Khu vực + Sandbox Phòng Lab (`src/levels/levelsData.ts`), tích hợp Trạm Lõi cuối màn (chấm 1–3 Sao lưu `localStorage`, phạt đảo phím 8s khi sai) & Tutorial 4 bước; xác minh `npm run typecheck && npm run build` 0 lỗi.
- **2026-12-14 (Giai đoạn 3 — Bước 3.1 – 3.3 & Vá hình học GĐ 2 hoàn tất)**: Cập nhật logo game (`public/chrono-lab-logo.jpg`); vá 3 điểm màn chơi (`o-3` mở thông đường laser, `q-1` gắn công tắc mặt dưới trần, `m-3` thêm cổng trượt băng `ice_gate`); bổ sung `src/engine/vfx.ts` (after-image trail, hạt tua ngược/laser/bụi, screen shake), kim đồng hồ bàn cân thủy lực, hoạt họa squash/stretch 6 trạng thái nhân vật và `src/engine/audioManager.ts` (BGM Trang chủ & Màn chơi + SFX Web Audio API + nút Mute nhanh trên `TopNavBar`); xác minh `npm run typecheck && npm run build` 0 lỗi.
- **2026-12-14 (Giai đoạn 4 — Bổ sung Phục hồi Năng lượng & Chống lỗi trắng trang)**: Thêm `ErrorBoundary` và chuẩn hóa an toàn dữ liệu `localStorage` cũ trong `useAppStore.ts`, thêm nút **Hồ Sơ / Đăng Nhập** ngay trên `LobbyScreen.tsx`, và bổ sung ngân hàng 8 câu hỏi STEM (`BONUS_RECHARGE_QUESTIONS`) giúp người chơi trả lời phục hồi **+2 Bản sao & +2 lượt Đổi Vật lý** khi dùng hết; xác minh `npm run typecheck && npm run build` 0 lỗi.
- **2026-12-14 (Giai đoạn 5 — Bước 5.1 – 5.2 hoàn tất)**: Tạo `public/manifest.webmanifest`, cấu hình meta iOS PWA + nút Fullscreen trên `TopNavBar`, xây dựng `MobileGamepadOverlay.tsx` (multi-touch D-pad & cụm kỹ năng) và `RotatePrompt.tsx` (nhắc xoay ngang Android/iOS), bổ sung `engine.dispose()` giải phóng mảng 600 frames/VFX chống rò rỉ RAM và **Auto-Pause** khi rời tab/blur (tạm dừng vật lý + BGM + xóa phím chống kẹt); xác minh `npm run typecheck && npm run build` 0 lỗi.
- **2026-12-14 (Giai đoạn 6 & 7 — Bước 6.1 – 7.2 & Deploy Production hoàn tất)**: Tạo D1 `chrono-lab-db` (`8a4683ad-4fe2-4f58-bbd2-a62481e189ae`, APAC), migrate 7 bảng thành công, deploy live lên **https://chrono-lab.dangtrung78.workers.dev**; kiểm toán bảo mật `server/index.ts` (PBKDF2 hằng thời gian, chống hack kỷ lục từng màn `MIN_LEVEL_TIME_SEC`, khóa `/api/admin/*` kiểm tra D1, bổ sung API Challenge Room & security headers); chạy QA tự động **7/7 PASS** và xác minh 0 lỗi TypeScript Frontend + Server + build production.
- **2026-12-14 (Giai đoạn 8 — Bước 8.1 hoàn tất)**: Viết `README.md` chuyên nghiệp (logo, link live `.workers.dev`, bảng STEM 3 Vùng đất, phím điều khiển, hướng dẫn cài đặt & deploy Cloudflare) và khởi tạo sạch Git repository trên nhánh `main` sẵn sàng push GitHub.
