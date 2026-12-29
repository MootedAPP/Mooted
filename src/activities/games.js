// Mooted activity engines. Pure ESM: no DOM, no React. Imported by both the
// server (authoritative state) and the client (metadata only).
//
// Every game exposes:
//   createState({ hostId, random }) -> full state
//   applyAction(state, userId, action) -> NEW state (throws Error on illegal actions)
//   publicState(state, viewerId) -> JSON-safe per-viewer view
//   summary(state) -> short status line
import { ANSWERS, VALID } from './word-list.js';
import {
  colorName, DIAG, FILES, findVariant, gameResult, hasMatingMaterial, inCheck, KING, kingSquare, KNIGHT, legalMoves, makeMove,
  moveCode, moveFromCode, ORTHO, parseFen, pickMove, positionKey, promotionsFor, pseudoMoves, sqIndex, sqName, startFenFor, toSan,
} from './chess-rules.js';
import { BOT_LEVELS, DEFAULT_TIME_CONTROL, findTimeControl, ratingCategory, TIME_CONTROLS } from './chess-options.js';

const sameId = (a, b) => a != null && b != null && String(a) === String(b);
const fail = (message) => { throw new Error(message); };

// Wall clock used for chess clocks and wordguess timers. The engine runs on the
// server, so Date.now() is authoritative. Tests swap it with __setNow().
let now = () => Date.now();
/** Test hook: replace the engine clock (pass nothing to restore Date.now). */
export function __setNow(fn) { now = typeof fn === 'function' ? fn : () => Date.now(); }

// ---------------------------------------------------------------------------
// Chess (the rules themselves are in chess-rules.js)
// ---------------------------------------------------------------------------
export { TIME_CONTROLS };
/** Seat id of the computer. Its moves are worked out by the browser of the person playing it. */
export const BOT_ID = 'bot';
const DEFAULT_SETUP = { variant: 'standard', timeControl: DEFAULT_TIME_CONTROL, rated: true };

function freshClock(tcId) {
  const tc = findTimeControl(tcId);
  if (!tc || tc.id === 'unlimited') return null;
  return { initialMs: tc.initialMs, incrementMs: tc.incrementMs, white: tc.initialMs, black: tc.initialMs, turnStartedAt: null };
}

function placePosition(state, fen, variant) {
  Object.assign(state, parseFen(fen, variant), { startFen: fen, codes: [], moves: [], lastMove: null });
  state.check = inCheck(state);
  state.repetitions = { [positionKey(state)]: 1 };
}

const bothSeated = (state) => state.white != null && state.black != null;
function startPlaying(state) {
  state.status = 'playing';
  state.players = { white: state.white, black: state.black }; // kept for the rating when somebody leaves
}

function freshChessGame(white, black, hostId, setup = {}, random = Math.random) {
  const chosen = { ...DEFAULT_SETUP, ...setup };
  const state = {
    game: 'chess',
    hostId,
    white: white ?? null,
    black: black ?? null,
    setup: chosen,
    timeControl: chosen.timeControl,
    rated: chosen.rated,
    clock: freshClock(chosen.timeControl),
    status: 'waiting',
    players: null,
    bot: null,
    offer: null,
    offered: {},
    winner: null,
    drawReason: null,
    winReason: null,
    endedBy: null,
    ratingChange: null,
    online: false,
    people: null, // names for players who are in another call
    round: 1,
  };
  placePosition(state, startFenFor(chosen.variant, random), chosen.variant);
  if (bothSeated(state)) startPlaying(state);
  return state;
}

/** A game between two calls (see chess-online.js). Its settings are fixed and both seats are taken. */
export function onlineChessGame(white, black, hostId, setup, people) {
  return Object.assign(freshChessGame(white, black, hostId, setup), { online: true, people });
}

/** Build a chess state from a FEN string (handy for tests and puzzles). */
export function chessStateFromFen(fen, { white = 1, black = 2, hostId = white, timeControl = DEFAULT_TIME_CONTROL, variant = 'standard' } = {}) {
  const state = freshChessGame(white, black, hostId, { timeControl, variant });
  placePosition(state, fen, variant);
  return evaluateEnd(state);
}

