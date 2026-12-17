import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Copy,
  FlaskConical,
  Gauge,
  HelpCircle,
  PauseCircle,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ChronoPhysicsEngine } from '../engine/physicsEngine';
import { renderEngineFrame } from '../engine/renderer';
import type { HudSnapshot, InputState } from '../engine/types';
import {
  BONUS_RECHARGE_QUESTIONS,
  getLevelDefinition,
  getNextLevelId,
} from '../levels/levelsData';
import { useAppStore } from '../store/useAppStore';
import { StarRating } from './cartoon/StarRating';
import { MobileGamepadOverlay, type TouchInputRef } from './MobileGamepadOverlay';

const SHORT_TUTORIAL: Record<number, string> = {
  1: 'A/D chạy, Space nhảy — đẩy hộp 50kg lên bàn cân!',
  2: 'Bấm R ghi hình 10s, đứng lên cân rồi bấm R lần nữa để Bản sao giữ cân!',
  3: 'Thử bấm G (Trọng lực) hoặc F (Băng trơn) trên góc dưới phải!',
  4: 'Cửa đã mở! Chạy vào Cổng Lõi Thời Gian để qua màn!',
};

export function GameArenaScreen() {
  const activeLevelId = useAppStore((s) => s.activeLevelId);
  const activeChallengeCode = useAppStore((s) => s.activeChallengeCode);
  const customQuestions = useAppStore((s) => s.customQuestions);
  const cssLandscape = useAppStore((s) => s.cssLandscape);
  const setCssLandscape = useAppStore((s) => s.setCssLandscape);
  const settings = useAppStore((s) => s.settings);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const setScreen = useAppStore((s) => s.setScreen);
  const openLevel = useAppStore((s) => s.openLevel);
  const recordLevelCompletion = useAppStore((s) => s.recordLevelCompletion);

  const cmsOverride = customQuestions.find((q) => q.levelId === activeLevelId);
  const levelDef = useMemo(() => {
    const base = getLevelDefinition(activeLevelId);
    if (!cmsOverride) return base;
    return {
      ...base,
      coreQuestion: {
        prompt: cmsOverride.prompt,
        formulaHint: cmsOverride.formulaHint,
        options: cmsOverride.options,
        correctIndex: cmsOverride.correctIndex,
        explanation: cmsOverride.explanation,
      },
    };
  }, [activeLevelId, cmsOverride]);
  const nextLevelId = getNextLevelId(activeLevelId);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChronoPhysicsEngine | null>(null);
  const touchRef = useRef<TouchInputRef>({
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
  });

  const [hud, setHud] = useState<HudSnapshot>({
    clonesLeft: levelDef.maxClones,
    physicsShiftsLeft: levelDef.maxPhysicsShifts,
    gravity: 9.8,
    friction: 0.8,
    cloneMode: 'idle',
    cloneTimerSec: 10,
    elapsedSec: 0,
    invertedControlsSec: 0,
    portalUnlocked: !levelDef.portalTriggerId,
    nearMirrorId: null,
    mathProgress: '',
    fps: 60,
    tutorialStep: levelDef.hasTutorial ? 1 : 0,
    coreModalOpen: false,
    levelCompleted: false,
    earnedStars: 0,
  });

  const [bonusModalOpen, setBonusModalOpen] = useState(false);
  const [bonusQIndex, setBonusQIndex] = useState(0);
  const [bonusFeedback, setBonusFeedback] = useState<string | null>(null);
  const [rechargeToast, setRechargeToast] = useState<string | null>(null);
  const [autoPaused, setAutoPaused] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [stemLens, setStemLens] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new ChronoPhysicsEngine(levelDef, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    setBonusModalOpen(false);
    setBonusFeedback(null);
    setRechargeToast(null);
    setAutoPaused(false);
    setShowHelp(false);

    const keys = new Set<string>();
    let jumpJustPressed = false;

    const clearInputs = () => {
      keys.clear();
      jumpJustPressed = false;
      touchRef.current.left = false;
      touchRef.current.right = false;
      touchRef.current.jumpHeld = false;
      touchRef.current.jumpPressed = false;
    };

    const triggerAutoPause = () => {
      if (engine.levelCompleted) return;
      clearInputs();
      engine.setAutoPaused(true);
      setAutoPaused(true);
    };

    const onVisibilityChange = () => {
      if (document.hidden) triggerAutoPause();
    };
    const onWindowBlur = () => triggerAutoPause();

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
        e.preventDefault();
      }
      if (!keys.has(code)) {
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
          jumpJustPressed = true;
        }
        if (code === 'KeyR') engine.triggerRecordOrRewind();
        if (code === 'KeyG') engine.cycleGravity();
        if (code === 'KeyF') engine.toggleFriction();
        if (code === 'KeyE') engine.rotateMirror();
        if (code === 'Tab') engine.resetLevel();
      }
      keys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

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
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      clearInputs();
      engine.dispose();
      engineRef.current = null;
    };
  }, [levelDef]);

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

  const handleAnswer = (idx: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = engine.submitCoreAnswer(idx);
    if (res.correct) {
      recordLevelCompletion({
        levelId: levelDef.id,
        levelCode: levelDef.code,
        levelName: levelDef.name,
        zoneId: levelDef.zoneId,
        stars: res.stars,
        timeSec: engine.elapsedSec,
        clonesUsed: engine.clonesUsed,
        coreWrongAttempts: Math.max(0, engine.coreAttempts - 1),
      });
    }
  };

  const openBonusModal = () => {
    const engine = engineRef.current;
    if (!engine || hud.coreModalOpen || hud.levelCompleted) return;
    setBonusQIndex((prev) => (prev + 1) % BONUS_RECHARGE_QUESTIONS.length);
    setBonusFeedback(null);
    setBonusModalOpen(true);
    engine.setPausedForBonus(true);
  };

  const closeBonusModal = () => {
    setBonusModalOpen(false);
    setBonusFeedback(null);
    engineRef.current?.setPausedForBonus(false);
  };

  const handleBonusAnswer = (optIdx: number) => {
    const q = BONUS_RECHARGE_QUESTIONS[bonusQIndex];
    if (optIdx === q.correctIndex) {
      engineRef.current?.rechargeResources(2, 2);
      setBonusModalOpen(false);
      setBonusFeedback(null);
      setRechargeToast('⚡ +2 Bản sao & +2 Vật lý!');
      window.setTimeout(() => setRechargeToast(null), 2600);
    } else {
      setBonusFeedback('Chưa đúng, thử câu tiếp theo nhé!');
      setBonusQIndex((prev) => (prev + 1) % BONUS_RECHARGE_QUESTIONS.length);
    }
  };

  const handleRecordClick = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (hud.cloneMode !== 'recording' && hud.clonesLeft <= 0 && !levelDef.sandbox) {
      openBonusModal();
      return;
    }
    engine.triggerRecordOrRewind();
  };

  const handleGravityClick = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (hud.physicsShiftsLeft <= 0 && !levelDef.sandbox) {
      openBonusModal();
      return;
    }
    engine.cycleGravity();
  };

  const handleFrictionClick = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (hud.physicsShiftsLeft <= 0 && !levelDef.sandbox) {
      openBonusModal();
      return;
    }
    engine.toggleFriction();
  };

  const tutText = hud.tutorialStep > 0 ? SHORT_TUTORIAL[hud.tutorialStep] : null;
  const isOutOfEnergy =
    !levelDef.sandbox && (hud.clonesLeft <= 0 || hud.physicsShiftsLeft <= 0);
  const activeBonusQ = BONUS_RECHARGE_QUESTIONS[bonusQIndex];

  return (
    <div className="arena-wrapper" style={{ maxWidth: 1180, margin: '0 auto' }}>
      <div className={`canvas-stage ${cssLandscape ? 'css-landscape-active' : ''}`}>
        <canvas ref={canvasRef} width={1280} height={720} onClick={handleCanvasClick} />

        {/* Clean Minimal Game HUD */}
        <div className="hud-overlay">
          <div className="hud-row">
            {/* Left: Back + Compact Stats */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto' }}>
              <button
                type="button"
                className="icon-circle-btn"
                style={{ width: 38, height: 38 }}
                onClick={() => setScreen('zones')}
                title="Quay lại Bản đồ"
                aria-label="Quay lại Bản đồ"
              >
                <ArrowLeft size={18} />
              </button>

              <div className="hud-pill" style={{ padding: '6px 12px', fontSize: '0.84rem' }}>
                <span style={{ color: '#0284c7' }}>{levelDef.code}</span>
                <span style={{ opacity: 0.3 }}>|</span>
                <Copy size={14} color="#0284c7" />
                <span>{hud.clonesLeft}</span>
                <Zap size={14} color="#d97706" />
                <span>{hud.physicsShiftsLeft}</span>
                <span style={{ opacity: 0.3 }}>|</span>
                <span>{hud.elapsedSec.toFixed(1)}s</span>
              </div>
            </div>

            {/* Center: Contextual Status ONLY when active */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              {hud.cloneMode !== 'idle' && (
                <div
                  className="hud-pill"
                  style={{
                    padding: '6px 14px',
                    background: hud.cloneMode === 'recording' ? '#ffe4e6' : '#e0f2fe',
                    borderColor: hud.cloneMode === 'recording' ? '#e11d48' : '#0284c7',
                  }}
                >
                  <Timer size={15} color={hud.cloneMode === 'recording' ? '#e11d48' : '#0284c7'} />
                  <span>
                    {hud.cloneMode === 'recording'
                      ? `● GHI ${hud.cloneTimerSec.toFixed(1)}s`
                      : `▶ BẢN SAO ${hud.cloneTimerSec.toFixed(1)}s`}
                  </span>
                </div>
              )}

              {hud.invertedControlsSec > 0 && (
                <div
                  className="hud-pill"
                  style={{ padding: '5px 12px', background: '#ffe4e6', color: '#be123c' }}
                >
                  <AlertTriangle size={14} /> Đảo phím {hud.invertedControlsSec}s
                </div>
              )}

              {activeChallengeCode && (
                <div className="hud-pill" style={{ padding: '4px 10px', background: '#fef08a', fontSize: '0.76rem' }}>
                  ⚔️ {activeChallengeCode}
                </div>
              )}

              {levelDef.mathSequenceHint && (
                <div className="hud-pill" style={{ padding: '4px 12px', background: '#e9d5ff', fontSize: '0.78rem' }}>
                  {levelDef.mathSequenceHint} ({hud.mathProgress})
                </div>
              )}

              {rechargeToast && (
                <div className="hud-pill" style={{ padding: '5px 12px', background: '#dcfce7', color: '#15803d' }}>
                  {rechargeToast}
                </div>
              )}
            </div>

            {/* Right: Icon-Only Utilities */}
            <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
              <button
                type="button"
                className="icon-circle-btn"
                style={{
                  width: 38,
                  height: 38,
                  background: stemLens ? '#fef08a' : '#ffffff',
                }}
                onClick={() => {
                  const next = !stemLens;
                  setStemLens(next);
                  engineRef.current?.setStemOverlayEnabled(next);
                }}
                title={stemLens ? 'Tắt Kính Lúp STEM (Vector & Góc)' : 'Bật Kính Lúp STEM (Vector & Góc)'}
                aria-label="Kính Lúp STEM"
              >
                <FlaskConical size={17} color="#0284c7" />
              </button>
              <button
                type="button"
                className="icon-circle-btn"
                style={{ width: 38, height: 38 }}
                onClick={() => setShowHelp((v) => !v)}
                title="Phím điều khiển"
                aria-label="Phím điều khiển"
              >
                <HelpCircle size={17} />
              </button>
              <button
                type="button"
                className="icon-circle-btn"
                style={{
                  width: 38,
                  height: 38,
                  background: settings.muted ? '#ffe4e6' : '#dcfce7',
                  color: settings.muted ? '#be123c' : '#15803d',
                }}
                onClick={toggleMute}
                title={settings.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                aria-label="Âm thanh"
              >
                {settings.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <button
                type="button"
                className="icon-circle-btn"
                style={{ width: 38, height: 38, background: cssLandscape ? '#fde047' : '#ffffff' }}
                onClick={() => setCssLandscape(!cssLandscape)}
                title="Xoay ngang (iOS)"
                aria-label="Xoay ngang"
              >
                <RotateCw size={17} />
              </button>
              <button
                type="button"
                className="icon-circle-btn"
                style={{ width: 38, height: 38, background: '#ffe4e6', color: '#be123c' }}
                onClick={() => engineRef.current?.resetLevel()}
                title="Chơi lại (Tab)"
                aria-label="Reset"
              >
                <RotateCcw size={17} />
              </button>
            </div>
          </div>

          {/* Bottom-Right Compact Skill Bar ONLY */}
          <div className="hud-row" style={{ alignItems: 'flex-end', justifyContent: 'flex-end' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', pointerEvents: 'auto' }}>
              {isOutOfEnergy && (
                <button
                  type="button"
                  className="game-btn game-btn-green game-btn-sm"
                  onClick={openBonusModal}
                >
                  <Sparkles size={15} /> Nạp lại
                </button>
              )}
              <button
                type="button"
                className={`game-btn game-btn-sm ${
                  hud.cloneMode === 'recording' ? 'game-btn-coral' : 'game-btn-sky'
                }`}
                onClick={handleRecordClick}
              >
                <Copy size={14} /> {hud.cloneMode === 'recording' ? 'Tua (R)' : 'Bản sao (R)'}
              </button>
              <button
                type="button"
                className="game-btn game-btn-gold game-btn-sm"
                onClick={handleGravityClick}
              >
                <Zap size={14} /> g {hud.gravity}
              </button>
              <button
                type="button"
                className="game-btn game-btn-violet game-btn-sm"
                onClick={handleFrictionClick}
              >
                <Gauge size={14} /> μ {hud.friction}
              </button>
            </div>
          </div>
        </div>

        {/* Optional Quick Controls Popup */}
        {showHelp && (
          <div
            style={{
              position: 'absolute',
              top: 62,
              right: 14,
              zIndex: 18,
              background: 'rgba(255,253,245,0.96)',
              border: '3px solid var(--ink)',
              borderRadius: 16,
              padding: '10px 14px',
              boxShadow: '0 5px 0 var(--ink)',
              fontSize: '0.8rem',
              fontWeight: 800,
              lineHeight: 1.7,
            }}
          >
            <div>A / D: Chạy · Space: Nhảy</div>
            <div>R: Ghi &amp; Tua Bản sao 10s</div>
            <div>G: Trọng lực · F: Ma sát băng</div>
            <div>E / Click: Xoay gương · Tab: Reset</div>
          </div>
        )}

        {/* Ultra-Short 1-Line Tutorial Tip (Level 1-1) */}
        {tutText && !hud.coreModalOpen && !hud.levelCompleted && (
          <div
            style={{
              position: 'absolute',
              bottom: 64,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 12,
              background: 'rgba(255,253,245,0.95)',
              border: '3px solid var(--ink)',
              borderRadius: 999,
              padding: '7px 14px',
              boxShadow: '0 4px 0 var(--ink)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.84rem',
              fontWeight: 800,
              maxWidth: '90%',
            }}
          >
            <span>💡 {tutText}</span>
            <button
              type="button"
              onClick={() => engineRef.current?.skipTutorial()}
              aria-label="Đóng gợi ý"
              style={{ display: 'grid', placeItems: 'center', color: '#64748b' }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Mobile Touch Gamepad Overlay */}
        <MobileGamepadOverlay
          touchRef={touchRef}
          recording={hud.cloneMode === 'recording'}
          nearMirror={Boolean(hud.nearMirrorId)}
          onRecord={handleRecordClick}
          onGravity={handleGravityClick}
          onFriction={handleFrictionClick}
          onRotateMirror={() => engineRef.current?.rotateMirror()}
        />

        {/* Auto-Pause Overlay */}
        {autoPaused && !hud.coreModalOpen && !hud.levelCompleted && !bonusModalOpen && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 25,
              background: 'rgba(30, 27, 75, 0.7)',
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div className="cartoon-card" style={{ maxWidth: 360, width: '100%', textAlign: 'center' }}>
              <PauseCircle size={40} color="#0284c7" style={{ margin: '0 auto 8px' }} />
              <h2 style={{ fontSize: '1.35rem' }}>Tạm Dừng</h2>
              <button
                type="button"
                className="game-btn game-btn-green"
                style={{ marginTop: 14, width: '100%' }}
                onClick={() => {
                  setAutoPaused(false);
                  engineRef.current?.setAutoPaused(false);
                }}
              >
                <Play size={16} fill="#ffffff" /> Tiếp Tục
              </button>
            </div>
          </div>
        )}

        {/* Bonus Recharge Quiz Modal */}
        {bonusModalOpen && !hud.coreModalOpen && !hud.levelCompleted && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 22,
              background: 'rgba(30, 27, 75, 0.65)',
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div className="cartoon-card" style={{ maxWidth: 520, width: '100%' }}>
              <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
                <Zap size={14} /> NẠP +2 BẢN SAO &amp; +2 VẬT LÝ
              </span>
              <h2 style={{ marginTop: 10, fontSize: '1.15rem' }}>{activeBonusQ.prompt}</h2>
              {bonusFeedback && (
                <div style={{ marginTop: 6, color: '#be123c', fontWeight: 800, fontSize: '0.84rem' }}>
                  {bonusFeedback}
                </div>
              )}
              <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                {activeBonusQ.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="game-btn game-btn-cream game-btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 14px' }}
                    onClick={() => handleBonusAnswer(idx)}
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="game-btn game-btn-coral game-btn-sm" onClick={closeBonusModal}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Time Core Calibration Modal */}
        {hud.coreModalOpen && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              background: 'rgba(30, 27, 75, 0.65)',
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div className="cartoon-card" style={{ maxWidth: 520, width: '100%' }}>
              <span className="sticker-badge" style={{ background: '#e9d5ff' }}>
                <Sparkles size={14} /> MỞ LÕI THỜI GIAN
              </span>
              <h2 style={{ marginTop: 10, fontSize: '1.18rem' }}>{levelDef.coreQuestion.prompt}</h2>
              <p
                style={{
                  marginTop: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                  color: '#0284c7',
                  fontWeight: 700,
                }}
              >
                {levelDef.coreQuestion.formulaHint}
              </p>

              <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                {levelDef.coreQuestion.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="game-btn game-btn-cream game-btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 14px' }}
                    onClick={() => handleAnswer(idx)}
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="game-btn game-btn-coral game-btn-sm"
                  onClick={() => engineRef.current?.closeCoreModal()}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory / Stars Modal */}
        {hud.levelCompleted && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              background: 'rgba(30, 27, 75, 0.65)',
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div className="cartoon-card" style={{ maxWidth: 440, width: '100%', textAlign: 'center' }}>
              <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
                HOÀN THÀNH MÀN {levelDef.code}!
              </span>
              <div style={{ margin: '14px 0', display: 'flex', justifyContent: 'center' }}>
                <StarRating earned={hud.earnedStars} size={44} />
              </div>
              <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                {levelDef.coreQuestion.explanation}
              </p>
              <div
                style={{
                  marginTop: 12,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0284c7',
                }}
              >
                ⏱ {hud.elapsedSec.toFixed(1)}s
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="game-btn game-btn-cream game-btn-sm"
                  onClick={() => engineRef.current?.resetLevel()}
                >
                  <RotateCcw size={15} /> Chơi lại
                </button>
                <button
                  type="button"
                  className="game-btn game-btn-gold game-btn-sm"
                  onClick={() => setScreen('zones')}
                >
                  Bản Đồ
                </button>
                {nextLevelId && (
                  <button
                    type="button"
                    className="game-btn game-btn-green game-btn-sm"
                    onClick={() => openLevel(nextLevelId)}
                  >
                    Màn Tiếp <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
