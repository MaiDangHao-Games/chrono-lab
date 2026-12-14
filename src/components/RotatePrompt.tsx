import { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function RotatePrompt() {
  const screen = useAppStore((s) => s.screen);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 860;
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortraitMobile(mobile && portrait);
      if (!portrait) setDismissed(false);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (dismissed || !isPortraitMobile || (screen !== 'arena' && screen !== 'lab')) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(30, 27, 75, 0.85)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div className="cartoon-card" style={{ maxWidth: 420, textAlign: 'center' }}>
        <div
          style={{
            width: 66,
            height: 66,
            borderRadius: 20,
            background: '#fef08a',
            border: '3.5px solid var(--ink)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 12px',
            transform: 'rotate(90deg)',
          }}
        >
          <Smartphone size={30} color="#1e1b4b" />
        </div>
        <h2 style={{ fontSize: '1.35rem' }}>Xoay Ngang Điện Thoại Nhé!</h2>
        <p style={{ marginTop: 8, fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
          Chơi ở chế độ ngang (Landscape) giúp màn hình 16:9 rộng rãi và bấm cụm phím ảo mượt hơn.
          Trên iOS Safari, hãy chọn <strong>Chia sẻ → Thêm vào MH chính</strong> để ẩn thanh địa chỉ!
        </p>
        <button
          type="button"
          className="game-btn game-btn-gold game-btn-sm"
          style={{ marginTop: 16 }}
          onClick={() => setDismissed(true)}
        >
          Vẫn chơi ở chế độ dọc
        </button>
      </div>
    </div>
  );
}
