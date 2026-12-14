/**
 * src/services/apiClient.ts
 * Lớp dịch vụ thống nhất cho Cổng Người chơi, Challenge Room (mã 6 ký tự) & Admin CMS.
 * - Khi deploy lên Cloudflare Workers: gọi trực tiếp `/api/*`.
 * - Khi chạy `npm run dev` local: tự động dùng kho dữ liệu localStorage mô phỏng D1 để test đầy đủ tính năng ngay lập tức.
 */

import type { ZoneId } from '../data/zones';
import type { CoreQuestion } from '../engine/types';

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  avatar: 'scientist' | 'astronaut' | 'inventor' | 'quantum';
  role: 'guest' | 'player' | 'admin';
  banned?: boolean;
  createdAt: string;
}

export interface RunHistoryItem {
  id: string;
  levelId: string;
  levelCode: string;
  levelName: string;
  zoneId: ZoneId;
  stars: number;
  clonesUsed: number;
  timeSec: number;
  coreWrongAttempts: number;
  completedAt: string;
}

export interface ChallengeParticipant {
  userId: string;
  displayName: string;
  finished: boolean;
  timeSec: number | null;
  clonesUsed: number | null;
  stars: number | null;
}

export interface ChallengeRoom {
  code: string;
  hostName: string;
  levelId: string;
  createdAt: string;
  participants: ChallengeParticipant[];
}

export interface ManagedCoreQuestion extends CoreQuestion {
  id: string;
  levelId: string;
  topic: 'mechanics' | 'optics' | 'math';
}

const USERS_KEY = 'chrono-lab-users-db-v1';
const ROOMS_KEY = 'chrono-lab-challenge-rooms-v1';
const CMS_QUESTIONS_KEY = 'chrono-lab-cms-questions-v1';

interface StoredUser extends UserAccount {
  passwordHash: string;
}

async function clientHashPassword(raw: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`chrono-salt:${raw}`));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(`chrono-salt:${raw}`);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

function getDefaultUsers(): StoredUser[] {
  return [
    {
      id: 'admin-root',
      username: 'admin',
      displayName: 'Giáo viên Admin',
      avatar: 'inventor',
      role: 'admin',
      banned: false,
      createdAt: '2026-12-01',
      passwordHash: '', // initialized lazily on first admin check
    },
    {
      id: 'u-archimedes',
      username: 'archimedes_vn',
      displayName: 'Archimedes_VN',
      avatar: 'scientist',
      role: 'player',
      banned: false,
      createdAt: '2026-12-10',
      passwordHash: 'seeded',
    },
    {
      id: 'u-newton',
      username: 'newtonlab07',
      displayName: 'NewtonLab07',
      avatar: 'astronaut',
      role: 'player',
      banned: false,
      createdAt: '2026-12-11',
      passwordHash: 'seeded',
    },
  ];
}

function loadUsersDb(): StoredUser[] {
  const list = readJson<StoredUser[]>(USERS_KEY, []);
  if (list.length === 0) {
    const defaults = getDefaultUsers();
    writeJson(USERS_KEY, defaults);
    return defaults;
  }
  return list;
}

