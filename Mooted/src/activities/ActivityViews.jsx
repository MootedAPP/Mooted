import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Crown, Delete, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Flag, Globe, Handshake, LineChart, MessageSquare, Palette, RefreshCw, RotateCcw, Search, Send, Settings2, Timer, Trophy, Undo2, UserPlus, Volume2, VolumeX, X, ArrowRight } from 'lucide-react';
import { BOT_ID, GAMES, premoveTargets } from './games.js';
import { legalMoves as movesIn, makeMove, moveCode, pickMove, promotionsFor, replayGame, sqName, toSan } from './chess-rules.js';
import { ONLINE_PLAY, botName } from './chess-options.js';
import { BOARD_THEMES, ChessReview, ChessSetup, ComputerFace, GameLabel, GRADES, isBadGrade, onlineRequest, ratingText, runReview, useBoardTheme, useChessWorker } from './chess-panels.jsx';
import { ChessHub, saveGameNote } from './chess-hub.jsx';
import { Avatar, BEAD_NEAR, ChessIcon, KNIGHT_PATH, WordGuessIcon, findPerson, sameId } from './activity-shared.jsx';
import './activities.css';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------
const runAction = (onAction, action) => Promise.resolve().then(() => onAction(action));

// The app disables CSS animations globally (quiet-motion.css), so all motion goes through the
// Web Animations API, which that rule cannot block.
import { prefersReducedMotion } from '../motion-preference.js';
/**
 * Runs a WAAPI animation. With reduced motion, plays `reducedFrames` instead (fades / colour
 * changes without movement), or nothing when no reduced version is given.
 */
function animateEl(el, frames, options, reducedFrames = null) {
  if (!el || typeof el.animate !== 'function') return null;
  const reduced = prefersReducedMotion();
  if (reduced && !reducedFrames) return null;
  try {
    return reduced
      ? el.animate(reducedFrames, { ...options, duration: Math.min(options?.duration ?? 200, 200) })
      : el.animate(frames, options);
  } catch { return null; }
}

