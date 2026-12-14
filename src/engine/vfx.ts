import type { PlayerAction } from './types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  gravityScale: number;
}

export interface AfterImage {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  action: PlayerAction;
  inverted: boolean;
  color: string;
  life: number;
  maxLife: number;
}

const MAX_PARTICLES = 180;
const MAX_AFTER_IMAGES = 28;

export class VfxManager {
  public particles: Particle[] = [];
  public afterImages: AfterImage[] = [];
  public shakeTimer = 0;
  public shakeIntensity = 0;
  public shakeOffsetX = 0;
  public shakeOffsetY = 0;

  private cloneTrailCooldown = 0;

  public reset(): void {
    this.particles = [];
    this.afterImages = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.cloneTrailCooldown = 0;
  }

  public triggerShake(intensity: number, durationSec: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, durationSec);
  }

  public spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 160,
    life = 0.45,
    gravityScale = 0.25
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: 3 + Math.random() * 4,
        color,
        life,
        maxLife: life,
        gravityScale,
      });
    }
  }

  public spawnTimeRewindBurst(x: number, y: number): void {
    this.spawnBurst(x, y, 16, '#38bdf8', 210, 0.55, 0);
    this.spawnBurst(x, y, 10, '#fde047', 140, 0.45, 0);
  }

  public spawnLaserSpark(x: number, y: number, lethal: boolean): void {
    if (Math.random() > 0.35) return;
    this.spawnBurst(x, y, 2, lethal ? '#fb7185' : '#fde047', 85, 0.24, 0.05);
  }

  public spawnDust(x: number, y: number, color = '#fffdf5'): void {
    this.spawnBurst(x, y, 5, color, 70, 0.3, -0.05);
  }

  public addAfterImage(
    x: number,
    y: number,
    w: number,
    h: number,
    facing: 1 | -1,
    action: PlayerAction,
    inverted: boolean,
    color = '#38bdf8'
  ): void {
    if (this.afterImages.length >= MAX_AFTER_IMAGES) {
      this.afterImages.shift();
    }
    this.afterImages.push({
      x,
      y,
      w,
      h,
      facing,
      action,
      inverted,
      color,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  public maybeSpawnCloneTrail(
    dt: number,
    x: number,
    y: number,
    w: number,
    h: number,
    facing: 1 | -1,
    action: PlayerAction,
    inverted: boolean
  ): void {
    this.cloneTrailCooldown -= dt;
    if (this.cloneTrailCooldown <= 0) {
      this.cloneTrailCooldown = 0.065;
      this.addAfterImage(x, y, w, h, facing, action, inverted, '#38bdf8');
    }
  }

  public step(dt: number): void {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * p.gravityScale * dt;
      p.vx *= 0.96;
    }

    // Update after-images
    for (let i = this.afterImages.length - 1; i >= 0; i--) {
      const a = this.afterImages[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.afterImages.splice(i, 1);
      }
    }

    // Update screen shake
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const mag = this.shakeIntensity * (this.shakeTimer / 0.25);
      this.shakeOffsetX = (Math.random() - 0.5) * 2 * Math.min(this.shakeIntensity, mag);
      this.shakeOffsetY = (Math.random() - 0.5) * 2 * Math.min(this.shakeIntensity, mag);
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }
    }
  }
}
