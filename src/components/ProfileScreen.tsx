import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  LogIn,
  LogOut,
  Shield,
  UserPlus,
} from 'lucide-react';
import { ZONES } from '../data/zones';
import type { CharacterSkin } from '../engine/spriteManager';
import { apiClient, type UserAccount } from '../services/apiClient';
import { useAppStore } from '../store/useAppStore';
import { ChibiHero } from './cartoon/ChibiHero';
import { StarRating } from './cartoon/StarRating';

const CHARACTER_CHOICES: {
  skin: CharacterSkin;
  avatarId: UserAccount['avatar'];
  label: string;
}[] = [
  { skin: 'Mask Dude', avatarId: 'scientist', label: 'Mask Dude' },
  { skin: 'Virtual Guy', avatarId: 'astronaut', label: 'Virtual Guy' },
  { skin: 'Ninja Frog', avatarId: 'inventor', label: 'Ninja Frog' },
  { skin: 'Pink Man', avatarId: 'quantum', label: 'Pink Man' },
];

export function ProfileScreen() {
  const user = useAppStore((s) => s.user);
  const characterSkin = useAppStore((s) => s.settings.characterSkin);
  const levelProgress = useAppStore((s) => s.levelProgress);
  const runHistory = useAppStore((s) => s.runHistory);
  const setUser = useAppStore((s) => s.setUser);
  const logoutToGuest = useAppStore((s) => s.logoutToGuest);
  const updateAvatar = useAppStore((s) => s.updateAvatar);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const setScreen = useAppStore((s) => s.setScreen);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalStars = Object.values(levelProgress).reduce((sum, p) => sum + p.stars, 0);
  const totalLevels = ZONES.reduce((sum, z) => sum + z.levels.length, 0);
  const maxStars = totalLevels * 3;
  const completedCount = Object.keys(levelProgress).length;

  const zoneStars = (zoneId: string) => {
    const zone = ZONES.find((z) => z.id === zoneId);
    if (!zone) return 0;
    return zone.levels.reduce((sum, l) => sum + (levelProgress[l.id]?.stars ?? 0), 0);
  };

  // Achievement Badges
  const badges = [
    {
      id: 'gravity-master',
      title: 'Bậc Thầy Trọng Lực',
      desc: 'Hoàn thành Màn 1-2 hoặc 3-1',
      unlocked: Boolean(levelProgress['m-2'] || levelProgress['q-1']),
    },
    {
      id: 'one-clone',
      title: 'Giải Đố 1 Bản Sao',
      desc: 'Vượt bất kỳ màn nào với ≤ 1 lượt Bản sao',
      unlocked: runHistory.some((r) => r.clonesUsed <= 1),
    },
    {
      id: 'optics-ace',
      title: 'Nhà Quang Học',
      desc: 'Đạt ít nhất 3 Sao ở Khu 2 (Quang Học)',
      unlocked: zoneStars('optics') >= 3,
    },
    {
      id: 'three-star-hero',
      title: 'Thủ Khoa Thời Gian',
      desc: 'Đạt trọn 3 Sao ở một màn bất kỳ',
      unlocked: Object.values(levelProgress).some((p) => p.stars === 3),
    },
  ];

  // Daily Quests
  const dailyQuests = [
    {
      id: 'dq-1',
      title: 'Ôn tập Cơ học: Hoàn thành 1 màn Khu 1',
      done: runHistory.some((r) => r.zoneId === 'mechanics'),
    },
    {
      id: 'dq-2',
      title: 'Thử thách Quang học / Lượng tử: Vượt 1 màn Khu 2 hoặc 3',
      done: runHistory.some((r) => r.zoneId === 'optics' || r.zoneId === 'quantum'),
    },
    {
      id: 'dq-3',
      title: 'Tối ưu Thời gian: Đạt 3 Sao ở bất kỳ màn nào',
      done: runHistory.some((r) => r.stars === 3),
    },
  ];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const account =
        authMode === 'login'
          ? await apiClient.login(username, password)
          : await apiClient.register(username, password, displayName);
      setUser(account);
      setUsername('');
      setPassword('');
      setDisplayName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Profile Summary + Auth Panel */}
      <div className="settings-grid">
        <section className="cartoon-card" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #fef9c3 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 20,
                    border: '3.5px solid var(--ink)',
                    background: '#e0f2fe',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 4px 0 var(--ink)',
                    overflow: 'hidden',
                  }}
                >
                  <ChibiHero size={56} />
                </div>
                <div>
                  <span className="sticker-badge">
                    {user.role === 'admin'
                      ? '👑 GIÁO VIÊN / ADMIN'
                      : user.role === 'guest'
                      ? '🎒 CHẾ ĐỘ CHƠI THỬ (GUEST)'
                      : '🎓 TÀI KHOẢN HỌC SINH'}
                  </span>
                  <h1 style={{ fontSize: '1.5rem', marginTop: 4 }}>{user.displayName}</h1>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                    @{user.username} · {totalStars}/{maxStars} Sao · {completedCount}/{totalLevels} Màn
                  </div>
                </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              {user.role === 'admin' && (
                <button
                  type="button"
                  className="game-btn game-btn-violet game-btn-sm"
                  onClick={() => setScreen('admin')}
                >
                  <Shield size={15} /> Mở Admin CMS
                </button>
              )}
              {user.role !== 'guest' && (
                <button
                  type="button"
                  className="game-btn game-btn-coral game-btn-sm"
                  onClick={logoutToGuest}
                >
                  <LogOut size={15} /> Đăng xuất
                </button>
              )}
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div className="control-label" style={{ marginBottom: 8 }}>
              CHỌN NHÂN VẬT &amp; AVATAR
            </div>
            <div className="segmented-row">
              {CHARACTER_CHOICES.map((ch) => {
                const selected = characterSkin === ch.skin;
                const previewUrl = encodeURI(`/Free/Main Characters/${ch.skin}/Jump (32x32).png`);
                return (
                  <button
                    key={ch.skin}
                    type="button"
                    className={`game-btn game-btn-sm ${
                      selected ? 'game-btn-gold' : 'game-btn-cream'
                    }`}
                    onClick={() => {
                      updateSettings({ characterSkin: ch.skin });
                      updateAvatar(ch.avatarId);
                    }}
                  >
                    <img
                      src={previewUrl}
                      alt={ch.label}
                      width={24}
                      height={24}
                      style={{ imageRendering: 'pixelated', display: 'block' }}
                    />
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginTop: 18,
            }}
          >
            {ZONES.map((z) => (
              <div
                key={z.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 16,
                  background: '#ffffff',
                  border: '2.5px solid var(--ink)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
                  KHU {z.order}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: z.accent }}>
                  ★ {zoneStars(z.id)} / {z.levels.length * 3}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Register / Login Box */}
        <section className="cartoon-card">
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <button
              type="button"
              className={`game-btn game-btn-sm ${authMode === 'login' ? 'game-btn-sky' : 'game-btn-cream'}`}
              onClick={() => {
                setAuthMode('login');
                setErrorMsg(null);
              }}
            >
              <LogIn size={15} /> Đăng nhập
            </button>
            <button
              type="button"
              className={`game-btn game-btn-sm ${authMode === 'register' ? 'game-btn-green' : 'game-btn-cream'}`}
              onClick={() => {
                setAuthMode('register');
                setErrorMsg(null);
              }}
            >
              <UserPlus size={15} /> Đăng ký mới
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="text"
              placeholder="Tên đăng nhập (VD: admin hoặc student01)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={{
                padding: '10px 14px',
                borderRadius: 14,
                border: '3px solid var(--ink)',
                fontWeight: 700,
                fontSize: '0.92rem',
              }}
            />
            {authMode === 'register' && (
              <input
                type="text"
                placeholder="Tên hiển thị (VD: Nhà Khoa Học Tí Hon)"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: 14,
                  border: '3px solid var(--ink)',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                }}
              />
            )}
            <input
              type="password"
              placeholder="Mật khẩu (Admin demo: admin / admin123)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                padding: '10px 14px',
                borderRadius: 14,
                border: '3px solid var(--ink)',
                fontWeight: 700,
                fontSize: '0.92rem',
              }}
            />

            {errorMsg && (
              <div style={{ color: '#be123c', fontWeight: 800, fontSize: '0.84rem' }}>{errorMsg}</div>
            )}

            <button type="submit" className="game-btn game-btn-gold game-btn-sm">
              {authMode === 'login' ? 'Đăng Nhập Tài Khoản' : 'Tạo Tài Khoản & Lưu Tiến Độ'}
            </button>
          </form>
        </section>
      </div>

      {/* Achievements & Daily Quests */}
      <div className="settings-grid">
        <section className="cartoon-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={20} color="#d97706" /> Huy Hiệu Thành Tựu
          </h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {badges.map((b) => (
              <div
                key={b.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 16,
                  border: '2.5px solid var(--ink)',
                  background: b.unlocked ? '#fef9c3' : '#f1f5f9',
                  opacity: b.unlocked ? 1 : 0.65,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800 }}>{b.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>{b.desc}</div>
                </div>
                <span className="sticker-badge" style={{ background: b.unlocked ? '#bbf7d0' : '#e2e8f0' }}>
                  {b.unlocked ? 'Đã đạt!' : 'Chưa mở'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="cartoon-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={20} color="#e11d48" /> Nhiệm Vụ Ngày (Daily Quests)
          </h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {dailyQuests.map((q) => (
              <div
                key={q.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 16,
                  border: '2.5px solid var(--ink)',
                  background: q.done ? '#dcfce7' : '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>{q.title}</span>
                {q.done ? (
                  <CheckCircle2 size={20} color="#15803d" />
                ) : (
                  <span className="sticker-badge">Đang mở</span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Last 15 Completed Runs History */}
      <section className="cartoon-card">
        <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>
          Lịch Sử 15 Lần Hoàn Thành Màn Gần Nhất
        </h2>
        {runHistory.length === 0 ? (
          <p style={{ color: 'var(--ink-soft)', fontWeight: 700 }}>
            Bạn chưa hoàn thành màn nào — hãy vào Bản đồ Thế giới để ghi danh thành tích đầu tiên!
          </p>
        ) : (
          <div className="table-wrap">
            <table className="rank-table">
              <thead>
                <tr>
                  <th>Màn</th>
                  <th>Tên Màn</th>
                  <th>Sao</th>
                  <th>Bản Sao</th>
                  <th>Thời Gian</th>
                  <th>Lúc</th>
                </tr>
              </thead>
              <tbody>
                {runHistory.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{item.levelCode}</td>
                    <td style={{ fontWeight: 800 }}>{item.levelName}</td>
                    <td>
                      <StarRating earned={item.stars} size={18} />
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      <Copy size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {item.clonesUsed}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {item.timeSec.toFixed(1)}s
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                      {item.completedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