function evaluateEnd(state, legal = legalMoves(state)) {
  state.check = inCheck(state);
  if (!bothSeated(state)) return state;
  const result = gameResult(state, legal, state.repetitions[positionKey(state, legal)] || 0);
  if (!result) return state;
  state.status = result.status;
  state.winner = result.winner;
  state.offer = null;
  if (result.status === 'draw') state.drawReason = result.reason;
  if (result.status === 'variant') state.winReason = result.reason;
  return state;
}

const CHESS_ENDED = new Set(['checkmate', 'stalemate', 'draw', 'variant', 'resigned', 'abandoned', 'timeout']);
const seatOf = (state, userId) => (sameId(state.white, userId) ? 'white' : sameId(state.black, userId) ? 'black' : null);
const otherSeat = (seat) => (seat === 'white' ? 'black' : 'white');

/** The finished game as the ratings see it, or null when it doesn't count. */
export function ratedChessResult(state) {
  if (state?.game !== 'chess' || !state.rated || state.bot || state.ratingChange || !CHESS_ENDED.has(state.status)) return null;
  const category = ratingCategory(state.variant, state.timeControl);
  const { white, black } = state.players || {};
  // Both sides must have moved, so a game somebody leaves straight away costs nobody anything.
  if (!category || white == null || black == null || sameId(white, black) || state.codes.length < 2) return null;
  return { category, white, black, score: state.winner === 'white' ? 1 : state.winner === 'black' ? 0 : 0.5 };
}

/**
 * Pre-move destinations for the piece on `from`, given a public 8x8 board (rank 8 first).
 * Uses the piece's movement pattern while ignoring other pieces, because the position will
 * change before the pre-move is played; the real legality check happens when it is played.
 */
export function premoveTargets(board, from) {
  if (!Array.isArray(board) || typeof from !== 'string' || !/^[a-h][1-8]$/.test(from)) return [];
  const r = 8 - Number(from[1]);
  const f = FILES.indexOf(from[0]);
  const piece = board[r]?.[f];
  if (!piece) return [];
  const [c, t] = piece;
  const out = new Set();
  const add = (rr, ff) => {
    if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && !(rr === r && ff === f)) out.add(FILES[ff] + (8 - rr));
  };
  if (t === 'P') {
    const dir = c === 'w' ? -1 : 1;
    add(r + dir, f);
    if (r === (c === 'w' ? 6 : 1)) add(r + 2 * dir, f);
    add(r + dir, f - 1);
    add(r + dir, f + 1);
  } else if (t === 'N') {
    for (const [dr, df] of KNIGHT) add(r + dr, f + df);
  } else if (t === 'K') {
    for (const [dr, df] of KING) add(r + dr, f + df);
    if (r === (c === 'w' ? 7 : 0) && f === 4) { add(r, 6); add(r, 2); }
  } else {
    const dirs = t === 'B' ? DIAG : t === 'R' ? ORTHO : [...DIAG, ...ORTHO];
    for (const [dr, df] of dirs) for (let k = 1; k < 8; k += 1) add(r + dr * k, f + df * k);
  }
  return [...out];
}

function cloneChess(prev) {
  return {
    ...prev,
    board: prev.board.slice(),
    moves: prev.moves.slice(),
    codes: prev.codes.slice(),
    repetitions: { ...prev.repetitions },
    offered: { ...prev.offered },
    clock: prev.clock ? { ...prev.clock } : null,
  };
}

/** Milliseconds left on `color`'s clock ('white' | 'black') at time t. */
function clockRemaining(state, color, t = now()) {
  const c = state.clock;
  if (!c) return Infinity;
  const running = c.turnStartedAt != null && state.status === 'playing' && colorName(state.turn) === color;
  return c[color] - (running ? Math.max(0, t - c.turnStartedAt) : 0);
}

