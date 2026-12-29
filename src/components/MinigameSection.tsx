'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARENA_COLS,
  ARENA_ROWS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  cellIndex,
  createLevelState,
  DIR_DOWN,
  DIR_LEFT,
  DIR_RIGHT,
  DIR_UP,
  entityVisualPos,
  LEVELS,
  PLAYABLE_HEROES,
  resolveHeroByImage,
  sameDir,
  stepArcadeState,
  TILE_PX,
  triggerIceBreath,
  type ArcadeEvent,
  type ArcadeState,
  type Direction,
  type EnemyEntity,
  type EnemyKind,
  type FruitEntity,
  type GamePhase,
  type HeroId,
} from '../lib/arcadeEngine';
import { GamepadIcon, PRIMARY_BTN_STYLE, SnowflakeIcon } from './PixelIcons';

export interface MinigameSectionProps {
  playerImage: string;
}

interface HudSnapshot {
  phase: GamePhase;
  levelIndex: number;
  wave: 1 | 2;
  fruitsLeft: number;
  waveTotal: number;
  score: number;
  defeatedBy: EnemyKind | null;
}

const KEY_TO_DIR: Record<string, Direction> = {
  ArrowUp: DIR_UP,
  ArrowDown: DIR_DOWN,
  ArrowLeft: DIR_LEFT,
  ArrowRight: DIR_RIGHT,
  w: DIR_UP,
  W: DIR_UP,
  s: DIR_DOWN,
  S: DIR_DOWN,
  a: DIR_LEFT,
  A: DIR_LEFT,
  d: DIR_RIGHT,
  D: DIR_RIGHT,
};

const DPAD_BTN_STYLE: React.CSSProperties = {
  width: 54,
  height: 48,
  border: '2px solid #3FA9D8',
  borderRadius: 10,
  background: '#020A12',
  boxShadow: 'inset 0 0 14px 0 rgba(111,214,255,0.7)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: 0,
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
};

/** Lightweight Web Audio 8-bit synthesizer with zero external audio files. */
class RetroSoundSynth {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const startAt = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, startAt);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startAt + duration);
      }
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.01);
    } catch {
      // Ignore audio scheduling errors when tab audio is restricted.
    }
  }

  unlock(): void {
    this.ensureContext();
  }

  play(event: ArcadeEvent): void {
    switch (event.type) {
      case 'freeze': {
        const pitch = Math.min(1320, 560 + event.step * 58);
        this.tone('triangle', pitch, pitch * 1.16, 0.048, 0.075);
        break;
      }
      case 'shatter': {
        const pitch = Math.max(210, 520 - event.step * 28);
        this.tone('square', pitch, pitch * 0.62, 0.052, 0.055);
        break;
      }
      case 'blocked': {
        this.tone('triangle', 170, 120, 0.055, 0.06);
        break;
      }
      case 'pickup': {
        const base = event.kind === 'cherry' ? 587.33 : 659.25;
        this.tone('square', base, base, 0.065, 0.065, 0);
        this.tone('square', base * 1.5, base * 1.5, 0.095, 0.065, 0.06);
        break;
      }
      case 'blockCharge': {
        this.tone('square', 330, 660, 0.08, 0.075, 0);
        this.tone('triangle', 880, 1174, 0.11, 0.08, 0.07);
        break;
      }
      case 'wave2': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => this.tone('square', n, n, 0.085, 0.065, idx * 0.07));
        break;
      }
      case 'levelClear': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, idx) => this.tone('triangle', n, n, 0.11, 0.085, idx * 0.075));
        break;
      }
      case 'gameWon': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
        notes.forEach((n, idx) =>
          this.tone('square', n, n, idx === notes.length - 1 ? 0.24 : 0.095, 0.07, idx * 0.08)
        );
        break;
      }
      case 'playerHit': {
        this.tone('sawtooth', 340, 190, 0.14, 0.075, 0);
        this.tone('sawtooth', 185, 92, 0.22, 0.075, 0.13);
        break;
      }
    }
  }
}

