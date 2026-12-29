// Time controls, computer levels and rating categories, shared by the server and the board.
import { CHESS_VARIANTS } from './chess-rules.js';

// Minutes + seconds added per move. 'unlimited' has no clock.
const tc = (minutes, add, name) => ({ id: `${minutes}+${add}`, label: `${minutes}+${add}`, name, initialMs: minutes * 60_000, incrementMs: add * 1000 });
export const TIME_CONTROLS = [
  tc(1, 0, 'Bullet'), tc(1, 1, 'Bullet'), tc(2, 1, 'Bullet'),
  tc(3, 0, 'Blitz'), tc(3, 2, 'Blitz'), tc(5, 0, 'Blitz'),
  tc(10, 0, 'Rapid'), tc(10, 5, 'Rapid'), tc(15, 10, 'Rapid'),
  { id: 'unlimited', label: '∞', name: 'No clock', initialMs: 0, incrementMs: 0 },
];
export const DEFAULT_TIME_CONTROL = '10+0';
export const findTimeControl = (id) => TIME_CONTROLS.find((t) => t.id === id);

// depth and ms limit how far the computer looks ahead; slip is how often it plays any legal move.
export const BOT_LEVELS = [
  { id: 1, name: 'Beginner', depth: 1, ms: 200, slip: 0.45, noise: 120 },
  { id: 2, name: 'Easy', depth: 1, ms: 300, slip: 0.2, noise: 60 },
  { id: 3, name: 'Medium', depth: 2, ms: 700, slip: 0.06, noise: 25 },
  { id: 4, name: 'Hard', depth: 3, ms: 1500, slip: 0, noise: 8 },
  { id: 5, name: 'Expert', depth: 8, ms: 3000, slip: 0, noise: 0 },
];
export const botName = (level) => `Computer (${(BOT_LEVELS.find((l) => l.id === level) || BOT_LEVELS[2]).name})`;

export const RATING_CATEGORIES = [
  { id: 'bullet', name: 'Bullet' }, { id: 'blitz', name: 'Blitz' }, { id: 'rapid', name: 'Rapid' },
  ...CHESS_VARIANTS.filter((v) => v.id !== 'standard').map((v) => ({ id: v.id, name: v.name })),
];
/** '5 min' or '3 + 2'. */
export const timeText = (t) => (t.id === 'unlimited' ? 'No clock' : t.incrementMs ? `${t.initialMs / 60_000} + ${t.incrementMs / 1000}` : `${t.initialMs / 60_000} min`);
/** Which rating a game counts towards. Games without a clock are never rated. */
export function ratingCategory(variant, timeControl) {
  const control = findTimeControl(timeControl);
  if (!control || control.id === 'unlimited') return null;
  return variant && variant !== 'standard' ? variant : control.name.toLowerCase();
}

/** Playing people in other calls (chess-online.js). Switched off for now; set to true to bring it back. */
export const ONLINE_PLAY = false;

export const START_RATING = 1200;
export const PROVISIONAL_GAMES = 10;
/** Elo. New players move faster so they reach the right rating sooner. score: 1 win, 0.5 draw, 0 loss. */
export function newRating(rating, games, opponent, score) {
  const k = games < PROVISIONAL_GAMES ? 40 : games < 30 ? 28 : rating >= 2400 ? 10 : 20;
  const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
  return Math.max(100, Math.round(rating + k * (score - expected)));
}
