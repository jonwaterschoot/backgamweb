import {
  BLACK,
  BoardState,
  EndTurnCandidate,
  Move,
  Player,
  TargetOptions,
  WHITE,
} from './types';

export function createInitialState(): BoardState {
  const board = new Int8Array(25);
  board[24] = 2;
  board[13] = 5;
  board[8] = 3;
  board[6] = 5;

  board[1] = -2;
  board[12] = -5;
  board[17] = -3;
  board[19] = -5;

  return {
    board,
    bar: { [WHITE]: 0, [BLACK]: 0 },
    off: { [WHITE]: 0, [BLACK]: 0 },
  };
}

export function cloneState(s: BoardState): BoardState {
  return {
    board: new Int8Array(s.board),
    bar: { [WHITE]: s.bar[WHITE], [BLACK]: s.bar[BLACK] },
    off: { [WHITE]: s.off[WHITE], [BLACK]: s.off[BLACK] },
  };
}

export function stateKey(s: BoardState): string {
  let str = `${s.bar[WHITE]},${s.bar[BLACK]},${s.off[WHITE]},${s.off[BLACK]}|`;
  for (let i = 1; i <= 24; i++) {
    str += `${s.board[i]},`;
  }
  return str;
}

export function calcPips(s: BoardState, player: Player): number {
  let pips = s.bar[player] * 25;
  for (let p = 1; p <= 24; p++) {
    const v = s.board[p];
    if (player === WHITE && v > 0) pips += v * p;
    else if (player === BLACK && v < 0) pips += -v * (25 - p);
  }
  return pips;
}

export function canBearOff(s: BoardState, player: Player): boolean {
  if (s.bar[player] > 0) return false;
  if (player === WHITE) {
    for (let p = 7; p <= 24; p++) if (s.board[p] > 0) return false;
    return true;
  } else {
    for (let p = 1; p <= 18; p++) if (s.board[p] < 0) return false;
    return true;
  }
}

export function getSingleMoves(s: BoardState, player: Player, die: number): Move[] {
  const moves: Move[] = [];
  const barPos = player === WHITE ? 25 : 0;

  if (s.bar[player] > 0) {
    const to = barPos - player * die;
    const opp = s.board[to];
    const canLand = player === WHITE ? opp >= -1 : opp <= 1;
    if (canLand) {
      moves.push({
        from: barPos,
        to,
        die,
        isHit: opp === -player,
        isBearOff: false,
        isEnter: true,
      });
    }
    return moves;
  }

  const bearAllowed = canBearOff(s, player);
  for (let p = 1; p <= 24; p++) {
    if (s.board[p] * player <= 0) continue;
    const to = p - player * die;

    if (to >= 1 && to <= 24) {
      const opp = s.board[to];
      if (player === WHITE ? opp >= -1 : opp <= 1) {
        moves.push({
          from: p,
          to,
          die,
          isHit: opp === -player,
          isBearOff: false,
          isEnter: false,
        });
      }
    } else if (bearAllowed) {
      if (player === WHITE) {
        if (p === die) {
          moves.push({ from: p, to: 0, die, isHit: false, isBearOff: true, isEnter: false });
        } else if (p < die) {
          let higherExists = false;
          for (let q = p + 1; q <= 6; q++) {
            if (s.board[q] > 0) {
              higherExists = true;
              break;
            }
          }
          if (!higherExists) {
            moves.push({ from: p, to: 0, die, isHit: false, isBearOff: true, isEnter: false });
          }
        }
      } else {
        const dist = 25 - p;
        if (dist === die) {
          moves.push({ from: p, to: 25, die, isHit: false, isBearOff: true, isEnter: false });
        } else if (dist < die) {
          let higherExists = false;
          for (let q = 19; q < p; q++) {
            if (s.board[q] < 0) {
              higherExists = true;
              break;
            }
          }
          if (!higherExists) {
            moves.push({ from: p, to: 25, die, isHit: false, isBearOff: true, isEnter: false });
          }
        }
      }
    }
  }
  return moves;
}

export function applySingleMove(s: BoardState, player: Player, move: Move): BoardState {
  const ns = cloneState(s);
  if (move.isEnter) {
    ns.bar[player]--;
  } else {
    ns.board[move.from] -= player;
  }

  if (move.isBearOff) {
    ns.off[player]++;
  } else {
    if (move.isHit) {
      ns.board[move.to] = 0;
      ns.bar[(-player) as Player]++;
    }
    ns.board[move.to] += player;
  }
  return ns;
}

