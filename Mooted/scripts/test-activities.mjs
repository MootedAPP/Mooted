// Verifies the Mooted activity engines (chess + wordguess) in src/activities/games.js.
// Run: node scripts/test-activities.mjs
import assert from 'node:assert/strict';
import { GAMES, gameList, chessStateFromFen, scoreGuess, __setNow, TIME_CONTROLS, premoveTargets } from '../src/activities/games.js';
import { ANSWERS, VALID } from '../src/activities/word-list.js';
import { createVoiceActivityStore, MAX_VOICE_ACTIVITIES } from '../src/activities/voice-activity-store.js';
import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { CHESS_VARIANTS, HORDE_FEN, legalMoves, makeMove, moveCode, parseFen, sqIndex, startFenFor } from '../src/activities/chess-rules.js';
import { botMove, think } from '../src/activities/chess-engine.js';
import { createChessRatings } from '../src/chess-ratings.js';
import { createChessGames } from '../src/chess-games.js';
import { createChessOnline } from '../src/chess-online.js';
import { assess, reviewGame } from '../src/activities/chess-review.js';
import { replayGame } from '../src/activities/chess-rules.js';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

const chess = GAMES.chess;
const wordguess = GAMES.wordguess;
const W = 1;
const B = 2;

function newChessGame() {
  let s = chess.createState({ hostId: W, random: Math.random });
  s = chess.applyAction(s, B, { type: 'join' });
  return s;
}
function play(state, moves) {
  let s = state;
  for (const mv of moves) {
    const userId = s.turn === 'w' ? s.white : s.black;
    const [from, to, promotion] = [mv.slice(0, 2), mv.slice(2, 4), mv[4]];
    s = chess.applyAction(s, userId, { type: 'move', from, to, ...(promotion ? { promotion } : {}) });
  }
  return s;
}
const pieceAt = (pub, sq) => pub.board[8 - Number(sq[1])]['abcdefgh'.indexOf(sq[0])];

test('registry shape', () => {
  assert.deepEqual(gameList.map((g) => g.id), ['chess', 'wordguess']);
  assert.equal(GAMES.chess.name, 'Mooted Chess');
  assert.equal(GAMES.wordguess.name, 'Mooted WordGuess');
  assert.equal(GAMES.wordguess.id, 'wordguess');
  for (const g of gameList) assert.ok(!/wordle/i.test(`${g.name} ${g.description}`), 'no other game’s name in user-facing text');
  for (const g of gameList) {
    for (const k of ['createState', 'applyAction', 'publicState', 'summary']) assert.equal(typeof g[k], 'function');
    assert.equal(typeof g.description, 'string');
  }
});

test('word lists', () => {
  assert.ok(ANSWERS.length >= 800, `ANSWERS has ${ANSWERS.length}`);
  assert.ok(VALID.length >= 2500, `VALID has ${VALID.length}`);
  const all = [...ANSWERS, ...VALID];
  assert.equal(new Set(all).size, all.length, 'duplicates across lists');
  assert.ok(all.every((w) => /^[a-z]{5}$/.test(w)));
});

test('seating: join, host cannot take both seats, waiting before join', () => {
  const s0 = chess.createState({ hostId: W, random: Math.random });
  assert.equal(s0.status, 'waiting');
  assert.throws(() => chess.applyAction(s0, W, { type: 'join' }), /already/);
  assert.throws(() => chess.applyAction(s0, W, { type: 'move', from: 'e2', to: 'e4' }), /Waiting/);
  const s1 = chess.applyAction(s0, B, { type: 'join' });
  assert.equal(s1.status, 'playing');
  assert.equal(s0.black, null, 'input state must not be mutated');
  assert.throws(() => chess.applyAction(s1, 3, { type: 'join' }), /taken/);
  assert.equal(chess.summary(s1), 'White to move');
});

