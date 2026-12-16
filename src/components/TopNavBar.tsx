import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Settings,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore, type ScreenId } from '../store/useAppStore';

const SCREEN_TITLES: Partial<Record<ScreenId, string>> = {
  zones: 'Bản Đồ Thế Giới',
  lab: 'Phòng Lab Tự Do',
  leaderboard: 'BXH & Thi Đấu',
  profile: 'Hồ Sơ',
  admin: 'Admin CMS',
  settings: 'Cài Đặt',
};

export function TopNavBar() {
  const screen = useAppStore((s) => s.screen);
  const muted = useAppStore((s) => s.settings.muted);
  const setScreen = useAppStore((s) => s.setScreen);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Ẩn hoàn toàn thanh điều hướng web ở Đăng nhập (Auth), Trang chủ (Lobby) và Sân đấu (Arena)
  if (screen === 'auth' || screen === 'lobby' || screen === 'arena') {
    return null;
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // iOS Safari uses Add to Home Screen
    }
  };

  return (
    <header className="slim-nav">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="game-btn game-btn-cream game-btn-sm"
          onClick={() => setScreen('lobby')}
          title="Quay về Trang chủ"
        >
          <ArrowLeft size={16} /> Trang chủ
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img
            src="/chrono-lab-logo.jpg"
            alt="Chrono Lab"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: '2.5px solid var(--ink)',
              objectFit: 'cover',
            }}
          />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
            {SCREEN_TITLES[screen] ?? 'Chrono Lab'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="icon-circle-btn"
          style={{ width: 40, height: 40 }}
          onClick={() => setScreen('profile')}
          title="Hồ sơ & Tài khoản"
          aria-label="Hồ sơ"
        >
          <UserCircle2 size={18} />
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          style={{ width: 40, height: 40 }}
          onClick={() => setScreen('settings')}
          title="Cài đặt"
          aria-label="Cài đặt"
        >
          <Settings size={18} />
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          style={{
            width: 40,
            height: 40,
            background: muted ? '#ffe4e6' : '#dcfce7',
            color: muted ? '#be123c' : '#15803d',
          }}
          onClick={toggleMute}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          aria-label="Âm thanh"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          style={{ width: 40, height: 40 }}
          onClick={toggleFullscreen}
          title="Toàn màn hình"
          aria-label="Toàn màn hình"
        >
          {isFs ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
    </header>
  );
}
