// The game review: grades every move, explains the bad ones and finds what should have been played.
import { evaluate, gradeMove, MATE, moveAccuracy, think, winChance } from './chess-engine.js';
import { findOpening } from './chess-openings.js';
import { gameResult, legalMoves, makeMove, moveCode, moveFromCode, toSan } from './chess-rules.js';

const PIECE = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const WORTH = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const sideName = (c) => (c === 'w' ? 'White' : 'Black');
const isMate = (score) => Math.abs(score) > MATE - 200;
/** Moves until mate for a mate score. */
export const mateIn = (score) => (isMate(score) ? Math.ceil((MATE - Math.abs(score)) / 2) : null);

/** The score from White's side, and the best move there. */
export function assess(pos, ms = 1400, depth = 4) {
  const result = gameResult(pos);
  if (result) return { score: result.winner ? (result.winner === 'white' ? MATE : -MATE) : 0, code: null };
  const best = think(pos, { depth, ms }) || { score: evaluate(pos), code: null };
  return { score: pos.turn === 'w' ? best.score : -best.score, code: best.code };
}

const taken = (pos, move) => (move.enPassant ? 'P' : move.castle || move.drop ? null : pos.board[move.to]?.[1] || null);
const withArticle = (word) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);

/** The best continuation as notation: [san, san, …]. */
function bestLine(pos, firstCode, length) {
  const out = [];
  let at = pos;
  let code = firstCode;
  for (let i = 0; i < length && code; i += 1) {
    const legal = legalMoves(at);
    const move = moveFromCode(legal, code);
    if (!move) break;
    const next = makeMove(at, move);
    const result = gameResult(next);
    out.push(toSan(at, move, legal) + (result?.status === 'checkmate' ? '#' : ''));
    if (result) break;
    at = next;
    code = i + 1 < length ? think(at, { depth: 3, ms: 150 })?.code : null;
  }
  return out;
}

/** line: replayGame() output, scores: one assess() result per position, sans: the moves as written. */
export function reviewGame(line, scores, sans) {
  const { variant } = line[0].pos;
  const opening = variant === 'standard' && line[0].pos.fullmove === 1 ? findOpening(sans.map((s) => s.replace(/[+#]/g, ''))) : null;
  let endgame = Infinity;
  line.forEach(({ pos }, i) => {
    const pieces = pos.board.filter((p) => p && !'PK'.includes(p[1])).length;
    if (endgame === Infinity && pieces <= 6) endgame = i;
  });
  const moves = line.slice(1).map(({ move, pos: after }, i) => {
    const { pos } = line[i];
    const color = pos.turn;
    const mine = (s) => (color === 'w' ? s : -s);
    const chance = (s) => winChance(mine(s));
    const s0 = scores[i].score;
    const s1 = scores[i + 1].score;
    const lost = Math.max(0, chance(s0) - chance(s1));
    const played = moveCode(move);
    const legal = legalMoves(pos);
    const isBest = played === scores[i].code || lost <= 0.5;
    const phase = i < 16 && i < endgame ? 'opening' : i >= endgame ? 'endgame' : 'middle';
    const reply = scores[i + 1].code && moveFromCode(legalMoves(after), scores[i + 1].code);
    const replySan = reply ? toSan(after, reply, legalMoves(after)) : null;
    const gain = WORTH[taken(pos, move)] || 0;
    const piece = move.drop || pos.board[move.from][1];
    const lossOnSquare = reply && reply.to === move.to && taken(after, reply) ? WORTH[piece] : 0;
    const foe = sideName(after.turn);
    const mated = gameResult(after);
    let grade;
    let note;
    if (opening && i < opening.ply) {
      grade = 'book';
      note = i + 1 === opening.ply ? `Known opening move: ${opening.name}.` : 'A known opening move.';
    } else if (legal.length === 1) {
      grade = 'forced';
      note = 'The only legal move.';
    } else if (isBest) {
      grade = 'best';
      note = 'The strongest move here.';
      const settled = chance(s0) > 97 || chance(s0) < 5;
      if (mated?.winner) note = mated.status === 'checkmate' ? 'Checkmate!' : 'This wins the game.';
      else if (!settled && variant !== 'antichess' && lossOnSquare - gain >= 2 && chance(s1) >= 50) {
        grade = 'brilliant';
        note = `Gives up ${withArticle(PIECE[piece])}, and it works.`;
      } else if (!settled && !(line[i].move && move.to === line[i].move.to)) { // taking back is rarely a hard find
        const second = think(pos, { depth: 3, ms: 220, skip: scores[i].code });
        if (second && scores[i].code === played && winChance(mine(s0)) - winChance(second.score) >= 12) {
          grade = 'great';
          note = 'The only move that keeps this position good.';
        }
      }
    } else {
      grade = lost <= 2 ? 'excellent' : gradeMove(lost, false);
      if (grade === 'mistake' || grade === 'blunder') if (chance(s0) >= 80 && chance(s1) >= 45) grade = 'miss';
      note = grade === 'excellent' ? 'Almost as strong as the best move.' : 'A solid move.';
    }
    const bad = ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(grade);
    let better = null;
    if (['excellent', 'good'].includes(grade) || bad) {
      const best = moveFromCode(legal, scores[i].code || '');
      if (best) {
        better = { code: scores[i].code, line: bestLine(pos, scores[i].code, bad ? 4 : 1) };
        const prize = taken(pos, best);
        if (bad) {
          if (mine(s1) < 0 && isMate(s1)) note = `This lets ${foe} force checkmate in ${mateIn(s1)}${replySan ? `, starting with ${replySan}` : ''}.`;
          else if (mine(s0) > 0 && isMate(s0)) note = `There was a forced checkmate in ${mateIn(s0)}.`;
          else if (reply && variant !== 'antichess' && taken(after, reply) && WORTH[taken(after, reply)] >= Math.max(1, gain)) note = `This lets ${foe} take the ${PIECE[taken(after, reply)]} with ${replySan}.`;
          else if (prize && variant !== 'antichess') note = `There was ${withArticle(PIECE[prize])} to take.`;
          else if (replySan) note = `${replySan} is a strong answer for ${foe}.`;
          else note = 'This gives away part of the advantage.';
        }
      }
    }
    return { color, grade, phase, note, better, accuracy: grade === 'forced' ? null : grade === 'book' ? 100 : moveAccuracy(lost) };
  });
  const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
  const side = (c) => {
    const own = moves.filter((m) => m.color === c);
    const accuracy = (filter) => average(own.filter((m) => m.accuracy != null && filter(m)).map((m) => m.accuracy));
    const count = {};
    for (const m of own) count[m.grade] = (count[m.grade] || 0) + 1;
    return { accuracy: accuracy(() => true), opening: accuracy((m) => m.phase === 'opening'), middle: accuracy((m) => m.phase === 'middle'), endgame: accuracy((m) => m.phase === 'endgame'), count };
  };
  return { scores: scores.map((s) => s.score), moves, opening: opening?.name || null, white: side('w'), black: side('b') };
}

/** How good a move tried in "Try again" is: true when it's as good as the best one, or very nearly. */
export function judgeMove(pos, code, bestScore) {
  const move = moveFromCode(legalMoves(pos), code);
  if (!move) return false;
  const after = assess(makeMove(pos, move), 700).score;
  const chance = (s) => winChance(pos.turn === 'w' ? s : -s);
  return chance(bestScore) - chance(after) <= 2.5;
}
