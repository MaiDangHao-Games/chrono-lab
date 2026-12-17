/**
 * src/services/apiClient.ts
 * Lớp dịch vụ thống nhất cho Cổng Người chơi, Bảng Xếp Hạng, Challenge Room & Admin CMS.
 * - Khi chạy online (Cloudflare Workers `.workers.dev`): gọi trực tiếp `/api/*` lưu trên Cloudflare D1 thật.
 * - Khi chạy `npm run dev` trên `localhost`: tự động fallback sang localStorage để test offline mượt mà.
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

export interface LeaderboardEntry {
  player: string;
  stars: number;
  clonesUsed: number;
  bestTimeSec: number;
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

const TOKEN_KEY = 'chrono-lab-auth-token-v1';
const USERS_KEY = 'chrono-lab-users-db-v1';
const ROOMS_KEY = 'chrono-lab-challenge-rooms-v1';
const CMS_QUESTIONS_KEY = 'chrono-lab-cms-questions-v1';

interface StoredUser extends UserAccount {
  passwordHash: string;
}

function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

function isLocalhostEnv(): boolean {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Lỗi kết nối (${res.status})`);
  }
  return data;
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

function loadUsersDb(): StoredUser[] {
  const list = readJson<StoredUser[]>(USERS_KEY, []);
  if (list.length === 0) {
    const defaults: StoredUser[] = [
      {
        id: 'admin-root',
        username: 'admin',
        displayName: 'Giáo viên Admin',
        avatar: 'inventor',
        role: 'admin',
        banned: false,
        createdAt: '2026-12-01',
        passwordHash: '',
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
    ];
    writeJson(USERS_KEY, defaults);
    return defaults;
  }
  return list;
}

export const apiClient = {
  isLocalhost: isLocalhostEnv,

  clearToken(): void {
    setToken(null);
  },

  async register(
    usernameRaw: string,
    password: string,
    displayNameRaw: string,
    roleChoice: 'player' | 'admin' = 'player'
  ): Promise<UserAccount> {
    if (!isLocalhostEnv()) {
      const res = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: usernameRaw,
          password,
          displayName: displayNameRaw,
          role: roleChoice,
        }),
      });
      setToken(res.token);
      return { ...res.user, createdAt: new Date().toISOString().slice(0, 10) };
    }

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
      role: username === 'admin' ? 'admin' : roleChoice,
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
    if (!isLocalhostEnv()) {
      const res = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: usernameRaw, password }),
      });
      setToken(res.token);
      return { ...res.user, createdAt: new Date().toISOString().slice(0, 10) };
    }

    const username = usernameRaw.trim().toLowerCase();
    const users = loadUsersDb();
    const found = users.find((u) => u.username === username);
    if (!found) throw new Error('Tài khoản không tồn tại.');
    if (found.banned) throw new Error('Tài khoản này đã bị quản trị viên tạm khóa.');
    if (found.username === 'admin' && password === 'admin123') {
      const { passwordHash: _ignored, ...safe } = found;
      void _ignored;
      return safe;
    }
    const hash = await clientHashPassword(password);
    if (found.passwordHash !== hash) throw new Error('Mật khẩu không chính xác.');
    const { passwordHash: _ignored, ...safe } = found;
    void _ignored;
    return safe;
  },

  async updateAvatar(avatar: UserAccount['avatar']): Promise<void> {
    if (!isLocalhostEnv() && getToken()) {
      await apiFetch('/api/auth/avatar', {
        method: 'POST',
        body: JSON.stringify({ avatar }),
      }).catch(() => {});
    }
  },

  async fetchUserProgress(): Promise<{
    progress: { levelId: string; stars: number; bestTimeSec: number; minClones: number }[];
    history: RunHistoryItem[];
  } | null> {
    if (isLocalhostEnv() || !getToken()) return null;
    try {
      return await apiFetch('/api/progress');
    } catch {
      return null;
    }
  },

  async saveProgress(payload: {
    levelId: string;
    levelCode: string;
    levelName: string;
    zoneId: ZoneId;
    stars: number;
    timeSec: number;
    clonesUsed: number;
    coreWrongAttempts: number;
  }): Promise<void> {
    if (isLocalhostEnv() || !getToken()) return;
    await apiFetch('/api/progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => {});
  },

  async fetchLeaderboard(zone: 'all' | ZoneId): Promise<LeaderboardEntry[]> {
    if (!isLocalhostEnv()) {
      try {
        const res = await apiFetch<{ entries: LeaderboardEntry[] }>(
          `/api/leaderboard?zone=${encodeURIComponent(zone)}`
        );
        return res.entries ?? [];
      } catch {
        return [];
      }
    }
    return [];
  },

  // --- Challenge Rooms (Cloudflare D1 online / localStorage on localhost) ---
  async createChallengeRoom(host: UserAccount, levelId: string): Promise<ChallengeRoom> {
    if (!isLocalhostEnv()) {
      return await apiFetch<ChallengeRoom>('/api/challenges/create', {
        method: 'POST',
        body: JSON.stringify({
          levelId,
          displayName: host.displayName,
          userId: host.id,
        }),
      });
    }

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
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

  async joinChallengeRoom(codeRaw: string, user: UserAccount): Promise<ChallengeRoom> {
    const code = codeRaw.trim().toUpperCase();
    if (!isLocalhostEnv()) {
      return await apiFetch<ChallengeRoom>('/api/challenges/join', {
        method: 'POST',
        body: JSON.stringify({
          code,
          displayName: user.displayName,
          userId: user.id,
        }),
      });
    }

    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    const room = rooms[code];
    if (!room) throw new Error(`Không tìm thấy phòng thử thách mã "${code}".`);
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

  async getChallengeRoom(code: string): Promise<ChallengeRoom | null> {
    if (!isLocalhostEnv()) {
      try {
        return await apiFetch<ChallengeRoom>(`/api/challenges/${encodeURIComponent(code.toUpperCase())}`);
      } catch {
        return null;
      }
    }
    const rooms = readJson<Record<string, ChallengeRoom>>(ROOMS_KEY, {});
    return rooms[code.toUpperCase()] ?? null;
  },

  async submitChallengeResult(
    code: string,
    user: UserAccount,
    result: { timeSec: number; clonesUsed: number; stars: number }
  ): Promise<void> {
    if (!isLocalhostEnv()) {
      await apiFetch(`/api/challenges/${encodeURIComponent(code.toUpperCase())}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          userId: user.id,
          displayName: user.displayName,
          ...result,
        }),
      }).catch(() => {});
      return;
    }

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

  // --- Core Questions (Public Read + Admin Write) ---
  loadCustomQuestions(): ManagedCoreQuestion[] {
    return readJson<ManagedCoreQuestion[]>(CMS_QUESTIONS_KEY, []);
  },

  async fetchCustomQuestions(): Promise<ManagedCoreQuestion[]> {
    if (!isLocalhostEnv()) {
      try {
        const res = await apiFetch<{
          questions: {
            id: string;
            level_id: string;
            topic: 'mechanics' | 'optics' | 'math';
            prompt: string;
            formula_hint: string;
            options_json: string;
            correct_index: number;
            explanation: string;
          }[];
        }>('/api/questions');
        const mapped: ManagedCoreQuestion[] = (res.questions ?? []).map((q) => ({
          id: q.id,
          levelId: q.level_id,
          topic: q.topic,
          prompt: q.prompt,
          formulaHint: q.formula_hint,
          options: JSON.parse(q.options_json) as string[],
          correctIndex: q.correct_index,
          explanation: q.explanation,
        }));
        writeJson(CMS_QUESTIONS_KEY, mapped);
        return mapped;
      } catch {
        return readJson<ManagedCoreQuestion[]>(CMS_QUESTIONS_KEY, []);
      }
    }
    return readJson<ManagedCoreQuestion[]>(CMS_QUESTIONS_KEY, []);
  },

  async upsertCustomQuestionRemote(q: ManagedCoreQuestion): Promise<void> {
    if (!isLocalhostEnv() && getToken()) {
      await apiFetch('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify(q),
      }).catch(() => {});
    }
  },

  async deleteCustomQuestionRemote(id: string): Promise<void> {
    if (!isLocalhostEnv() && getToken()) {
      await apiFetch(`/api/admin/questions/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  },

  saveCustomQuestions(list: ManagedCoreQuestion[]): void {
    writeJson(CMS_QUESTIONS_KEY, list);
  },

  // --- Admin Users & Stats ---
  async fetchAdminUsers(): Promise<UserAccount[]> {
    if (!isLocalhostEnv() && getToken()) {
      try {
        const res = await apiFetch<{
          users: {
            id: string;
            username: string;
            display_name: string;
            avatar: UserAccount['avatar'];
            role: UserAccount['role'];
            banned: number;
            created_at: string;
          }[];
        }>('/api/admin/users');
        return (res.users ?? []).map((u) => ({
          id: u.id,
          username: u.username,
          displayName: u.display_name,
          avatar: u.avatar,
          role: u.role,
          banned: Boolean(u.banned),
          createdAt: u.created_at,
        }));
      } catch {
        return [];
      }
    }
    return loadUsersDb().map(({ passwordHash: _h, ...u }) => {
      void _h;
      return u;
    });
  },

  async toggleBanUser(userId: string): Promise<UserAccount[]> {
    if (!isLocalhostEnv() && getToken()) {
      await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/toggle-ban`, {
        method: 'POST',
      }).catch(() => {});
      return this.fetchAdminUsers();
    }
    const users = loadUsersDb().map((u) =>
      u.id === userId && u.role !== 'admin' ? { ...u, banned: !u.banned } : u
    );
    writeJson(USERS_KEY, users);
    return users.map(({ passwordHash: _h, ...u }) => {
      void _h;
      return u;
    });
  },

  async fetchAdminStats(): Promise<{ totalUsers: number; totalRuns: number } | null> {
    if (!isLocalhostEnv() && getToken()) {
      try {
        return await apiFetch<{ totalUsers: number; totalRuns: number }>('/api/admin/stats');
      } catch {
        return null;
      }
    }
    return null;
  },
};
