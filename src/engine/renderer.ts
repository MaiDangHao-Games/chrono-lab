import { getMirrorEndpoints } from './optics';
import type { EngineRenderState } from './physicsEngine';
import { spriteManager, type CharacterSkin } from './spriteManager';
import type { PlayerAction } from './types';

function drawChibiCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: 1 | -1,
  action: PlayerAction,
  inverted: boolean,
  isClone: boolean,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (inverted) ctx.scale(1, -1);
  if (facing === -1) ctx.scale(-1, 1);

  if (isClone) {
    ctx.globalAlpha = 0.72;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
  }

  const runSwing = action === 'run' || action === 'push' ? Math.sin(timeSec * 18) * 4 : 0;
  const bob = action === 'idle' ? Math.sin(timeSec * 4.5) * 1.6 : 0;

  // Squash & Stretch + Pose transforms by animation state
  if (action === 'jump') {
    ctx.scale(0.9, 1.12);
  } else if (action === 'fall') {
    ctx.scale(1.08, 0.92);
  } else if (action === 'push') {
    ctx.rotate(0.14);
  } else if (action === 'wall_slide') {
    ctx.rotate(-0.12);
  } else if (action === 'idle') {
    const breath = 1 + Math.sin(timeSec * 3.8) * 0.025;
    ctx.scale(1 / breath, breath);
  }

  // Boots
  ctx.fillStyle = isClone ? '#0284c7' : '#f59e0b';
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-13 + runSwing, 17, 11, 9, 4);
  ctx.roundRect(2 - runSwing, 17, 11, 9, 4);
  ctx.fill();
  ctx.stroke();

  // Lab Coat Body
  ctx.fillStyle = isClone ? '#7dd3fc' : '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-15, -2 + bob, 30, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Scarf
  ctx.fillStyle = isClone ? '#38bdf8' : '#0ea5e9';
  ctx.fillRect(-13, -1 + bob, 26, 6);

  // Head
  ctx.fillStyle = isClone ? '#bae6fd' : '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -13 + bob, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = isClone ? '#0369a1' : '#7c3aed';
  ctx.beginPath();
  ctx.arc(0, -16 + bob, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goggles
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-4, -18 + bob, 4.5, 0, Math.PI * 2);
  ctx.arc(6, -18 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye (looking forward)
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(5, -10 + bob, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: 1 | -1,
  action: PlayerAction,
  inverted: boolean,
  isClone: boolean,
  timeSec: number,
  skin: CharacterSkin
): void {
  const sprites = spriteManager.getCharacterSprites(skin);
  let sheet = sprites.idle;
  let fps = 14;
  if (action === 'run' || action === 'push') {
    sheet = sprites.run;
    fps = 18;
  } else if (action === 'jump') {
    sheet = sprites.jump;
    fps = 1;
  } else if (action === 'fall') {
    sheet = sprites.fall;
    fps = 1;
  } else if (action === 'wall_slide') {
    sheet = sprites.wallSlide;
    fps = 14;
  }

  if (spriteManager.isReady(sheet)) {
    const frameW = 32;
    const frameH = 32;
    const totalFrames = Math.max(1, Math.floor(sheet.naturalWidth / frameW));
    const frameIdx = totalFrames > 1 ? Math.floor(timeSec * fps) % totalFrames : 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x + w / 2, y + h / 2);
    if (inverted) ctx.scale(1, -1);
    if (facing === -1) ctx.scale(-1, 1);

    if (isClone) {
      ctx.globalAlpha = 0.72;
      ctx.filter = 'hue-rotate(155deg) saturate(1.8) brightness(1.15)';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
    }

    // Draw 32x32 sprite scaled up crisply to 58x58 aligned with feet
    const drawSize = 58;
    ctx.drawImage(
      sheet,
      frameIdx * frameW,
      0,
      frameW,
      frameH,
      -drawSize / 2,
      -drawSize / 2 - 2,
      drawSize,
      drawSize
    );
    ctx.restore();
    return;
  }

  // Fallback vector chibi while images load
  drawChibiCharacter(ctx, x, y, w, h, facing, action, inverted, isClone, timeSec);
}

