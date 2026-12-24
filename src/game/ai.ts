import { calcPips, getUniqueEndTurns } from './engine';
import { BLACK, BoardState, Difficulty, EndTurnCandidate, WHITE } from './types';

interface DiceOutcome {
  dice: number[];
  weight: number;
}

const ALL_DICE_ROLLS: DiceOutcome[] = [];
for (let a = 1; a <= 6; a++) {
  for (let b = a; b <= 6; b++) {
    ALL_DICE_ROLLS.push({
      dice: a === b ? [a, a, a, a] : [a, b],
      weight: a === b ? 1 : 2,
    });
  }
}

function estimateWhiteHitRolls(s: BoardState, pos: number): number {
  let directMask = 0;
  const b = s.board;

  for (let d = 1; d <= 6; d++) {
    const src = pos + d;
    if (src <= 24 && b[src] > 0) directMask |= 1 << d;
    else if (src === 25 && s.bar[WHITE] > 0) directMask |= 1 << d;
  }

  let hitWays = 0;
  for (let d1 = 1; d1 <= 6; d1++) {
    for (let d2 = d1; d2 <= 6; d2++) {
      const w = d1 === d2 ? 1 : 2;
      let hits = Boolean((directMask & (1 << d1)) || (directMask & (1 << d2)));
      if (!hits && s.bar[WHITE] === 0) {
        if (d1 !== d2) {
          const src = pos + d1 + d2;
          if (src <= 24 && b[src] > 0 && (b[pos + d1] >= -1 || b[pos + d2] >= -1)) {
            hits = true;
          }
        } else {
          for (let k = 2; k <= 4; k++) {
            const src = pos + k * d1;
            if (src <= 24 && b[src] > 0) {
              let clear = true;
              for (let step = 1; step < k; step++) {
                if (b[pos + step * d1] < -1) {
                  clear = false;
                  break;
                }
              }
              if (clear) {
                hits = true;
                break;
              }
            }
          }
        }
      }
      if (hits) hitWays += w;
    }
  }
  return hitWays;
}

export function evaluateBoardForBlack(s: BoardState, simple = false): number {
  if (s.off[BLACK] === 15) return 100000;
  if (s.off[WHITE] === 15) return -100000;

  const b = s.board;
  const whitePip = calcPips(s, WHITE);
  const blackPip = calcPips(s, BLACK);

  if (simple) {
    let score = (whitePip - blackPip) * 0.45 + (s.off[BLACK] - s.off[WHITE]) * 9;
    score += s.bar[WHITE] * 12 - s.bar[BLACK] * 12;
    for (let p = 1; p <= 24; p++) {
      if (b[p] === -1) score -= 4.5;
      else if (b[p] <= -2) score += p >= 19 ? 4 : 2;
    }
    return score;
  }

  let minBlack = s.bar[BLACK] > 0 ? 0 : 25;
  let maxWhite = s.bar[WHITE] > 0 ? 25 : 0;
  for (let p = 1; p <= 24; p++) {
    if (b[p] < 0 && p < minBlack) minBlack = p;
    if (b[p] > 0 && p > maxWhite) maxWhite = p;
  }
  const inContact = minBlack < maxWhite;

  if (!inContact) {
    const score = (whitePip - blackPip) * 1.15 + (s.off[BLACK] - s.off[WHITE]) * 6.5;
    let gaps = 0;
    let heavyLow = 0;
    for (let p = 19; p <= 24; p++) {
      const cnt = b[p] < 0 ? -b[p] : 0;
      if (cnt === 0 && p >= 21) gaps++;
      if (cnt > 3 && p >= 22) heavyLow += cnt - 3;
    }
    return score - gaps * 1.2 - heavyLow * 1.1;
  }

  let homeBlack = 0;
  let homeWhite = 0;
  for (let p = 19; p <= 24; p++) if (b[p] <= -2) homeBlack++;
  for (let p = 1; p <= 6; p++) if (b[p] >= 2) homeWhite++;

  let score = (whitePip - blackPip) * 0.42 + (s.off[BLACK] - s.off[WHITE]) * 10;
  score += s.bar[WHITE] * (11 + homeBlack * 2.4);
  score -= s.bar[BLACK] * (12 + homeWhite * 2.4);

  let consecutive = 0;
  let bestPrime = 0;
  for (let p = 1; p <= 24; p++) {
    const v = b[p];
    if (v <= -2) {
      consecutive++;
      if (consecutive > bestPrime) bestPrime = consecutive;
      let pts = 2.6;
      if (p >= 19 && p <= 23) pts = 5.4;
      else if (p === 24) pts = 3.6;
      else if (p === 18 || p === 17) pts = 4.4;
      else if (p >= 2 && p <= 5) pts = 6.2;
      else if (p === 1) pts = 3.0;
      score += pts;

      const cnt = -v;
      if (cnt > 4 && p >= 7 && p <= 18) score -= (cnt - 4) * 1.8;
    } else {
      consecutive = 0;
      if (v === -1) {
        if (p < maxWhite) {
          const hits = estimateWhiteHitRolls(s, p);
          score -= (hits / 36) * (4 + p * 0.55 + homeWhite * 1.6);
        } else {
          score -= 0.4;
        }
      }
    }
  }

  if (bestPrime >= 3) {
    score += [0, 0, 0, 7, 17, 34, 58][Math.min(6, bestPrime)];
  }

  let trappedBack = 0;
  for (let p = 1; p <= 6; p++) {
    if (b[p] < 0) trappedBack += -b[p];
  }
  if (trappedBack > 2) score -= (trappedBack - 2) * 2.2;

  return score;
}

