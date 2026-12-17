import { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAppStore } from '../store/useAppStore';

export function AuthScreen() {
  const setUser = useAppStore((s) => s.setUser);
  const enterAsGuest = useAppStore((s) => s.enterAsGuest);
  const muted = useAppStore((s) => s.settings.muted);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [roleChoice, setRoleChoice] = useState<'player' | 'admin'>('player');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp!');
      return;
    }

    setSubmitting(true);
    try {
      const account =
        mode === 'login'
          ? await apiClient.login(username, password)
          : await apiClient.register(username, password, displayName, roleChoice);
      setUser(account);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-hero-page">
      {/* Top-right mute button */}
      <div style={{ position: 'fixed', top: 16, right: 18, zIndex: 20 }}>
        <button
          type="button"
          className="icon-circle-btn"
          style={{
            background: muted ? '#ffe4e6' : '#dcfce7',
            color: muted ? '#be123c' : '#15803d',
          }}
          onClick={toggleMute}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          aria-label="Âm thanh"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      <div className="auth-split-grid">
        {/* LEFT HALF: Big Logo + Bold Golden Cartoon Tagline over Key-Art */}
        <div className="auth-brand-side">
          <img
            src="/chrono-lab-logo.jpg"
            alt="Chrono Lab: Kẻ Du Hành Thời Gian"
            className="auth-hero-logo"
          />
          <h1 className="auth-tagline">
            DU HÀNH THỜI GIAN
            <br />
            CHINH PHỤC 15 MÀN TRI THỨC
          </h1>
        </div>

        {/* RIGHT HALF: Clean Warm-Cream Game Auth Card (Misland style) */}
        <div className="auth-card-shell">
          {/* Rich Header Banner */}
          <div className="auth-card-header">
            <div>
              <h2 style={{ fontSize: '1.35rem', color: '#ffffff', lineHeight: 1.15 }}>
                {mode === 'register' ? 'Đăng Ký Tài Khoản Mới' : 'Đăng Nhập Chrono Lab'}
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#fef3c7', fontWeight: 700, marginTop: 3 }}>
                {mode === 'register'
                  ? 'Tạo tài khoản chính thức lưu trực tiếp vào hệ thống'
                  : 'Tiếp tục hành trình 3 Vùng đất Cơ học · Quang học · Lượng tử'}
              </p>
            </div>
            <img
              src="/chrono-lab-logo.jpg"
              alt="Chrono Lab"
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                border: '2.5px solid #1e1b4b',
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
          </div>

          <div className="auth-card-body">
            {/* Segmented Mode Switcher */}
            <div className="auth-tab-track">
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
              >
                <LogIn size={16} /> Đăng nhập
              </button>
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
              >
                <UserPlus size={16} /> Đăng ký mới
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {mode === 'register' && (
                <div>
                  <div className="auth-field-label">BẠN ĐĂNG KÝ VỚI VAI TRÒ</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <button
                      type="button"
                      className={`auth-role-btn ${roleChoice === 'player' ? 'active-student' : ''}`}
                      onClick={() => setRoleChoice('player')}
                    >
                      <BookOpen size={16} /> Học sinh
                    </button>
                    <button
                      type="button"
                      className={`auth-role-btn ${roleChoice === 'admin' ? 'active-teacher' : ''}`}
                      onClick={() => setRoleChoice('admin')}
                    >
                      <GraduationCap size={16} /> Giáo viên
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' ? (
                <>
                  <div className="auth-2col">
                    <div>
                      <label className="auth-field-label">TÊN ĐĂNG NHẬP *</label>
                      <input
                        type="text"
                        className="auth-input"
                        placeholder="vd: danghao"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        autoComplete="username"
                      />
                    </div>
                    <div>
                      <label className="auth-field-label">HỌ VÀ TÊN HIỂN THỊ *</label>
                      <input
                        type="text"
                        className="auth-input"
                        placeholder="vd: Mai Đăng Hào"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="auth-2col">
                    <div>
                      <label className="auth-field-label">MẬT KHẨU *</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPwd ? 'text' : 'password'}
                          className="auth-input"
                          style={{ paddingRight: 36 }}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd((v) => !v)}
                          aria-label="Hiện/ẩn mật khẩu"
                          style={{
                            position: 'absolute',
                            right: 10,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#64748b',
                          }}
                        >
                          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="auth-field-label">XÁC NHẬN MẬT KHẨU *</label>
                      <input
                        type={showPwd ? 'text' : 'password'}
                        className="auth-input"
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="auth-field-label">TÊN ĐĂNG NHẬP *</label>
                    <input
                      type="text"
                      className="auth-input"
                      placeholder="Nhập tên đăng nhập..."
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                    />
                  </div>
                  <div>
                    <label className="auth-field-label">MẬT KHẨU *</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPwd ? 'text' : 'password'}
                        className="auth-input"
                        style={{ paddingRight: 36 }}
                        placeholder="Nhập mật khẩu..."
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label="Hiện/ẩn mật khẩu"
                        style={{
                          position: 'absolute',
                          right: 10,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: '#64748b',
                        }}
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {errorMsg && (
                <div style={{ color: '#be123c', fontWeight: 800, fontSize: '0.84rem', textAlign: 'center' }}>
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="game-btn game-btn-green"
                style={{ width: '100%', marginTop: 4, padding: '13px 20px', fontSize: '1.05rem' }}
              >
                {mode === 'register' ? 'Tạo Tài Khoản & Bắt Đầu' : 'Đăng Nhập & Vào Game'}
              </button>
            </form>

            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <button
                type="button"
                onClick={enterAsGuest}
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: '#64748b',
                  textDecoration: 'underline',
                }}
              >
                Chơi thử không cần tài khoản (Guest)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
