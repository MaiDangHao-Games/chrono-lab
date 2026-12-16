import { GAME_BALANCE } from '../config/gameBalance';
import type {
  FrictionPreset,
  GravityPreset,
  MirrorAnglePreset,
} from '../store/useAppStore';
import { audioManager } from './audioManager';
import { segmentIntersectsRect, traceLasers } from './optics';
import { TimeCloneManager } from './timeClone';
import { VfxManager } from './vfx';
import type {
  HudSnapshot,
  InputState,
  LaserSegment,
  LevelDefinition,
  MirrorDef,
  MirrorHitInfo,
  PlatformDef,
  PlayerAction,
  Rect,
} from './types';

export interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  prevX: number;
  prevY: number;
  progress: number;
  dir: 1 | -1;
}

export interface RuntimeCrate {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  massKg: 30 | 50;
  onGround: boolean;
}

export interface RuntimePlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  action: PlayerAction;
  onGround: boolean;
  wallDir: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export interface EngineRenderState {
  level: LevelDefinition;
  player: RuntimePlayer;
  clone: TimeCloneManager;
  platforms: RuntimePlatform[];
  crates: RuntimeCrate[];
  mirrors: MirrorDef[];
  lasers: LaserSegment[];
  mirrorHits: MirrorHitInfo[];
  stemOverlayEnabled: boolean;
  stemFeedbackMsg: string | null;
  activeTriggers: Set<string>;
  scaleWeights: Map<string, number>;
  mathStepIndex: number;
  activatedMathPads: Set<string>;
  cameraX: number;
  cameraY: number;
  gravity: GravityPreset;
  friction: FrictionPreset;
  portalUnlocked: boolean;
  nearMirrorId: string | null;
  deathFlashTimer: number;
  timeSec: number;
  vfx: VfxManager;
}

const GRAVITY_ORDER: GravityPreset[] = [9.8, 1.6, -9.8];
const MIRROR_ANGLES: MirrorAnglePreset[] = [30, 45, 60];

function aabbOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class ChronoPhysicsEngine {
  public level: LevelDefinition;
  public player: RuntimePlayer;
  public clone = new TimeCloneManager();
  public vfx = new VfxManager();
  public platforms: RuntimePlatform[] = [];
  public crates: RuntimeCrate[] = [];
  public mirrors: MirrorDef[] = [];
  public lasers: LaserSegment[] = [];
  public mirrorHits: MirrorHitInfo[] = [];
  public stemOverlayEnabled = true;
  public stemFeedbackMsg: string | null = null;
  private stemFeedbackTimer = 0;
  private lastDecoyPadId: string | null = null;
  public activeTriggers = new Set<string>();
  public scaleWeights = new Map<string, number>();
  public activatedMathPads = new Set<string>();
  public mathStepIndex = 0;

  public gravity: GravityPreset = GAME_BALANCE.GRAVITY_EARTH;
  public friction: FrictionPreset = GAME_BALANCE.FRICTION_NORMAL;
  public clonesLeft = 0;
  public physicsShiftsLeft = 0;
  public clonesUsed = 0;
  public coreAttempts = 0;

  public cameraX = 0;
  public cameraY = 0;
  public elapsedSec = 0;
  public invertedControlsSec = 0;
  public deathFlashTimer = 0;
  public timeSec = 0;
  public tutorialStep = 0;
  public coreModalOpen = false;
  public pausedForBonus = false;
  public autoPaused = false;
  public levelCompleted = false;
  public earnedStars = 0;
  public portalUnlocked = false;
  public nearMirrorId: string | null = null;

  private accumulator = 0;
  private fpsFrameCount = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private lastHudKey = '';
  private lastRecordTickSec = -1;
  private prevPortalUnlocked = false;
  private prevActiveTriggerCount = 0;
  private onHudChange: (snapshot: HudSnapshot) => void;

  constructor(level: LevelDefinition, onHudChange: (snapshot: HudSnapshot) => void) {
    this.level = level;
    this.onHudChange = onHudChange;
    this.player = this.createPlayerAtSpawn();
    this.resetLevel();
  }

  private createPlayerAtSpawn(): RuntimePlayer {
    return {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      vx: 0,
      vy: 0,
      w: GAME_BALANCE.PLAYER_WIDTH,
      h: GAME_BALANCE.PLAYER_HEIGHT,
      facing: 1,
      action: 'idle',
      onGround: false,
      wallDir: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
    };
  }

  public resetLevel(): void {
    this.player = this.createPlayerAtSpawn();
    this.clone.reset();
    this.vfx.reset();
    this.lastRecordTickSec = -1;
    this.prevPortalUnlocked = false;
    this.prevActiveTriggerCount = 0;
    this.gravity = GAME_BALANCE.GRAVITY_EARTH;
    this.friction = GAME_BALANCE.FRICTION_NORMAL;
    this.clonesLeft = this.level.maxClones;
    this.physicsShiftsLeft = this.level.maxPhysicsShifts;
    this.clonesUsed = 0;
    this.coreAttempts = 0;
    this.elapsedSec = 0;
    this.invertedControlsSec = 0;
    this.deathFlashTimer = 0;
    this.coreModalOpen = false;
    this.pausedForBonus = false;
    this.autoPaused = false;
    this.levelCompleted = false;
    this.earnedStars = 0;
    this.mathStepIndex = 0;
    this.activatedMathPads.clear();
    this.stemFeedbackMsg = null;
    this.stemFeedbackTimer = 0;
    this.lastDecoyPadId = null;
    this.activeTriggers.clear();
    this.scaleWeights.clear();
    this.tutorialStep = this.level.hasTutorial ? 1 : 0;

    this.platforms = this.level.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      prevX: p.x,
      prevY: p.y,
      progress: 0,
      dir: 1,
    }));

    this.crates = this.level.crates.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      vx: 0,
      vy: 0,
      w: c.size,
      h: c.size,
      massKg: c.massKg,
      onGround: false,
    }));

    this.mirrors = this.level.mirrors.map((m) => ({ ...m }));
    this.cameraX = Math.max(
      0,
      Math.min(this.player.x - GAME_BALANCE.VIEWPORT_WIDTH / 2, this.level.worldWidth - GAME_BALANCE.VIEWPORT_WIDTH)
    );
    this.cameraY = 0;
    this.updateLasersAndTriggers();
    this.emitHud(true);
  }

  public triggerRecordOrRewind(): void {
    if (this.coreModalOpen || this.levelCompleted) return;
    if (this.clone.mode === 'recording') {
      const pos = this.clone.finishRecordingAndSpawn();
      this.vfx.spawnTimeRewindBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
      this.vfx.spawnTimeRewindBurst(pos.x + this.player.w / 2, pos.y + this.player.h / 2);
      this.vfx.triggerShake(4, 0.16);
      audioManager.playSfx('rewind');
      this.player.x = pos.x;
      this.player.y = pos.y;
      this.player.vx = 0;
      this.player.vy = 0;
      if (this.tutorialStep === 2) this.tutorialStep = 3;
      this.emitHud(true);
      return;
    }

    if (!this.level.sandbox && this.clonesLeft <= 0) return;
    if (!this.level.sandbox) {
      this.clonesLeft--;
    }
    this.clonesUsed++;
    this.lastRecordTickSec = Math.ceil(GAME_BALANCE.CLONE_DURATION_SEC);
    this.clone.startRecording(this.player.x, this.player.y);
    this.vfx.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 10, '#fb7185', 130, 0.35, 0);
    audioManager.playSfx('tick');
    this.emitHud(true);
  }

  public cycleGravity(target?: GravityPreset): void {
    if (this.coreModalOpen || this.levelCompleted) return;
    if (!this.level.allowGravityShift) return;
    if (!this.level.sandbox && this.physicsShiftsLeft <= 0) return;

    const next =
      target !== undefined
        ? target
        : GRAVITY_ORDER[(GRAVITY_ORDER.indexOf(this.gravity) + 1) % GRAVITY_ORDER.length];
    if (next === this.gravity) return;

    this.gravity = next;
    if (!this.level.sandbox) this.physicsShiftsLeft--;
    this.player.onGround = false;
    this.vfx.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 12, '#fde047', 160, 0.4, 0);
    this.vfx.triggerShake(3.5, 0.14);
    audioManager.playSfx('gravity');
    if (this.tutorialStep === 3) this.tutorialStep = 4;
    this.emitHud(true);
  }

  public toggleFriction(target?: FrictionPreset): void {
    if (this.coreModalOpen || this.levelCompleted) return;
    if (!this.level.allowFrictionShift) return;
    if (!this.level.sandbox && this.physicsShiftsLeft <= 0) return;

    const next = target !== undefined ? target : this.friction === 0.8 ? 0.05 : 0.8;
    if (next === this.friction) return;

    this.friction = next;
    if (!this.level.sandbox) this.physicsShiftsLeft--;
    this.vfx.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h, 10, next === 0.05 ? '#67e8f9' : '#4ade80', 120, 0.35, 0.1);
    audioManager.playSfx('friction');
    if (this.tutorialStep === 3) this.tutorialStep = 4;
    this.emitHud(true);
  }

  public rotateMirror(mirrorId?: string): boolean {
    const targetId = mirrorId ?? this.nearMirrorId;
    if (!targetId) return false;
    const mirror = this.mirrors.find((m) => m.id === targetId && m.rotatable);
    if (!mirror) return false;
    const nextIdx = (MIRROR_ANGLES.indexOf(mirror.angle) + 1) % MIRROR_ANGLES.length;
    mirror.angle = MIRROR_ANGLES[nextIdx];
    this.vfx.spawnBurst(mirror.x, mirror.y, 8, '#fde047', 120, 0.3, 0);
    audioManager.playSfx('laser');
    this.updateLasersAndTriggers();
    this.emitHud(true);
    return true;
  }

  public handleCanvasClick(worldX: number, worldY: number): void {
    for (const mirror of this.mirrors) {
      if (!mirror.rotatable) continue;
      const dist = Math.hypot(worldX - mirror.x, worldY - mirror.y);
      if (dist <= 54) {
        this.rotateMirror(mirror.id);
        return;
      }
    }
  }

  public skipTutorial(): void {
    this.tutorialStep = 0;
    this.emitHud(true);
  }

  public submitCoreAnswer(optionIndex: number): { correct: boolean; stars: number } {
    this.coreAttempts++;
    const correct = optionIndex === this.level.coreQuestion.correctIndex;
    if (correct) {
      this.coreModalOpen = false;
      this.levelCompleted = true;
      let stars = 1;
      if (this.elapsedSec <= this.level.parTimeSec || this.clonesUsed <= this.level.maxClones) {
        stars = 2;
      }
      if (
        this.elapsedSec <= this.level.parTimeSec &&
        this.clonesUsed <= this.level.maxClones &&
        this.coreAttempts === 1
      ) {
        stars = 3;
      }
      this.earnedStars = stars;
      this.vfx.spawnTimeRewindBurst(this.level.portal.x + this.level.portal.w / 2, this.level.portal.y + this.level.portal.h / 2);
      this.vfx.triggerShake(5, 0.22);
      audioManager.playSfx('victory');
      this.emitHud(true);
      return { correct: true, stars };
    }

    // Wrong answer: close modal and apply 8s inverted controls penalty
    this.coreModalOpen = false;
    this.invertedControlsSec = GAME_BALANCE.INVERTED_CONTROLS_PENALTY_SEC;
    this.vfx.triggerShake(6, 0.25);
    audioManager.playSfx('hurt');
    // Push player slightly away from portal so it doesn't re-open immediately
    this.player.x = Math.max(40, this.level.portal.x - 90);
    this.emitHud(true);
    return { correct: false, stars: 0 };
  }

  public setPausedForBonus(paused: boolean): void {
    this.pausedForBonus = paused;
  }

  public setStemOverlayEnabled(enabled: boolean): void {
    this.stemOverlayEnabled = enabled;
  }

  public setAutoPaused(paused: boolean): void {
    this.autoPaused = paused;
    if (paused) {
      this.accumulator = 0;
    }
  }

  /**
   * Giải phóng sạch bộ nhớ (mảng ghi hình 600 frames, hạt VFX, vệt bóng ma, mảng thực thể)
   * khi thoát màn chơi để chống rò rỉ bộ nhớ (Memory Leak).
   */
  public dispose(): void {
    this.clone.reset();
    this.vfx.reset();
    this.platforms.length = 0;
    this.crates.length = 0;
    this.mirrors.length = 0;
    this.lasers.length = 0;
    this.activeTriggers.clear();
    this.scaleWeights.clear();
    this.activatedMathPads.clear();
  }

  public rechargeResources(addClones = 2, addPhysics = 2): void {
    this.clonesLeft += addClones;
    this.physicsShiftsLeft += addPhysics;
    this.pausedForBonus = false;
    this.vfx.spawnBurst(
      this.player.x + this.player.w / 2,
      this.player.y + this.player.h / 2,
      16,
      '#4ade80',
      180,
      0.5,
      0
    );
    audioManager.playSfx('switch');
    this.emitHud(true);
  }

  public closeCoreModal(): void {
    this.coreModalOpen = false;
    this.player.x = Math.max(40, this.level.portal.x - 90);
    this.emitHud(true);
  }

  public update(frameDeltaSec: number, input: InputState): void {
    const clampedDt = Math.min(frameDeltaSec, GAME_BALANCE.MAX_FRAME_DELTA);
    this.timeSec += clampedDt;

    // FPS tracking
    this.fpsFrameCount++;
    this.fpsTimer += clampedDt;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrameCount / this.fpsTimer);
      this.fpsFrameCount = 0;
      this.fpsTimer = 0;
    }

    if (this.coreModalOpen || this.pausedForBonus || this.autoPaused || this.levelCompleted) {
      this.emitHud(false);
      return;
    }

    this.accumulator += clampedDt;
    let consumedJumpPress = false;

    while (this.accumulator >= GAME_BALANCE.FIXED_DT) {
      const stepInput: InputState = {
        left: input.left,
        right: input.right,
        jumpHeld: input.jumpHeld,
        jumpPressed: input.jumpPressed && !consumedJumpPress,
      };
      consumedJumpPress = true;
      this.fixedStep(GAME_BALANCE.FIXED_DT, stepInput);
      this.accumulator -= GAME_BALANCE.FIXED_DT;
    }

    // Smooth camera follow
    const targetCamX = Math.max(
      0,
      Math.min(
        this.player.x + this.player.w / 2 - GAME_BALANCE.VIEWPORT_WIDTH / 2,
        Math.max(0, this.level.worldWidth - GAME_BALANCE.VIEWPORT_WIDTH)
      )
    );
    this.cameraX += (targetCamX - this.cameraX) * GAME_BALANCE.CAMERA_LERP;
    this.cameraY = 0;

    this.emitHud(false);
  }

  private fixedStep(dt: number, input: InputState): void {
    this.elapsedSec += dt;
    if (this.invertedControlsSec > 0) {
      this.invertedControlsSec = Math.max(0, this.invertedControlsSec - dt);
    }
    if (this.deathFlashTimer > 0) {
      this.deathFlashTimer = Math.max(0, this.deathFlashTimer - dt);
    }
    if (this.stemFeedbackTimer > 0) {
      this.stemFeedbackTimer = Math.max(0, this.stemFeedbackTimer - dt);
      if (this.stemFeedbackTimer <= 0) {
        this.stemFeedbackMsg = null;
      }
    }

    // 1. Update Moving Platforms & Doors/Elevators
    this.updatePlatforms(dt);

    // 2. Step Player Controller
    this.updatePlayer(dt, input);

    // 3. Step Crates (Gravity + Friction + AABB)
    this.updateCrates(dt);

    // 4. Step Time-Clone (600-frame fixed timestep)
    const cloneResult = this.clone.step({
      x: this.player.x,
      y: this.player.y,
      vx: this.player.vx,
      vy: this.player.vy,
      facing: this.player.facing,
      action: this.player.action,
    });
    if (cloneResult.autoRewound && cloneResult.rewindPos) {
      this.vfx.spawnTimeRewindBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
      this.vfx.spawnTimeRewindBurst(cloneResult.rewindPos.x + this.player.w / 2, cloneResult.rewindPos.y + this.player.h / 2);
      this.vfx.triggerShake(4, 0.16);
      audioManager.playSfx('rewind');
      this.player.x = cloneResult.rewindPos.x;
      this.player.y = cloneResult.rewindPos.y;
      this.player.vx = 0;
      this.player.vy = 0;
      if (this.tutorialStep === 2) this.tutorialStep = 3;
    }

    // Recording clock tick SFX every 1 second
    if (this.clone.mode === 'recording') {
      const secLeft = Math.ceil(this.clone.getRemainingSec());
      if (secLeft !== this.lastRecordTickSec && secLeft > 0) {
        this.lastRecordTickSec = secLeft;
        audioManager.playSfx('tick');
      }
    }

    // After-image trail behind active Time-Clone
    if (this.clone.activeClone) {
      const cl = this.clone.activeClone;
      this.vfx.maybeSpawnCloneTrail(
        dt,
        cl.x,
        cl.y,
        cl.w,
        cl.h,
        cl.facing,
        cl.action,
        this.gravity < 0
      );
    }

    // 5. Update Triggers (Scales, Switches, Math Pads, Optics Lasers)
    this.updateLasersAndTriggers();

    // Laser hit sparkles
    for (const seg of this.lasers) {
      this.vfx.spawnLaserSpark(seg.x2, seg.y2, seg.lethal);
    }

    // Step VFX particles & screen shake
    this.vfx.step(dt);

    // 6. Check Hazards (Spikes & Lethal Lasers)
    this.checkHazards();

    // 7. Tutorial progression & Portal check
    if (this.tutorialStep === 1 && Math.abs(this.player.x - this.level.spawn.x) > 140) {
      this.tutorialStep = 2;
    }

    if (this.portalUnlocked && !this.level.sandbox && aabbOverlap(this.player, this.level.portal)) {
      this.coreModalOpen = true;
      this.player.vx = 0;
      this.emitHud(true);
    }
  }

  private updatePlatforms(dt: number): void {
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;

      if (p.kind === 'moving' && p.endX !== undefined && p.endY !== undefined) {
        const speed = p.speed ?? 0.55;
        p.progress += dt * speed * p.dir;
        if (p.progress >= 1) {
          p.progress = 1;
          p.dir = -1;
        } else if (p.progress <= 0) {
          p.progress = 0;
          p.dir = 1;
        }
        p.x = p.baseX + (p.endX - p.baseX) * p.progress;
        p.y = p.baseY + (p.endY - p.baseY) * p.progress;
      } else if ((p.kind === 'door' || p.kind === 'elevator') && p.triggerId) {
        const isOpen = this.activeTriggers.has(p.triggerId);
        const targetX = isOpen ? p.baseX + (p.openOffsetX ?? 0) : p.baseX;
        const targetY = isOpen ? p.baseY + (p.openOffsetY ?? -120) : p.baseY;
        const moveRate = 240 * dt;
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= moveRate) {
          p.x = targetX;
          p.y = targetY;
        } else if (dist > 0) {
          p.x += (dx / dist) * moveRate;
          p.y += (dy / dist) * moveRate;
        }
      }
    }
  }

  private getSolidSolidsForPlayer(): Rect[] {
    const solids: Rect[] = [...this.platforms];
    const cloneRect = this.clone.getCloneRect();
    if (cloneRect) {
      solids.push(cloneRect);
    }
    return solids;
  }

  private updatePlayer(dt: number, input: InputState): void {
    const p = this.player;
    const gSign = this.gravity >= 0 ? 1 : -1;
    const gAccel = this.gravity * GAME_BALANCE.GRAVITY_PIXEL_SCALE;

    // Inverted controls penalty from wrong Core answer
    const moveLeft = this.invertedControlsSec > 0 ? input.right : input.left;
    const moveRight = this.invertedControlsSec > 0 ? input.left : input.right;
    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    if (moveDir !== 0) p.facing = moveDir as 1 | -1;

    // Friction affects ground acceleration & deceleration
    const frictionFactor = this.friction === 0.05 ? 0.14 : 1.0;
    const accel = p.onGround
      ? GAME_BALANCE.MOVE_ACCEL_GROUND * frictionFactor
      : GAME_BALANCE.MOVE_ACCEL_AIR;
    const decel = p.onGround
      ? GAME_BALANCE.MOVE_DECEL_GROUND * frictionFactor
      : GAME_BALANCE.MOVE_ACCEL_AIR * 0.45;

    if (moveDir !== 0) {
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > GAME_BALANCE.MOVE_MAX_SPEED) {
        p.vx = Math.sign(p.vx) * GAME_BALANCE.MOVE_MAX_SPEED;
      }
    } else {
      const stopStep = decel * dt;
      if (Math.abs(p.vx) <= stopStep) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * stopStep;
    }

    // Coyote Time & Jump Buffering
    if (p.onGround) {
      p.coyoteTimer = GAME_BALANCE.COYOTE_TIME_SEC;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      p.jumpBufferTimer = GAME_BALANCE.JUMP_BUFFER_SEC;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Execute Jump (Ground/Coyote or Wall Jump)
    if (p.jumpBufferTimer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = -gSign * GAME_BALANCE.JUMP_SPEED;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        this.vfx.spawnDust(p.x + p.w / 2, gSign > 0 ? p.y + p.h : p.y);
        audioManager.playSfx('jump');
      } else if (p.wallDir !== 0) {
        p.vx = -p.wallDir * GAME_BALANCE.WALL_JUMP_VX;
        p.vy = -gSign * GAME_BALANCE.WALL_JUMP_VY;
        p.facing = (-p.wallDir) as 1 | -1;
        p.jumpBufferTimer = 0;
        this.vfx.spawnDust(p.wallDir > 0 ? p.x + p.w : p.x, p.y + p.h / 2, '#fde047');
        audioManager.playSfx('jump');
      }
    }

    // Variable jump height cut when jump key released early
    if (!input.jumpHeld && p.vy * gSign < -140) {
      p.vy *= GAME_BALANCE.JUMP_CUT_MULTIPLIER;
    }

    // Apply Gravity
    p.vy += gAccel * dt;

    // Wall slide cap
    if (!p.onGround && p.wallDir !== 0 && p.vy * gSign > GAME_BALANCE.WALL_SLIDE_MAX_SPEED) {
      p.vy = gSign * GAME_BALANCE.WALL_SLIDE_MAX_SPEED;
    } else if (Math.abs(p.vy) > GAME_BALANCE.MAX_FALL_SPEED) {
      p.vy = Math.sign(p.vy) * GAME_BALANCE.MAX_FALL_SPEED;
    }

    // Horizontal movement + AABB + Crate Pushing
    let pushingCrate = false;
    p.x += p.vx * dt;
    p.wallDir = 0;

    // World horizontal bounds
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
      p.wallDir = -1;
    } else if (p.x + p.w > this.level.worldWidth) {
      p.x = this.level.worldWidth - p.w;
      p.vx = 0;
      p.wallDir = 1;
    }

    for (const plat of this.platforms) {
      if (aabbOverlap(p, plat)) {
        if (p.vx > 0) {
          p.x = plat.x - p.w;
          p.vx = 0;
          p.wallDir = 1;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
          p.vx = 0;
          p.wallDir = -1;
        }
      }
    }

    // Push Crates horizontally
    for (const crate of this.crates) {
      if (aabbOverlap(p, crate)) {
        pushingCrate = true;
        const pushSpeed = p.vx * GAME_BALANCE.CRATE_PUSH_SPEED_FACTOR;
        if (p.vx > 0) {
          crate.vx = Math.max(crate.vx, Math.max(95, pushSpeed));
          p.x = crate.x - p.w;
        } else if (p.vx < 0) {
          crate.vx = Math.min(crate.vx, Math.min(-95, pushSpeed));
          p.x = crate.x + crate.w;
        }
      }
    }

    // Vertical movement + AABB
    p.y += p.vy * dt;
    p.onGround = false;

    const verticalSolids = [...this.getSolidSolidsForPlayer(), ...this.crates];
    for (const solid of verticalSolids) {
      if (aabbOverlap(p, solid)) {
        if (p.vy > 0) {
          p.y = solid.y - p.h;
          p.vy = 0;
          if (gSign > 0) {
            p.onGround = true;
            // Carry with moving platform
            if ('prevX' in solid) {
              const rp = solid as RuntimePlatform;
              p.x += rp.x - rp.prevX;
            }
          }
        } else if (p.vy < 0) {
          p.y = solid.y + solid.h;
          p.vy = 0;
          if (gSign < 0) {
            p.onGround = true;
            if ('prevX' in solid) {
              const rp = solid as RuntimePlatform;
              p.x += rp.x - rp.prevX;
            }
          }
        }
      }
    }

    // Out of bounds respawn
    if (p.y > this.level.worldHeight + 120 || p.y < -160) {
      this.respawnPlayer();
      return;
    }

    // Determine player animation state
    if (!p.onGround && p.wallDir !== 0 && p.vy * gSign > 0) {
      p.action = 'wall_slide';
    } else if (!p.onGround) {
      p.action = p.vy * gSign < 0 ? 'jump' : 'fall';
    } else if (pushingCrate && Math.abs(p.vx) > 10) {
      p.action = 'push';
    } else if (Math.abs(p.vx) > 25) {
      p.action = 'run';
    } else {
      p.action = 'idle';
    }
  }

  private updateCrates(dt: number): void {
    const gAccel = this.gravity * GAME_BALANCE.GRAVITY_PIXEL_SCALE;
    const drag =
      this.friction === 0.05
        ? GAME_BALANCE.CRATE_ICE_DRAG
        : GAME_BALANCE.CRATE_NORMAL_DRAG;

    for (const c of this.crates) {
      c.vy += gAccel * dt;
      if (Math.abs(c.vy) > GAME_BALANCE.MAX_FALL_SPEED) {
        c.vy = Math.sign(c.vy) * GAME_BALANCE.MAX_FALL_SPEED;
      }

      // Horizontal step
      c.x += c.vx * dt;
      c.vx *= drag;
      if (Math.abs(c.vx) < 4) c.vx = 0;

      if (c.x < 0) {
        c.x = 0;
        c.vx = 0;
      } else if (c.x + c.w > this.level.worldWidth) {
        c.x = this.level.worldWidth - c.w;
        c.vx = 0;
      }

      for (const plat of this.platforms) {
        if (aabbOverlap(c, plat)) {
          if (c.vx > 0) c.x = plat.x - c.w;
          else if (c.vx < 0) c.x = plat.x + plat.w;
          c.vx = 0;
        }
      }

      // Vertical step
      c.y += c.vy * dt;
      c.onGround = false;
      for (const plat of this.platforms) {
        if (aabbOverlap(c, plat)) {
          if (c.vy > 0) {
            c.y = plat.y - c.h;
            c.vy = 0;
            c.onGround = true;
          } else if (c.vy < 0) {
            c.y = plat.y + plat.h;
            c.vy = 0;
            c.onGround = true;
          }
        }
      }
    }
  }

  private updateLasersAndTriggers(): void {
    this.activeTriggers.clear();
    this.scaleWeights.clear();

    const cloneRect = this.clone.getCloneRect();

    // 1. Hydraulic Weight Scales (Player 50kg + Clone 50kg + Crates 30kg/50kg)
    for (const scale of this.level.scales) {
      const zone: Rect = {
        x: scale.x - 4,
        y: scale.y - 16,
        w: scale.w + 8,
        h: scale.h + 18,
      };
      let totalKg = 0;
      if (aabbOverlap(this.player, zone)) totalKg += GAME_BALANCE.PLAYER_MASS_KG;
      if (cloneRect && aabbOverlap(cloneRect, zone)) totalKg += GAME_BALANCE.CLONE_MASS_KG;
      for (const c of this.crates) {
        if (aabbOverlap(c, zone)) totalKg += c.massKg;
      }
      this.scaleWeights.set(scale.id, totalKg);
      if (totalKg >= scale.requiredKg) {
        this.activeTriggers.add(scale.triggerId);
      }
    }

    // 2. Pressure Switches (supports both floor and ceiling switches under inverted gravity)
    for (const sw of this.level.switches) {
      const zone: Rect = { x: sw.x - 4, y: sw.y - 10, w: sw.w + 8, h: sw.h + 24 };
      const pressed =
        aabbOverlap(this.player, zone) ||
        (cloneRect !== null && aabbOverlap(cloneRect, zone)) ||
        this.crates.some((c) => aabbOverlap(c, zone));
      if (pressed) {
        this.activeTriggers.add(sw.triggerId);
      }
    }

    // 3. Math Sequence Stone Pads (Fibonacci / Prime / Powers of 2 + Decoy composite pads)
    const targetPads = this.level.mathPads.filter((p) => p.expectedIndex >= 0);
    if (targetPads.length > 0) {
      const nextPad = targetPads.find((pad) => pad.expectedIndex === this.mathStepIndex);
      if (nextPad) {
        const padZone: Rect = { x: nextPad.x - 2, y: nextPad.y - 10, w: nextPad.w + 4, h: nextPad.h + 24 };
        if (
          aabbOverlap(this.player, padZone) ||
          (cloneRect !== null && aabbOverlap(cloneRect, padZone))
        ) {
          this.activatedMathPads.add(nextPad.id);
          this.mathStepIndex++;
          this.lastDecoyPadId = null;
        }
      }

      // Check decoy pads (expectedIndex === -1, e.g. composite numbers 4, 9 in Prime level)
      let onAnyDecoy = false;
      for (const decoy of this.level.mathPads) {
        if (decoy.expectedIndex !== -1) continue;
        const dZone: Rect = { x: decoy.x, y: decoy.y - 8, w: decoy.w, h: decoy.h + 20 };
        if (aabbOverlap(this.player, dZone)) {
          onAnyDecoy = true;
          if (this.lastDecoyPadId !== decoy.id) {
            this.lastDecoyPadId = decoy.id;
            this.stemFeedbackMsg = `${decoy.value} là hợp số — không phải số nguyên tố!`;
            this.stemFeedbackTimer = 2.4;
            this.vfx.triggerShake(4, 0.16);
            audioManager.playSfx('hurt');
          }
        }
      }
      if (!onAnyDecoy) this.lastDecoyPadId = null;

      if (this.mathStepIndex >= targetPads.length) {
        this.activeTriggers.add(targetPads[0].triggerId);
      }
    }

    // 4. Optics Laser Raycast (Walls + Crates + Time-Clone block beams!)
    const blockers: Rect[] = [...this.platforms, ...this.crates];
    if (cloneRect) blockers.push(cloneRect);

    const { segments, activatedSensorIds, mirrorHits } = traceLasers(
      this.level.lasers,
      blockers,
      this.mirrors,
      this.level.sensors
    );
    this.lasers = segments;
    this.mirrorHits = mirrorHits;

    for (const sensor of this.level.sensors) {
      if (activatedSensorIds.has(sensor.id)) {
        this.activeTriggers.add(sensor.triggerId);
      }
    }

    // 5. Nearby rotatable mirror check
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    let foundMirror: string | null = null;
    for (const m of this.mirrors) {
      if (!m.rotatable) continue;
      if (Math.hypot(px - m.x, py - m.y) <= GAME_BALANCE.MIRROR_INTERACT_RADIUS) {
        foundMirror = m.id;
        break;
      }
    }
    this.nearMirrorId = foundMirror;

    // 6. Portal unlock state + audio/shake feedback on newly activated triggers
    this.portalUnlocked =
      !this.level.portalTriggerId || this.activeTriggers.has(this.level.portalTriggerId);

    if (this.activeTriggers.size > this.prevActiveTriggerCount) {
      audioManager.playSfx('switch');
    }
    if (this.portalUnlocked && !this.prevPortalUnlocked && this.level.portalTriggerId) {
      this.vfx.triggerShake(4.5, 0.22);
      this.vfx.spawnBurst(
        this.level.portal.x + this.level.portal.w / 2,
        this.level.portal.y + this.level.portal.h / 2,
        14,
        '#c084fc',
        180,
        0.5,
        0
      );
    }
    this.prevActiveTriggerCount = this.activeTriggers.size;
    this.prevPortalUnlocked = this.portalUnlocked;
  }

  private checkHazards(): void {
    for (const h of this.level.hazards) {
      if (aabbOverlap(this.player, h)) {
        this.respawnPlayer();
        return;
      }
    }

    for (const seg of this.lasers) {
      if (seg.lethal && segmentIntersectsRect(seg, this.player)) {
        this.respawnPlayer();
        return;
      }
    }
  }

  private respawnPlayer(): void {
    this.vfx.spawnBurst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 14, '#fb7185', 200, 0.4, 0.2);
    this.vfx.triggerShake(7, 0.24);
    audioManager.playSfx('hurt');
    this.player.x = this.level.spawn.x;
    this.player.y = this.level.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.deathFlashTimer = 0.28;
    if (this.clone.mode === 'recording') {
      this.clone.reset();
    }
    this.emitHud(true);
  }

  public getRenderState(): EngineRenderState {
    return {
      level: this.level,
      player: this.player,
      clone: this.clone,
      platforms: this.platforms,
      crates: this.crates,
      mirrors: this.mirrors,
      lasers: this.lasers,
      mirrorHits: this.mirrorHits,
      stemOverlayEnabled: this.stemOverlayEnabled,
      stemFeedbackMsg: this.stemFeedbackMsg,
      activeTriggers: this.activeTriggers,
      scaleWeights: this.scaleWeights,
      mathStepIndex: this.mathStepIndex,
      activatedMathPads: this.activatedMathPads,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      gravity: this.gravity,
      friction: this.friction,
      portalUnlocked: this.portalUnlocked,
      nearMirrorId: this.nearMirrorId,
      deathFlashTimer: this.deathFlashTimer,
      timeSec: this.timeSec,
      vfx: this.vfx,
    };
  }

  private emitHud(force: boolean): void {
    const cloneTimerRounded = Math.round(this.clone.getRemainingSec() * 10) / 10;
    const elapsedRounded = Math.round(this.elapsedSec * 10) / 10;
    const invertRounded = Math.ceil(this.invertedControlsSec);
    const targetMathCount = this.level.mathPads.filter((p) => p.expectedIndex >= 0).length;
    const mathProgress = targetMathCount > 0 ? `${this.mathStepIndex}/${targetMathCount}` : '';

    const key = [
      this.clonesLeft,
      this.physicsShiftsLeft,
      this.gravity,
      this.friction,
      this.clone.mode,
      cloneTimerRounded,
      elapsedRounded,
      invertRounded,
      this.portalUnlocked ? 1 : 0,
      this.nearMirrorId ?? '',
      mathProgress,
      this.currentFps,
      this.tutorialStep,
      this.coreModalOpen ? 1 : 0,
      this.levelCompleted ? 1 : 0,
      this.earnedStars,
    ].join('|');

    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.onHudChange({
      clonesLeft: this.clonesLeft,
      physicsShiftsLeft: this.physicsShiftsLeft,
      gravity: this.gravity,
      friction: this.friction,
      cloneMode: this.clone.mode,
      cloneTimerSec: cloneTimerRounded,
      elapsedSec: elapsedRounded,
      invertedControlsSec: invertRounded,
      portalUnlocked: this.portalUnlocked,
      nearMirrorId: this.nearMirrorId,
      mathProgress,
      fps: this.currentFps,
      tutorialStep: this.tutorialStep,
      coreModalOpen: this.coreModalOpen,
      levelCompleted: this.levelCompleted,
      earnedStars: this.earnedStars,
    });
  }
}
