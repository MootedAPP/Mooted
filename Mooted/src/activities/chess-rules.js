// Mooted Chess rules: move generation, results and notation for every game mode.
// Pure functions, no DOM and no clock. Used by the server (games.js), the board (ActivityViews.jsx)
// and the computer player (chess-worker.js).
//
// Board: flat array of 64 squares, index 0 = a8, 7 = h8, 56 = a1, 63 = h1.
// Pieces are strings like 'wP', 'bK'; empty squares are null.
export const FILES = 'abcdefgh';
export const sqName = (i) => FILES[i & 7] + (8 - (i >> 3));
export const sqIndex = (s) => (typeof s === 'string' && /^[a-h][1-8]$/.test(s) ? (8 - Number(s[1])) * 8 + FILES.indexOf(s[0]) : -1);
export const other = (c) => (c === 'w' ? 'b' : 'w');
export const colorName = (c) => (c === 'w' ? 'white' : 'black');

export const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
export const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
export const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
export const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const PROMOS = ['q', 'r', 'b', 'n'];
const ANTI_PROMOS = [...PROMOS, 'k'];
export const promotionsFor = (variant) => (variant === 'antichess' ? ANTI_PROMOS : PROMOS);
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const HORDE_FEN = 'rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq - 0 1';
const DROPS = ['P', 'N', 'B', 'R', 'Q'];
const CENTRE = [27, 28, 35, 36]; // d5 e5 d4 e4

export const CHESS_VARIANTS = [
  { id: 'standard', name: 'Standard', short: 'Classic chess', rules: 'The classic game. Checkmate the king to win.' },
  { id: 'chess960', name: 'Chess960', short: 'Shuffled back row', rules: 'The back row starts in a random order, the same for both players. To castle, tap your king and then the rook.' },
  { id: 'koth', name: 'King of the Hill', short: 'Race to the centre', rules: 'Win by checkmate, or by moving your king to one of the four centre squares.' },
  { id: 'threecheck', name: 'Three-check', short: 'Check three times', rules: 'Win by checkmate, or by giving check three times.' },
  { id: 'crazyhouse', name: 'Crazyhouse', short: 'Drop captured pieces', rules: 'Pieces you capture join your side. On your turn you can place one on any empty square. Pawns can’t go on the first or last row.' },
  { id: 'atomic', name: 'Atomic', short: 'Captures explode', rules: 'Every capture blows up the pieces around it, apart from pawns. Win by checkmate or by blowing up the king. Kings can’t capture.' },
  { id: 'antichess', name: 'Antichess', short: 'Lose everything', rules: 'Lose all your pieces, or run out of moves, to win. If you can capture, you have to. The king is an ordinary piece.' },
  { id: 'horde', name: 'Horde', short: '36 pawns attack', rules: 'White has 36 pawns and wins by checkmate. Black wins by capturing every white piece.' },
];
export const findVariant = (id) => CHESS_VARIANTS.find((v) => v.id === id);

const HOME = { K: 56, Q: 56, k: 0, q: 0 }; // first square of each side's back row
const rightColor = (right) => (right === right.toUpperCase() ? 'w' : 'b');
const emptyPocket = () => ({ P: 0, N: 0, B: 0, R: 0, Q: 0 });

/** The outermost rook on each side of the king, for every castling right. */
function castlingRooks(board, rights) {
  const rooks = {};
  for (const right of rights) {
    const c = rightColor(right);
    const home = HOME[right];
    const king = board.indexOf(c + 'K');
    const isK = right.toUpperCase() === 'K';
    const files = isK ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const file = king >= home && king < home + 8
      ? files.find((f) => board[home + f] === c + 'R' && (isK ? home + f > king : home + f < king))
      : undefined;
    rooks[right] = home + (file ?? files[0]);
  }
  return rooks;
}

