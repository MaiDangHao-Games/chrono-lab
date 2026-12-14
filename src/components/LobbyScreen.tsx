import {
  Compass,
  FlaskConical,
  Play,
  Sparkles,
  Timer,
  Trophy,
  UserCircle2,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ChibiHero } from './cartoon/ChibiHero';

export function LobbyScreen() {
  const setScreen = useAppStore((s) => s.setScreen);
  const openLevel = useAppStore((s) => s.openLevel);
  const activeLevelId = useAppStore((s) => s.activeLevelId);

  return (
    <div>
      <section className="lobby-stage">
        <div className="cartoon-card lobby-hero-card">
          <div>
            <span className="sticker-badge">
              <Timer size={14} /> PHIÊU LƯU 2D · TIME-CLONE 10 GIÂY · STEM
            </span>
            <h1 className="hero-headline">
              Du Hành <span className="hl-blue">Thời Gian</span> &amp; Bẻ Cong{' '}
              <span className="hl-gold">Vật Lý!</span>
            </h1>
            <p style={{ marginTop: 12, fontSize: '1rem', fontWeight: 700, color: 'var(--ink-soft)', lineHeight: 1.55 }}>
              Nhảy bục siêu mượt, nhân bản cái bóng quá khứ 10 giây, đổi trọng lực Mặt Trăng,
              xoay gương bắn tia laser rực sáng và giải mã Lõi Thời Gian qua 3 Vùng đất kỳ diệu!
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button
              type="button"
              className="game-btn game-btn-green"
              onClick={() => openLevel(activeLevelId)}
            >
              <Play size={18} fill="#ffffff" /> BẮT ĐẦU PHIÊU LƯU!
            </button>
            <button
              type="button"
              className="game-btn game-btn-gold"
              onClick={() => setScreen('zones')}
            >
              <Compass size={18} /> Bản Đồ Thế Giới
            </button>
            <button
              type="button"
              className="game-btn game-btn-sky"
              onClick={() => setScreen('lab')}
            >
              <FlaskConical size={17} /> Phòng Lab Tự Do
            </button>
            <button
              type="button"
              className="game-btn game-btn-cream"
              onClick={() => setScreen('leaderboard')}
            >
              <Trophy size={17} /> Bảng Xếp Hạng
            </button>
            <button
              type="button"
              className="game-btn game-btn-violet"
              onClick={() => setScreen('profile')}
            >
              <UserCircle2 size={17} /> Hồ Sơ / Đăng Nhập
            </button>
          </div>
        </div>

        {/* Playful Illustrated Time-Lab Hero Diorama */}
        <aside className="cartoon-card lobby-art-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="sticker-badge">★ NHÀ KHOA HỌC &amp; BẢN SAO 10S</span>
            <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
              ● 60FPS MƯỢT MÀ
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              padding: '12px 0 8px',
              flexWrap: 'wrap',
            }}
          >
            <img
              src="/chrono-lab-logo.jpg"
              alt="Chrono Lab: Kẻ Du Hành Thời Gian"
              style={{
                width: 176,
                height: 176,
                objectFit: 'cover',
                borderRadius: 24,
                border: '4px solid var(--ink)',
                boxShadow: '0 7px 0 var(--ink)',
              }}
            />

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
              <div style={{ textAlign: 'center' }}>
                <ChibiHero size={86} />
                <div className="sticker-badge" style={{ marginTop: 4, background: '#ffffff' }}>
                  Bạn (50kg)
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <ChibiHero size={78} hologram />
                <div className="sticker-badge" style={{ marginTop: 4, background: '#bae6fd' }}>
                  Bản sao 10s
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              gap: 8,
              flexWrap: 'wrap',
              padding: '10px 12px',
              borderRadius: 18,
              background: 'rgba(255,253,245,0.92)',
              border: '3px solid var(--ink)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            <span>g: 9.8 / 1.6 / -9.8</span>
            <span>·</span>
            <span>μ: 0.8 / 0.05</span>
            <span>·</span>
            <span>600 frames</span>
          </div>
        </aside>
      </section>

      <section className="pillar-grid">
        <article className="cartoon-card" style={{ background: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)' }}>
          <div className="ribbon-wrap ribbon-wood" style={{ fontSize: '0.86rem', padding: '6px 16px' }}>
            <Zap size={15} /> VÙNG 1 · CƠ HỌC
          </div>
          <h3 style={{ marginTop: 12, fontSize: '1.18rem' }}>Xưởng Cơ Học Archimedes</h3>
          <p style={{ marginTop: 6, color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
            Tháp gỗ bánh răng, cân thủy lực 50kg, bật trọng lực Mặt Trăng và đường trượt băng
            ma sát thấp!
          </p>
        </article>

        <article className="cartoon-card" style={{ background: 'linear-gradient(180deg, #f0f9ff 0%, #bae6fd 100%)' }}>
          <div className="ribbon-wrap ribbon-optics" style={{ fontSize: '0.86rem', padding: '6px 16px' }}>
            <Sparkles size={15} /> VÙNG 2 · QUANG HỌC
          </div>
          <h3 style={{ marginTop: 12, fontSize: '1.18rem' }}>Đỉnh Cao Quang Học</h3>
          <p style={{ marginTop: 6, color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
            Đài thiên văn đá trắng dưới trời sao — xoay gương 30°/45°/60° dẫn tia laser rực sáng
            i = i′!
          </p>
        </article>

        <article className="cartoon-card" style={{ background: 'linear-gradient(180deg, #faf5ff 0%, #e9d5ff 100%)' }}>
          <div className="ribbon-wrap ribbon-quantum" style={{ fontSize: '0.86rem', padding: '6px 16px' }}>
            <Timer size={15} /> VÙNG 3 · LƯỢNG TỬ
          </div>
          <h3 style={{ marginTop: 12, fontSize: '1.18rem' }}>Tháp Lượng Tử</h3>
          <p style={{ marginTop: 6, color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
            Ống năng lượng bong bóng, đảo ngược trọng lực -9.8 m/s² và giải mật mã Fibonacci!
          </p>
        </article>
      </section>
    </div>
  );
}
