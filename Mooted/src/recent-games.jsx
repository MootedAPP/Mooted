// The Activity tab on a big profile: games played in the last 30 days (server: src/recent-games.js).
import React from 'react';
import {Gamepad2, X, Zap} from 'lucide-react';
import {GamePicture, useActivity} from './rich-presence.jsx';
import {shortAge} from './dm-preview.js';
import './recent-games.css';

const ago = time => { const age = shortAge(new Date(time).toISOString()); return age === 'now' ? 'Just now' : age + ' ago'; };

export function RecentGames({member, visible = true, compact = false}) {
  const activity = useActivity(member.id), current = visible ? activity?.name || '' : '';
  const [state, setState] = React.useState({loading: true, games: [], enabled: true, error: ''}), [, tick] = React.useState(0);
  React.useEffect(() => { const timer = setInterval(() => tick(value => value + 1), 60000); return () => clearInterval(timer); }, []);
  React.useEffect(() => {
    let active = true;
    fetch(`/api/users/${encodeURIComponent(member.id)}/recent-games`).then(async response => {
      if (!response.ok) throw Error('Could not load recent activity.');
      const data = await response.json();
      if (active) setState({loading: false, games: data.games || [], enabled: data.enabled !== false, error: ''});
    }).catch(() => active && setState(value => ({...value, loading: false, error: 'Could not load recent activity. Try again in a moment.'})));
    return () => { active = false; };
  }, [member.id, current]);
  const remove = async name => {
    const response = await fetch('/api/me/recent-games', {method: 'DELETE', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name})}).catch(() => null);
    setState(value => response?.ok ? {...value, error: '', games: value.games.filter(game => game.name !== name)} : {...value, error: 'Could not remove that game. Try again.'});
  };
  if (state.loading && compact) return null;
  if (state.loading) return <p className="full-profile-mutual-status" role="status">Loading recent activity…</p>;
  // Someone playing right now may not be in the saved list, for example when they turned the history off.
  const games = current && !state.games.some(game => game.name === current) ? [{...activity, lastPlayed: Date.now(), streak: 0, live: true}, ...state.games] : [...state.games].sort((a, b) => (b.name === current) - (a.name === current));
  const shown = compact ? games.slice(0, 3) : games;
  if (compact && !shown.length) return <p className="pw-note">No games in the last 30 days.</p>;
  return <div className="recent-games">
    {!compact && <header><h2>Recent activity</h2><p>{member.self ? state.enabled ? 'Games you played in the last 30 days. You can turn this off in Settings, under Privacy.' : 'Your recent games are turned off. You can turn them on in Settings, under Privacy.' : `Games ${member.displayName} played in the last 30 days.`}</p></header>}
    {state.error && <p className="recent-games-error" role="alert">{state.error}</p>}
    {shown.length ? <ul>{shown.map(game => <li key={game.name}>
      <GamePicture activity={game}/>
      <span className="recent-game-text"><b>{game.name}</b><span>
        {game.name === current ? <small className="is-playing"><Gamepad2 aria-hidden="true"/>Playing now</small> : <small><Gamepad2 aria-hidden="true"/>{ago(game.lastPlayed)}</small>}
        {game.streak > 1 && <small title={`Played ${game.streak} days in a row`}><Zap fill="currentColor" aria-hidden="true"/>{game.streak}x Streak</small>}
      </span></span>
      {member.self && !compact && !game.live && game.name !== current && <button type="button" className="recent-game-remove" title="Remove from your activity" aria-label={`Remove ${game.name} from your activity`} onClick={() => remove(game.name)}><X aria-hidden="true"/></button>}
    </li>)}</ul> : !state.error && <div className="recent-games-empty"><Gamepad2 aria-hidden="true"/><b>No recent games</b><p>{member.self ? 'Games you play with the Mooted desktop app open show up here.' : 'Games they play with the Mooted desktop app open show up here.'}</p></div>}
  </div>;
}
