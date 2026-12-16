import { GAME_BALANCE } from '../config/gameBalance';
import type {
  LaserEmitterDef,
  LaserSegment,
  LaserSensorDef,
  MirrorDef,
  MirrorHitInfo,
  Rect,
} from './types';

interface RayHit {
  dist: number;
  x: number;
  y: number;
  kind: 'blocker' | 'mirror' | 'sensor';
  mirror?: MirrorDef;
  sensorId?: string;
}

function raySegmentIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number | null {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * vy - qpy * vx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 0.5 && u >= 0 && u <= 1) {
    return t;
  }
  return null;
}

function rayRectIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  r: Rect
): number | null {
  let tmin = 0.5;
  let tmax: number = GAME_BALANCE.LASER_MAX_LENGTH;

  if (Math.abs(dx) < 1e-6) {
    if (ox < r.x || ox > r.x + r.w) return null;
  } else {
    let tx1 = (r.x - ox) / dx;
    let tx2 = (r.x + r.w - ox) / dx;
    if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
    tmin = Math.max(tmin, tx1);
    tmax = Math.min(tmax, tx2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < r.y || oy > r.y + r.h) return null;
  } else {
    let ty1 = (r.y - oy) / dy;
    let ty2 = (r.y + r.h - oy) / dy;
    if (ty1 > ty2) [ty1, ty2] = [ty2, ty1];
    tmin = Math.max(tmin, ty1);
    tmax = Math.min(tmax, ty2);
    if (tmin > tmax) return null;
  }

  return tmin > 0.5 ? tmin : null;
}

function rayCircleIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  radius: number
): number | null {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  if (t1 > 0.5) return t1;
  const t2 = (-b + sqrtD) / 2;
  if (t2 > 0.5) return t2;
  return null;
}

export function getMirrorEndpoints(mirror: MirrorDef): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number;
  ny: number;
} {
  // Mirror angle in degrees: 30°, 45°, 60° (surface inclination)
  // A 45° mirror reflects a horizontal beam straight up (i = i' = 45°).
  const rad = ((180 - mirror.angle) * Math.PI) / 180;
  const half = mirror.length / 2;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  return {
    x1: mirror.x - ux * half,
    y1: mirror.y - uy * half,
    x2: mirror.x + ux * half,
    y2: mirror.y + uy * half,
    nx: -uy,
    ny: ux,
  };
}

export function traceLasers(
  emitters: LaserEmitterDef[],
  blockers: Rect[],
  mirrors: MirrorDef[],
  sensors: LaserSensorDef[]
): { segments: LaserSegment[]; activatedSensorIds: Set<string>; mirrorHits: MirrorHitInfo[] } {
  const segments: LaserSegment[] = [];
  const activatedSensorIds = new Set<string>();
  const mirrorHits: MirrorHitInfo[] = [];

  for (const emitter of emitters) {
    const len = Math.hypot(emitter.dirX, emitter.dirY) || 1;
    let ox = emitter.x;
    let oy = emitter.y;
    let dx = emitter.dirX / len;
    let dy = emitter.dirY / len;

    for (let bounce = 0; bounce <= GAME_BALANCE.LASER_MAX_BOUNCES; bounce++) {
      let bestHit: RayHit | null = null;

      for (const rect of blockers) {
        const d = rayRectIntersect(ox, oy, dx, dy, rect);
        if (d !== null && (!bestHit || d < bestHit.dist)) {
          bestHit = { dist: d, x: ox + dx * d, y: oy + dy * d, kind: 'blocker' };
        }
      }

      for (const mirror of mirrors) {
        const ep = getMirrorEndpoints(mirror);
        const d = raySegmentIntersect(ox, oy, dx, dy, ep.x1, ep.y1, ep.x2, ep.y2);
        if (d !== null && (!bestHit || d < bestHit.dist)) {
          bestHit = { dist: d, x: ox + dx * d, y: oy + dy * d, kind: 'mirror', mirror };
        }
      }

      for (const sensor of sensors) {
        const d = rayCircleIntersect(ox, oy, dx, dy, sensor.x, sensor.y, sensor.radius);
        if (d !== null && (!bestHit || d < bestHit.dist)) {
          bestHit = {
            dist: d,
            x: ox + dx * d,
            y: oy + dy * d,
            kind: 'sensor',
            sensorId: sensor.id,
          };
        }
      }

      if (!bestHit) {
        segments.push({
          x1: ox,
          y1: oy,
          x2: ox + dx * GAME_BALANCE.LASER_MAX_LENGTH,
          y2: oy + dy * GAME_BALANCE.LASER_MAX_LENGTH,
          lethal: emitter.lethal,
        });
        break;
      }

      segments.push({
        x1: ox,
        y1: oy,
        x2: bestHit.x,
        y2: bestHit.y,
        lethal: emitter.lethal,
      });

      if (bestHit.kind === 'sensor' && bestHit.sensorId) {
        activatedSensorIds.add(bestHit.sensorId);
        break;
      }

      if (bestHit.kind === 'mirror' && bestHit.mirror) {
        // Reflect vector: r = d - 2(d · n)n (Law of Reflection: i = i')
        const ep = getMirrorEndpoints(bestHit.mirror);
        const dot = dx * ep.nx + dy * ep.ny;
        const cosIncidence = Math.max(-1, Math.min(1, Math.abs(dot)));
        const incidenceDeg = Math.round((Math.acos(cosIncidence) * 180) / Math.PI);
        mirrorHits.push({
          mirrorId: bestHit.mirror.id,
          x: bestHit.x,
          y: bestHit.y,
          nx: ep.nx,
          ny: ep.ny,
          incidenceDeg,
        });
        dx = dx - 2 * dot * ep.nx;
        dy = dy - 2 * dot * ep.ny;
        const rLen = Math.hypot(dx, dy) || 1;
        dx /= rLen;
        dy /= rLen;
        ox = bestHit.x + dx * 1.5;
        oy = bestHit.y + dy * 1.5;
      } else {
        break;
      }
    }
  }

  return { segments, activatedSensorIds, mirrorHits };
}

export function segmentIntersectsRect(seg: LaserSegment, r: Rect): boolean {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return false;
  const d = rayRectIntersect(seg.x1, seg.y1, dx / len, dy / len, r);
  return d !== null && d <= len;
}