/** Stop the clock, charging the side to move for the time it used (mutates state.clock). */
function stopClock(state, t = now()) {
  const c = state.clock;
  if (!c || c.turnStartedAt == null) return;
  const mover = colorName(state.turn);
  c[mover] = Math.max(0, c[mover] - Math.max(0, t - c.turnStartedAt));
  c.turnStartedAt = null;
}

/** Ends the game if the side to move has run out of time (mutates a cloned state). */
function applyFlag(state, t = now()) {
  if (state.status !== 'playing' || !state.clock || state.clock.turnStartedAt == null) return false;
  const mover = colorName(state.turn);
  if (clockRemaining(state, mover, t) > 0) return false;
  const opp = otherSeat(mover);
  state.clock = { ...state.clock, [mover]: 0, turnStartedAt: null };
  state.status = 'timeout';
  state.endedBy = mover;
  state.offer = null;
  if (hasMatingMaterial(state.board, opp[0], state.variant)) {
    state.winner = opp;
    state.drawReason = null;
  } else {
    state.winner = null;
    state.drawReason = 'timeout vs insufficient material';
  }
  return true;
}

function canSetUp(state, userId) {
  if (state.online) return false;
  if (sameId(state.hostId, userId)) return true;
  // If the host is not playing, either seated player may choose; with nobody seated, anyone may.
  if (seatOf(state, state.hostId)) return false;
  return Boolean(seatOf(state, userId)) || (state.white == null && state.black == null);
}

/** Plays a legal move on the board: position, notation, repetition and result, but not the clock (mutates state). */
function playMove(state, move, legal) {
  const piece = move.drop ? state.turn + move.drop : state.board[move.from];
  let san = toSan(state, move, legal);
  const code = moveCode(move);
  const { captured, exploded, ...pos } = makeMove(state, move);
  Object.assign(state, pos);
  const nextLegal = legalMoves(state);
  const key = positionKey(state, nextLegal);
  state.repetitions[key] = (state.repetitions[key] || 0) + 1;
  evaluateEnd(state, nextLegal);
  if (state.status === 'checkmate') san += '#';
  else if (state.check) san += '+';
  state.lastMove = {
    from: move.drop ? null : sqName(move.from), to: sqName(move.to), san, piece, captured,
    promotion: move.promotion || null, color: colorName(piece[0]),
    rook: move.castle ? { from: sqName(move.rook), to: sqName(move.rookTo) } : null,
    exploded: exploded ? exploded.map(sqName) : null,
  };
  state.moves.push(san);
  state.codes.push(code);
}

/** Goes back `count` moves by replaying the game from the start (mutates state). */
function undoMoves(state, count, t) {
  const codes = state.codes.slice(0, Math.max(0, state.codes.length - count));
  stopClock(state, t);
  placePosition(state, state.startFen, state.variant);
  for (const code of codes) {
    const legal = legalMoves(state);
    playMove(state, moveFromCode(legal, code), legal);
  }
  if (state.clock) state.clock.turnStartedAt = codes.length ? t : null;
  state.offer = null;
}

function endAsDraw(state, reason, t) {
  stopClock(state, t);
  state.status = 'draw';
  state.winner = null;
  state.drawReason = reason;
  state.offer = null;
}

function chooseSetup(state, action) {
  const next = { ...state.setup };
  if (action.variant !== undefined) {
    if (!findVariant(action.variant)) fail('Unknown game mode.');
    next.variant = action.variant;
  }
  if (action.timeControl !== undefined) {
    if (!findTimeControl(action.timeControl)) fail('Unknown time control.');
    next.timeControl = action.timeControl;
  }
  if (action.rated !== undefined) next.rated = Boolean(action.rated);
  return next;
}

