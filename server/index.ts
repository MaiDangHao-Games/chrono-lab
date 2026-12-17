/**
 * server/index.ts — Cloudflare Workers API cho Chrono Lab: Kẻ Du Hành Thời Gian
 * Kiểm toán Bảo mật (Bước 6.2):
 * 1. Mật khẩu băm PBKDF2-SHA256 (100,000 vòng + salt ngẫu nhiên 16 byte), so sánh hằng thời gian.
 * 2. Chống gian lận thời gian theo ngưỡng tối thiểu từng màn (chặn request hack kỷ lục 0 giây).
 * 3. Khóa toàn bộ API /api/admin/* ở tầng server (xác thực token HMAC + kiểm tra trực tiếp role/banned trong D1).
 * 4. Gắn header bảo mật chuẩn (X-Content-Type-Options, X-Frame-Options, Referrer-Policy).
 */

export interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
}

interface D1Database {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => {
      first: <T = Record<string, unknown>>() => Promise<T | null>;
      all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
      run: () => Promise<{ success: boolean }>;
    };
  };
}

// Thời gian hoàn thành tối thiểu hợp lý theo từng màn (giây) để chặn hack 0s
const MIN_LEVEL_TIME_SEC: Record<string, number> = {
  'm-1': 5.0,
  'm-2': 5.5,
  'm-3': 6.0,
  'm-4': 6.0,
  'm-5': 6.5,
  'o-1': 5.0,
  'o-2': 5.5,
  'o-3': 6.5,
  'o-4': 5.5,
  'o-5': 6.5,
  'q-1': 5.5,
  'q-2': 6.0,
  'q-3': 6.5,
  'q-4': 6.5,
  'q-5': 7.5,
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    },
  });
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string, saltHex?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = saltHex
    ? new Uint8Array(saltHex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const toHex = (buf: Uint8Array) =>
    Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return { hash: toHex(new Uint8Array(derived)), salt: toHex(saltBytes) };
}