/** One toast at a time; the same message again within ~2s just restarts the timer. */
function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(0);
  const last = useRef({ message: null, at: 0 });
  const nodeRef = useRef(null);
  const show = useCallback((message, { tone = 'default' } = {}) => {
    const text = String(message || 'Something went wrong');
    const now = Date.now();
    const repeat = last.current.message === text && now - last.current.at < 2000;
    last.current = { message: text, at: now };
    clearTimeout(timer.current);
    if (!repeat) setToast({ message: text, tone, key: now });
    else setToast((t) => t || { message: text, tone, key: now });
    timer.current = setTimeout(() => {
      const el = nodeRef.current;
      const fade = animateEl(el, [{ opacity: 1, transform: 'translate(-50%, 0)' }, { opacity: 0, transform: 'translate(-50%, -6px)' }],
        { duration: 160, easing: 'ease-in', fill: 'forwards' }, [{ opacity: 1 }, { opacity: 0 }]);
      if (fade) fade.onfinish = () => setToast(null);
      else setToast(null);
    }, tone === 'subtle' ? 1600 : 2200);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Entrance animation once per toast (keyed), never on unrelated re-renders.
  useLayoutEffect(() => {
    if (!toast) return;
    animateEl(nodeRef.current, [{ opacity: 0, transform: 'translate(-50%, -10px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }],
      { duration: 170, easing: 'cubic-bezier(.2,.8,.3,1)' }, [{ opacity: 0 }, { opacity: 1 }]);
  }, [toast?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const node = toast ? (
    <div key={toast.key} ref={nodeRef} className={`act-toast ${toast.tone === 'subtle' ? 'is-subtle' : ''}`} role="status">{toast.message}</div>
  ) : null;
  return [node, show];
}

/** Content-box size of an element, kept current with a ResizeObserver. */
function useElementSize() {
  const [node, setNode] = useState(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!node) return undefined;
    const measure = () => {
      // Layout size (clientWidth/Height), not getBoundingClientRect: the app shell may be
      // scaled with a CSS transform, and scaled sizes would make the board overflow.
      const r = { width: node.clientWidth, height: node.clientHeight };
      setSize((s) => (Math.abs(s.width - r.width) < 0.5 && Math.abs(s.height - r.height) < 0.5 ? s : { width: r.width, height: r.height }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);
  return [setNode, size];
}

/** Re-render every `ms` while `active`. setInterval keeps working where rAF is paused. */
function useTicker(active, ms) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setN((n) => (n + 1) % 1e9), ms);
    return () => clearInterval(id);
  }, [active, ms]);
}

/** Estimate of the server's clock, from the serverNow stamp in each public state. */
function useServerNow(serverNow) {
  const ref = useRef({ stamp: null, offset: 0 });
  if (serverNow && ref.current.stamp !== serverNow) ref.current = { stamp: serverNow, offset: serverNow - Date.now() };
  return useCallback(() => Date.now() + ref.current.offset, []);
}

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function formatClock(ms) {
  if (ms >= 10_000) return formatDuration(Math.ceil(ms / 1000) * 1000);
  const tenths = Math.max(0, Math.floor(ms / 100));
  return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
}

const formatTimeOfDay = (at) => {
  try { return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
};

// ---------------------------------------------------------------------------
// Sound effects: tiny Web Audio synths, no files. Muted state lives in localStorage.
// ---------------------------------------------------------------------------
const SOUND_KEY = 'mooted:activity-sounds';
const soundListeners = new Set();
let soundMuted = (() => { try { return globalThis.localStorage?.getItem(SOUND_KEY) === 'off'; } catch { return false; } })();
let audioCtx = null;
let audioOut = null;
let noiseBuffer = null;

function unlockAudio() {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      audioOut = audioCtx.createGain();
      audioOut.gain.value = 1;
      audioOut.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch { return null; }
  return audioCtx;
}

function setSoundMuted(muted) {
  soundMuted = muted;
  try { localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on'); } catch { /* storage unavailable */ }
  if (!muted) unlockAudio();
  soundListeners.forEach((fn) => fn());
}
const subscribeSound = (fn) => { soundListeners.add(fn); return () => soundListeners.delete(fn); };
const useSoundMuted = () => useSyncExternalStore(subscribeSound, () => soundMuted, () => false);

function tone(ctx, at, freq, dur, { type = 'sine', gain = 0.06, to = null, attack = 0.006 } = {}) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(audioOut);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

function noise(ctx, at, dur, { freq = 2000, q = 1, gain = 0.06 } = {}) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(audioOut);
  src.start(at);
  src.stop(at + dur + 0.03);
}

/**
 * A wooden "knock": a short band-passed noise click (the contact) plus a low triangle body whose
 * pitch sags as it decays (the board resonating). Deliberately unpitched-sounding: the DM chime
 * is a pair of sine tones (659.25 Hz → 880 Hz) and chess must never resemble it.
 */
function knock(c, t, { body = 220, gain = 0.075, bright = 1800, dur = 0.075 } = {}) {
  noise(c, t, 0.028, { freq: bright, q: 0.9, gain: gain * 1.1 });
  noise(c, t, 0.05, { freq: body * 3, q: 2.5, gain: gain * 0.5 });
  tone(c, t, body, dur, { type: 'triangle', gain: gain * 0.75, to: body * 0.72, attack: 0.002 });
}

const SOUNDS = {
  // Chess: percussive, like a piece placed on a wooden board.
  move: (c, t) => knock(c, t, { body: 230, gain: 0.07 }),
  capture: (c, t) => { knock(c, t, { body: 185, gain: 0.085, bright: 1400, dur: 0.085 }); knock(c, t + 0.065, { body: 160, gain: 0.075, bright: 1200, dur: 0.09 }); },
  castle: (c, t) => { knock(c, t, { body: 235, gain: 0.065 }); knock(c, t + 0.085, { body: 215, gain: 0.065 }); },
  check: (c, t) => { knock(c, t, { body: 260, gain: 0.075, bright: 2400, dur: 0.07 }); noise(c, t + 0.055, 0.018, { freq: 5200, q: 1.2, gain: 0.018 }); },
  turn: (c, t) => noise(c, t, 0.02, { freq: 4200, q: 1.4, gain: 0.022 }), // barely-there tick
  start: (c, t) => { knock(c, t, { body: 210, gain: 0.05 }); knock(c, t + 0.12, { body: 240, gain: 0.05 }); },
  // End of game: soft triangle motifs (no 659/880 pair, nothing like the DM chime).
  win: (c, t) => [392, 523, 659, 784].forEach((f, i) => tone(c, t + i * 0.09, f, 0.24, { type: 'triangle', gain: 0.055 })),
  lose: (c, t) => [440, 370, 311].forEach((f, i) => tone(c, t + i * 0.13, f, 0.28, { type: 'triangle', gain: 0.05 })),
  draw: (c, t) => { tone(c, t, 523, 0.18, { type: 'triangle', gain: 0.045 }); tone(c, t + 0.16, 494, 0.26, { type: 'triangle', gain: 0.04 }); },
  // WordGuess
  key: (c, t) => noise(c, t, 0.025, { freq: 3200, q: 0.9, gain: 0.04 }),
  tick: (c, t, res) => tone(c, t, res === 'placed' ? 784 : res === 'near' ? 587 : 349, 0.07, { type: 'triangle', gain: 0.045 }),
  solved: (c, t) => {
    [659, 784, 988, 1319].forEach((f, i) => tone(c, t + i * 0.08, f, 0.2, { type: 'triangle', gain: 0.055 }));
    [659, 988, 1319].forEach((f) => tone(c, t + 0.36, f, 0.5, { gain: 0.03 }));
  },
  buzz: (c, t) => { tone(c, t, 120, 0.17, { type: 'square', gain: 0.035, to: 95 }); tone(c, t, 127, 0.17, { type: 'sawtooth', gain: 0.02, to: 100 }); },
};

function playSound(name, delayMs = 0, arg) {
  if (soundMuted || !audioCtx || audioCtx.state !== 'running' || !audioOut) return;
  try { SOUNDS[name]?.(audioCtx, audioCtx.currentTime + 0.01 + Math.max(0, delayMs) / 1000, arg); } catch { /* ignore audio errors */ }
}

// ---------------------------------------------------------------------------
// Original SVG art: icons + thumbnails
// ---------------------------------------------------------------------------
function ChessThumbnail() {
  const squares = [];
  for (let r = 0; r < 6; r += 1) {
    for (let f = 0; f < 6; f += 1) {
      squares.push(<rect key={`${r}-${f}`} x={f * 22} y={r * 22} width="22" height="22" fill={(r + f) % 2 ? '#7d74ad' : '#d6d1ea'} />);
    }
  }
  return (
    <svg className="act-thumb-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="act-chess-thumb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2350" />
          <stop offset="1" stopColor="#625bea" />
        </linearGradient>
        <radialGradient id="act-chess-thumb-glow" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill="url(#act-chess-thumb-bg)" />
      <circle cx="160" cy="80" r="120" fill="url(#act-chess-thumb-glow)" />
      <g transform="translate(160 106) skewX(-18) scale(1 0.62) translate(-66 -66)">
        <rect x="-6" y="-6" width="144" height="144" rx="6" fill="#1b1830" opacity="0.55" />
        {squares}
      </g>
      <g transform="translate(118 16) scale(2.1)">
        <ellipse cx="22.5" cy="39" rx="15" ry="3" fill="#000" opacity="0.28" />
        <path d={KNIGHT_PATH} fill="#f5f3fb" stroke="#1d1a2b" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M28 12c2 3 3 7 3 12" fill="none" stroke="#b9b2dc" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="19" cy="13.5" r="1.2" fill="#1d1a2b" />
        <rect x="10" y="34" width="25" height="5" rx="2" fill="#f5f3fb" stroke="#1d1a2b" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

function WordGuessThumbnail() {
  const beads = [['M', 'placed'], ['O', 'near'], ['O', 'out'], ['N', 'near'], ['S', 'placed']];
  return (
    <svg className="act-thumb-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="act-wg-thumb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b2550" />
          <stop offset="1" stopColor="#1b1826" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#act-wg-thumb-bg)" />
      <circle cx="282" cy="24" r="62" fill="#7a72f5" opacity="0.16" />
      <circle cx="28" cy="166" r="52" fill={BEAD_NEAR} opacity="0.12" />
      {beads.map(([letter, mark], i) => (
        <g key={i} transform={`translate(${56 + i * 52} 90)`}>
          {mark === 'placed' && <rect x="-22" y="-22" width="44" height="44" rx="13" fill="#625bea" />}
          {mark === 'out' && <rect x="-22" y="-22" width="44" height="44" rx="13" fill="#36314a" />}
          {mark === 'near' && <rect x="-20.500" y="-20.500" width="41" height="41" rx="12" fill="none" stroke={BEAD_NEAR} strokeWidth="3" />}
          <text y="7.500" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="800" fontSize="21" fill={mark === 'out' ? '#7d778c' : mark === 'near' ? BEAD_NEAR : '#fff'}>{letter}</text>
        </g>
      ))}
    </svg>
  );
}

export const GAME_META = {
  chess: { id: 'chess', name: GAMES.chess.name, description: GAMES.chess.description, icon: ChessIcon, thumbnail: ChessThumbnail },
  wordguess: { id: 'wordguess', name: GAMES.wordguess.name, description: GAMES.wordguess.description, icon: WordGuessIcon, thumbnail: WordGuessThumbnail },
};

// ---------------------------------------------------------------------------
// Chess pieces (original, built from simple shapes; viewBox 45x45)
// ---------------------------------------------------------------------------
function PieceShape({ type, detail }) {
  const base = <rect x="10" y="34.5" width="25" height="5" rx="2" />;
  switch (type) {
    case 'P':
      return (<>
        <circle cx="22.5" cy="14.5" r="5.5" />
        <path d="M17.5 21.5h10l-1 2.5c3 2 5 5.5 5.5 10.5h-19c.5-5 2.5-8.5 5.5-10.5z" />
        {base}
      </>);
    case 'R':
      return (<>
        <path d="M12 8.5h4.5v3h3.5v-3h5v3h3.5v-3h4.5v8l-3 2.5v12h-15v-12l-3-2.5z" />
        <path d="M13.5 31h18l1.5 3.5h-21z" />
        {base}
        <path d="M15 19h15M15.5 28h14" fill="none" stroke={detail} strokeWidth="1.2" />
      </>);
    case 'B':
      return (<>
        <circle cx="22.5" cy="7.5" r="2.5" />
        <path d="M22.5 10c-5 4-7.5 8-7.5 11.5 0 2.5 1.5 4.3 3 4.8h9c1.5-.5 3-2.3 3-4.8 0-3.5-2.5-7.5-7.5-11.5z" />
        <path d="M18 26.3h9l1 3.2H17z" />
        <path d="M17 29.5h11c1.5 2 3 3.5 4 5H13c1-1.5 2.5-3 4-5z" />
        {base}
        <path d="M25.3 14.5l-4.6 5" fill="none" stroke={detail} strokeWidth="1.4" strokeLinecap="round" />
      </>);
    case 'N':
      return (<>
        <path d={KNIGHT_PATH} />
        {base}
        <circle cx="19" cy="13.5" r="1.25" fill={detail} stroke="none" />
        <path d="M28 12c2 3 3 7 3 12" fill="none" stroke={detail} strokeWidth="1.2" strokeLinecap="round" />
      </>);
    case 'Q':
      return (<>
        <path d="M11 13L14.5 27.5H30.5L34 13L28 20.5L27 10L24.8 18.5L22.5 8L20.2 18.5L18 10L17 20.5Z" />
        {[[11, 12.5], [18, 9.5], [22.5, 7.5], [27, 9.5], [34, 12.5]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="2" />)}
        <path d="M14.5 27.5h16l1.5 7H13z" />
        {base}
        <path d="M15.5 30.5h14" fill="none" stroke={detail} strokeWidth="1.2" />
      </>);
    case 'K':
      return (<>
        <path d="M22.5 3.5v8M19 7h7" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22.5 20c-1.4-3.5-1.4-6 0-8.5 1.4 2.5 1.4 5 0 8.5z" />
        <path d="M14 34.5L15 27C10 24.5 8 20 10.5 16.5C13 13 18.5 14 22.5 20C26.5 14 32 13 34.5 16.5C37 20 35 24.5 30 27L31 34.5Z" />
        {base}
        <path d="M15 27c5-1.5 10-1.5 15 0M14.6 30.8c5.3-1.3 10.5-1.3 15.8 0" fill="none" stroke={detail} strokeWidth="1.2" />
      </>);
    default:
      return null;
  }
}

export function ChessPiece({ code, className = '' }) {
  if (!code) return null;
  const white = code[0] === 'w';
  const fill = white ? '#f6f4fc' : '#2b2739';
  const stroke = white ? '#24202f' : '#0d0b12';
  const detail = white ? '#24202f' : '#c9c2e6';
  return (
    <svg className={`act-piece ${className}`} viewBox="0 0 45 45" aria-hidden="true">
      <g fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round">
        <PieceShape type={code[1]} detail={detail} />
      </g>
    </svg>
  );
}

const PIECE_NAMES = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const FILES = 'abcdefgh';
const START_COUNTS = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const PIECE_VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
const HORDE_COUNTS = { P: 36, N: 0, B: 0, R: 0, Q: 0 };
const CHESS_OVER = ['checkmate', 'stalemate', 'draw', 'variant', 'resigned', 'abandoned', 'timeout'];
const chessPerson = (state, color, participants) => {
  const seat = state.seats?.[color];
  if (!seat) return null;
  return seat.id === BOT_ID ? { id: BOT_ID, displayName: botName(seat.bot), bot: true } : participants.find((p) => sameId(p.id, seat.id)) || state.people?.find((p) => sameId(p.id, seat.id)) || findPerson(participants, seat.id);
};

function capturedBy(board, color, variant) {
  // Pieces of the opposite colour missing from the board = captured by `color`.
  const enemy = color === 'white' ? 'b' : 'w';
  const counts = { P: 0, N: 0, B: 0, R: 0, Q: 0 };
  for (const row of board) for (const p of row) if (p && p[0] === enemy && counts[p[1]] != null) counts[p[1]] += 1;
  const out = [];
  for (const t of ['Q', 'R', 'B', 'N', 'P']) for (let i = counts[t]; i < (variant === 'horde' && enemy === 'w' ? HORDE_COUNTS : START_COUNTS)[t]; i += 1) out.push(enemy + t);
  return out;
}

const materialOf = (board, c) => board.flat().reduce((sum, p) => sum + (p && p[0] === c ? PIECE_VALUE[p[1]] || 0 : 0), 0);

// ---------------------------------------------------------------------------
// ChessView
// ---------------------------------------------------------------------------
function ChessSeat({ color, state, board, participants, me, onJoin, busy, clockMs, compact, pocketSelected, onPocket }) {
  const seat = state.seats?.[color];
  const person = chessPerson(state, color, participants);
  const isMe = seat && sameId(seat.id, me?.id);
  const toMove = state.status === 'playing' && state.turn === color;
  const pocket = state.pockets?.[color];
  const captured = pocket || state.variant === 'antichess' ? [] : capturedBy(board, color, state.variant);
  const diff = state.variant === 'horde' ? 0 : materialOf(board, color[0]) - materialOf(board, color === 'white' ? 'b' : 'w');
  const rating = state.ratings?.[color];
  const change = state.ratingChange?.[color];
  const canJoin = !seat && !state.mySeat && ['waiting', ...CHESS_OVER].includes(state.status);
  const hasClock = Boolean(state.clock);
  const clockRunning = hasClock && state.clock.running && toMove;
  const avatar = compact ? 26 : 32;
  return (
    <div className={`act-seat ${toMove ? 'is-turn' : ''}`}>
      <span className={`act-seat-chip act-seat-${color}`} aria-hidden="true" />
      {person?.bot ? <ComputerFace size={avatar} /> : person ? <Avatar person={person} size={avatar} /> : <span className="act-avatar act-avatar-empty" style={{ width: avatar, height: avatar }} />}
      <div className="act-seat-text">
        <div className="act-seat-name">
          <span className="act-seat-name-text">{person ? person.displayName : 'Open seat'}</span>
          {rating && seat && <span className="act-rating" title={rating.provisional ? 'This rating is still settling' : 'Rating'}>{change ? change.after : ratingText(rating)}{change && <em className={change.after < change.before ? 'is-down' : 'is-up'}>{change.after >= change.before ? '+' : '−'}{Math.abs(change.after - change.before)}</em>}</span>}
          {isMe && <span className="act-you">You</span>}
          {state.checks && <span className="act-checks" title={`${state.checks[color]} of 3 checks given`} aria-label={`${state.checks[color]} of 3 checks given`}>{[1, 2, 3].map((n) => <i key={n} className={state.checks[color] >= n ? 'is-on' : ''} />)}</span>}
        </div>
        <div className="act-seat-sub">
          {pocket ? (
            <span className="act-pocket" aria-label="Pieces to place">
              {['P', 'N', 'B', 'R', 'Q'].map((t) => (
                <button key={t} type="button" className={`${pocketSelected === `${t}@` && isMe ? 'is-active' : ''} ${pocket[t] ? '' : 'is-none'}`} disabled={!pocket[t] || !isMe || !toMove}
                  onPointerDown={(e) => onPocket(`${t}@`, e)} onClick={(e) => { if (e.detail === 0) onPocket(`${t}@`); }}
                  aria-label={`Place a ${PIECE_NAMES[t]}, ${pocket[t]} left`}>
                  <ChessPiece code={color[0] + t} /><b>{pocket[t] || ''}</b>
                </button>
              ))}
            </span>
          ) : captured.length ? (
            <span className="act-captured" title="Captured pieces">
              {captured.map((p, i) => <ChessPiece key={i} code={p} className="act-captured-piece" />)}
              {diff > 0 && <span className="act-material">+{diff}</span>}
            </span>
          ) : (
            <span className="act-seat-color">{color === 'white' ? 'White' : 'Black'}</span>
          )}
        </div>
      </div>
      {canJoin && (
        <button type="button" className="act-btn act-btn-primary act-btn-sm" onClick={() => onJoin(color)} disabled={busy}>
          <UserPlus size={15} /> {color === 'black' ? 'Take black seat' : 'Play as white'}
        </button>
      )}
      {!canJoin && !hasClock && toMove && <span className="act-turn-pill">{isMe ? 'Your move' : 'To move'}</span>}
      {hasClock && (
        <span
          className={`act-clock ${clockRunning ? 'is-running' : ''} ${clockMs < 20_000 ? 'is-low' : ''} ${clockMs <= 0 ? 'is-out' : ''}`}
          aria-label={`${color} clock ${formatClock(clockMs)}`}
          role="timer"
        >
          {formatClock(clockMs)}
        </span>
      )}
    </div>
  );
}

function chessBanner(state, participants) {
  const name = (color) => chessPerson(state, color, participants)?.displayName || (color === 'white' ? 'White' : 'Black');
  const cap = (c) => (c ? c[0].toUpperCase() + c.slice(1) : '');
  switch (state.status) {
    case 'waiting': return { tone: 'info', text: 'Waiting for an opponent to take a seat' };
    case 'checkmate': return { tone: 'win', text: `Checkmate — ${name(state.winner)} (${cap(state.winner)}) wins` };
    case 'variant': return { tone: 'win', text: `${name(state.winner)} (${cap(state.winner)}) wins — ${state.winReason}` };
    case 'stalemate': return { tone: 'draw', text: 'Stalemate — the game is a draw' };
    case 'draw': return { tone: 'draw', text: `Draw by ${state.drawReason || 'agreement'}` };
    case 'resigned': return { tone: 'win', text: `${cap(state.endedBy)} resigned — ${name(state.winner)} wins` };
    case 'abandoned': return { tone: state.winner ? 'win' : 'info', text: state.winner ? `${cap(state.endedBy)} left — ${name(state.winner)} wins` : 'The game was abandoned' };
    case 'timeout': return state.winner
      ? { tone: 'win', text: `${cap(state.endedBy)} ran out of time — ${name(state.winner)} wins` }
      : { tone: 'draw', text: 'Out of time, but no mating material — draw' };
    default: return state.check ? { tone: 'check', text: `Check! ${name(state.turn)} must respond` } : null;
  }
}

/** Display position (0-7 column / row from the top-left of the board as drawn) of a square. */
function sqToDisplay(sq, orientation) {
  const f = FILES.indexOf(sq[0]);
  const r = 8 - Number(sq[1]);
  return orientation === 'black' ? { col: 7 - f, row: 7 - r } : { col: f, row: r };
}

/** Right-click annotations: arrows and circled squares, in board-relative (0..800) units. */
function BoardArrows({ arrows, marks, preview, orientation }) {
  const center = (sq) => {
    const { col, row } = sqToDisplay(sq, orientation);
    return [col * 100 + 50, row * 100 + 50];
  };
  const shape = ({ from, to, green }, key, isPreview = false) => {
    const [x1, y1] = center(from);
    const [x2, y2] = center(to);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const px = -uy;
    const py = ux;
    const shaft = 9;
    const half = 23;
    const head = 38;
    const sx = x1 + ux * 26;
    const sy = y1 + uy * 26;
    const tx = x2 - ux * 10;
    const ty = y2 - uy * 10;
    const bx = tx - ux * head;
    const by = ty - uy * head;
    const pts = [
      [sx + px * shaft, sy + py * shaft], [bx + px * shaft, by + py * shaft], [bx + px * half, by + py * half], [tx, ty],
      [bx - px * half, by - py * half], [bx - px * shaft, by - py * shaft], [sx - px * shaft, sy - py * shaft],
    ];
    return <polygon key={key} points={pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} className={`act-arrow ${green ? 'is-green' : ''} ${isPreview ? 'is-preview' : ''}`} />;
  };
  if (!arrows.length && !marks.length && !preview) return null;
  return (
    <svg className="act-arrows" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true">
      {marks.map((m) => {
        const [cx, cy] = center(m.sq);
        return <circle key={`m-${m.sq}`} cx={cx} cy={cy} r="45" className={`act-mark ${m.green ? 'is-green' : ''}`} />;
      })}
      {arrows.map((a) => shape(a, `${a.from}-${a.to}`))}
      {preview && shape(preview, 'preview', true)}
    </svg>
  );
}

export function ChessView({ state, me, participants = [], onAction, layout = 'wide', short = false, channelId, activityId }) {
  const [selected, setSelected] = useState(null);
  const [premove, setPremove] = useState(null); // { from, to } queued during the opponent's turn
  const [promotion, setPromotion] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [ghost, setGhost] = useState(null); // fading captured piece
  const [drag, setDrag] = useState(null); // { from, code } while a piece is dragged
  const [arrows, setArrows] = useState([]);
  const [marks, setMarks] = useState([]);
  const [arrowPreview, setArrowPreview] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [viewPly, setViewPly] = useState(null); // a past position being looked at; null follows the game
  const [panel, setPanel] = useState(null); // 'hub' | 'setup' | 'colours'
  const [review, setReview] = useState(null); // { progress } while working, then { result }
  const [retry, setRetry] = useState(null); // { ply, status, san, board }: finding a better move during a review
  const reviewJob = useRef(null);
  const [boom, setBoom] = useState(null); // squares cleared by an atomic capture
  const [theme, pickTheme] = useBoardTheme();
  const askWorker = useChessWorker();
  const [toast, showToast] = useToast();
  const [areaRef, area] = useElementSize();
  const boardRef = useRef(null);
  const ghostRef = useRef(null);
  const dragGhostRef = useRef(null);
  const dragPosRef = useRef(null);
  const dragMoveRef = useRef(null);
  const pointerRef = useRef(null);
  const moveListRef = useRef(null);
  const prevRef = useRef(null);
  const flagSentRef = useRef(0);
  const serverNow = useServerNow(state.serverNow);

  const orientation = (state.mySeat === 'black') !== flipped ? 'black' : 'white';
  const over = CHESS_OVER.includes(state.status);
  const seated = Boolean(state.mySeat);
  const trying = Boolean(retry && ['try', 'wrong'].includes(retry.status));
  const myTurn = trying || (state.status === 'playing' && seated && state.mySeat === state.turn);
  const premoveMode = state.status === 'playing' && seated && !myTurn;
  const moveCount = state.moves?.length || 0;
  const boardPx = area.width > 0 && area.height > 0 ? Math.max(120, Math.floor(Math.min(area.width, area.height) / 8) * 8) : null;

  // Every position so far, for stepping back through the game.
  const codeCount = state.codes?.length || 0;
  const line = useMemo(() => {
    try { return replayGame(state.startFen, state.variant, state.codes || []); } catch { return []; }
  }, [state.startFen, state.round, codeCount, state.codes?.[codeCount - 1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const past = viewPly != null && viewPly < codeCount && line[viewPly] ? line[viewPly] : null;
  // While finding a better move, the moves allowed come from the old position instead of the game.
  const tryPos = trying ? line[retry.ply - 1]?.pos : null;
  const tryMoves = useMemo(() => {
    if (!tryPos) return null;
    const allowed = {};
    const castles = [];
    for (const m of movesIn(tryPos)) {
      const from = m.drop ? `${m.drop}@` : sqName(m.from);
      const to = m.castle && m.to === m.from ? sqName(m.rook) : sqName(m.to);
      if (m.castle) castles.push(sqName(m.rook));
      (allowed[from] ||= []).push(to);
    }
    return { allowed, castles };
  }, [tryPos]);
  const legal = tryMoves?.allowed || state.legalMoves || {};
  const castles = tryMoves?.castles || state.castles;
  const shown = useMemo(() => {
    if (retry?.board) return { board: retry.board, from: retry.from, to: retry.to, check: null };
    if (!past) return { board: state.board, from: state.lastMove?.from, to: state.lastMove?.to, check: state.checkSquare };
    const { pos, move } = past;
    return { board: [0, 1, 2, 3, 4, 5, 6, 7].map((r) => pos.board.slice(r * 8, r * 8 + 8)), from: move && !move.drop ? sqName(move.from) : null, to: move ? sqName(move.to) : null, check: null };
  }, [past, retry, state.board, state.lastMove, state.checkSquare]);
  const atPly = past ? viewPly : codeCount;
  const goTo = (ply) => { const next = Math.max(0, Math.min(codeCount, ply)); setViewPly(next === codeCount ? null : next); setSelected(null); setRetry(null); };

  const pieceAt = (sq) => (trying ? shown.board : state.board)[8 - Number(sq[1])]?.[FILES.indexOf(sq[0])];
  const isOwn = (sq) => {
    const p = pieceAt(sq);
    return Boolean(p && (trying ? p[0] === tryPos?.turn : seated && p[0] === state.mySeat[0]));
  };
  // Own pieces can be picked up during the game: to move on your turn, to pre-move otherwise.
  const canPick = (sq) => (trying || (state.status === 'playing' && !past)) && isOwn(sq) && !promotion;
  const targetsFor = (sq) => {
    if (!sq) return [];
    if (myTurn) return legal[sq] || [];
    if (premoveMode && isOwn(sq)) return premoveTargets(state.board, sq);
    return [];
  };
  // Castling also works by picking the king and then the rook.
  const castlesOnto = (from, to) => Boolean(from && isOwn(from) && pieceAt(from)[1] === 'K' && isOwn(to)
    && (myTurn ? castles : premoveMode ? state.castleRooks?.[state.mySeat] : null)?.includes(to));
  const canGo = (from, to) => targetsFor(from).includes(to) || castlesOnto(from, to);
  const targets = targetsFor(selected);

  // Any new move (ours or theirs), result or rematch clears selection and annotations.
  useEffect(() => {
    setSelected(null); setPromotion(null); setConfirmResign(false); setArrows([]); setMarks([]); setViewPly(null);
  }, [moveCount, state.status, state.round]);
  useEffect(() => { setReview(null); setPanel((p) => (p === 'setup' ? null : p)); }, [state.round, state.status]);
  useEffect(() => {
    const el = moveListRef.current;
    if (!el) return;
    const item = past && el.querySelector('.is-latest');
    if (!item) { el.scrollTop = past ? 0 : el.scrollHeight; return; }
    const box = el.getBoundingClientRect();
    const at = item.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom) el.scrollTop += at.top - box.top - box.height / 2;
  }, [moveCount, atPly, past]);

  const act = useCallback((action) => {
    setBusy(true);
    return runAction(onAction, action)
      .catch((error) => showToast(error?.message || 'That did not work'))
      .finally(() => setBusy(false));
  }, [onAction, showToast]);

  // Play a queued pre-move as soon as it is our turn, if it is legal now; otherwise drop it quietly.
  useEffect(() => {
    if (!premove) return;
    if (state.status !== 'playing' || !seated) { setPremove(null); return; }
    if (!myTurn) return;
    const { from, to } = premove;
    setPremove(null);
    if (canGo(from, to)) {
      const p = pieceAt(from);
      const promo = p?.[1] === 'P' && (to[1] === '8' || to[1] === '1') ? 'q' : undefined;
      act({ type: 'move', from, to, ...(promo ? { promotion: promo } : {}) });
    } else {
      showToast('Pre-move cancelled', { tone: 'subtle' });
    }
  }, [myTurn, moveCount, state.status, state.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // The computer's move is worked out here, in the browser of the person playing it.
  const botTurn = Boolean(state.bot && state.status === 'playing' && seated && state.mySeat !== state.turn);
  useEffect(() => {
    if (!botTurn) return undefined;
    let alive = true;
    const left = state.clock ? state.clock[state.turn] : Infinity;
    const pause = new Promise((done) => { setTimeout(done, Math.min(600, left / 40)); });
    Promise.all([askWorker({ type: 'move', startFen: state.startFen, variant: state.variant, codes: state.codes, level: state.bot.level, ms: left / 40 }), pause])
      .then(([code]) => (alive && code ? runAction(onAction, { type: 'botMove', code, ply: codeCount }) : null))
      .catch((error) => { if (alive) showToast(error?.message || 'The computer could not move'); });
    return () => { alive = false; };
  }, [botTurn, codeCount, state.round, state.startFen, state.bot?.level]); // eslint-disable-line react-hooks/exhaustive-deps

  const startReview = () => {
    reviewJob.current?.stop();
    setReview({ progress: 0 });
    const job = runReview(state, (progress) => setReview((r) => (r && !r.result ? { progress } : r)));
    reviewJob.current = job;
    job.promise.then((result) => { if (reviewJob.current !== job) return;
      setReview({ result });
      setViewPly(0);
      if (state.gameId && [state.seats?.white?.id, state.seats?.black?.id].some((id) => sameId(id, me?.id))) saveGameNote(state.gameId, { accuracy: { white: result.white.accuracy, black: result.black.accuracy } }).catch(() => {});
    })
      .catch((error) => { if (reviewJob.current === job) { setReview(null); showToast(error?.message || 'The review did not work'); } });
  };
  useEffect(() => () => { reviewJob.current?.stop(); reviewJob.current = null; }, [state.round, state.status]);

  const boardAfter = (pos, move) => {
    const next = makeMove(pos, move);
    return { board: [0, 1, 2, 3, 4, 5, 6, 7].map((r) => next.board.slice(r * 8, r * 8 + 8)), from: move.drop ? null : sqName(move.from), to: sqName(move.to) };
  };
  const startRetry = (ply) => { setRetry({ ply, status: 'try' }); setViewPly(ply - 1); setSelected(null); };
  const tryMove = (choice) => {
    const all = movesIn(tryPos);
    const move = pickMove(all, choice);
    if (!move) return;
    const { ply } = retry;
    const san = toSan(tryPos, move, all);
    const code = moveCode(move);
    const after = boardAfter(tryPos, move);
    const answer = (good) => setRetry((r) => (r?.ply === ply && r.status === 'checking' ? (good ? { ply, status: 'right', san, ...after } : { ply, status: 'wrong', san }) : r));
    playSound(move.capture ? 'capture' : 'move');
    setRetry({ ply, status: 'checking', san, ...after });
    if (code === review.result.moves[ply - 1].better.code) { answer(true); return; }
    if (code === state.codes[ply - 1]) { answer(false); return; }
    askWorker({ type: 'judge', startFen: state.startFen, variant: state.variant, codes: state.codes.slice(0, ply - 1), code, best: review.result.scores[ply - 1] }).then(answer).catch(() => answer(false));
  };
  const submitMove = (move) => (trying ? tryMove(move) : act({ type: 'move', ...move }));

  // Clocks: tick locally from the server's turn start; any viewer flags a side that hits zero.
  const clock = state.clock;
  const running = Boolean(clock?.running && state.status === 'playing');
  useTicker(running, 100);
  const remaining = (color) => {
    if (!clock) return Infinity;
    const live = running && state.turn === color && clock.turnStartedAt != null;
    return clock[color] - (live ? Math.max(0, serverNow() - clock.turnStartedAt) : 0);
  };
  const turnLeft = remaining(state.turn);
  useEffect(() => {
    if (!running || turnLeft > 0) return;
    const nowMs = Date.now();
    if (nowMs - flagSentRef.current < 1500) return;
    flagSentRef.current = nowMs;
    runAction(onAction, { type: 'flag' }).catch(() => {});
  });

  // Motion + sound for new state (never on first render).
  useLayoutEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { moveCount, status: state.status, round: state.round };
    if (!prev) return;
    if (prev.round !== state.round) { playSound('start'); return; }
    const ended = CHESS_OVER.includes(state.status) && !CHESS_OVER.includes(prev.status);
    const endSound = () => {
      if (!state.winner) return 'draw';
      if (!state.mySeat) return 'win';
      return state.winner === state.mySeat ? 'win' : 'lose';
    };
    if (moveCount === prev.moveCount + 1 && state.lastMove) {
      const lm = state.lastMove;
      const board = boardRef.current;
      const sqSize = (board?.offsetWidth || 0) / 8; // layout px, unaffected by a scaled app shell
      const slide = (from, to) => {
        const piece = board?.querySelector(`[data-sq="${to}"] .act-piece-wrap:not(.act-ghost)`);
        if (!piece || !sqSize) return;
        const a = sqToDisplay(from, orientation);
        const b = sqToDisplay(to, orientation);
        animateEl(piece, [
          { transform: `translate(${(a.col - b.col) * sqSize}px, ${(a.row - b.row) * sqSize}px)` },
          { transform: 'translate(0, 0)' },
        ], { duration: 160, easing: 'cubic-bezier(.2,.7,.3,1)' });
      };
      const dropped = dragMoveRef.current && dragMoveRef.current.from === lm.from && dragMoveRef.current.to === lm.to;
      dragMoveRef.current = null;
      if (!dropped && lm.from && lm.from !== lm.to) slide(lm.from, lm.to); // a dragged piece is already where it was dropped
      if (lm.rook && lm.rook.from !== lm.rook.to) slide(lm.rook.from, lm.rook.to);
      if (lm.exploded) setBoom({ key: moveCount, squares: lm.exploded });
      if (lm.captured) setGhost({ sq: lm.to, code: lm.captured, key: moveCount });
      const fadeIn = [{ opacity: 0 }, { opacity: 1 }];
      board?.querySelectorAll('.act-hl-last').forEach((el) => animateEl(el, fadeIn, { duration: 280, easing: 'ease-out' }, fadeIn));
      const checkEl = board?.querySelector('.act-hl-check');
      if (checkEl) {
        animateEl(checkEl, [{ opacity: 0.3, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 420, iterations: 2, easing: 'ease-out' }, [{ opacity: 0.3 }, { opacity: 1 }]);
      }

      if (ended) { playSound(lm.captured ? 'capture' : 'move'); playSound(endSound(), 180); return; }
      if (state.check) playSound('check');
      else if (lm.san?.startsWith('O-O')) playSound('castle');
      else if (lm.captured) playSound('capture');
      else playSound('move');
      if (myTurn && lm.color !== state.mySeat) playSound('turn', 140);
      return;
    }
    if (ended) { playSound(endSound()); return; }
    if (prev.status === 'waiting' && state.status === 'playing') playSound('start');
  }, [moveCount, state.status, state.round]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ghost) return undefined;
    const a = animateEl(ghostRef.current, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.55)' }],
      { duration: 200, easing: 'ease-in', fill: 'forwards' }, [{ opacity: 1 }, { opacity: 0 }]);
    const timer = setTimeout(() => setGhost(null), 260);
    return () => { clearTimeout(timer); a?.cancel(); };
  }, [ghost]);

  useEffect(() => {
    if (!boom) return undefined;
    boardRef.current?.querySelectorAll('.act-boom').forEach((el) => animateEl(el, [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1.5)' }],
      { duration: 420, easing: 'ease-out', fill: 'forwards' }, [{ opacity: 0.8 }, { opacity: 0 }]));
    const timer = setTimeout(() => setBoom(null), 480);
    return () => clearTimeout(timer);
  }, [boom]);

  const attemptMove = (from, to) => {
    setSelected(null);
    if (from[1] === '@') { if (myTurn) submitMove({ drop: from[0], to }); return; }
    const piece = pieceAt(from);
    if (!piece || !myTurn) return;
    if (piece[1] === 'P' && (to[1] === '8' || to[1] === '1')) {
      setPromotion({ from, to, color: piece[0] });
      return;
    }
    submitMove({ from, to });
  };

  // A move gesture (click or drop) from -> to. Out of turn it only ever queues a pre-move.
  const commit = (from, to) => {
    setSelected(null);
    if (myTurn) attemptMove(from, to);
    else if (premoveMode) setPremove({ from, to });
  };

  const tap = (sq, wasSelected) => {
    if (promotion || (past && !trying) || (busy && myTurn)) return;
    if (selected && selected !== sq && canGo(selected, sq)) { commit(selected, sq); return; }
    if (premove && premove.from === sq) { setPremove(null); setSelected(null); return; } // tap the piece again: cancel
    if (canPick(sq)) { setSelected(wasSelected ? null : sq); return; }
    setSelected(null);
  };

  // Placing a captured piece (Crazyhouse): press it and tap a square, or drag it there.
  const onPocket = (key, event) => {
    if (!myTurn || (past && !trying)) return;
    setSelected((cur) => (cur === key ? null : key));
    if (!event) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const finish = (e) => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      const sq = e.type === 'pointerup' && squareFromPoint(e.clientX, e.clientY);
      if (sq && (legal[key] || []).includes(sq)) commit(key, sq);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  // ---- Pointer input: left = tap / drag, right = arrows and circles ----
  const squareFromPoint = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const s = el?.closest?.('[data-sq]');
    return s && boardRef.current?.contains(s) ? s.getAttribute('data-sq') : null;
  };
  const placeDragGhost = (x, y) => {
    dragPosRef.current = { x, y };
    const board = boardRef.current;
    const g = dragGhostRef.current;
    if (!board || !g) return;
    const r = board.getBoundingClientRect();
    const sx = board.offsetWidth / (r.width || 1);
    const sy = board.offsetHeight / (r.height || 1);
    g.style.transform = `translate(${(x - r.left) * sx}px, ${(y - r.top) * sy}px) translate(-50%, -50%) scale(1.1)`;
  };
  useLayoutEffect(() => {
    if (drag && dragPosRef.current) placeDragGhost(dragPosRef.current.x, dragPosRef.current.y);
  }, [drag]); // eslint-disable-line react-hooks/exhaustive-deps

  const snapBack = (sq, x, y) => {
    const sqEl = boardRef.current?.querySelector(`[data-sq="${sq}"]`);
    const piece = sqEl?.querySelector('.act-piece-wrap:not(.act-ghost)');
    if (!sqEl || !piece) return;
    const r = sqEl.getBoundingClientRect();
    const s = sqEl.offsetWidth / (r.width || 1);
    const dx = (x - (r.left + r.width / 2)) * s;
    const dy = (y - (r.top + r.height / 2)) * s;
    animateEl(piece, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 150, easing: 'ease-out' });
  };

  const onPointerDown = (e) => {
    if (promotion) return;
    if (past && !trying && e.button === 0) { if (!over) setViewPly(null); return; } // back to the game
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (e.button === 2) {
      e.preventDefault();
      if (premove) { setPremove(null); setSelected(null); pointerRef.current = null; return; } // right-click cancels a pre-move
      pointerRef.current = { id: e.pointerId, button: 2, from: sq, green: e.shiftKey || e.altKey || e.ctrlKey || e.metaKey };
      try { boardRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (e.button !== 0) return;
    if (arrows.length || marks.length) { setArrows([]); setMarks([]); }
    const wasSelected = selected === sq;
    const isCommitTarget = Boolean(selected && selected !== sq && canGo(selected, sq));
    const draggable = !isCommitTarget && canPick(sq) && !(busy && myTurn);
    if (draggable && !wasSelected) setSelected(sq);
    pointerRef.current = { id: e.pointerId, button: 0, sq, x: e.clientX, y: e.clientY, dragging: false, draggable, wasSelected };
    if (draggable) {
      e.preventDefault();
      try { boardRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
  };

  const onPointerMove = (e) => {
    const p = pointerRef.current;
    if (!p || p.id !== e.pointerId) return;
    if (p.button === 2) {
      const to = squareFromPoint(e.clientX, e.clientY);
      const next = to && to !== p.from ? { from: p.from, to, green: p.green } : null;
      setArrowPreview((cur) => (cur?.to === next?.to && cur?.from === next?.from ? cur : next));
      return;
    }
    if (!p.draggable) return;
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) return; // a click, not a drag
      p.dragging = true;
      dragPosRef.current = { x: e.clientX, y: e.clientY };
      setSelected(p.sq);
      setDrag({ from: p.sq, code: pieceAt(p.sq) });
    }
    placeDragGhost(e.clientX, e.clientY);
  };

  const endPointer = (e, cancelled) => {
    const p = pointerRef.current;
    if (!p || p.id !== e.pointerId) return;
    pointerRef.current = null;
    if (p.button === 2) {
      setArrowPreview(null);
      if (cancelled) return;
      const to = squareFromPoint(e.clientX, e.clientY);
      if (!to) return;
      if (to === p.from) {
        setMarks((list) => (list.some((m) => m.sq === to) ? list.filter((m) => m.sq !== to) : [...list, { sq: to, green: p.green }]));
      } else {
        setArrows((list) => (list.some((a) => a.from === p.from && a.to === to)
          ? list.filter((a) => !(a.from === p.from && a.to === to))
          : [...list, { from: p.from, to, green: p.green }]));
      }
      return;
    }
    if (p.dragging) {
      setDrag(null);
      const to = cancelled ? null : squareFromPoint(e.clientX, e.clientY);
      if (to && to !== p.sq && canGo(p.sq, to)) {
        if (myTurn) dragMoveRef.current = { from: p.sq, to };
        commit(p.sq, to);
      } else {
        snapBack(p.sq, e.clientX, e.clientY);
      }
      return;
    }
    if (!cancelled) tap(p.sq, p.wasSelected);
  };

  const rows = orientation === 'white' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === 'white' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const banner = chessBanner(state, participants);
  const top = orientation === 'white' ? 'black' : 'white';
  const bottom = orientation;
  const join = () => act({ type: 'join' });
  const compact = short || layout === 'stacked';
  const setupOpen = over ? panel === 'setup' && state.canSetTimeControl : state.canSetTimeControl;
  const offer = state.offer;
  const mineOffer = offer && offer.by === state.mySeat;
  const botPlays = Boolean(state.bot);
  const canTakeBack = seated && state.status === 'playing' && !state.rated && codeCount >= (myTurn ? 2 : 1);
  const onKeyDown = (e) => {
    if (e.target.closest('input,textarea,select,[role=dialog]') || e.ctrlKey || e.metaKey || e.altKey || !codeCount) return;
    const step = { ArrowLeft: atPly - 1, ArrowRight: atPly + 1, Home: 0, End: codeCount }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    goTo(step);
  };
  const reviewed = review?.result;
  // Remembered from when the review started, in case somebody leaves their seat meanwhile.
  const peopleRef = useRef({});
  for (const c of ['white', 'black']) peopleRef.current[c] = chessPerson(state, c, participants) || (over ? peopleRef.current[c] : null);
  const reviewPeople = peopleRef.current;
  const showAnswer = () => {
    const pos = line[retry.ply - 1]?.pos;
    const all = pos ? movesIn(pos) : [];
    const code = reviewed.moves[retry.ply - 1].better.code;
    const move = all.find((m) => moveCode(m) === code);
    if (move) setRetry({ ply: retry.ply, status: 'right', san: toSan(pos, move, all), ...boardAfter(pos, move) });
  };
  const reviewedMove = reviewed && !retry && atPly > 0 ? reviewed.moves[atPly - 1] : null;
  const hint = reviewedMove?.better?.code;
  // Castling is stored as king to rook; point at the square the king lands on.
  const hintMove = hint && atPly ? movesIn(line[atPly - 1].pos).find((m) => moveCode(m) === hint) : null;
  const hintTo = hintMove ? sqName(hintMove.to) : hint?.slice(2, 4);
  const shownArrows = hint && hint[1] !== '@' ? [...arrows, { from: hint.slice(0, 2), to: hintTo, green: true }] : arrows;
  const moveButton = (san, ply) => {
    const grade = reviewed?.moves[ply - 1]?.grade;
    return (
      <button type="button" className={`act-move ${ply === atPly ? 'is-latest' : ''}`} onClick={() => goTo(ply)} aria-current={ply === atPly ? 'step' : undefined}>
        {san}{(isBadGrade(grade) || grade === 'brilliant' || grade === 'great') && <i className={`act-grade is-${grade}`} title={GRADES[grade].name}>{GRADES[grade].mark}</i>}
      </button>
    );
  };
  const premovePiece = premove ? pieceAt(premove.from) : null;

  const movePairs = [];
  for (let i = 0; i < moveCount; i += 2) movePairs.push([state.moves[i], state.moves[i + 1]]);

  const seatProps = { state, board: shown.board, participants, me, onJoin: join, busy, compact, pocketSelected: selected, onPocket };
  const mainStyle = { '--act-sq-light': theme.light, '--act-sq-dark': theme.dark, ...(boardPx ? { '--act-board': `${boardPx}px` } : {}) };

  return (
    <div className={`act-chess act-layout-${layout} ${compact ? 'is-compact' : ''} ${setupOpen ? 'is-setup' : ''} ${over ? 'is-over' : ''} ${reviewed && !setupOpen ? 'is-reviewing' : ''}`} onKeyDown={onKeyDown}>
      <div className="act-chess-main" style={mainStyle}>
        <ChessSeat color={top} clockMs={remaining(top)} {...seatProps} />
        <div className="act-chess-boardwrap" ref={areaRef}>
          <div
            className={`act-chess-board ${myTurn ? 'is-my-turn' : ''} ${boardPx ? 'is-measured' : ''} ${drag ? 'is-dragging' : ''}`}
            ref={boardRef}
            role="grid"
            aria-label="Chess board"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endPointer(e, false)}
            onPointerCancel={(e) => endPointer(e, true)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {rows.map((r, ri) => cols.map((f, ci) => {
              const sq = FILES[f] + (8 - r);
              const piece = shown.board[r][f];
              const dark = (r + f) % 2 === 1;
              const isTarget = targets.includes(sq);
              const isLast = shown.from === sq || shown.to === sq;
              const isPre = premove && (premove.from === sq || premove.to === sq);
              const cls = [
                'act-sq', dark ? 'is-dark' : 'is-light',
                isTarget && (myTurn ? (piece ? 'is-capture' : 'is-target') : 'is-pretarget'),
                canPick(sq) && 'is-movable',
                drag?.from === sq && 'is-drag-origin',
              ].filter(Boolean).join(' ');
              return (
                <button
                  key={sq}
                  type="button"
                  data-sq={sq}
                  className={cls}
                  // Mouse/touch go through the pointer handlers; this keeps keyboard activation working.
                  onClick={(e) => { if (e.detail === 0) tap(sq, selected === sq); }}
                  aria-label={`${sq}${piece ? ` ${piece[0] === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece[1]]}` : ''}${premove?.from === sq ? ', pre-move from here' : ''}${premove?.to === sq ? ', pre-move target' : ''}`}
                >
                  {isLast && <span className="act-hl act-hl-last" />}
                  {isPre && <span className="act-hl act-hl-pre" />}
                  {selected === sq && <span className="act-hl act-hl-sel" />}
                  {state.variant === 'koth' && ['d4', 'e4', 'd5', 'e5'].includes(sq) && <span className="act-hill" />}
                  {reviewedMove && shown.to === sq && <span className={`act-badge act-badge-board is-${reviewedMove.grade}`} aria-hidden="true">{GRADES[reviewedMove.grade].mark}</span>}
                  {boom?.squares.includes(sq) && <span className="act-boom" key={`boom-${boom.key}`} />}
                  {shown.check === sq && <span className="act-hl act-hl-check" />}
                  {ci === 0 && <span className="act-coord act-coord-rank">{8 - r}</span>}
                  {ri === 7 && <span className="act-coord act-coord-file">{FILES[f]}</span>}
                  {ghost && ghost.sq === sq && (
                    <span className="act-piece-wrap act-ghost" ref={ghostRef} key={`ghost-${ghost.key}`}><ChessPiece code={ghost.code} /></span>
                  )}
                  {piece && <span className="act-piece-wrap"><ChessPiece code={piece} /></span>}
                  {premove?.to === sq && premovePiece && (
                    <span className="act-piece-wrap act-premove-ghost"><ChessPiece code={premovePiece} /></span>
                  )}
                </button>
              );
            }))}
            <BoardArrows arrows={shownArrows} marks={marks} preview={arrowPreview} orientation={orientation} />
            {drag && (
              <span className="act-drag-ghost" ref={dragGhostRef} aria-hidden="true"><ChessPiece code={drag.code} /></span>
            )}
            {promotion && (
              <div className="act-promo-backdrop" onClick={() => setPromotion(null)}>
                <div className="act-promo" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Choose promotion piece">
                  <div className="act-promo-title">Promote to</div>
                  <div className="act-promo-row">
                    {promotionsFor(state.variant).map((p) => (
                      <button key={p} type="button" className="act-promo-btn" title={PIECE_NAMES[p.toUpperCase()]}
                        onClick={() => { const m = promotion; setPromotion(null); submitMove({ from: m.from, to: m.to, promotion: p }); }}>
                        <ChessPiece code={promotion.color + p.toUpperCase()} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <ChessSeat color={bottom} clockMs={remaining(bottom)} {...seatProps} />
      </div>

      <aside className="act-chess-side">
        {banner && <div className={`act-banner act-banner-${banner.tone}`}>{banner.tone === 'win' && <Crown size={16} />}<span>{banner.text}</span></div>}
        {!banner && state.status === 'playing' && (
          <div className={`act-banner act-banner-turn ${myTurn ? 'is-mine' : ''}`}>
            {myTurn ? 'Your move' : `${state.turn === 'white' ? 'White' : 'Black'} to move`}
            {!state.mySeat && <span className="act-muted">&nbsp;· spectating</span>}
            {premove && <span className="act-premove-note">&nbsp;· pre-move {premove.from}→{premove.to}</span>}
          </div>
        )}
        <div className="act-side-bar">
          <GameLabel state={state} />
          <button type="button" className="act-icon-btn" onClick={() => setPanel('hub')} title="My games and leaderboard" aria-label="My games and leaderboard"><Trophy size={16} /></button>
          <button type="button" className="act-icon-btn" onClick={() => setPanel((p) => (p === 'colours' ? null : 'colours'))} aria-expanded={panel === 'colours'} title="Board colours" aria-label="Board colours"><Palette size={16} /></button>
          <button type="button" className="act-icon-btn" onClick={() => setFlipped((v) => !v)} title="Turn the board round" aria-label="Turn the board round"><RefreshCw size={16} /></button>
        </div>
        {panel === 'colours' && (
          <div className="act-colours" role="radiogroup" aria-label="Board colours">
            {BOARD_THEMES.map((t) => <button key={t.id} type="button" role="radio" aria-checked={t.id === theme.id} title={t.name} aria-label={t.name} style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }} onClick={() => pickTheme(t.id)} />)}
          </div>
        )}
        {offer && seated && (
          <div className="act-offer" role="status">
            <span>{mineOffer ? (offer.kind === 'draw' ? 'You offered a draw.' : 'You asked to take back a move.') : `${chessPerson(state, offer.by, participants)?.displayName} ${offer.kind === 'draw' ? 'offers a draw.' : 'wants to take back a move.'}`}</span>
            {!mineOffer && <button type="button" className="act-btn act-btn-primary act-btn-sm" disabled={busy} onClick={() => act({ type: 'answer', accept: true })}>Accept</button>}
            <button type="button" className="act-btn act-btn-sm" disabled={busy} onClick={() => act({ type: 'answer', accept: false })}>{mineOffer ? 'Cancel' : 'Decline'}</button>
          </div>
        )}
        {setupOpen && <ChessSetup state={state} act={act} busy={busy} onDone={over ? () => setPanel(null) : undefined} channelId={channelId} activityId={activityId} notify={showToast} />}
        {review && !setupOpen && (reviewed
          ? <ChessReview review={reviewed} ply={atPly} moves={state.moves} goTo={goTo} retry={retry} onRetry={startRetry} onAnswer={showAnswer} people={reviewPeople} />
          : <div className="act-review-wait" role="status"><span>Looking over the game</span><progress value={review.progress} max={1} /></div>)}
        {!setupOpen && <div className="act-moves" ref={moveListRef}>
          {movePairs.length ? (
            <ol>
              {movePairs.map(([w, b], i) => (
                <li key={i}>
                  <span className="act-move-no">{i + 1}.</span>
                  {moveButton(w, i * 2 + 1)}
                  {b ? moveButton(b, i * 2 + 2) : <span />}
                </li>
              ))}
            </ol>
          ) : (
            <div className="act-moves-empty">{state.status === 'waiting' ? 'Moves appear here once the game starts.' : 'White opens the game.'}</div>
          )}
        </div>}
        {!setupOpen && moveCount > 0 && (
          <div className="act-steps" role="group" aria-label="Step through the game">
            <button type="button" className="act-icon-btn" disabled={atPly === 0} onClick={() => goTo(0)} title="First position" aria-label="First position"><ChevronFirst size={18} /></button>
            <button type="button" className="act-icon-btn" disabled={atPly === 0} onClick={() => goTo(atPly - 1)} title="Back one move" aria-label="Back one move"><ChevronLeft size={18} /></button>
            <span>{past ? `Move ${atPly} of ${moveCount}` : state.moves[moveCount - 1]}</span>
            <button type="button" className="act-icon-btn" disabled={!past} onClick={() => goTo(atPly + 1)} title="Forward one move" aria-label="Forward one move"><ChevronRight size={18} /></button>
            <button type="button" className="act-icon-btn" disabled={!past} onClick={() => goTo(moveCount)} title="Latest position" aria-label="Latest position"><ChevronLast size={18} /></button>
          </div>
        )}
        <div className="act-side-actions">
          {state.mySeat && state.status === 'playing' && (
            confirmResign ? (
              <div className="act-confirm">
                <span>Resign this game?</span>
                <button type="button" className="act-btn act-btn-danger act-btn-sm" disabled={busy} onClick={() => act({ type: 'resign' })}>Resign</button>
                <button type="button" className="act-btn act-btn-sm" onClick={() => setConfirmResign(false)}>Cancel</button>
              </div>
            ) : (
              <div className="act-game-buttons">
                <button type="button" className="act-btn" onClick={() => setConfirmResign(true)}><Flag size={15} /> Resign</button>
                {!botPlays && <button type="button" className="act-btn" disabled={busy || Boolean(offer)} onClick={() => act({ type: 'offer', offer: 'draw' })}><Handshake size={15} /> Draw</button>}
                {canTakeBack && <button type="button" className="act-btn" disabled={busy || Boolean(offer)} onClick={() => act({ type: 'offer', offer: 'takeback' })} title={botPlays ? 'Take back your last move' : 'Ask to take back your last move'}><Undo2 size={15} /> Undo</button>}
              </div>
            )
          )}
          {state.mySeat && state.status === 'waiting' && (
            <button type="button" className="act-btn" disabled={busy} onClick={() => act({ type: 'leave' })}>Leave seat</button>
          )}
          {ONLINE_PLAY && over && !setupOpen && (state.online || state.bot || (!state.seats?.white && !state.seats?.black)) && (
            <button type="button" className="act-btn" disabled={busy} onClick={() => { setBusy(true); onlineRequest(channelId, activityId, { action: 'seek' }).catch((e) => showToast(e.message)).finally(() => setBusy(false)); }}><Globe size={15} /> New online opponent</button>
          )}
          {over && (state.mySeat || (!state.seats?.white && !state.seats?.black)) && (
            <button type="button" className="act-btn act-btn-primary" disabled={busy} onClick={() => act({ type: 'rematch' })}>
              <RotateCcw size={15} /> Rematch{state.seats?.white && state.seats?.black ? ' (swap colours)' : ''}
            </button>
          )}
          {over && !setupOpen && (codeCount > 1 || state.canSetTimeControl) && (
            <div className="act-game-buttons">
              {codeCount > 1 && !review && <button type="button" className="act-btn" onClick={startReview}><LineChart size={15} /> Review</button>}
              {state.canSetTimeControl && <button type="button" className="act-btn" onClick={() => setPanel('setup')}><Settings2 size={15} /> Settings</button>}
            </div>
          )}
          {over && state.mySeat && (
            <button type="button" className="act-btn" disabled={busy} onClick={() => act({ type: 'leave' })}>Leave seat</button>
          )}
        </div>
      </aside>
      {panel === 'hub' && boardRef.current && createPortal(<ChessHub channelId={channelId} me={me} onClose={() => setPanel(null)} />, boardRef.current.closest('.act-stage') || document.body)}
      {toast}
    </div>
  );
}

// ---------------------------------------------------------------------------
// WordGuessView
// ---------------------------------------------------------------------------
const KEY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];
const BEAD_MS = 260;
const BEAD_STAGGER = 95;
const MARK_TEXT = { placed: 'right place', near: 'wrong place', out: 'not in the word' };

function isEditable(el) {
  if (!el || el === document.body) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}

// Another player's latest guess as marks only; their letters are never sent.
function LastMarks({ rows }) {
  const last = rows[rows.length - 1];
  if (!last) return null;
  return <div className="act-wg-marks" aria-hidden="true">{last.map((mark, i) => <span key={i} className={`is-${mark}`} />)}</div>;
}

export function WordGuessView({ state, me, participants = [], onAction, layout = 'wide', short = false }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [keyboard, setKeyboard] = useState(state.keyboard || {});
  const [toast, showToast] = useToast();
  const rootRef = useRef(null);
  const entryRef = useRef(null);
  const historyRef = useRef(null);
  const prevRef = useRef(null);
  const timersRef = useRef([]);
  const serverNow = useServerNow(state.serverNow);
  const max = state.maxGuesses || 7;
  const guesses = state.me?.guesses || [];
  const finished = state.status === 'finished';
  const myDone = Boolean(state.me?.done);
  const canType = !finished && !myDone && !busy;
  const isHost = sameId(state.hostId, me?.id);

  useEffect(() => { setInput(''); }, [state.round]);
  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timersRef.current.push(setTimeout(fn, ms)); };

  // Round timer: ticks once a second while the round runs.
  const roundRunning = Boolean(state.roundStartedAt && !finished);
  useTicker(roundRunning, 1000);
  const roundElapsed = state.roundStartedAt ? (state.finishedAt ?? serverNow()) - state.roundStartedAt : null;

  const shakeRow = () => animateEl(entryRef.current, [
    { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' },
  ], { duration: 320, easing: 'ease-in-out' }, [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }]);

  const fail = useCallback((message) => {
    showToast(message);
    playSound('buzz');
    shakeRow();
  }, [showToast]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new guess drops into the list and its beads fill in one by one, then ripple on a solve.
  useLayoutEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { count: guesses.length, round: state.round };
    if (!prev || prev.round !== state.round || guesses.length !== prev.count + 1) {
      setKeyboard(state.keyboard || {});
      return;
    }
    // The accepted guess is now in the list, so clear the typed copy right away.
    setInput('');
    const r = guesses.length - 1;
    const result = guesses[r].result;
    historyRef.current?.scrollTo?.({ top: historyRef.current.scrollHeight });
    const row = historyRef.current?.querySelector('[data-latest]');
    animateEl(row, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }, [{ opacity: 0 }, { opacity: 1 }]);
    const beads = [...(row?.querySelectorAll('.act-bead') || [])];
    beads.forEach((el, i) => {
      animateEl(el, [{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.65 }, { opacity: 1, transform: 'scale(1)' }],
        { duration: BEAD_MS, delay: 80 + i * BEAD_STAGGER, easing: 'ease-out', fill: 'backwards' }, [{ opacity: 0 }, { opacity: 1 }]);
      playSound('tick', 80 + i * BEAD_STAGGER + BEAD_MS / 2, result[i]);
    });
    const total = 80 + 4 * BEAD_STAGGER + BEAD_MS;
    const nextKeyboard = state.keyboard || {};
    later(() => setKeyboard(nextKeyboard), total); // keys change once the beads are in
    if (state.me?.solved) {
      later(() => {
        beads.forEach((el, i) => animateEl(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.4 }, { transform: 'scale(1)' }],
          { duration: 380, delay: i * 70, easing: 'ease-in-out' }, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }]));
        playSound('solved');
      }, total + 40);
    } else if (state.me?.done) {
      later(() => playSound('lose'), total + 40);
    }
  }, [guesses.length, state.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pop the bead that was just typed.
  const prevInputLen = useRef(0);
  useLayoutEffect(() => {
    if (input.length > prevInputLen.current) {
      const el = entryRef.current?.querySelectorAll('.act-bead')[input.length - 1];
      animateEl(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 100, easing: 'ease-out' }, [{ opacity: 0.55 }, { opacity: 1 }]);
    }
    prevInputLen.current = input.length;
  }, [input]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keys that changed colour get a small pulse when they recolour.
  const prevKeyboardRef = useRef(keyboard);
  useLayoutEffect(() => {
    const prevKb = prevKeyboardRef.current;
    prevKeyboardRef.current = keyboard;
    if (prevKb === keyboard) return;
    Object.keys(keyboard).filter((k) => keyboard[k] !== prevKb[k]).forEach((k, i) => {
      const el = rootRef.current?.querySelector(`.act-key[data-key="${k}"]`);
      animateEl(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.45 }, { transform: 'scale(1)' }],
        { duration: 200, delay: i * 25, easing: 'ease-out' }, [{ opacity: 0.5 }, { opacity: 1 }]);
    });
  }, [keyboard]);

  // Players list: new players slide in; a new guess pops that player's latest marks.
  const seenPlayersRef = useRef(null);
  const othersSig = (state.others || []).map((o) => `${o.id}:${o.guessCount}:${o.solved ? 1 : 0}`).join('|');
  useLayoutEffect(() => {
    const list = state.others || [];
    const seen = seenPlayersRef.current;
    const next = new Map(list.map((o) => [String(o.id), o.guessCount]));
    seenPlayersRef.current = next;
    let order = 0;
    for (const o of list) {
      const li = rootRef.current?.querySelector(`[data-player="${CSS.escape(String(o.id))}"]`);
      if (!li) continue;
      if (!seen || !seen.has(String(o.id))) {
        animateEl(li, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 240, delay: order * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }, [{ opacity: 0 }, { opacity: 1 }]);
        order += 1;
      } else if (o.guessCount > seen.get(String(o.id)) && o.guessCount > 0) {
        const row = li.querySelector('.act-wg-marks');
        animateEl(row, [{ opacity: 0, transform: 'scaleX(0.4)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 220, easing: 'ease-out' }, [{ opacity: 0 }, { opacity: 1 }]);
      }
    }
  }, [othersSig]); // eslint-disable-line react-hooks/exhaustive-deps

  // The "solved it first" banner pops in once.
  const bannerRef = useRef(null);
  const prevWinnerRef = useRef(state.winnerId);
  useLayoutEffect(() => {
    if (prevWinnerRef.current == null && state.winnerId != null) {
      animateEl(bannerRef.current, [{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 320, easing: 'ease-out' }, [{ opacity: 0 }, { opacity: 1 }]);
    }
    prevWinnerRef.current = state.winnerId;
  }, [state.winnerId]);

  const submit = useCallback(() => {
    if (input.length < 5) { fail('Type all five letters first'); return; }
    setBusy(true);
    runAction(onAction, { type: 'guess', word: input })
      .then(() => setInput(''))
      .catch((error) => fail(error?.message || 'Guess rejected'))
      .finally(() => setBusy(false));
  }, [input, onAction, fail]);

  const press = useCallback((key) => {
    if (!canType) return;
    if (key === 'enter') { submit(); return; }
    if (key === 'back') { setInput((v) => v.slice(0, -1)); playSound('key'); return; }
    if (/^[a-z]$/.test(key)) {
      setInput((v) => (v.length < 5 ? v + key : v));
      playSound('key');
    }
  }, [canType, submit]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const root = rootRef.current;
      if (!root || !root.isConnected || !root.getClientRects().length) return;
      // Typing in any text field (composer, search) never reaches the board.
      if (isEditable(e.target) || isEditable(document.activeElement)) return;
      let key = null;
      if (e.key === 'Enter') key = 'enter';
      else if (e.key === 'Backspace') key = 'back';
      else if (/^[a-zA-Z]$/.test(e.key)) key = e.key.toLowerCase();
      if (!key) return;
      // While the round is over for this player, Enter stays with a focused button (e.g. Rematch).
      if (!canType) return;
      e.preventDefault();
      press(key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, canType]);

  const history = guesses.map((guess, index) => ({ ...guess, number: index + 1 }));

  const winner = state.winnerId != null ? findPerson(participants, state.winnerId) : null;
  const iWon = sameId(state.winnerId, me?.id);
  const stillPlaying = (state.others || []).filter((o) => !o.done).length;
  // Solve times count from the round's first guess, like the round timer.
  const solveTime = (solvedAt) => (solvedAt && state.roundStartedAt ? solvedAt - state.roundStartedAt : null);
  const mySolveMs = solveTime(state.me?.solvedAt);

  let statusLine = null;
  if (state.me?.solved) statusLine = `Solved in ${guesses.length}${mySolveMs != null ? ` · ${formatDuration(mySolveMs)}` : ''}!`;
  else if (myDone) statusLine = 'Out of guesses';
  else if (finished) statusLine = 'Round over';
  const showResult = myDone || finished;

  return (
    <div className={`act-wg act-layout-${layout} ${short ? 'is-short' : ''}`} ref={rootRef}>
      <div className="act-wg-main">
        <div className="act-wg-head">
          {winner ? (
            <div className="act-banner act-banner-win" ref={bannerRef}><Crown size={16} /><span>{iWon ? 'You solved it first!' : `${winner.displayName} solved it first`}</span></div>
          ) : (
            <div className="act-banner act-banner-turn">{finished ? 'Nobody solved this one' : guesses.length ? `Guess ${Math.min(guesses.length + 1, max)} of ${max}` : 'Guess the five-letter word'}</div>
          )}
          {roundElapsed != null && (
            <span className="act-round-timer" title="Round time" role="timer"><Timer size={14} />{formatDuration(roundElapsed)}</span>
          )}
        </div>
        {history.length > 0 && (
          <div className="act-wg-history" ref={historyRef}>
              <ol aria-label="Your guesses">
                {history.map((guess, index) => (
                  <li key={guess.number} data-latest={index === history.length - 1 ? '' : undefined}>
                    <span className="act-wg-number">{guess.number}</span>
                    <div className="act-wg-word">
                      {guess.word.split('').map((letter, i) => <span key={i} className={`act-bead is-${guess.result[i]}`} role="img" aria-label={`${letter.toUpperCase()}, ${MARK_TEXT[guess.result[i]]}`}>{letter.toUpperCase()}</span>)}
                    </div>
                  </li>
                ))}
              </ol>
          </div>
        )}
        {showResult ? (
          <div className="act-wg-result">
            {statusLine && <div className="act-wg-status">{statusLine}</div>}
            {state.answer && <div className="act-answer">The word was <strong>{state.answer.toUpperCase()}</strong></div>}
            {!finished && myDone && <div className="act-muted">Waiting for {stillPlaying} other player{stillPlaying === 1 ? '' : 's'} to finish…</div>}
            {(finished || isHost) && (
              <button type="button" className="act-btn act-btn-primary" onClick={() => runAction(onAction, { type: 'rematch' }).catch((e) => showToast(e?.message))}>
                <RotateCcw size={15} /> {finished ? 'Rematch' : 'New word for everyone'}
              </button>
            )}
          </div>
        ) : (
          <div className="act-wg-entry" ref={entryRef}>
            <button type="button" className="act-wg-round" aria-label="Delete letter" title="Delete letter" disabled={!canType || !input} onMouseDown={(e) => e.preventDefault()} onClick={() => press('back')}><Delete size={19} /></button>
            <div className="act-wg-word" role="img" aria-label={input ? `Your guess: ${input.toUpperCase()}` : 'Your guess is empty'}>
              {Array.from({ length: 5 }, (_, i) => <span key={i} className={`act-bead ${input[i] ? 'is-typed' : ''} ${i === input.length ? 'is-next' : ''}`}>{(input[i] || '').toUpperCase()}</span>)}
            </div>
            <button type="button" className="act-wg-round is-go" aria-label="Guess" title="Guess" disabled={!canType || input.length < 5} onMouseDown={(e) => e.preventDefault()} onClick={() => press('enter')}><ArrowRight size={20} /></button>
          </div>
        )}
        {!history.length && !showResult && (
            <div className="act-wg-guide">
              <div><span className="act-bead is-placed">A</span>Right place</div>
              <div><span className="act-bead is-near">B</span>Wrong place</div>
              <div><span className="act-bead is-out">C</span>Not in the word</div>
            </div>
        )}
        {!showResult && (
          <div className={`act-keyboard ${canType ? '' : 'is-disabled'}`}>
            {KEY_ROWS.map((row, r) => (
              <div key={r} className="act-key-row">
                {row.map((k) => {
                  const mark = keyboard?.[k];
                  return (
                    <button key={k} type="button" tabIndex={-1} data-key={k} className={`act-key ${mark ? `is-${mark}` : ''}`}
                      onMouseDown={(e) => e.preventDefault()} onClick={() => press(k)} disabled={!canType}
                      aria-label={mark ? `${k.toUpperCase()}, ${MARK_TEXT[mark]}` : k.toUpperCase()}>
                      {k.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <aside className="act-wg-side">
        <section className="act-players">
          <div className="act-side-title">Players <span className="act-count">{state.playerCount || 0}</span></div>
          {(state.others || []).length === 0 ? (
            <div className="act-side-empty">Anyone in the call can join in. Just start guessing.</div>
          ) : (
            <ul className="act-player-list">
              {state.others.map((o) => {
                const person = findPerson(participants, o.id);
                const won = sameId(state.winnerId, o.id);
                const solveMs = solveTime(o.solvedAt);
                const sub = o.solved
                  ? `Solved in ${o.guessCount}${solveMs != null ? ` · ${formatDuration(solveMs)}` : ''}`
                  : o.left ? 'Left the call' : o.done ? 'Out of guesses' : `Guessing · ${o.guessCount}/${max}`;
                return (
                  <li key={o.id} data-player={String(o.id)} className={`act-player ${won ? 'is-winner' : ''}`} title={`${person.displayName}: ${sub}`}>
                    <div className="act-player-head">
                      <span className="act-player-avatar">
                        <Avatar person={person} size={26} />
                        {won && <Crown className="act-crown" size={14} aria-label="First to solve" />}
                      </span>
                      <div className="act-player-text">
                        <div className="act-player-name">{person.displayName}</div>
                        <div className={`act-player-sub ${o.solved ? 'is-solved' : ''}`}>{sub}</div>
                      </div>
                    </div>
                    <LastMarks rows={o.rows} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </aside>
      {toast}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ActivityStage
// ---------------------------------------------------------------------------
function MuteToggle() {
  const muted = useSoundMuted();
  return (
    <button type="button" className="act-icon-btn act-mute" onClick={() => setSoundMuted(!soundMuted)} onMouseDown={(e) => e.preventDefault()}
      aria-pressed={muted} aria-label={muted ? 'Unmute game sounds' : 'Mute game sounds'} title={muted ? 'Sounds off' : 'Sounds on'}>
      {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
    </button>
  );
}

export function ActivityStage({ activity, me, participants = [], onAction, title, before, after, channelId }) {
  const game = activity?.game;
  const meta = GAME_META[game];
  const state = activity?.state;
  const Icon = meta?.icon;
  const [bodyRef, body] = useElementSize();

  // The AudioContext is created lazily on the first user gesture inside the app.
  useEffect(() => {
    if (audioCtx && audioCtx.state === 'running') return undefined;
    const unlock = () => { if (!soundMuted) unlockAudio(); };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  const measured = body.width > 0 && body.height > 0;
  const layout = measured && (body.width < 560 || body.width / body.height < 1.15) ? 'stacked' : 'wide';
  const short = measured && body.height < 500;

  let view;
  if (!meta || !state) view = <div className="act-empty">This activity is not available.</div>;
  else if (game === 'chess') view = <ChessView state={state} me={me} participants={participants} onAction={onAction} layout={layout} short={short} channelId={channelId} activityId={activity.id} />;
  else view = <WordGuessView state={state} me={me} participants={participants} onAction={onAction} layout={layout} short={short} />;
  return (
    <section className={`act-stage ${short ? 'is-short' : ''}`} aria-label={meta ? meta.name : 'Activity'}>
      <header className="act-stage-head">
        {before}
        {Icon && <Icon size={22} />}
        <span className="act-stage-title">{title || (meta ? meta.name : 'Activity')}</span>
        <MuteToggle />
        <span className="act-head-actions">{after}</span>
      </header>
      <div className="act-stage-body" ref={bodyRef}>{view}</div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// ActivityPicker
// ---------------------------------------------------------------------------
export function ActivityPicker({ onPick, onClose, recentIds = [] }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const all = useMemo(() => Object.values(GAME_META), []);
  const q = query.trim().toLowerCase();
  const list = q ? all.filter((g) => `${g.name} ${g.description}`.toLowerCase().includes(q)) : all;
  const recents = [...new Set(recentIds || [])].map((id) => GAME_META[id]).filter(Boolean);
  return (
    <div className="act-picker-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="act-picker" role="dialog" aria-label="Choose an activity">
        <div className="act-picker-search">
          <Search size={16} className="act-picker-search-icon" />
          <input ref={inputRef} type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search activities" aria-label="Search activities" />
          {onClose && (
            <button type="button" className="act-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          )}
        </div>
        <div className="act-picker-scroll">
          {!q && recents.length > 0 && (
            <div className="act-picker-section">
              <div className="act-picker-heading">Recents</div>
              <div className="act-recents">
                {recents.map((g) => {
                  const GameIcon = g.icon;
                  return (
                    <button key={g.id} type="button" className="act-recent" onClick={() => onPick?.(g.id)} title={g.name} aria-label={`Start ${g.name}`}>
                      <GameIcon size={52} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="act-picker-section">
            <div className="act-picker-heading">Activities</div>
            {list.length ? (
              <div className="act-cards">
                {list.map((g) => {
                  const GameIcon = g.icon;
                  const Thumb = g.thumbnail;
                  return (
                    <button key={g.id} type="button" className="act-card" onClick={() => onPick?.(g.id)}>
                      <span className="act-card-thumb"><Thumb /></span>
                      <span className="act-card-info">
                        <GameIcon size={28} />
                        <span className="act-card-text">
                          <span className="act-card-title">{g.name}</span>
                          <span className="act-card-desc">{g.description}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="act-picker-empty">No activities match “{query.trim()}”.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ActivityStage;