function chessApply(prev, userId, action) {
  const type = action && action.type;
  const seat = seatOf(prev, userId);
  const t = now();
  const state = cloneChess(prev);
  // Any action first checks whether the side to move has flagged.
  const flagged = applyFlag(state, t);

  if (type === 'flag') return flagged ? state : prev;
  // A move or resignation that arrives after the flag fell is dropped; the timeout stands.
  if (flagged && ['move', 'botMove', 'resign', 'offer', 'answer'].includes(type)) return state;

  const over = CHESS_ENDED.has(state.status);
  const started = state.status === 'playing' && state.codes.length > 0;

  // 'timeControl' is what older pages send.
  if (type === 'setup' || type === 'timeControl') {
    const setup = chooseSetup(state, type === 'setup' ? action : { timeControl: action.id ?? action.timeControl ?? '' });
    if (!canSetUp(state, userId)) fail('Only the host can change the game settings.');
    if (started) fail('Settings can only change before the first move.');
    // A finished game stays on screen as it was; the choice applies from the rematch.
    if (over) { state.setup = setup; return state; }
    const next = freshChessGame(state.white, state.black, state.hostId, setup);
    return Object.assign(next, { round: state.round, bot: state.bot });
  }

  if (type === 'side') {
    if (!canSetUp(state, userId)) fail('Only the host can change the game settings.');
    if (over || started) fail('Sides can only change before the first move.');
    const side = action.side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : action.side;
    if (side !== 'white' && side !== 'black') fail('Choose white or black.');
    if (!seat) fail('You are not seated.');
    if (seat !== side) [state.white, state.black] = [state.black, state.white];
    if (state.status === 'playing') startPlaying(state);
    return state;
  }

  if (type === 'addBot') {
    const level = BOT_LEVELS.find((l) => l.id === Number(action.level));
    if (!level) fail('Choose a computer level.');
    if (!seat) fail('Take a seat first.');
    if (started) fail('The computer can only change before the first move.');
    const seatForBot = otherSeat(seat);
    if (state[seatForBot] != null && !state.bot) fail('Both seats are taken.');
    state[seatForBot] = BOT_ID;
    state.bot = { level: level.id };
    if (state.status === 'waiting') { startPlaying(state); return evaluateEnd(state); }
    return state;
  }

  if (type === 'removeBot') {
    if (!seat || !state.bot) fail('You are not playing the computer.');
    if (started) fail('Finish or resign the game first.');
    state[otherSeat(seat)] = null;
    state.bot = null;
    if (!over) { state.status = 'waiting'; state.players = null; }
    return state;
  }

  if (type === 'join') {
    if (seat) fail('You already have a seat.');
    if (state.white == null) state.white = userId;
    else if (state.black == null) state.black = userId;
    else fail('Both seats are taken.');
    if (state.status === 'waiting' && bothSeated(state)) {
      startPlaying(state);
      return evaluateEnd(state);
    }
    return state;
  }

  if (type === 'leave') {
    if (!seat) fail('You are not seated.');
    const opponent = otherSeat(seat);
    if (state.bot) { // the computer doesn't stay behind on its own
      stopClock(state, t);
      state.white = null;
      state.black = null;
      state.bot = null;
      if (!over) { state.status = 'abandoned'; state.endedBy = seat; }
      return state;
    }
    if (over) {
      state[seat] = null;
      return state;
    }
    if (state.status === 'waiting') {
      state[seat] = null;
      if (state[opponent] == null) { state.status = 'abandoned'; state.endedBy = seat; }
      return state;
    }
    stopClock(state, t);
    state.status = 'abandoned';
    state.winner = opponent;
    state.endedBy = seat;
    state.offer = null;
    state[seat] = null;
    return state;
  }

  if (type === 'resign') {
    if (!seat) fail('Only players can resign.');
    if (over) fail('The game is already over.');
    if (state.status !== 'playing') fail('The game has not started yet.');
    stopClock(state, t);
    state.status = 'resigned';
    state.winner = otherSeat(seat);
    state.endedBy = seat;
    state.offer = null;
    return state;
  }

  if (type === 'offer') {
    const kind = action.offer;
    if (kind !== 'draw' && kind !== 'takeback') fail('Unknown action.');
    if (!seat || state.status !== 'playing') fail('There is no game to do that in.');
    const back = seat === colorName(state.turn) ? 2 : 1;
    if (kind === 'takeback') {
      if (state.codes.length < back) fail('You have no move to take back.');
      if (state.bot) { undoMoves(state, back, t); return state; }
      if (state.rated && ratingCategory(state.variant, state.timeControl)) fail('Moves can’t be taken back in rated games.');
    } else if (state.bot) fail('The computer never agrees to a draw.');
    if (state.offer) {
      if (state.offer.by !== seat && state.offer.kind === 'draw' && kind === 'draw') { endAsDraw(state, 'agreement', t); return state; }
      fail(state.offer.by === seat ? 'You already asked. Wait for an answer.' : 'Answer your opponent first.');
    }
    const mark = `${seat}:${kind}`;
    if (state.offered[mark] === state.codes.length) fail('You already asked on this move.');
    state.offered[mark] = state.codes.length;
    state.offer = { kind, by: seat, back };
    return state;
  }

  if (type === 'answer') {
    if (!state.offer || state.status !== 'playing') fail('There is nothing to answer any more.');
    if (!seat) fail('Only players can answer.');
    const { kind, by, back } = state.offer;
    if (by === seat && action.accept) fail('Your opponent has to answer.');
    if (!action.accept) state.offer = null;
    else if (kind === 'draw') endAsDraw(state, 'agreement', t);
    else undoMoves(state, back, t);
    return state;
  }

  if (type === 'rematch') {
    if (!over) fail('The game is still in progress.');
    if (!seat && (state.white != null || state.black != null)) fail('Only players can start a rematch.');
    let { white, black } = state;
    if (white != null && black != null) [white, black] = [black, white];
    else if (white == null) [white, black] = [black ?? userId, null];
    const next = freshChessGame(white, black, state.hostId, state.setup);
    return Object.assign(next, { round: (state.round || 1) + 1, bot: state.bot, online: state.online, people: state.people });
  }

  if (type === 'move' || type === 'botMove') {
    if (over) fail('The game is over.');
    if (state.status !== 'playing') fail('Waiting for an opponent to join.');
    if (!seat) fail('You are not playing in this game.');
    const byBot = type === 'botMove';
    if (byBot && !state.bot) fail('You are not playing the computer.');
    const mover = byBot ? otherSeat(seat) : seat;
    if (byBot && Number(action.ply) !== state.codes.length) return prev; // worked out for an earlier position
    if (mover !== colorName(state.turn)) fail('It is not your turn.');
    const legal = legalMoves(state);
    let move;
    if (byBot) {
      move = moveFromCode(legal, String(action.code || ''));
      if (!move) fail('Illegal move.');
    } else {
      const promotion = action.promotion ? String(action.promotion).toLowerCase() : null;
      if (promotion && !promotionsFor(state.variant).includes(promotion)) fail('Invalid promotion piece.');
      if (sqIndex(action.to) < 0 || (!action.drop && sqIndex(action.from) < 0)) fail('Invalid square.');
      if (!action.drop) {
        const piece = state.board[sqIndex(action.from)];
        if (!piece || piece[0] !== state.turn) fail('There is none of your pieces on that square.');
      }
      move = pickMove(legal, { from: action.from, to: action.to, promotion, drop: action.drop });
      if (!move) {
        const pseudo = pickMove(pseudoMoves(state), { from: action.from, to: action.to, drop: action.drop });
        if (pseudo && state.variant === 'antichess') fail('You have to capture when you can.');
        fail(pseudo ? (state.check ? 'You must get out of check.' : 'That move would leave your king in check.') : 'Illegal move.');
      }
    }
    // Clock: charge the mover and add the increment. White's first move starts the clocks.
    const { clock } = state;
    if (clock && clock.turnStartedAt != null) {
      clock[mover] = Math.max(0, clock[mover] - Math.max(0, t - clock.turnStartedAt)) + clock.incrementMs;
    }
    playMove(state, move, legal);
    // Moving on turns down the other side's offer, and settles a takeback you asked for yourself.
    if (state.offer && (state.offer.by !== mover || state.offer.kind === 'takeback')) state.offer = null;
    if (clock) clock.turnStartedAt = state.status === 'playing' ? t : null;
    return state;
  }

  fail('Unknown action.');
  return state;
}

