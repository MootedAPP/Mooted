// Everything around the chess board: game settings, online play, game review and the computer player's worker.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Atom, Bot, ChevronDown, Crown, Globe, History, Infinity as NoClock, Mountain, Package, Rocket, RotateCcw, Shuffle, Swords, Target, Timer, Undo2, X, Zap } from 'lucide-react';
import { CHESS_VARIANTS, findVariant } from './chess-rules.js';
import { BOT_LEVELS, findTimeControl, ONLINE_PLAY, RATING_CATEGORIES, ratingCategory, timeText, TIME_CONTROLS } from './chess-options.js';
import { Avatar } from './activity-shared.jsx';

const VARIANT_ICONS = { standard: Crown, chess960: Shuffle, koth: Mountain, threecheck: Target, crazyhouse: Package, atomic: Atom, antichess: Undo2, horde: Swords };
export function VariantIcon({ id, size = 16 }) {
  const Icon = VARIANT_ICONS[id] || Crown;
  return <Icon size={size} aria-hidden="true" />;
}

// ---- Computer player and review worker ----
/** ask(message, onProgress) runs a job in the worker and resolves with its result. */
export function useChessWorker() {
  const ref = useRef({ worker: null, jobs: new Map(), next: 1 });
  useEffect(() => () => {
    ref.current.worker?.terminate();
    ref.current = { worker: null, jobs: new Map(), next: 1 };
  }, []);
  return useCallback((message, onProgress) => new Promise((resolve, reject) => {
    const box = ref.current;
    if (!box.worker) {
      box.worker = new Worker(new URL('./chess-worker.js', import.meta.url), { type: 'module' });
      box.worker.onmessage = ({ data }) => {
        const job = box.jobs.get(data.id);
        if (!job) return;
        if (data.progress != null) { job.onProgress?.(data.progress); return; }
        box.jobs.delete(data.id);
        if (data.error) job.reject(new Error(data.error)); else job.resolve(data.result);
      };
      box.worker.onerror = () => {
        for (const job of box.jobs.values()) job.reject(new Error('The computer stopped working. Try again.'));
        box.jobs.clear();
        box.worker?.terminate();
        box.worker = null;
      };
    }
    const id = box.next;
    box.next += 1;
    box.jobs.set(id, { resolve, reject, onProgress });
    box.worker.postMessage({ ...message, id });
  }), []);
}

// ---- Board colours (kept on this device) ----
export const BOARD_THEMES = [
  { id: 'mooted', name: 'Mooted', light: '#d6d1ea', dark: '#7d74ad' },
  { id: 'green', name: 'Green', light: '#ebecd0', dark: '#739552' },
  { id: 'wood', name: 'Wood', light: '#f0d9b5', dark: '#b58863' },
  { id: 'blue', name: 'Blue', light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'grey', name: 'Grey', light: '#d9d9de', dark: '#85858f' },
];
const THEME_KEY = 'mooted:chess-board';
export function useBoardTheme() {
  const [id, setId] = useState(() => { try { return localStorage.getItem(THEME_KEY) || 'mooted'; } catch { return 'mooted'; } });
  const pick = useCallback((next) => { setId(next); try { localStorage.setItem(THEME_KEY, next); } catch { /* private window */ } }, []);
  return [BOARD_THEMES.find((t) => t.id === id) || BOARD_THEMES[0], pick];
}

export const ratingText = (r) => (r ? `${r.rating}${r.provisional ? '?' : ''}` : '');

// ---- Game settings ----
function Choices({ label, options, value, onPick, busy, className = '' }) {
  return (
    <div className="act-set-group">
      <div className="act-set-label">{label}</div>
      <div className={`act-set-options ${className}`} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={o.id === value} title={o.title} disabled={busy}
            className={`act-pick ${o.id === value ? 'is-active' : ''}`} onClick={() => onPick(o.id)}>
            {o.icon}<span>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const TIME_ICONS = { Bullet: Rocket, Blitz: Zap, Rapid: Timer, 'No clock': NoClock };
const RECENT_KEY = 'mooted:chess-times';
const recentTimes = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((id) => findTimeControl(id)).slice(0, 3); } catch { return []; } };

