import type { ZoneId } from '../data/zones';
import type { FrictionPreset, GravityPreset, MirrorAnglePreset } from '../store/useAppStore';

export type PlayerAction = 'idle' | 'run' | 'jump' | 'fall' | 'wall_slide' | 'push';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlatformDef extends Rect {
  id: string;
  kind: 'solid' | 'moving' | 'door' | 'elevator';
  /** Moving platform endpoints */
  endX?: number;
  endY?: number;
  speed?: number;
  /** Linked trigger ID for doors / elevators */
  triggerId?: string;
  /** Open offset for doors/elevators when triggered */
  openOffsetX?: number;
  openOffsetY?: number;
}

export interface HazardDef extends Rect {
  id: string;
  kind: 'spikes';
}

export interface CrateDef {
  id: string;
  x: number;
  y: number;
  size: number;
  massKg: 30 | 50;
}

export interface ScaleDef extends Rect {
  id: string;
  triggerId: string;
  requiredKg: number;
}

export interface SwitchDef extends Rect {
  id: string;
  triggerId: string;
  label?: string;
}

export interface MirrorDef {
  id: string;
  x: number;
  y: number;
  length: number;
  angle: MirrorAnglePreset;
  rotatable: boolean;
}

export interface LaserEmitterDef {
  id: string;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  lethal: boolean;
}

export interface LaserSensorDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  triggerId: string;
}

export interface MathPadDef extends Rect {
  id: string;
  value: number;
  expectedIndex: number; // 0, 1, 2, ... (-1 = decoy/trap pad!)
  triggerId: string;
}

export interface MirrorHitInfo {
  mirrorId: string;
  x: number;
  y: number;
  nx: number;
  ny: number;
  incidenceDeg: number;
}

export interface CoreQuestion {
  prompt: string;
  formulaHint: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LevelDefinition {
  id: string;
  zoneId: ZoneId;
  code: string;
  name: string;
  worldWidth: number;
  worldHeight: number;
  spawn: { x: number; y: number };
  portal: Rect;
  portalTriggerId?: string;
  maxClones: number;
  maxPhysicsShifts: number;
  parTimeSec: number;
  allowGravityShift: boolean;
  allowFrictionShift: boolean;
  hasTutorial?: boolean;
  sandbox?: boolean;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  crates: CrateDef[];
  scales: ScaleDef[];
  switches: SwitchDef[];
  mirrors: MirrorDef[];
  lasers: LaserEmitterDef[];
  sensors: LaserSensorDef[];
  mathPads: MathPadDef[];
  mathSequenceHint?: string;
  coreQuestion: CoreQuestion;
}

export interface CloneFrame {
  frame: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  action: PlayerAction;
}

export interface LaserSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lethal: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
}

export interface HudSnapshot {
  clonesLeft: number;
  physicsShiftsLeft: number;
  gravity: GravityPreset;
  friction: FrictionPreset;
  cloneMode: 'idle' | 'recording' | 'playing';
  cloneTimerSec: number;
  elapsedSec: number;
  invertedControlsSec: number;
  portalUnlocked: boolean;
  nearMirrorId: string | null;
  mathProgress: string;
  fps: number;
  tutorialStep: number;
  coreModalOpen: boolean;
  levelCompleted: boolean;
  earnedStars: number;
}
