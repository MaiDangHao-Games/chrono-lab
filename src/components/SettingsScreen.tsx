import { Keyboard, Monitor, Shield, Smartphone, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { CharacterSkin } from '../engine/spriteManager';
import { useAppStore } from '../store/useAppStore';

const CHARACTER_SKINS: { id: CharacterSkin; label: string }[] = [
  { id: 'Mask Dude', label: 'Mask Dude' },
  { id: 'Virtual Guy', label: 'Virtual Guy' },
  { id: 'Ninja Frog', label: 'Ninja Frog' },
  { id: 'Pink Man', label: 'Pink Man' },
];

export function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const setScreen = useAppStore((s) => s.setScreen);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="settings-grid">
        <section className="cartoon-card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            {settings.muted ? <VolumeX size={20} /> : <Volume2 size={20} />} Âm Thanh (BGM &amp; SFX)
          </h2>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 800 }}>Tắt toàn bộ âm thanh (Mute)</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                Áp dụng cho nhạc nền và hiệu ứng vật lý
              </div>
            </div>
            <button
              type="button"
              className={`game-btn game-btn-sm ${settings.muted ? 'game-btn-coral' : 'game-btn-green'}`}
              onClick={toggleMute}
            >
              {settings.muted ? 'Đang Tắt' : 'Đang Bật'}
            </button>
          </div>

          <div className="toggle-row">
            <label htmlFor="bgm-range" style={{ fontWeight: 800 }}>
              Nhạc nền (BGM): {settings.bgmVolume}%
            </label>
            <input
              id="bgm-range"
              type="range"
              min={0}
              max={100}
              value={settings.bgmVolume}
              onChange={(e) => updateSettings({ bgmVolume: Number(e.target.value) })}
            />
          </div>

          <div className="toggle-row">
            <label htmlFor="sfx-range" style={{ fontWeight: 800 }}>
              Hiệu ứng (SFX): {settings.sfxVolume}%
            </label>
            <input
              id="sfx-range"
              type="range"
              min={0}
              max={100}
              value={settings.sfxVolume}
              onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
            />
          </div>
        </section>

        <section className="cartoon-card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={20} /> Điều Khiển &amp; Hiển Thị
          </h2>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 800 }}>Bộ phím di chuyển</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                R: Ghi Bản sao 10s · G: Trọng lực · F: Ma sát
              </div>
            </div>
            <div className="segmented-row">
              <button
                type="button"
                className={`game-btn game-btn-sm ${settings.controlScheme === 'wasd' ? 'game-btn-sky' : 'game-btn-cream'}`}
                onClick={() => updateSettings({ controlScheme: 'wasd' })}
              >
                WASD
              </button>
              <button
                type="button"
                className={`game-btn game-btn-sm ${settings.controlScheme === 'arrows' ? 'game-btn-sky' : 'game-btn-cream'}`}
                onClick={() => updateSettings({ controlScheme: 'arrows' })}
              >
                Mũi tên
              </button>
            </div>
          </div>

          <div className="toggle-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Smartphone size={18} />
              <div>
                <div style={{ fontWeight: 800 }}>Phím ảo Mobile</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                  Tự hiện khi chơi trên màn hình cảm ứng
                </div>
              </div>
            </div>
            <div className="segmented-row">
              {(['auto', 'always', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`game-btn game-btn-sm ${settings.mobileControls === mode ? 'game-btn-gold' : 'game-btn-cream'}`}
                  onClick={() => updateSettings({ mobileControls: mode })}
                >
                  {mode === 'auto' ? 'Tự động' : mode === 'always' ? 'Luôn bật' : 'Tắt'}
                </button>
              ))}
            </div>
          </div>

          <div className="toggle-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Monitor size={18} />
              <div>
                <div style={{ fontWeight: 800 }}>Hiển thị bộ đếm FPS</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                  Theo dõi vòng lặp 60Hz Fixed Timestep
                </div>
              </div>
            </div>
            <button
              type="button"
              className={`game-btn game-btn-sm ${settings.showFps ? 'game-btn-green' : 'game-btn-cream'}`}
              onClick={() => updateSettings({ showFps: !settings.showFps })}
            >
              {settings.showFps ? 'Đang Bật' : 'Đang Tắt'}
            </button>
          </div>
        </section>
      </div>

      <div
        className="cartoon-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={20} color="#d97706" />
          <span style={{ fontWeight: 800 }}>Nhân Vật Chính (Pixel Adventure)</span>
        </div>
        <div className="segmented-row">
          {CHARACTER_SKINS.map((sk) => (
            <button
              key={sk.id}
              type="button"
              className={`game-btn game-btn-sm ${
                settings.characterSkin === sk.id ? 'game-btn-gold' : 'game-btn-cream'
              }`}
              onClick={() => updateSettings({ characterSkin: sk.id })}
            >
              {sk.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="cartoon-card"
        style={{
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={20} color="#7e22ce" />
          <span style={{ fontWeight: 800 }}>Khu vực Giáo viên / Quản trị viên (Admin CMS)</span>
        </div>
        <button
          type="button"
          className="game-btn game-btn-violet game-btn-sm"
          onClick={() => setScreen('admin')}
        >
          Mở Admin CMS
        </button>
      </div>
    </div>
  );
}