function Dropdown({ icon, label, name, open, onToggle, children }) {
  return (
    <div className={`act-drop ${open ? 'is-open' : ''}`}>
      <button type="button" className="act-drop-head" aria-expanded={open} aria-label={`${name}: ${label}`} onClick={onToggle}>
        {icon}<span>{label}</span><ChevronDown size={18} className="act-drop-arrow" aria-hidden="true" />
      </button>
      {open && <div className="act-drop-body" role="radiogroup" aria-label={name}>{children}</div>}
    </div>
  );
}

export function ChessSetup({ state, act, busy, onDone, channelId, activityId, notify }) {
  const { setup } = state;
  const over = Boolean(onDone);
  const [open, setOpen] = useState(null); // 'time' | 'mode'
  const [recent, setRecent] = useState(recentTimes);
  const set = (patch) => act({ type: 'setup', ...patch });
  const clock = findTimeControl(setup.timeControl);
  const mode = findVariant(setup.variant);
  const canRate = Boolean(ratingCategory(setup.variant, setup.timeControl)) && !state.bot;
  const rated = canRate && setup.rated;
  const waiting = state.status === 'waiting' && state.mySeat;
  const toggle = (id) => setOpen((cur) => (cur === id ? null : id));
  const pickTime = (id) => {
    const next = [id, ...recentTimes().filter((x) => x !== id)].slice(0, 3);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* private window */ }
    setRecent(next);
    if (id !== setup.timeControl) set({ timeControl: id });
    setOpen(null);
  };
  const ClockIcon = TIME_ICONS[clock.name];
  const groups = Object.keys(TIME_ICONS).map((name) => [name, TIME_ICONS[name], TIME_CONTROLS.filter((t) => t.name === name)]);
  if (recent.length) groups.unshift(['Recent', History, recent.map(findTimeControl)]);
  return (
    <div className="act-setup">
      <Dropdown name="Time" open={open === 'time'} onToggle={() => toggle('time')} icon={<ClockIcon size={18} className={`act-time-icon is-${clock.name.split(' ')[0].toLowerCase()}`} aria-hidden="true" />}
        label={clock.id === 'unlimited' ? 'No clock' : `${timeText(clock)} (${clock.name})`}>
        {groups.map(([name, Icon, times]) => (
          <div key={name} className="act-time-group">
            <div className="act-time-name"><Icon size={15} className={`act-time-icon is-${name.split(' ')[0].toLowerCase()}`} aria-hidden="true" />{name}</div>
            <div className="act-set-options is-times">
              {times.map((t) => <button key={t.id} type="button" role="radio" aria-checked={t.id === setup.timeControl} disabled={busy} className={`act-pick ${t.id === setup.timeControl ? 'is-chosen' : ''}`} onClick={() => pickTime(t.id)}><span>{t.id === 'unlimited' ? 'Unlimited' : timeText(t)}</span></button>)}
            </div>
          </div>
        ))}
      </Dropdown>
      <Dropdown name="Game mode" open={open === 'mode'} onToggle={() => toggle('mode')} icon={<VariantIcon id={setup.variant} size={18} />} label={mode.name}>
        {CHESS_VARIANTS.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={v.id === setup.variant} disabled={busy} className={`act-mode ${v.id === setup.variant ? 'is-chosen' : ''}`}
            onClick={() => { if (v.id !== setup.variant || v.id === 'chess960') set({ variant: v.id }); setOpen(null); }}>
            <VariantIcon id={v.id} size={18} /><span><b>{v.name}</b><small>{v.short}</small></span>
          </button>
        ))}
      </Dropdown>
      {setup.variant !== 'standard' && open !== 'mode' && <p className="act-set-note">{mode.rules}</p>}
      <button type="button" className="act-switch" role="switch" aria-checked={rated} disabled={busy || !canRate} onClick={() => set({ rated: !setup.rated })}>
        <span><b>Rated game</b><small>{state.bot ? 'Games against the computer aren’t rated' : canRate ? (rated ? 'Changes both players’ rating' : 'Just for fun') : 'Rated games need a clock'}</small></span>
        <i aria-hidden="true" />
      </button>
      {!over && state.mySeat && (
        <Choices label="Your side" className="is-sides" value={state.mySeat} busy={busy} onPick={(side) => side !== state.mySeat && act({ type: 'side', side })}
          options={[{ id: 'white', label: 'White' }, { id: 'random', label: 'Random' }, { id: 'black', label: 'Black' }]} />
      )}
      {ONLINE_PLAY && waiting && <OnlinePlay state={state} channelId={channelId} activityId={activityId} notify={notify} />}
      {(waiting || state.bot) && !over && (
        <Choices label={state.bot ? 'Computer level' : 'Play the computer'} className="is-levels" value={state.bot?.level} busy={busy}
          onPick={(level) => level !== state.bot?.level && act({ type: 'addBot', level })}
          options={BOT_LEVELS.map((l) => ({ id: l.id, label: l.name }))} />
      )}
      {state.bot && !over && <button type="button" className="act-btn act-btn-sm" disabled={busy} onClick={() => act({ type: 'removeBot' })}><X size={14} /> Play a person instead</button>}
      {over && <button type="button" className="act-btn act-btn-sm" onClick={onDone}>Done</button>}
    </div>
  );
}

