import { aiShouldAcceptDouble, aiShouldOfferDouble, chooseAITurn } from './ai';
import {
  applySingleMove,
  calcPips,
  chooseRaceTurn,
  cloneState,
  createInitialState,
  getDecidedWinner,
  getTargetOptionsForSource,
  getValidFirstMoves,
  hasAnyLegalMoveForAnyRoll,
  isNoContact,
} from './engine';
import { soundFX } from './sound';
import {
  AiSpeed,
  BLACK,
  BoardState,
  CubeOwner,
  GamePhase,
  GameSettings,
  HudSnapshot,
  Move,
  Player,
  TargetOptions,
  WHITE,
} from './types';

interface LayoutMetrics {
  W: number;
  H: number;
  dpr: number;
  frame: number;
  leftTrayW: number;
  rightTrayW: number;
  innerWall: number;
  barW: number;
  playW: number;
  playH: number;
  colW: number;
  triH: number;
  leftTrayX: number;
  leftWallX: number;
  leftStart: number;
  barX: number;
  rightStart: number;
  rightWallX: number;
  trayX: number;
  radius: number;
}

interface DiceAnimItem {
  val: number;
  owner: Player;
  size: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  sa: number;
  ea: number;
  seed: number;
}

interface DiceAnim {
  start: number;
  dur: number;
  items: DiceAnimItem[];
  onDone?: () => void;
}

interface StoneAnim {
  player: Player;
  sx: number;
  sy: number;
  mx?: number;
  my?: number;
  ex: number;
  ey: number;
  start: number;
  dur: number;
  onLand?: () => void;
  // Point (or bar: 25 WHITE, 0 BLACK) that still counts this stone while it is in the air
  hideAt?: number;
}

// Milliseconds
interface TurnTiming {
  think: number; // between the dice settling and the first move
  move: number;
  gap: number; // between two moves
  end: number; // between the last move and the next turn
}

const AI_TIMING: Record<AiSpeed, TurnTiming> = {
  slow: { think: 1000, move: 1000, gap: 700, end: 1200 },
  normal: { think: 500, move: 550, gap: 350, end: 600 },
  fast: { think: 140, move: 280, gap: 140, end: 260 },
};

const AUTO_FINISH_TIMING: TurnTiming = { think: 0, move: 155, gap: 0, end: 120 };

interface CubeAnim {
  start: number;
  dur: number;
  sy: number;
  ey: number;
  val: number;
  onDone?: () => void;
}

interface DragState {
  pointerId: number;
  from: number;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  active: boolean;
  wasAlreadySelected: boolean;
}

type HitResult =
  | { type: 'cube' }
  | { type: 'bearOff' }
  | { type: 'diceArea' }
  | { type: 'point'; point: number }
  | null;

interface ControllerCallbacks {
  onHudChange: (hud: HudSnapshot) => void;
  onToast: (msg: string, ms?: number) => void;
  onConfirmTick: (remainingMs: number) => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function rollDieVal(): number {
  return Math.floor(Math.random() * 6) + 1;
}

function roundRectPath(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

export class BackgammonController {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private ctx: CanvasRenderingContext2D;
  private boardCache: HTMLCanvasElement;
  private cacheCtx: CanvasRenderingContext2D;
  private metrics: LayoutMetrics | null = null;
  private callbacks: ControllerCallbacks;

  private settings: GameSettings;
  private state: BoardState = createInitialState();
  private turn: Player = WHITE;
  private phase: GamePhase = 'opening';
  private cubeValue = 1;
  private cubeOwner: CubeOwner = 0;
  private dice: number[] = [];
  private diceUsed: boolean[] = [];
  private lastBlackDice: number[] = [];
  private openingDice: { white: number | null; black: number | null } = {
    white: null,
    black: null,
  };
  private history: Array<{ state: BoardState; diceUsed: boolean[] }> = [];
  private selectedFrom: number | null = null;
  private validTargets: TargetOptions = { singleByTo: new Map(), combinedByTo: new Map() };
  private movableSources: Set<number> = new Set();
  private drag: DragState | null = null;
  private confirmDeadline = 0;
  private winSummary: HudSnapshot['winSummary'] = null;
  private doubleOffer: HudSnapshot['doubleOffer'] = null;
  private finishOffer: HudSnapshot['finishOffer'] = null;
  // Highest offer already shown this game: 0 none, 1 open race, 2 decided
  private finishOfferLevel = 0;

  private diceAnim: DiceAnim | null = null;
  private stoneAnims: StoneAnim[] = [];
  private cubeAnim: CubeAnim | null = null;
  private rafId: number | null = null;
  private timers: Set<number> = new Set();
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: ControllerCallbacks
  ) {
    this.canvas = canvas;
    this.container = container;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    this.boardCache = document.createElement('canvas');
    const cacheCtx = this.boardCache.getContext('2d');
    if (!cacheCtx) throw new Error('Offscreen 2D context unavailable');
    this.cacheCtx = cacheCtx;

    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    soundFX.setConfig(initialSettings.soundEnabled, initialSettings.volume);

    this.bindEvents();
    this.computeLayout();
    this.startNewGame();
  }

  private schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (!this.destroyed) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  private clearAllTimers() {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();
  }

  destroy() {
    this.destroyed = true;
    this.clearAllTimers();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  updateSettings(next: GameSettings) {
    this.settings = { ...next };
    soundFX.setConfig(next.soundEnabled, next.volume);
    this.emitHud();
    this.requestDraw();
  }

  pauseConfirmTimer() {
    if (this.phase === 'confirmTurn') {
      this.confirmDeadline = 0;
      this.callbacks.onConfirmTick(0);
    }
  }

  resumeConfirmTimer() {
    if (this.phase === 'confirmTurn' && this.settings.autoConfirm) {
      this.confirmDeadline = performance.now() + 4000;
      this.requestDraw();
    }
  }

  // ---- Layout & Procedural Wooden Board Cache ----
  computeLayout = () => {
    if (this.destroyed) return;
    const rect = this.container.getBoundingClientRect();
    const maxW = Math.max(200, rect.width - 10);
    const maxH = Math.max(120, rect.height - 10);
    const aspect = 1.56;

    let cssW = maxW;
    let cssH = cssW / aspect;
    if (cssH > maxH) {
      cssH = maxH;
      cssW = cssH * aspect;
    }
    cssW = Math.floor(cssW);
    cssH = Math.floor(cssH);

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);

    this.boardCache.width = this.canvas.width;
    this.boardCache.height = this.canvas.height;

    const W = cssW;
    const H = cssH;
    const frame = H * 0.055;
    const leftTrayW = W * 0.072;
    const rightTrayW = W * 0.072;
    const innerWall = H * 0.024;
    const barW = W * 0.064;
    const playW = W - 2 * frame - leftTrayW - innerWall - barW - innerWall - rightTrayW;
    const colW = playW / 12;
    const playH = H - 2 * frame;
    const triH = playH * 0.42;

    const leftTrayX = frame;
    const leftWallX = leftTrayX + leftTrayW;
    const leftStart = leftWallX + innerWall;
    const barX = leftStart + 6 * colW;
    const rightStart = barX + barW;
    const rightWallX = rightStart + 6 * colW;
    const trayX = rightWallX + innerWall;

    const radius = Math.min(colW * 0.43, playH * 0.044);

    this.metrics = {
      W,
      H,
      dpr,
      frame,
      leftTrayW,
      rightTrayW,
      innerWall,
      barW,
      playW,
      playH,
      colW,
      triH,
      leftTrayX,
      leftWallX,
      leftStart,
      barX,
      rightStart,
      rightWallX,
      trayX,
      radius,
    };

    this.renderStaticBoard();
    this.requestDraw();
  };

  private drawWoodGrain(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    baseA: string,
    baseB: string,
    lines = 32,
    vertical = false
  ) {
    const grad = vertical
      ? c.createLinearGradient(x, y, x + w, y)
      : c.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, baseA);
    grad.addColorStop(0.5, baseB);
    grad.addColorStop(1, baseA);
    c.fillStyle = grad;
    c.fillRect(x, y, w, h);

    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.lineWidth = 1;
    for (let i = 0; i < lines; i++) {
      const t = i / lines;
      c.strokeStyle = i % 2 === 0 ? 'rgba(20, 8, 2, 0.09)' : 'rgba(255, 220, 175, 0.045)';
      c.beginPath();
      if (vertical) {
        const lx = x + t * w;
        c.moveTo(lx, y);
        c.bezierCurveTo(
          lx + Math.sin(i) * 4,
          y + h * 0.33,
          lx - Math.cos(i) * 4,
          y + h * 0.66,
          lx,
          y + h
        );
      } else {
        const ly = y + t * h;
        c.moveTo(x, ly);
        c.bezierCurveTo(
          x + w * 0.33,
          ly + Math.sin(i) * 3,
          x + w * 0.66,
          ly - Math.cos(i) * 3,
          x + w,
          ly
        );
      }
      c.stroke();
    }
    c.restore();
  }

