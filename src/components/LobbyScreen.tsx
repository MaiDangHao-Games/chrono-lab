import {
  Compass,
  FlaskConical,
  Play,
  Settings,
  Trophy,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CharacterSkin } from '../engine/spriteManager';
import { useAppStore } from '../store/useAppStore';
import { ChibiHero } from './cartoon/ChibiHero';

const SKIN_CYCLE: CharacterSkin[] = ['Mask Dude', 'Virtual Guy', 'Ninja Frog', 'Pink Man'];

export function LobbyScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const openLevel = useAppStore((s) => s.openLevel);
  const activeLevelId = useAppStore((s) => s.activeLevelId);
  const muted = useAppStore((s) => s.settings.muted);
  const characterSkin = useAppStore((s) => s.settings.characterSkin);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const cycleCharacter = () => {
    const next = SKIN_CYCLE[(SKIN_CYCLE.indexOf(characterSkin) + 1) % SKIN_CYCLE.length];
    updateSettings({ characterSkin: next });
  };

  return (
    <div className="lobby-right-stage">
      {/* Pinned Top-Right Icon-Only Corner Bar */}
      <div className="lobby-fixed-corner">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setScreen('leaderboard')}
          title="Bảng Xếp Hạng & Thi Đấu"
          aria-label="Bảng Xếp Hạng"
        >
          <Trophy size={20} color="#d97706" />
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setScreen('lab')}
          title="Phòng Lab Tự Do"
          aria-label="Phòng Lab Tự Do"
        >
          <FlaskConical size={20} color="#0284c7" />
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setScreen('profile')}
          title="Hồ Sơ & Tài Khoản"
          aria-label="Hồ Sơ"
        >
          <UserCircle2 size={20} color="#7e22ce" />
        </button>
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setScreen('settings')}
          title="Cài Đặt"
          aria-label="Cài Đặt"
        >
          <Settings size={20} />
        </button>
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

      {/* Positioned cleanly on the RIGHT open sky so the Scientist & Time Portal on the left stay 100% clear */}
      <div className="lobby-right-panel">
        <img
          src="/chrono-lab-logo.jpg"
          alt="Chrono Lab: Kẻ Du Hành Thời Gian"
          style={{
            width: 'min(220px, 56vw)',
            height: 'min(220px, 56vw)',
            objectFit: 'cover',
            borderRadius: 32,
            border: '4px solid var(--ink)',
            boxShadow: '0 9px 0 var(--ink), 0 18px 34px rgba(15, 23, 42, 0.35)',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={cycleCharacter}
            title={`Đổi nhân vật (đang chọn: ${characterSkin})`}
            aria-label="Đổi nhân vật"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
          >
            <ChibiHero size={68} />
            <span className="sticker-badge" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
              {characterSkin} ↻
            </span>
          </button>

          <ChibiHero size={64} hologram />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 'min(300px, 86vw)' }}>
          <button
            type="button"
            className="game-btn game-btn-green title-play-btn"
            style={{ width: '100%' }}
            onClick={() => openLevel(activeLevelId)}
          >
            <Play size={24} fill="#ffffff" /> CHƠI NGAY
          </button>

          <button
            type="button"
            className="game-btn game-btn-gold"
            style={{ width: '100%', padding: '14px 26px', fontSize: '1.12rem', borderRadius: 20, borderWidth: 4 }}
            onClick={() => setScreen('zones')}
          >
            <Compass size={21} /> BẢN ĐỒ (15 MÀN)
          </button>
        </div>
      </div>
    </div>
  );
}