export function renderEngineFrame(
  ctx: CanvasRenderingContext2D,
  state: EngineRenderState,
  characterSkin: CharacterSkin = 'Mask Dude'
): void {
  const { level, cameraX, cameraY, timeSec } = state;
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;

  // 1. Pixel Adventure Scrolling Tiled Background (screen space)
  const bgPath =
    level.zoneId === 'mechanics'
      ? '/Free/Background/Yellow.png'
      : level.zoneId === 'optics'
      ? '/Free/Background/Blue.png'
      : '/Free/Background/Purple.png';
  const bgImg = spriteManager.load(bgPath);

  if (spriteManager.isReady(bgImg)) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const tile = 64;
    const offY = Math.floor((timeSec * 18) % tile);
    const offX = Math.floor((-cameraX * 0.15) % tile);
    for (let x = offX - tile; x < vw + tile; x += tile) {
      for (let y = offY - tile; y < vh + tile; y += tile) {
        ctx.drawImage(bgImg, x, y, tile, tile);
      }
    }
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, vh);
    if (level.zoneId === 'mechanics') {
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.68, '#bae6fd');
      grad.addColorStop(1, '#fef08a');
    } else if (level.zoneId === 'optics') {
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(0.58, '#0284c7');
      grad.addColorStop(1, '#7dd3fc');
    } else {
      grad.addColorStop(0, '#4c1d95');
      grad.addColorStop(0.58, '#7c3aed');
      grad.addColorStop(1, '#22d3ee');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);
  }

  // Parallax Era Decorations (Pixel Adventure Saw/Gears instead of vector clouds/gears)
  if (level.zoneId === 'mechanics') {
    const sawImg = spriteManager.load('/Free/Traps/Saw/On (38x38).png');
    if (spriteManager.isReady(sawImg)) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.72;
      const totalF = Math.max(1, Math.floor(sawImg.naturalWidth / 38));
      const fIdx = Math.floor(timeSec * 14) % totalF;
      const gx1 = 1030 - cameraX * 0.15;
      const gx2 = 1118 - cameraX * 0.15;
      ctx.drawImage(sawImg, fIdx * 38, 0, 38, 38, gx1 - 46, 460 - 46, 92, 92);
      ctx.drawImage(sawImg, ((totalF - 1 - fIdx) * 38), 0, 38, 38, gx2 - 32, 528 - 32, 64, 64);
      ctx.restore();
    }
  } else if (level.zoneId === 'optics') {
    for (let i = 0; i < 24; i++) {
      const sx = (i * 83 + 30) % vw;
      const sy = (i * 47 + 25) % 300;
      const r = 2 + Math.sin(timeSec * 3 + i) * 1.2;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1, r), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let b = 0; b < 9; b++) {
      const bx = 90 + b * 140;
      const by = vh - 60 - ((timeSec * 48 + b * 75) % 520);
      ctx.fillStyle = b % 2 === 0 ? 'rgba(103,232,249,0.55)' : 'rgba(253,224,71,0.55)';
      ctx.beginPath();
      ctx.arc(bx, by, 8 + (b % 3) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Begin World Space (with screen shake offset)
  ctx.save();
  ctx.translate(-cameraX + state.vfx.shakeOffsetX, -cameraY + state.vfx.shakeOffsetY);

  // 2. Platforms, Doors & Elevators (100% Pixel Adventure Sprites)
  const terrainImg = spriteManager.load('/Free/Terrain/Terrain (16x16).png');
  const brownPlatImg = spriteManager.load('/Free/Traps/Platforms/Brown On (32x8).png');
  const greyPlatImg = spriteManager.load('/Free/Traps/Platforms/Grey On (32x8).png');
  const blockImg = spriteManager.load('/Free/Traps/Blocks/Idle.png');
  const terrainReady = spriteManager.isReady(terrainImg);

  for (const p of state.platforms) {
    ctx.save();
    // Floating jumping platforms (thin ledges) & moving/elevator platforms -> Pixel Adventure animated platforms
    const isFloatingLedge = p.kind === 'solid' && p.h <= 32 && p.y > 40 && p.y < 600;
    if ((isFloatingLedge || p.kind === 'moving' || p.kind === 'elevator') && spriteManager.isReady(brownPlatImg)) {
      const platSheet =
        p.kind === 'moving' || p.kind === 'elevator' || level.zoneId !== 'mechanics'
          ? greyPlatImg
          : brownPlatImg;
      if (spriteManager.isReady(platSheet)) {
        ctx.imageSmoothingEnabled = false;
        const frames = Math.max(1, Math.floor(platSheet.naturalWidth / 32));
        const fIdx = Math.floor(timeSec * 12) % frames;
        const segW = 64;
        const segH = Math.max(20, p.h);
        for (let tx = p.x; tx < p.x + p.w; tx += segW) {
          const drawW = Math.min(segW, p.x + p.w - tx);
          ctx.drawImage(platSheet, fIdx * 32, 0, 32, 8, tx, p.y, drawW, segH);
        }
        if (state.friction === 0.05) {
          ctx.fillStyle = 'rgba(103, 232, 249, 0.5)';
          ctx.fillRect(p.x, p.y, p.w, 6);
        }
        ctx.restore();
        continue;
      }
    }

    // Doors -> Stacked Pixel Adventure Block sprites
    if (p.kind === 'door' && spriteManager.isReady(blockImg)) {
      ctx.imageSmoothingEnabled = false;
      const cell = Math.max(24, p.w);
      for (let ty = p.y; ty < p.y + p.h; ty += cell) {
        const drawH = Math.min(cell, p.y + p.h - ty);
        ctx.drawImage(blockImg, p.x, ty, p.w, drawH);
      }
      ctx.fillStyle = 'rgba(251, 113, 133, 0.32)';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.restore();
      continue;
    }

    if (p.kind === 'solid' && terrainReady) {
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 4);
      ctx.clip();

      // Tile coords in Pixel Adventure Terrain (16x16).png
      const srcTopX = level.zoneId === 'mechanics' ? 112 : level.zoneId === 'optics' ? 208 : 16;
      const srcTopY = level.zoneId === 'quantum' ? 128 : 0;
      const srcBodyX = srcTopX;
      const srcBodyY = srcTopY + 16;
      const tileSize = 32;

      for (let tx = p.x; tx < p.x + p.w; tx += tileSize) {
        for (let ty = p.y; ty < p.y + p.h; ty += tileSize) {
          const isTopRow = ty === p.y;
          ctx.drawImage(
            terrainImg,
            isTopRow ? srcTopX : srcBodyX,
            isTopRow ? srcTopY : srcBodyY,
            16,
            16,
            tx,
            ty,
            tileSize,
            tileSize
          );
        }
      }

      if (state.friction === 0.05) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
        ctx.fillRect(p.x, p.y, p.w, 10);
      }
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.restore();
      continue;
    }

    let bodyFill = '#b45309';
    let trimFill = '#22c55e';
    if (level.zoneId === 'optics') {
      bodyFill = '#cbd5e1';
      trimFill = '#fbbf24';
    } else if (level.zoneId === 'quantum') {
      bodyFill = '#312e81';
      trimFill = '#22d3ee';
    }
    if (p.kind === 'door') {
      bodyFill = '#fb7185';
      trimFill = '#fda4af';
    } else if (p.kind === 'elevator' || p.kind === 'moving') {
      bodyFill = '#0ea5e9';
      trimFill = '#fde047';
    }
    if (state.friction === 0.05 && p.kind === 'solid') {
      trimFill = '#67e8f9';
    }

    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 8);
    ctx.fill();
    ctx.stroke();

    if (p.h >= 20 && p.kind !== 'door') {
      ctx.fillStyle = trimFill;
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, 8);
    }
    ctx.restore();
  }

  // 3. Hazards (Pixel Adventure Spikes)
  const spikeImg = spriteManager.load('/Free/Traps/Spikes/Idle.png');
  const spikeReady = spriteManager.isReady(spikeImg);
  for (const h of level.hazards) {
    ctx.save();
    if (spikeReady) {
      ctx.imageSmoothingEnabled = false;
      const tileW = 28;
      for (let sx = h.x; sx < h.x + h.w; sx += tileW) {
        const wDraw = Math.min(tileW, h.x + h.w - sx);
        ctx.drawImage(spikeImg, sx, h.y - 4, wDraw, h.h + 4);
      }
    } else {
      ctx.fillStyle = '#fb7185';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.5;
      const toothW = 20;
      const count = Math.max(1, Math.floor(h.w / toothW));
      const step = h.w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(h.x + i * step, h.y + h.h);
        ctx.lineTo(h.x + i * step + step / 2, h.y);
        ctx.lineTo(h.x + (i + 1) * step, h.y + h.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 4. Hydraulic Weight Scales (Pixel Adventure Metallic Plate)
  const scalePlateImg = spriteManager.load('/Free/Traps/Platforms/Grey Off.png');
  for (const s of level.scales) {
    const currentKg = state.scaleWeights.get(s.id) ?? 0;
    const met = currentKg >= s.requiredKg;
    const dip = met ? 6 : Math.min(4, (currentKg / s.requiredKg) * 4);

    ctx.save();
    if (spriteManager.isReady(scalePlateImg)) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scalePlateImg, s.x, s.y + dip, s.w, Math.max(14, s.h - dip));
      ctx.fillStyle = met ? 'rgba(34, 197, 94, 0.45)' : 'rgba(251, 113, 133, 0.45)';
      ctx.fillRect(s.x, s.y + dip, s.w, 6);
    } else {
      ctx.fillStyle = met ? '#22c55e' : '#fb7185';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(s.x, s.y + dip, s.w, s.h - dip, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Weight pill label + analog hydraulic gauge dial
    const ratio = Math.min(1, currentKg / s.requiredKg);
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.roundRect(s.x + s.w / 2 - 52, s.y - 34, 104, 26, 10);
    ctx.fill();
    ctx.stroke();

    // Mini dial circle on left of pill
    const dialX = s.x + s.w / 2 - 36;
    const dialY = s.y - 21;
    ctx.fillStyle = met ? '#bbf7d0' : '#fee2e2';
    ctx.beginPath();
    ctx.arc(dialX, dialY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dial needle sweeps from -135° to +45°
    const needleAngle = (-135 + ratio * 180) * (Math.PI / 180);
    ctx.strokeStyle = met ? '#15803d' : '#be123c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(needleAngle) * 6.5, dialY + Math.sin(needleAngle) * 6.5);
    ctx.stroke();

    ctx.fillStyle = met ? '#15803d' : '#be123c';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${currentKg}/${s.requiredKg}kg`, s.x + s.w / 2 + 10, s.y - 17);
    ctx.restore();
  }

  // 5. Pressure Switches
  for (const sw of level.switches) {
    const active = state.activeTriggers.has(sw.triggerId);
    ctx.save();
    ctx.fillStyle = active ? '#22c55e' : '#f59e0b';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(sw.x, sw.y + (active ? 6 : 0), sw.w, sw.h - (active ? 6 : 0), 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Math Sequence Stone Pads
  for (const pad of level.mathPads) {
    const done = state.activatedMathPads.has(pad.id);
    ctx.save();
    ctx.fillStyle = done ? '#4ade80' : '#fef3c7';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e1b4b';
    ctx.font = '700 18px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(pad.value), pad.x + pad.w / 2, pad.y + pad.h - 7);
    ctx.restore();
  }

  // 7. Optical Sensors & Laser Emitters & Beams
  for (const sensor of level.sensors) {
    const hit = state.activeTriggers.has(sensor.triggerId);
    ctx.save();
    ctx.fillStyle = hit ? '#4ade80' : '#e2e8f0';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sensor.x, sensor.y, sensor.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hit ? '#fef08a' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(sensor.x, sensor.y, sensor.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const seg of state.lasers) {
    ctx.save();
    ctx.strokeStyle = seg.lethal ? 'rgba(225,29,72,0.35)' : 'rgba(253,224,71,0.4)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    ctx.strokeStyle = seg.lethal ? '#fb7185' : '#fde047';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }

  for (const em of level.lasers) {
    ctx.save();
    ctx.fillStyle = em.lethal ? '#e11d48' : '#0284c7';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(em.x, em.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 8. Mirrors (30°, 45°, 60°)
  for (const m of state.mirrors) {
    const ep = getMirrorEndpoints(m);
    const isNear = state.nearMirrorId === m.id;
    ctx.save();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ep.x1, ep.y1);
    ctx.lineTo(ep.x2, ep.y2);
    ctx.stroke();

    ctx.strokeStyle = isNear ? '#fde047' : '#e0f2fe';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Angle badge
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(m.x - 28, m.y + 26, 56, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e1b4b';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${m.angle}°`, m.x, m.y + 41);

    if (isNear) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(m.x - 48, m.y - 54, 96, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e1b4b';
      ctx.font = '700 11px "Fredoka", sans-serif';
      ctx.fillText('[E] Xoay gương', m.x, m.y - 39);
    }
    ctx.restore();
  }

  // 9. Mass Crates (Pixel Adventure Box1=30kg / Box2=50kg)
  const box1Img = spriteManager.load('/Free/Items/Boxes/Box1/Idle.png');
  const box2Img = spriteManager.load('/Free/Items/Boxes/Box2/Idle.png');
  for (const c of state.crates) {
    ctx.save();
    const img = c.massKg === 50 ? box2Img : box1Img;
    if (spriteManager.isReady(img)) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, c.x - 4, c.y - 2, c.w + 8, c.h + 4);
    } else {
      ctx.fillStyle = c.massKg === 50 ? '#f59e0b' : '#fde047';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Crisp mass pill on crate
    ctx.fillStyle = 'rgba(255,253,245,0.92)';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(c.x + c.w / 2 - 20, c.y + c.h / 2 - 9, 40, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e1b4b';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${c.massKg}kg`, c.x + c.w / 2, c.y + c.h / 2 + 4);
    ctx.restore();
  }

  // 10. Time Core Portal (Pixel Adventure End Trophy!)
  const portal = level.portal;
  const pcx = portal.x + portal.w / 2;
  const pcy = portal.y + portal.h / 2;
  const trophyIdle = spriteManager.load('/Free/Items/Checkpoints/End/End (Idle).png');
  const trophyActive = spriteManager.load('/Free/Items/Checkpoints/End/End (Pressed) (64x64).png');
  ctx.save();
  if (state.portalUnlocked && spriteManager.isReady(trophyActive)) {
    ctx.imageSmoothingEnabled = false;
    const totalF = Math.max(1, Math.floor(trophyActive.naturalWidth / 64));
    const fIdx = Math.floor(timeSec * 12) % totalF;
    ctx.drawImage(trophyActive, fIdx * 64, 0, 64, 64, pcx - 44, portal.y + portal.h - 86, 88, 88);
  } else if (spriteManager.isReady(trophyIdle)) {
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = state.portalUnlocked ? 1 : 0.45;
    ctx.drawImage(trophyIdle, pcx - 44, portal.y + portal.h - 86, 88, 88);
    ctx.globalAlpha = 1;
  } else {
    const pulse = 30 + Math.sin(timeSec * 4) * 4;
    ctx.fillStyle = state.portalUnlocked ? '#c084fc' : '#94a3b8';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pcx, pcy, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(pcx - 52, portal.y - 30, 104, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state.portalUnlocked ? '#6b21a8' : '#475569';
  ctx.font = '700 11px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.portalUnlocked ? 'LÕI ĐÃ MỞ!' : 'ĐANG KHÓA', pcx, portal.y - 15);
  ctx.restore();

  // 11. Recording Anchor Ghost Marker
  if (state.clone.mode === 'recording') {
    ctx.save();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(state.clone.anchor.x, state.clone.anchor.y, state.player.w, state.player.h);
    ctx.restore();
  }

  // 11.5 After-Image Ghost Trails (Time-Clone)
  for (const img of state.vfx.afterImages) {
    const alpha = (img.life / img.maxLife) * 0.42;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = img.color;
    ctx.beginPath();
    ctx.roundRect(img.x + 4, img.y + 6, img.w - 8, img.h - 8, 10);
    ctx.fill();
    ctx.restore();
  }

  // 12. Active Time-Clone Hologram (50kg Pixel Adventure Sprite)
  if (state.clone.activeClone) {
    const cl = state.clone.activeClone;
    drawPixelCharacter(
      ctx,
      cl.x,
      cl.y,
      cl.w,
      cl.h,
      cl.facing,
      cl.action,
      state.gravity < 0,
      true,
      timeSec,
      characterSkin
    );
  }

  // 13. Main Player (Pixel Adventure Sprite)
  drawPixelCharacter(
    ctx,
    state.player.x,
    state.player.y,
    state.player.w,
    state.player.h,
    state.player.facing,
    state.player.action,
    state.gravity < 0,
    false,
    timeSec,
    characterSkin
  );

  // 13.5 VFX Particles (Time Rewind, Laser Sparks, Dust)
  for (const pt of state.vfx.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 13.8 Live STEM Lens Overlay (Vectors P = m*g, Friction F_ms, Optics Normal & i = i')
  if (state.stemOverlayEnabled) {
    const drawArrow = (x1: number, y1: number, x2: number, y2: number, color: string, label: string) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - Math.cos(ang - 0.5) * 9, y2 - Math.sin(ang - 0.5) * 9);
      ctx.lineTo(x2 - Math.cos(ang + 0.5) * 9, y2 - Math.sin(ang + 0.5) * 9);
      ctx.closePath();
      ctx.fill();

      // Compact pill label
      ctx.font = '700 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width + 10;
      const lx = x2 - tw / 2;
      const ly = y2 + (y2 >= y1 ? 6 : -22);
      ctx.fillStyle = 'rgba(255,253,245,0.92)';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw, 17, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e1b4b';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + tw / 2, ly + 12);
      ctx.restore();
    };

    // Moving crates: show live friction force F_ms = μ * m * g
    for (const c of state.crates) {
      if (Math.abs(c.vx) > 20) {
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2;
        const fDir = c.vx > 0 ? -1 : 1;
        const fMs = Math.round(state.friction * c.massKg * Math.abs(state.gravity));
        drawArrow(cx, cy, cx + fDir * (state.friction === 0.05 ? 24 : 44), cy, '#38bdf8', `Fms=${fMs}N`);
      }
    }

    // Optics Mirrors: dashed Normal line + live i = i' angle pill
    for (const hit of state.mirrorHits) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(hit.x - hit.nx * 44, hit.y - hit.ny * 44);
      ctx.lineTo(hit.x + hit.nx * 44, hit.y + hit.ny * 44);
      ctx.stroke();
      ctx.setLineDash([]);

      const label = `i=i′=${hit.incidenceDeg}°`;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hit.x - tw / 2, hit.y - 38, tw, 19, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e1b4b';
      ctx.textAlign = 'center';
      ctx.fillText(label, hit.x, hit.y - 25);
      ctx.restore();
    }
  }

  ctx.restore();

  // Educational Math Decoy Feedback Pill (screen space)
  if (state.stemFeedbackMsg) {
    ctx.save();
    ctx.font = '700 15px "Fredoka", sans-serif';
    const tw = ctx.measureText(state.stemFeedbackMsg).width + 30;
    const bx = vw / 2 - tw / 2;
    ctx.fillStyle = '#ffe4e6';
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, 74, tw, 34, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.textAlign = 'center';
    ctx.fillText(state.stemFeedbackMsg, vw / 2, 96);
    ctx.restore();
  }

  // 14. Brief Red Flash on Hazard Respawn
  if (state.deathFlashTimer > 0) {
    ctx.fillStyle = `rgba(251, 113, 133, ${state.deathFlashTimer * 1.4})`;
    ctx.fillRect(0, 0, vw, vh);
  }
}
