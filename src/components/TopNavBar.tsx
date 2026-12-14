import {
  Compass,
  FlaskConical,
  Gamepad2,
  Home,
  Maximize2,
  Minimize2,
  Settings,
  Shield,
  Trophy,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore, type ScreenId } from '../store/useAppStore';

const NAV_ITEMS: { id: ScreenId; label: string; icon: typeof Home }[] = [
  { id: 'lobby', label: 'Trang chủ', icon: Home },
  { id: 'zones', label: 'Bản đồ', icon: Compass },
  { id: 'arena', label: 'Sân đấu', icon: Gamepad2 },
  { id: 'lab', label: 'Phòng Lab', icon: FlaskConical },
  { id: 'leaderboard', label: 'BXH & Thi đấu', icon: Trophy },
  { id: 'profile', label: 'Hồ sơ', icon: UserCircle2 },
  { id: 'admin', label: 'Admin CMS', icon: Shield },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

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

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // iOS Safari fullscreen is handled via Add to Home Screen (PWA)
    }
  };

  return (
    <header className="top-nav">
      <button
        type="button"
        className="brand-btn"
        onClick={() => setScreen('lobby')}
        title="Quay về Trang chủ Chrono Lab"
      >
        <div className="brand-icon" style={{ overflow: 'hidden', padding: 0 }}>
          <img
            src="/chrono-lab-logo.jpg"
            alt="Chrono Lab Logo"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div>
          <div className="brand-title">CHRONO LAB</div>
          <div className="brand-subtitle">KẺ DU HÀNH THỜI GIAN · v0.1</div>
        </div>
      </button>

      <nav className="nav-links" aria-label="Điều hướng chính">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-pill ${screen === id ? 'active' : ''}`}
            onClick={() => setScreen(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button"
          className="nav-pill"
          style={{
            background: muted ? '#ffe4e6' : '#dcfce7',
            color: muted ? '#be123c' : '#15803d',
          }}
          onClick={toggleMute}
          title={muted ? 'Bật âm thanh (BGM & SFX)' : 'Tắt âm thanh (Mute)'}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <button
          type="button"
          className="nav-pill"
          onClick={toggleFullscreen}
          title={isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình (Fullscreen)'}
          aria-label="Toàn màn hình"
        >
          {isFs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </nav>
    </header>
  );
}
