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
    <div className="title-screen">
      {/* Compact Icon-Only Corner Bar (standard game style) */}
      <div className="title-corner-bar">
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

      {/* Center Hero: Logo + Animated Chibi & Time-Clone */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 20,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={cycleCharacter}
          title={`Đổi nhân vật (đang chọn: ${characterSkin})`}
          aria-label="Đổi nhân vật"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
        >
          <ChibiHero size={92} />
          <span className="sticker-badge" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
            {characterSkin} ↻
          </span>
        </button>
        <img
          src="/chrono-lab-logo.jpg"
          alt="Chrono Lab: Kẻ Du Hành Thời Gian"
          style={{
            width: 'min(260px, 64vw)',
            height: 'min(260px, 64vw)',
            objectFit: 'cover',
            borderRadius: 34,
            border: '5px solid var(--ink)',
            boxShadow: '0 10px 0 var(--ink), 0 18px 34px rgba(30, 27, 75, 0.25)',
          }}
        />
        <ChibiHero size={82} hologram />
      </div>

      {/* Primary Game Action Buttons ONLY */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <button
          type="button"
          className="game-btn game-btn-green title-play-btn"
          onClick={() => openLevel(activeLevelId)}
        >
          <Play size={24} fill="#ffffff" /> CHƠI NGAY
        </button>

        <button
          type="button"
          className="game-btn game-btn-gold"
          style={{ padding: '16px 28px', fontSize: '1.15rem', borderRadius: 22, borderWidth: 4 }}
          onClick={() => setScreen('zones')}
        >
          <Compass size={22} /> BẢN ĐỒ
        </button>
      </div>
    </div>
  );
}