export function getMaxPlayableDepth(s: BoardState, player: Player, dicePool: number[]): number {
  if (dicePool.length === 0) return 0;
  if (dicePool.length === 1) {
    return getSingleMoves(s, player, dicePool[0]).length > 0 ? 1 : 0;
  }

  const allSame = dicePool.every((d) => d === dicePool[0]);
  if (allSame) {
    let frontier = new Map<string, BoardState>();
    frontier.set(stateKey(s), s);
    let depth = 0;
    for (let step = 0; step < dicePool.length; step++) {
      const next = new Map<string, BoardState>();
      for (const st of frontier.values()) {
        const mvs = getSingleMoves(st, player, dicePool[0]);
        for (let i = 0; i < mvs.length; i++) {
          const ns = applySingleMove(st, player, mvs[i]);
          const k = stateKey(ns);
          if (!next.has(k)) next.set(k, ns);
        }
      }
      if (next.size === 0) break;
      depth++;
      frontier = next;
    }
    return depth;
  }

  let maxD = 0;
  for (let idx = 0; idx < 2; idx++) {
    const dA = dicePool[idx];
    const dB = dicePool[1 - idx];
    const mvsA = getSingleMoves(s, player, dA);
    if (mvsA.length > 0) {
      if (maxD < 1) maxD = 1;
      for (let i = 0; i < mvsA.length; i++) {
        const ns = applySingleMove(s, player, mvsA[i]);
        if (getSingleMoves(ns, player, dB).length > 0) return 2;
      }
    }
  }
  return maxD;
}

export function getValidFirstMoves(s: BoardState, player: Player, dicePool: number[]): Move[] {
  if (dicePool.length === 0) return [];
  const globalMax = getMaxPlayableDepth(s, player, dicePool);
  if (globalMax === 0) return [];

  const distinctDice = [...new Set(dicePool)];
  const candidates: Move[] = [];

  for (const die of distinctDice) {
    const rem = dicePool.slice();
    rem.splice(rem.indexOf(die), 1);
    const mvs = getSingleMoves(s, player, die);
    for (const m of mvs) {
      const ns = applySingleMove(s, player, m);
      const remMax = getMaxPlayableDepth(ns, player, rem);
      if (1 + remMax === globalMax) candidates.push(m);
    }
  }

  if (dicePool.length === 2 && distinctDice.length === 2 && globalMax === 1) {
    const hi = Math.max(distinctDice[0], distinctDice[1]);
    const hiMoves = candidates.filter((m) => m.die === hi);
    if (hiMoves.length > 0) return hiMoves;
  }
  return candidates;
}

export function getTargetOptionsForSource(
  s: BoardState,
  player: Player,
  dicePool: number[],
  from: number
): TargetOptions {
  const validFirst = getValidFirstMoves(s, player, dicePool).filter((m) => m.from === from);
  const singleByTo = new Map<number, Move>();
  const combinedByTo = new Map<number, [Move, Move]>();

  for (const m1 of validFirst) {
    if (!singleByTo.has(m1.to)) singleByTo.set(m1.to, m1);
    if (!m1.isBearOff && dicePool.length >= 2) {
      const ns = applySingleMove(s, player, m1);
      const rem = dicePool.slice();
      rem.splice(rem.indexOf(m1.die), 1);
      const validSecond = getValidFirstMoves(ns, player, rem).filter((m2) => m2.from === m1.to);
      for (const m2 of validSecond) {
        if (!singleByTo.has(m2.to)) {
          const existing = combinedByTo.get(m2.to);
          if (!existing || (existing[0].isHit && !m1.isHit)) {
            combinedByTo.set(m2.to, [m1, m2]);
          }
        }
      }
    }
  }
  return { singleByTo, combinedByTo };
}

