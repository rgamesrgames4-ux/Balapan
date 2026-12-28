import { ANIMAL_BY_ID } from './animals';
import {
  CAMERA_VIEW_WIDTH,
  getTrackConfig,
  LANE_COUNT,
  START_GATE_X,
  TRACK_SCREENS,
  type TrackConfig,
} from './constants';
import type { AnimalId, RacePhase, RunnerState } from './types';

export type ParticleKind = 'dust' | 'sparkle' | 'confetti' | 'zzz' | 'sweat';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number; // world x
  laneY: number; // normalized lane position 0..8
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
}

const POOL_SIZE = 180;
const CROWD_COLORS = [
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
];

const INK = '#23192D';

export class ParticlePool {
  public readonly items: Particle[];
  private cursor = 0;

  constructor() {
    this.items = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      kind: 'dust',
      x: 0,
      laneY: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 4,
      color: '#ffffff',
      rotation: 0,
    }));
  }

  public clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }

  public spawn(
    kind: ParticleKind,
    x: number,
    laneY: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.laneY = laneY;
    p.vx = vx;
    p.vy = vy;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.size = size;
    p.color = color;
    p.rotation = Math.random() * Math.PI * 2;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.laneY += p.vy * dt;
      p.rotation += dt * 4.5;
      if (p.kind === 'confetti') {
        p.vy += 1.2 * dt;
      }
    }
  }
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  cameraX: number;
  runners: readonly RunnerState[];
  particles: ParticlePool;
  phase: RacePhase;
  countdownValue: number;
  gateOpenProgress: number; // 0 = closed, 1 = open
  time: number;
  shakeTrauma: number;
  photoFlashAlpha: number;
  isTitleMode: boolean;
  trackScreens?: number;
  isLomba?: boolean;
  isSolo?: boolean;
  lombaLapNumber?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderRaceCanvas(params: RenderFrameParams): void {
  const {
    ctx,
    width,
    height,
    cameraX,
    runners,
    particles,
    phase,
    countdownValue,
    gateOpenProgress,
    time,
    shakeTrauma,
    photoFlashAlpha,
    isTitleMode,
    trackScreens = TRACK_SCREENS,
    isLomba = false,
    isSolo = false,
    lombaLapNumber = 1,
  } = params;

  if (width <= 0 || height <= 0) return;
  const track = getTrackConfig(trackScreens);

  ctx.save();

  // Apply decaying camera shake
  if (shakeTrauma > 0.005) {
    const mag = shakeTrauma * shakeTrauma * 9;
    const ox = (Math.sin(time * 57.3) * 0.7 + Math.cos(time * 83.1) * 0.3) * mag;
    const oy = (Math.cos(time * 64.7) * 0.7 + Math.sin(time * 91.9) * 0.3) * mag;
    ctx.translate(ox, oy);
  }

  const railHeight = Math.max(28, Math.min(38, Math.round(height * 0.065)));
  const trackTop = railHeight;
  const trackHeight = height - trackTop;
  const laneHeight = trackHeight / LANE_COUNT;
  const scaleX = width / CAMERA_VIEW_WIDTH;

  const worldToScreenX = (wx: number) => (wx - cameraX) * scaleX;

  // 1. Draw mowed-grass turf bands across visible world
  const stripeWidthWorld = 250;
  const firstStripe = Math.floor(cameraX / stripeWidthWorld) - 1;
  const lastStripe = Math.ceil((cameraX + CAMERA_VIEW_WIDTH) / stripeWidthWorld) + 1;

  for (let s = firstStripe; s <= lastStripe; s++) {
    const wx = s * stripeWidthWorld;
    const sx = worldToScreenX(wx);
    const sw = stripeWidthWorld * scaleX + 1;
    const isFinishZone = wx >= track.finishLineX;
    if (isFinishZone) {
      ctx.fillStyle = s % 2 === 0 ? '#5CC95F' : '#53BE57';
    } else {
      ctx.fillStyle = s % 2 === 0 ? '#55B959' : '#4BA94F';
    }
    ctx.fillRect(sx, trackTop, sw, trackHeight);
  }

  // 2. Subtle alternating lane tint + crisp horizontal lane dividers
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const ly = trackTop + lane * laneHeight;
    if (lane % 2 === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
      ctx.fillRect(0, ly, width, laneHeight);
    }
    if (lane > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(width, ly);
      ctx.stroke();
    }
  }

  // 3. Screen-boundary turf markers (every 1000m) + LOMBA lap markings
  for (let m = 1000; m < track.worldLength; m += 1000) {
    const sx = worldToScreenX(m);
    if (sx < -20 || sx > width + 20) continue;
    ctx.strokeStyle = isLomba ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = isLomba ? 2.5 : 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(sx, trackTop);
    ctx.lineTo(sx, height);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Painted bold "LOMBA · LAP X/5" or "SOLO 1v1 · 3 LAYAR" turf watermarks
  if (isLomba || isSolo) {
    for (let s = 0; s < track.screens; s++) {
      const centerWorldX = s * 1000 + 540;
      const sx = worldToScreenX(centerWorldX);
      if (sx < -180 || sx > width + 180) continue;
      ctx.save();
      ctx.translate(sx, trackTop + trackHeight * 0.5);
      ctx.font = `900 ${Math.max(22, Math.min(44, width * 0.06))}px Outfit, sans-serif`;
      ctx.fillStyle = isLomba ? 'rgba(250, 204, 21, 0.22)' : 'rgba(255, 255, 255, 0.18)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isLomba ? `LOMBA · LAP ${lombaLapNumber}/5` : 'SOLO 1v1 · 3 LAYAR', 0, 0);
      ctx.restore();
    }
  }

  // 4. Dedicated Half-Screen Finish Arrival Zone styling on final screen
  const finishSx = worldToScreenX(track.finishLineX);
  const worldEndSx = worldToScreenX(track.worldLength);
  if (finishSx < width + 40) {
    const padX = Math.max(0, finishSx);
    const padW = Math.max(0, worldEndSx - padX);
    if (padW > 0) {
      // Subtle celebratory paddock floor tint & chevrons
      ctx.fillStyle = 'rgba(254, 249, 195, 0.09)';
      ctx.fillRect(padX, trackTop, padW, trackHeight);

      // Painted turf label in center of the half-screen finish space
      const labelCenterX = finishSx + (worldEndSx - finishSx) * 0.52;
      if (labelCenterX > finishSx + 24 && labelCenterX < width + 60) {
        ctx.save();
        ctx.translate(labelCenterX, trackTop + trackHeight * 0.5);
        ctx.rotate(-Math.PI / 2);
        ctx.font = `800 ${Math.max(16, Math.min(28, width * 0.036))}px Outfit, sans-serif`;
        ctx.fillStyle = isLomba ? 'rgba(250, 204, 21, 0.28)' : 'rgba(255, 255, 255, 0.16)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isLomba ? 'FINISH LOMBA' : 'AREA FINISH', 0, 0);
        ctx.restore();
      }
    }

    // Checkered Finish Line (2-column alternating black/white squares)
    const checkSize = Math.max(9, Math.min(13, laneHeight * 0.2));
    const cols = 2;
    const lineLeft = finishSx - checkSize;
    const rows = Math.ceil(trackHeight / checkSize);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#18151E';
        const cy = trackTop + r * checkSize;
        const ch = Math.min(checkSize, height - cy);
        ctx.fillRect(lineLeft + c * checkSize, cy, checkSize, ch);
      }
    }
    // Crisp dark edge outlines on checkered line
    ctx.strokeStyle = 'rgba(24, 21, 30, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(lineLeft, trackTop, checkSize * cols, trackHeight);
  }

  // 5. Top Spectator Crowd Rail + Distance Markers + GOAL Sign
  drawCrowdRail(ctx, width, railHeight, cameraX, scaleX, time, track, isLomba, lombaLapNumber);

  // 6. Metallic Starting Gate (behind or around runners at START_GATE_X)
  const gateSx = worldToScreenX(START_GATE_X);
  if (gateSx > -60 && gateSx < width + 60) {
    drawStartingGate(ctx, gateSx, trackTop, trackHeight, laneHeight, gateOpenProgress);
  }

  // 7. Particles behind/around runners (dust & sparkles)
  drawParticles(ctx, particles, worldToScreenX, trackTop, laneHeight);

  // 8. Draw all 8 Animals in lane order
  const baseSpriteScale = Math.max(
    0.58,
    Math.min(1.12, Math.min(laneHeight / 62, width / 420)),
  );

  // 8. Draw all runners in lane order; draw the 2x Boss AI last so it sits cleanly on top
  const drawOrder = runners.some((r) => r.isBoss)
    ? [...runners.filter((r) => !r.isBoss), ...runners.filter((r) => r.isBoss)]
    : runners;

  for (let i = 0; i < drawOrder.length; i++) {
    const runner = drawOrder[i];
    const sx = worldToScreenX(runner.x);
    const cullMargin = runner.isBoss ? 170 : 90;
    if (sx < -cullMargin || sx > width + cullMargin) continue;

    const laneCenterY = trackTop + (runner.lane - 0.5) * laneHeight;
    drawRunnerWithBadges(
      ctx,
      runner,
      sx,
      laneCenterY,
      baseSpriteScale,
      time,
      isTitleMode,
    );
  }

  // 9. Anchored Left Lane Number Badges (1..8; in Solo 1v1 only active lanes stay crisp)
  drawLeftLaneNumbers(ctx, trackTop, laneHeight, width, isSolo ? runners : undefined);

  // 10. Center Gate Countdown Card (3, 2, 1) — matches Screenshot 1
  if (!isTitleMode && phase === 'gate_countdown' && countdownValue > 0) {
    drawCountdownCard(ctx, width, trackTop, trackHeight, countdownValue);
  }

  // 11. Photo Finish Dramatic Overlay — matches Screenshot 5
  if (!isTitleMode && phase === 'photo_finish') {
    drawPhotoFinishCard(ctx, width, trackTop, trackHeight, time);
  }

  // 12. Brief Camera Flash on Photo Finish
  if (photoFlashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${photoFlashAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

function drawCrowdRail(
  ctx: CanvasRenderingContext2D,
  width: number,
  railHeight: number,
  cameraX: number,
  scaleX: number,
  time: number,
  track: TrackConfig,
  isLomba: boolean,
  lombaLapNumber: number,
): void {
  // Cream rail strip
  ctx.fillStyle = '#FDF6E3';
  ctx.fillRect(0, 0, width, railHeight);

  // Bottom dark border of rail
  ctx.fillStyle = INK;
  ctx.fillRect(0, railHeight - 3, width, 3);

  // Colorful spectator dots bouncing gently
  const dotSpacingWorld = 34;
  const firstDot = Math.floor(cameraX / dotSpacingWorld) - 1;
  const lastDot = Math.ceil((cameraX + CAMERA_VIEW_WIDTH) / dotSpacingWorld) + 1;
  const dotRadius = Math.max(4.5, Math.min(6.5, railHeight * 0.2));

  for (let i = firstDot; i <= lastDot; i++) {
    const wx = i * dotSpacingWorld;
    const sx = (wx - cameraX) * scaleX;
    if (sx < -16 || sx > width + 16) continue;
    const colorIdx = ((i % CROWD_COLORS.length) + CROWD_COLORS.length) % CROWD_COLORS.length;
    const bob = Math.sin(time * 6 + i * 0.9) * 1.4;
    ctx.beginPath();
    ctx.arc(sx, railHeight - dotRadius - 4 + bob, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = CROWD_COLORS[colorIdx];
    ctx.fill();
  }

  // Distance Markers (Sisa 4000m, 3000m, 2000m, 1000m)
  ctx.font = '800 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const rem of track.distanceMarkers) {
    const wx = track.finishLineX - rem;
    const sx = (wx - cameraX) * scaleX;
    if (sx < -70 || sx > width + 70) continue;

    const label = `Sisa ${rem}m`;
    const bw = 74;
    const bh = 20;
    const bx = sx - bw / 2;
    const by = (railHeight - bh) / 2 - 1;

    drawRoundedRect(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = '#1E1B24';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.fillText(label, sx, by + bh / 2 + 0.5);
  }

  // Pink/Crimson FINISH (or golden LOMBA) Sign above finish line on final screen
  const goalSx = (track.finishLineX - cameraX) * scaleX;
  if (goalSx > -80 && goalSx < width + 80) {
    const bw = isLomba ? 88 : 72;
    const bh = 24;
    const bx = goalSx - bw / 2;
    const by = (railHeight - bh) / 2 - 1;
    drawRoundedRect(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = isLomba ? '#FACC15' : '#E11D48';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '900 11px Outfit, sans-serif';
    ctx.fillStyle = isLomba ? '#18151E' : '#FFFFFF';
    ctx.fillText(isLomba ? `LOMBA ${lombaLapNumber}/5` : 'FINISH', goalSx, by + bh / 2 + 0.5);
  }
}

function drawStartingGate(
  ctx: CanvasRenderingContext2D,
  gateSx: number,
  trackTop: number,
  trackHeight: number,
  laneHeight: number,
  openProgress: number,
): void {
  const barW = 14;
  ctx.save();
  // Main metallic gate rail
  ctx.fillStyle = openProgress > 0.5 ? 'rgba(203, 213, 225, 0.55)' : '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, gateSx - barW / 2, trackTop - 2, barW, trackHeight + 4, 4);
  ctx.fill();
  ctx.stroke();

  // Individual lane gate doors swinging forward
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const ly = trackTop + lane * laneHeight;
    const hingeY = ly + 6;
    const doorLen = laneHeight - 12;
    if (openProgress < 0.98) {
      const swingX = openProgress * 22;
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      drawRoundedRect(
        ctx,
        gateSx - 3 + swingX * 0.5,
        hingeY,
        6,
        doorLen * (1 - openProgress * 0.72),
        2,
      );
      ctx.fill();
      ctx.stroke();
    }
    // Latch bolt
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(gateSx + 2, ly + laneHeight * 0.45, 5, 5);
    ctx.strokeRect(gateSx + 2, ly + laneHeight * 0.45, 5, 5);
  }
  ctx.restore();
}

function drawLeftLaneNumbers(
  ctx: CanvasRenderingContext2D,
  trackTop: number,
  laneHeight: number,
  width: number,
  soloRunners?: readonly RunnerState[],
): void {
  const boxSize = Math.max(24, Math.min(32, laneHeight * 0.58));
  const leftMargin = width < 500 ? 10 : 16;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(boxSize * 0.58)}px Outfit, sans-serif`;

  const laneColors = [
    '#E11D48',
    '#2563EB',
    '#F59E0B',
    '#EA580C',
    '#10B981',
    '#7C3AED',
    '#0EA5E9',
    '#8B5CF6',
  ];

  for (let i = 0; i < LANE_COUNT; i++) {
    const laneNum = i + 1;
    const soloMatch = soloRunners?.find((r) => r.lane === laneNum);
    if (soloRunners && !soloMatch) continue;

    const cy = trackTop + (i + 0.5) * laneHeight;
    const x = leftMargin;
    const y = cy - boxSize / 2;

    drawRoundedRect(ctx, x, y, boxSize, boxSize, 6);
    if (soloMatch?.isSoloWhite) {
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = laneColors[i];
    }
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = soloMatch?.isSoloWhite ? '#18151E' : '#FFFFFF';
    ctx.fillText(soloMatch?.isSoloWhite ? 'AI' : String(laneNum), x + boxSize / 2, cy + 1);
  }
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  pool: ParticlePool,
  worldToScreenX: (wx: number) => number,
  trackTop: number,
  laneHeight: number,
): void {
  for (let i = 0; i < pool.items.length; i++) {
    const p = pool.items[i];
    if (!p.active) continue;
    const sx = worldToScreenX(p.x);
    const sy = trackTop + p.laneY * laneHeight;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));

    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'sparkle') {
      ctx.translate(sx, sy);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.35, -s * 0.35);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.35, s * 0.35);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.35, s * 0.35);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.35, -s * 0.35);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.translate(sx, sy);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
    } else if (p.kind === 'zzz') {
      ctx.font = `900 ${Math.round(p.size)}px Outfit, sans-serif`;
      ctx.fillStyle = '#E9D5FF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeText('Z', sx, sy);
      ctx.fillText('Z', sx, sy);
    } else if (p.kind === 'sweat') {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawRunnerWithBadges(
  ctx: CanvasRenderingContext2D,
  runner: RunnerState,
  sx: number,
  cy: number,
  scale: number,
  time: number,
  isTitleMode: boolean,
): void {
  const spec = ANIMAL_BY_ID[runner.id];
  const evolution = runner.isSoloWhite ? 0 : (runner.training.evolution ?? 0);
  const spriteScale = runner.isBoss ? scale * 2 : scale;

  // Ground shadow (metallic silver aura for Elite, blazing gold-crimson aura for Master, Boss aura)
  ctx.save();
  if (runner.isBoss) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, cy + 16 * spriteScale, 30 * spriteScale, 10 * spriteScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = Math.max(2, 2.2 * scale);
    ctx.stroke();
  } else if (evolution === 1) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sx, cy + 16 * spriteScale, 28 * spriteScale, 9 * spriteScale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (evolution === 2) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sx, cy + 16 * spriteScale, 30 * spriteScale, 10 * spriteScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2 * spriteScale;
    ctx.stroke();
  } else if (evolution === 3) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, cy + 16 * spriteScale, 31 * spriteScale, 10.5 * spriteScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
    ctx.lineWidth = 2.2 * spriteScale;
    ctx.stroke();
  } else if (evolution === 4) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, cy + 16 * spriteScale, 32 * spriteScale, 11 * spriteScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2.4 * spriteScale;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(sx, cy + 17 * spriteScale, 22 * spriteScale, 6.5 * spriteScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Skill Boost or Doping Daya Ledak speed trail behind animal
  if (runner.effect === 'skill_boost' || runner.effect === 'doping_boost') {
    const isDoping = runner.effect === 'doping_boost';
    ctx.save();
    for (let k = 0; k < (isDoping ? 4 : 3); k++) {
      const yOff = (k - (isDoping ? 1.5 : 1)) * 8.5 * scale;
      const len = ((isDoping ? 34 : 24) + ((time * 110 + k * 13) % 20)) * scale;
      ctx.strokeStyle = isDoping
        ? k % 2 === 0
          ? '#38BDF8'
          : '#FACC15'
        : k === 1
          ? '#FACC15'
          : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = (isDoping ? 3.5 : 3) * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - 24 * scale, cy + yOff);
      ctx.lineTo(sx - 24 * scale - len, cy + yOff);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Animated bounce synced to stride distance
  const isMoving = runner.speed > 10;
  const idleBob = isTitleMode ? Math.sin(time * 3.4 + runner.lane) * 1.8 : 0;
  const runBounce = isMoving ? Math.abs(Math.sin(runner.stridePhase)) * -5.2 : 0;
  const napSquashY =
    runner.effect === 'power_nap'
      ? 0.86
      : runner.effect === 'exhausted'
        ? 0.91
        : 1;
  const tilt =
    runner.effect === 'doping_boost'
      ? 0.14
      : runner.effect === 'skill_boost'
        ? 0.1
        : runner.isSprinting
          ? 0.06
          : runner.effect === 'exhausted'
            ? -0.05
            : 0;

  ctx.save();
  ctx.translate(sx, cy + (runBounce + idleBob) * spriteScale);
  ctx.rotate(tilt);
  ctx.scale(spriteScale * runner.squashX, spriteScale * runner.squashY * napSquashY);

  if (runner.isSoloWhite) {
    drawPlainWhiteSoloSprite(ctx, runner.stridePhase, isMoving);
  } else {
    drawAnimalSprite(
      ctx,
      runner.id,
      runner.lane,
      spec.laneColor,
      runner.stridePhase,
      runner.effect,
      isMoving,
      evolution,
    );
  }

  // Mini crown for Boss OR Master (gold), Legenda Putih (white), and Biru Terang (bright cyan)
  if (!runner.isSoloWhite && (runner.isBoss || evolution >= 2)) {
    ctx.fillStyle = runner.isBoss
      ? '#FACC15'
      : evolution === 4
        ? '#38BDF8'
        : evolution === 3
          ? '#FFFFFF'
          : '#FACC15';
    ctx.strokeStyle = !runner.isBoss && evolution === 4 ? '#FFFFFF' : '#991B1B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, -19);
    ctx.lineTo(10, -26);
    ctx.lineTo(14, -22);
    ctx.lineTo(18, -26);
    ctx.lineTo(20, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Brief white hit-flash overlay on skill activation
  if (runner.hitFlashTimer > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(-35, -35, 70, 70);
  }
  ctx.restore();

  // Pink P1 badge beside human player (clamped clear of left lane badges on narrow phones)
  if (runner.isHuman) {
    const bw = 26 * Math.max(0.82, scale);
    const bh = 15 * Math.max(0.82, scale);
    const rawBx = sx - 28 * scale - bw;
    const minSafeX = 44;
    const bx = Math.max(minSafeX, rawBx);
    const by = rawBx < minSafeX ? cy + 8 * scale : cy - bh / 2;

    drawRoundedRect(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = '#EC4899';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = `900 ${Math.round(9.5 * Math.max(0.86, scale))}px Outfit, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P1', bx + bw / 2, by + bh / 2 + 0.5);
  }

  // Floating Rank Badge above animal head (#1 Gold, #2 Silver, #3 Bronze, #4-8 Dark)
  if (!isTitleMode) {
    const rankStr = `#${runner.rank}`;
    const rw = 26 * Math.max(0.85, scale);
    const rh = 16 * Math.max(0.85, scale);
    const rx = sx + 2 * scale - rw / 2;
    const rawRy = runner.isBoss
      ? cy - 28 * spriteScale - rh * 0.45
      : cy - 26 * scale - rh * 0.6;
    const ry = Math.max(6, rawRy);

    let bg = '#1E1B24';
    let fg = '#FFFFFF';
    if (runner.rank === 1) {
      bg = '#FACC15';
      fg = '#18151E';
    } else if (runner.rank === 2) {
      bg = '#E2E8F0';
      fg = '#18151E';
    } else if (runner.rank === 3) {
      bg = '#FDBA74';
      fg = '#18151E';
    }

    drawRoundedRect(ctx, rx, ry, rw, rh, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = `900 ${Math.round(10 * Math.max(0.88, scale))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rankStr, rx + rw / 2, ry + rh / 2 + 0.5);

    if (runner.isBoss) {
      const bossW = 34 * Math.max(0.85, scale);
      const bossH = 15 * Math.max(0.85, scale);
      const bossX = rx - bossW - 4;
      drawRoundedRect(ctx, Math.max(4, bossX), ry + (rh - bossH) / 2, bossW, bossH, 4);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = `900 ${Math.round(9.5 * Math.max(0.85, scale))}px Outfit, sans-serif`;
      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BOS', Math.max(4, bossX) + bossW / 2, ry + rh / 2 + 0.5);
    }
  }
}

function drawLegs(
  ctx: CanvasRenderingContext2D,
  stridePhase: number,
  isMoving: boolean,
  color: string,
  legLength: number,
  yBase: number,
): void {
  const swing = isMoving ? Math.sin(stridePhase) * 6.5 : 0;
  const legs = [
    { x: -12 + swing, h: legLength },
    { x: -4 - swing, h: legLength },
    { x: 6 + swing, h: legLength },
    { x: 13 - swing, h: legLength },
  ];
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.fillStyle = color;
  for (const leg of legs) {
    drawRoundedRect(ctx, leg.x - 3, yBase, 6, leg.h, 3);
    ctx.fill();
    ctx.stroke();
  }
}

function drawSaddle(
  ctx: CanvasRenderingContext2D,
  lane: number,
  laneColor: string,
  cx: number,
  cy: number,
): void {
  drawRoundedRect(ctx, cx - 8.5, cy - 7, 17, 14, 4);
  ctx.fillStyle = laneColor;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '900 10px Outfit, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(lane), cx, cy + 0.5);
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  effect: RunnerState['effect'],
): void {
  if (effect === 'power_nap') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y + 1, 3, Math.PI, 0, false);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + 1, y, 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function evoCoat(
  normalHex: string,
  role: 'primary' | 'secondary' | 'light' | 'dark',
  evolution: 0 | 1 | 2 | 3 | 4,
): string {
  if (evolution === 0) return normalHex;
  if (evolution === 1) {
    if (role === 'primary') return '#CBD5E1';
    if (role === 'secondary') return '#94A3B8';
    if (role === 'light') return '#F8FAFC';
    return '#64748B';
  }
  if (evolution === 2) {
    // Evolution 2 (Master): Vivid Red (Merah)
    if (role === 'primary') return '#EF4444';
    if (role === 'secondary') return '#B91C1C';
    if (role === 'light') return '#FCA5A5';
    return '#991B1B';
  }
  if (evolution === 3) {
    // Evolution 3 (Legenda): Pure White (Putih)
    if (role === 'primary') return '#FFFFFF';
    if (role === 'secondary') return '#E2E8F0';
    if (role === 'light') return '#FFFFFF';
    return '#CBD5E1';
  }
  // Evolution 4 (Biru Terang): Bright Sky Blue (Biru Terang)
  if (role === 'primary') return '#38BDF8';
  if (role === 'secondary') return '#0284C7';
  if (role === 'light') return '#BAE6FD';
  return '#0369A1';
}

/**
 * Pure solid white mystery animal exclusively for Lintasan Solo (1v1).
 * No jersey number, no colors, not in the 8-animal roster.
 */
function drawPlainWhiteSoloSprite(
  ctx: CanvasRenderingContext2D,
  stridePhase: number,
  isMoving: boolean,
): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Plain white tail
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-18, -1);
  ctx.quadraticCurveTo(-26, -7 + Math.sin(stridePhase * 1.3) * 3, -23, -12);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Four plain white legs
  drawLegs(ctx, stridePhase, isMoving, '#FFFFFF', 11, 5);

  // Sleek solid white body (no saddle, no number)
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 19, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Two pointed solid white ears
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(9, -12);
  ctx.lineTo(12, -21);
  ctx.lineTo(17, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, -13);
  ctx.lineTo(20, -21);
  ctx.lineTo(23, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Solid white head
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(15, -6, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Simple minimal dark eye & tiny nose dot
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(19, -7.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24.5, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawAnimalSprite(
  ctx: CanvasRenderingContext2D,
  id: AnimalId,
  lane: number,
  laneColor: string,
  stridePhase: number,
  effect: RunnerState['effect'],
  isMoving: boolean,
  evolution: 0 | 1 | 2 | 3 | 4 = 0,
): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const c = (hex: string, role: 'primary' | 'secondary' | 'light' | 'dark') =>
    evoCoat(hex, role, evolution);
  const saddleColor =
    evolution === 4
      ? '#38BDF8'
      : evolution === 3
        ? '#F8FAFC'
        : evolution === 2
          ? '#B91C1C'
          : evolution === 1
            ? '#94A3B8'
            : laneColor;

  switch (id) {
    case 'dog': {
      // Tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(-26, -8 + Math.sin(stridePhase * 1.4) * 3, -24, -12);
      ctx.stroke();
      ctx.strokeStyle = c('#A0522D', 'primary');
      ctx.lineWidth = 2.5;
      ctx.stroke();

      drawLegs(ctx, stridePhase, isMoving, c('#8B4513', 'secondary'), 11, 5);
      // Body
      ctx.fillStyle = c('#A0522D', 'primary');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 19, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.arc(15, -6, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Snout
      ctx.fillStyle = c('#DEB887', 'light');
      ctx.beginPath();
      ctx.ellipse(23, -3.5, 5.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Nose
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(27, -5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      // Floppy ear
      ctx.fillStyle = c('#6B3410', 'dark');
      ctx.beginPath();
      ctx.ellipse(9.5, -4, 4.5, 8, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawEye(ctx, 18.5, -8.5, effect);
      drawSaddle(ctx, lane, saddleColor, -4, -1);
      break;
    }
    case 'cat': {
      // Curled tall tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-17, -1);
      ctx.bezierCurveTo(-27, -4, -27, -18, -20, -18);
      ctx.stroke();
      ctx.strokeStyle = c('#F59E42', 'primary');
      ctx.lineWidth = 3;
      ctx.stroke();

      drawLegs(ctx, stridePhase, isMoving, c('#E0872A', 'secondary'), 11, 5);
      // Body
      ctx.fillStyle = c('#F59E42', 'primary');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White belly
      ctx.fillStyle = c('#FFF7ED', 'light');
      ctx.beginPath();
      ctx.ellipse(0, 6.5, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.fillStyle = c('#F59E42', 'secondary');
      ctx.beginPath();
      ctx.moveTo(9, -12);
      ctx.lineTo(12, -21);
      ctx.lineTo(17, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -13);
      ctx.lineTo(21, -20);
      ctx.lineTo(23, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.fillStyle = c('#F59E42', 'primary');
      ctx.beginPath();
      ctx.arc(15, -6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pink nose
      ctx.fillStyle = c('#FB7185', 'light');
      ctx.beginPath();
      ctx.arc(23.5, -5, 2, 0, Math.PI * 2);
      ctx.fill();
      drawEye(ctx, 18.5, -7.5, effect);
      drawSaddle(ctx, lane, saddleColor, -4, -1);
      break;
    }
    case 'rabbit': {
      // Fluffy cotton tail
      ctx.fillStyle = c('#FFFFFF', 'light');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-20, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawLegs(ctx, stridePhase, isMoving, c('#F1F5F9', 'secondary'), 10, 5);
      // Tall ears
      ctx.fillStyle = c('#FFFFFF', 'primary');
      ctx.beginPath();
      ctx.ellipse(10, -20, 4, 10, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(16, -20, 4, 10, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c('#F9A8D4', 'light');
      ctx.beginPath();
      ctx.ellipse(16, -20, 1.8, 6.2, -0.05, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = c('#FFFFFF', 'primary');
      ctx.beginPath();
      ctx.ellipse(-2, 1, 18, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.arc(15, -5, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c('#F472B6', 'dark');
      ctx.beginPath();
      ctx.arc(24, -4.5, 2, 0, Math.PI * 2);
      ctx.fill();
      drawEye(ctx, 18.5, -7, effect);
      drawSaddle(ctx, lane, saddleColor, -4, 0);
      break;
    }
    case 'hamster': {
      drawLegs(ctx, stridePhase, isMoving, c('#FDE68A', 'secondary'), 8.5, 6);
      // Chubby round body
      ctx.fillStyle = c('#D97736', 'primary');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 19, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream belly patch
      ctx.fillStyle = c('#FEF3C7', 'light');
      ctx.beginPath();
      ctx.ellipse(4, 7.5, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Round ears
      ctx.fillStyle = c('#D97736', 'secondary');
      ctx.beginPath();
      ctx.arc(11, -13, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head / puffy cheek
      ctx.fillStyle = c('#D97736', 'primary');
      ctx.beginPath();
      ctx.arc(14, -4, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c('#FDE68A', 'light');
      ctx.beginPath();
      ctx.arc(19.5, -1, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(24, -3, 2, 0, Math.PI * 2);
      ctx.fill();
      drawEye(ctx, 18, -7, effect);
      drawSaddle(ctx, lane, saddleColor, -5, 0);
      break;
    }
    case 'turtle': {
      drawLegs(ctx, stridePhase, isMoving, c('#4ADE80', 'secondary'), 9, 6);
      // Green head poking forward
      ctx.fillStyle = c('#4ADE80', 'light');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(19, -2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Domed shell
      ctx.fillStyle = c('#16A34A', 'primary');
      ctx.beginPath();
      ctx.ellipse(-2, 0, 18.5, 13, 0, Math.PI, 0, false);
      ctx.lineTo(16.5, 6);
      ctx.lineTo(-20.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shell bottom rim
      ctx.fillStyle = c('#BBF7D0', 'secondary');
      drawRoundedRect(ctx, -20, 4, 36, 4.5, 2);
      ctx.fill();
      ctx.stroke();
      drawEye(ctx, 22, -4, effect);
      drawSaddle(ctx, lane, saddleColor, -3, -2);
      break;
    }
    case 'ostrich': {
      // Two tall orange legs
      const swing = isMoving ? Math.sin(stridePhase) * 9 : 0;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-4 + swing, 18);
      ctx.moveTo(4, 6);
      ctx.lineTo(4 - swing, 18);
      ctx.stroke();
      ctx.strokeStyle = c('#FB923C', 'secondary');
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Fluffy white tail feathers
      ctx.fillStyle = c('#F8FAFC', 'light');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-19, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Feathered dark body
      ctx.fillStyle = c('#3B2F3F', 'primary');
      ctx.beginPath();
      ctx.ellipse(-2, 0, 17, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Long pink-peach neck
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(11, -3);
      ctx.quadraticCurveTo(16, -12, 15, -18);
      ctx.stroke();
      ctx.strokeStyle = c('#F5B7A9', 'light');
      ctx.lineWidth = 4.6;
      ctx.stroke();

      // Small head + yellow beak
      ctx.fillStyle = c('#F5B7A9', 'light');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(16, -19, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(21, -21);
      ctx.lineTo(29, -18.5);
      ctx.lineTo(21, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEye(ctx, 18, -20, effect);
      drawSaddle(ctx, lane, saddleColor, -3, -1);
      break;
    }
    case 'penguin': {
      // Orange webbed feet
      const swing = isMoving ? Math.sin(stridePhase) * 6 : 0;
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-6 + swing, 13, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(6 - swing, 13, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sleek leaning body
      ctx.fillStyle = c('#1E293B', 'primary');
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 12.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crisp white tummy
      ctx.fillStyle = c('#F8FAFC', 'light');
      ctx.beginPath();
      ctx.ellipse(4, 4.5, 11.5, 7, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = c('#1E293B', 'primary');
      ctx.beginPath();
      ctx.arc(14, -7, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White cheek
      ctx.fillStyle = c('#F8FAFC', 'light');
      ctx.beginPath();
      ctx.arc(17, -5, 5, 0, Math.PI * 2);
      ctx.fill();

      // Orange beak
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(22, -9);
      ctx.lineTo(30, -6.5);
      ctx.lineTo(22, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEye(ctx, 17.5, -8.5, effect);
      drawSaddle(ctx, lane, saddleColor, -4, -1);
      break;
    }
    case 'sloth': {
      drawLegs(ctx, stridePhase, isMoving, c('#766559', 'secondary'), 11, 5);
      // Furry taupe body
      ctx.fillStyle = c('#8D7B6D', 'primary');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 18.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Round sloth head
      ctx.beginPath();
      ctx.arc(15, -5, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream face mask
      ctx.fillStyle = c('#F5EBE0', 'light');
      ctx.beginPath();
      ctx.ellipse(17.5, -4, 7.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Signature dark eye patch
      ctx.fillStyle = c('#5C4B40', 'dark');
      ctx.beginPath();
      ctx.ellipse(19, -6, 4.2, 2.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Cute dark button nose
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(23.5, -3.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      drawEye(ctx, 18.5, -6, effect);
      drawSaddle(ctx, lane, saddleColor, -4, -1);
      break;
    }
  }
}

function drawCountdownCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  trackTop: number,
  trackHeight: number,
  countdownValue: number,
): void {
  const cw = Math.min(220, width * 0.56);
  const ch = 112;
  const cx = (width - cw) / 2;
  const cy = trackTop + (trackHeight - ch) / 2;

  ctx.save();
  drawRoundedRect(ctx, cx, cy, cw, ch, 18);
  ctx.fillStyle = 'rgba(28, 25, 34, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px Outfit, sans-serif';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(String(countdownValue), width / 2, cy + 46);

  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('SIAP DI GERBANG!', width / 2, cy + 88);
  ctx.restore();
}

function drawPhotoFinishCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  trackTop: number,
  trackHeight: number,
  time: number,
): void {
  const cw = Math.min(280, width * 0.72);
  const ch = 92;
  const cx = (width - cw) / 2;
  const cy = trackTop + (trackHeight - ch) / 2;
  const pulse = 1 + Math.sin(time * 12) * 0.025;

  ctx.save();
  ctx.translate(width / 2, cy + ch / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-width / 2, -(cy + ch / 2));

  drawRoundedRect(ctx, cx, cy, cw, ch, 18);
  ctx.fillStyle = 'rgba(30, 22, 34, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px Outfit, sans-serif';
  ctx.fillStyle = '#FACC15';
  ctx.fillText('FOTO FINISH!', width / 2, cy + 36);

  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('Duel super ketat · Tayangan lambat...', width / 2, cy + 66);
  ctx.restore();
}
