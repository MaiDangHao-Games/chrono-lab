import type { CSSProperties } from 'react';
import { useAppStore } from '../../store/useAppStore';

interface ChibiHeroProps {
  size?: number;
  hologram?: boolean;
}

/**
 * Hiển thị nhân vật Pixel Adventure 1 thật (Idle 32x32, 11 frames) cho Trang chủ, Đăng nhập & Bản đồ.
 */
export function ChibiHero({ size = 64, hologram = false }: ChibiHeroProps) {
  const skin = useAppStore((s) => s.settings.characterSkin);
  const spriteUrl = encodeURI(`/Free/Main Characters/${skin}/Idle (32x32).png`);

  const style = {
    width: size,
    height: size,
    backgroundImage: `url("${spriteUrl}")`,
    backgroundSize: `${size * 11}px ${size}px`,
    backgroundRepeat: 'no-repeat',
    imageRendering: 'pixelated',
    '--sprite-end': `${-size * 11}px`,
    filter: hologram
      ? 'hue-rotate(155deg) saturate(1.8) brightness(1.15) drop-shadow(0 0 8px rgba(56,189,248,0.9))'
      : 'drop-shadow(0 4px 0 rgba(30,27,75,0.4))',
    opacity: hologram ? 0.8 : 1,
    animation: 'pixelIdle11 0.85s steps(11) infinite',
  } as CSSProperties;

  return (
    <div
      className="pixel-hero-sprite"
      style={style}
      aria-label={hologram ? `${skin} Hologram` : skin}
    />
  );
}