export function parseFen(fen, variant = 'standard') {
  const [placement, turn = 'w', castling = '-', ep = '-', half = '0', full = '1'] = String(fen).trim().split(/\s+/);
  const board = [];
  for (const row of placement.split('/')) {
    for (const ch of row) {
      if (/\d/.test(ch)) for (let k = 0; k < Number(ch); k += 1) board.push(null);
      else board.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase());
    }
  }
  if (board.length !== 64) throw new Error('Bad FEN');
  const rights = castling === '-' || variant === 'antichess' ? '' : castling;
  return {
    variant,
    board,
    turn: turn === 'b' ? 'b' : 'w',
    castling: rights,
    rooks: castlingRooks(board, rights),
    ep: ep === '-' ? null : sqIndex(ep),
    halfmove: Number(half) || 0,
    fullmove: Number(full) || 1,
    pockets: variant === 'crazyhouse' ? { w: emptyPocket(), b: emptyPocket() } : null,
    promoted: [],
    checks: variant === 'threecheck' ? { w: 0, b: 0 } : null,
  };
}

/** Starting position for a mode. Chess960 picks one of its 960 back rows. */
export function startFenFor(variant, random = Math.random) {
  if (variant === 'horde') return HORDE_FEN;
  if (variant !== 'chess960') return START_FEN;
  const row = Array(8).fill(null);
  const pick = (list) => list[Math.floor(random() * list.length) % list.length];
  const free = () => row.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  row[pick([0, 2, 4, 6])] = 'b';
  row[pick([1, 3, 5, 7])] = 'b';
  row[pick(free())] = 'q';
  row[pick(free())] = 'n';
  row[pick(free())] = 'n';
  const [r1, k, r2] = free();
  row[r1] = 'r'; row[k] = 'k'; row[r2] = 'r';
  const back = row.join('');
  return `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w KQkq - 0 1`;
}

export function isAttacked(board, idx, by, ignoreKing = false) {
  const r = idx >> 3;
  const f = idx & 7;
  const at = (rr, ff) => (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 ? board[rr * 8 + ff] : undefined);
  // Pawns: a white pawn attacks toward lower row indexes.
  const pr = by === 'w' ? r + 1 : r - 1;
  if (at(pr, f - 1) === by + 'P' || at(pr, f + 1) === by + 'P') return true;
  for (const [dr, df] of KNIGHT) if (at(r + dr, f + df) === by + 'N') return true;
  if (!ignoreKing) for (const [dr, df] of KING) if (at(r + dr, f + df) === by + 'K') return true;
  const slide = (dirs, types) => {
    for (const [dr, df] of dirs) {
      let rr = r + dr;
      let ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        const p = board[rr * 8 + ff];
        if (p) {
          if (p[0] === by && types.includes(p[1])) return true;
          break;
        }
        rr += dr;
        ff += df;
      }
    }
    return false;
  };
  return slide(DIAG, 'BQ') || slide(ORTHO, 'RQ');
}

export const kingSquare = (board, c) => board.indexOf(c + 'K');
const touching = (a, b) => Math.abs((a >> 3) - (b >> 3)) <= 1 && Math.abs((a & 7) - (b & 7)) <= 1;

/** Would the king of colour `c` be in check on `sq`? */
function kingAttacked(pos, sq, c) {
  if (pos.variant !== 'atomic') return isAttacked(pos.board, sq, other(c));
  // Atomic kings can't capture, so they may stand next to each other, and then neither can be taken safely.
  const enemy = kingSquare(pos.board, other(c));
  return enemy >= 0 && !touching(sq, enemy) && isAttacked(pos.board, sq, other(c), true);
}

export function inCheck(pos, c = pos.turn) {
  if (pos.variant === 'antichess') return false;
  const k = kingSquare(pos.board, c);
  return k >= 0 && kingAttacked(pos, k, c);
}

/** Squares from a to b, both included (same row). */
const span = (a, b) => { const out = []; for (let i = Math.min(a, b); i <= Math.max(a, b); i += 1) out.push(i); return out; };

function castlingMoves(pos, king, add) {
  const { board, turn: c } = pos;
  if (pos.variant === 'antichess' || !pos.castling || inCheck(pos)) return;
  for (const right of c === 'w' ? 'KQ' : 'kq') {
    if (!pos.castling.includes(right)) continue;
    const home = HOME[right];
    const rook = pos.rooks[right];
    if (king < home || king > home + 7 || board[rook] !== c + 'R') continue;
    const isK = right.toUpperCase() === 'K';
    const to = home + (isK ? 6 : 2);
    const rookTo = home + (isK ? 5 : 3);
    const clear = [...span(king, to), ...span(rook, rookTo)].every((i) => i === king || i === rook || !board[i]);
    if (clear && span(king, to).every((i) => !kingAttacked(pos, i, c))) add(king, to, { castle: isK ? 'K' : 'Q', rook, rookTo });
  }
}

