import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Copy,
  Play,
  PlusCircle,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { ZONES, type ZoneId } from '../data/zones';
import { apiClient, type ChallengeRoom } from '../services/apiClient';
import { useAppStore } from '../store/useAppStore';
import { StarRating } from './cartoon/StarRating';

interface RankEntry {
  player: string;
  zone: ZoneId | 'all';
  stars: number;
  clonesUsed: number;
  bestTimeSec: number;
  isCurrentUser?: boolean;
}

const SEED_RANKS: RankEntry[] = [
  { player: 'Archimedes_VN', zone: 'mechanics', stars: 9, clonesUsed: 4, bestTimeSec: 118.4 },
  { player: 'NewtonLab07', zone: 'mechanics', stars: 8, clonesUsed: 5, bestTimeSec: 126.2 },
  { player: 'PrismRunner', zone: 'optics', stars: 8, clonesUsed: 5, bestTimeSec: 141.9 },
  { player: 'QuantumCat', zone: 'quantum', stars: 9, clonesUsed: 5, bestTimeSec: 158.0 },
];

export function LeaderboardScreen() {
  const user = useAppStore((s) => s.user);
  const levelProgress = useAppStore((s) => s.levelProgress);
  const openLevel = useAppStore((s) => s.openLevel);

  const [tab, setTab] = useState<'rank' | 'challenge'>('rank');
  const [filter, setFilter] = useState<'all' | ZoneId>('all');

  // Challenge Room state
  const [selectedLevelId, setSelectedLevelId] = useState('m-1');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [activeRoom, setActiveRoom] = useState<ChallengeRoom | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [cloudRanks, setCloudRanks] = useState<RankEntry[]>([]);

  const isLocalhost = apiClient.isLocalhost();

  // Fetch real Cloudflare D1 Leaderboard when online
  useEffect(() => {
    if (isLocalhost) return;
    let alive = true;
    void apiClient.fetchLeaderboard(filter).then((entries) => {
      if (!alive) return;
      setCloudRanks(
        entries.map((e) => ({
          player: e.player,
          zone: filter,
          stars: Number(e.stars),
          clonesUsed: Number(e.clonesUsed),
          bestTimeSec: Number(e.bestTimeSec),
        }))
      );
    });
    return () => {
      alive = false;
    };
  }, [filter, isLocalhost]);

  // Polling 3s for Challenge Room status (cleaned up strictly on unmount/room change)
  useEffect(() => {
    if (!activeRoom) return;
    const code = activeRoom.code;
    const intervalId = window.setInterval(() => {
      void apiClient.getChallengeRoom(code).then((updated) => {
        if (updated) setActiveRoom({ ...updated });
      });
    }, 3000);
    return () => window.clearInterval(intervalId);
  }, [activeRoom?.code]);

  // Compute current player's live stats for Leaderboard
  const myZoneEntries = Object.entries(levelProgress).filter(([lvlId]) => {
    if (filter === 'all') return true;
    const zone = ZONES.find((z) => z.id === filter);
    return zone?.levels.some((l) => l.id === lvlId) ?? false;
  });

  const myStars = myZoneEntries.reduce((s, [, p]) => s + p.stars, 0);
  const myClones = myZoneEntries.reduce((s, [, p]) => s + p.minClones, 0);
  const myTime = myZoneEntries.reduce((s, [, p]) => s + p.bestTimeSec, 0);

  const combinedRows: RankEntry[] = (
    !isLocalhost && cloudRanks.length > 0
      ? cloudRanks
      : [
          ...SEED_RANKS.filter((r) => filter === 'all' || r.zone === filter),
          ...(myStars > 0
            ? [
                {
                  player: `${user.displayName} (Bạn)`,
                  zone: filter,
                  stars: myStars,
                  clonesUsed: myClones,
                  bestTimeSec: Math.round(myTime * 10) / 10,
                  isCurrentUser: true,
                },
              ]
            : []),
        ]
  ).sort((a, b) => {
    if (b.stars !== a.stars) return b.stars - a.stars;
    if (a.clonesUsed !== b.clonesUsed) return a.clonesUsed - b.clonesUsed;
    return a.bestTimeSec - b.bestTimeSec;
  });

  const handleCreateRoom = async () => {
    setRoomError(null);
    try {
      const room = await apiClient.createChallengeRoom(user, selectedLevelId);
      setActiveRoom(room);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Không thể tạo phòng.');
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoomError(null);
    try {
      const room = await apiClient.joinChallengeRoom(joinCodeInput, user);
      setActiveRoom(room);
      setJoinCodeInput('');
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Không thể vào phòng.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        className="cartoon-card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <span className="sticker-badge">
            <Trophy size={14} /> THI ĐUA TỐC ĐỘ &amp; BẠN BÈ
          </span>
          <h1 style={{ fontSize: '1.75rem', marginTop: 8 }}>
            Bảng Xếp Hạng &amp; Phòng Thử Thách
          </h1>
          <p style={{ color: 'var(--ink-soft)', fontWeight: 700, marginTop: 2 }}>
            Xếp hạng theo Tổng Sao → Ít lượt Bản sao nhất → Thời gian nhanh nhất!
          </p>
        </div>

        <div className="segmented-row">
          <button
            type="button"
            className={`game-btn game-btn-sm ${tab === 'rank' ? 'game-btn-gold' : 'game-btn-cream'}`}
            onClick={() => setTab('rank')}
          >
            <Trophy size={15} /> Bảng Xếp Hạng
          </button>
          <button
            type="button"
            className={`game-btn game-btn-sm ${tab === 'challenge' ? 'game-btn-violet' : 'game-btn-cream'}`}
            onClick={() => setTab('challenge')}
          >
            <Users size={15} /> Phòng Thử Thách (Mã 6 ký tự)
          </button>
        </div>
      </div>

      {tab === 'rank' ? (
        <div className="cartoon-card">
          <div className="segmented-row" style={{ marginBottom: 16 }}>
            {[
              { id: 'all', label: 'Tất cả Vùng đất' },
              { id: 'mechanics', label: 'Vùng 1 · Cơ Học' },
              { id: 'optics', label: 'Vùng 2 · Quang Học' },
              { id: 'quantum', label: 'Vùng 3 · Lượng Tử' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`game-btn game-btn-sm ${filter === item.id ? 'game-btn-sky' : 'game-btn-cream'}`}
                onClick={() => setFilter(item.id as 'all' | ZoneId)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table className="rank-table">
              <thead>
                <tr>
                  <th>Hạng</th>
                  <th>Nhà Khoa Học</th>
                  <th>Tổng Sao</th>
                  <th>Bản Sao</th>
                  <th>Thời Gian</th>
                </tr>
              </thead>
              <tbody>
                {combinedRows.map((row, idx) => (
                  <tr
                    key={row.player}
                    style={{
                      background: row.isCurrentUser ? '#fef9c3' : '#ffffff',
                    }}
                  >
                    <td style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem' }}>
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                    </td>
                    <td style={{ fontWeight: 800 }}>{row.player}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <StarRating earned={Math.min(3, row.stars)} size={18} />
                        <strong>{row.stars}</strong>
                      </div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      <Copy size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      {row.clonesUsed}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      <Clock size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      {row.bestTimeSec.toFixed(1)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {isLocalhost && (
            <div
              className="cartoon-card"
              style={{
                padding: '12px 16px',
                background: '#fef3c7',
                borderColor: '#d97706',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontWeight: 800,
                color: '#92400e',
              }}
            >
              <AlertTriangle size={20} />
              <span>
                Đang chạy trên <code>localhost</code>: Phòng Thử Thách lưu cục bộ trên máy này (bạn
                có thể mở 2 tab cùng trình duyệt để test). Để thi đua online với bạn bè khác máy,
                hãy dùng bản deploy <code>.workers.dev</code> ở Giai đoạn 6!
              </span>
            </div>
          )}

          <div className="settings-grid">
            {/* Create Room */}
            <section className="cartoon-card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Tạo Phòng Thử Thách Mới</h2>
              <div className="control-group">
                <label htmlFor="challenge-level" className="control-label">
                  CHỌN MÀN THI ĐẤU
                </label>
                <select
                  id="challenge-level"
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 14,
                    border: '3px solid var(--ink)',
                    fontWeight: 700,
                    background: '#ffffff',
                  }}
                >
                  {ZONES.flatMap((z) =>
                    z.levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        Màn {l.code} — {l.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="button"
                className="game-btn game-btn-green game-btn-sm"
                onClick={handleCreateRoom}
              >
                <PlusCircle size={16} /> Tạo Phòng &amp; Sinh Mã 6 Ký Tự
              </button>
            </section>

            {/* Join Room */}
            <section className="cartoon-card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Tham Gia Bằng Mã Phòng</h2>
              <form onSubmit={handleJoinRoom} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Nhập mã 6 ký tự (VD: LAB7K9)"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  required
                  style={{
                    padding: '10px 14px',
                    borderRadius: 14,
                    border: '3px solid var(--ink)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: '1rem',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                  }}
                />
                {roomError && (
                  <div style={{ color: '#be123c', fontWeight: 800, fontSize: '0.84rem' }}>{roomError}</div>
                )}
                <button type="submit" className="game-btn game-btn-sky game-btn-sm">
                  <Users size={15} /> Vào Phòng Thử Thách
                </button>
              </form>
            </section>
          </div>

          {/* Active Room Dashboard */}
          {activeRoom && (
            <section className="cartoon-card" style={{ background: 'linear-gradient(180deg, #faf5ff 0%, #ffffff 100%)' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 14,
                }}
              >
                <div>
                  <span className="sticker-badge" style={{ background: '#e9d5ff' }}>
                    <RefreshCw size={12} /> TỰ ĐỘNG CẬP NHẬT MỖI 3 GIÂY
                  </span>
                  <h2 style={{ fontSize: '1.45rem', marginTop: 6 }}>
                    Phòng <span style={{ fontFamily: 'var(--font-mono)', color: '#7e22ce' }}>{activeRoom.code}</span> · Chủ phòng: {activeRoom.hostName}
                  </h2>
                </div>

                <button
                  type="button"
                  className="game-btn game-btn-green"
                  onClick={() => openLevel(activeRoom.levelId, activeRoom.code)}
                >
                  <Play size={17} fill="#ffffff" /> Bắt Đầu Thi Đấu Màn {activeRoom.levelId.toUpperCase()}!
                </button>
              </div>

              <div className="table-wrap">
                <table className="rank-table">
                  <thead>
                    <tr>
                      <th>Người Chơi</th>
                      <th>Trạng Thái</th>
                      <th>Sao</th>
                      <th>Bản Sao</th>
                      <th>Thời Gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...activeRoom.participants]
                      .sort((a, b) => {
                        if (a.finished !== b.finished) return a.finished ? -1 : 1;
                        if ((a.clonesUsed ?? 99) !== (b.clonesUsed ?? 99)) {
                          return (a.clonesUsed ?? 99) - (b.clonesUsed ?? 99);
                        }
                        return (a.timeSec ?? 999) - (b.timeSec ?? 999);
                      })
                      .map((p) => (
                        <tr key={p.userId}>
                          <td style={{ fontWeight: 800 }}>{p.displayName}</td>
                          <td>
                            <span
                              className="sticker-badge"
                              style={{ background: p.finished ? '#bbf7d0' : '#fef3c7' }}
                            >
                              {p.finished ? 'Đã về đích' : 'Đang giải đố...'}
                            </span>
                          </td>
                          <td>{p.stars ? <StarRating earned={p.stars} size={18} /> : '—'}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                            {p.clonesUsed !== null ? p.clonesUsed : '—'}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                            {p.timeSec !== null ? `${p.timeSec}s` : '—'}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