function drawPixelStonePillar(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  ctx.fillStyle = '#182B44';
  ctx.fillRect(px + 2, py + 2, TILE_PX - 4, TILE_PX - 4);

  ctx.fillStyle = '#2B486B';
  ctx.fillRect(px + 4, py + 4, TILE_PX - 8, TILE_PX - 12);

  ctx.fillStyle = '#4B74A1';
  ctx.fillRect(px + 4, py + 4, TILE_PX - 8, 5);
  ctx.fillRect(px + 4, py + 4, 5, TILE_PX - 12);

  ctx.fillStyle = '#0F1B2B';
  ctx.fillRect(px + 4, py + TILE_PX - 10, TILE_PX - 8, 6);

  // Corner frost rivets
  ctx.fillStyle = '#8AD8FF';
  ctx.fillRect(px + 8, py + 8, 4, 4);
  ctx.fillRect(px + TILE_PX - 12, py + 8, 4, 4);
  ctx.fillRect(px + 8, py + TILE_PX - 16, 4, 4);
  ctx.fillRect(px + TILE_PX - 12, py + TILE_PX - 16, 4, 4);
}

function drawFallbackIceBlock(ctx: CanvasRenderingContext2D, px: number, py: number, size: number): void {
  ctx.fillStyle = '#62C8F5';
  ctx.fillRect(px, py, size, size);
  ctx.fillStyle = '#B8EEFF';
  ctx.fillRect(px + 3, py + 3, size - 6, 7);
  ctx.fillRect(px + 3, py + 3, 6, size - 9);
  ctx.fillStyle = '#9BE3FF';
  ctx.fillRect(px + 7, py + 11, size - 14, size - 18);
  ctx.fillStyle = '#2D86B8';
  ctx.fillRect(px + 3, py + size - 7, size - 6, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px + 7, py + 7, 5, 5);
}

function drawPixelBanana(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const p = 3;
  const ox = -8 * p;
  const oy = -8 * p;
  const dot = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * p, oy + gy * p, w * p, h * p);
  };
  // Stem
  dot(10, 2, 2, 2, '#7A4B14');
  // Outer golden curve
  dot(9, 4, 3, 3, '#FFB51F');
  dot(8, 7, 4, 3, '#FFD23F');
  dot(6, 9, 5, 3, '#FFD23F');
  dot(3, 10, 5, 3, '#FFB51F');
  dot(2, 9, 2, 2, '#E08A10');
  // Bright highlight
  dot(9, 5, 1, 3, '#FFF6C4');
  dot(7, 8, 2, 2, '#FFF6C4');
  dot(4, 10, 3, 1, '#FFF6C4');
  // Bottom shading
  dot(4, 12, 4, 1, '#C9780B');
  dot(8, 10, 2, 2, '#C9780B');
  dot(2, 9, 1, 1, '#7A4B14');
  ctx.restore();
}

function drawPixelGrape(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const p = 3;
  const ox = -8 * p;
  const oy = -8 * p;
  const dot = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * p, oy + gy * p, w * p, h * p);
  };
  // Stem and mint leaf
  dot(7, 2, 2, 2, '#5ED99C');
  dot(9, 3, 3, 2, '#3BB278');
  // Grape cluster berries
  const berries: readonly [number, number, string][] = [
    [5, 4, '#9E73FF'],
    [8, 4, '#8352F2'],
    [4, 7, '#9E73FF'],
    [7, 7, '#8352F2'],
    [10, 7, '#673AB7'],
    [5, 10, '#8352F2'],
    [8, 10, '#673AB7'],
    [6, 12, '#562B9E'],
  ];
  for (const [bx, by, col] of berries) {
    dot(bx, by, 3, 3, col);
    dot(bx, by, 1, 1, '#EFE6FF');
  }
  ctx.restore();
}

function drawFruit(
  ctx: CanvasRenderingContext2D,
  fruit: FruitEntity,
  cherryImg: HTMLImageElement | null,
  elapsed: number,
  reducedMotion: boolean,
  trappedInIce: boolean
): void {
  const cx = (fruit.x + 0.5) * TILE_PX;
  const bob =
    reducedMotion || trappedInIce ? 0 : Math.sin(elapsed * 4.2 + fruit.x * 0.9 + fruit.y) * 2.4;
  const cy = (fruit.y + 0.5) * TILE_PX + bob;
  const popScale = fruit.spawnAnim > 0 ? 1 + Math.sin(fruit.spawnAnim * Math.PI) * 0.28 : 1;

  if (!trappedInIce) {
    ctx.fillStyle = 'rgba(2, 10, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, (fruit.y + 0.84) * TILE_PX, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (fruit.kind === 'cherry') {
    if (cherryImg && cherryImg.complete && cherryImg.naturalWidth > 0) {
      const size = 34 * popScale;
      ctx.drawImage(cherryImg, cx - size / 2, cy - size / 2, size, size);
    } else {
      ctx.fillStyle = '#E63950';
      ctx.fillRect(cx - 10, cy - 4, 9, 9);
      ctx.fillRect(cx + 1, cy - 2, 9, 9);
      ctx.fillStyle = '#6BE088';
      ctx.fillRect(cx - 3, cy - 12, 6, 8);
    }
    return;
  }

  if (fruit.kind === 'banana') {
    drawPixelBanana(ctx, cx, cy, popScale);
  } else {
    drawPixelGrape(ctx, cx, cy, popScale);
  }
}