export function pseudoMoves(pos) {
  const { board, turn: c } = pos;
  const moves = [];
  const promos = promotionsFor(pos.variant);
  const add = (from, to, extra) => moves.push({ from, to, ...extra });
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p || p[0] !== c) continue;
    const r = i >> 3;
    const f = i & 7;
    const type = p[1];
    if (type === 'P') {
      const dir = c === 'w' ? -1 : 1;
      const startRow = c === 'w' ? 6 : 1;
      const lastRow = c === 'w' ? 0 : 7;
      const pushPawn = (to, extra) => {
        if ((to >> 3) === lastRow) for (const promotion of promos) add(i, to, { ...extra, promotion });
        else add(i, to, extra);
      };
      const r1 = r + dir;
      if (r1 >= 0 && r1 < 8 && !board[r1 * 8 + f]) {
        pushPawn(r1 * 8 + f);
        const r2 = r + 2 * dir;
        // The horde's pawns on the first row may also take a double step (without en passant).
        const hordeFirst = pos.variant === 'horde' && c === 'w' && r === 7;
        if ((r === startRow || hordeFirst) && !board[r2 * 8 + f]) add(i, r2 * 8 + f, hordeFirst ? undefined : { double: true });
      }
      for (const df of [-1, 1]) {
        const ff = f + df;
        if (ff < 0 || ff > 7 || r1 < 0 || r1 > 7) continue;
        const to = r1 * 8 + ff;
        const target = board[to];
        if (target && target[0] !== c) pushPawn(to, { capture: true });
        else if (!target && pos.ep === to) add(i, to, { capture: true, enPassant: true });
      }
      continue;
    }
    if (type === 'N' || type === 'K') {
      for (const [dr, df] of type === 'N' ? KNIGHT : KING) {
        const rr = r + dr;
        const ff = f + df;
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
        const to = rr * 8 + ff;
        const target = board[to];
        if (!target) add(i, to);
        else if (target[0] !== c) add(i, to, { capture: true });
      }
      if (type === 'K') castlingMoves(pos, i, add);
      continue;
    }
    const dirs = type === 'B' ? DIAG : type === 'R' ? ORTHO : [...DIAG, ...ORTHO];
    for (const [dr, df] of dirs) {
      let rr = r + dr;
      let ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        const to = rr * 8 + ff;
        const target = board[to];
        if (!target) add(i, to);
        else {
          if (target[0] !== c) add(i, to, { capture: true });
          break;
        }
        rr += dr;
        ff += df;
      }
    }
  }
  if (pos.pockets) {
    for (const drop of DROPS) {
      if (!pos.pockets[c][drop]) continue;
      for (let to = drop === 'P' ? 8 : 0; to < (drop === 'P' ? 56 : 64); to += 1) if (!board[to]) add(-1, to, { drop });
    }
  }
  return moves;
}

