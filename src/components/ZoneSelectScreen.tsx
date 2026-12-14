import { Clock, Copy, MapPin, Play, Sparkles } from 'lucide-react';
import { ZONES, type ZoneId } from '../data/zones';
import { useAppStore } from '../store/useAppStore';
import { ChibiHero } from './cartoon/ChibiHero';
import { LevelThumbnail } from './cartoon/LevelThumbnail';
import { StarRating } from './cartoon/StarRating';

function WorldScenery({ zoneId }: { zoneId: ZoneId }) {
  if (zoneId === 'mechanics') {
    return (
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.9 }}
      >
        <ellipse cx="140" cy="48" rx="46" ry="18" fill="#ffffff" opacity="0.88" />
        <ellipse cx="170" cy="40" rx="28" ry="18" fill="#ffffff" opacity="0.88" />
        <ellipse cx="960" cy="54" rx="52" ry="18" fill="#ffffff" opacity="0.85" />
        <rect x="1070" y="96" width="54" height="164" rx="14" fill="#38bdf8" opacity="0.7" />
        <rect x="1084" y="96" width="12" height="164" fill="#e0f2fe" opacity="0.7" />
        <g transform="translate(1096, 178)">
          <g style={{ animation: 'spinSlow 12s linear infinite' }}>
            <circle r="34" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="4" />
            <circle r="12" fill="#fef3c7" stroke="#1e1b4b" strokeWidth="3" />
          </g>
        </g>
        <g style={{ transformOrigin: '60px 180px', animation: 'swayGrass 3s ease-in-out infinite' }}>
          <path d="M40 190 Q52 156 64 190 Q74 162 84 190 Z" fill="#16a34a" />
        </g>
      </svg>
    );
  }

  if (zoneId === 'optics') {
    return (
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.9 }}
      >
        <circle cx="110" cy="42" r="4" fill="#fde047" />
        <circle cx="290" cy="28" r="3" fill="#ffffff" />
        <circle cx="520" cy="48" r="4" fill="#fde047" />
        <circle cx="810" cy="34" r="3.5" fill="#ffffff" />
        <circle cx="1040" cy="46" r="4.5" fill="#fde047" />
        <path d="M1010 185 A70 70 0 0 1 1150 185 Z" fill="#f8fafc" stroke="#1e1b4b" strokeWidth="4" />
        <line x1="60" y1="70" x2="430" y2="128" stroke="#fde047" strokeWidth="4" strokeDasharray="10 8" opacity="0.75" />
        <line x1="430" y1="128" x2="1080" y2="52" stroke="#67e8f9" strokeWidth="4" opacity="0.8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="none"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.9 }}
    >
      <polygon points="56,210 84,115 112,210" fill="#c084fc" stroke="#1e1b4b" strokeWidth="3.5" opacity="0.85" />
      <polygon points="1090,210 1124,100 1158,210" fill="#22d3ee" stroke="#1e1b4b" strokeWidth="3.5" opacity="0.85" />
      <g style={{ animation: 'bubbleRise 3.5s ease-in-out infinite' }}>
        <circle cx="1050" cy="140" r="8" fill="#67e8f9" />
        <circle cx="1068" cy="170" r="5" fill="#fde047" />
      </g>
      <g transform="translate(1120, 62)">
        <g style={{ animation: 'spinReverse 8s linear infinite' }}>
          <circle r="28" fill="none" stroke="#f472b6" strokeWidth="5" strokeDasharray="12 8" />
        </g>
      </g>
    </svg>
  );
}