function chessPublic(state, viewerId) {
  const seat = seatOf(state, viewerId);
  const board = [];
  for (let r = 0; r < 8; r += 1) board.push(state.board.slice(r * 8, r * 8 + 8));
  const legal = {};
  const castles = [];
  const allow = (from, to) => {
    if (!legal[from]) legal[from] = [];
    if (!legal[from].includes(to)) legal[from].push(to);
  };
  if (state.status === 'playing' && seat === colorName(state.turn)) {
    const moves = legalMoves(state);
    for (const m of moves) {
      if (m.drop) allow(`${m.drop}@`, sqName(m.to));
      else if (!m.castle) allow(sqName(m.from), sqName(m.to));
      else {
        castles.push(sqName(m.rook));
        if (m.to !== m.from) allow(sqName(m.from), sqName(m.to));
        if (state.variant === 'chess960') allow(sqName(m.from), sqName(m.rook));
      }
    }
  }
  const rights = { white: [], black: [] };
  for (const right of state.castling) rights[right === right.toUpperCase() ? 'white' : 'black'].push(sqName(state.rooks[right]));
  const k = state.check ? kingSquare(state.board, state.turn) : -1;
  const clock = state.clock || null;
  const setUp = canSetUp(state, viewerId) && (state.status !== 'playing' || state.codes.length === 0);
  const seatInfo = (id) => (id == null ? null : sameId(id, BOT_ID) ? { id: BOT_ID, bot: state.bot?.level || 3 } : { id });
  return {
    game: 'chess',
    board,
    variant: state.variant,
    startFen: state.startFen,
    codes: state.codes.slice(),
    setup: { ...state.setup },
    rated: Boolean(state.rated && !state.bot && ratingCategory(state.variant, state.timeControl)),
    category: ratingCategory(state.variant, state.timeControl),
    ratingChange: state.ratingChange || null,
    gameId: state.gameId || null,
    online: Boolean(state.online),
    people: state.people || null,
    turn: colorName(state.turn),
    seats: { white: seatInfo(state.white), black: seatInfo(state.black) },
    mySeat: seat,
    hostId: state.hostId,
    bot: state.bot ? { ...state.bot } : null,
    offer: state.offer ? { kind: state.offer.kind, by: state.offer.by } : null,
    status: state.status,
    winner: state.winner,
    drawReason: state.drawReason,
    winReason: state.winReason,
    endedBy: state.endedBy,
    check: state.check,
    checkSquare: k >= 0 ? sqName(k) : null,
    checks: state.checks ? { white: state.checks.w, black: state.checks.b } : null,
    pockets: state.pockets ? { white: { ...state.pockets.w }, black: { ...state.pockets.b } } : null,
    lastMove: state.lastMove,
    moves: state.moves.slice(),
    moveNumber: state.fullmove,
    legalMoves: legal,
    castles,
    castleRooks: rights,
    round: state.round || 1,
    timeControl: state.timeControl || 'unlimited',
    canSetTimeControl: setUp,
    clock: clock ? {
      initialMs: clock.initialMs,
      incrementMs: clock.incrementMs,
      white: clock.white,
      black: clock.black,
      turnStartedAt: clock.turnStartedAt,
      running: clock.turnStartedAt != null && state.status === 'playing',
    } : null,
    serverNow: now(),
  };
}