export function getUniqueEndTurns(
  s: BoardState,
  player: Player,
  dicePool: number[]
): EndTurnCandidate[] {
  if (dicePool.length === 0) return [{ state: s, moves: [] }];
  const allSame = dicePool.every((d) => d === dicePool[0]);

  if (allSame) {
    let frontier: EndTurnCandidate[] = [{ state: s, moves: [] }];
    for (let step = 0; step < dicePool.length; step++) {
      const nextMap = new Map<string, EndTurnCandidate>();
      for (const node of frontier) {
        const mvs = getSingleMoves(node.state, player, dicePool[0]);
        for (let i = 0; i < mvs.length; i++) {
          const m = mvs[i];
          const ns = applySingleMove(node.state, player, m);
          const k = stateKey(ns);
          if (!nextMap.has(k)) {
            nextMap.set(k, { state: ns, moves: node.moves.concat(m) });
          }
        }
      }
      if (nextMap.size === 0) break;
      frontier = Array.from(nextMap.values());
    }
    return frontier;
  }

  const len2 = new Map<string, EndTurnCandidate>();
  const len1 = new Map<string, EndTurnCandidate>();
  for (let idx = 0; idx < 2; idx++) {
    const dA = dicePool[idx];
    const dB = dicePool[1 - idx];
    const mvsA = getSingleMoves(s, player, dA);
    for (let i = 0; i < mvsA.length; i++) {
      const mA = mvsA[i];
      const s1 = applySingleMove(s, player, mA);
      const mvsB = getSingleMoves(s1, player, dB);
      if (mvsB.length > 0) {
        for (let j = 0; j < mvsB.length; j++) {
          const mB = mvsB[j];
          const s2 = applySingleMove(s1, player, mB);
          const k = stateKey(s2);
          if (!len2.has(k)) len2.set(k, { state: s2, moves: [mA, mB] });
        }
      } else if (len2.size === 0) {
        const k = stateKey(s1);
        if (!len1.has(k)) len1.set(k, { state: s1, moves: [mA] });
      }
    }
  }

  if (len2.size > 0) return Array.from(len2.values());
  if (len1.size === 0) return [{ state: s, moves: [] }];

  const all1 = Array.from(len1.values());
  const hi = Math.max(dicePool[0], dicePool[1]);
  const hiOnly = all1.filter((t) => t.moves[0].die === hi);
  return hiOnly.length > 0 ? hiOnly : all1;
}

export function hasAnyLegalMoveForAnyRoll(s: BoardState, player: Player): boolean {
  for (let d = 1; d <= 6; d++) {
    if (getSingleMoves(s, player, d).length > 0) return true;
  }
  return false;
}

// ---- Deterministic Auto-Complete Detection ----
export function isNoContact(s: BoardState): boolean {
  if (s.bar[WHITE] > 0 || s.bar[BLACK] > 0) return false;
  let maxWhite = 0;
  let minBlack = 25;
  for (let p = 1; p <= 24; p++) {
    if (s.board[p] > 0 && p > maxWhite) maxWhite = p;
    if (s.board[p] < 0 && p < minBlack) minBlack = p;
  }
  return maxWhite < minBlack;
}

function bestCaseTurns(s: BoardState, player: Player): number {
  const remStones = 15 - s.off[player];
  if (remStones <= 0) return 0;
  const pips = calcPips(s, player);
  return Math.max(Math.ceil(remStones / 4), Math.ceil(pips / 24));
}

function worstCaseTurns(s: BoardState, player: Player): number {
  let cur = cloneState(s);
  let turns = 0;
  while (cur.off[player] < 15 && turns < 30) {
    const ends = getUniqueEndTurns(cur, player, [2, 1]);
    let best = ends[0];
    let bestScore = -Infinity;
    for (const e of ends) {
      const sc = e.state.off[player] * 100 - calcPips(e.state, player);
      if (sc > bestScore) {
        bestScore = sc;
        best = e;
      }
    }
    cur = best.state;
    turns++;
  }
  return turns;
}

function bestCaseTurnsToFirstOff(s: BoardState, player: Player): number {
  if (s.off[player] > 0) return 0;
  if (canBearOff(s, player)) return 1;
  let maxDist = 0;
  for (let p = 1; p <= 24; p++) {
    if (player === WHITE && s.board[p] > 0 && p > 6) {
      if (p - 6 > maxDist) maxDist = p - 6;
    } else if (player === BLACK && s.board[p] < 0 && p < 19) {
      if (19 - p > maxDist) maxDist = 19 - p;
    }
  }
  return Math.max(1, Math.ceil(maxDist / 24));
}

export function getGuaranteedAutoWinner(s: BoardState): Player | 0 {
  if (!isNoContact(s)) return 0;

  const wWorst = worstCaseTurns(s, WHITE);
  const bBest = bestCaseTurns(s, BLACK);
  if (
    wWorst + 1 <= bBest &&
    (s.off[BLACK] > 0 || wWorst + 1 <= bestCaseTurnsToFirstOff(s, BLACK))
  ) {
    return WHITE;
  }

  const bWorst = worstCaseTurns(s, BLACK);
  const wBest = bestCaseTurns(s, WHITE);
  if (
    bWorst + 1 <= wBest &&
    (s.off[WHITE] > 0 || bWorst + 1 <= bestCaseTurnsToFirstOff(s, WHITE))
  ) {
    return BLACK;
  }

  return 0;
}