export function makeMove(pos, m) {
  const board = pos.board.slice();
  const c = pos.turn;
  const piece = m.drop ? c + m.drop : board[m.from];
  let captured = m.castle || m.drop ? null : board[m.to];
  let capturedAt = captured ? m.to : -1;
  let { promoted, pockets, castling } = pos;
  let exploded = null;
  if (m.castle) {
    board[m.from] = null;
    board[m.rook] = null;
    board[m.to] = piece;
    board[m.rookTo] = c + 'R';
  } else {
    if (!m.drop) board[m.from] = null;
    board[m.to] = m.promotion ? c + m.promotion.toUpperCase() : piece;
    if (m.enPassant) {
      capturedAt = (m.from >> 3) * 8 + (m.to & 7);
      captured = board[capturedAt];
      board[capturedAt] = null;
    }
  }
  if (captured && pos.variant === 'atomic') {
    exploded = [m.to];
    board[m.to] = null;
    for (const [dr, df] of KING) {
      const rr = (m.to >> 3) + dr;
      const ff = (m.to & 7) + df;
      if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
      const i = rr * 8 + ff;
      if (board[i] && board[i][1] !== 'P') { board[i] = null; exploded.push(i); }
    }
  }
  if (pockets) {
    const mine = { ...pockets[c] };
    if (m.drop) mine[m.drop] -= 1;
    if (captured) mine[promoted.includes(capturedAt) ? 'P' : captured[1]] += 1; // a promoted piece goes back to being a pawn
    pockets = { ...pockets, [c]: mine };
    const wasPromoted = m.promotion || promoted.includes(m.from);
    promoted = promoted.filter((i) => i !== m.from && i !== m.to);
    if (wasPromoted) promoted.push(m.to);
  }
  if (castling) {
    if (piece[1] === 'K') castling = castling.replace(c === 'w' ? /[KQ]/g : /[kq]/g, '');
    for (const right of castling) {
      const rook = pos.rooks[right];
      if (m.to === rook || board[rook] !== rightColor(right) + 'R') castling = castling.replace(right, '');
    }
  }
  const next = {
    variant: pos.variant,
    board,
    turn: other(c),
    castling,
    rooks: pos.rooks,
    ep: m.double ? (m.from + m.to) / 2 : null,
    halfmove: piece[1] === 'P' || captured || m.drop ? 0 : pos.halfmove + 1,
    fullmove: c === 'b' ? pos.fullmove + 1 : pos.fullmove,
    pockets,
    promoted,
    checks: pos.checks,
    captured: captured || null,
    exploded,
  };
  if (next.checks && inCheck(next)) next.checks = { ...next.checks, [c]: next.checks[c] + 1 };
  return next;
}

export function legalMoves(pos) {
  const moves = pseudoMoves(pos);
  const us = pos.turn;
  if (pos.variant === 'antichess') {
    const captures = moves.filter((m) => m.capture);
    return captures.length ? captures : moves;
  }
  if (pos.variant === 'atomic') {
    return moves.filter((m) => {
      if (m.capture && pos.board[m.from][1] === 'K') return false;
      const next = makeMove(pos, m);
      if (kingSquare(next.board, us) < 0) return false;
      return kingSquare(next.board, other(us)) < 0 || !inCheck(next, us);
    });
  }
  return moves.filter((m) => !inCheck(makeMove(pos, m), us));
}

export function positionKey(pos, legal = legalMoves(pos)) {
  const ep = legal.some((m) => m.enPassant) ? sqName(pos.ep) : '-';
  let key = pos.board.map((p) => p || '--').join('') + pos.turn + (pos.castling || '-') + ep;
  if (pos.checks) key += `+${pos.checks.w}${pos.checks.b}`;
  if (pos.pockets) key += `[${DROPS.map((t) => `${pos.pockets.w[t]}.${pos.pockets.b[t]}`).join()}]${[...pos.promoted].sort().join()}`;
  return key;
}

export function insufficientMaterial(board, variant = 'standard') {
  if (['koth', 'crazyhouse', 'antichess', 'horde'].includes(variant)) return false;
  if (variant === 'threecheck' || variant === 'atomic') return board.every((p) => !p || p[1] === 'K');
  const minors = [];
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p || p[1] === 'K') continue;
    if (p[1] === 'B' || p[1] === 'N') minors.push({ p, i });
    else return false; // pawn, rook or queen
  }
  if (minors.length <= 1) return true; // K v K, K+B v K, K+N v K
  // Bishops only, all on the same square colour, cannot mate.
  if (minors.every((m) => m.p[1] === 'B')) {
    const shade = (i) => ((i >> 3) + (i & 7)) % 2;
    return minors.every((m) => shade(m.i) === shade(minors[0].i));
  }
  return false;
}

/** False when `c` ('w' | 'b') could never win on the board, so the other side running out of time is a draw. */
export function hasMatingMaterial(board, c, variant = 'standard') {
  if (['koth', 'crazyhouse', 'antichess'].includes(variant)) return true;
  const pieces = board.filter((p) => p && p[0] === c && p[1] !== 'K');
  if (!pieces.length) return false;
  if (variant !== 'standard' && variant !== 'chess960') return true;
  return !(pieces.length === 1 && (pieces[0][1] === 'B' || pieces[0][1] === 'N'));
}

