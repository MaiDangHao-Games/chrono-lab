import { GAME_BALANCE } from '../config/gameBalance';
import type { CloneFrame, PlayerAction, Rect } from './types';

export type CloneMode = 'idle' | 'recording' | 'playing';

export interface ActiveCloneState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  action: PlayerAction;
  massKg: number;
}

export class TimeCloneManager {
  public mode: CloneMode = 'idle';
  public anchor = { x: 0, y: 0 };
  public activeClone: ActiveCloneState | null = null;

  private frames: CloneFrame[] = [];
  private playIndex = 0;

  public reset(): void {
    this.mode = 'idle';
    this.frames = [];
    this.playIndex = 0;
    this.activeClone = null;
  }

  public startRecording(playerX: number, playerY: number): void {
    this.mode = 'recording';
    this.anchor = { x: playerX, y: playerY };
    this.frames = [];
    this.playIndex = 0;
    this.activeClone = null;
  }

  /**
   * Stops recording and immediately spawns the Time-Clone hologram.
   * Returns the anchor position so the main player rewinds cleanly.
   */
  public finishRecordingAndSpawn(): { x: number; y: number } {
    if (this.frames.length === 0) {
      this.mode = 'idle';
      this.activeClone = null;
      return { ...this.anchor };
    }
    this.mode = 'playing';
    this.playIndex = 0;
    const first = this.frames[0];
    this.activeClone = {
      x: first.x,
      y: first.y,
      vx: first.vx,
      vy: first.vy,
      w: GAME_BALANCE.PLAYER_WIDTH,
      h: GAME_BALANCE.PLAYER_HEIGHT,
      facing: first.facing,
      action: first.action,
      massKg: GAME_BALANCE.CLONE_MASS_KG,
    };
    return { ...this.anchor };
  }

  /**
   * Advances recording or playback by exactly 1 fixed step (1/60s).
   * Returns true if recording just hit 600 frames and auto-rewound.
   */
  public step(playerSnapshot: Omit<CloneFrame, 'frame'>): { autoRewound: boolean; rewindPos?: { x: number; y: number } } {
    if (this.mode === 'recording') {
      this.frames.push({
        frame: this.frames.length,
        ...playerSnapshot,
      });

      if (this.frames.length >= GAME_BALANCE.CLONE_MAX_FRAMES) {
        const rewindPos = this.finishRecordingAndSpawn();
        return { autoRewound: true, rewindPos };
      }
      return { autoRewound: false };
    }

    if (this.mode === 'playing') {
      if (this.playIndex < this.frames.length) {
        const f = this.frames[this.playIndex];
        this.activeClone = {
          x: f.x,
          y: f.y,
          vx: f.vx,
          vy: f.vy,
          w: GAME_BALANCE.PLAYER_WIDTH,
          h: GAME_BALANCE.PLAYER_HEIGHT,
          facing: f.facing,
          action: f.action,
          massKg: GAME_BALANCE.CLONE_MASS_KG,
        };
        this.playIndex++;
      } else {
        this.mode = 'idle';
        this.activeClone = null;
      }
    }

    return { autoRewound: false };
  }

  public getRemainingSec(): number {
    if (this.mode === 'recording') {
      const leftFrames = Math.max(0, GAME_BALANCE.CLONE_MAX_FRAMES - this.frames.length);
      return leftFrames / GAME_BALANCE.FIXED_FPS;
    }
    if (this.mode === 'playing') {
      const leftFrames = Math.max(0, this.frames.length - this.playIndex);
      return leftFrames / GAME_BALANCE.FIXED_FPS;
    }
    return GAME_BALANCE.CLONE_DURATION_SEC;
  }

  public getCloneRect(): Rect | null {
    if (!this.activeClone) return null;
    return {
      x: this.activeClone.x,
      y: this.activeClone.y,
      w: this.activeClone.w,
      h: this.activeClone.h,
    };
  }
}
