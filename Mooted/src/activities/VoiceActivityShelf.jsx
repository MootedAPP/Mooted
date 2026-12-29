import React from 'react';
import { Gamepad2, LogOut, Plus, Square } from 'lucide-react';
import { Avatar, GAME_ICONS, findPerson } from './activity-shared.jsx';
import { formatElapsed, useTicker } from '../voice-activity.js';

// "Mooted Chess", "Mooted Chess 2", … so two copies of the same game can be told apart.
export function activityLabel(activity, activities = []) {
  const same = activities.filter(item => item.game === activity.game);
  const index = same.findIndex(item => item.id === activity.id);
  return same.length > 1 && index > 0 ? `${activity.name} ${index + 1}` : activity.name;
}

export function ActivityGameIcon({ game, size = 22 }) {
  const Icon = GAME_ICONS[game];
  return Icon ? <Icon size={size} /> : <Gamepad2 size={size} />;
}

function Members({ ids = [], participants }) {
  const shown = ids.slice(0, 3), extra = ids.length - shown.length;
  const names = ids.map(id => findPerson(participants, id).displayName || 'Someone').join(', ');
  return (
    <span className="voice-activity-card-members" title={names} aria-label={`${ids.length} ${ids.length === 1 ? 'player' : 'players'}: ${names}`}>
      {shown.map(id => <Avatar key={id} person={findPerson(participants, id)} size={22} />)}
      {extra > 0 && <span className="voice-activity-card-more">+{extra}</span>}
    </span>
  );
}

// The running activities in a voice channel, each with its own players and Join / Leave buttons.
export function VoiceActivityShelf({ activities, focusedId, participants, canEnd, full, onJoin, onLeave, onFocus, onEnd, onAdd }) {
  const now = useTicker(activities.length > 0);
  if (!activities.length) return null;
  return (
    <section className="voice-activity-shelf" aria-label="Activities in this channel">
      {activities.map(activity => {
        const label = activityLabel(activity, activities), focused = activity.id === focusedId;
        return (
          <article key={activity.id} className={`voice-activity-card${activity.joined ? ' joined' : ''}${focused ? ' focused' : ''}`}>
            <button type="button" className="voice-activity-card-main" onClick={() => (activity.joined ? onFocus(activity.id) : onJoin(activity.id))} aria-current={focused ? 'true' : undefined} title={activity.joined ? `Show ${label}` : `Join ${label}`}>
              <span className="voice-activity-card-icon" aria-hidden="true"><ActivityGameIcon game={activity.game} /></span>
              <span className="voice-activity-card-text">
                <b>{label}</b>
                <small><span>{activity.summary}</span><span aria-hidden="true">·</span><time dateTime={activity.startedAt}>{formatElapsed(activity.startedAt, now)}</time></small>
              </span>
            </button>
            <Members ids={activity.members} participants={participants} />
            <span className="voice-activity-card-actions">
              {activity.joined
                ? <><button type="button" className="voice-activity-join voice-activity-open" onClick={() => onFocus(activity.id)} aria-label={`Open ${label}`}>Open</button><button type="button" className="voice-activity-leave" onClick={() => onLeave(activity.id)} title={`Leave ${label}`} aria-label={`Leave ${label}`}><LogOut size={15} /></button></>
                : <button type="button" className="voice-activity-join" onClick={() => onJoin(activity.id)} aria-label={`Join ${label}`}>Join</button>}
              {canEnd(activity) && <button type="button" className="voice-activity-end" onClick={() => onEnd(activity.id)} title={`End ${label}`} aria-label={`End ${label}`}><Square size={13} /></button>}
            </span>
          </article>
        );
      })}
      {onAdd && !full && <button type="button" className="voice-activity-add" onClick={onAdd} title="Start another activity" aria-label="Start another activity"><Plus size={16} /></button>}
    </section>
  );
}

export default VoiceActivityShelf;
