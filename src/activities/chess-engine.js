// The computer player: a small alpha-beta search over chess-rules.js, so it plays every game mode.
import { gameResult, inCheck, legalMoves, makeMove, moveCode } from './chess-rules.js';
import { BOT_LEVELS } from './chess-options.js';

const VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
export const MATE = 100_000;
const STOP = Symbol('out of time');

// Pawn placement from White's side (row 0 = rank 8).
const PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const centre = (i) => 3.5 - Math.max(Math.abs((i >> 3) - 3.5), Math.abs((i & 7) - 3.5));
function placement(type, i, endgame, variant) {
  const row = i >> 3;
  const file = i & 7;
  switch (type) {
    case 'P': return PAWN[i];
    case 'N': return centre(i) * 14 - 25;
    case 'B': return centre(i) * 7 - (row === 7 ? 16 : 8);
    case 'R': return row === 1 ? 15 : row === 7 && (file === 3 || file === 4) ? 6 : 0;
    case 'Q': return centre(i) * 3 - 4;
    default:
      if (variant === 'koth') return centre(i) * 45;
      if (endgame) return centre(i) * 14 - 20;
      if (row < 7) return -20 * (7 - row);
      return [20, 30, 30, -5, 0, -5, 30, 20][file];
  }
}

/** Score in hundredths of a pawn for the side to move. */
export function evaluate(pos) {
  const { board, variant } = pos;
  let heavy = 0;
  let score = 0; // White's side
  for (const p of board) if (p && p[1] !== 'P') heavy += VALUE[p[1]];
  const endgame = heavy < 2600;
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p) continue;
    const white = p[0] === 'w';
    let s;
    if (variant === 'antichess') s = p[1] === 'P' ? -100 : -130;
    else if (variant === 'horde' && white) s = VALUE[p[1]] + (7 - (i >> 3)) * 6;
    else s = VALUE[p[1]] + placement(p[1], white ? i : i ^ 56, endgame, variant);
    score += white ? s : -s;
  }
  if (pos.pockets) for (const t of Object.keys(pos.pockets.w)) score += (pos.pockets.w[t] - pos.pockets.b[t]) * VALUE[t] * 1.1;
  if (pos.checks) score += ([0, 120, 450][pos.checks.w] || 0) - ([0, 120, 450][pos.checks.b] || 0);
  score = pos.turn === 'w' ? score : -score;
  if (variant === 'atomic' && inCheck(pos)) score -= 60;
  return Math.round(score);
}

const orderScore = (pos, m) => (m.capture ? 1000 + (VALUE[pos.board[m.to]?.[1]] || 100) * 10 - VALUE[pos.board[m.from][1]] : 0)
  + (m.promotion === 'q' ? 9000 : 0) + (m.castle ? 50 : 0);
const ordered = (pos, moves) => moves.map((m) => [orderScore(pos, m), m]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);

function resultScore(pos, legal, ply) {
  const result = gameResult(pos, legal);
  if (!result) return null;
  if (!result.winner) return 0;
  return result.winner[0] === pos.turn ? MATE - ply : -MATE + ply;
}

function tick(clock) {
  clock.nodes += 1;
  if (clock.nodes % 64 === 0 && performance.now() > clock.end) throw STOP;
}

/** Plays out captures so the search never stops in the middle of an exchange. */
function quiet(pos, alpha, beta, ply, left, clock) {
  tick(clock);
  const legal = legalMoves(pos);
  const done = resultScore(pos, legal, ply);
  if (done != null) return done;
  let best = evaluate(pos);
  if (left <= 0 || pos.variant === 'antichess' || best >= beta) return best;
  let floor = Math.max(alpha, best);
  for (const m of ordered(pos, legal.filter((x) => x.capture || x.promotion === 'q'))) {
    const score = -quiet(makeMove(pos, m), -beta, -floor, ply + 1, left - 1, clock);
    if (score > best) best = score;
    if (score > floor) floor = score;
    if (floor >= beta) break;
  }
  return best;
}

function search(pos, depth, alpha, beta, ply, clock) {
  if (depth <= 0) return quiet(pos, alpha, beta, ply, 4, clock);
  tick(clock);
  const legal = legalMoves(pos);
  const done = resultScore(pos, legal, ply);
  if (done != null) return done;
  let best = -Infinity;
  let floor = alpha;
  for (const m of ordered(pos, legal)) {
    const score = -search(makeMove(pos, m), depth - 1, -beta, -floor, ply + 1, clock);
    if (score > best) best = score;
    if (score > floor) floor = score;
    if (floor >= beta) break;
  }
  return best;
}

/**
 * Looks deeper and deeper until the time or depth is used up.
 * Returns { move, code, score, depth }, the score for the side to move, or null when the game is over.
 * `noise` makes the choice between similar moves random; `avoid` is a Set of move codes to dislike, `skip` one to leave out.
 */
export function think(pos, { depth = 3, ms = 1000, noise = 0, random = Math.random, avoid = null, skip = null } = {}) {
  const legal = legalMoves(pos).filter((m) => !skip || moveCode(m) !== skip);
  if (!legal.length || gameResult(pos, legal)) return null;
  const clock = { nodes: 0, end: performance.now() + ms };
  const nudge = new Map(legal.map((m) => [m, (noise ? (random() - 0.5) * 2 * noise : 0) - (avoid?.has(moveCode(m)) ? 40 : 0)]));
  const slack = 2 * noise + 40; // keeps scores exact for every move the nudge could still put in front
  let order = ordered(pos, legal);
  let best = { move: order[0], score: evaluate(pos), depth: 0 };
  for (let d = 1; d <= depth; d += 1) {
    let current = null;
    let ranked = -Infinity;
    try {
      for (const m of order) {
        const score = -search(makeMove(pos, m), d - 1, -Infinity, -(ranked - slack), 1, clock);
        const rank = score + nudge.get(m);
        if (rank > ranked) { ranked = rank; current = { move: m, score, depth: d }; }
      }
    } catch (error) {
      if (error !== STOP) throw error;
      // The previous best move is searched first, so what this round found so far is at least as good.
      if (current && best.depth) best = current;
      break;
    }
    best = current;
    if (Math.abs(best.score) > MATE - 100) break;
    order = [best.move, ...order.filter((m) => m !== best.move)];
  }
  return { ...best, code: moveCode(best.move) };
}

export function botMove(pos, levelId, { random = Math.random, avoid = null, ms = Infinity } = {}) {
  const level = BOT_LEVELS.find((l) => l.id === levelId) || BOT_LEVELS[2];
  const legal = legalMoves(pos);
  if (!legal.length) return null;
  if (random() < level.slip) {
    const move = legal[Math.floor(random() * legal.length)];
    return { move, code: moveCode(move) };
  }
  return think(pos, { ...level, ms: Math.min(level.ms, Math.max(40, ms || 0)), random, avoid });
}

/** 0-100: how likely White is to win at this score (hundredths of a pawn, White's side). */
export const winChance = (score) => 100 / (1 + Math.exp(-0.0037 * Math.max(-1500, Math.min(1500, score))));

/** Sorts a move by how much winning chance it gave away. */
export function gradeMove(lost, wasBest) {
  if (wasBest || lost <= 0.5) return 'best';
  if (lost <= 5) return 'good';
  if (lost <= 10) return 'inaccuracy';
  if (lost <= 20) return 'mistake';
  return 'blunder';
}
export const moveAccuracy = (lost) => Math.max(0, Math.min(100, 103.17 * Math.exp(-0.0435 * Math.max(0, lost)) - 3.17));