  private renderStaticBoard() {
    const m = this.metrics;
    if (!m) return;
    const c = this.cacheCtx;

    c.save();
    c.scale(m.dpr, m.dpr);
    c.clearRect(0, 0, m.W, m.H);

    // Outer mahogany frame
    roundRectPath(c, 0, 0, m.W, m.H, m.frame * 0.45);
    c.save();
    c.clip();
    this.drawWoodGrain(c, 0, 0, m.W, m.H, '#4b2310', '#633018', 52, false);
    c.restore();

    c.strokeStyle = 'rgba(255, 224, 175, 0.22)';
    c.lineWidth = 2;
    roundRectPath(c, 1, 1, m.W - 2, m.H - 2, m.frame * 0.45);
    c.stroke();

    // Left Doubling Cube compartment
    this.drawWoodGrain(c, m.leftTrayX, m.frame, m.leftTrayW, m.playH, '#2c1408', '#3c1c0c', 14, true);
    c.strokeStyle = 'rgba(0,0,0,0.62)';
    c.lineWidth = 2;
    c.strokeRect(m.leftTrayX, m.frame, m.leftTrayW, m.playH);
    c.strokeStyle = 'rgba(255,215,155,0.12)';
    c.lineWidth = 1;
    c.strokeRect(m.leftTrayX + 1.5, m.frame + 1.5, m.leftTrayW - 3, m.playH - 3);
    c.strokeStyle = 'rgba(212, 166, 86, 0.16)';
    c.beginPath();
    c.moveTo(m.leftTrayX + 5, m.frame + m.playH * 0.31);
    c.lineTo(m.leftTrayX + m.leftTrayW - 5, m.frame + m.playH * 0.31);
    c.moveTo(m.leftTrayX + 5, m.frame + m.playH * 0.69);
    c.lineTo(m.leftTrayX + m.leftTrayW - 5, m.frame + m.playH * 0.69);
    c.stroke();

    // Inner left wall
    this.drawWoodGrain(c, m.leftWallX, m.frame - 1, m.innerWall, m.playH + 2, '#4a220f', '#623017', 8, true);

    // Recessed maple playing field halves
    const drawFieldHalf = (x: number, w: number) => {
      this.drawWoodGrain(c, x, m.frame, w, m.playH, '#d8b482', '#e7cb9d', 36, true);
      c.save();
      c.strokeStyle = 'rgba(24, 10, 3, 0.45)';
      c.lineWidth = 4;
      c.strokeRect(x + 1, m.frame + 1, w - 2, m.playH - 2);
      c.restore();
    };
    drawFieldHalf(m.leftStart, m.colW * 6);
    drawFieldHalf(m.rightStart, m.colW * 6);

    // Middle Bar for knocked-out stones
    this.drawWoodGrain(c, m.barX, m.frame - 2, m.barW, m.playH + 4, '#431e0d', '#5c2c15', 14, true);
    c.strokeStyle = 'rgba(0,0,0,0.5)';
    c.lineWidth = 1.5;
    c.strokeRect(m.barX, m.frame, m.barW, m.playH);
    c.strokeStyle = 'rgba(18, 7, 2, 0.65)';
    c.beginPath();
    c.moveTo(m.barX + m.barW / 2, 0);
    c.lineTo(m.barX + m.barW / 2, m.H);
    c.stroke();

    // Brass hinges
    const drawHinge = (cy: number) => {
      const hw = m.barW * 0.72;
      const hh = m.frame * 0.52;
      const hx = m.barX + (m.barW - hw) / 2;
      const hy = cy - hh / 2;
      const hg = c.createLinearGradient(hx, hy, hx + hw, hy + hh);
      hg.addColorStop(0, '#f2cf7e');
      hg.addColorStop(0.5, '#b88635');
      hg.addColorStop(1, '#7c5619');
      c.fillStyle = hg;
      roundRectPath(c, hx, hy, hw, hh, 2);
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.45)';
      c.lineWidth = 0.8;
      c.stroke();
    };
    drawHinge(m.frame * 0.5);
    drawHinge(m.H - m.frame * 0.5);

    // Inner right wall
    this.drawWoodGrain(c, m.rightWallX, m.frame - 1, m.innerWall, m.playH + 2, '#4a220f', '#623017', 8, true);

    // Right bear-off pockets
    const pocketH = m.playH * 0.455;
    const drawPocket = (py: number) => {
      this.drawWoodGrain(c, m.trayX, py, m.rightTrayW, pocketH, '#2c1408', '#3c1c0c', 12, true);
      c.strokeStyle = 'rgba(0,0,0,0.6)';
      c.lineWidth = 2;
      c.strokeRect(m.trayX, py, m.rightTrayW, pocketH);
      c.strokeStyle = 'rgba(255,215,155,0.14)';
      c.lineWidth = 1;
      c.strokeRect(m.trayX + 1.5, py + 1.5, m.rightTrayW - 3, pocketH - 3);
    };
    drawPocket(m.frame);
    drawPocket(m.frame + m.playH - pocketH);
    this.drawWoodGrain(
      c,
      m.trayX - 1,
      m.frame + pocketH,
      m.rightTrayW + 2,
      m.playH - 2 * pocketH,
      '#4b2310',
      '#633018',
      8,
      false
    );