test("fool's mate is checkmate", () => {
  const s = play(newChessGame(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.equal(s.status, 'checkmate');
  assert.equal(s.winner, 'black');
  assert.equal(s.check, true);
  assert.equal(s.moves.at(-1), 'Qh4#');
  assert.equal(chess.summary(s), 'Checkmate — Black wins');
  assert.throws(() => play(s, ['a2a3']), /over/);
});

test('stalemate (FEN and Loyd 10-move game)', () => {
  // Black king h8, white queen g6 after Qg6 — black to move, no legal moves, not in check.
  const s = chessStateFromFen('7k/8/6Q1/8/8/8/8/6K1 b - - 0 1');
  assert.equal(s.status, 'stalemate');
  const moved = chess.applyAction(chessStateFromFen('7k/8/8/6Q1/8/8/8/6K1 w - - 0 1'), W, { type: 'move', from: 'g5', to: 'g6' });
  assert.equal(moved.status, 'stalemate');
  assert.equal(moved.winner, null);
  assert.equal(moved.check, false);
  const loyd = play(newChessGame(), ['e2e3', 'a7a5', 'd1h5', 'a8a6', 'h5a5', 'h7h5', 'h2h4', 'a6h6', 'a5c7', 'f7f6',
    'c7d7', 'e8f7', 'd7b7', 'd8d3', 'b7b8', 'd3h7', 'b8c8', 'f7g6', 'c8e6']);
  assert.equal(loyd.status, 'stalemate');
});

test('castling allowed, and blocked through / out of / into check', () => {
  const base = '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1';
  const ok = chess.applyAction(chessStateFromFen(base), W, { type: 'move', from: 'e1', to: 'g1' });
  const pub = chess.publicState(ok, W);
  assert.equal(pieceAt(pub, 'g1'), 'wK');
  assert.equal(pieceAt(pub, 'f1'), 'wR');
  assert.equal(ok.moves[0], 'O-O');
  const q = chess.applyAction(chessStateFromFen(base), W, { type: 'move', from: 'e1', to: 'c1' });
  assert.equal(pieceAt(chess.publicState(q, W), 'd1'), 'wR');
  // Rook on f8 attacks f1: cannot castle king-side through check; queen-side still fine.
  const through = chessStateFromFen('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  assert.throws(() => chess.applyAction(through, W, { type: 'move', from: 'e1', to: 'g1' }), Error);
  assert.ok(!chess.publicState(through, W).legalMoves.e1.includes('g1'));
  assert.ok(chess.publicState(through, W).legalMoves.e1.includes('c1'));
  // Into check (g1 attacked).
  assert.throws(() => chess.applyAction(chessStateFromFen('4k1r1/8/8/8/8/8/8/R3K2R w KQ - 0 1'), W, { type: 'move', from: 'e1', to: 'g1' }), Error);
  // Out of check.
  assert.throws(() => chess.applyAction(chessStateFromFen('4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1'), W, { type: 'move', from: 'e1', to: 'g1' }), Error);
  // b1 attacked does NOT prevent queen-side castling (king does not pass b1).
  const b1 = chess.applyAction(chessStateFromFen('1r2k3/8/8/8/8/8/8/R3K2R w KQ - 0 1'), W, { type: 'move', from: 'e1', to: 'c1' });
  assert.equal(pieceAt(chess.publicState(b1, W), 'c1'), 'wK');
  // Rights lost after the king moves.
  let s = chessStateFromFen('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  s = chess.applyAction(s, W, { type: 'move', from: 'e1', to: 'f1' });
  s = chess.applyAction(s, B, { type: 'move', from: 'e8', to: 'd8' });
  s = chess.applyAction(s, W, { type: 'move', from: 'f1', to: 'e1' });
  s = chess.applyAction(s, B, { type: 'move', from: 'd8', to: 'e8' });
  assert.throws(() => chess.applyAction(s, W, { type: 'move', from: 'e1', to: 'g1' }), Error);
  // Rights lost when the rook is captured.
  let c = chessStateFromFen('4k3/8/8/8/8/8/6b1/R3K2R b KQ - 0 1');
  c = chess.applyAction(c, B, { type: 'move', from: 'g2', to: 'h1' });
  assert.equal(c.castling, 'Q');
});

test('en passant only immediately after the double step', () => {
  let s = play(newChessGame(), ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  const ep = chess.applyAction(s, W, { type: 'move', from: 'e5', to: 'd6' });
  const pub = chess.publicState(ep, W);
  assert.equal(pieceAt(pub, 'd6'), 'wP');
  assert.equal(pieceAt(pub, 'd5'), null, 'captured pawn removed');
  assert.equal(ep.moves.at(-1), 'exd6');
  // Delay one move: no longer allowed.
  s = play(s, ['h2h3', 'h7h6']);
  assert.throws(() => chess.applyAction(s, W, { type: 'move', from: 'e5', to: 'd6' }), Error);
});

test('promotion (default queen, explicit underpromotion)', () => {
  const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
  const q = chess.applyAction(chessStateFromFen(fen), W, { type: 'move', from: 'a7', to: 'a8' });
  assert.equal(pieceAt(chess.publicState(q, W), 'a8'), 'wQ');
  assert.equal(q.moves[0], 'a8=Q');
  const n = chess.applyAction(chessStateFromFen(fen), W, { type: 'move', from: 'a7', to: 'a8', promotion: 'n' });
  assert.equal(pieceAt(chess.publicState(n, W), 'a8'), 'wN');
  assert.throws(() => chess.applyAction(chessStateFromFen(fen), W, { type: 'move', from: 'a7', to: 'a8', promotion: 'k' }), /promotion/);
});

test('illegal moves and wrong turn rejected', () => {
  const s = newChessGame();
  assert.throws(() => chess.applyAction(s, W, { type: 'move', from: 'e2', to: 'e5' }), /Illegal/);
  assert.throws(() => chess.applyAction(s, W, { type: 'move', from: 'g1', to: 'g3' }), /Illegal/);
  assert.throws(() => chess.applyAction(s, B, { type: 'move', from: 'e7', to: 'e5' }), /not your turn/);
  assert.throws(() => chess.applyAction(s, 99, { type: 'move', from: 'e2', to: 'e4' }), /not playing/);
  // Pinned piece cannot move off the pin line.
  const pinned = chessStateFromFen('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1');
  assert.throws(() => chess.applyAction(pinned, W, { type: 'move', from: 'e2', to: 'd3' }), /king in check/);
});

test('publicState legalMoves only for the side to move', () => {
  const s = newChessGame();
  const w = chess.publicState(s, W);
  assert.deepEqual(w.legalMoves.e2.sort(), ['e3', 'e4']);
  assert.equal(Object.values(w.legalMoves).flat().length, 20);
  assert.deepEqual(chess.publicState(s, B).legalMoves, {});
  assert.equal(w.board[0][0], 'bR');
  assert.equal(w.board[7][4], 'wK');
  assert.deepEqual(w.seats, { white: { id: W }, black: { id: B } });
  JSON.stringify(w);
});

test('draws: insufficient material, threefold repetition, 50-move rule', () => {
  const kk = chess.applyAction(chessStateFromFen('4k3/8/8/8/8/8/3q4/4K3 w - - 0 1'), W, { type: 'move', from: 'e1', to: 'd2' });
  assert.equal(kk.status, 'draw');
  assert.equal(kk.drawReason, 'insufficient material');
  let r = newChessGame();
  r = play(r, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1']);
  assert.equal(r.status, 'playing');
  r = play(r, ['f6g8']);
  assert.equal(r.status, 'draw');
  assert.equal(r.drawReason, 'threefold repetition');
  const fifty = chess.applyAction(chessStateFromFen('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'), W, { type: 'move', from: 'a1', to: 'a2' });
  assert.equal(fifty.status, 'draw');
  assert.equal(fifty.drawReason, '50-move rule');
});

test('resign, leave forfeits, rematch swaps colours', () => {
  const s = newChessGame();
  const res = chess.applyAction(s, W, { type: 'resign' });
  assert.equal(res.status, 'resigned');
  assert.equal(res.winner, 'black');
  const re = chess.applyAction(res, B, { type: 'rematch' });
  assert.equal(re.white, B);
  assert.equal(re.black, W);
  assert.equal(re.status, 'playing');
  const left = chess.applyAction(s, B, { type: 'leave' });
  assert.equal(left.status, 'abandoned');
  assert.equal(left.winner, 'white');
  const lone = chess.applyAction(chess.createState({ hostId: W }), W, { type: 'leave' });
  assert.equal(lone.status, 'abandoned');
  assert.throws(() => chess.applyAction(s, W, { type: 'rematch' }), /in progress/);
});

test('wordguess duplicate-letter feedback', () => {
  assert.deepEqual(scoreGuess('abbey', 'babes'), ['near', 'near', 'placed', 'placed', 'out']);
  assert.deepEqual(scoreGuess('crane', 'eerie'), ['out', 'out', 'near', 'out', 'placed']);
  assert.deepEqual(scoreGuess('eerie', 'crane'), ['out', 'near', 'out', 'out', 'placed']);
  assert.deepEqual(scoreGuess('speed', 'abide'), ['out', 'out', 'out', 'near', 'near']);
  assert.deepEqual(scoreGuess('crane', 'crane'), Array(5).fill('placed'));
});

function wordGuessWith(answer) {
  return { ...wordguess.createState({ hostId: W, random: () => 0.5 }), answer };
}

test('wordguess invalid words rejected', () => {
  const s = wordGuessWith('crane');
  assert.throws(() => wordguess.applyAction(s, W, { type: 'guess', word: 'zzzzz' }), /a word we know/);
  assert.throws(() => wordguess.applyAction(s, W, { type: 'guess', word: 'cran' }), /5 letters/);
  assert.throws(() => wordguess.applyAction(s, W, { type: 'guess', word: 'cr4ne' }), Error);
  const ok = wordguess.applyAction(s, W, { type: 'guess', word: 'EERIE' });
  assert.equal(ok.players[String(W)].guesses.length, 1);
  assert.deepEqual(s.players, {}, 'input state not mutated');
});

test('wordguess hides the answer until the viewer finishes; winnerId set for first solver', () => {
  let s = wordGuessWith('abbey');
  s = wordguess.applyAction(s, W, { type: 'guess', word: 'babes' });
  s = wordguess.applyAction(s, B, { type: 'guess', word: 'crane' });
  assert.equal(wordguess.publicState(s, W).answer, null);
  assert.equal(wordguess.publicState(s, 3).answer, null);
  s = wordguess.applyAction(s, B, { type: 'guess', word: 'abbey' });
  assert.equal(s.winnerId, B);
  assert.equal(wordguess.publicState(s, B).answer, 'abbey');
  assert.equal(wordguess.publicState(s, W).answer, null, 'unfinished player cannot see answer');
  const pubW = wordguess.publicState(s, W);
  const other = pubW.others.find((o) => o.id === B);
  assert.deepEqual(other.rows[1], Array(5).fill('placed'));
  assert.ok(!JSON.stringify(pubW).includes('abbey'), 'answer letters must not leak');
  assert.ok(!JSON.stringify(pubW.others).includes('crane'), 'other players\' letters must not leak');
  assert.equal(pubW.keyboard.b, 'placed');
  assert.equal(pubW.keyboard.s, 'out');
  assert.equal(s.status, 'playing');
  s = wordguess.applyAction(s, W, { type: 'guess', word: 'abbey' });
  assert.equal(s.winnerId, B, 'winner stays first solver');
  assert.equal(s.status, 'finished');
  assert.equal(wordguess.publicState(s, 3).answer, 'abbey');
  assert.throws(() => wordguess.applyAction(s, 3, { type: 'guess', word: 'crane' }), /over/);
  const next = wordguess.applyAction(s, W, { type: 'rematch' });
  assert.equal(next.status, 'playing');
  assert.notEqual(next.answer, 'abbey');
  assert.equal(next.winnerId, null);
});

test('wordguess: seven misses ends a player', () => {
  let s = wordGuessWith('abbey');
  for (let i = 0; i < 7; i += 1) s = wordguess.applyAction(s, W, { type: 'guess', word: 'crane' });
  assert.equal(s.players[String(W)].done, true);
  assert.equal(s.status, 'finished');
  assert.equal(s.winnerId, null);
  assert.equal(wordguess.publicState(s, W).answer, 'abbey');
});

// ---------------------------------------------------------------------------
// Round 2: chess clocks, wordguess timers. A fake clock drives the engine.
// ---------------------------------------------------------------------------
let fakeNow = 1_700_000_000_000;
const tick = (ms) => { fakeNow += ms; };
function withFakeClock(fn) {
  return () => {
    __setNow(() => fakeNow);
    try { fn(); } finally { __setNow(); }
  };
}

test('chess clock: time control choice, start on first move, deduction and increment', withFakeClock(() => {
  assert.deepEqual(TIME_CONTROLS.map((tc) => tc.id), ['1+0', '1+1', '2+1', '3+0', '3+2', '5+0', '10+0', '10+5', '15+10', 'unlimited']);
  let s = chess.createState({ hostId: W });
  assert.equal(s.timeControl, '10+0', 'default time control');
  assert.throws(() => chess.applyAction(s, W, { type: 'timeControl', id: '7+7' }), /Unknown time control/);
  s = chess.applyAction(s, W, { type: 'timeControl', id: '3+2' });
  s = chess.applyAction(s, B, { type: 'join' });
  assert.throws(() => chess.applyAction(s, B, { type: 'timeControl', id: '1+0' }), /Only the host/);
  let pub = chess.publicState(s, W);
  assert.equal(pub.timeControl, '3+2');
  assert.equal(pub.canSetTimeControl, true);
  assert.equal(chess.publicState(s, B).canSetTimeControl, false);
  assert.deepEqual([pub.clock.white, pub.clock.black, pub.clock.running], [180_000, 180_000, false]);
  tick(30_000); // thinking before the first move is free
  s = play(s, ['e2e4']);
  assert.equal(s.clock.white, 180_000);
  assert.equal(s.clock.turnStartedAt, fakeNow);
  assert.throws(() => chess.applyAction(s, W, { type: 'timeControl', id: '1+0' }), /before the first move/);
  tick(10_000);
  s = play(s, ['e7e5']);
  assert.equal(s.clock.black, 180_000 - 10_000 + 2_000, 'black charged 10s, +2s increment');
  tick(4_000);
  s = play(s, ['g1f3']);
  assert.equal(s.clock.white, 180_000 - 4_000 + 2_000);
  pub = chess.publicState(s, B);
  assert.equal(pub.clock.running, true);
  assert.equal(pub.serverNow, fakeNow);
  // Resigning freezes the clock and charges the mover.
  tick(1_000);
  s = chess.applyAction(s, B, { type: 'resign' });
  assert.equal(s.clock.turnStartedAt, null);
  assert.equal(s.clock.black, 172_000 - 1_000);
  // Rematch keeps the time control with fresh clocks; host can change it before the first move.
  s = chess.applyAction(s, W, { type: 'rematch' });
  assert.equal(s.timeControl, '3+2');
  assert.deepEqual([s.clock.white, s.clock.black, s.clock.turnStartedAt], [180_000, 180_000, null]);
  s = chess.applyAction(s, W, { type: 'timeControl', id: '15+10' });
  assert.equal(s.clock.white, 900_000);
}));

test('chess clock: timeout via flag, late moves dropped, draw vs insufficient material', withFakeClock(() => {
  let s = chess.createState({ hostId: W });
  s = chess.applyAction(s, W, { type: 'timeControl', id: '1+0' });
  s = chess.applyAction(s, B, { type: 'join' });
  s = play(s, ['e2e4']);
  tick(59_000);
  const early = chess.applyAction(s, 77, { type: 'flag' });
  assert.equal(early.status, 'playing', 'flag before time runs out is a no-op');
  tick(1_001);
  const flagged = chess.applyAction(s, 77, { type: 'flag' });
  assert.equal(flagged.status, 'timeout');
  assert.equal(flagged.winner, 'white');
  assert.equal(flagged.endedBy, 'black');
  assert.equal(flagged.clock.black, 0);
  assert.equal(chess.summary(flagged), 'Black ran out of time — White wins');
  // A move that arrives too late does not throw (the state must persist) but the timeout stands.
  const late = chess.applyAction(s, B, { type: 'move', from: 'e7', to: 'e5' });
  assert.equal(late.status, 'timeout');
  assert.equal(late.moves.length, 1);
  // Winner with a lone king: draw.
  let d = chessStateFromFen('4k3/8/8/8/8/8/3q4/K7 b - - 0 1', { timeControl: '1+0' });
  d.clock.turnStartedAt = fakeNow - 61_000;
  d = chess.applyAction(d, 77, { type: 'flag' });
  assert.equal(d.status, 'timeout');
  assert.equal(d.winner, null);
  assert.equal(d.drawReason, 'timeout vs insufficient material');
}));

test('chess clock: unlimited has no clock and never flags', withFakeClock(() => {
  let s = chess.createState({ hostId: W });
  s = chess.applyAction(s, W, { type: 'timeControl', id: 'unlimited' });
  s = chess.applyAction(s, B, { type: 'join' });
  assert.equal(s.clock, null);
  s = play(s, ['e2e4']);
  tick(86_400_000);
  s = chess.applyAction(s, 77, { type: 'flag' });
  assert.equal(s.status, 'playing');
  s = play(s, ['e7e5']);
  const pub = chess.publicState(s, W);
  assert.equal(pub.clock, null);
  assert.equal(pub.timeControl, 'unlimited');
}));

test('wordguess timers: round start, per-player start and solve times', withFakeClock(() => {
  let s = wordGuessWith('abbey');
  assert.equal(wordguess.publicState(s, W).roundStartedAt, null);
  const t0 = fakeNow;
  s = wordguess.applyAction(s, W, { type: 'guess', word: 'crane' });
  tick(5_000);
  s = wordguess.applyAction(s, B, { type: 'guess', word: 'babes' });
  tick(20_000);
  s = wordguess.applyAction(s, B, { type: 'guess', word: 'abbey' });
  const pub = wordguess.publicState(s, W);
  assert.equal(pub.roundStartedAt, t0);
  const other = pub.others.find((o) => o.id === B);
  assert.equal(other.startedAt, t0 + 5_000);
  assert.equal(other.solvedAt, t0 + 25_000);
  assert.equal(s.solvers[0].ms, 25_000, 'solve time counts from the round start');
  assert.equal(pub.me.startedAt, t0);
  assert.equal(pub.finishedAt, null);
  tick(1_000);
  s = wordguess.applyAction(s, W, { type: 'leave' });
  assert.equal(s.status, 'finished');
  assert.equal(s.finishedAt, fakeNow);
}));

test('premove targets follow the movement pattern, ignoring blockers', () => {
  const board = chess.publicState(newChessGame(), B).board;
  const sorted = (sq) => premoveTargets(board, sq).sort();
  assert.deepEqual(sorted('g1'), ['e2', 'f3', 'h3']);
  assert.deepEqual(sorted('e2'), ['d3', 'e3', 'e4', 'f3']);
  assert.deepEqual(sorted('e7'), ['d6', 'e5', 'e6', 'f6']);
  assert.equal(premoveTargets(board, 'a1').length, 14, 'rook rays run through pieces');
  assert.equal(premoveTargets(board, 'd1').length, 21, 'queen from d1');
  assert.deepEqual(sorted('e1'), ['c1', 'd1', 'd2', 'e2', 'f1', 'f2', 'g1'], 'king includes castling squares');
  assert.deepEqual(premoveTargets(board, 'e4'), [], 'empty square');
  assert.deepEqual(premoveTargets(board, 'z9'), []);
});

// ---------------------------------------------------------------------------
// Several activities in one voice channel (src/activities/voice-activity-store.js, used by server.js).
// ---------------------------------------------------------------------------
let storeIds = 0;
const newStore = (opts = {}) => createVoiceActivityStore({ games: GAMES, random: () => 0.5, newId: () => `a${++storeIds}`, ...opts });
const CH = 42;

test('voice store: a second activity runs next to the first; same game twice is allowed', () => {
  const store = newStore();
  const chessOne = store.start(CH, 'chess', W);
  const wordOne = store.start(CH, 'wordguess', B);
  assert.equal(store.list(CH).length, 2, 'starting a second activity does not replace the first');
  assert.equal(store.find(CH, chessOne.id), chessOne);
  const chessTwo = store.start(CH, 'chess', 3);
  assert.notEqual(chessTwo.id, chessOne.id);
  assert.deepEqual(store.summaries(CH).map((a) => a.game), ['chess', 'wordguess', 'chess']);
  assert.equal(store.find(CH).id, chessOne.id, 'no id means the oldest activity (legacy single-activity API)');
  assert.deepEqual(store.summaries(CH).map((a) => a.members), [[W], [B], [3]], 'the starter joins their own activity');
  assert.equal(store.summaries(99).length, 0, 'other channels are unaffected');
  assert.equal(wordOne.state.status, 'playing');
});

test('voice store: cap of 4 per channel, unknown games rejected', () => {
  const store = newStore();
  assert.equal(MAX_VOICE_ACTIVITIES, 4);
  for (let i = 0; i < 4; i += 1) store.start(CH, i % 2 ? 'wordguess' : 'chess', W);
  assert.throws(() => store.start(CH, 'chess', W), (error) => error.status === 409 && /already has 4 activities/.test(error.message));
  assert.throws(() => store.start(7, 'pong', W), (error) => error.status === 400 && /Choose Mooted Chess or Mooted WordGuess/.test(error.message));
  store.start(7, 'chess', W); // another channel has its own cap
  assert.equal(store.list(7).length, 1);
});

test('voice store: actions go to the chosen activity only; joining/leaving is per activity', () => {
  const store = newStore();
  const a = store.start(CH, 'chess', W);
  const b = store.start(CH, 'chess', W);
  store.act(CH, b.id, B, { type: 'join' });
  assert.equal(store.find(CH, b.id).state.status, 'playing');
  assert.equal(store.find(CH, a.id).state.status, 'waiting', 'the other chess game is untouched');
  assert.deepEqual(store.find(CH, b.id).members, [W, B], 'playing joins the activity');
  store.act(CH, b.id, W, { type: 'move', from: 'e2', to: 'e4' });
  assert.equal(store.view(store.find(CH, b.id), W).state.moves.length, 1);
  assert.equal(store.view(store.find(CH, a.id), W).state.moves.length, 0);
  assert.throws(() => store.act(CH, 'gone', W, { type: 'join' }), (error) => error.status === 409);
  // A spectator joins one activity without joining the other.
  store.join(CH, a.id, 5);
  const views = store.views(CH, 5);
  assert.deepEqual(views.map((v) => v.joined), [true, false]);
  assert.ok(views.every((v) => v.state && typeof v.summary === 'string'));
  store.act(CH, a.id, 6, { type: 'flag' });
  assert.ok(!store.find(CH, a.id).members.includes(6), 'clock flags do not join');
  // Leaving the activity you are seated in forfeits that game only.
  const left = store.leave(CH, b.id, B);
  assert.equal(left.ended, false);
  assert.equal(store.find(CH, b.id).state.status, 'abandoned');
  assert.deepEqual(store.find(CH, b.id).members, [W]);
  assert.equal(store.find(CH, a.id).state.status, 'waiting');
});

test('voice store: ending one activity leaves the others running; last member out ends it', () => {
  const store = newStore();
  const a = store.start(CH, 'chess', W);
  const b = store.start(CH, 'wordguess', W);
  const c = store.start(CH, 'wordguess', B);
  assert.equal(store.end(CH, b.id), true);
  assert.deepEqual(store.list(CH).map((x) => x.id), [a.id, c.id]);
  assert.equal(store.end(CH, b.id), false, 'ending twice is a no-op');
  const out = store.leave(CH, c.id, B);
  assert.equal(out.ended, true, 'the activity ends when its last member leaves');
  assert.deepEqual(store.list(CH).map((x) => x.id), [a.id]);
  // Leaving the voice channel leaves every activity there.
  const d = store.start(CH, 'wordguess', B);
  store.join(CH, a.id, B);
  assert.equal(store.dropUser(CH, B), true);
  assert.equal(store.find(CH, d.id), null, 'B was alone in d');
  assert.deepEqual(store.find(CH, a.id).members, [W]);
  assert.equal(store.dropUser(CH, 77), false);
  store.clear(CH);
  assert.equal(store.has(CH), false);
});

// ---------------------------------------------------------------------------
// Chess: castling by picking the rook, game modes, computer, offers and ratings
// ---------------------------------------------------------------------------
const modeGame = (variant, fen) => (fen ? chessStateFromFen(fen, { variant }) : chess.applyAction(newChessGame(), W, { type: 'setup', variant }));

test('castling by moving the king onto its own rook', () => {
  const base = '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1';
  const s = chessStateFromFen(base);
  assert.deepEqual(chess.publicState(s, W).castles.sort(), ['a1', 'h1']);
  const k = play(s, ['e1h1']);
  assert.equal(k.moves[0], 'O-O');
  assert.deepEqual([pieceAt(chess.publicState(k, W), 'g1'), pieceAt(chess.publicState(k, W), 'f1')], ['wK', 'wR']);
  assert.equal(k.codes[0], 'e1h1');
  assert.equal(play(s, ['e1a1']).moves[0], 'O-O-O');
  assert.throws(() => play(chessStateFromFen('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1'), ['e1h1']), Error);
});

test('move counts match published figures in every rule set', () => {
  const count = (pos, depth) => {
    const legal = legalMoves(pos);
    return depth === 1 ? legal.length : legal.reduce((n, m) => n + count(makeMove(pos, m), depth - 1), 0);
  };
  const std = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  assert.equal(count(parseFen(std), 3), 8902);
  assert.equal(count(parseFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'), 2), 2039);
  assert.equal(count(parseFen('bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w KQkq - 2 9', 'chess960'), 3), 12189);
  assert.equal(count(parseFen(std, 'antichess'), 3), 8067);
  assert.equal(count(parseFen(HORDE_FEN, 'horde'), 3), 1274);
});

test('Chess960: start rows are fair and castling uses the rook', () => {
  for (let i = 0; i < 60; i += 1) {
    const row = startFenFor('chess960').split('/')[0];
    assert.equal([...row].sort().join(''), 'bbknnqrr');
    assert.ok(row.indexOf('r') < row.indexOf('k') && row.indexOf('k') < row.lastIndexOf('r'));
    assert.notEqual(row.indexOf('b') % 2, row.lastIndexOf('b') % 2);
  }
  // King already on g1: only the rook is a clear way to ask for castling.
  const s = chessStateFromFen('4k3/8/8/8/8/8/8/6KR w K - 0 1', { variant: 'chess960' });
  const pub = chess.publicState(s, W);
  assert.ok(pub.legalMoves.g1.includes('h1'));
  const done = play(s, ['g1h1']);
  assert.equal(done.moves[0], 'O-O');
  assert.equal(pieceAt(chess.publicState(done, W), 'f1'), 'wR');
  assert.equal(pieceAt(chess.publicState(done, W), 'g1'), 'wK');
});

test('King of the Hill, Three-check, Atomic, Antichess and Horde endings', () => {
  const hill = play(modeGame('koth', '4k3/8/8/8/8/4K3/8/8 w - - 0 1'), ['e3e4']);
  assert.deepEqual([hill.status, hill.winner], ['variant', 'white']);
  let three = modeGame('threecheck', '4k3/8/8/8/8/8/8/Q3K3 w - - 0 1');
  three = play(three, ['a1a4', 'e8d8', 'a4d4', 'd8c8', 'd4c4']);
  assert.deepEqual([three.status, three.winner, three.winReason], ['variant', 'white', 'three checks']);
  const boom = play(modeGame('atomic', 'rnbqkbnr/pppppppp/8/4N3/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1'), ['e5d7']);
  assert.deepEqual([boom.status, boom.winner, boom.winReason], ['variant', 'white', 'king blown up']);
  assert.ok(boom.lastMove.exploded.includes('e8'));
  assert.throws(() => play(modeGame('atomic', '4k3/8/8/8/8/8/4p3/4K3 w - - 0 1'), ['e1e2']), Error, 'kings cannot capture');
  const anti = modeGame('antichess', '4k3/8/8/8/8/3p4/4P3/8 w - - 0 1');
  assert.throws(() => play(anti, ['e2e4']), /have to capture/);
  const lost = play(modeGame('antichess', '4k3/8/8/8/3p4/4P3/8/8 b - - 0 1'), ['d4e3']);
  assert.deepEqual([lost.status, lost.winner], ['variant', 'white'], 'White lost every piece and wins');
  const horde = play(modeGame('horde', '4k3/8/8/8/8/3p4/4P3/8 b - - 0 1'), ['d3e2']);
  assert.deepEqual([horde.status, horde.winner], ['variant', 'black']);
});

test('Crazyhouse: captured pieces can be placed; promoted ones come back as pawns', () => {
  let s = play(modeGame('crazyhouse'), ['e2e4', 'd7d5', 'e4d5', 'd8d5']);
  const pub = chess.publicState(s, W);
  assert.equal(pub.pockets.white.P, 1);
  assert.ok(pub.legalMoves['P@'].includes('e4') && !pub.legalMoves['P@'].some((sq) => /[18]$/.test(sq)));
  s = chess.applyAction(s, W, { type: 'move', drop: 'P', to: 'e4' });
  assert.equal(s.moves.at(-1), 'P@e4');
  assert.equal(chess.publicState(s, W).pockets.white.P, 0);
  let q = modeGame('crazyhouse', '1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  q = play(q, ['a7b8q', 'e8e7', 'e1e2', 'e7e6']);
  q.board[sqIndex('a8')] = 'bR'; q.turn = 'b';
  q = play(q, ['a8b8']);
  assert.deepEqual([q.pockets.b.P, q.pockets.b.Q], [1, 0]);
});

test('settings: host only, before the first move, kept for the rematch', () => {
  const s = modeGame('atomic');
  assert.equal(s.variant, 'atomic');
  assert.throws(() => chess.applyAction(s, B, { type: 'setup', variant: 'koth' }), /host/);
  assert.throws(() => chess.applyAction(s, W, { type: 'setup', variant: 'nope' }), /Unknown game mode/);
  assert.throws(() => chess.applyAction(play(s, ['e2e4']), W, { type: 'setup', rated: false }), /before the first move/);
  const over = chess.applyAction(play(s, ['e2e4']), B, { type: 'resign' });
  const changed = chess.applyAction(over, W, { type: 'setup', variant: 'koth' });
  assert.equal(changed.variant, 'atomic', 'the finished game stays as it was');
  assert.equal(chess.applyAction(changed, W, { type: 'rematch' }).variant, 'koth');
  const black = chess.applyAction(newChessGame(), W, { type: 'side', side: 'black' });
  assert.deepEqual([black.white, black.black], [B, W]);
});

test('computer: seat, its moves, undo, and leaving', () => {
  let s = chess.applyAction(chess.createState({ hostId: W }), W, { type: 'addBot', level: 3 });
  assert.equal(s.status, 'playing');
  assert.equal(chess.publicState(s, W).rated, false);
  s = play(s, ['e2e4']);
  assert.throws(() => chess.applyAction(s, B, { type: 'botMove', code: 'e7e5', ply: 1 }), /not playing/);
  assert.throws(() => chess.applyAction(s, W, { type: 'move', from: 'e7', to: 'e5' }), Error);
  assert.equal(chess.applyAction(s, W, { type: 'botMove', code: 'e7e5', ply: 0 }), s, 'late answers are ignored');
  s = chess.applyAction(s, W, { type: 'botMove', code: 'e7e5', ply: 1 });
  assert.deepEqual(s.moves, ['e4', 'e5']);
  const back = chess.applyAction(s, W, { type: 'offer', offer: 'takeback' });
  assert.deepEqual([back.moves, back.turn], [[], 'w']);
  const left = chess.applyAction(s, W, { type: 'leave' });
  assert.deepEqual([left.white, left.black, left.status], [null, null, 'abandoned']);
  for (const { id } of CHESS_VARIANTS) {
    const pos = parseFen(startFenFor(id), id);
    const { code } = botMove(pos, 3);
    assert.ok(legalMoves(pos).some((m) => moveCode(m) === code), id);
  }
  assert.equal(think(parseFen('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), { depth: 2, ms: 2000 }).code, 'a1a8');
});

test('draw and take-back offers', () => {
  const s = play(newChessGame(), ['e2e4', 'e7e5']);
  assert.throws(() => chess.applyAction(s, W, { type: 'offer', offer: 'takeback' }), /rated/);
  const asked = chess.applyAction(s, W, { type: 'offer', offer: 'draw' });
  assert.throws(() => chess.applyAction(asked, W, { type: 'answer', accept: true }), /opponent/);
  assert.throws(() => chess.applyAction(asked, 9, { type: 'answer', accept: true }), /players/);
  const drawn = chess.applyAction(asked, B, { type: 'answer', accept: true });
  assert.deepEqual([drawn.status, drawn.drawReason], ['draw', 'agreement']);
  const no = chess.applyAction(asked, B, { type: 'answer', accept: false });
  assert.throws(() => chess.applyAction(no, W, { type: 'offer', offer: 'draw' }), /already asked/);
  let casual = chess.applyAction(newChessGame(), W, { type: 'setup', rated: false });
  casual = play(casual, ['e2e4', 'e7e5', 'g1f3']);
  casual = chess.applyAction(casual, W, { type: 'offer', offer: 'takeback' });
  casual = chess.applyAction(casual, B, { type: 'answer', accept: true });
  assert.deepEqual([casual.moves, casual.turn], [['e4', 'e5'], 'w']);
});

test('ratings: both players change once, short, casual and computer games do not count', () => {
  const db = new Database(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,display_name TEXT,avatar_url TEXT,deleted_at TEXT);INSERT INTO users VALUES(1,'A','',NULL),(2,'B','',NULL),(3,'C','',NULL)");
  const ratings = createChessRatings(db);
  const store = newStore({ onChange: (a) => ratings.settle(a.state), decorate: ratings.decorate });
  const start = () => { const a = store.start(CH, 'chess', W); store.act(CH, a.id, B, { type: 'join' }); return a; };
  const moves = (a, list) => { for (const [who, from, to] of list) store.act(CH, a.id, who, { type: 'move', from, to }); };
  const a = start();
  store.act(CH, a.id, W, { type: 'resign' });
  assert.equal(ratings.get(W, 'rapid').rating, 1200, 'nobody had moved');
  store.act(CH, a.id, W, { type: 'rematch' });
  moves(a, [[B, 'e2', 'e4'], [W, 'e7', 'e5']]);
  store.act(CH, a.id, B, { type: 'resign' });
  assert.deepEqual([ratings.get(W, 'rapid').rating, ratings.get(B, 'rapid').rating], [1220, 1180]);
  assert.equal(store.view(a, W).state.ratingChange.black.after, 1220);
  store.act(CH, a.id, W, { type: 'leave' });
  assert.equal(ratings.get(W, 'rapid').rating, 1220, 'counted once');
  // Ending the activity in the middle of a game is a loss for the player who ended it.
  const b = start();
  store.act(CH, b.id, W, { type: 'setup', timeControl: '3+2' });
  moves(b, [[W, 'e2', 'e4'], [B, 'e7', 'e5']]);
  store.end(CH, b.id, W);
  assert.deepEqual([ratings.get(W, 'blitz').rating, ratings.get(B, 'blitz').rating], [1180, 1220]);
  const c = start();
  store.act(CH, c.id, W, { type: 'setup', timeControl: 'unlimited' });
  moves(c, [[W, 'e2', 'e4'], [B, 'e7', 'e5']]);
  store.act(CH, c.id, W, { type: 'resign' });
  assert.equal(ratings.mine(W).filter((r) => r.rating != null).length, 2);
  assert.deepEqual(ratings.rank('blitz', 'SELECT id FROM users', []).map((r) => [r.place, r.displayName]), [[1, 'B'], [2, 'A']]);
  assert.deepEqual(ratings.rank('blitz', 'SELECT 3', []), []);
});

test('online play: matching, shared board, blocking and leaving', () => {
  const sent = [];
  let online;
  const store = newStore({ onChange: (a) => online.sync(a) });
  online = createChessOnline({ store, person: (id) => ({ id, displayName: `P${id}` }), blocked: (a, b) => a + b === 5, changed: (channel) => sent.push(channel), random: () => 0.1 });
  const a = store.start('c1', 'chess', 1);
  const b = store.start('dm:2', 'chess', 2);
  const c = store.start('c3', 'chess', 3);
  online.seek('c1', a.id, 1);
  assert.equal(online.seeking(a), true);
  assert.deepEqual(online.list(1), [], 'you are not in your own list');
  assert.equal(online.list(2)[0].displayName, 'P1');
  store.act('dm:2', b.id, 2, { type: 'setup', timeControl: '3+2' });
  online.seek('dm:2', b.id, 2);
  assert.equal(b.state.status, 'waiting', 'different settings do not match by themselves');
  online.seek('c3', c.id, 3); // 3 and 2 have blocked each other, so 3 gets 1
  assert.equal(c.state.status, 'playing');
  assert.equal(a.state, c.state);
  assert.equal(b.state.status, 'waiting');
  assert.deepEqual(online.list(3), []);
  assert.throws(() => store.act('c1', a.id, 1, { type: 'setup', variant: 'atomic' }), /host/);
  sent.length = 0;
  const white = a.state.white;
  const [mine, his] = white === 1 ? [['c1', a], ['c3', c]] : [['c3', c], ['c1', a]];
  store.act(mine[0], mine[1].id, white, { type: 'move', from: 'e2', to: 'e4' });
  assert.deepEqual([a.state.moves, c.state.moves, sent], [['e4'], ['e4'], [his[0]]]);
  store.leave('c1', a.id, 1);
  assert.deepEqual([c.state.status, c.state.online, c.state.hostId], ['abandoned', false, 3]);
  assert.ok(c.state.white === 3 || c.state.black === 3);
  store.act('c3', c.id, 3, { type: 'rematch' });
  assert.equal(c.state.status, 'waiting');
  // Changing settings while looking can complete a match; so does picking somebody from the list.
  const d = store.start('c1', 'chess', 1);
  online.seek('c1', d.id, 1);
  assert.equal(online.list(1).length, 1);
  online.accept('c1', d.id, 1, 2);
  assert.equal(d.state.timeControl, '3+2');
  assert.equal(d.state, b.state);
  assert.throws(() => online.accept('c3', c.id, 3, 1), /another game/);
  // A new opponent after the game: the old one keeps their board.
  store.act('c1', d.id, 1, { type: 'resign' });
  online.seek('c1', d.id, 1);
  assert.deepEqual([d.state.status, d.state.online, b.state.status], ['waiting', false, 'resigned']);
});

test('game review: names the opening, finds blunders and mates, and explains them', () => {
  const review = (s) => { const line = replayGame(s.startFen, s.variant, s.codes); return reviewGame(line, line.map(({ pos }) => assess(pos, 3000, 2)), s.moves); };
  const fool = review(play(newChessGame(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']));
  assert.equal(fool.moves[2].grade, 'blunder');
  assert.match(fool.moves[2].note, /checkmate in 1, starting with Qh4/);
  assert.equal(fool.moves[3].note, 'Checkmate!');
  assert.ok(fool.black.accuracy > fool.white.accuracy);
  const italian = review(play(newChessGame(), ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'c6d4', 'f3e5', 'd8g5']));
  assert.equal(italian.opening, 'Italian Game');
  assert.equal(italian.moves[4].grade, 'book');
  assert.ok(italian.moves.every((m) => m.note && m.grade));
});

test('game history: saved once for both players, with progress, favourites and private notes', () => {
  const db = new Database(':memory:');
  db.pragma('foreign_keys=ON');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,display_name TEXT,avatar_url TEXT,deleted_at TEXT);INSERT INTO users VALUES(1,'A','',NULL),(2,'B','',NULL),(3,'C','',NULL)");
  const ratings = createChessRatings(db);
  const games = createChessGames(db);
  const store = newStore({ onChange: (a) => { ratings.settle(a.state); games.record(a.state); } });
  const a = store.start(CH, 'chess', 1);
  store.act(CH, a.id, 2, { type: 'join' });
  store.act(CH, a.id, 1, { type: 'move', from: 'e2', to: 'e4' });
  store.act(CH, a.id, 2, { type: 'move', from: 'e7', to: 'e5' });
  assert.equal(games.total(1), 0);
  store.act(CH, a.id, 2, { type: 'resign' });
  store.act(CH, a.id, 2, { type: 'leave' });
  assert.deepEqual([games.total(1), games.total(2), games.total(3)], [1, 1, 0]);
  const [mine] = games.list(1).games;
  assert.deepEqual([mine.result, mine.white.rating, mine.black.change, games.list(2).games[0].result], ['win', 1220, -20, 'loss']);
  assert.deepEqual(games.progress(2).rapid.points.map((p) => p.rating), [1200, 1180]);
  assert.equal(games.progress(2).rapid.change, -20);
  assert.equal(games.get(3, mine.id), null, 'only the players can open it');
  assert.equal(games.note(3, mine.id, { favourite: true }), false);
  games.note(1, mine.id, { favourite: true, accuracy: { white: 88.4, black: 900 } });
  assert.deepEqual([games.list(1, { favourites: true }).games.length, games.list(2, { favourites: true }).games.length], [1, 0]);
  assert.deepEqual([games.get(1, mine.id).white.accuracy, games.get(1, mine.id).black.accuracy, games.get(2, mine.id).white.accuracy], [88, 100, null]);
  assert.deepEqual(games.get(1, mine.id).moves, ['e4', 'e5']);
  assert.deepEqual(games.tally(1), { win: 1, draw: 0, loss: 0 });
  assert.deepEqual([games.list(1, { result: 'win' }).games.length, games.list(1, { result: 'loss' }).games.length, games.list(2, { result: 'loss' }).games.length], [1, 0, 1]);
  db.exec('DELETE FROM users WHERE id=2');
  assert.equal(games.get(1, mine.id).black.displayName, 'Deleted user');
});

test('server.js wires the multi-activity store and keeps the legacy fields', () => {
  const src = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(src, /createVoiceActivityStore\(\{games:ACTIVITY_GAMES,/);
  for (const route of ["'/api/channels/:id/activity'", "'/api/channels/:id/activity/action'", "'/api/channels/:id/activity/join'", "'/api/channels/:id/activity/leave'"]) assert.ok(src.includes(route), route);
  assert.match(src, /activity:channel\.kind==='voice'\?activitySummary\(channel\.id\):null,activities:channel\.kind==='voice'\?voiceActivities\.summaries\(channel\.id\):\[\]/);
  assert.ok(!/An activity is already running/.test(src), 'a running activity no longer blocks starting another');
});

const failed = results.filter((r) => !r.ok);
for (const r of failed) console.error(`FAIL ${r.name}\n  ${r.error && r.error.stack}`);
console.log(`test-activities: ${results.length - failed.length}/${results.length} passed${failed.length ? `, ${failed.length} failed` : ''}`);
process.exit(failed.length ? 1 : 0);