export function ZoneSelectScreen() {
  const activeLevelId = useAppStore((s) => s.activeLevelId);
  const levelProgress = useAppStore((s) => s.levelProgress);
  const selectLevelOnMap = useAppStore((s) => s.selectLevelOnMap);
  const openLevel = useAppStore((s) => s.openLevel);

  const getStars = (levelId: string) => levelProgress[levelId]?.stars ?? 0;
  const getBestTime = (levelId: string) => levelProgress[levelId]?.bestTimeSec ?? null;

  const totalStars = ZONES.reduce(
    (sum, z) => sum + z.levels.reduce((s2, l) => s2 + getStars(l.id), 0),
    0
  );
  const maxStars = ZONES.reduce((sum, z) => sum + z.levels.length * 3, 0);

  return (
    <div>
      <div
        className="cartoon-card"
        style={{
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          background: 'linear-gradient(180deg, #ffffff 0%, #fef3c7 100%)',
        }}
      >
        <div>
          <span className="sticker-badge">
            <MapPin size={14} /> BẢN ĐỒ HÀNH TRÌNH OVERWORLD
          </span>
          <h1 style={{ fontSize: '1.9rem', marginTop: 8 }}>
            Chọn Vùng Đất &amp; Màn Phiêu Lưu
          </h1>
          <p style={{ color: 'var(--ink-soft)', fontWeight: 700, marginTop: 4 }}>
            Bấm vào bất kỳ cột mốc nào để đưa nhà khoa học Chibi tới đó, rồi nhấn{' '}
            <strong>CHƠI NGAY!</strong>
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 18px',
            borderRadius: 20,
            background: '#ffffff',
            border: '3px solid var(--ink)',
            boxShadow: '0 5px 0 var(--ink)',
          }}
        >
          <StarRating earned={3} size={24} />
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
              TỔNG SAO THU THẬP
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              {totalStars} / {maxStars} Sao
            </div>
          </div>
        </div>
      </div>

      <div className="world-stack">
        {ZONES.map((zone) => {
          const zoneStars = zone.levels.reduce((sum, l) => sum + getStars(l.id), 0);
          return (
            <section key={zone.id} className={`world-land world-land-${zone.id}`}>
              <WorldScenery zoneId={zone.id} />

              <div className="world-land-inner">
                <div className="world-map-header">
                  <div>
                    <div className={`ribbon-wrap ${zone.ribbonClass}`}>
                      <Sparkles size={18} />
                      <span>
                        {zone.era} — {zone.name}
                      </span>
                    </div>
                    <p
                      style={{
                        marginTop: 10,
                        maxWidth: 720,
                        fontWeight: 800,
                        fontSize: '0.94rem',
                        color: zone.id === 'mechanics' ? '#1e1b4b' : '#ffffff',
                        textShadow:
                          zone.id === 'mechanics'
                            ? '0 1px 0 rgba(255,255,255,0.75)'
                            : '0 2px 0 rgba(30,27,75,0.65)',
                      }}
                    >
                      {zone.description}
                    </p>
                  </div>

                  <div className="sticker-badge" style={{ fontSize: '0.9rem', padding: '7px 14px' }}>
                    ★ {zoneStars} / {zone.levels.length * 3} Sao
                  </div>
                </div>

                <div className="overworld-path-row">
                  <svg className="overworld-trail-svg" viewBox="0 0 1000 180" preserveAspectRatio="none">
                    <path
                      d="M 165 96 Q 330 30, 500 96 T 835 96"
                      fill="none"
                      stroke="#1e1b4b"
                      strokeWidth="12"
                      strokeDasharray="16 14"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                    <path
                      d="M 165 96 Q 330 30, 500 96 T 835 96"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="6"
                      strokeDasharray="16 14"
                      strokeLinecap="round"
                    />
                  </svg>

                  {zone.levels.map((level) => {
                    const isSelected = activeLevelId === level.id;
                    const earnedStars = getStars(level.id);
                    const bestTime = getBestTime(level.id);
                    return (
                      <article
                        key={level.id}
                        className={`map-node-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => selectLevelOnMap(level.id)}
                      >
                        {isSelected && (
                          <div className="map-chibi-pin" title="Vị trí hiện tại của bạn">
                            <ChibiHero size={62} />
                          </div>
                        )}

                        <div className="node-thumb-frame">
                          <LevelThumbnail zoneId={zone.id} levelCode={level.code} />
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span className="sticker-badge">MÀN {level.code}</span>
                          <StarRating earned={earnedStars} size={22} />
                        </div>

                        <h3 style={{ fontSize: '1.08rem', color: 'var(--ink)' }}>{level.name}</h3>
                        <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 700, flex: 1 }}>
                          {level.stemFocus}
                        </p>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: '#475569',
                            padding: '6px 10px',
                            borderRadius: 12,
                            background: '#f1f5f9',
                            border: '2px solid rgba(30,27,75,0.16)',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Copy size={12} /> {level.maxClones} Clone
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} />
                            {bestTime !== null ? `Kỷ lục ${bestTime}s` : `Par ${level.parTimeSec}s`}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="game-btn game-btn-green game-btn-sm"
                          style={{ width: '100%' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openLevel(level.id);
                          }}
                        >
                          <Play size={15} fill="#ffffff" /> CHƠI NGAY!
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