    // 24 Inlaid Triangular Points
    for (let p = 1; p <= 24; p++) {
      const cx = this.getPointX(p);
      const isTop = p >= 13;
      const baseY = isTop ? m.frame : m.frame + m.playH;
      const tipY = isTop ? m.frame + m.triH : m.frame + m.playH - m.triH;
      const halfW = m.colW * 0.47;

      const isDark = p % 2 === 1;
      const grad = c.createLinearGradient(cx, baseY, cx, tipY);
      if (isDark) {
        grad.addColorStop(0, '#442010');
        grad.addColorStop(1, '#5e2e18');
      } else {
        grad.addColorStop(0, '#9c4521');
        grad.addColorStop(1, '#b95a30');
      }

      c.beginPath();
      c.moveTo(cx - halfW, baseY);
      c.lineTo(cx + halfW, baseY);
      c.lineTo(cx, tipY);
      c.closePath();
      c.fillStyle = grad;
      c.fill();
      c.strokeStyle = 'rgba(30, 12, 4, 0.35)';
      c.lineWidth = 1;
      c.stroke();

      c.fillStyle = 'rgba(235, 205, 160, 0.48)';
      c.font = `600 ${Math.max(8, Math.round(m.frame * 0.42))}px "Plus Jakarta Sans", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const labelY = isTop ? m.frame * 0.5 : m.H - m.frame * 0.5;
      c.fillText(String(p), cx, labelY);
    }

    c.restore();
  }

  private getPointX(p: number): number {
    const m = this.metrics!;
    if (p >= 1 && p <= 6) return m.rightStart + (6 - p + 0.5) * m.colW;
    if (p >= 7 && p <= 12) return m.leftStart + (12 - p + 0.5) * m.colW;
    if (p >= 13 && p <= 18) return m.leftStart + (p - 13 + 0.5) * m.colW;
    if (p >= 19 && p <= 24) return m.rightStart + (p - 19 + 0.5) * m.colW;
    return m.barX + m.barW / 2;
  }

  private getCheckerPos(
    loc: 'bar' | 'off' | number,
    index: number,
    totalOnPoint: number,
    player: Player
  ): { x: number; y: number } {
    const m = this.metrics!;
    const r = m.radius;

    if (loc === 'off') {
      return {
        x: m.trayX + m.rightTrayW / 2,
        y: player === WHITE ? m.frame + m.playH * 0.78 : m.frame + m.playH * 0.22,
      };
    }

    if (loc === 'bar') {
      const bx = m.barX + m.barW / 2;
      const step = Math.min(r * 1.38, (m.playH * 0.28) / Math.max(1, totalOnPoint));
      if (player === WHITE) {
        return { x: bx, y: m.frame + m.playH * 0.61 + index * step };
      } else {
        return { x: bx, y: m.frame + m.playH * 0.39 - index * step };
      }
    }

    const x = this.getPointX(loc);
    const isTop = loc >= 13;
    const maxSpan = m.triH * 1.04;
    const step =
      totalOnPoint <= 5
        ? r * 1.92
        : Math.max(r * 0.72, (maxSpan - 2 * r) / (totalOnPoint - 1));

    if (isTop) {
      return { x, y: m.frame + r + 3 + index * step };
    } else {
      return { x, y: m.frame + m.playH - r - 3 - index * step };
    }
  }

  private getCubeSlotY(owner: CubeOwner): number {
    const m = this.metrics!;
    if (owner === BLACK) return m.frame + m.playH * 0.16;
    if (owner === WHITE) return m.frame + m.playH * 0.84;
    return m.frame + m.playH * 0.5;
  }

  canPlayerDoubleNow(): boolean {
    return (
      this.settings.useCube &&
      this.phase === 'waitRoll' &&
      this.turn === WHITE &&
      this.cubeValue < 64 &&
      (this.cubeOwner === 0 || this.cubeOwner === WHITE)
    );
  }

  private getDiceLayout(owner: Player) {
    const m = this.metrics!;
    const size = Math.min(m.colW * 0.84, m.playH * 0.11);
    const cy = m.frame + m.playH * 0.5;
    const centerX =
      owner === WHITE ? m.rightStart + m.colW * 3 : m.leftStart + m.colW * 3;
    const gap = size * 1.32;
    return { size, cy, centerX, gap };
  }

  private drawChecker(
    x: number,
    y: number,
    player: Player,
    opts: {
      scale?: number;
      lift?: number;
      alpha?: number;
      selected?: boolean;
      movable?: boolean;
      badge?: number;
    } = {}
  ) {
    const ctx = this.ctx;
    const r = this.metrics!.radius * (opts.scale || 1);
    const z = opts.lift || 0;
    const alpha = opts.alpha ?? 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    const shOffX = 2.5 + z * 9;
    const shOffY = 3.5 + z * 13;
    ctx.beginPath();
    ctx.arc(x + shOffX, y + shOffY, r * 1.01, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 - z * 0.14})`;
    ctx.fill();

    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    if (player === WHITE) {
      grad.addColorStop(0, '#fffaf0');
      grad.addColorStop(0.68, '#efe1c4');
      grad.addColorStop(1, '#c5ae86');
    } else {
      grad.addColorStop(0, '#4d372c');
      grad.addColorStop(0.55, '#261812');
      grad.addColorStop(1, '#120a07');
    }

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = player === WHITE ? '#9f8760' : '#0b0604';
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r * 0.66, 0, Math.PI * 2);
    ctx.strokeStyle =
      player === WHITE ? 'rgba(155, 130, 92, 0.45)' : 'rgba(165, 120, 90, 0.25)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
    ctx.strokeStyle =
      player === WHITE ? 'rgba(255, 255, 255, 0.55)' : 'rgba(165, 120, 90, 0.15)';
    ctx.stroke();

    if (opts.selected) {
      ctx.beginPath();
      ctx.arc(x, y, r * 1.07, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd56b';
      ctx.lineWidth = Math.max(2.2, r * 0.14);
      ctx.stroke();
    } else if (opts.movable) {
      ctx.beginPath();
      ctx.arc(x, y, r * 1.03, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 214, 110, 0.68)';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.stroke();
    }

    if (opts.badge) {
      ctx.fillStyle = player === WHITE ? '#4a2b13' : '#f4e5c8';
      ctx.font = `700 ${Math.max(10, Math.round(r * 0.72))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(opts.badge), x, y + 0.5);
    }

    ctx.restore();
  }

  private drawBorneOffTray(player: Player, count: number) {
    if (count <= 0) return;
    const ctx = this.ctx;
    const m = this.metrics!;
    const pocketH = m.playH * 0.455;
    const discW = m.rightTrayW * 0.78;
    const discH = Math.max(3, (pocketH - 14) / 16);
    const x = m.trayX + (m.rightTrayW - discW) / 2;

    for (let i = 0; i < count; i++) {
      const y =
        player === WHITE
          ? m.frame + m.playH - 6 - (i + 1) * (discH + 0.7)
          : m.frame + 6 + i * (discH + 0.7);

      const g = ctx.createLinearGradient(x, y, x + discW, y);
      if (player === WHITE) {
        g.addColorStop(0, '#c8b28b');
        g.addColorStop(0.35, '#fbf2e2');
        g.addColorStop(1, '#baa076');
      } else {
        g.addColorStop(0, '#140b08');
        g.addColorStop(0.35, '#4c352a');
        g.addColorStop(1, '#120906');
      }
      ctx.fillStyle = g;
      roundRectPath(ctx, x, y, discW, discH, 1.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }

  private drawDoublingCube(now: number) {
    if (!this.settings.useCube) return;
    const ctx = this.ctx;
    const m = this.metrics!;
    const cx = m.leftTrayX + m.leftTrayW / 2;
    const size = Math.min(m.leftTrayW * 0.78, m.playH * 0.125);
    const half = size / 2;

    let cy = this.getCubeSlotY(this.cubeOwner);
    let lift = 0;
    let val = this.cubeValue === 1 ? 64 : this.cubeValue;

    if (this.cubeAnim) {
      const rawT = (now - this.cubeAnim.start) / this.cubeAnim.dur;
      if (rawT >= 1) {
        const cb = this.cubeAnim.onDone;
        this.cubeAnim = null;
        if (cb) cb();
      } else {
        const t = easeInOut(Math.max(0, rawT));
        cy = lerp(this.cubeAnim.sy, this.cubeAnim.ey, t);
        lift = Math.sin(rawT * Math.PI);
        val = this.cubeAnim.val;
      }
    }

    const eligible = this.canPlayerDoubleNow();
    const pulse = eligible ? 0.5 + 0.5 * Math.sin(now * 0.006) : 0;

    ctx.save();
    ctx.translate(cx, cy);
    const sc = 1 + lift * 0.18;
    ctx.scale(sc, sc);

    ctx.save();
    ctx.translate(2 + lift * 7, 3 + lift * 10);
    roundRectPath(ctx, -half, -half, size, size, size * 0.2);
    ctx.fillStyle = `rgba(0,0,0,${0.48 - lift * 0.15})`;
    ctx.fill();
    ctx.restore();

    const grad = ctx.createLinearGradient(-half, -half, half, half);
    grad.addColorStop(0, '#fff9ec');
    grad.addColorStop(1, '#d8c29a');
    roundRectPath(ctx, -half, -half, size, size, size * 0.2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = eligible ? `rgba(255, 214, 90, ${0.6 + 0.4 * pulse})` : '#9a7e53';
    ctx.lineWidth = eligible ? 2.4 : 1.3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, size * 0.39, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(130, 92, 42, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = this.cubeValue === 1 ? '#5e3d1e' : '#8c2218';
    ctx.font = `700 ${Math.round(size * (val >= 16 ? 0.44 : 0.52))}px "Fraunces", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(val), 0, 1);

    if (eligible) {
      ctx.fillStyle = `rgba(255, 223, 128, ${0.72 + 0.28 * pulse})`;
      ctx.font = `700 ${Math.max(8, Math.round(size * 0.24))}px "Plus Jakarta Sans", sans-serif`;
      const hintY = this.cubeOwner === WHITE ? -half - 9 : half + 10;
      ctx.fillText('Double', 0, hintY);
    }

    ctx.restore();
  }