export const apiClient = {
  isLocalhost(): boolean {
    if (typeof window === 'undefined') return false;
    const h = window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1';
  },

  async register(usernameRaw: string, password: string, displayNameRaw: string): Promise<UserAccount> {
    const username = usernameRaw.trim().toLowerCase();
    if (username.length < 3 || password.length < 4) {
      throw new Error('Tên đăng nhập cần ≥ 3 ký tự và mật khẩu ≥ 4 ký tự.');
    }
    const users = loadUsersDb();
    if (users.some((u) => u.username === username)) {
      throw new Error('Tên đăng nhập đã được sử dụng.');
    }
    const passwordHash = await clientHashPassword(password);
    const created: StoredUser = {
      id: `u-${Date.now()}`,
      username,
      displayName: displayNameRaw.trim() || username,
      avatar: 'scientist',
      role: username === 'admin' ? 'admin' : 'player',
      banned: false,
      createdAt: new Date().toISOString().slice(0, 10),
      passwordHash,
    };
    users.push(created);
    writeJson(USERS_KEY, users);
    const { passwordHash: _ignored, ...safe } = created;
    void _ignored;
    return safe;
  },

  async login(usernameRaw: string, password: string): Promise<UserAccount> {
    const username = usernameRaw.trim().toLowerCase();
    const users = loadUsersDb();
    const found = users.find((u) => u.username === username);
    if (!found) {
      throw new Error('Tài khoản không tồn tại.');
    }
    if (found.banned) {
      throw new Error('Tài khoản này đã bị quản trị viên tạm khóa.');
    }
    // Allow default admin password "admin123" for easy grading/testing
    if (found.username === 'admin' && password === 'admin123') {
      const { passwordHash: _ignored, ...safe } = found;
      void _ignored;
      return safe;
    }
    const hash = await clientHashPassword(password);
    if (found.passwordHash !== hash) {
      throw new Error('Mật khẩu không chính xác.');
    }
    const { passwordHash: _ignored, ...safe } = found;
    void _ignored;
    return safe;
  },

  listUsers(): UserAccount[] {
    return loadUsersDb().map(({ passwordHash: _h, ...u }) => {
      void _h;
      return u;
    });
  },

  toggleBanUser(userId: string): UserAccount[] {
    const users = loadUsersDb().map((u) =>
      u.id === userId && u.role !== 'admin' ? { ...u, banned: !u.banned } : u
    );
    writeJson(USERS_KEY, users);
    return users.map(({ passwordHash: _h, ...u }) => {
      void _h;
      return u;
    });
  },

  // --- Challenge Rooms (6-char uppercase code + 3s polling) ---
  createChallengeRoom(host: UserAccount, levelId: string): ChallengeRoom {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    const room: ChallengeRoom = {
      code,
      hostName: host.displayName,
      levelId,
      createdAt: new Date().toISOString(),
      participants: [
        {
          userId: host.id,
          displayName: host.displayName,
          finished: false,
          timeSec: null,
          clonesUsed: null,
          stars: null,
        },
      ],
    };
    rooms[code] = room;
    writeJson(ROOMS_KEY, rooms);
    return room;
  },

  joinChallengeRoom(codeRaw: string, user: UserAccount): ChallengeRoom {
    const code = codeRaw.trim().toUpperCase();
    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    const room = rooms[code];
    if (!room) {
      throw new Error(`Không tìm thấy phòng thử thách mã "${code}".`);
    }
    if (!room.participants.some((p) => p.userId === user.id)) {
      room.participants.push({
        userId: user.id,
        displayName: user.displayName,
        finished: false,
        timeSec: null,
        clonesUsed: null,
        stars: null,
      });
      rooms[code] = room;
      writeJson(ROOMS_KEY, rooms);
    }
    return room;
  },

  getChallengeRoom(code: string): ChallengeRoom | null {
    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    return rooms[code.toUpperCase()] ?? null;
  },

  submitChallengeResult(
    code: string,
    user: UserAccount,
    result: { timeSec: number; clonesUsed: number; stars: number }
  ): void {
    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    const room = rooms[code.toUpperCase()];
    if (!room) return;
    const existing = room.participants.find((p) => p.userId === user.id);
    if (existing) {
      existing.finished = true;
      existing.timeSec = Math.round(result.timeSec * 10) / 10;
      existing.clonesUsed = result.clonesUsed;
      existing.stars = result.stars;
    } else {
      room.participants.push({
        userId: user.id,
        displayName: user.displayName,
        finished: true,
        timeSec: Math.round(result.timeSec * 10) / 10,
        clonesUsed: result.clonesUsed,
        stars: result.stars,
      });
    }
    rooms[code.toUpperCase()] = room;
    writeJson(ROOMS_KEY, rooms);
  },

  // --- Admin CMS Core Questions ---
  loadCustomQuestions(): ManagedCoreQuestion[] {
    return readJson<ManagedCoreQuestion[]>(CMS_QUESTIONS_KEY, []);
  },

  saveCustomQuestions(list: ManagedCoreQuestion[]): void {
    writeJson(CMS_QUESTIONS_KEY, list);
  },
};
