// Your chess ratings, game history and the leaderboard, plus the viewer for looking back at a saved game.
import {MootedSelect} from '../mooted-select.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Equal, Heart, Minus, Plus, Rocket, Timer, X, Zap } from 'lucide-react';
import { ChessPiece } from './ActivityViews.jsx';
import { Avatar } from './activity-shared.jsx';
import { ChessReview, ComputerFace, GRADES, ratingText, runReview, useBoardTheme, VariantIcon } from './chess-panels.jsx';
import { botName, findTimeControl, RATING_CATEGORIES, timeText } from './chess-options.js';
import { FILES, findVariant, replayGame, sqName } from './chess-rules.js';

const request = async (url, options) => {
  const response = await fetch(url, options);
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'That could not be loaded.');
  return data;
};
/** Keeps a favourite or an accuracy with a saved game. */
export const saveGameNote = (id, body) => request(`/api/chess/games/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const CATEGORY_ICONS = { bullet: Rocket, blitz: Zap, rapid: Timer };
function CategoryIcon({ id, size = 20 }) {
  const Icon = CATEGORY_ICONS[id];
  return <span className={`act-cat is-${id}`} aria-hidden="true">{Icon ? <Icon size={size} /> : <VariantIcon id={id} size={size} />}</span>;
}
const categoryName = (id) => RATING_CATEGORIES.find((c) => c.id === id)?.name || id;
const dateText = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const person = (p) => (p.bot ? { ...p, displayName: botName(p.level) } : p);
const HOW = { checkmate: 'by checkmate', resigned: 'by resignation', abandoned: 'after a player left', timeout: 'on time' };
const ENDINGS = { checkmate: 'Checkmate', stalemate: 'Stalemate', draw: 'Draw', variant: 'Won by the rules of this mode', resigned: 'Resignation', abandoned: 'Player left', timeout: 'Out of time' };

function RatingCard({ rating }) {
  const [at, setAt] = useState(null);
  const { points } = rating;
  const values = points.map((p) => p.rating);
  const low = Math.min(...values) - 8;
  const high = Math.max(...values) + 8;
  const x = (i) => i / Math.max(1, points.length - 1) * 100;
  const y = (v) => 40 - (v - low) / (high - low) * 36;
  const line = points.map((p, i) => `${x(i).toFixed(2)},${y(p.rating).toFixed(2)}`).join(' ');
  const point = at == null ? null : points[at];
  const Arrow = rating.change < 0 ? ArrowDown : ArrowUp;
  return (
    <article className="act-hubcard">
      <CategoryIcon id={rating.category} size={26} />
      <div>
        <small>{categoryName(rating.category)}</small>
        <p><b>{rating.rating == null ? '–' : ratingText(rating)}</b>{rating.change !== 0 && <em className={rating.change < 0 ? 'is-down' : 'is-up'} title="Change over the last 30 days"><Arrow size={13} aria-hidden="true" />{Math.abs(rating.change)}</em>}</p>
      </div>
      {points.length > 1 ? (
        <div className="act-spark" role="img" aria-label={`Rating over your last ${points.length - 1} rated games`}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(points.length - 1, Math.round((e.clientX - r.left) / r.width * (points.length - 1))))); }}
          onPointerLeave={() => setAt(null)}>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polygon points={`0,40 ${line} 100,40`} /><polyline points={line} /></svg>
          {point && <i style={{ left: `${x(at)}%`, top: `${y(point.rating) / 40 * 100}%` }} />}
        </div>
      ) : <div className="act-spark is-empty">No rated games yet</div>}
      <small className="act-hubcard-foot">{point ? `${point.rating}${point.at ? ` · ${dateText(point.at)}` : ' · start'}` : `${rating.wins} won · ${rating.draws} drawn · ${rating.losses} lost`}</small>
    </article>
  );
}

function Player({ game, side }) {
  const p = person(game[side]);
  return (
    <span className={`act-hist-player ${game.winner && game.winner !== side ? 'is-beaten' : ''}`}>
      {p.bot ? <ComputerFace size={24} /> : <Avatar person={p} size={24} />}
      <i className={`act-hist-side is-${side}`} title={side === 'white' ? 'White' : 'Black'} />
      <b>{p.displayName}</b>{p.rating != null && <small>{p.rating}</small>}
    </span>
  );
}

function dayText(iso) {
  const day = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  return day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', ...(day.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
}
const byDay = (games) => {
  const days = [];
  for (const g of games) {
    const name = dayText(g.endedAt);
    if (days[days.length - 1]?.name !== name) days.push({ name, games: [] });
    days[days.length - 1].games.push(g);
  }
  return days;
};

function Summary({ me, tally, total }) {
  return (
    <header className="act-me">
      <Avatar person={me} size={52} />
      <div className="act-me-name"><h4>{me?.displayName}</h4><small>{total} {total === 1 ? 'game' : 'games'} played</small></div>
      {total > 0 && (
        <div className="act-me-record">
          <p><span><b>{tally.win}</b> won</span><span><b>{tally.draw}</b> drawn</span><span><b>{tally.loss}</b> lost</span><strong>{Math.round(tally.win / total * 100)}% wins</strong></p>
          <div aria-hidden="true">{['win', 'draw', 'loss'].map((r) => tally[r] > 0 && <i key={r} className={`is-${r}`} style={{ flexGrow: tally[r] }} />)}</div>
        </div>
      )}
    </header>
  );
}

const SHOW = [['all', 'All'], ['win', 'Won'], ['draw', 'Drawn'], ['loss', 'Lost'], ['favourites', 'Favourites']];
const RESULTS = { win: { icon: Plus, name: 'Won' }, loss: { icon: Minus, name: 'Lost' }, draw: { icon: Equal, name: 'Drawn' } };

function MyGames({ onOpen, onPlay }) {
  const [data, setData] = useState(null);
  const [show, setShow] = useState('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = (job) => { setBusy(true); setError(''); job.catch((e) => setError(e.message)).finally(() => setBusy(false)); };
  useEffect(() => { run(request('/api/chess/profile').then(setData)); }, []);
  const filter = (next) => { setShow(next); run(request(`/api/chess/games?show=${next}`).then((page) => setData((d) => ({ ...d, ...page })))); };
  const more = () => run(request(`/api/chess/games?show=${show}&before=${data.games[data.games.length - 1].id}`).then((page) => setData((d) => ({ ...d, more: page.more, games: [...d.games, ...page.games] }))));
  const like = (game) => {
    const mark = (value) => setData((d) => ({ ...d, games: d.games.map((g) => (g.id === game.id ? { ...g, favourite: value } : g)) }));
    mark(!game.favourite);
    saveGameNote(game.id, { favourite: !game.favourite }).catch((e) => { mark(game.favourite); setError(e.message); });
  };
  if (!data) return <p className="act-hub-empty">{error || 'Loading…'}</p>;
  const cards = data.ratings.filter((r, i) => i < 3 || r.rating != null);
  return (
    <>
      <Summary me={data.me} tally={data.tally} total={data.total} />
      <div className="act-hubcards">{cards.map((r) => <RatingCard key={r.category} rating={r} />)}</div>
      <section className="act-block">
        <header className="act-hist-title">
          <h4>Game history</h4>
          {data.total > 0 && (
            <div role="group" aria-label="Games to show">
              {SHOW.map(([id, name]) => <button key={id} type="button" className={`act-pick ${show === id ? 'is-active' : ''}`} aria-pressed={show === id} disabled={busy} onClick={() => filter(id)}><span>{name}</span></button>)}
            </div>
          )}
        </header>
        {data.games.length > 0 ? byDay(data.games).map((day) => (
          <div key={day.name} className="act-hist">
            <h5>{day.name}</h5>
            {day.games.map((g) => {
              const Icon = RESULTS[g.result].icon;
              const change = g[g.side].change;
              const accuracy = g[g.side].accuracy;
              return (
                <div key={g.id} className="act-hist-row">
                  <button type="button" className="act-hist-open" onClick={() => onOpen(g.id)} aria-label={`Look back at your game against ${person(g[g.side === 'white' ? 'black' : 'white']).displayName}. ${RESULTS[g.result].name}.`} />
                  <i className={`act-hist-mark is-${g.result}`} aria-hidden="true"><Icon size={16} strokeWidth={3.2} /></i>
                  <span className="act-hist-players"><Player game={g} side="white" /><Player game={g} side="black" /></span>
                  <span className="act-hist-how">
                    <b>{RESULTS[g.result].name}{g.winner && HOW[g.status] ? ` ${HOW[g.status]}` : ''}</b>
                    <small><CategoryIcon id={g.variant !== 'standard' ? g.variant : g.category || 'standard'} size={14} />{g.variant === 'standard' ? '' : `${findVariant(g.variant)?.name} · `}{timeText(findTimeControl(g.timeControl))} · {g.moveCount} {g.moveCount === 1 ? 'move' : 'moves'}</small>
                  </span>
                  <span className={`act-hist-change ${change > 0 ? 'is-up' : change < 0 ? 'is-down' : ''}`} title="Rating change">{change == null ? '' : change === 0 ? '0' : `${change > 0 ? '+' : '−'}${Math.abs(change)}`}</span>
                  <span className="act-hist-acc">{accuracy == null ? <em>Review</em> : <><b>{accuracy}%</b><small>accuracy</small></>}</span>
                  <button type="button" className={`act-icon-btn act-hist-like ${g.favourite ? 'is-on' : ''}`} aria-pressed={g.favourite} aria-label="Favourite" title="Favourite" onClick={() => like(g)}><Heart size={17} /></button>
                </div>
              );
            })}
          </div>
        )) : (
          <div className="act-hub-empty">{show === 'favourites' ? 'No favourites yet. Press the heart beside a game to keep it here.' : show === 'all' ? 'Games you finish are kept here.' : 'No games here yet.'}{show === 'all' && <button type="button" className="act-btn act-btn-primary" onClick={onPlay}>Play</button>}</div>
        )}
        {data.more && <button type="button" className="act-block-foot" disabled={busy} onClick={more}>See more <ChevronRight size={15} aria-hidden="true" /></button>}
      </section>
      {error && <p className="act-hub-empty" role="alert">{error}</p>}
    </>
  );
}

function Leaderboard({ channelId, me, first }) {
  const [category, setCategory] = useState('all');
  const [scope, setScope] = useState(first);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setError('');
    request(`/api/channels/${encodeURIComponent(channelId)}/chess/leaderboard?category=${category}&scope=${scope}`)
      .then((body) => { if (alive) setData({ ...body, for: category }); })
      .catch((e) => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [channelId, category, scope]);
  const boards = (data?.for === category ? data.boards : []).filter((b, i) => category !== 'all' || i < 3 || b.rows.length);
  return (
    <div className="act-lead">
        <div className="act-lead-pick">
          <MootedSelect aria-label="Game type" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All game types</option>
            {RATING_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </MootedSelect>
          <MootedSelect aria-label="Who to show" value={data && data.for === category ? data.scope : scope} onChange={(e) => setScope(e.target.value)}>
            <option value="everyone">Everyone on Mooted</option>
            <option value="friends">Friends</option>
            {data?.hasServer && <option value="server">This server</option>}
          </MootedSelect>
        </div>
        {error && <p className="act-hub-empty" role="alert">{error}</p>}
        {boards.map((b) => (
          <section key={b.category} className="act-block act-lead-board">
            <div className="act-lead-name"><CategoryIcon id={b.category} size={38} /><h4>{categoryName(b.category)}</h4></div>
            {b.rows.length ? (
              <ol>
                {b.rows.map((r) => (
                  <li key={r.id} className={String(r.id) === String(me?.id) ? 'is-me' : ''} title={`${r.wins} won · ${r.draws} drawn · ${r.losses} lost`}>
                    <span className={`act-place is-${r.place}`}>{r.place > 3 && '#'}{r.place}</span>
                    <Avatar person={r} size={34} /><b>{r.displayName}</b><span title={r.provisional ? 'This rating is still settling' : undefined}>{ratingText(r)}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="act-hub-empty">Nobody has a rating here yet.</p>}
            {b.more && <button type="button" className="act-block-foot" onClick={() => setCategory(b.category)}>See all <ChevronRight size={15} aria-hidden="true" /></button>}
          </section>
        ))}
    </div>
  );
}

function SavedGame({ id }) {
  const [game, setGame] = useState(null);
  const [error, setError] = useState('');
  const [ply, setPly] = useState(0);
  const [review, setReview] = useState(null);
  const [theme] = useBoardTheme();
  useEffect(() => {
    let job = null;
    let alive = true;
    request(`/api/chess/games/${id}`).then(({ game: found }) => {
      if (!alive) return;
      setGame(found);
      setReview({ progress: 0 });
      job = runReview(found, (progress) => { if (alive) setReview((r) => (r?.result ? r : { progress })); });
      job.promise.then((result) => {
        if (!alive) return;
        setReview({ result });
        saveGameNote(id, { accuracy: { white: result.white.accuracy, black: result.black.accuracy } }).catch(() => {});
      }).catch(() => { if (alive) setReview(null); });
    }).catch((e) => { if (alive) setError(e.message); });
    return () => { alive = false; job?.stop(); };
  }, [id]);
  const line = useMemo(() => (game ? replayGame(game.startFen, game.variant, game.codes) : []), [game]);
  if (!game) return <p className="act-hub-empty">{error || 'Loading…'}</p>;
  const last = line.length - 1;
  const goTo = (n) => setPly(Math.max(0, Math.min(last, n)));
  const { pos, move } = line[ply];
  const grade = ply && review?.result ? review.result.moves[ply - 1].grade : null;
  const from = move && !move.drop ? move.from : null;
  const order = [...Array(64).keys()];
  if (game.side === 'black') order.reverse();
  const top = game.side === 'black' ? 'white' : 'black';
  const seat = (side) => <div className="act-saved-seat"><Player game={game} side={side} />{game[side].change != null && <em>{game[side].change >= 0 ? '+' : '−'}{Math.abs(game[side].change)}</em>}</div>;
  return (
    <div className="act-saved" onKeyDown={(e) => { const next = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: last }[e.key]; if (next != null) { e.preventDefault(); goTo(next); } }}>
      <div className="act-saved-main">
        {seat(top)}
        <div className="act-saved-board" style={{ '--act-sq-light': theme.light, '--act-sq-dark': theme.dark }} role="img" aria-label={ply ? `Board after ${game.moves[ply - 1]}` : 'Board at the start'}>
          {order.map((i) => (
            <span key={i} className={`act-sq ${((i >> 3) + i) % 2 ? 'is-dark' : 'is-light'}`}>
              {(i === from || i === move?.to) && <span className="act-hl act-hl-last" />}
              {pos.board[i] && <span className="act-piece-wrap"><ChessPiece code={pos.board[i]} /></span>}
              {grade && i === move.to && <span className={`act-badge act-badge-board is-${grade}`} aria-hidden="true">{GRADES[grade].mark}</span>}
              {(game.side === 'black' ? i < 8 : i > 55) && <span className="act-coord act-coord-file">{FILES[i % 8]}</span>}
              {i % 8 === (game.side === 'black' ? 7 : 0) && <span className="act-coord act-coord-rank">{sqName(i)[1]}</span>}
            </span>
          ))}
        </div>
        {seat(game.side)}
      </div>
      <div className="act-saved-side">
        <p className="act-saved-about">{game.variant === 'standard' ? '' : `${findVariant(game.variant)?.name} · `}{timeText(findTimeControl(game.timeControl))} · {game.rated ? 'Rated' : 'Not rated'} · {ENDINGS[game.status]}</p>
        <div className="act-steps" role="group" aria-label="Step through the game">
          <button type="button" className="act-icon-btn" disabled={!ply} onClick={() => goTo(0)} aria-label="First position"><ChevronFirst size={18} /></button>
          <button type="button" className="act-icon-btn" disabled={!ply} onClick={() => goTo(ply - 1)} aria-label="Back one move"><ChevronLeft size={18} /></button>
          <span>{ply ? `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${game.moves[ply - 1]}` : 'Start'}</span>
          <button type="button" className="act-icon-btn" disabled={ply === last} onClick={() => goTo(ply + 1)} aria-label="Forward one move"><ChevronRight size={18} /></button>
          <button type="button" className="act-icon-btn" disabled={ply === last} onClick={() => goTo(last)} aria-label="Last position"><ChevronLast size={18} /></button>
        </div>
        {review?.result
          ? <ChessReview review={review.result} ply={ply} moves={game.moves} goTo={goTo} people={{ white: person(game.white), black: person(game.black) }} />
          : review ? <div className="act-review-wait" role="status"><span>Looking over the game</span><progress value={review.progress} max={1} /></div> : <p className="act-hub-empty">This game could not be reviewed.</p>}
      </div>
    </div>
  );
}

export function ChessHub({ channelId, me, onClose }) {
  const [tab, setTab] = useState('games');
  const [gameId, setGameId] = useState(null);
  const closeRef = useRef(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  const back = () => (gameId ? setGameId(null) : onClose());
  return (
    <section className="act-hub" role="dialog" aria-label="Chess" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); back(); } }}>
      <header className="act-hub-head">
        {gameId ? <button type="button" className="act-btn" onClick={back}><ArrowLeft size={16} /> Back</button> : (
          <div role="tablist" aria-label="Chess">
            {[['games', 'My games'], ['leaderboard', 'Leaderboard']].map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>)}
          </div>
        )}
        <button ref={closeRef} type="button" className="act-icon-btn" onClick={onClose} aria-label="Close" title="Close"><X size={19} /></button>
      </header>
      <div className="act-hub-body" key={gameId || tab}>
        <div>{gameId ? <SavedGame id={gameId} /> : tab === 'games' ? <MyGames onOpen={setGameId} onPlay={onClose} /> : <Leaderboard channelId={channelId} me={me} first={String(channelId).startsWith('dm:') ? 'friends' : 'server'} />}</div>
      </div>
    </section>
  );
}