function chessSummary(state) {
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const text = () => {
    switch (state.status) {
      case 'waiting': return 'Waiting for an opponent';
      case 'playing': return `${cap(colorName(state.turn))} to move${state.check ? ' (check)' : ''}`;
      case 'checkmate': return `Checkmate — ${cap(state.winner)} wins`;
      case 'variant': return `${cap(state.winner)} wins — ${state.winReason}`;
      case 'stalemate': return 'Stalemate — draw';
      case 'draw': return `Draw — ${state.drawReason || 'agreed'}`;
      case 'resigned': return `${cap(state.endedBy)} resigned — ${cap(state.winner)} wins`;
      case 'abandoned': return state.winner ? `${cap(state.endedBy)} left — ${cap(state.winner)} wins` : 'Game abandoned';
      case 'timeout': return state.winner ? `${cap(state.endedBy)} ran out of time — ${cap(state.winner)} wins` : 'Draw — timeout vs insufficient material';
      default: return 'Chess';
    }
  };
  return state.variant === 'standard' ? text() : `${findVariant(state.variant).name} · ${text()}`;
}

const chess = {
  id: 'chess',
  name: 'Mooted Chess',
  description: 'Eight game modes, rankings and a computer to play.',
  minPlayers: 1,
  maxPlayers: 2,
  createState: ({ hostId } = {}) => freshChessGame(hostId ?? null, null, hostId ?? null),
  applyAction: chessApply,
  publicState: chessPublic,
  summary: chessSummary,
};