  private drawDie(
    cx: number,
    cy: number,
    size: number,
    val: number,
    owner: Player,
    opts: { angle?: number; scale?: number; lift?: number; alpha?: number } = {}
  ) {
    const ctx = this.ctx;
    const angle = opts.angle || 0;
    const scale = opts.scale || 1;
    const lift = opts.lift || 0;
    const alpha = opts.alpha ?? 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const s = size;
    const half = s / 2;
    const rad = s * 0.2;

    ctx.save();
    ctx.translate(2 + lift * 8, 3 + lift * 12);
    roundRectPath(ctx, -half, -half, s, s, rad);
    ctx.fillStyle = `rgba(0,0,0,${0.4 - lift * 0.14})`;
    ctx.fill();
    ctx.restore();

    const grad = ctx.createLinearGradient(-half, -half, half, half);
    if (owner === WHITE) {
      grad.addColorStop(0, '#fffcf5');
      grad.addColorStop(1, '#dfd0b4');
    } else {
      grad.addColorStop(0, '#442b20');
      grad.addColorStop(1, '#1d110c');
    }
    roundRectPath(ctx, -half, -half, s, s, rad);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = owner === WHITE ? '#a9916b' : '#6b4a39';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
    ctx.strokeStyle =
      owner === WHITE ? 'rgba(255,255,255,0.45)' : 'rgba(255,220,180,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const pipMap: Record<number, Array<[number, number]>> = {
      1: [[0, 0]],
      2: [
        [-1, -1],
        [1, 1],
      ],
      3: [
        [-1, -1],
        [0, 0],
        [1, 1],
      ],
      4: [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ],
      5: [
        [-1, -1],
        [1, -1],
        [0, 0],
        [-1, 1],
        [1, 1],
      ],
      6: [
        [-1, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1],
      ],
    };
    const pts = pipMap[val] || [];
    const pipR = s * 0.092;
    const off = s * 0.27;
    ctx.fillStyle = owner === WHITE ? (val === 1 ? '#8c2218' : '#261710') : '#f4e4c4';

    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px * off, py * off, pipR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawStaticDiceSet(
    diceArr: number[],
    usedArr: boolean[] | null,
    owner: Player,
    baseAlpha = 1
  ) {
    if (!diceArr || diceArr.length === 0) return;
    const dl = this.getDiceLayout(owner);
    const count = diceArr.length;
    const step = count === 4 ? dl.size * 1.15 : dl.gap;
    const startX = dl.centerX - ((count - 1) * step) / 2;
    for (let i = 0; i < count; i++) {
      const used = usedArr ? usedArr[i] : false;
      this.drawDie(
        startX + i * step,
        dl.cy,
        dl.size * (count === 4 ? 0.9 : 1),
        diceArr[i],
        owner,
        { alpha: baseAlpha * (used ? 0.36 : 1) }
      );
    }
  }