/** One line that says what is being played. */
export function GameLabel({ state }) {
  const clock = findTimeControl(state.timeControl);
  return (
    <span className="act-game-label" title={findVariant(state.variant)?.rules}>
      <VariantIcon id={state.variant} size={15} />
      <span>{state.variant === 'standard' ? clock?.name || 'Chess' : findVariant(state.variant)?.name}{clock && clock.id !== 'unlimited' ? ` ${clock.label}` : ''}</span>
      <small>{state.bot ? 'Computer' : `${state.online ? 'Online · ' : ''}${state.rated ? 'Rated' : 'Not rated'}`}</small>
    </span>
  );
}

// ---- Review ----
export const GRADES = {
  brilliant: { name: 'Brilliant', is: 'is brilliant', mark: '!!' }, great: { name: 'Great', is: 'is a great move', mark: '!' },
  best: { name: 'Best', is: 'is the best move', mark: '★' }, excellent: { name: 'Excellent', is: 'is excellent', mark: '✓' },
  good: { name: 'Good', is: 'is good', mark: '✓' }, book: { name: 'Opening', is: 'is an opening move', mark: '≡' }, forced: { name: 'Forced', is: 'was forced', mark: '→' },
  inaccuracy: { name: 'Inaccuracy', is: 'is an inaccuracy', mark: '?!' }, mistake: { name: 'Mistake', is: 'is a mistake', mark: '?' },
  miss: { name: 'Missed win', is: 'misses a win', mark: '×' }, blunder: { name: 'Blunder', is: 'is a blunder', mark: '??' },
};
export const isBadGrade = (grade) => ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(grade);
const MATE = 100_000;
const scoreText = (s) => {
  if (Math.abs(s) > MATE - 200) { const n = Math.ceil((MATE - Math.abs(s)) / 2); return n ? `${s > 0 ? '+' : '−'}M${n}` : s > 0 ? '1–0' : '0–1'; }
  return `${s > 0 ? '+' : s < 0 ? '−' : ''}${Math.abs(s / 100).toFixed(1)}`;
};
const share = (s) => 100 / (1 + Math.exp(-0.0037 * Math.max(-1500, Math.min(1500, s))));

/** Works the review out with a few workers at once. Returns { promise, stop }. */
export function runReview({ startFen, variant, codes, moves }, onProgress) {
  const size = codes.length + 1;
  const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1, size));
  const workers = Array.from({ length: count }, () => new Worker(new URL('./chess-worker.js', import.meta.url), { type: 'module' }));
  const ask = (worker, message, progress) => new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.progress) progress?.();
      else if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = () => reject(new Error('The review stopped working. Try again.'));
    worker.postMessage({ id: 1, startFen, variant, codes, ...message });
  });
  const stop = () => workers.forEach((w) => w.terminate());
  let done = 0;
  const promise = Promise.all(workers.map((w, first) => ask(w, { type: 'assess', first, step: count }, () => { done += 1; onProgress(done / size * 0.9); })))
    .then((parts) => {
      const scores = [];
      for (const [i, s] of parts.flat()) scores[i] = s;
      return ask(workers[0], { type: 'review', scores, sans: moves });
    }).finally(stop);
  return { promise, stop };
}