// ---------------------------------------------------------------------------
// WordGuess
// ---------------------------------------------------------------------------
const MAX_GUESSES = 7;
const DICTIONARY = new Set([...ANSWERS, ...VALID]);
const RANK = { out: 1, near: 2, placed: 3 };

/** Score a guess against an answer with proper duplicate-letter handling. */
export function scoreGuess(answer, guess) {
  const result = Array(5).fill('out');
  const remaining = {};
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === answer[i]) result[i] = 'placed';
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i += 1) {
    if (result[i] === 'placed') continue;
    if (remaining[guess[i]] > 0) {
      result[i] = 'near';
      remaining[guess[i]] -= 1;
    }
  }
  return result;
}

function pickAnswer(random, avoid) {
  const rnd = typeof random === 'function' ? random : Math.random;
  let word = ANSWERS[Math.floor(rnd() * ANSWERS.length) % ANSWERS.length];
  if (word === avoid) word = ANSWERS[(ANSWERS.indexOf(word) + 1 + Math.floor(rnd() * (ANSWERS.length - 1))) % ANSWERS.length];
  return word;
}

function wordGuessFresh(hostId, random, round = 1, avoid = null) {
  return {
    game: 'wordguess',
    hostId: hostId ?? null,
    answer: pickAnswer(random, avoid),
    players: {},
    order: [],
    winnerId: null,
    solvers: [],
    status: 'playing',
    round,
    roundStartedAt: null, // first guess of the round
    finishedAt: null,
    seed: Math.floor((typeof random === 'function' ? random : Math.random)() * 1e9),
  };
}

function wordGuessFinished(state) {
  const ids = Object.keys(state.players);
  return ids.length > 0 && ids.every((id) => state.players[id].done);
}

function finishIfDone(state, t) {
  if (state.status !== 'finished' && wordGuessFinished(state)) {
    state.status = 'finished';
    state.finishedAt = t;
  }
  return state;
}

function wordGuessApply(prev, userId, action) {
  const type = action && action.type;
  const t = now();
  if (type === 'rematch') {
    if (prev.status !== 'finished' && !sameId(prev.hostId, userId)) fail('Wait for everyone to finish first.');
    // Derive the next pick from the stored seed so rematches stay deterministic per game.
    let seed = (prev.seed || 1) >>> 0;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return wordGuessFresh(prev.hostId, random, (prev.round || 1) + 1, prev.answer);
  }

  const key = String(userId);
  if (type === 'leave') {
    const p = prev.players[key];
    if (!p || p.done) return prev;
    const state = { ...prev, players: { ...prev.players, [key]: { ...p, done: true, left: true, finishedAt: t } } };
    return finishIfDone(state, t);
  }

  if (type !== 'guess') fail('Unknown action.');
  if (prev.status === 'finished') fail('This round is over.');
  const word = String(action.word ?? '').trim().toLowerCase();
  if (word.length !== 5) fail('Guesses must be 5 letters.');
  if (!/^[a-z]{5}$/.test(word)) fail('Only letters A–Z are allowed.');
  if (!DICTIONARY.has(word)) fail('That isn’t a word we know.');
  const existing = prev.players[key];
  if (existing && existing.solved) fail('You already solved it.');
  if (existing && existing.done) fail('You are out of guesses.');
  const player = existing
    ? { ...existing, guesses: existing.guesses.slice() }
    : { id: userId, guesses: [], solved: false, done: false, left: false, joinedAt: prev.order.length, startedAt: t, solvedAt: null, finishedAt: null };
  const result = scoreGuess(prev.answer, word);
  player.guesses.push({ word, result, at: t });
  if (word === prev.answer) {
    player.solved = true;
    player.done = true;
    player.solvedAt = t;
    player.finishedAt = t;
  } else if (player.guesses.length >= MAX_GUESSES) {
    player.done = true;
    player.finishedAt = t;
  }
  const state = {
    ...prev,
    players: { ...prev.players, [key]: player },
    order: existing ? prev.order : [...prev.order, userId],
    solvers: prev.solvers.slice(),
    roundStartedAt: prev.roundStartedAt ?? t,
  };
  if (player.solved) {
    // Solve time is measured from the round's first guess, like the round timer.
    state.solvers.push({ id: userId, guesses: player.guesses.length, ms: t - state.roundStartedAt });
    if (state.winnerId == null) state.winnerId = userId;
  }
  return finishIfDone(state, t);
}