  private drawHighlights(now: number) {
    const ctx = this.ctx;
    const m = this.metrics!;
    const pulse = 0.55 + 0.45 * Math.sin(now * 0.007);

    const drawTargetGlow = (to: number, isCombined: boolean) => {
      if (to === 0) {
        const pocketH = m.playH * 0.455;
        const py = m.frame + m.playH - pocketH;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 215, 95, ${0.55 + 0.4 * pulse})`;
        ctx.fillStyle = `rgba(255, 215, 95, ${0.14 + 0.1 * pulse})`;
        ctx.lineWidth = 3;
        ctx.fillRect(m.trayX + 2, py + 2, m.rightTrayW - 4, pocketH - 4);
        ctx.strokeRect(m.trayX + 2, py + 2, m.rightTrayW - 4, pocketH - 4);
        ctx.restore();
        return;
      }

      const cx = this.getPointX(to);
      const isTop = to >= 13;
      const baseY = isTop ? m.frame : m.frame + m.playH;
      const tipY = isTop ? m.frame + m.triH : m.frame + m.playH - m.triH;
      const halfW = m.colW * 0.44;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - halfW, baseY);
      ctx.lineTo(cx + halfW, baseY);
      ctx.lineTo(cx, tipY);
      ctx.closePath();
      ctx.fillStyle = isCombined
        ? `rgba(115, 215, 255, ${0.22 + 0.16 * pulse})`
        : `rgba(255, 215, 95, ${0.25 + 0.18 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = isCombined
        ? `rgba(140, 228, 255, ${0.7 + 0.3 * pulse})`
        : `rgba(255, 220, 110, ${0.75 + 0.25 * pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      const cnt = Math.max(0, this.state.board[to]);
      const pos = this.getCheckerPos(to, cnt, cnt + 1, WHITE);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, m.radius * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = isCombined ? 'rgba(130, 225, 255, 0.85)' : 'rgba(255, 225, 115, 0.9)';
      ctx.fill();
      ctx.restore();
    };

    for (const to of this.validTargets.singleByTo.keys()) drawTargetGlow(to, false);
    for (const to of this.validTargets.combinedByTo.keys()) drawTargetGlow(to, true);
  }

  private countInFlight(player: Player, loc: number): number {
    return this.stoneAnims.filter((a) => a.player === player && a.hideAt === loc).length;
  }

  private drawScene = (now = performance.now()) => {
    // Clear rafId first so callbacks triggered inside drawScene can schedule frames cleanly!
    this.rafId = null;
    if (this.destroyed || !this.metrics) return;
    const m = this.metrics;
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.boardCache, 0, 0);
    ctx.scale(m.dpr, m.dpr);

    let keepAnimating = false;

    // Live 4s auto-confirm countdown
    if (this.phase === 'confirmTurn' && this.settings.autoConfirm && this.confirmDeadline > 0) {
      const remMs = Math.max(0, this.confirmDeadline - now);
      this.callbacks.onConfirmTick(remMs);
      if (remMs <= 0) {
        this.confirmPlayerTurn();
      } else {
        keepAnimating = true;
      }
    }

    if (this.phase === 'playerMove' && this.selectedFrom !== null) {
      this.drawHighlights(now);
      keepAnimating = true;
    }

    if (this.canPlayerDoubleNow() || this.cubeAnim) {
      keepAnimating = true;
    }

    this.drawDoublingCube(now);
    this.drawBorneOffTray(WHITE, this.state.off[WHITE]);
    this.drawBorneOffTray(BLACK, this.state.off[BLACK]);

    // Checkers on points 1..24
    for (let p = 1; p <= 24; p++) {
      const val = this.state.board[p];
      if (val === 0) continue;
      const player: Player = val > 0 ? WHITE : BLACK;
      const count = Math.abs(val) - this.countInFlight(player, p);

      const isHiddenTop = Boolean(this.drag && this.drag.active && this.drag.from === p);
      const drawCount = isHiddenTop ? count - 1 : count;

      for (let i = 0; i < drawCount; i++) {
        const pos = this.getCheckerPos(p, i, count, player);
        const isTop = i === count - 1;
        this.drawChecker(pos.x, pos.y, player, {
          badge: isTop && count > 5 ? count : undefined,
          selected: isTop && this.phase === 'playerMove' && player === WHITE && this.selectedFrom === p,
          movable:
            isTop &&
            this.phase === 'playerMove' &&
            player === WHITE &&
            this.selectedFrom !== p &&
            this.movableSources.has(p),
        });
      }
    }

    // Knocked-out Checkers on the Middle Bar (both players cleanly in center bar!)
    for (const player of [WHITE, BLACK] as Player[]) {
      const barFrom = player === WHITE ? 25 : 0;
      const count = this.state.bar[player] - this.countInFlight(player, barFrom);
      const isHiddenTop = Boolean(
        this.drag && this.drag.active && this.drag.from === barFrom && player === WHITE
      );
      const drawCount = isHiddenTop ? count - 1 : count;

      for (let i = 0; i < drawCount; i++) {
        const pos = this.getCheckerPos('bar', i, count, player);
        const isTop = i === count - 1;
        this.drawChecker(pos.x, pos.y, player, {
          badge: isTop && count > 3 ? count : undefined,
          selected: isTop && this.phase === 'playerMove' && player === WHITE && this.selectedFrom === 25,
          movable:
            isTop &&
            this.phase === 'playerMove' &&
            player === WHITE &&
            this.selectedFrom !== 25 &&
            this.movableSources.has(25),
        });
      }
    }

    if (this.drag && this.drag.active) {
      this.drawChecker(this.drag.curX, this.drag.curY, WHITE, {
        scale: 1.16,
        lift: 0.9,
        selected: true,
      });
    }

    // Animating stones
    for (let i = this.stoneAnims.length - 1; i >= 0; i--) {
      const a = this.stoneAnims[i];
      const rawT = (now - a.start) / a.dur;
      if (rawT >= 1) {
        this.stoneAnims.splice(i, 1);
        keepAnimating = true;
        // The points were drawn before onLand updates them, so fill this frame
        this.drawChecker(a.ex, a.ey, a.player);
        if (a.onLand) a.onLand();
        continue;
      }
      keepAnimating = true;
      const t = Math.max(0, rawT);
      let x: number;
      let y: number;
      if (a.mx !== undefined && a.my !== undefined) {
        if (t < 0.5) {
          const st = easeInOut(t * 2);
          x = lerp(a.sx, a.mx, st);
          y = lerp(a.sy, a.my, st);
        } else {
          const st = easeInOut((t - 0.5) * 2);
          x = lerp(a.mx, a.ex, st);
          y = lerp(a.my, a.ey, st);
        }
      } else {
        const st = easeInOut(t);
        x = lerp(a.sx, a.ex, st);
        y = lerp(a.sy, a.ey, st);
      }
      const z = Math.sin(t * Math.PI);
      this.drawChecker(x, y, a.player, { scale: 1 + z * 0.16, lift: z });
    }

    // Dice rendering
    if (this.diceAnim) {
      const rawT = (now - this.diceAnim.start) / this.diceAnim.dur;
      if (rawT >= 1) {
        const cb = this.diceAnim.onDone;
        this.diceAnim = null;
        keepAnimating = true; // Guarantee settled static dice render immediately!
        if (cb) cb();
      } else {
        keepAnimating = true;
        const t = Math.max(0, rawT);
        const ease = 1 - Math.pow(1 - t, 3);
        const bounce = Math.abs(Math.sin(t * Math.PI * 2.4)) * (1 - t);
        for (const d of this.diceAnim.items) {
          const x = lerp(d.sx, d.ex, ease);
          const y = lerp(d.sy, d.ey, ease);
          const ang = lerp(d.sa, d.ea, ease);
          const showVal = t < 0.58 ? ((Math.floor(now / 55) + d.seed) % 6) + 1 : d.val;
          this.drawDie(x, y, d.size, showVal, d.owner, {
            angle: ang,
            scale: 1 + bounce * 0.35,
            lift: bounce,
          });
        }
      }
    } else if (this.phase === 'opening' && (this.openingDice.white || this.openingDice.black)) {
      if (this.openingDice.white) {
        const dl = this.getDiceLayout(WHITE);
        this.drawDie(dl.centerX, dl.cy, dl.size, this.openingDice.white, WHITE);
      }
      if (this.openingDice.black) {
        const dl = this.getDiceLayout(BLACK);
        this.drawDie(dl.centerX, dl.cy, dl.size, this.openingDice.black, BLACK);
      }
    } else if (this.phase === 'waitRoll' && this.turn === WHITE) {
      if (this.lastBlackDice.length > 0) {
        this.drawStaticDiceSet(this.lastBlackDice, null, BLACK, 0.45);
      }
      const dl = this.getDiceLayout(WHITE);
      ctx.save();
      ctx.fillStyle = 'rgba(42, 20, 9, 0.82)';
      ctx.strokeStyle = 'rgba(216, 169, 86, 0.88)';
      ctx.lineWidth = 1.5;
      const pw = dl.size * 3.1;
      const ph = dl.size * 1.04;
      roundRectPath(ctx, dl.centerX - pw / 2, dl.cy - ph / 2, pw, ph, ph / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6ecda';
      ctx.font = `700 ${Math.max(11, Math.round(dl.size * 0.35))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tap to Roll', dl.centerX, dl.cy + 0.5);
      ctx.restore();
    } else if (this.dice.length > 0) {
      this.drawStaticDiceSet(this.dice, this.diceUsed, this.turn, 1);
    }

    ctx.restore();

    if (keepAnimating) {
      this.rafId = requestAnimationFrame(this.drawScene);
    }
  };

  requestDraw() {
    if (!this.destroyed && this.rafId === null) {
      this.rafId = requestAnimationFrame(this.drawScene);
    }
  }

  private emitHud() {
    this.callbacks.onHudChange({
      turn: this.turn,
      phase: this.phase,
      whitePips: calcPips(this.state, WHITE),
      blackPips: calcPips(this.state, BLACK),
      cubeValue: this.cubeValue,
      cubeOwner: this.cubeOwner,
      canUndo: (this.phase === 'playerMove' || this.phase === 'confirmTurn') && this.history.length > 0,
      canDouble: this.canPlayerDoubleNow(),
      confirmRemainingMs:
        this.phase === 'confirmTurn' && this.confirmDeadline > 0
          ? Math.max(0, this.confirmDeadline - performance.now())
          : 0,
      winSummary: this.winSummary,
      doubleOffer: this.doubleOffer,
      canAutoFinish: this.canAutoFinish(),
      finishOffer: this.finishOffer,
    });
  }

  // ---- Turn & Game Flow ----
  startNewGame() {
    this.clearAllTimers();
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    this.stoneAnims = [];
    this.diceAnim = null;
    this.cubeAnim = null;
    this.state = createInitialState();
    this.cubeValue = 1;
    this.cubeOwner = 0;
    this.dice = [];
    this.diceUsed = [];
    this.lastBlackDice = [];
    this.history = [];
    this.selectedFrom = null;
    this.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
    this.movableSources.clear();
    this.openingDice = { white: null, black: null };
    this.winSummary = null;
    this.doubleOffer = null;
    this.finishOffer = null;
    this.finishOfferLevel = 0;
    this.phase = 'opening';
    this.turn = WHITE;
    this.emitHud();
    this.requestDraw();
    this.runOpeningRoll();
  }

  private animateDiceRoll(items: DiceAnimItem[], panCenter: number, onDone: () => void) {
    soundFX.playDiceRoll(panCenter);
    this.diceAnim = {
      start: performance.now(),
      dur: 540,
      items,
      onDone,
    };
    this.requestDraw();
  }

  private runOpeningRoll() {
    const wDie = rollDieVal();
    const bDie = rollDieVal();
    const dlW = this.getDiceLayout(WHITE);
    const dlB = this.getDiceLayout(BLACK);

    this.openingDice = { white: wDie, black: bDie };
    this.animateDiceRoll(
      [
        {
          val: wDie,
          owner: WHITE,
          size: dlW.size,
          sx: dlW.centerX + 70,
          sy: dlW.cy - 60,
          ex: dlW.centerX,
          ey: dlW.cy,
          sa: -1.4,
          ea: 0.08,
          seed: 1,
        },
        {
          val: bDie,
          owner: BLACK,
          size: dlB.size,
          sx: dlB.centerX - 70,
          sy: dlB.cy + 60,
          ex: dlB.centerX,
          ey: dlB.cy,
          sa: 1.5,
          ea: -0.06,
          seed: 4,
        },
      ],
      0,
      () => {
        if (wDie === bDie) {
          this.callbacks.onToast(`Tie (${wDie}-${bDie}) — re-rolling...`, 900);
          this.requestDraw();
          this.schedule(() => {
            if (this.phase === 'opening') this.runOpeningRoll();
          }, 850);
          return;
        }
        const first: Player = wDie > bDie ? WHITE : BLACK;
        this.turn = first;
        this.dice = [wDie, bDie];
        this.diceUsed = [false, false];
        this.openingDice = { white: null, black: null };
        this.callbacks.onToast(
          first === WHITE
            ? `You rolled ${wDie} vs ${bDie} — You go first`
            : `Computer rolled ${bDie} vs ${wDie} — Computer goes first`,
          1600
        );

        if (first === WHITE) this.beginPlayerMovePhase();
        else this.beginAITurn();
      }
    );
  }

  offerPlayerDouble() {
    if (!this.canPlayerDoubleNow()) return;
    this.phase = 'doubleWait';
    soundFX.playCube();
    const nextVal = this.cubeValue * 2;
    this.callbacks.onToast(`Doubling stakes to ${nextVal}×...`, 1100);
    this.emitHud();

    this.schedule(() => {
      if (this.phase !== 'doubleWait') return;
      const accepts = aiShouldAcceptDouble(this.state, this.settings.level);
      if (accepts) {
        const sy = this.getCubeSlotY(this.cubeOwner);
        const ey = this.getCubeSlotY(BLACK);
        this.cubeValue = nextVal;
        this.cubeOwner = BLACK;
        this.cubeAnim = {
          start: performance.now(),
          dur: 380,
          sy,
          ey,
          val: nextVal,
          onDone: () => {
            soundFX.playCube();
            this.callbacks.onToast(`Computer takes ${nextVal}× — Roll your dice`, 1500);
            this.phase = 'waitRoll';
            this.emitHud();
            this.requestDraw();
          },
        };
        this.emitHud();
        this.requestDraw();
      } else {
        this.endGameByDrop(WHITE);
      }
    }, 650);
  }

  respondToCpuDouble(accept: boolean) {
    if (this.phase !== 'doubleWait' || !this.doubleOffer) return;
    this.doubleOffer = null;
    if (!accept) {
      this.endGameByDrop(BLACK);
      return;
    }
    const sy = this.getCubeSlotY(this.cubeOwner);
    const ey = this.getCubeSlotY(WHITE);
    const nextVal = this.cubeValue * 2;
    this.cubeValue = nextVal;
    this.cubeOwner = WHITE;
    this.cubeAnim = {
      start: performance.now(),
      dur: 380,
      sy,
      ey,
      val: nextVal,
      onDone: () => {
        soundFX.playCube();
        this.emitHud();
        this.startAITurnRoll();
      },
    };
    this.emitHud();
    this.requestDraw();
  }

  beginPlayerRoll() {
    if (this.phase !== 'waitRoll' || this.turn !== WHITE || this.finishOffer) return;
    soundFX.unlock();
    this.phase = 'rolling';
    this.emitHud();

    const d1 = rollDieVal();
    const d2 = rollDieVal();
    this.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    this.diceUsed = this.dice.map(() => false);
    this.history = [];

    const m = this.metrics!;
    const dl = this.getDiceLayout(WHITE);
    const count = this.dice.length;
    const step = count === 4 ? dl.size * 1.15 : dl.gap;
    const startX = dl.centerX - ((count - 1) * step) / 2;

    const items: DiceAnimItem[] = this.dice.map((val, i) => ({
      val,
      owner: WHITE,
      size: dl.size * (count === 4 ? 0.9 : 1),
      sx: m.barX + m.barW / 2 + 25,
      sy: dl.cy + (i % 2 === 0 ? -50 : 50),
      ex: startX + i * step,
      ey: dl.cy,
      sa: i % 2 === 0 ? -2.2 : 2.1,
      ea: (Math.random() - 0.5) * 0.16,
      seed: i * 3 + 1,
    }));

    this.animateDiceRoll(items, 0.35, () => {
      this.beginPlayerMovePhase();
    });
  }

  private getRemainingDice(): number[] {
    const rem: number[] = [];
    for (let i = 0; i < this.dice.length; i++) {
      if (!this.diceUsed[i]) rem.push(this.dice[i]);
    }
    return rem;
  }

  private beginPlayerMovePhase() {
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    const rem = this.getRemainingDice();
    const valid = getValidFirstMoves(this.state, WHITE, rem);

    if (valid.length === 0) {
      this.movableSources.clear();
      this.selectedFrom = null;
      this.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };

      if (this.history.length === 0) {
        this.phase = 'animating';
        this.emitHud();
        this.requestDraw();
        soundFX.playBlocked();
        this.callbacks.onToast('No legal moves available', 1100);
        this.schedule(() => {
          if (this.phase !== 'gameOver') this.startAITurnPrep();
        }, 1150);
        return;
      }

      if (this.settings.trialConfirm) {
        this.enterConfirmTurnPhase();
      } else {
        this.confirmPlayerTurn();
      }
      return;
    }

    this.phase = 'playerMove';
    this.movableSources = new Set(valid.map((m) => m.from));
    if (this.selectedFrom !== null && !this.movableSources.has(this.selectedFrom)) {
      this.selectedFrom = null;
    }
    this.refreshTargetsForSelection();
    this.emitHud();
    this.requestDraw();
  }

  private enterConfirmTurnPhase() {
    this.phase = 'confirmTurn';
    this.selectedFrom = null;
    this.movableSources.clear();
    this.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
    this.confirmDeadline = this.settings.autoConfirm ? performance.now() + 4000 : 0;
    this.emitHud();
    this.requestDraw();
  }

  confirmPlayerTurn() {
    if (
      this.phase !== 'confirmTurn' &&
      this.phase !== 'playerMove' &&
      this.phase !== 'animating'
    ) {
      return;
    }
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    if (this.checkGameOver()) return;
    this.startAITurnPrep();
  }

  undoLastStep() {
    if ((this.phase !== 'playerMove' && this.phase !== 'confirmTurn') || this.history.length === 0) {
      return;
    }
    soundFX.unlock();
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    const snap = this.history.pop()!;
    this.state = snap.state;
    this.diceUsed = snap.diceUsed;
    this.selectedFrom = null;
    soundFX.playPickup();
    this.beginPlayerMovePhase();
  }

  private refreshTargetsForSelection() {
    if (this.selectedFrom === null) {
      this.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
    } else {
      this.validTargets = getTargetOptionsForSource(
        this.state,
        WHITE,
        this.getRemainingDice(),
        this.selectedFrom
      );
    }
  }

  private markDieUsed(val: number) {
    for (let i = 0; i < this.dice.length; i++) {
      if (!this.diceUsed[i] && this.dice[i] === val) {
        this.diceUsed[i] = true;
        return;
      }
    }
  }

  private launchHitStone(
    hitPlayer: Player,
    fromPoint: number,
    prevBarCount: number,
    dur = 250
  ) {
    const sp = this.getCheckerPos(fromPoint, 0, 1, hitPlayer);
    const ep = this.getCheckerPos('bar', prevBarCount, prevBarCount + 1, hitPlayer);
    this.stoneAnims.push({
      player: hitPlayer,
      sx: sp.x,
      sy: sp.y,
      ex: ep.x,
      ey: ep.y,
      start: performance.now(),
      dur,
      // The player's own moves update the bar early, so hiding it there would blink
      hideAt: hitPlayer === WHITE ? 25 : undefined,
    });
    this.requestDraw();
  }

  private executePlayerMoveSequence(seq: Move[], fromDrag = false) {
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    this.phase = 'animating';
    this.selectedFrom = null;
    this.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
    this.movableSources.clear();
    this.emitHud();

    const pushUndo = () => {
      this.history.push({
        state: cloneState(this.state),
        diceUsed: this.diceUsed.slice(),
      });
    };

    if (seq.length === 1) {
      const m = seq[0];
      pushUndo();
      const cntStart = m.isEnter ? this.state.bar[WHITE] : this.state.board[m.from];
      const startPos = this.getCheckerPos(
        m.isEnter ? 'bar' : m.from,
        Math.max(0, cntStart - 1),
        cntStart,
        WHITE
      );
      const endCnt = m.isBearOff ? 0 : Math.max(0, this.state.board[m.to]);
      const endPos = this.getCheckerPos(m.isBearOff ? 'off' : m.to, endCnt, endCnt + 1, WHITE);
      const prevBlackBar = this.state.bar[BLACK];

      this.state = applySingleMove(this.state, WHITE, m);
      this.markDieUsed(m.die);

      const onLand = () => {
        soundFX.playClack(m.isHit);
        if (m.isBearOff) soundFX.playBearOff();
        if (m.isHit) this.launchHitStone(BLACK, m.to, prevBlackBar);
        this.afterPlayerStep();
      };

      if (fromDrag) {
        onLand();
      } else {
        this.stoneAnims.push({
          player: WHITE,
          sx: startPos.x,
          sy: startPos.y,
          ex: endPos.x,
          ey: endPos.y,
          start: performance.now(),
          dur: 230,
          onLand,
        });
        this.requestDraw();
      }
    } else if (seq.length === 2) {
      const [m1, m2] = seq;
      pushUndo();
      const cntStart = m1.isEnter ? this.state.bar[WHITE] : this.state.board[m1.from];
      const startPos = this.getCheckerPos(
        m1.isEnter ? 'bar' : m1.from,
        Math.max(0, cntStart - 1),
        cntStart,
        WHITE
      );
      const midCnt = Math.max(0, this.state.board[m1.to]);
      const midPos = this.getCheckerPos(m1.to, midCnt, midCnt + 1, WHITE);

      const prevBlackBar1 = this.state.bar[BLACK];
      this.state = applySingleMove(this.state, WHITE, m1);
      this.markDieUsed(m1.die);

      const endCnt = m2.isBearOff ? 0 : Math.max(0, this.state.board[m2.to]);
      const endPos = this.getCheckerPos(m2.isBearOff ? 'off' : m2.to, endCnt, endCnt + 1, WHITE);
      const prevBlackBar2 = this.state.bar[BLACK];
      this.state = applySingleMove(this.state, WHITE, m2);
      this.markDieUsed(m2.die);

      this.stoneAnims.push({
        player: WHITE,
        sx: startPos.x,
        sy: startPos.y,
        mx: midPos.x,
        my: midPos.y,
        ex: endPos.x,
        ey: endPos.y,
        start: performance.now(),
        dur: 360,
        onLand: () => {
          soundFX.playClack(m1.isHit || m2.isHit);
          if (m2.isBearOff) soundFX.playBearOff();
          if (m1.isHit) this.launchHitStone(BLACK, m1.to, prevBlackBar1);
          if (m2.isHit) this.launchHitStone(BLACK, m2.to, prevBlackBar2);
          this.afterPlayerStep();
        },
      });
      this.requestDraw();
    }
  }

  private afterPlayerStep() {
    this.emitHud();
    if (this.checkGameOver()) return;

    if (this.getRemainingDice().length === 0) {
      if (this.settings.trialConfirm) {
        this.enterConfirmTurnPhase();
      } else {
        this.schedule(() => {
          if (this.phase !== 'gameOver') this.confirmPlayerTurn();
        }, 260);
      }
    } else {
      this.beginPlayerMovePhase();
    }
  }

  // ---- Computer Turn ----
  private startAITurnPrep() {
    this.turn = BLACK;
    this.history = [];
    this.selectedFrom = null;
    this.movableSources.clear();

    // Closed out check BEFORE rolling dice
    if (!hasAnyLegalMoveForAnyRoll(this.state, BLACK)) {
      this.phase = 'animating';
      this.dice = [];
      this.diceUsed = [];
      this.emitHud();
      this.requestDraw();
      soundFX.playBlocked();
      this.callbacks.onToast('Computer cannot move — turn skipped', 1400);
      this.schedule(() => {
        if (this.phase !== 'gameOver') this.passTurnToPlayer();
      }, 1450);
      return;
    }

    // Check if Computer offers a Double
    if (
      this.settings.useCube &&
      this.cubeValue < 64 &&
      (this.cubeOwner === 0 || this.cubeOwner === BLACK)
    ) {
      if (aiShouldOfferDouble(this.state, this.settings.level)) {
        this.phase = 'doubleWait';
        this.doubleOffer = { nextValue: this.cubeValue * 2 };
        soundFX.playCube();
        this.emitHud();
        this.requestDraw();
        return;
      }
    }

    this.startAITurnRoll();
  }

  private startAITurnRoll() {
    this.phase = 'rolling';
    this.emitHud();

    const d1 = rollDieVal();
    const d2 = rollDieVal();
    this.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    this.diceUsed = this.dice.map(() => false);

    const m = this.metrics!;
    const dl = this.getDiceLayout(BLACK);
    const count = this.dice.length;
    const step = count === 4 ? dl.size * 1.15 : dl.gap;
    const startX = dl.centerX - ((count - 1) * step) / 2;

    const items: DiceAnimItem[] = this.dice.map((val, i) => ({
      val,
      owner: BLACK,
      size: dl.size * (count === 4 ? 0.9 : 1),
      sx: m.barX + m.barW / 2 - 25,
      sy: dl.cy + (i % 2 === 0 ? -50 : 50),
      ex: startX + i * step,
      ey: dl.cy,
      sa: i % 2 === 0 ? 2.1 : -2.1,
      ea: (Math.random() - 0.5) * 0.16,
      seed: i * 2 + 2,
    }));

    this.animateDiceRoll(items, -0.35, () => {
      this.beginAITurn();
    });
  }

  private beginAITurn() {
    this.phase = 'aiThink';
    this.emitHud();
    this.requestDraw();

    this.schedule(() => {
      const chosen = chooseAITurn(this.state, this.dice, this.settings.level);
      if (chosen.moves.length === 0) {
        soundFX.playBlocked();
        this.callbacks.onToast('Computer has no legal moves', 1100);
        this.lastBlackDice = this.dice.slice();
        this.schedule(() => this.passTurnToPlayer(), 1150);
        return;
      }
      const timing = AI_TIMING[this.settings.aiSpeed];
      this.playMoves(BLACK, chosen.moves, timing, () => {
        this.lastBlackDice = this.dice.slice();
        this.schedule(() => this.passTurnToPlayer(), timing.end);
      });
    }, AI_TIMING[this.settings.aiSpeed].think);
  }

  private playMoves(
    player: Player,
    moves: Move[],
    timing: TurnTiming,
    onDone: () => void,
    idx = 0
  ) {
    if (idx >= moves.length) {
      onDone();
      return;
    }

    const m = moves[idx];
    const opponent = (-player) as Player;
    const srcCnt = m.isEnter ? this.state.bar[player] : Math.abs(this.state.board[m.from]);
    const startPos = this.getCheckerPos(
      m.isEnter ? 'bar' : m.from,
      Math.max(0, srcCnt - 1),
      srcCnt,
      player
    );
    const dstCnt = m.isBearOff ? 0 : Math.max(0, this.state.board[m.to] * player);
    const endPos = this.getCheckerPos(m.isBearOff ? 'off' : m.to, dstCnt, dstCnt + 1, player);

    this.stoneAnims.push({
      player,
      sx: startPos.x,
      sy: startPos.y,
      ex: endPos.x,
      ey: endPos.y,
      start: performance.now(),
      dur: timing.move,
      hideAt: m.from,
      onLand: () => {
        const prevBar = this.state.bar[opponent];
        this.state = applySingleMove(this.state, player, m);
        this.markDieUsed(m.die);
        this.emitHud();
        soundFX.playClack(m.isHit);
        if (m.isBearOff) soundFX.playBearOff();
        if (m.isHit) this.launchHitStone(opponent, m.to, prevBar, timing.move);
        if (this.checkGameOver()) return;
        this.schedule(
          () => this.playMoves(player, moves, timing, onDone, idx + 1),
          m.isHit ? Math.max(timing.gap, timing.move) : timing.gap
        );
      },
    });
    this.requestDraw();
  }

  private passTurnToPlayer() {
    this.turn = WHITE;
    this.dice = [];
    this.diceUsed = [];

    if (!hasAnyLegalMoveForAnyRoll(this.state, WHITE)) {
      this.phase = 'animating';
      this.emitHud();
      this.requestDraw();
      soundFX.playBlocked();
      this.callbacks.onToast('You are closed out — turn skipped', 1400);
      this.schedule(() => {
        if (this.phase !== 'gameOver') this.startAITurnPrep();
      }, 1450);
      return;
    }

    this.phase = 'waitRoll';
    this.updateFinishOffer();
    this.emitHud();
    this.requestDraw();
    this.scheduleAutoRoll();
  }

  private scheduleAutoRoll() {
    if (!this.settings.autoRoll || this.finishOffer) return;
    this.schedule(() => {
      if (this.phase === 'waitRoll' && this.turn === WHITE) this.beginPlayerRoll();
    }, 260);
  }

  // ---- Auto-Finish ----
  private canAutoFinish(): boolean {
    return this.phase === 'waitRoll' && this.turn === WHITE && isNoContact(this.state);
  }

  // Offers once when the race starts, and once more if the winner becomes certain.
  private updateFinishOffer() {
    if (!this.canAutoFinish()) return;
    const decidedWinner = getDecidedWinner(this.state, WHITE);
    const level = decidedWinner ? 2 : 1;
    if (level <= this.finishOfferLevel) return;
    this.finishOfferLevel = level;
    this.finishOffer = { decidedWinner };
  }

  declineAutoFinish() {
    if (!this.finishOffer) return;
    this.finishOffer = null;
    this.emitHud();
    this.scheduleAutoRoll();
  }

  startAutoFinish() {
    if (!this.canAutoFinish()) return;
    soundFX.unlock();
    this.finishOffer = null;
    this.phase = 'autoComplete';
    this.lastBlackDice = [];
    this.playAutoFinishTurn(WHITE);
  }

  private playAutoFinishTurn(player: Player) {
    if (this.phase !== 'autoComplete') return;
    this.turn = player;
    const d1 = rollDieVal();
    const d2 = rollDieVal();
    this.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    this.diceUsed = this.dice.map(() => false);
    this.emitHud();
    this.requestDraw();
    soundFX.playDiceRoll(player === WHITE ? 0.35 : -0.35);

    const { moves } = chooseRaceTurn(this.state, player, this.dice);
    this.playMoves(player, moves, AUTO_FINISH_TIMING, () => {
      this.schedule(
        () => this.playAutoFinishTurn((-player) as Player),
        AUTO_FINISH_TIMING.end
      );
    });
  }

  private endGameByDrop(winner: Player) {
    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    this.phase = 'gameOver';
    this.winSummary = {
      winner,
      title: winner === WHITE ? 'You Win!' : 'Computer Wins',
      subtitle: `${winner === WHITE ? 'Computer' : 'You'} dropped the double · Won ${this.cubeValue}× stake`,
    };
    soundFX.playChime(winner === WHITE);
    this.emitHud();
    this.requestDraw();
  }

  private checkGameOver(): boolean {
    const winner: Player | 0 =
      this.state.off[WHITE] === 15 ? WHITE : this.state.off[BLACK] === 15 ? BLACK : 0;
    if (!winner) return false;

    this.confirmDeadline = 0;
    this.callbacks.onConfirmTick(0);
    this.phase = 'gameOver';

    const loser: Player = (-winner) as Player;
    let mult = 1;
    let winType = 'Standard Win';
    if (this.state.off[loser] === 0) {
      mult = 2;
      winType = 'Gammon!';
      let hasBack = this.state.bar[loser] > 0;
      if (!hasBack) {
        if (winner === WHITE) {
          for (let p = 1; p <= 6; p++) if (this.state.board[p] < 0) hasBack = true;
        } else {
          for (let p = 19; p <= 24; p++) if (this.state.board[p] > 0) hasBack = true;
        }
      }
      if (hasBack) {
        mult = 3;
        winType = 'Backgammon!';
      }
    }

    const totalPts = mult * this.cubeValue;
    const stakeTxt = this.settings.useCube
      ? ` · ${totalPts} pt${totalPts > 1 ? 's' : ''} (${mult}× × ${this.cubeValue} cube)`
      : '';

    this.winSummary = {
      winner,
      title: winner === WHITE ? 'You Win!' : 'Computer Wins',
      subtitle: `${winType}${stakeTxt} · Pips left — You: ${calcPips(this.state, WHITE)}, CPU: ${calcPips(this.state, BLACK)}`,
    };

    soundFX.playChime(winner === WHITE);
    this.emitHud();
    this.requestDraw();
    return true;
  }

  // ---- Pointer Input ----
  private canvasCoords(evt: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  }

  private hitTestBoard(x: number, y: number): HitResult {
    const m = this.metrics;
    if (!m) return null;

    if (
      x >= m.leftTrayX &&
      x <= m.leftTrayX + m.leftTrayW &&
      y >= m.frame &&
      y <= m.frame + m.playH
    ) {
      return { type: 'cube' };
    }

    const pocketH = m.playH * 0.455;
    if (
      x >= m.trayX &&
      x <= m.trayX + m.rightTrayW &&
      y >= m.frame + m.playH - pocketH &&
      y <= m.frame + m.playH
    ) {
      return { type: 'bearOff' };
    }

    const dl = this.getDiceLayout(WHITE);
    if (
      x >= m.rightStart &&
      x <= m.rightWallX &&
      y >= dl.cy - dl.size &&
      y <= dl.cy + dl.size
    ) {
      return { type: 'diceArea' };
    }

    if (x >= m.barX && x <= m.barX + m.barW && y >= m.frame && y <= m.frame + m.playH) {
      return { type: 'point', point: 25 };
    }

    if (y < m.frame || y > m.frame + m.playH) return null;
    const isTop = y < m.frame + m.playH * 0.5;

    if (x >= m.leftStart && x < m.leftStart + 6 * m.colW) {
      const col = Math.floor((x - m.leftStart) / m.colW);
      return { type: 'point', point: isTop ? 13 + col : 12 - col };
    }
    if (x >= m.rightStart && x < m.rightStart + 6 * m.colW) {
      const col = Math.floor((x - m.rightStart) / m.colW);
      return { type: 'point', point: isTop ? 19 + col : 6 - col };
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent) => {
    soundFX.unlock();
    if (!this.metrics) return;
    const { x, y } = this.canvasCoords(e);
    const hit = this.hitTestBoard(x, y);

    if (hit && hit.type === 'cube' && this.canPlayerDoubleNow()) {
      this.offerPlayerDouble();
      return;
    }

    if (this.phase === 'waitRoll' && this.turn === WHITE) {
      this.beginPlayerRoll();
      return;
    }

    if (this.phase !== 'playerMove') return;

    if (hit && hit.type === 'diceArea' && this.selectedFrom === null) {
      if (
        this.dice.length === 2 &&
        !this.diceUsed[0] &&
        !this.diceUsed[1] &&
        this.dice[0] !== this.dice[1]
      ) {
        [this.dice[0], this.dice[1]] = [this.dice[1], this.dice[0]];
        soundFX.playPickup();
        this.requestDraw();
        return;
      }
    }

    if (hit && hit.type === 'point' && this.movableSources.has(hit.point)) {
      this.canvas.setPointerCapture(e.pointerId);
      this.drag = {
        pointerId: e.pointerId,
        from: hit.point,
        startX: x,
        startY: y,
        curX: x,
        curY: y,
        active: false,
        wasAlreadySelected: this.selectedFrom === hit.point,
      };
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    const { x, y } = this.canvasCoords(e);
    const dist = Math.hypot(x - this.drag.startX, y - this.drag.startY);
    if (!this.drag.active && dist > 10) {
      this.drag.active = true;
      this.selectedFrom = this.drag.from;
      this.refreshTargetsForSelection();
      soundFX.playPickup();
    }
    if (this.drag.active) {
      this.drag.curX = x;
      this.drag.curY = y;
      this.requestDraw();
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.phase !== 'playerMove') {
      this.drag = null;
      return;
    }
    const { x, y } = this.canvasCoords(e);
    const hit = this.hitTestBoard(x, y);

    if (this.drag && this.drag.active) {
      this.drag = null;
      if (hit) {
        const target =
          hit.type === 'bearOff' ? 0 : hit.type === 'point' ? hit.point : null;
        if (target !== null) {
          if (this.validTargets.singleByTo.has(target)) {
            this.executePlayerMoveSequence([this.validTargets.singleByTo.get(target)!], true);
            return;
          }
          if (this.validTargets.combinedByTo.has(target)) {
            this.executePlayerMoveSequence(this.validTargets.combinedByTo.get(target)!, true);
            return;
          }
        }
      }
      soundFX.playBlocked();
      this.requestDraw();
      return;
    }

    const wasTapOnSameSelected = Boolean(this.drag && this.drag.wasAlreadySelected);
    this.drag = null;

    if (!hit) {
      this.selectedFrom = null;
      this.refreshTargetsForSelection();
      this.requestDraw();
      return;
    }

    const target = hit.type === 'bearOff' ? 0 : hit.type === 'point' ? hit.point : null;
    if (target === null) {
      this.selectedFrom = null;
      this.refreshTargetsForSelection();
      this.requestDraw();
      return;
    }

    if (this.selectedFrom !== null) {
      if (this.validTargets.singleByTo.has(target)) {
        this.executePlayerMoveSequence([this.validTargets.singleByTo.get(target)!], false);
        return;
      }
      if (this.validTargets.combinedByTo.has(target)) {
        this.executePlayerMoveSequence(this.validTargets.combinedByTo.get(target)!, false);
        return;
      }
    }

    if (this.movableSources.has(target)) {
      if (wasTapOnSameSelected) {
        this.selectedFrom = null;
      } else {
        this.selectedFrom = target;
        soundFX.playPickup();
      }
      this.refreshTargetsForSelection();
      this.requestDraw();
      return;
    }

    if (this.selectedFrom !== null) {
      this.selectedFrom = null;
      this.refreshTargetsForSelection();
      this.requestDraw();
    }
  };

  private onPointerCancel = () => {
    this.drag = null;
    this.requestDraw();
  };

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
  }

  private unbindEvents() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
  }
}
