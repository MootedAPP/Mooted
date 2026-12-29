// Runs the computer player and the game review away from the page's main thread.
import { botMove } from './chess-engine.js';
import { assess, judgeMove, reviewGame } from './chess-review.js';
import { replayGame } from './chess-rules.js';

const jobs = {
  move({ codes, level, ms }, line) {
    // Don't just undo the last move, unless it really is best.
    const last = codes[codes.length - 2];
    const avoid = last && last[1] !== '@' ? new Set([last.slice(2, 4) + last.slice(0, 2)]) : null;
    return botMove(line[line.length - 1].pos, level, { avoid, ms })?.code || null;
  },
  // Reviews share the positions between several workers: this one takes every `step`th, from `first`.
  assess({ first, step }, line, progress) {
    const out = [];
    for (let i = first; i < line.length; i += step) { out.push([i, assess(line[i].pos)]); progress(1); }
    return out;
  },
  review: ({ scores, sans }, line) => reviewGame(line, scores, sans),
  judge: ({ code, best }, line) => judgeMove(line[line.length - 1].pos, code, best),
};

self.onmessage = ({ data }) => {
  const { id, type, startFen, variant, codes } = data;
  try {
    const line = replayGame(startFen, variant, codes);
    self.postMessage({ id, result: jobs[type](data, line, (progress) => self.postMessage({ id, progress })) });
  } catch (error) {
    self.postMessage({ id, error: error?.message || 'The computer could not work that out.' });
  }
};