function wordGuessPublic(state, viewerId) {
  const me = state.players[String(viewerId)] || null;
  const keyboard = {};
  if (me) {
    for (const g of me.guesses) {
      for (let i = 0; i < 5; i += 1) {
        const letter = g.word[i];
        const res = g.result[i];
        if (!keyboard[letter] || RANK[res] > RANK[keyboard[letter]]) keyboard[letter] = res;
      }
    }
  }
  const reveal = state.status === 'finished' || Boolean(me && me.done);
  const others = state.order
    .filter((id) => !sameId(id, viewerId))
    .map((id) => {
      const p = state.players[String(id)];
      return {
        id: p.id,
        rows: p.guesses.map((g) => g.result.slice()),
        guessCount: p.guesses.length,
        solved: p.solved,
        done: p.done,
        left: Boolean(p.left),
        startedAt: p.startedAt ?? null,
        solvedAt: p.solvedAt ?? null,
        finishedAt: p.finishedAt ?? null,
      };
    });
  return {
    game: 'wordguess',
    status: state.status,
    round: state.round || 1,
    hostId: state.hostId,
    maxGuesses: MAX_GUESSES,
    wordLength: 5,
    winnerId: state.winnerId,
    solvers: state.solvers.map((s) => ({ ...s })),
    me: {
      id: viewerId,
      guesses: me ? me.guesses.map((g) => ({ word: g.word, result: g.result.slice() })) : [],
      solved: Boolean(me && me.solved),
      done: Boolean(me && me.done),
      startedAt: me?.startedAt ?? null,
      solvedAt: me?.solvedAt ?? null,
      finishedAt: me?.finishedAt ?? null,
    },
    keyboard,
    others,
    playerCount: state.order.length,
    answer: reveal ? state.answer : null,
    roundStartedAt: state.roundStartedAt ?? null,
    finishedAt: state.finishedAt ?? null,
    serverNow: now(),
  };
}

function wordGuessSummary(state) {
  if (state.status === 'finished') return state.winnerId != null ? 'Round over — solved' : 'Round over — nobody solved it';
  const active = Object.values(state.players).filter((p) => !p.done).length;
  if (!state.order.length) return 'Waiting for the first guess';
  if (state.winnerId != null) return `Solved! ${active} still guessing`;
  return `${active} player${active === 1 ? '' : 's'} guessing`;
}

const wordguess = {
  id: 'wordguess',
  name: 'Mooted WordGuess',
  description: 'Everyone races to crack the same five-letter word. Seven tries each.',
  minPlayers: 1,
  maxPlayers: 25,
  createState: ({ hostId, random } = {}) => wordGuessFresh(hostId, random),
  applyAction: wordGuessApply,
  publicState: wordGuessPublic,
  summary: wordGuessSummary,
};

export const GAMES = { chess, wordguess };
export const gameList = [chess, wordguess];
export default GAMES;