function ReviewGraph({ review, ply, goTo }) {
  const last = Math.max(1, review.scores.length - 1);
  const x = (i) => i / last * 300;
  const y = (s) => 60 - share(s) * 0.6;
  const points = review.scores.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(' ');
  const pick = (e) => { const r = e.currentTarget.getBoundingClientRect(); goTo(Math.round((e.clientX - r.left) / r.width * last)); };
  return (
    <div className="act-graph" onPointerDown={(e) => { if (e.button) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } pick(e); }} onPointerMove={(e) => { if (e.buttons & 1) pick(e); }}
      role="img" aria-label="How the game went. White is ahead where the light area is taller." title="Tap to jump to a move">
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={`0,60 ${points} 300,60`} />
        <line x1="0" x2="300" y1="30" y2="30" />
      </svg>
      {review.moves.map((m, i) => (['blunder', 'miss', 'mistake', 'brilliant', 'great'].includes(m.grade) ? <i key={i} className={`is-${m.grade}`} style={{ left: `${(i + 1) / last * 100}%`, top: `${100 - share(review.scores[i + 1])}%` }} /> : null))}
      <b style={{ left: `${Math.min(last, ply) / last * 100}%` }} />
    </div>
  );
}

const Grade = ({ id }) => <span className={`act-badge is-${id}`} aria-hidden="true">{GRADES[id].mark}</span>;