export function chooseAITurn(
  s: BoardState,
  dicePool: number[],
  level: Difficulty
): EndTurnCandidate {
  const candidates = getUniqueEndTurns(s, BLACK, dicePool);
  if (candidates.length === 0) return { state: s, moves: [] };
  if (candidates.length === 1) return candidates[0];

  if (level === 'easy') {
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const c of candidates) {
      const sc = evaluateBoardForBlack(c.state, true) + (Math.random() - 0.5) * 28;
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    return best;
  }

  if (level === 'medium') {
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const c of candidates) {
      const sc = evaluateBoardForBlack(c.state, false) + (Math.random() - 0.5) * 6;
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    return best;
  }

  // Hard: top-5 static candidates with 1-ply expectimax across all 21 weighted reply dice
  const scored = candidates.map((c) => ({
    cand: c,
    stat: evaluateBoardForBlack(c.state, false),
  }));
  scored.sort((a, b) => b.stat - a.stat);
  const topK = scored.slice(0, Math.min(5, scored.length));
  if (topK[0].cand.state.off[BLACK] === 15) return topK[0].cand;

  let best = topK[0].cand;
  let bestExpected = -Infinity;

  for (const item of topK) {
    let total = 0;
    for (let r = 0; r < ALL_DICE_ROLLS.length; r++) {
      const roll = ALL_DICE_ROLLS[r];
      const replies = getUniqueEndTurns(item.cand.state, WHITE, roll.dice);
      let worstForBlack = Infinity;
      for (let j = 0; j < replies.length; j++) {
        const sc = evaluateBoardForBlack(replies[j].state, false);
        if (sc < worstForBlack) worstForBlack = sc;
      }
      total += roll.weight * worstForBlack;
    }
    const expected = total / 36;
    if (expected > bestExpected) {
      bestExpected = expected;
      best = item.cand;
    }
  }
  return best;
}

export function aiShouldAcceptDouble(s: BoardState, level: Difficulty): boolean {
  const sc = evaluateBoardForBlack(s, false);
  const threshold = level === 'easy' ? -36 : level === 'medium' ? -25 : -21;
  return sc > threshold;
}

// Chance per turn that the computer offers when its score allows a double.
// Rolled again every turn, so a lasting lead still leads to an offer.
const DOUBLE_OFFER_CHANCE: Record<Difficulty, number> = {
  easy: 0.5,
  medium: 0.35,
  hard: 1,
};

export function aiShouldOfferDouble(s: BoardState, level: Difficulty): boolean {
  if (Math.random() >= DOUBLE_OFFER_CHANCE[level]) return false;
  const sc = evaluateBoardForBlack(s, false);
  const minOffer = level === 'hard' ? 14 : 18;
  const maxOffer = 34;
  return sc >= minOffer && sc <= maxOffer;
}
