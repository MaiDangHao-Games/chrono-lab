import { useState } from 'react';
import { LogIn, UserPlus, Volume2, VolumeX } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAppStore } from '../store/useAppStore';
import { ChibiHero } from './cartoon/ChibiHero';

export function AuthScreen() {
  const setUser = useAppStore((s) => s.setUser);
  const enterAsGuest = useAppStore((s) => s.enterAsGuest);
  const muted = useAppStore((s) => s.settings.muted);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const account =
        mode === 'login'
          ? await apiClient.login(username, password)
          : await apiClient.register(username, password, displayName);
      setUser(account);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="title-screen" style={{ gap: 18 }}>
      <div className="title-corner-bar">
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

      {/* Compact Logo + Chibi */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 14 }}>
        <ChibiHero size={68} />
        <img
          src="/chrono-lab-logo.jpg"
          alt="Chrono Lab: Kẻ Du Hành Thời Gian"
          style={{
            width: 146,
            height: 146,
            objectFit: 'cover',
            borderRadius: 26,
            border: '4px solid var(--ink)',
            boxShadow: '0 7px 0 var(--ink)',
          }}
        />
        <ChibiHero size={64} hologram />
      </div>

      {/* Clean Login / Register Card */}
      <div className="cartoon-card" style={{ width: 'min(420px, 94vw)', padding: 22 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className={`game-btn game-btn-sm ${mode === 'login' ? 'game-btn-sky' : 'game-btn-cream'}`}
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
          >
            <LogIn size={16} /> Đăng Nhập
          </button>
          <button
            type="button"
            className={`game-btn game-btn-sm ${mode === 'register' ? 'game-btn-green' : 'game-btn-cream'}`}
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
          >
            <UserPlus size={16} /> Đăng Ký
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <input
            type="text"
            placeholder="Tên đăng nhập"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            style={{
              padding: '11px 14px',
              borderRadius: 14,
              border: '3px solid var(--ink)',
              fontWeight: 700,
              fontSize: '0.95rem',
              background: '#ffffff',
            }}
          />

          {mode === 'register' && (
            <input
              type="text"
              placeholder="Tên hiển thị trong game"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              style={{
                padding: '11px 14px',
                borderRadius: 14,
                border: '3px solid var(--ink)',
                fontWeight: 700,
                fontSize: '0.95rem',
                background: '#ffffff',
              }}
            />
          )}

          <input
            type="password"
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            style={{
              padding: '11px 14px',
              borderRadius: 14,
              border: '3px solid var(--ink)',
              fontWeight: 700,
              fontSize: '0.95rem',
              background: '#ffffff',
            }}
          />

          {errorMsg && (
            <div style={{ color: '#be123c', fontWeight: 800, fontSize: '0.84rem', textAlign: 'center' }}>
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`game-btn ${mode === 'login' ? 'game-btn-green' : 'game-btn-gold'}`}
            style={{ width: '100%', marginTop: 4 }}
          >
            {mode === 'login' ? 'Vào Phòng Thí Nghiệm' : 'Tạo Tài Khoản & Bắt Đầu'}
          </button>
        </form>

        <div style={{ marginTop: 14, textAlign: 'center' }}>
          <button
            type="button"
            onClick={enterAsGuest}
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.85rem',
              fontWeight: 800,
              color: '#475569',
              textDecoration: 'underline',
            }}
          >
            Chơi thử không cần tài khoản (Guest)
          </button>
        </div>
      </div>
    </div>
  );
}