export function ChessReview({ review, ply, moves, people, goTo, retry, onRetry, onAnswer }) {
  const [details, setDetails] = useState(false);
  const score = review.scores[Math.min(ply, review.scores.length - 1)] ?? 0;
  const current = ply > 0 ? review.moves[ply - 1] : null;
  const bad = review.moves.map((m, i) => (isBadGrade(m.grade) ? i + 1 : 0)).filter(Boolean);
  const next = bad.find((n) => n > ply) || bad[0];
  const rows = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'].filter((g) => review.white.count[g] || review.black.count[g]);
  const line = current?.better?.line || [];
  const moveNumber = (n) => `${Math.ceil(n / 2)}${n % 2 ? '.' : '…'}`;
  return (
    <div className="act-review">
      <div className="act-review-sides">
        {['white', 'black'].map((c) => (
          <div key={c}>
            {people[c]?.bot ? <ComputerFace size={30} /> : <Avatar person={people[c] || { displayName: c === 'white' ? 'White' : 'Black' }} size={30} />}
            <span><b>{people[c]?.displayName || (c === 'white' ? 'White' : 'Black')}</b><small>{c === 'white' ? 'White' : 'Black'}</small></span>
            <strong title="Accuracy">{review[c].accuracy == null ? '–' : `${review[c].accuracy}%`}</strong>
          </div>
        ))}
      </div>
      <ReviewGraph review={review} ply={ply} goTo={goTo} />
      <div className="act-coach" role="status">
        {retry ? (
          <>
            <p><b>{retry.status === 'right' ? 'That’s it!' : retry.status === 'wrong' ? 'Not quite.' : retry.status === 'checking' ? 'Checking…' : 'Find a better move.'}</b>{retry.status === 'right' ? ` ${retry.san} is a strong move here.` : retry.status === 'wrong' ? ` ${retry.san} isn’t the one. Have another go.` : retry.status === 'try' ? ` Play it on the board for ${review.moves[retry.ply - 1].color === 'w' ? 'White' : 'Black'}.` : ''}</p>
            <div className="act-game-buttons">
              {retry.status !== 'right' && <button type="button" className="act-btn act-btn-sm" onClick={onAnswer}>Show the answer</button>}
              <button type="button" className="act-btn act-btn-sm" onClick={() => goTo(retry.ply)}>{retry.status === 'right' ? 'Carry on' : 'Stop'}</button>
            </div>
          </>
        ) : (
          <>
            <header>
              {current ? <Grade id={current.grade} /> : <span className="act-badge is-book" aria-hidden="true">≡</span>}
              <b>{current ? `${moveNumber(ply)} ${moves[ply - 1]} ${GRADES[current.grade].is}` : review.opening || 'Start of the game'}</b>
              <em className={score >= 0 ? 'is-white' : 'is-black'} title="Position score, in pawns. Plus is good for White.">{scoreText(score)}</em>
            </header>
            <p>{current ? current.note : bad.length ? `${bad.length} ${bad.length === 1 ? 'move is' : 'moves are'} worth a second look.` : 'A clean game with no real mistakes.'}</p>
            {line.length > 0 && <p className="act-coach-line">{isBadGrade(current.grade) ? 'Better: ' : 'Best: '}<b>{line[0]}</b>{line.length > 1 && <span> {line.slice(1).join(' ')}</span>}</p>}
            <div className="act-game-buttons">
              {current && isBadGrade(current.grade) && current.better && onRetry && <button type="button" className="act-btn act-btn-sm" onClick={() => onRetry(ply)}><RotateCcw size={14} /> Try again</button>}
              {next && <button type="button" className="act-btn act-btn-primary act-btn-sm" onClick={() => goTo(next)}>{ply >= bad[bad.length - 1] ? 'First mistake' : 'Next mistake'}</button>}
            </div>
          </>
        )}
      </div>
      <button type="button" className="act-more" aria-expanded={details} onClick={() => setDetails((v) => !v)}>Move breakdown <ChevronDown size={16} aria-hidden="true" /></button>
      {details && (
        <table>
          <thead><tr><td /><th scope="col">White</th><th scope="col">Black</th></tr></thead>
          <tbody>
            {rows.map((g) => <tr key={g}><th scope="row"><Grade id={g} />{GRADES[g].name}</th><td>{review.white.count[g] || 0}</td><td>{review.black.count[g] || 0}</td></tr>)}
            {[['opening', 'Opening accuracy'], ['middle', 'Middle game accuracy'], ['endgame', 'Endgame accuracy']].filter(([k]) => review.white[k] != null || review.black[k] != null).map(([k, label]) => (
              <tr key={k}><th scope="row">{label}</th>{['white', 'black'].map((c) => <td key={c}>{review[c][k] == null ? '–' : `${review[c][k]}%`}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
      {review.opening && ply > 0 && <p className="act-review-opening">{review.opening}</p>}
    </div>
  );
}

// ---- Online play ----
export function OnlinePlay({ state, channelId, activityId, notify }) {
  const [players, setPlayers] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      fetch('/api/chess/online').then((r) => (r.ok ? r.json() : null)).then((data) => { if (alive && data) setPlayers(data.players); }).catch(() => {});
    };
    load();
    const timer = setInterval(load, 4000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  const send = (body) => {
    setBusy(true);
    onlineRequest(channelId, activityId, body).catch((error) => notify(error.message)).finally(() => setBusy(false));
  };
  return (
    <div className="act-online">
      {state.seeking ? (
        <div className="act-seeking" role="status"><Globe size={18} aria-hidden="true" /><span><b>Looking for an opponent</b><small>Anyone on Mooted who picks this game can join you.</small></span><button type="button" className="act-btn act-btn-sm" disabled={busy} onClick={() => send({ action: 'cancel' })}>Cancel</button></div>
      ) : (
        <button type="button" className="act-btn act-btn-primary act-online-go" disabled={busy} onClick={() => send({ action: 'seek' })}><Globe size={17} /> Play online</button>
      )}
      {players.length > 0 && (
        <>
          <div className="act-set-label">Looking for a game</div>
          <ul>
            {players.map((p) => (
              <li key={p.id}>
                <Avatar person={p} size={30} />
                <span><b>{p.displayName}{p.rating && <em>{ratingText(p.rating)}</em>}</b><small>{p.variant === 'standard' ? '' : `${findVariant(p.variant)?.name} · `}{timeText(findTimeControl(p.timeControl))} · {p.rated ? 'Rated' : 'Not rated'}</small></span>
                <button type="button" className="act-btn act-btn-sm" disabled={busy} onClick={() => send({ action: 'accept', userId: p.id })} aria-label={`Play ${p.displayName}`}>Play</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Sends an online action. The new board arrives over the usual activity updates. */
export async function onlineRequest(channelId, activityId, body) {
  const response = await fetch(`/api/channels/${encodeURIComponent(channelId)}/chess/online`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ activityId, ...body }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'That did not work.');
}

export const ComputerFace = ({ size }) => <span className="act-avatar act-avatar-bot" style={{ width: size, height: size }} aria-hidden="true"><Bot size={Math.round(size * 0.6)} /></span>;