function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  reducedMotion: boolean
): void {
  const pos = entityVisualPos(enemy);
  const cx = (pos.rx + 0.5) * TILE_PX;
  const cy = (pos.ry + 0.5) * TILE_PX;
  const stepFrame = reducedMotion ? 0 : Math.floor(enemy.animPhase) % 2;
  const p = 3;
  const ox = Math.round(cx - 6 * p);
  const oy = Math.round(cy - 6 * p - (reducedMotion ? 0 : stepFrame === 1 ? 1.5 : 0));

  // Shadow
  ctx.fillStyle = 'rgba(2, 10, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx, (pos.ry + 0.88) * TILE_PX, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const rect = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * p, oy + gy * p, w * p, h * p);
  };

  const lookX = enemy.dir.dx;
  const lookY = enemy.dir.dy;

  if (enemy.kind === 'fiaca') {
    // Classic purple La Fiaca monster with animated pixel feet and tracking eyes
    rect(2, 1, 8, 1, '#6B5BB5');
    rect(1, 2, 10, 8, '#6B5BB5');
    rect(2, 2, 8, 1, '#9C8DE6');
    rect(1, 3, 2, 4, '#9C8DE6');
    rect(9, 4, 2, 6, '#4E3F96');
    // Animated feet
    if (stepFrame === 0) {
      rect(2, 10, 3, 2, '#4E3F96');
      rect(7, 10, 3, 1, '#6B5BB5');
    } else {
      rect(2, 10, 3, 1, '#6B5BB5');
      rect(7, 10, 3, 2, '#4E3F96');
    }
    // Sleepy-grumpy eyes & mouth
    rect(2, 4, 3, 1, '#4E3F96');
    rect(7, 4, 3, 1, '#4E3F96');
    rect(2, 5, 3, 2, '#FFFFFF');
    rect(7, 5, 3, 2, '#FFFFFF');
    const pupilOffsetX = lookX > 0 ? 1 : 0;
    const pupilOffsetY = lookY > 0 ? 1 : 0;
    rect(3 + pupilOffsetX, 5 + pupilOffsetY, 1, 1, '#15102B');
    rect(8 + pupilOffsetX, 5 + pupilOffsetY, 1, 1, '#15102B');
    rect(4, 8, 4, 1, '#15102B');
    return;
  }

  // El Antojo: fiery horned monster that glows when charging and flashes cyan when stunned
  const stunned = enemy.stunTimer > 0;
  const bodyMain = stunned ? '#62C8F5' : enemy.charging ? '#FF4D2E' : '#DF472F';
  const bodyLight = stunned ? '#C7F2FF' : '#FF865E';
  const bodyDark = stunned ? '#2A7CA8' : '#9E2519';
  const hornColor = stunned ? '#E8FAFF' : '#FFB51F';

  if (enemy.charging && !reducedMotion) {
    ctx.fillStyle = 'rgba(255, 118, 46, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curved golden horns
  rect(1, 0, 2, 2, hornColor);
  rect(9, 0, 2, 2, hornColor);
  rect(2, 1, 1, 1, '#FFF1B8');
  rect(9, 1, 1, 1, '#FFF1B8');

  // Muscular pixel body
  rect(2, 2, 8, 8, bodyMain);
  rect(1, 3, 10, 7, bodyMain);
  rect(2, 2, 7, 1, bodyLight);
  rect(1, 3, 2, 4, bodyLight);
  rect(9, 4, 2, 6, bodyDark);

  if (stepFrame === 0) {
    rect(2, 10, 3, 2, bodyDark);
    rect(7, 10, 3, 1, bodyMain);
  } else {
    rect(2, 10, 3, 1, bodyMain);
    rect(7, 10, 3, 2, bodyDark);
  }

  // Fierce V-brows and glowing eyes
  rect(2, 4, 2, 1, '#260B08');
  rect(4, 5, 1, 1, '#260B08');
  rect(7, 5, 1, 1, '#260B08');
  rect(8, 4, 2, 1, '#260B08');

  rect(2, 5, 2, 2, '#FFF5C0');
  rect(8, 5, 2, 2, '#FFF5C0');
  const pxOff = lookX > 0 ? 1 : 0;
  rect(2 + pxOff, 6, 1, 1, '#260B08');
  rect(8 + pxOff, 6, 1, 1, '#260B08');

  // Fangs
  rect(3, 8, 6, 1, '#260B08');
  rect(3, 8, 1, 2, '#FFFFFF');
  rect(8, 8, 1, 2, '#FFFFFF');

  // Alert "!" badge above head while charging
  if (enemy.charging) {
    ctx.fillStyle = '#FFB51F';
    ctx.fillRect(cx - 2, oy - 13, 4, 7);
    ctx.fillRect(cx - 2, oy - 4, 4, 3);
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  state: ArcadeState,
  heroImg: HTMLImageElement | null,
  heroAccent: string,
  reducedMotion: boolean
): void {
  const p = state.player;
  const pos = entityVisualPos(p);
  const cx = (pos.rx + 0.5) * TILE_PX;
  const cy = (pos.ry + 0.5) * TILE_PX;
  const isMoving = p.tx !== p.gx || p.ty !== p.gy;
  const bob = !reducedMotion && isMoving ? Math.abs(Math.sin(p.walkCycle)) * -3.5 : 0;

  // Directional frost reticle on the adjacent side the player is facing
  const indicatorX = cx + p.facing.dx * 21;
  const indicatorY = cy + p.facing.dy * 21;
  ctx.fillStyle = 'rgba(111, 214, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(indicatorX, indicatorY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Character ground shadow
  ctx.fillStyle = 'rgba(2, 10, 18, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, (pos.ry + 0.88) * TILE_PX, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
    const drawH = 50;
    const ratio = heroImg.naturalWidth / heroImg.naturalHeight;
    const drawW = Math.min(52, drawH * ratio);
    ctx.save();
    ctx.translate(cx, cy + 4 + bob);
    if (p.facing.dx < 0) {
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(heroImg, -drawW / 2, -drawH + 18, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = heroAccent;
    ctx.fillRect(cx - 14, cy - 16 + bob, 28, 32);
  }
}

function renderArcadeFrame(
  ctx: CanvasRenderingContext2D,
  state: ArcadeState,
  images: {
    ice: HTMLImageElement | null;
    cherry: HTMLImageElement | null;
    hero: HTMLImageElement | null;
  },
  heroAccent: string,
  reducedMotion: boolean
): void {
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (!reducedMotion && state.shakeTimer > 0) {
    const mag = state.shakeTimer * 18;
    const sx = Math.sin(state.elapsed * 90) * mag;
    const sy = Math.cos(state.elapsed * 78) * mag;
    ctx.translate(sx, sy);
  }

  ctx.imageSmoothingEnabled = false;

  // 1. Arctic arena floor grid
  for (let y = 0; y < ARENA_ROWS; y += 1) {
    for (let x = 0; x < ARENA_COLS; x += 1) {
      const px = x * TILE_PX;
      const py = y * TILE_PX;
      ctx.fillStyle = (x + y) % 2 === 0 ? '#0B1626' : '#0E1C30';
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.strokeStyle = '#152740';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE_PX - 1, TILE_PX - 1);
    }
  }

  // 2. Fruits on open floor tiles
  for (const fruit of state.fruits) {
    if (state.grid[cellIndex(fruit.x, fruit.y)] === '.') {
      drawFruit(ctx, fruit, images.cherry, state.elapsed, reducedMotion, false);
    }
  }

  // 3. Pillars & breakable ice blocks (including translucent ice over frozen fruits)
  for (let y = 0; y < ARENA_ROWS; y += 1) {
    for (let x = 0; x < ARENA_COLS; x += 1) {
      const idx = cellIndex(x, y);
      const cell = state.grid[idx];
      if (cell === '.') continue;

      const px = x * TILE_PX;
      const py = y * TILE_PX;

      if (cell === 'S') {
        drawPixelStonePillar(ctx, px, py);
        continue;
      }

      const trappedFruit = state.fruits.find((f) => f.x === x && f.y === y);
      if (trappedFruit) {
        drawFruit(ctx, trappedFruit, images.cherry, state.elapsed, reducedMotion, true);
      }

      const pop = state.icePopTimers[idx] ?? 0;
      const scale = !reducedMotion && pop > 0 ? 1 - pop * 0.16 : 1;
      const drawSize = TILE_PX * scale;
      const offset = (TILE_PX - drawSize) / 2;

      ctx.save();
      if (trappedFruit) {
        ctx.globalAlpha = 0.72;
      }
      ctx.imageSmoothingEnabled = false;
      if (images.ice && images.ice.complete && images.ice.naturalWidth > 0) {
        ctx.drawImage(images.ice, px + offset, py + offset, drawSize, drawSize);
      } else {
        drawFallbackIceBlock(ctx, px + offset, py + offset, drawSize);
      }
      ctx.restore();

      if (trappedFruit) {
        ctx.strokeStyle = '#D6F5FF';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, TILE_PX - 4, TILE_PX - 4);
      }
    }
  }

  // 4. Player and Enemies sorted by Y for crisp 2.5D depth overlap
  type Drawable = { y: number; draw: () => void };
  const actors: Drawable[] = [
    {
      y: entityVisualPos(state.player).ry,
      draw: () => drawPlayer(ctx, state, images.hero, heroAccent, reducedMotion),
    },
    ...state.enemies.map((enemy) => ({
      y: entityVisualPos(enemy).ry,
      draw: () => drawEnemySprite(ctx, enemy, reducedMotion),
    })),
  ];
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    actor.draw();
  }

  // 5. Shattered ice-shard pixel particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 6. Floating score popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of state.popups) {
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.font = "700 18px 'Space Grotesk', Inter, sans-serif";
    const px = pop.x * TILE_PX;
    const py = pop.y * TILE_PX;
    ctx.fillStyle = '#020A12';
    ctx.fillText(pop.text, px + 1.5, py + 1.5);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
  }
  ctx.globalAlpha = 1;

  // 7. Non-blocking floating wave / level banner
  if (state.bannerText && state.bannerTimer > 0) {
    const alpha = Math.min(1, state.bannerTimer * 2.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 248;
    const bh = 46;
    const bx = (CANVAS_WIDTH - bw) / 2;
    const by = 18;
    ctx.fillStyle = 'rgba(2, 10, 18, 0.88)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#6FD6FF';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#FFB51F';
    ctx.font = "700 24px 'Space Grotesk', Inter, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.bannerText, CANVAS_WIDTH / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  ctx.restore();
}

export function MinigameSection({ playerImage }: MinigameSectionProps) {
  const [selectedHeroId, setSelectedHeroId] = useState<HeroId>(() =>
    resolveHeroByImage(playerImage)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initial = createLevelState(0, 'ready', 0);
    return {
      phase: initial.phase,
      levelIndex: initial.levelIndex,
      wave: initial.wave,
      fruitsLeft: initial.fruits.length,
      waveTotal: initial.waveTotal,
      score: initial.score,
      defeatedBy: initial.defeatedBy,
    };
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actionBtnRef = useRef<HTMLButtonElement | null>(null);
  const engineRef = useRef<ArcadeState>(createLevelState(0, 'ready', 0));
  const synthRef = useRef<RetroSoundSynth | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const reducedMotionRef = useRef<boolean>(reducedMotion);

  const keyStackRef = useRef<Direction[]>([]);
  const pointerDirRef = useRef<Direction | null>(null);
  const bufferedDirRef = useRef<Direction | null>(null);
  const bufferExpiryRef = useRef<number>(0);

  const spritesRef = useRef<{
    ice: HTMLImageElement | null;
    cherry: HTMLImageElement | null;
    heroes: Partial<Record<HeroId, HTMLImageElement>>;
  }>({
    ice: null,
    cherry: null,
    heroes: {},
  });
  const selectedHeroRef = useRef<HeroId>(selectedHeroId);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    selectedHeroRef.current = selectedHeroId;
  }, [selectedHeroId]);

  // Sync hero selection when the user switches flavor in "Elegí tu sabor".
  useEffect(() => {
    const matched = PLAYABLE_HEROES.find((hero) => hero.image === playerImage);
    if (matched) {
      setSelectedHeroId(matched.id);
    }
  }, [playerImage]);

  // Track prefers-reduced-motion dynamically.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // Preload arena and character sprites once on client mount.
  useEffect(() => {
    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };
    spritesRef.current.ice = loadImg('/imagenes/bloque-hielo.png');
    spritesRef.current.cherry = loadImg('/imagenes/juego-cereza.png');
    for (const hero of PLAYABLE_HEROES) {
      spritesRef.current.heroes[hero.id] = loadImg(hero.image);
    }
    synthRef.current = new RetroSoundSynth();
  }, []);

  const syncHudIfNeeded = useCallback((state: ArcadeState) => {
    setHud((prev) => {
      if (
        prev.phase === state.phase &&
        prev.levelIndex === state.levelIndex &&
        prev.wave === state.wave &&
        prev.fruitsLeft === state.fruits.length &&
        prev.waveTotal === state.waveTotal &&
        prev.score === state.score &&
        prev.defeatedBy === state.defeatedBy
      ) {
        return prev;
      }
      return {
        phase: state.phase,
        levelIndex: state.levelIndex,
        wave: state.wave,
        fruitsLeft: state.fruits.length,
        waveTotal: state.waveTotal,
        score: state.score,
        defeatedBy: state.defeatedBy,
      };
    });
  }, []);

  const playEvents = useCallback((events: readonly ArcadeEvent[]) => {
    if (!soundEnabledRef.current || events.length === 0) return;
    for (const ev of events) {
      synthRef.current?.play(ev);
    }
  }, []);

  const handleIceAction = useCallback(() => {
    if (soundEnabledRef.current) {
      synthRef.current?.unlock();
    }
    const events = triggerIceBreath(engineRef.current, reducedMotionRef.current);
    playEvents(events);
    syncHudIfNeeded(engineRef.current);
  }, [playEvents, syncHudIfNeeded]);

  const queueDirectionInput = useCallback((dir: Direction) => {
    bufferedDirRef.current = dir;
    bufferExpiryRef.current = performance.now() + 240;
  }, []);

  const startOrAdvanceGame = useCallback(() => {
    if (soundEnabledRef.current) {
      synthRef.current?.unlock();
    }
    const current = engineRef.current;
    keyStackRef.current = [];
    pointerDirRef.current = null;
    bufferedDirRef.current = null;

    let nextState: ArcadeState;
    if (current.phase === 'levelClear') {
      nextState = createLevelState(current.levelIndex + 1, 'playing', current.score);
    } else if (current.phase === 'lost') {
      nextState = createLevelState(current.levelIndex, 'playing', Math.max(0, current.score - 100));
    } else {
      nextState = createLevelState(0, 'playing', 0);
    }

    engineRef.current = nextState;
    syncHudIfNeeded(nextState);
    actionBtnRef.current?.focus({ preventScroll: true });
  }, [syncHudIfNeeded]);

  // 60 FPS requestAnimationFrame simulation & canvas render loop.
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (bufferedDirRef.current && now > bufferExpiryRef.current) {
        bufferedDirRef.current = null;
      }

      const heldDir =
        pointerDirRef.current ??
        (keyStackRef.current.length > 0
          ? keyStackRef.current[keyStackRef.current.length - 1]
          : null);

      const { events, consumedBuffer } = stepArcadeState(engineRef.current, dt, {
        heldDir,
        bufferedDir: bufferedDirRef.current,
        reducedMotion: reducedMotionRef.current,
      });

      if (consumedBuffer) {
        bufferedDirRef.current = null;
      }

      if (events.length > 0) {
        playEvents(events);
      }
      syncHudIfNeeded(engineRef.current);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const heroId = selectedHeroRef.current;
          const heroMeta =
            PLAYABLE_HEROES.find((h) => h.id === heroId) ?? PLAYABLE_HEROES[0];
          renderArcadeFrame(
            ctx,
            engineRef.current,
            {
              ice: spritesRef.current.ice,
              cherry: spritesRef.current.cherry,
              hero: spritesRef.current.heroes[heroId] ?? null,
            },
            heroMeta.accent,
            reducedMotionRef.current
          );
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [playEvents, syncHudIfNeeded]);

  // Keyboard controls (Arrows + WASD + Space/Enter) while actively playing.
  useEffect(() => {
    if (hud.phase !== 'playing') {
      keyStackRef.current = [];
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const dir = KEY_TO_DIR[event.key];
      if (dir) {
        event.preventDefault();
        if (soundEnabledRef.current) {
          synthRef.current?.unlock();
        }
        const stack = keyStackRef.current.filter((d) => !sameDir(d, dir));
        stack.push(dir);
        keyStackRef.current = stack;
        queueDirectionInput(dir);
        return;
      }

      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) {
          handleIceAction();
        }
        return;
      }

      if (event.key === 'Enter' && (!target || target.tagName !== 'BUTTON')) {
        event.preventDefault();
        if (!event.repeat) {
          handleIceAction();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const dir = KEY_TO_DIR[event.key];
      if (dir) {
        keyStackRef.current = keyStackRef.current.filter((d) => !sameDir(d, dir));
      }
    };

    const onBlur = () => {
      keyStackRef.current = [];
      pointerDirRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [hud.phase, handleIceAction, queueDirectionInput]);

  const bindDpadHandlers = (dir: Direction) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (soundEnabledRef.current) {
        synthRef.current?.unlock();
      }
      pointerDirRef.current = dir;
      queueDirectionInput(dir);
    },
    onPointerUp: () => {
      if (sameDir(pointerDirRef.current, dir)) {
        pointerDirRef.current = null;
      }
    },
    onPointerLeave: () => {
      if (sameDir(pointerDirRef.current, dir)) {
        pointerDirRef.current = null;
      }
    },
    onPointerCancel: () => {
      if (sameDir(pointerDirRef.current, dir)) {
        pointerDirRef.current = null;
      }
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      // Keyboard accessibility when pressing Enter/Space directly on a focused D-pad button.
      if (e.detail === 0) {
        queueDirectionInput(dir);
      }
    },
  });

  const currentLevel = LEVELS[hud.levelIndex];
  const collectedInWave = hud.waveTotal - hud.fruitsLeft;
  const showOverlay = hud.phase !== 'playing';

  let overlayTitle = '¿Listo para el frío?';
  let overlaySubtitle = '3 niveles · 2 oleadas de frutas por nivel';
  let overlayButtonLabel = 'Jugar';

  if (hud.phase === 'levelClear') {
    overlayTitle = `¡Nivel ${currentLevel.number} superado!`;
    overlaySubtitle = `Puntaje acumulado: ${hud.score} pts`;
    overlayButtonLabel = 'Siguiente nivel';
  } else if (hud.phase === 'gameWon') {
    overlayTitle = '¡Campeón bajo cero!';
    overlaySubtitle = `¡Ganaste el desafío PROTENICE con ${hud.score} puntos!`;
    overlayButtonLabel = 'Jugar de nuevo';
  } else if (hud.phase === 'lost') {
    overlayTitle =
      hud.defeatedBy === 'antojo' ? 'Te alcanzó el Antojo' : 'Te agarró la Fiaca';
    overlaySubtitle = 'Congelale el pasillo justo adelante para frenarlo.';
    overlayButtonLabel = 'Reintentar';
  }

  return (
    <section
      id="juego"
      style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '96px 24px 0',
        boxSizing: 'border-box',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 36,
        alignItems: 'center',
      }}
    >
      <div
        style={{
          flex: '1 1 320px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: "'Space Grotesk', Inter, sans-serif",
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '-0.035em',
            textWrap: 'balance',
            fontSize: 'clamp(30px, 3.9vw, 50px)',
            lineHeight: 1.04,
          }}
        >
          <span style={{ color: '#FFB51F' }}>Nivel {currentLevel.number}.</span>{' '}
          {hud.wave === 1 ? 'Juntá las cerezas' : '¡Oleada extra de frutas!'}
        </h2>

        <p style={{ margin: 0, color: '#C3D0E0', fontSize: 18 }}>
          Que no te agarre la Fiaca ni te embista el Antojo. Congelá una fila de hielo para
          cerrarles el paso y rompela cuando quieras cruzar.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span
            style={{
              fontFamily: "'Space Grotesk', Inter, sans-serif",
              fontWeight: 700,
              fontSize: 14,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#6FD6FF',
            }}
          >
            Elegí tu personaje
          </span>
          <div
            role="group"
            aria-label="Elegir personaje para jugar"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 8,
            }}
          >
            {PLAYABLE_HEROES.map((hero) => {
              const active = hero.id === selectedHeroId;
              return (
                <button
                  key={hero.id}
                  type="button"
                  className="b"
                  aria-pressed={active}
                  aria-label={hero.name}
                  onClick={() => setSelectedHeroId(hero.id)}
                  style={{
                    minWidth: 0,
                    padding: '8px 4px 6px',
                    borderRadius: 14,
                    border: `2px solid ${active ? '#FFB51F' : '#26486B'}`,
                    background: active ? 'rgba(255, 181, 31, 0.16)' : '#0D1D31',
                    color: active ? '#FFE29E' : '#C9D8E8',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <img
                    src={hero.image}
                    alt=""
                    style={{
                      height: 44,
                      width: 'auto',
                      maxWidth: '100%',
                      objectFit: 'contain',
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                      lineHeight: 1.1,
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hero.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p style={{ margin: 0, color: '#A9B7C9', fontSize: 15 }}>
          En la compu usá las flechas o WASD para caminar seguido y la barra espaciadora para
          congelar o romper.
        </p>
      </div>

      <div
        style={{
          flex: '999 1 540px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div
          className="f-hielo"
          style={{
            color: '#0A1F3A',
            borderRadius: 24,
            padding: 'clamp(12px, 2vw, 22px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Arcade HUD Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px 12px',
              padding: '8px 12px',
              borderRadius: 12,
              background: '#0A1626',
              color: '#EEF3FA',
              boxShadow: 'inset 0 0 0 2px #2B5C84',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px 16px',
                fontFamily: "'Space Grotesk', Inter, sans-serif",
                fontWeight: 700,
                fontSize: 'clamp(13px, 2.5vw, 15px)',
              }}
            >
              <span>
                <span style={{ color: '#6FD6FF' }}>NIVEL</span> {currentLevel.number}/{LEVELS.length}
              </span>
              <span>
                <span style={{ color: '#6FD6FF' }}>OLEADA</span> {hud.wave}/2
              </span>
              <span>
                <span style={{ color: '#FFB51F' }}>FRUTAS</span> {collectedInWave}/{hud.waveTotal}
              </span>
              <span>
                <span style={{ color: '#FFB51F' }}>PUNTOS</span> {hud.score}
              </span>
            </div>

            <button
              type="button"
              className="b"
              aria-pressed={soundEnabled}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) {
                  synthRef.current?.unlock();
                }
              }}
              style={{
                padding: '5px 11px',
                borderRadius: 9,
                border: '1.5px solid #3FA9D8',
                background: soundEnabled ? 'rgba(111, 214, 255, 0.16)' : '#050D17',
                color: soundEnabled ? '#B5EAFF' : '#8CA2B8',
                font: "600 13px/1.2 'Space Grotesk', Inter, sans-serif",
                cursor: 'pointer',
              }}
            >
              {soundEnabled ? 'Sonido ON' : 'Mudo'}
            </button>
          </div>

          {/* 13x11 60 FPS Canvas Arena */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: `${ARENA_COLS} / ${ARENA_ROWS}`,
              borderRadius: 12,
              overflow: 'hidden',
              background: '#0B1626',
              boxShadow: 'inset 0 0 0 2px #1B3554',
            }}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              aria-label={`Tablero del juego PROTENICE, nivel ${currentLevel.number}, oleada ${hud.wave}`}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                touchAction: 'none',
              }}
            />

            {showOverlay && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(4, 10, 20, 0.88)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  textAlign: 'center',
                  padding: 18,
                }}
              >
                <p
                  role="status"
                  style={{
                    margin: 0,
                    fontFamily: "'Jersey 10', sans-serif",
                    fontSize: 'clamp(36px, 5.2vw, 64px)',
                    lineHeight: 0.95,
                    color: '#FFB51F',
                  }}
                >
                  {overlayTitle}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'clamp(14px, 2.4vw, 17px)',
                    color: '#C9D8E8',
                    maxWidth: '34ch',
                  }}
                >
                  {overlaySubtitle}
                </p>
                <button
                  type="button"
                  className="b"
                  onClick={startOrAdvanceGame}
                  style={PRIMARY_BTN_STYLE}
                >
                  <GamepadIcon />
                  {overlayButtonLabel}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Responsive Touch D-Pad + Freeze/Shatter Action Button */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '16px 28px',
            justifyContent: 'center',
          }}
        >
          <div
            role="group"
            aria-label="Mover personaje"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 54px)',
              gap: 6,
            }}
          >
            <button
              type="button"
              aria-label="Arriba"
              {...bindDpadHandlers(DIR_UP)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 2 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M11 4 19 17H3Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Izquierda"
              {...bindDpadHandlers(DIR_LEFT)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 1 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M4 11 17 3V19Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Abajo"
              {...bindDpadHandlers(DIR_DOWN)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 2 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M11 18 3 5H19Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Derecha"
              {...bindDpadHandlers(DIR_RIGHT)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 3 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M18 11 5 19V3Z" fill="#DDF2FF" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="b"
            ref={actionBtnRef}
            onPointerDown={(e) => {
              if (e.pointerType === 'touch') {
                e.preventDefault();
                handleIceAction();
              }
            }}
            onClick={(e) => {
              // Avoid double trigger on touch where pointerDown already fired.
              if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return;
              handleIceAction();
            }}
            style={{
              ...PRIMARY_BTN_STYLE,
              touchAction: 'manipulation',
              userSelect: 'none',
            }}
          >
            <SnowflakeIcon />
            Congelar o romper
          </button>
        </div>
      </div>
    </section>
  );
}
