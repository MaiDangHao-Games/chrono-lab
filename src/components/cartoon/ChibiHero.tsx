interface ChibiHeroProps {
  size?: number;
  hologram?: boolean;
}

export function ChibiHero({ size = 56, hologram = false }: ChibiHeroProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className="chibi-float"
      style={{
        filter: hologram
          ? 'drop-shadow(0 0 8px rgba(56,189,248,0.85))'
          : 'drop-shadow(0 4px 0 rgba(30,27,75,0.35))',
        opacity: hologram ? 0.85 : 1,
      }}
    >
      {/* Shadow */}
      <ellipse cx="40" cy="74" rx="18" ry="5" fill="rgba(30,27,75,0.22)" />
      {/* Lab Coat Body */}
      <rect
        x="24"
        y="44"
        width="32"
        height="24"
        rx="10"
        fill={hologram ? '#7dd3fc' : '#ffffff'}
        stroke="#1e1b4b"
        strokeWidth="3.5"
      />
      {/* Cyan Scarf */}
      <path
        d="M24 46C30 51 50 51 56 46"
        stroke={hologram ? '#38bdf8' : '#0ea5e9'}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Time-Watch Glowing Belt */}
      <circle cx="40" cy="57" r="5" fill="#fde047" stroke="#1e1b4b" strokeWidth="2.5" />
      {/* Boots */}
      <rect x="26" y="64" width="11" height="8" rx="4" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="3" />
      <rect x="43" y="64" width="11" height="8" rx="4" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="3" />
      {/* Head */}
      <circle
        cx="40"
        cy="28"
        r="18"
        fill={hologram ? '#bae6fd' : '#fde68a'}
        stroke="#1e1b4b"
        strokeWidth="3.5"
      />
      {/* Spiky Hair */}
      <path
        d="M22 25C22 12 34 6 44 9C52 11 58 17 58 25C52 20 46 18 40 19C34 18 27 20 22 25Z"
        fill={hologram ? '#0284c7' : '#7c3aed'}
        stroke="#1e1b4b"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Brass Goggles on Forehead */}
      <circle cx="33" cy="18" r="6" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.8" />
      <circle cx="47" cy="18" r="6" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.8" />
      <circle cx="31.5" cy="16.5" r="2" fill="#ffffff" />
      <circle cx="45.5" cy="16.5" r="2" fill="#ffffff" />
      {/* Happy Eyes & Smile */}
      <circle cx="34" cy="31" r="2.6" fill="#1e1b4b" />
      <circle cx="46" cy="31" r="2.6" fill="#1e1b4b" />
      <path
        d="M35 37C37.5 40 42.5 40 45 37"
        stroke="#1e1b4b"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Rosy Cheeks */}
      <circle cx="28" cy="34" r="2.8" fill="#fb7185" opacity="0.55" />
      <circle cx="52" cy="34" r="2.8" fill="#fb7185" opacity="0.55" />
    </svg>
  );
}
