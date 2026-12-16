import { useState } from 'react';
import { Clock, Sparkles } from 'lucide-react';
import { findLevelById, ZONES, type ZoneId } from '../data/zones';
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
        <g transform="translate(1096, 178)">
          <g style={{ animation: 'spinSlow 12s linear infinite' }}>
            <circle r="34" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="4" />
            <circle r="12" fill="#fef3c7" stroke="#1e1b4b" strokeWidth="3" />
          </g>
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
        <circle cx="520" cy="48" r="4" fill="#fde047" />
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
  const openLevel = useAppStore((s) => s.openLevel);

  const initialZone = findLevelById(activeLevelId).zone.id;
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>(initialZone);

  const getStars = (levelId: string) => levelProgress[levelId]?.stars ?? 0;
  const getBestTime = (levelId: string) => levelProgress[levelId]?.bestTimeSec ?? null;

  const totalStars = ZONES.reduce(
    (sum, z) => sum + z.levels.reduce((s2, l) => s2 + getStars(l.id), 0),
    0
  );
  const maxStars = ZONES.reduce((sum, z) => sum + z.levels.length * 3, 0);

  const zone = ZONES.find((z) => z.id === selectedZoneId) ?? ZONES[0];
  const zoneStars = zone.levels.reduce((sum, l) => sum + getStars(l.id), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Clean 3-World Tab Switcher + Total Stars */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div className="segmented-row">
          {ZONES.map((z) => {
            const active = z.id === selectedZoneId;
            const btnClass =
              !active
                ? 'game-btn-cream'
                : z.id === 'mechanics'
                ? 'game-btn-gold'
                : z.id === 'optics'
                ? 'game-btn-sky'
                : 'game-btn-violet';
            return (
              <button
                key={z.id}
                type="button"
                className={`game-btn game-btn-sm ${btnClass}`}
                onClick={() => setSelectedZoneId(z.id)}
              >
                Vùng {z.order} · {z.id === 'mechanics' ? 'Cơ Học' : z.id === 'optics' ? 'Quang Học' : 'Lượng Tử'}
              </button>
            );
          })}
        </div>

        <div className="sticker-badge" style={{ fontSize: '0.92rem', padding: '7px 14px' }}>
          ★ {totalStars} / {maxStars}
        </div>
      </div>

      {/* Single Focused Overworld Land */}
      <section className={`world-land world-land-${zone.id}`}>
        <WorldScenery zoneId={zone.id} />

        <div className="world-land-inner">
          <div className="world-map-header">
            <div className={`ribbon-wrap ${zone.ribbonClass}`}>
              <Sparkles size={17} />
              <span>{zone.name}</span>
            </div>
            <div className="sticker-badge" style={{ fontSize: '0.88rem' }}>
              ★ {zoneStars} / {zone.levels.length * 3}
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
                  onClick={() => openLevel(level.id)}
                  title={`Chơi Màn ${level.code}: ${level.name}`}
                >
                  {isSelected && (
                    <div className="map-chibi-pin">
                      <ChibiHero size={58} />
                    </div>
                  )}

                  <div className="node-thumb-frame">
                    <LevelThumbnail zoneId={zone.id} levelCode={level.code} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="sticker-badge">Màn {level.code}</span>
                    <StarRating earned={earnedStars} size={22} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ fontSize: '1.04rem', color: 'var(--ink)' }}>{level.name}</h3>
                    {bestTime !== null && (
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: '#0284c7',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          flexShrink: 0,
                        }}
                      >
                        <Clock size={12} /> {bestTime}s
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
