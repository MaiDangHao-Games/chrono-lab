import { useEffect, useState } from 'react';
import { RotateCw, Smartphone } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function RotatePrompt() {
  const screen = useAppStore((s) => s.screen);
  const cssLandscape = useAppStore((s) => s.cssLandscape);
  const setCssLandscape = useAppStore((s) => s.setCssLandscape);

  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const isIOS = detectIOS();

  useEffect(() => {
    const check = () => {
      const w = window.visualViewport?.width ?? window.innerWidth;
      const h = window.visualViewport?.height ?? window.innerHeight;
      const mobile = Math.min(w, h) < 860;
      const portrait = h > w;
      setIsPortraitMobile(mobile && portrait);
      if (!portrait) {
        setDismissed(false);
        // Nếu người dùng đã xoay ngang máy thật thì tắt xoay giả CSS
        setCssLandscape(false);
      }
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    window.visualViewport?.addEventListener('resize', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      window.visualViewport?.removeEventListener('resize', check);
    };
  }, [setCssLandscape]);

  if (
    dismissed ||
    cssLandscape ||
    !isPortraitMobile ||
    (screen !== 'arena' && screen !== 'lab')
  ) {
    return null;
  }

  const handleForceLandscape = async () => {
    // Thử khóa xoay ngang gốc trên Android Chrome trước
    try {
      const ori = window.screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (!isIOS && ori?.lock) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        await ori.lock('landscape');
        return;
      }
    } catch {
      // iOS Safari hoặc trình duyệt chặn lock -> dùng xoay CSS 90° toàn màn hình
    }
    setCssLandscape(true);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(30, 27, 75, 0.88)',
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
        <h2 style={{ fontSize: '1.35rem' }}>Chơi Ở Chế Độ Ngang (Landscape)</h2>
        <p
          style={{
            marginTop: 8,
            fontSize: '0.88rem',
            fontWeight: 700,
            color: 'var(--ink-soft)',
            lineHeight: 1.5,
          }}
        >
          Hãy xoay ngang điện thoại, hoặc bấm nút bên dưới để{' '}
          <strong>xoay ngang màn hình game tự động (hỗ trợ đầy đủ iOS Safari ngay cả khi đang khóa xoay dọc)</strong>!
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <button
            type="button"
            className="game-btn game-btn-green"
            style={{ width: '100%' }}
            onClick={handleForceLandscape}
          >
            <RotateCw size={18} /> Xoay Ngang Ngay (iOS / Android)
          </button>

          <button
            type="button"
            className="game-btn game-btn-cream game-btn-sm"
            style={{ width: '100%' }}
            onClick={() => setDismissed(true)}
          >
            Vẫn chơi ở chế độ dọc
          </button>
        </div>

        <p style={{ marginTop: 12, fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>
          Mẹo iOS Safari: Chọn <strong>Chia sẻ → Thêm vào MH chính</strong> để ẩn hoàn toàn thanh địa chỉ!
        </p>
      </div>
    </div>
  );
}
