import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Gauge,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export interface TouchInputRef {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
}

interface MobileGamepadOverlayProps {
  touchRef: React.MutableRefObject<TouchInputRef>;
  recording: boolean;
  nearMirror: boolean;
  onRecord: () => void;
  onGravity: () => void;
  onFriction: () => void;
  onRotateMirror: () => void;
}

export function MobileGamepadOverlay({
  touchRef,
  recording,
  nearMirror,
  onRecord,
  onGravity,
  onFriction,
  onRotateMirror,
}: MobileGamepadOverlayProps) {
  const mode = useAppStore((s) => s.settings.mobileControls);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window ||
          navigator.maxTouchPoints > 0 ||
          window.matchMedia('(pointer: coarse)').matches);
      setIsTouchDevice(coarse);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const visible = mode === 'always' || (mode === 'auto' && isTouchDevice);
  if (!visible) return null;

  const setDir = (dir: 'left' | 'right', down: boolean) => {
    touchRef.current[dir] = down;
  };

  const setJump = (down: boolean) => {
    if (down && !touchRef.current.jumpHeld) {
      touchRef.current.jumpPressed = true;
    }
    touchRef.current.jumpHeld = down;
  };

  return (
    <div className="mobile-gamepad-layer" aria-label="Cụm phím ảo cảm ứng">
      {/* Left D-Pad */}
      <div className="gamepad-dpad">
        <button
          type="button"
          className="touch-pad-btn"
          aria-label="Di chuyển trái"
          onPointerDown={(e) => {
            e.preventDefault();
            setDir('left', true);
          }}
          onPointerUp={() => setDir('left', false)}
          onPointerCancel={() => setDir('left', false)}
          onPointerLeave={() => setDir('left', false)}
        >
          <ArrowLeft size={26} />
        </button>
        <button
          type="button"
          className="touch-pad-btn"
          aria-label="Di chuyển phải"
          onPointerDown={(e) => {
            e.preventDefault();
            setDir('right', true);
          }}
          onPointerUp={() => setDir('right', false)}
          onPointerCancel={() => setDir('right', false)}
          onPointerLeave={() => setDir('right', false)}
        >
          <ArrowRight size={26} />
        </button>
      </div>

      {/* Right Action Cluster */}
      <div className="gamepad-actions">
        <div className="gamepad-subrow">
          {nearMirror && (
            <button
              type="button"
              className="touch-skill-btn touch-skill-violet"
              onPointerDown={(e) => {
                e.preventDefault();
                onRotateMirror();
              }}
              aria-label="Xoay gương"
            >
              <Sparkles size={18} />
            </button>
          )}
          <button
            type="button"
            className="touch-skill-btn touch-skill-gold"
            onPointerDown={(e) => {
              e.preventDefault();
              onGravity();
            }}
            aria-label="Đổi Trọng lực"
          >
            <Zap size={18} />
          </button>
          <button
            type="button"
            className="touch-skill-btn touch-skill-violet"
            onPointerDown={(e) => {
              e.preventDefault();
              onFriction();
            }}
            aria-label="Đổi Ma sát"
          >
            <Gauge size={18} />
          </button>
          <button
            type="button"
            className={`touch-skill-btn ${recording ? 'touch-skill-coral' : 'touch-skill-sky'}`}
            onPointerDown={(e) => {
              e.preventDefault();
              onRecord();
            }}
            aria-label="Ghi hình Bản sao 10s"
          >
            <Copy size={18} />
          </button>
        </div>

        <button
          type="button"
          className="touch-jump-btn"
          aria-label="Nhảy"
          onPointerDown={(e) => {
            e.preventDefault();
            setJump(true);
          }}
          onPointerUp={() => setJump(false)}
          onPointerCancel={() => setJump(false)}
          onPointerLeave={() => setJump(false)}
        >
          <ArrowUp size={30} />
        </button>
      </div>
    </div>
  );
}
