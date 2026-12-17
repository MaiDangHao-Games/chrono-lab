import { useEffect, useRef, useState } from 'react';
import { Copy, FlaskConical, Gauge, RotateCcw, RotateCw, Sparkles, Zap } from 'lucide-react';
import { ChronoPhysicsEngine } from '../engine/physicsEngine';
import { renderEngineFrame } from '../engine/renderer';
import type { HudSnapshot, InputState } from '../engine/types';
import { LEVELS } from '../levels/levelsData';
import { useAppStore, type FrictionPreset, type GravityPreset } from '../store/useAppStore';
import { MobileGamepadOverlay, type TouchInputRef } from './MobileGamepadOverlay';

export function PhysicsLabScreen() {
  const cssLandscape = useAppStore((s) => s.cssLandscape);
  const setCssLandscape = useAppStore((s) => s.setCssLandscape);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChronoPhysicsEngine | null>(null);
  const touchRef = useRef<TouchInputRef>({
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
  });

  const [hud, setHud] = useState<HudSnapshot>({
    clonesLeft: 99,
    physicsShiftsLeft: 99,
    gravity: 9.8,
    friction: 0.8,
    cloneMode: 'idle',
    cloneTimerSec: 10,
    elapsedSec: 0,
    invertedControlsSec: 0,
    portalUnlocked: true,
    nearMirrorId: null,
    mathProgress: '',
    fps: 60,
    tutorialStep: 0,
    coreModalOpen: false,
    levelCompleted: false,
    earnedStars: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new ChronoPhysicsEngine(LEVELS.sandbox, (snap) => setHud(snap));
    engineRef.current = engine;

    const keys = new Set<string>();
    let jumpJustPressed = false;

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!keys.has(code)) {
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') jumpJustPressed = true;
        if (code === 'KeyR') engine.triggerRecordOrRewind();
        if (code === 'KeyG') engine.cycleGravity();
        if (code === 'KeyF') engine.toggleFriction();
        if (code === 'KeyE') engine.rotateMirror();
      }
      keys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onVisibility = () => {
      if (document.hidden) {
        keys.clear();
        touchRef.current.left = false;
        touchRef.current.right = false;
        touchRef.current.jumpHeld = false;
        touchRef.current.jumpPressed = false;
      }
      engine.setAutoPaused(document.hidden);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const tIn = touchRef.current;
      const input: InputState = {
        left: keys.has('KeyA') || keys.has('ArrowLeft') || tIn.left,
        right: keys.has('KeyD') || keys.has('ArrowRight') || tIn.right,
        jumpHeld: keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp') || tIn.jumpHeld,
        jumpPressed: jumpJustPressed || tIn.jumpPressed,
      };
      jumpJustPressed = false;
      tIn.jumpPressed = false;
      engine.update(dt, input);
      renderEngineFrame(ctx, engine.getRenderState(), useAppStore.getState().settings.characterSkin);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;
    const rect = canvas.getBoundingClientRect();
    let canvasX: number;
    let canvasY: number;
    if (cssLandscape) {
      canvasX = ((e.clientY - rect.top) / rect.height) * canvas.width;
      canvasY = ((rect.right - e.clientX) / rect.width) * canvas.height;
    } else {
      canvasX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      canvasY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    }
    engine.handleCanvasClick(canvasX + engine.cameraX, canvasY + engine.cameraY);
  };

  return (
    <div>
      <div
        className="cartoon-card arena-header-card"
        style={{
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <span className="sticker-badge">
            <FlaskConical size={14} /> SANDBOX ENGINE TRỰC TIẾP
          </span>
          <h1 style={{ fontSize: '1.75rem', marginTop: 8 }}>Phòng Lab Thử Nghiệm Vật Lý</h1>
          <p style={{ color: 'var(--ink-soft)', fontWeight: 700, marginTop: 2 }}>
            Chạy nhảy (A/D + Space), đẩy hộp 30kg/50kg lên cân, ghi Bản sao (R) và xoay gương
            (E/Click) không giới hạn lượt!
          </p>
        </div>

        <button
          type="button"
          className={`game-btn game-btn-sm ${cssLandscape ? 'game-btn-gold' : 'game-btn-cream'}`}
          onClick={() => setCssLandscape(!cssLandscape)}
        >
          <RotateCw size={15} /> {cssLandscape ? 'Thoát Xoay Ngang' : 'Xoay Ngang (iOS)'}
        </button>
      </div>

      <div className="lab-layout">
        <div className={`canvas-stage ${cssLandscape ? 'css-landscape-active' : ''}`}>
          <canvas ref={canvasRef} width={1280} height={720} onClick={handleCanvasClick} />
          {cssLandscape && (
            <button
              type="button"
              className="game-btn game-btn-gold game-btn-sm"
              style={{ position: 'absolute', top: 12, right: 14, zIndex: 20 }}
              onClick={() => setCssLandscape(false)}
            >
              <RotateCw size={14} /> Thoát xoay
            </button>
          )}
          <MobileGamepadOverlay
            touchRef={touchRef}
            recording={hud.cloneMode === 'recording'}
            nearMirror={Boolean(hud.nearMirrorId)}
            onRecord={() => engineRef.current?.triggerRecordOrRewind()}
            onGravity={() => engineRef.current?.cycleGravity()}
            onFriction={() => engineRef.current?.toggleFriction()}
            onRotateMirror={() => engineRef.current?.rotateMirror()}
          />
        </div>

        <aside className="cartoon-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 16 }}>Bảng Công Tắc Quy Luật</h2>

          <div className="control-group">
            <span className="control-label">
              <Zap size={14} style={{ verticalAlign: 'middle' }} /> TRỌNG LỰC (g)
            </span>
            <div className="segmented-row">
              {([9.8, 1.6, -9.8] as GravityPreset[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`game-btn game-btn-sm ${
                    hud.gravity === val ? 'game-btn-gold' : 'game-btn-cream'
                  }`}
                  onClick={() => engineRef.current?.cycleGravity(val)}
                >
                  {val === 9.8 ? 'Trái Đất 9.8' : val === 1.6 ? 'Mặt Trăng 1.6' : 'Đảo -9.8'}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">
              <Gauge size={14} style={{ verticalAlign: 'middle' }} /> HỆ SỐ MA SÁT (μ)
            </span>
            <div className="segmented-row">
              {([0.8, 0.05] as FrictionPreset[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`game-btn game-btn-sm ${
                    hud.friction === val ? 'game-btn-sky' : 'game-btn-cream'
                  }`}
                  onClick={() => engineRef.current?.toggleFriction(val)}
                >
                  {val === 0.8 ? 'Tiêu chuẩn (0.8)' : 'Băng trơn (0.05)'}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">
              <Sparkles size={14} style={{ verticalAlign: 'middle' }} /> TƯƠNG TÁC NHANH
            </span>
            <div className="segmented-row">
              <button
                type="button"
                className={`game-btn game-btn-sm ${
                  hud.cloneMode === 'recording' ? 'game-btn-coral' : 'game-btn-sky'
                }`}
                onClick={() => engineRef.current?.triggerRecordOrRewind()}
              >
                <Copy size={14} />{' '}
                {hud.cloneMode === 'recording'
                  ? `Tua lại (${hud.cloneTimerSec.toFixed(1)}s)`
                  : 'Ghi Bản Sao 10s (R)'}
              </button>
              <button
                type="button"
                className="game-btn game-btn-violet game-btn-sm"
                onClick={() => engineRef.current?.rotateMirror('sm1')}
              >
                Xoay Gương (30°/45°/60°)
              </button>
            </div>
          </div>

          <button
            type="button"
            className="game-btn game-btn-coral game-btn-sm"
            style={{ width: '100%', marginTop: 8 }}
            onClick={() => engineRef.current?.resetLevel()}
          >
            <RotateCcw size={15} /> Đặt Lại Phòng Lab
          </button>
        </aside>
      </div>
    </div>
  );
}
