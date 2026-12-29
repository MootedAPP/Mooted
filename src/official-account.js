// The official Mooted account. It sends account notices as a direct message that nobody can reply to, call or block.
// It is a bot row with bot_verified=2: bot rows cannot sign in or be added as friends, and no bot can get that value
// (verifying one writes 1). The staff badge is only shown (userBadges in server.js), never stored, so the account has no
// staff access.
import crypto from 'node:crypto';

export const OFFICIAL_LEVEL = 2;
const CREATED_AT = '1918-11-11 12:00:00'; // noon, so it is the 11th in every time zone

export function installOfficialAccount({db, passwordHash, makePublicId, notifyDm = () => {}, origin = ''}) {
  // bot-api.js and bot-verification.js add these columns later in start-up; a new database needs them now.
  const columns = new Set(db.prepare('PRAGMA table_info(users)').all().map(column => column.name));
  for (const name of ['is_bot', 'bot_verified']) if (!columns.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} INTEGER NOT NULL DEFAULT 0`);
  const find = db.prepare('SELECT id FROM users WHERE is_bot=1 AND bot_verified=? AND deleted_at IS NULL ORDER BY id LIMIT 1');
  const ensure = db.transaction(() => {
    const existing = find.get(OFFICIAL_LEVEL);
    if (existing) return existing.id;
    const taken = db.prepare('SELECT 1 FROM users WHERE username=? COLLATE NOCASE');
    let username = ['Mooted', 'Mooted_Official', 'Mooted_Team'].find(name => !taken.get(name));
    while (!username || taken.get(username)) username = 'Mooted_' + crypto.randomInt(1000, 1000000);
    return Number(db.prepare(`INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,is_bot,bot_verified,avatar_url,settings_json,created_at)
      VALUES(?,?,'Mooted',?,'2000-01-01',?,1,?,'/default-avatars/blue.webp','{}',?)`)
      .run(`official-${crypto.randomBytes(8).toString('hex')}@official.mooted.invalid`, username, passwordHash, makePublicId(), OFFICIAL_LEVEL, CREATED_AT).lastInsertRowid);
  });
  const id = ensure();
  db.prepare("UPDATE users SET username='Mooted' WHERE id=? AND username='mooted'").run(id); // it was first created in lower case

  const conversationWith = userId => db.prepare(`SELECT c.id FROM direct_conversations c
    JOIN direct_conversation_members a ON a.conversation_id=c.id AND a.user_id=?
    JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id=?
    WHERE c.is_group=0 ORDER BY c.id LIMIT 1`).get(id, userId)?.id ?? null;

  const send = db.transaction((userId, content) => {
    let conversationId = conversationWith(userId);
    if (!conversationId) {
      conversationId = Number(db.prepare('INSERT INTO direct_conversations(name,owner_id,is_group) VALUES(?,?,0)').run('', id).lastInsertRowid);
      const join = db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)');
      join.run(conversationId, id);
      join.run(conversationId, userId);
    }
    db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(?,?,?)').run(conversationId, id, content);
    db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(conversationId);
    db.prepare("UPDATE direct_conversation_members SET hidden=0,request_state='accepted' WHERE conversation_id=?").run(conversationId);
    return conversationId;
  });

  const site = origin || 'https://mooted.app';
  // A notice must never stop the sign-in it is about.
  const backupCodeUsed = (userId, remaining) => {
    const left = remaining === 0 ? 'You have **no** backup codes left.' : `You have **${remaining}** backup ${remaining === 1 ? 'code' : 'codes'} left.`;
    try {
      notifyDm(send(userId, [
        `A backup code was used for your account. ${left}`,
        `To avoid being locked out, check your [two-factor settings](${site}/channels/@me?settings=account)${remaining <= 3 ? ' and generate new backup codes.' : ' and generate new backup codes if you need them.'}`,
        `If this wasn’t you, [reset your password](${site}/forgot-password) immediately.`,
      ].join('\n\n')));
    } catch (error) { console.error('Backup code notice failed:', error.code || error.message); }
  };

  return {id, is: userId => Number(userId) === id, conversationWith, send, backupCodeUsed};
}