/**
 * How the position ended, or null while the game goes on:
 * { status: 'checkmate' | 'stalemate' | 'draw' | 'variant', winner: 'white' | 'black' | null, reason }
 */
export function gameResult(pos, legal = legalMoves(pos), repeated = 0) {
  const us = pos.turn;
  const them = other(us);
  const v = pos.variant;
  const win = (c, reason) => ({ status: 'variant', winner: colorName(c), reason });
  if (v === 'koth' && CENTRE.includes(kingSquare(pos.board, them))) return win(them, 'king reached the centre');
  if (v === 'threecheck' && pos.checks[them] >= 3) return win(them, 'three checks');
  if (v === 'atomic' && kingSquare(pos.board, us) < 0) return win(them, 'king blown up');
  if (v === 'horde' && !pos.board.some((p) => p && p[0] === 'w')) return win('b', 'horde captured');
  if (v === 'antichess' && !legal.length) return win(us, pos.board.some((p) => p && p[0] === us) ? 'no moves left' : 'all pieces lost');
  if (!legal.length) return inCheck(pos) ? { status: 'checkmate', winner: colorName(them) } : { status: 'stalemate', winner: null };
  if (insufficientMaterial(pos.board, v)) return { status: 'draw', winner: null, reason: 'insufficient material' };
  if (repeated >= 3) return { status: 'draw', winner: null, reason: 'threefold repetition' };
  if (pos.halfmove >= 100) return { status: 'draw', winner: null, reason: '50-move rule' };
  return null;
}

export function toSan(pos, m, legal) {
  if (m.drop) return `${m.drop}@${sqName(m.to)}`;
  if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
  const piece = pos.board[m.from];
  if (piece[1] === 'P') return (m.capture ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
  const rivals = legal.filter((o) => !o.castle && !o.drop && o.to === m.to && o.from !== m.from && pos.board[o.from] === piece);
  let dis = '';
  if (rivals.length) {
    const sameFile = rivals.some((o) => (o.from & 7) === (m.from & 7));
    const sameRank = rivals.some((o) => (o.from >> 3) === (m.from >> 3));
    if (!sameFile) dis = FILES[m.from & 7];
    else if (!sameRank) dis = String(8 - (m.from >> 3));
    else dis = sqName(m.from);
  }
  return piece[1] + dis + (m.capture ? 'x' : '') + sqName(m.to);
}

/** Short text form of a move: 'e2e4', 'e7e8q', 'N@f3'. Castling is king to rook, which is never ambiguous. */
export const moveCode = (m) => (m.drop ? `${m.drop}@${sqName(m.to)}` : sqName(m.from) + sqName(m.castle ? m.rook : m.to) + (m.promotion || ''));

/**
 * The legal move a player means, or null. Castling can be given as the king's destination or as the
 * king moving onto its own rook; when the destination is also an ordinary king move, the ordinary move wins.
 */
export function pickMove(legal, { from, to, promotion, drop }) {
  const t = sqIndex(to);
  if (t < 0) return null;
  if (drop) return legal.find((m) => m.drop === String(drop).toUpperCase() && m.to === t) || null;
  const f = sqIndex(from);
  if (f < 0) return null;
  const plain = legal.filter((m) => m.from === f && m.to === t && !m.castle);
  if (plain.length) return plain[0].promotion ? plain.find((m) => m.promotion === (promotion || 'q')) || null : plain[0];
  const castles = legal.filter((m) => m.castle && m.from === f);
  return castles.find((m) => m.rook === t) || (t !== f && castles.find((m) => m.to === t)) || null;
}

export function moveFromCode(legal, code) {
  if (code[1] === '@') return pickMove(legal, { drop: code[0], to: code.slice(2, 4) });
  return pickMove(legal, { from: code.slice(0, 2), to: code.slice(2, 4), promotion: code[4] });
}

/** Every position of a game, the start first: [{ pos, move }]. */
export function replayGame(startFen, variant, codes) {
  let pos = parseFen(startFen, variant);
  const out = [{ pos, move: null }];
  for (const code of codes) {
    const move = moveFromCode(legalMoves(pos), code);
    if (!move) break;
    pos = makeMove(pos, move);
    out.push({ pos, move });
  }
  return out;
}
