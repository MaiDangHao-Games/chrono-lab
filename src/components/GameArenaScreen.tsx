import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Copy,
  Gauge,
  HelpCircle,
  PauseCircle,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { findLevelById } from '../data/zones';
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

const TUTORIAL_STEPS: Record<number, { title: string; body: string }> = {
  1: {
    title: 'Bước 1/4 — Di chuyển & Nhảy mượt',
    body: 'Dùng phím A/D (hoặc Mũi tên) để chạy và Space/W để nhảy (có hỗ trợ Coyote Time & Jump Buffering). Hãy đẩy hộp 50kg lên bàn cân thủy lực!',
  },
  2: {
    title: 'Bước 2/4 — Nhân bản Thời gian 10 giây (Phím R)',
    body: 'Đứng gần bàn cân, bấm R để ghi hình 10s, bước lên bàn cân (50kg + hộp 50kg = 100kg) rồi bấm R lần nữa để sinh Bản sao giữ cân thay bạn!',
  },
  3: {
    title: 'Bước 3/4 — Đổi Quy luật Vật lý (Phím G / F)',
    body: 'Thử bấm phím G (hoặc nút g trên HUD) để đổi trọng lực Trái Đất / Mặt Trăng / Đảo ngược, hoặc phím F để bật băng trơn μ = 0.05.',
  },
  4: {
    title: 'Bước 4/4 — Vào Cổng Lõi Thời Gian',
    body: 'Khi cửa đỏ đã mở, hãy chạy vào Cổng Lõi Thời Gian cuối màn để hiệu chỉnh công thức và giành 3 Sao!',
  },
};

