// Restriction timers are independent of account suspension timers.
export function effectiveModeration(row, now = Date.now()) {
  if (!row) return null;
  const restrictions = JSON.parse(row.restrictions_json || '{}');
  const restrictionExpiries = JSON.parse(row.restriction_expiries_json || '{}');
  for (const feature of Object.keys(restrictionExpiries)) {
    if (restrictionExpiries[feature] && Date.parse(restrictionExpiries[feature]) <= now) {
      delete restrictions[feature];
      delete restrictionExpiries[feature];
    }
  }
  const expired = row.expires_at && Date.parse(row.expires_at) <= now;
  return {...row, status: expired && row.status !== 'banned' ? 'active' : row.status,
    expires_at: expired ? null : row.expires_at, restrictions, restrictionExpiries};
}

export function expireRestrictions(db, notify) {
  const rows = db.prepare("SELECT * FROM user_moderation WHERE restriction_expiries_json <> '{}'").all();
  for (const row of rows) {
    const effective = effectiveModeration(row);
    if (JSON.stringify(effective.restrictions) === row.restrictions_json) continue;
    db.prepare('UPDATE user_moderation SET restrictions_json=?,restriction_expiries_json=? WHERE user_id=?')
      .run(JSON.stringify(effective.restrictions), JSON.stringify(effective.restrictionExpiries), row.user_id);
    notify([row.user_id], {type:'state-updated'});
    notify([row.user_id], {type:'account-standing-updated'});
  }
}
