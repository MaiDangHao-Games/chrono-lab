import type { ZoneId } from '../../data/zones';

interface LevelThumbnailProps {
  zoneId: ZoneId;
  levelCode: string;
}

export function LevelThumbnail({ zoneId, levelCode }: LevelThumbnailProps) {
  if (zoneId === 'mechanics') {
    return (
      <svg viewBox="0 0 240 135" width="100%" height="100%" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`sky-${levelCode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>
        </defs>
        <rect width="240" height="135" fill={`url(#sky-${levelCode})`} />
        {/* Fluffy clouds */}
        <ellipse cx="52" cy="30" rx="22" ry="10" fill="#ffffff" opacity="0.92" />
        <ellipse cx="64" cy="26" rx="14" ry="10" fill="#ffffff" opacity="0.92" />
        <ellipse cx="182" cy="36" rx="24" ry="10" fill="#ffffff" opacity="0.9" />
        {/* Rotating Brass Gear */}
        <g transform="translate(194, 78)">
          <circle r="18" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="3" />
          <circle r="7" fill="#fef3c7" stroke="#1e1b4b" strokeWidth="2.5" />
        </g>
        {/* Ground & Grass */}
        <rect x="0" y="102" width="240" height="33" fill="#b45309" stroke="#1e1b4b" strokeWidth="3" />
        <rect x="0" y="96" width="240" height="12" fill="#22c55e" stroke="#1e1b4b" strokeWidth="2.5" />
        {/* Wooden Platform */}
        <rect x="86" y="64" width="68" height="14" rx="6" fill="#d97706" stroke="#1e1b4b" strokeWidth="3" />
        {/* 50kg Crate */}
        <rect x="34" y="70" width="26" height="26" rx="4" fill="#fbbf24" stroke="#1e1b4b" strokeWidth="3" />
        <text x="47" y="87" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1e1b4b">50kg</text>
        {/* Hydraulic Scale */}
        <rect x="116" y="88" width="38" height="8" rx="3" fill="#fb7185" stroke="#1e1b4b" strokeWidth="2.5" />
        {/* Mini Hologram Clone */}
        <rect x="128" y="42" width="14" height="20" rx="5" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.2" opacity="0.85" />
      </svg>
    );
  }

  if (zoneId === 'optics') {
    return (
      <svg viewBox="0 0 240 135" width="100%" height="100%" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`opt-${levelCode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <rect width="240" height="135" fill={`url(#opt-${levelCode})`} />
        {/* Stars */}
        <circle cx="34" cy="24" r="2.5" fill="#fde047" />
        <circle cx="96" cy="18" r="2" fill="#ffffff" />
        <circle cx="164" cy="26" r="3" fill="#fde047" />
        <circle cx="212" cy="20" r="2" fill="#ffffff" />
        {/* White Marble Observatory Dome */}
        <path d="M150 100 A38 38 0 0 1 226 100 Z" fill="#f8fafc" stroke="#1e1b4b" strokeWidth="3" />
        <rect x="0" y="100" width="240" height="35" fill="#cbd5e1" stroke="#1e1b4b" strokeWidth="3" />
        {/* Neon Laser Beam reflecting at 45° */}
        <line x1="22" y1="74" x2="118" y2="74" stroke="#fb7185" strokeWidth="5" strokeLinecap="round" />
        <line x1="118" y1="74" x2="178" y2="28" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
        {/* Mirror */}
        <line x1="106" y1="88" x2="130" y2="60" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
        <line x1="106" y1="88" x2="130" y2="60" stroke="#1e1b4b" strokeWidth="2" strokeLinecap="round" />
        {/* Crystal Sensor */}
        <polygon points="184,18 194,30 184,42 174,30" fill="#34d399" stroke="#1e1b4b" strokeWidth="2.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 135" width="100%" height="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`qtm-${levelCode}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="240" height="135" fill={`url(#qtm-${levelCode})`} />
      {/* Energy Tube with Bubbles */}
      <rect x="28" y="24" width="26" height="76" rx="12" fill="rgba(255,255,255,0.28)" stroke="#1e1b4b" strokeWidth="3" />
      <circle cx="41" cy="78" r="5" fill="#67e8f9" />
      <circle cx="44" cy="56" r="4" fill="#fde047" />
      <circle cx="38" cy="40" r="3" fill="#ffffff" />
      {/* Floating Crystals */}
      <polygon points="116,28 128,48 116,68 104,48" fill="#f472b6" stroke="#1e1b4b" strokeWidth="3" />
      {/* Time Portal */}
      <circle cx="186" cy="64" r="24" fill="#c084fc" stroke="#1e1b4b" strokeWidth="3.5" />
      <circle cx="186" cy="64" r="13" fill="#fde047" stroke="#1e1b4b" strokeWidth="2.5" />
      {/* Quantum Floor */}
      <rect x="0" y="100" width="240" height="35" fill="#312e81" stroke="#1e1b4b" strokeWidth="3" />
      <rect x="0" y="96" width="240" height="8" fill="#22d3ee" stroke="#1e1b4b" strokeWidth="2" />
    </svg>
  );
}