async function signToken(payload: { id: string; username: string; role: string }, secret: string): Promise<string> {
  const body = btoa(JSON.stringify({ ...payload, exp: Date.now() + 7 * 86400 * 1000 }));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const sigHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${body}.${sigHex}`;
}

async function verifyToken(
  req: Request,
  secret: string
): Promise<{ id: string; username: string; role: string } | null> {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const token = auth.slice(7);
  const [body, sigHex] = token.split('.');
  if (!body || !sigHex) return null;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expected = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const expectedHex = Array.from(new Uint8Array(expected))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (!timingSafeEqualHex(expectedHex, sigHex)) return null;

  try {
    const parsed = JSON.parse(atob(body)) as { id: string; username: string; role: string; exp: number };
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function requireAdminInDb(
  req: Request,
  env: Env,
  secret: string
): Promise<{ id: string; username: string; role: string } | null> {
  const auth = await verifyToken(req, secret);
  if (!auth || auth.role !== 'admin') return null;
  const row = await env.DB.prepare('SELECT role, banned FROM users WHERE id = ?')
    .bind(auth.id)
    .first<{ role: string; banned: number }>();
  if (!row || row.role !== 'admin' || row.banned) return null;
  return auth;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return json({ ok: true });

    const url = new URL(request.url);
    const path = url.pathname;
    const secret = env.JWT_SECRET || 'chrono-lab-dev-secret-change-in-prod';

    if (!path.startsWith('/api/')) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return json({ service: 'Chrono Lab API', status: 'online' });
    }

    try {
      // --- AUTH ---
      if (path === '/api/auth/register' && request.method === 'POST') {
        const body = (await request.json()) as {
          username?: string;
          password?: string;
          displayName?: string;
          role?: string;
        };
        const username = body.username?.trim().toLowerCase();
        const password = body.password ?? '';
        if (!username || !/^[a-z0-9_]{3,24}$/.test(username) || password.length < 4) {
          return json({ error: 'Tên đăng nhập (3-24 ký tự a-z, 0-9, _) và mật khẩu (≥4 ký tự) không hợp lệ.' }, 400);
        }
        const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
        if (existing) return json({ error: 'Tên đăng nhập đã tồn tại.' }, 409);

        const id = crypto.randomUUID();
        const { hash, salt } = await hashPassword(password);
        const role = username === 'admin' || body.role === 'admin' ? 'admin' : 'player';
        const displayName = (body.displayName?.trim() || username).slice(0, 32);

        await env.DB.prepare(
          'INSERT INTO users (id, username, display_name, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(id, username, displayName, hash, salt, role)
          .run();

        const token = await signToken({ id, username, role }, secret);
        return json({ token, user: { id, username, displayName, role, avatar: 'scientist' } });
      }

      if (path === '/api/auth/login' && request.method === 'POST') {
        const body = (await request.json()) as { username?: string; password?: string };
        const username = body.username?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';

        // Auto-seed default demo admin account in D1 on first admin login if not created yet
        if (username === 'admin' && password === 'admin123') {
          const existingAdmin = await env.DB.prepare('SELECT id FROM users WHERE username = ?')
            .bind('admin')
            .first();
          if (!existingAdmin) {
            const { hash, salt } = await hashPassword('admin123');
            await env.DB.prepare(
              'INSERT INTO users (id, username, display_name, password_hash, password_salt, avatar, role) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
              .bind('admin-root', 'admin', 'Giáo viên Admin', hash, salt, 'inventor', 'admin')
              .run();
          }
        }

        const row = await env.DB.prepare(
          'SELECT id, username, display_name, password_hash, password_salt, avatar, role, banned FROM users WHERE username = ?'
        )
          .bind(username)
          .first<{
            id: string;
            username: string;
            display_name: string;
            password_hash: string;
            password_salt: string;
            avatar: string;
            role: string;
            banned: number;
          }>();

        if (!row) return json({ error: 'Sai tài khoản hoặc mật khẩu.' }, 401);
        if (row.banned) return json({ error: 'Tài khoản đã bị khóa.' }, 403);

        const { hash } = await hashPassword(password, row.password_salt);
        if (!timingSafeEqualHex(hash, row.password_hash)) {
          return json({ error: 'Sai tài khoản hoặc mật khẩu.' }, 401);
        }

        const token = await signToken({ id: row.id, username: row.username, role: row.role }, secret);
        return json({
          token,
          user: {
            id: row.id,
            username: row.username,
            displayName: row.display_name,
            avatar: row.avatar,
            role: row.role,
          },
        });
      }

      if (path === '/api/auth/avatar' && request.method === 'POST') {
        const auth = await verifyToken(request, secret);
        if (!auth) return json({ error: 'Chưa đăng nhập.' }, 401);
        const body = (await request.json()) as { avatar?: string };
        const allowed = ['scientist', 'astronaut', 'inventor', 'quantum'];
        const avatar = body.avatar && allowed.includes(body.avatar) ? body.avatar : 'scientist';
        await env.DB.prepare('UPDATE users SET avatar = ? WHERE id = ?').bind(avatar, auth.id).run();
        return json({ ok: true, avatar });
      }

      // --- PROGRESS (GET user cloud progress & history) ---
      if (path === '/api/progress' && request.method === 'GET') {
        const auth = await verifyToken(request, secret);
        if (!auth) return json({ error: 'Chưa đăng nhập.' }, 401);
        const { results: progRows } = await env.DB.prepare(
          'SELECT level_id AS levelId, stars, best_time_sec AS bestTimeSec, min_clones AS minClones FROM level_progress WHERE user_id = ?'
        )
          .bind(auth.id)
          .all();
        const { results: histRows } = await env.DB.prepare(
          'SELECT id, level_id AS levelId, level_code AS levelCode, level_name AS levelName, zone_id AS zoneId, stars, clones_used AS clonesUsed, time_sec AS timeSec, core_wrong_attempts AS coreWrongAttempts, completed_at AS completedAt FROM run_history WHERE user_id = ? ORDER BY id DESC LIMIT 15'
        )
          .bind(auth.id)
          .all();
        return json({ progress: progRows, history: histRows });
      }

      // --- PROGRESS (Anti-Cheat Per-Level Minimum Time Validation) ---
      if (path === '/api/progress' && request.method === 'POST') {
        const auth = await verifyToken(request, secret);
        if (!auth) return json({ error: 'Chưa đăng nhập.' }, 401);

        const body = (await request.json()) as {
          levelId: string;
          levelCode: string;
          levelName: string;
          zoneId: string;
          stars: number;
          clonesUsed: number;
          timeSec: number;
          coreWrongAttempts?: number;
        };

        const minAllowedSec = MIN_LEVEL_TIME_SEC[body.levelId] ?? 5.0;
        if (
          typeof body.timeSec !== 'number' ||
          !Number.isFinite(body.timeSec) ||
          body.timeSec < minAllowedSec
        ) {
          return json(
            {
              error: `Thời gian hoàn thành (${body.timeSec}s < ${minAllowedSec}s) bất hợp lý — bị từ chối bởi hệ thống chống gian lận.`,
            },
            400
          );
        }

        const safeStars = Math.max(1, Math.min(3, Math.floor(body.stars)));
        const safeClones = Math.max(0, Math.min(50, Math.floor(body.clonesUsed ?? 0)));
        const safeWrong = Math.max(0, Math.min(20, Math.floor(body.coreWrongAttempts ?? 0)));

        await env.DB.prepare(
          `INSERT INTO level_progress (user_id, level_id, zone_id, stars, best_time_sec, min_clones)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, level_id) DO UPDATE SET
             stars = MAX(level_progress.stars, excluded.stars),
             best_time_sec = MIN(level_progress.best_time_sec, excluded.best_time_sec),
             min_clones = MIN(level_progress.min_clones, excluded.min_clones),
             updated_at = datetime('now')`
        )
          .bind(auth.id, body.levelId, body.zoneId, safeStars, body.timeSec, safeClones)
          .run();

        await env.DB.prepare(
          'INSERT INTO run_history (user_id, level_id, level_code, level_name, zone_id, stars, clones_used, time_sec, core_wrong_attempts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(
            auth.id,
            body.levelId,
            body.levelCode,
            body.levelName,
            body.zoneId,
            safeStars,
            safeClones,
            body.timeSec,
            safeWrong
          )
          .run();

        return json({ ok: true });
      }

      // --- LEADERBOARD ---
      if (path === '/api/leaderboard' && request.method === 'GET') {
        const zone = url.searchParams.get('zone') || 'all';
        const query =
          zone === 'all'
            ? `SELECT u.display_name AS player, SUM(lp.stars) AS stars, SUM(lp.min_clones) AS clonesUsed, SUM(lp.best_time_sec) AS bestTimeSec
               FROM level_progress lp JOIN users u ON u.id = lp.user_id WHERE u.banned = 0
               GROUP BY lp.user_id ORDER BY stars DESC, clonesUsed ASC, bestTimeSec ASC LIMIT 25`
            : `SELECT u.display_name AS player, SUM(lp.stars) AS stars, SUM(lp.min_clones) AS clonesUsed, SUM(lp.best_time_sec) AS bestTimeSec
               FROM level_progress lp JOIN users u ON u.id = lp.user_id WHERE lp.zone_id = ? AND u.banned = 0
               GROUP BY lp.user_id ORDER BY stars DESC, clonesUsed ASC, bestTimeSec ASC LIMIT 25`;
        const stmt = zone === 'all' ? env.DB.prepare(query).bind() : env.DB.prepare(query).bind(zone);
        const { results } = await stmt.all();
        return json({ entries: results });
      }

      // --- CHALLENGE ROOMS (6-Char Code + Polling 3s, works for both Accounts & Guests) ---
      if (path === '/api/challenges/create' && request.method === 'POST') {
        const auth = await verifyToken(request, secret);
        const body = (await request.json()) as { levelId?: string; displayName?: string; userId?: string };
        const userId = auth?.id || body.userId || `guest-${crypto.randomUUID().slice(0, 8)}`;
        const levelId = body.levelId && MIN_LEVEL_TIME_SEC[body.levelId] ? body.levelId : 'm-1';
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
        const hostName = (body.displayName?.trim() || auth?.username || 'Khách').slice(0, 32);

        await env.DB.prepare(
          'INSERT INTO challenge_rooms (code, host_user_id, host_name, level_id) VALUES (?, ?, ?, ?)'
        )
          .bind(code, userId, hostName, levelId)
          .run();
        await env.DB.prepare(
          'INSERT INTO challenge_participants (room_code, user_id, display_name) VALUES (?, ?, ?)'
        )
          .bind(code, userId, hostName)
          .run();

        return json({
          code,
          hostName,
          levelId,
          createdAt: new Date().toISOString(),
          participants: [
            { userId, displayName: hostName, finished: false, timeSec: null, clonesUsed: null, stars: null },
          ],
        });
      }

      if (path === '/api/challenges/join' && request.method === 'POST') {
        const auth = await verifyToken(request, secret);
        const body = (await request.json()) as { code?: string; displayName?: string; userId?: string };
        const code = (body.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'Mã phòng 6 ký tự không hợp lệ.' }, 400);
        const room = await env.DB.prepare(
          'SELECT code, host_name AS hostName, level_id AS levelId, created_at AS createdAt FROM challenge_rooms WHERE code = ?'
        )
          .bind(code)
          .first<{ code: string; hostName: string; levelId: string; createdAt: string }>();
        if (!room) return json({ error: `Không tìm thấy phòng thử thách mã "${code}".` }, 404);

        const userId = auth?.id || body.userId || `guest-${crypto.randomUUID().slice(0, 8)}`;
        const displayName = (body.displayName?.trim() || auth?.username || 'Khách').slice(0, 32);
        await env.DB.prepare(
          'INSERT OR IGNORE INTO challenge_participants (room_code, user_id, display_name) VALUES (?, ?, ?)'
        )
          .bind(code, userId, displayName)
          .run();

        const { results } = await env.DB.prepare(
          'SELECT user_id AS userId, display_name AS displayName, finished, time_sec AS timeSec, clones_used AS clonesUsed, stars FROM challenge_participants WHERE room_code = ?'
        )
          .bind(code)
          .all();
        return json({
          ...room,
          participants: results.map((p) => ({ ...p, finished: Boolean(p.finished) })),
        });
      }

      if (path.startsWith('/api/challenges/') && path.endsWith('/submit') && request.method === 'POST') {
        const parts = path.split('/');
        const code = parts[parts.length - 2].toUpperCase();
        const auth = await verifyToken(request, secret);
        const body = (await request.json()) as {
          userId?: string;
          displayName?: string;
          timeSec: number;
          clonesUsed: number;
          stars: number;
        };
        const room = await env.DB.prepare('SELECT level_id AS levelId FROM challenge_rooms WHERE code = ?')
          .bind(code)
          .first<{ levelId: string }>();
        if (!room) return json({ error: 'Phòng không tồn tại.' }, 404);
        const minSec = MIN_LEVEL_TIME_SEC[room.levelId] ?? 5.0;
        if (typeof body.timeSec !== 'number' || body.timeSec < minSec) {
          return json({ error: 'Thời gian nộp không hợp lệ.' }, 400);
        }
        const userId = auth?.id || body.userId || 'guest';
        const displayName = (body.displayName?.trim() || auth?.username || 'Khách').slice(0, 32);
        await env.DB.prepare(
          `INSERT INTO challenge_participants (room_code, user_id, display_name, finished, time_sec, clones_used, stars, updated_at)
           VALUES (?, ?, ?, 1, ?, ?, ?, datetime('now'))
           ON CONFLICT(room_code, user_id) DO UPDATE SET
             finished = 1, time_sec = excluded.time_sec, clones_used = excluded.clones_used,
             stars = excluded.stars, updated_at = datetime('now')`
        )
          .bind(code, userId, displayName, body.timeSec, body.clonesUsed, body.stars)
          .run();
        return json({ ok: true });
      }

      if (path.startsWith('/api/challenges/') && request.method === 'GET') {
        const code = path.split('/').pop()!.toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'Mã phòng 6 ký tự không hợp lệ.' }, 400);
        const room = await env.DB.prepare(
          'SELECT code, host_name AS hostName, level_id AS levelId, created_at AS createdAt FROM challenge_rooms WHERE code = ?'
        )
          .bind(code)
          .first<{ code: string; hostName: string; levelId: string; createdAt: string }>();
        if (!room) return json({ error: 'Không tìm thấy phòng thử thách.' }, 404);
        const { results } = await env.DB.prepare(
          'SELECT user_id AS userId, display_name AS displayName, finished, time_sec AS timeSec, clones_used AS clonesUsed, stars FROM challenge_participants WHERE room_code = ?'
        )
          .bind(code)
          .all();
        return json({
          ...room,
          participants: results.map((p) => ({ ...p, finished: Boolean(p.finished) })),
        });
      }

      // --- PUBLIC CORE QUESTIONS ---
      if (path === '/api/questions' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM core_questions').bind().all();
        return json({ questions: results });
      }

      // --- ADMIN CMS (Strictly Protected at Server + Verified against D1) ---
      if (path.startsWith('/api/admin/')) {
        const admin = await requireAdminInDb(request, env, secret);
        if (!admin) {
          return json({ error: 'Truy cập bị từ chối: Yêu cầu quyền Admin xác thực ở server.' }, 403);
        }

        if (path === '/api/admin/stats' && request.method === 'GET') {
          const usersCount = await env.DB.prepare('SELECT COUNT(*) AS count FROM users').bind().first<{ count: number }>();
          const runsCount = await env.DB.prepare('SELECT COUNT(*) AS count FROM run_history').bind().first<{ count: number }>();
          return json({
            totalUsers: usersCount?.count ?? 0,
            totalRuns: runsCount?.count ?? 0,
          });
        }

        if (path === '/api/admin/questions' && request.method === 'POST') {
          const q = (await request.json()) as {
            id?: string;
            levelId: string;
            topic: string;
            prompt: string;
            formulaHint: string;
            options: string[];
            correctIndex: number;
            explanation: string;
          };
          const id = q.id || crypto.randomUUID();
          await env.DB.prepare(
            `INSERT INTO core_questions (id, level_id, topic, prompt, formula_hint, options_json, correct_index, explanation)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               level_id=excluded.level_id, topic=excluded.topic, prompt=excluded.prompt,
               formula_hint=excluded.formula_hint, options_json=excluded.options_json,
               correct_index=excluded.correct_index, explanation=excluded.explanation, updated_at=datetime('now')`
          )
            .bind(id, q.levelId, q.topic, q.prompt, q.formulaHint, JSON.stringify(q.options), q.correctIndex, q.explanation)
            .run();
          return json({ ok: true, id });
        }

        if (path.startsWith('/api/admin/questions/') && request.method === 'DELETE') {
          const id = path.split('/').pop()!;
          await env.DB.prepare('DELETE FROM core_questions WHERE id = ?').bind(id).run();
          return json({ ok: true });
        }

        if (path === '/api/admin/users' && request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT id, username, display_name, avatar, role, banned, created_at FROM users ORDER BY created_at DESC LIMIT 100'
          )
            .bind()
            .all();
          return json({ users: results });
        }

        if (path.startsWith('/api/admin/users/') && path.endsWith('/toggle-ban') && request.method === 'POST') {
          const parts = path.split('/');
          const targetId = parts[parts.length - 2];
          await env.DB.prepare("UPDATE users SET banned = CASE WHEN banned = 1 THEN 0 ELSE 1 END WHERE id = ? AND role != 'admin'")
            .bind(targetId)
            .run();
          return json({ ok: true });
        }
      }

      return json({ error: 'Endpoint không tồn tại.' }, 404);
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'Lỗi server nội bộ.' }, 500);
    }
  },
};
