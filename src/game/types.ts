export const WHITE = 1 as const;  // Human: moves 24 -> 1, bar=25, off=0, home=1..6
export const BLACK = -1 as const; // CPU:   moves 1 -> 24, bar=0,  off=25, home=19..24

export type Player = typeof WHITE | typeof BLACK;
export type CubeOwner = 0 | Player;
export type Difficulty = 'easy' | 'medium' | 'hard';

export type AiSpeed = 'slow' | 'normal' | 'fast';

export const AUTO_FINISH_MAX_SPEED = 8;

export type GamePhase =
  | 'opening'
  | 'waitRoll'
  | 'rolling'
  | 'playerMove'
  | 'confirmTurn'
  | 'aiThink'
  | 'animating'
  | 'autoComplete'
  | 'doubleWait'
  | 'gameOver';

export interface BoardState {
  board: Int8Array; // index 1..24 (>0 WHITE, <0 BLACK)
  bar: Record<Player, number>;
  off: Record<Player, number>;
}

export interface Move {
  from: number; // 1..24, or 25 for WHITE bar, or 0 for BLACK bar
  to: number;   // 1..24, or 0 for WHITE bear-off, or 25 for BLACK bear-off
  die: number;
  isHit: boolean;
  isBearOff: boolean;
  isEnter: boolean;
}

export interface TargetOptions {
  singleByTo: Map<number, Move>;
  combinedByTo: Map<number, [Move, Move]>;
}

export interface EndTurnCandidate {
  state: BoardState;
  moves: Move[];
}

export interface GameSettings {
  level: Difficulty;
  aiSpeed: AiSpeed;
  autoFinishSpeed: number; // 1..AUTO_FINISH_MAX_SPEED, 1 = the computer's Normal tempo
  useCube: boolean;
  trialConfirm: boolean;
  autoConfirm: boolean;
  autoRoll: boolean;
  showPips: boolean;
  soundEnabled: boolean;
  volume: number; // 0..1
}

export interface HudSnapshot {
  turn: Player;
  phase: GamePhase;
  whitePips: number;
  blackPips: number;
  cubeValue: number;
  cubeOwner: CubeOwner;
  canUndo: boolean;
  canDouble: boolean;
  confirmRemainingMs: number;
  winSummary: {
    title: string;
    subtitle: string;
    winner: Player;
  } | null;
  doubleOffer: {
    nextValue: number;
  } | null;
  canAutoFinish: boolean;
  finishOffer: {
    decidedWinner: Player | 0; // 0 = race still open
  } | null;
}