export function GameArenaScreen() {
  const activeLevelId = useAppStore((s) => s.activeLevelId);
  const activeChallengeCode = useAppStore((s) => s.activeChallengeCode);
  const customQuestions = useAppStore((s) => s.customQuestions);
  const settings = useAppStore((s) => s.settings);
  const setScreen = useAppStore((s) => s.setScreen);
  const openLevel = useAppStore((s) => s.openLevel);
  const recordLevelCompletion = useAppStore((s) => s.recordLevelCompletion);

  const { zone } = findLevelById(activeLevelId);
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

  const [coreFeedback, setCoreFeedback] = useState<string | null>(null);
  const [bonusModalOpen, setBonusModalOpen] = useState(false);
  const [bonusQIndex, setBonusQIndex] = useState(0);
  const [bonusFeedback, setBonusFeedback] = useState<string | null>(null);
  const [rechargeToast, setRechargeToast] = useState<string | null>(null);
  const [autoPaused, setAutoPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new ChronoPhysicsEngine(levelDef, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    setCoreFeedback(null);
    setBonusModalOpen(false);
    setBonusFeedback(null);
    setRechargeToast(null);
    setAutoPaused(false);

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

    const onWindowBlur = () => {
      triggerAutoPause();
    };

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
      renderEngineFrame(ctx, engine.getRenderState());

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
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const worldX = (e.clientX - rect.left) * scaleX + engine.cameraX;
    const worldY = (e.clientY - rect.top) * scaleY + engine.cameraY;
    engine.handleCanvasClick(worldX, worldY);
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
      setCoreFeedback(null);
    } else {
      setCoreFeedback('Sai thông số! Nhiễu loạn thời gian: Đảo ngược phím Trái/Phải trong 8 giây!');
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
      setRechargeToast('⚡ Chính xác! Đã phục hồi +2 lượt Bản sao & +2 lượt Đổi Vật lý!');
      window.setTimeout(() => setRechargeToast(null), 3500);
    } else {
      setBonusFeedback('Chưa chính xác! Hãy thử câu hỏi bổ sung khác để phục hồi năng lượng nhé.');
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

  const tutInfo = hud.tutorialStep > 0 ? TUTORIAL_STEPS[hud.tutorialStep] : null;
  const isOutOfEnergy =
    !levelDef.sandbox && (hud.clonesLeft <= 0 || hud.physicsShiftsLeft <= 0);
  const activeBonusQ = BONUS_RECHARGE_QUESTIONS[bonusQIndex];

  return (
    <div className="arena-wrapper">
      <div
        className="cartoon-card"
        style={{
          padding: '12px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="game-btn game-btn-cream game-btn-sm"
            onClick={() => setScreen('zones')}
          >
            <ArrowLeft size={15} /> Bản Đồ
          </button>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: zone.accent }}>
              {zone.name} · Màn {levelDef.code}
            </div>
            <h1 style={{ fontSize: '1.18rem' }}>{levelDef.name}</h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {activeChallengeCode && (
            <span className="sticker-badge" style={{ background: '#fde047' }}>
              ⚔️ PHÒNG {activeChallengeCode}
            </span>
          )}
          {levelDef.mathSequenceHint && (
            <span className="sticker-badge" style={{ background: '#e9d5ff' }}>
              {levelDef.mathSequenceHint} ({hud.mathProgress})
            </span>
          )}
          {settings.showFps && (
            <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
              {hud.fps} FPS
            </span>
          )}
        </div>
      </div>

      {hud.invertedControlsSec > 0 && (
        <div
          className="cartoon-card"
          style={{
            padding: '10px 16px',
            background: '#ffe4e6',
            borderColor: '#e11d48',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontWeight: 800,
            color: '#be123c',
          }}
        >
          <AlertTriangle size={18} />
          <span>
            NHIỄU LOẠN THỜI GIAN: Phím Trái/Phải bị đảo ngược còn {hud.invertedControlsSec}s!
          </span>
        </div>
      )}

      {coreFeedback && hud.invertedControlsSec > 0 && (
        <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#be123c', paddingLeft: 6 }}>
          {coreFeedback}
        </div>
      )}

      {rechargeToast && (
        <div
          className="cartoon-card"
          style={{
            padding: '10px 16px',
            background: '#dcfce7',
            borderColor: '#15803d',
            fontWeight: 800,
            color: '#15803d',
          }}
        >
          {rechargeToast}
        </div>
      )}

      <div className="canvas-stage">
        <canvas ref={canvasRef} width={1280} height={720} onClick={handleCanvasClick} />

        {/* HUD 4 Góc */}
        <div className="hud-overlay">
          <div className="hud-row">
            <div className="hud-pill">
              <Copy size={16} color="#0284c7" />
              <span>Bản sao: {hud.clonesLeft}</span>
              <span style={{ opacity: 0.35 }}>|</span>
              <Zap size={16} color="#d97706" />
              <span>Vật lý: {hud.physicsShiftsLeft}</span>
              <span style={{ opacity: 0.35 }}>|</span>
              <span>{hud.elapsedSec.toFixed(1)}s</span>
            </div>

            <div
              className="hud-pill"
              style={{
                background:
                  hud.cloneMode === 'recording'
                    ? '#ffe4e6'
                    : hud.cloneMode === 'playing'
                    ? '#e0f2fe'
                    : 'rgba(255,253,245,0.94)',
                borderColor:
                  hud.cloneMode === 'recording'
                    ? '#e11d48'
                    : hud.cloneMode === 'playing'
                    ? '#0284c7'
                    : undefined,
              }}
            >
              <Timer
                size={16}
                color={hud.cloneMode === 'recording' ? '#e11d48' : '#0284c7'}
              />
              <span>
                {hud.cloneMode === 'recording'
                  ? `● ĐANG GHI · ${hud.cloneTimerSec.toFixed(1)}s`
                  : hud.cloneMode === 'playing'
                  ? `▶ BẢN SAO · ${hud.cloneTimerSec.toFixed(1)}s`
                  : 'SẴN SÀNG · 10.0s'}
              </span>
            </div>

            <button
              type="button"
              className="game-btn game-btn-coral game-btn-sm"
              style={{ pointerEvents: 'auto' }}
              onClick={() => engineRef.current?.resetLevel()}
            >
              <RotateCcw size={15} /> Reset (Tab)
            </button>
          </div>

          <div className="hud-row" style={{ alignItems: 'flex-end' }}>
            <div className="hud-pill" style={{ fontSize: '0.78rem' }}>
              <span>A/D: Chạy</span>
              <span>·</span>
              <span>Space: Nhảy</span>
              <span>·</span>
              <span>R: Bản sao 10s</span>
              {hud.nearMirrorId && (
                <>
                  <span>·</span>
                  <span style={{ color: '#d97706' }}>E / Click: Xoay gương</span>
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', pointerEvents: 'auto' }}>
              {isOutOfEnergy && (
                <button
                  type="button"
                  className="game-btn game-btn-green game-btn-sm"
                  onClick={openBonusModal}
                >
                  <Sparkles size={15} /> Nạp Lại (+2 Bản sao &amp; Vật lý)
                </button>
              )}
              <button
                type="button"
                className={`game-btn game-btn-sm ${
                  hud.cloneMode === 'recording' ? 'game-btn-coral' : 'game-btn-sky'
                }`}
                onClick={handleRecordClick}
              >
                <Copy size={15} />{' '}
                {hud.cloneMode === 'recording' ? 'Tua Lại (R)' : 'Ghi 10s (R)'}
              </button>
              <button
                type="button"
                className="game-btn game-btn-gold game-btn-sm"
                onClick={handleGravityClick}
              >
                <Zap size={15} /> g = {hud.gravity}
              </button>
              <button
                type="button"
                className="game-btn game-btn-violet game-btn-sm"
                onClick={handleFrictionClick}
              >
                <Gauge size={15} /> μ = {hud.friction}
              </button>
            </div>
          </div>
        </div>

        {/* Interactive 4-Step Tutorial Banner (Level 1-1) */}
        {tutInfo && !hud.coreModalOpen && !hud.levelCompleted && (
          <div
            style={{
              position: 'absolute',
              top: 66,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(580px, 92%)',
              zIndex: 10,
              background: 'rgba(255,253,245,0.96)',
              border: '3.5px solid var(--ink)',
              borderRadius: 20,
              padding: '12px 16px',
              boxShadow: '0 6px 0 var(--ink)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <HelpCircle size={16} /> {tutInfo.title}
              </div>
              <p style={{ fontSize: '0.84rem', fontWeight: 700, marginTop: 4 }}>{tutInfo.body}</p>
            </div>
            <button
              type="button"
              className="game-btn game-btn-cream game-btn-sm"
              style={{ flexShrink: 0 }}
              onClick={() => engineRef.current?.skipTutorial()}
            >
              Bỏ qua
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

        {/* Auto-Pause Overlay when switching tabs / locking phone */}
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
            <div className="cartoon-card" style={{ maxWidth: 400, width: '100%', textAlign: 'center' }}>
              <PauseCircle size={42} color="#0284c7" style={{ margin: '0 auto 8px' }} />
              <h2 style={{ fontSize: '1.4rem' }}>Trận Đấu Đang Tạm Dừng</h2>
              <p style={{ marginTop: 6, fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                Auto-Pause đã kích hoạt khi bạn rời tab hoặc tắt màn hình để bảo vệ tiến độ.
              </p>
              <button
                type="button"
                className="game-btn game-btn-green"
                style={{ marginTop: 16 }}
                onClick={() => {
                  setAutoPaused(false);
                  engineRef.current?.setAutoPaused(false);
                }}
              >
                <Play size={16} fill="#ffffff" /> Tiếp Tục Chơi!
              </button>
            </div>
          </div>
        )}

        {/* Bonus Recharge Quiz Modal (Restore +2 Clones & +2 Physics Shifts) */}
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
            <div className="cartoon-card" style={{ maxWidth: 560, width: '100%' }}>
              <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
                <Zap size={14} /> CÂU HỎI BỔ SUNG · NẠP +2 BẢN SAO &amp; +2 VẬT LÝ
              </span>
              <h2 style={{ marginTop: 10, fontSize: '1.22rem' }}>{activeBonusQ.prompt}</h2>
              <p
                style={{
                  marginTop: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.82rem',
                  color: '#0284c7',
                  fontWeight: 700,
                }}
              >
                Gợi ý: {activeBonusQ.formulaHint}
              </p>

              {bonusFeedback && (
                <div style={{ marginTop: 8, color: '#be123c', fontWeight: 800, fontSize: '0.84rem' }}>
                  {bonusFeedback}
                </div>
              )}

              <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                {activeBonusQ.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="game-btn game-btn-cream game-btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 16px' }}
                    onClick={() => handleBonusAnswer(idx)}
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="game-btn game-btn-coral game-btn-sm"
                  onClick={closeBonusModal}
                >
                  Đóng lại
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
            <div className="cartoon-card" style={{ maxWidth: 560, width: '100%' }}>
              <span className="sticker-badge" style={{ background: '#e9d5ff' }}>
                <Sparkles size={14} /> TRẠM HIỆU CHỈNH LÕI THỜI GIAN
              </span>
              <h2 style={{ marginTop: 10, fontSize: '1.25rem' }}>
                {levelDef.coreQuestion.prompt}
              </h2>
              <p
                style={{
                  marginTop: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.82rem',
                  color: '#0284c7',
                  fontWeight: 700,
                }}
              >
                Gợi ý: {levelDef.coreQuestion.formulaHint}
              </p>

              <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                {levelDef.coreQuestion.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="game-btn game-btn-cream game-btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 16px' }}
                    onClick={() => handleAnswer(idx)}
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="game-btn game-btn-coral game-btn-sm"
                  onClick={() => engineRef.current?.closeCoreModal()}
                >
                  Đóng lại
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
            <div className="cartoon-card" style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
              <span className="sticker-badge" style={{ background: '#bbf7d0' }}>
                HOÀN THÀNH MÀN {levelDef.code}!
              </span>
              <h2 style={{ marginTop: 10, fontSize: '1.6rem' }}>{levelDef.name}</h2>

              <div style={{ margin: '14px 0', display: 'flex', justifyContent: 'center' }}>
                <StarRating earned={hud.earnedStars} size={42} />
              </div>

              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                {levelDef.coreQuestion.explanation}
              </p>

              <div
                style={{
                  marginTop: 14,
                  padding: '10px 14px',
                  borderRadius: 14,
                  background: '#f1f5f9',
                  border: '2.5px solid var(--ink)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                }}
              >
                Thời gian: {hud.elapsedSec.toFixed(1)}s (Par {levelDef.parTimeSec}s)
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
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
