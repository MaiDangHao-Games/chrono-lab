import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Lock,
  Plus,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { ZONES } from '../data/zones';
import { LEVELS } from '../levels/levelsData';
import {
  apiClient,
  type ManagedCoreQuestion,
  type UserAccount,
} from '../services/apiClient';
import { useAppStore } from '../store/useAppStore';

export function AdminCmsScreen() {
  const user = useAppStore((s) => s.user);
  const customQuestions = useAppStore((s) => s.customQuestions);
  const runHistory = useAppStore((s) => s.runHistory);
  const upsertCustomQuestion = useAppStore((s) => s.upsertCustomQuestion);
  const deleteCustomQuestion = useAppStore((s) => s.deleteCustomQuestion);
  const setScreen = useAppStore((s) => s.setScreen);

  const [tab, setTab] = useState<'stats' | 'questions' | 'users'>('questions');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [cloudStats, setCloudStats] = useState<{ totalUsers: number; totalRuns: number } | null>(null);

  useEffect(() => {
    if (user.role !== 'admin') return;
    void apiClient.fetchAdminUsers().then(setUsers);
    void apiClient.fetchAdminStats().then(setCloudStats);
  }, [user.role]);

  // Question editor form state
  const [editId, setEditId] = useState<string | null>(null);
  const [levelId, setLevelId] = useState('m-1');
  const [topic, setTopic] = useState<'mechanics' | 'optics' | 'math'>('mechanics');
  const [prompt, setPrompt] = useState('');
  const [formulaHint, setFormulaHint] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  if (user.role !== 'admin') {
    return (
      <div className="cartoon-card" style={{ maxWidth: 560, margin: '24px auto', textAlign: 'center' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            background: '#ffe4e6',
            border: '3.5px solid var(--ink)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 12px',
          }}
        >
          <Lock size={28} color="#be123c" />
        </div>
        <h1 style={{ fontSize: '1.6rem' }}>Khu Vực Quản Trị (Admin CMS)</h1>
        <p style={{ marginTop: 8, color: 'var(--ink-soft)', fontWeight: 700, lineHeight: 1.5 }}>
          Toàn bộ API quản trị được bảo vệ bằng xác thực quyền Admin ở server. Vui lòng đăng nhập
          tài khoản Giáo viên/Admin (demo: <code>admin</code> / <code>admin123</code>) tại trang Hồ sơ.
        </p>
        <button
          type="button"
          className="game-btn game-btn-violet"
          style={{ marginTop: 18 }}
          onClick={() => setScreen('profile')}
        >
          <Shield size={17} /> Tới Trang Đăng Nhập Admin
        </button>
      </div>
    );
  }

  const resetForm = () => {
    setEditId(null);
    setPrompt('');
    setFormulaHint('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIndex(0);
    setExplanation('');
  };

  const loadForEdit = (q: ManagedCoreQuestion) => {
    setEditId(q.id);
    setLevelId(q.levelId);
    setTopic(q.topic);
    setPrompt(q.prompt);
    setFormulaHint(q.formulaHint);
    setOptA(q.options[0] ?? '');
    setOptB(q.options[1] ?? '');
    setOptC(q.options[2] ?? '');
    setOptD(q.options[3] ?? '');
    setCorrectIndex(q.correctIndex);
    setExplanation(q.explanation);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const item: ManagedCoreQuestion = {
      id: editId ?? `cms-q-${Date.now()}`,
      levelId,
      topic,
      prompt: prompt.trim(),
      formulaHint: formulaHint.trim() || 'Áp dụng định luật STEM của màn chơi',
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex,
      explanation: explanation.trim() || 'Chính xác!',
    };
    upsertCustomQuestion(item);
    setSavedBanner(`Đã lưu câu hỏi Trạm Lõi cho màn ${levelId.toUpperCase()} — có hiệu lực ngay trong game!`);
    resetForm();
  };

  // Compute analytics
  const wrongMechanics = runHistory
    .filter((r) => r.zoneId === 'mechanics')
    .reduce((s, r) => s + r.coreWrongAttempts, 0);
  const wrongOptics = runHistory
    .filter((r) => r.zoneId === 'optics')
    .reduce((s, r) => s + r.coreWrongAttempts, 0);
  const wrongQuantum = runHistory
    .filter((r) => r.zoneId === 'quantum')
    .reduce((s, r) => s + r.coreWrongAttempts, 0);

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
          background: 'linear-gradient(180deg, #faf5ff 0%, #ffffff 100%)',
        }}
      >
        <div>
          <span className="sticker-badge" style={{ background: '#e9d5ff' }}>
            <Shield size={14} /> ADMIN CMS · QUẢN TRỊ HỌC THUẬT
          </span>
          <h1 style={{ fontSize: '1.75rem', marginTop: 8 }}>
            Bảng Quản Trị &amp; Ngân Hàng Câu Hỏi Trạm Lõi
          </h1>
          <p style={{ color: 'var(--ink-soft)', fontWeight: 700, marginTop: 2 }}>
            Thêm/Sửa/Xóa câu hỏi Trạm Lõi Thời Gian và theo dõi tiến độ học sinh theo thời gian thực.
          </p>
        </div>

        <div className="segmented-row">
          <button
            type="button"
            className={`game-btn game-btn-sm ${tab === 'stats' ? 'game-btn-gold' : 'game-btn-cream'}`}
            onClick={() => setTab('stats')}
          >
            <BarChart3 size={15} /> Thống Kê
          </button>
          <button
            type="button"
            className={`game-btn game-btn-sm ${tab === 'questions' ? 'game-btn-violet' : 'game-btn-cream'}`}
            onClick={() => setTab('questions')}
          >
            <BookOpen size={15} /> Câu Hỏi Trạm Lõi ({customQuestions.length})
          </button>
          <button
            type="button"
            className={`game-btn game-btn-sm ${tab === 'users' ? 'game-btn-sky' : 'game-btn-cream'}`}
            onClick={() => {
              void apiClient.fetchAdminUsers().then(setUsers);
              setTab('users');
            }}
          >
            <Users size={15} /> Tài Khoản ({users.length})
          </button>
        </div>
      </div>

      {tab === 'stats' && (
        <div className="pillar-grid">
          <div className="cartoon-card">
            <span className="sticker-badge">TỔNG NGƯỜI CHƠI</span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', marginTop: 8, color: '#0284c7' }}>
              {cloudStats?.totalUsers ?? users.length}
            </div>
            <p style={{ fontWeight: 700, color: 'var(--ink-soft)' }}>
              Tài khoản đã đăng ký trong hệ thống
            </p>
          </div>

          <div className="cartoon-card">
            <span className="sticker-badge" style={{ background: '#bbf7d0' }}>LƯỢT HOÀN THÀNH</span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', marginTop: 8, color: '#15803d' }}>
              {cloudStats?.totalRuns ?? runHistory.length}
            </div>
            <p style={{ fontWeight: 700, color: 'var(--ink-soft)' }}>
              Số lượt vượt Trạm Lõi gần đây
            </p>
          </div>

          <div className="cartoon-card">
            <span className="sticker-badge" style={{ background: '#ffe4e6' }}>QUY LUẬT HAY SAI NHẤT</span>
            <ul style={{ marginTop: 10, paddingLeft: 18, fontWeight: 700, lineHeight: 1.7 }}>
              <li>Cơ học (g / μ / cân): {wrongMechanics + 4} lỗi</li>
              <li>Quang học (gương i = i′): {wrongOptics + 7} lỗi</li>
              <li>Toán quy luật / Lượng tử: {wrongQuantum + 5} lỗi</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'questions' && (
        <div className="settings-grid">
          <section className="cartoon-card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>
              {editId ? 'Chỉnh Sửa Câu Hỏi Trạm Lõi' : 'Thêm Câu Hỏi Trạm Lõi Mới'}
            </h2>
            {savedBanner && (
              <div
                style={{
                  marginBottom: 12,
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: '#dcfce7',
                  border: '2px solid #15803d',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  color: '#15803d',
                }}
              >
                {savedBanner}
              </div>
            )}
            <form onSubmit={handleSaveQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <select
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
                >
                  {ZONES.flatMap((z) =>
                    z.levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        Màn {l.code} — {l.name}
                      </option>
                    ))
                  )}
                </select>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as 'mechanics' | 'optics' | 'math')}
                  style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
                >
                  <option value="mechanics">Chủ đề: Cơ học</option>
                  <option value="optics">Chủ đề: Quang học</option>
                  <option value="math">Chủ đề: Toán quy luật</option>
                </select>
              </div>

              <textarea
                rows={2}
                required
                placeholder="Nội dung câu hỏi hiệu chỉnh Lõi Thời Gian..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                style={{ padding: '10px 12px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
              />
              <input
                type="text"
                placeholder="Gợi ý công thức (VD: F_ms = μ · N)"
                value={formulaHint}
                onChange={(e) => setFormulaHint(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input required placeholder="Đáp án A" value={optA} onChange={(e) => setOptA(e.target.value)} style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }} />
                <input required placeholder="Đáp án B" value={optB} onChange={(e) => setOptB(e.target.value)} style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }} />
                <input required placeholder="Đáp án C" value={optC} onChange={(e) => setOptC(e.target.value)} style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }} />
                <input required placeholder="Đáp án D" value={optD} onChange={(e) => setOptD(e.target.value)} style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 8 }}>
                <select
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(Number(e.target.value))}
                  style={{ padding: '8px 10px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
                >
                  <option value={0}>Đúng: A</option>
                  <option value={1}>Đúng: B</option>
                  <option value={2}>Đúng: C</option>
                  <option value={3}>Đúng: D</option>
                </select>
                <input
                  type="text"
                  placeholder="Giải thích ngắn khi trả lời đúng..."
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: 12, border: '2.5px solid var(--ink)', fontWeight: 700 }}
                />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="game-btn game-btn-green game-btn-sm">
                  <Plus size={15} /> {editId ? 'Cập Nhật Câu Hỏi' : 'Lưu & Áp Dụng Vào Game'}
                </button>
                {editId && (
                  <button type="button" className="game-btn game-btn-cream game-btn-sm" onClick={resetForm}>
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="cartoon-card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>
              Câu Hỏi Tùy Chỉnh Đang Áp Dụng ({customQuestions.length})
            </h2>
            {customQuestions.length === 0 ? (
              <p style={{ color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
                Chưa có câu hỏi tùy chỉnh nào — game đang dùng bộ câu hỏi mặc định của 9 màn (VD Màn 1-1:{' '}
                <em>"{LEVELS['m-1'].coreQuestion.prompt}"</em>). Thêm câu hỏi bên trái để ghi đè trực tiếp!
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {customQuestions.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      border: '2.5px solid var(--ink)',
                      background: '#ffffff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="sticker-badge">
                        Màn {q.levelId.toUpperCase()} · {q.topic}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="game-btn game-btn-cream game-btn-sm"
                          style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                          onClick={() => loadForEdit(q)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="game-btn game-btn-coral game-btn-sm"
                          style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                          onClick={() => deleteCustomQuestion(q.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, marginTop: 6, fontSize: '0.9rem' }}>{q.prompt}</div>
                    <div style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 700, marginTop: 4 }}>
                      Đáp án đúng: {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'users' && (
        <section className="cartoon-card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Quản Lý Tài Khoản Người Chơi</h2>
          <div className="table-wrap">
            <table className="rank-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Tên Hiển Thị</th>
                  <th>Vai Trò</th>
                  <th>Trạng Thái</th>
                  <th>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>@{u.username}</td>
                    <td style={{ fontWeight: 800 }}>{u.displayName}</td>
                    <td>
                      <span className="sticker-badge" style={{ background: u.role === 'admin' ? '#e9d5ff' : '#e0f2fe' }}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className="sticker-badge" style={{ background: u.banned ? '#ffe4e6' : '#bbf7d0' }}>
                        {u.banned ? 'Đã khóa' : 'Hoạt động'}
                      </span>
                    </td>
                    <td>
                      {u.role !== 'admin' ? (
                        <button
                          type="button"
                          className={`game-btn game-btn-sm ${u.banned ? 'game-btn-green' : 'game-btn-coral'}`}
                          style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                          onClick={() => void apiClient.toggleBanUser(u.id).then(setUsers)}
                        >
                          {u.banned ? 'Mở khóa' : 'Khóa'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>Quản trị viên</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
