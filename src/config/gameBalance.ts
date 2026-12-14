/**
 * src/config/gameBalance.ts
 * Toàn bộ hằng số cân bằng vật lý, Time-Clone, Quang học và chấm điểm Sao của Chrono Lab.
 * Chỉ cần chỉnh tại file này để cân bằng toàn bộ game.
 */

export const GAME_BALANCE = {
  // Vòng lặp mô phỏng cố định 60Hz (đảm bảo đồng nhất trên màn 60Hz / 120Hz / 144Hz)
  FIXED_FPS: 60,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DELTA: 0.05, // Giới hạn dt tối đa 50ms chống nhảy bước khi chuyển tab

  // Kích thước nội bộ Canvas (tỷ lệ 16:9)
  VIEWPORT_WIDTH: 1280,
  VIEWPORT_HEIGHT: 720,

  // Thông số Nhân vật (Character Controller 2D)
  PLAYER_WIDTH: 36,
  PLAYER_HEIGHT: 54,
  PLAYER_MASS_KG: 50,
  MOVE_MAX_SPEED: 320, // px/s
  MOVE_ACCEL_GROUND: 2400, // px/s² ở ma sát tiêu chuẩn
  MOVE_ACCEL_AIR: 1550,
  MOVE_DECEL_GROUND: 2600,
  JUMP_SPEED: 575, // px/s (ở g = 9.8)
  JUMP_CUT_MULTIPLIER: 0.48, // Nhả phím nhảy sớm cắt vận tốc dọc để nhảy biến thiên
  MAX_FALL_SPEED: 880,

  // Cảm giác điều khiển Platformer hiện đại
  COYOTE_TIME_SEC: 0.1, // 100ms sau khi rời mép bục vẫn nhảy được
  JUMP_BUFFER_SEC: 0.1, // 100ms ghi nhận phím nhảy trước khi chạm đất
  WALL_SLIDE_MAX_SPEED: 145, // px/s khi bám tường
  WALL_JUMP_VX: 340,
  WALL_JUMP_VY: 540,

  // Quy luật Vật lý phòng (g & μ)
  GRAVITY_EARTH: 9.8, // m/s² chuẩn
  GRAVITY_MOON: 1.6, // m/s² Mặt Trăng (nhảy cao, rơi chậm)
  GRAVITY_INVERTED: -9.8, // m/s² Đảo ngược lên trần
  GRAVITY_PIXEL_SCALE: 138, // Quy đổi 1 m/s² sang px/s² (9.8 * 138 ≈ 1352 px/s²)

  FRICTION_NORMAL: 0.8, // Bề mặt tiêu chuẩn
  FRICTION_ICE: 0.05, // Mặt băng trơn — hộp & nhân vật trượt rất xa

  // Hộp khối lượng (Crates)
  CRATE_PUSH_SPEED_FACTOR: 0.65,
  CRATE_ICE_DRAG: 0.992, // Giảm tốc cực nhỏ trên băng μ = 0.05
  CRATE_NORMAL_DRAG: 0.82,

  // Cơ chế Time-Clone (Bản sao Thời gian 10 giây)
  CLONE_DURATION_SEC: 10,
  CLONE_MAX_FRAMES: 600, // 10s * 60fps
  CLONE_MASS_KG: 50,

  // Quang học & Laser
  LASER_MAX_BOUNCES: 6,
  LASER_MAX_LENGTH: 2200,
  MIRROR_INTERACT_RADIUS: 82, // Khoảng cách bấm E xoay gương

  // Trạm Lõi Thời Gian & Phạt nhiễu loạn
  INVERTED_CONTROLS_PENALTY_SEC: 8,

  // Smooth Camera Follow
  CAMERA_LERP: 0.12,
} as const;
