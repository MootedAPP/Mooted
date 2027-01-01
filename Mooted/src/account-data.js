import {erasePersonalNotes} from './personal-notes.js';
import PDFDocument from 'pdfkit';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {defaultAvatarUrl} from './default-avatars.js';
import {eraseBugContent} from './bugs-api.js';

const require = createRequire(import.meta.url);
const font = require.resolve('@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff');
const quote = identifier => '"' + identifier.replaceAll('"', '""') + '"';
const messageTables = ['community_messages', 'direct_messages', 'community_forum_posts', 'community_forum_replies'];
const oauthTables = ['oauth_requests', 'oauth_codes', 'oauth_tokens'];
const accountIdTables = [...oauthTables, 'bot_interactions'];
function userReferences(db) {
  return db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()
    .map(({name}) => [name, db.prepare(`PRAGMA foreign_key_list(${quote(name)})`).all().filter(key => key.table === 'users')]);
}

const assetPattern = /^\/(uploads|note-uploads|community-uploads)\/([\w.-]+(?:\/[\w.-]+)*)$/;
function ownedMedia(sections, directories) {
  const files = new Set();
  for (const [table, rows] of sections) {
    for (const row of rows) {
      const settings = table === 'users' ? JSON.parse(row.settings_json || '{}') : {};
      for (const url of [row.avatar_url, row.image_url, row.icon_url, row.banner_url, row.invite_background_url, settings.profileBannerUrl]) {
        const match = assetPattern.exec(url || '');
        if (!match) continue;
        const segments = match[2].split('/');
        if (!segments.some(segment=>segment==='.'||segment==='..')) files.add(path.join(directories[match[1]], ...segments));
      }
    }
  }
  return files;
}

// Uploaded files are embedded up to these limits; anything beyond them stays reachable through the links in the
// document. Reading every attachment into memory at once let one export stall the server for seconds and grow
// its memory by the size of all attachments.
const embedFileLimit = 10 * 1024 * 1024, embedTotalLimit = 24 * 1024 * 1024;

// Resolves to true when the PDF was sent, false when the request was refused.
export async function sendAccountData(db, user, directories, response, origin, selection = 'account,settings') {
  const categories = new Set(typeof selection === 'string' ? selection.split(',') : []);
  if (!categories.size || [...categories].some(category => !['account','settings','messages'].includes(category))) {
    response.status(400).json({error: 'Choose which data to include.'});
    return false;
  }

  const sections = [];
  if (categories.has('account')) {
    const {username, display_name, email, birthday, public_id, created_at, avatar_url, pronouns, custom_status} = user;
    const {aboutMe, profileBannerUrl} = JSON.parse(user.settings_json || '{}');
    sections.push(['account', [{username, display_name, email, birthday, public_id, created_at, avatar_url:avatar_url||defaultAvatarUrl(user.id), pronouns, custom_status, about_me:aboutMe, banner_url:profileBannerUrl}]]);
  }
  if (categories.has('account') && db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='recent_games'").get()) {
    const games = db.prepare('SELECT name,last_played FROM recent_games WHERE user_id=? ORDER BY last_played DESC').all(user.id);
    const widgets = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='profile_widgets'").get() && db.prepare('SELECT widgets_json FROM profile_widgets WHERE user_id=?').get(user.id);
    if (widgets && widgets.widgets_json !== '[]') sections.push(['profile_widgets', JSON.parse(widgets.widgets_json).map(({id, ...widget}) => widget)]);
    const badge = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='donator_badges'").get() && db.prepare('SELECT image_url FROM donator_badges WHERE user_id=?').get(user.id);
    if (badge?.image_url) sections.push(['donator_badge', [{image_url: badge.image_url}]]);
    const referral = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='referrals'").get() && db.prepare('SELECT u.username AS referred_by,(SELECT COUNT(*) FROM referrals WHERE referrer_id=?) AS people_referred FROM (SELECT 1) LEFT JOIN referrals r ON r.user_id=? LEFT JOIN users u ON u.id=r.referrer_id').get(user.id, user.id);
    const progress = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='badge_progress'").get() && db.prepare('SELECT ROUND(game_ms/3600000.0,2) AS hours_of_games_played,games AS different_games_played,ROUND(stream_ms/3600000.0,2) AS hours_streamed FROM badge_progress WHERE user_id=?').get(user.id);
    if (progress) sections.push(['badge_progress', [progress]]);
    if (referral && (referral.referred_by || referral.people_referred)) sections.push(['referrals', [referral]]);
    const posts = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='profile_posts'").get() ? db.prepare('SELECT content,created_at,edited_at FROM profile_posts WHERE user_id=? ORDER BY id DESC').all(user.id) : [];
    if (posts.length) sections.push(['profile_posts', posts]);
    if (games.length) sections.push(['recent_games', games.map(({name, last_played}) => ({name, last_played: new Date(last_played).toISOString()}))]);
  }
  if (categories.has('settings')) {
    const saved = JSON.parse(user.settings_json || '{}');
    const keys = ['language','timeFormat','dateFormat','profileTimeZone','profileTimeEnabled','friendRequests','directMessages',
      'messageRequests','groupInvites','showActivity','showMutualFriends','showRecentGames','profileVisibility','telemetry','sensitiveMedia','spamFilter','compactMode','reducedMotion',
      'highContrast','notifyMentions','notifyDMs','notifyReactions','notifyFriendRequests','notifyEvents',
      'desktopNotifications','notificationSounds','emailNotifications','quietHours','renderEmbeds','gifAutoplay','emojiAnimations',
      'allowedCallers','dmPreviews','confirmCalls','confirmVoiceJoin','notificationTone','notificationVolume','showUnreadCount','showReactions','showDmBanners','spoilerDisplay',
      'hideBlockedMessages','convertEmoticons','stripLinkTracking','doubleClickMessages','trustAllLinks','spellcheck','systemFont','streamingPrivacy','streamingAuto'];
    const preferences = Object.fromEntries(keys.filter(key=>Object.hasOwn(saved,key)).map(key=>[key,saved[key]]));
    sections.push(['settings', [{theme:user.theme, ...preferences}]]);
  }
  if (categories.has('messages')) {
    for (const table of messageTables) {
      const rows = db.prepare(`SELECT content,image_url,created_at,updated_at FROM ${table} WHERE user_id=? ORDER BY created_at,id`).all(user.id);
      if (rows.length) sections.push([table, rows]);
    }
  }
  if (categories.has('messages') && db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='support_tickets'").get()) {
    for (const [name, sql] of [
      ['support_requests', "SELECT t.public_id AS request,t.subject,m.body AS content,CASE m.kind WHEN 'staff' THEN 'Mooted Support' ELSE 'You' END AS sent_by,m.created_at FROM support_messages m JOIN support_tickets t ON t.id=m.ticket_id WHERE t.user_id=? AND m.kind<>'note' ORDER BY m.id"],
      ['bug_reports', 'SELECT id AS report,title,steps,expected,actual,build_info,created_at FROM bug_reports WHERE author_id=? ORDER BY id'],
      ['bug_comments', "SELECT bug_id AS report,body AS content,created_at FROM bug_comments WHERE author_id=? AND removed_by<>'author' ORDER BY id"],
    ]) {
      const rows = db.prepare(sql).all(user.id);
      if (rows.length) sections.push([name, rows]);
    }
  }
  if (categories.has('messages') && db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='moderator_applications'").get()) {
    const rows = db.prepare("SELECT id AS application,status,json_extract(data,'$.about') AS about_you,json_extract(data,'$.cases') AS practice_cases,json_extract(data,'$.written') AS written_answers,score AS quiz_score,datetime(created_at/1000,'unixepoch') AS started_at,datetime(sent_at/1000,'unixepoch') AS sent_at FROM moderator_applications WHERE user_id=? ORDER BY id").all(user.id);
    if (rows.length) sections.push(['moderator_applications', rows]);
    const messages = db.prepare("SELECT m.application_id AS application,m.body AS content,CASE m.kind WHEN 'staff' THEN 'Mooted Staff' ELSE 'You' END AS sent_by,datetime(m.created_at/1000,'unixepoch') AS created_at FROM moderator_application_messages m JOIN moderator_applications a ON a.id=m.application_id WHERE a.user_id=? AND m.kind<>'note' ORDER BY m.id").all(user.id);
    if (messages.length) sections.push(['moderator_application_messages', messages]);
  }
  // No stream compression: attachments are already compressed formats, and deflating them would block the event loop.
  const doc = new PDFDocument({margin: 48, compress: false, info: {Title: 'Mooted account data'}});
  const files = ownedMedia(sections.filter(([table]) => ['account',...messageTables].includes(table)), directories);
  const mediaLabels = {avatar_url:'Profile picture',banner_url:'Profile banner',image_url:'Attachment'};
  for (const [,rows] of sections) {
    for (const row of rows) {
      for (const key of Object.keys(mediaLabels)) {
        const value = row[key];
        if (!value) continue;
        if (value.startsWith('/') && !value.startsWith('//')) {
          const url = new URL(value,origin);
          row[key] = url.origin === origin ? url.href : undefined;
        } else {
          row[key] = /^https?:\/\//i.test(value) ? value : undefined;
        }
      }
    }
  }
  response.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'attachment; filename="mooted-account-data.pdf"',
    'Cache-Control': 'private, no-store',
  });
  doc.on('error', error => response.destroy(error));
  doc.pipe(response);
  doc.font(font).fontSize(24).text('Mooted account data');
  doc.moveDown(.5).fontSize(10).text(`Exported ${new Date().toISOString()} for @${user.username}`);
  doc.text(`Includes the categories you selected. Uploaded files are embedded as PDF attachments up to ${embedTotalLimit / 1048576} MB in total (${embedFileLimit / 1048576} MB each); the rest are linked.`);
  for (const [table, rows] of sections) {
    if (doc.y > doc.page.height - 115) doc.addPage();
    doc.moveDown().fontSize(14).text(table.replaceAll('_', ' '));
    doc.moveDown(.3).fontSize(9);
    for (const row of rows) {
      const fields = Object.entries(row).filter(([, value]) => value != null);
      for (const [key, value] of fields) {
        if (Object.hasOwn(mediaLabels,key)) {
          if (value) doc.fillColor('#4441b9').text(`Open ${mediaLabels[key].toLowerCase()}`,{link:value,underline:true}).fillColor('black');
        } else {
          doc.text(`${key.replaceAll('_', ' ')}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
        }
      }
      doc.moveDown(.5);
    }
  }
  doc.file(Buffer.from(JSON.stringify(Object.fromEntries(sections),null,2)),{name:'mooted-account-data.json'});
  let embedded = 0, linkedOnly = 0;
  try {
    for (const file of files) {
      if (response.destroyed) break;
      const size = await fs.promises.stat(file).then(stat => stat.size, () => -1);
      if (size < 0) continue;
      if (size > embedFileLimit || embedded + size > embedTotalLimit) { linkedOnly++; continue; }
      const data = await fs.promises.readFile(file).catch(() => null);
      if (!data || embedded + data.length > embedTotalLimit) continue;
      doc.file(data, {name: path.basename(file)});
      embedded += data.length;
      // One file at a time, then back to the event loop, so other requests are served in between.
      await new Promise(resolve => setImmediate(resolve));
    }
    if (linkedOnly) doc.moveDown().fontSize(9).text(`${linkedOnly} uploaded file${linkedOnly === 1 ? ' was' : 's were'} not embedded because of the size limit. Open the links in this document while signed in to download them.`);
    doc.end();
  } catch (error) {
    response.destroy(error);
  }
  return true;
}

export function purgeErasedMedia(db) {
  db.exec('CREATE TABLE IF NOT EXISTS erased_media_queue (file_path TEXT PRIMARY KEY)');
  const done = db.prepare('DELETE FROM erased_media_queue WHERE file_path=?');
  for (const {file_path} of db.prepare('SELECT file_path FROM erased_media_queue').all()) {
    try {
      fs.rmSync(file_path,{force:true});
      done.run(file_path);
    } catch (error) {
      console.error('Could not remove erased account media:',error.code);
    }
  }
}

export function eraseAccountData(db, user, directories, uniquePublicId, onErase, {purgeContent=false}={}) {
  // Read file ownership before the transaction removes the database rows.
  const files = ownedMedia([
    ['users',[user]],
    ['personal_notes',db.prepare('SELECT image_url FROM personal_notes WHERE user_id=?').all(user.id)],
    ['community_expressions',db.prepare('SELECT image_url FROM community_expressions WHERE creator_id=?').all(user.id)],
    ['developer_applications',db.prepare('SELECT icon_url FROM developer_applications WHERE owner_id=?').all(user.id)],
  ], directories);
  db.transaction(()=>{
    if (!db.prepare('SELECT 1 FROM users WHERE id=?').get(user.id)) return;
    if(purgeContent){
      const forwardedCommunityIds=`WITH RECURSIVE removed(id) AS (
        SELECT m.id FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id
          JOIN communities c ON c.id=ch.community_id WHERE m.user_id=? OR c.owner_id=?
        UNION SELECT m.id FROM community_messages m JOIN removed ON m.forwarded_from_id=removed.id
      )`;
      const content=ownedMedia([
        ...messageTables.filter(table=>table!=='community_messages').map(table=>[table,db.prepare(`SELECT image_url FROM ${table} WHERE user_id=?`).all(user.id)]),
        ['communities',db.prepare('SELECT * FROM communities WHERE owner_id=?').all(user.id)],
        ['community_expressions',db.prepare('SELECT e.image_url FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE c.owner_id=?').all(user.id)],
        ['community_forum_posts',db.prepare('SELECT p.image_url FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id JOIN communities c ON c.id=ch.community_id WHERE c.owner_id=?').all(user.id)],
        ['community_forum_replies',db.prepare('SELECT r.image_url FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id JOIN communities c ON c.id=ch.community_id WHERE c.owner_id=? OR p.user_id=?').all(user.id,user.id)],
        ['community_messages',db.prepare(forwardedCommunityIds+' SELECT image_url FROM community_messages WHERE id IN (SELECT id FROM removed)').all(user.id,user.id)],
        ...['direct_messages','personal_notes'].map(table=>[table,db.prepare(`SELECT image_url FROM ${table} WHERE forwarded_user_id=?`).all(user.id)]),
      ],directories);
      for(const file of content)files.add(file);
      db.prepare('DELETE FROM reports WHERE community_id IN (SELECT id FROM communities WHERE owner_id=?)').run(user.id);
      for(const table of ['direct_messages','personal_notes']){
        db.prepare(`DELETE FROM ${table} WHERE forwarded_user_id=?`).run(user.id);
      }
      db.prepare('DELETE FROM reports WHERE message_id IN ('+forwardedCommunityIds+' SELECT id FROM removed)').run(user.id,user.id);
      db.prepare(forwardedCommunityIds+' DELETE FROM community_messages WHERE id IN (SELECT id FROM removed)').run(user.id,user.id);
    }
    const placeholder = db.prepare("SELECT id FROM users WHERE email='placeholder@deleted.invalid' AND deleted_at IS NOT NULL").get();
    let authorId = placeholder?.id;
    if (!authorId) {
      const result = db.prepare(`INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,status,disabled,deleted_at)
        VALUES('placeholder@deleted.invalid',?,'Deleted User','','',?,'offline',1,CURRENT_TIMESTAMP)`)
        .run(`deleted_${randomUUID()}`, uniquePublicId('users'));
      authorId = Number(result.lastInsertRowid);
    }
    // Forwarded copies have their own author label, separate from the source message.
    for (const table of ['direct_messages','personal_notes']) {
      db.prepare(`UPDATE ${table} SET forwarded_author='Deleted User',forwarded_user_id=NULL
        WHERE forwarded_user_id=? OR (forwarded_user_id IS NULL AND forwarded_author=?)`).run(user.id,user.display_name);
    }
    db.prepare(`DELETE FROM reports WHERE reported_user_id=?
      OR message_id IN (SELECT id FROM community_messages WHERE user_id=?)
      OR direct_message_id IN (SELECT id FROM direct_messages WHERE user_id=?)`).run(user.id,user.id,user.id);
    db.prepare(`DELETE FROM community_audit_log WHERE action LIKE 'MEMBER_%' AND target IN (?,?,?)`)
      .run(String(user.id),user.public_id,user.username);
    // Private messages only open while they name who sent them, so without the account they could never be read again.
    if (db.prepare('PRAGMA table_info(direct_messages)').all().some(column=>column.name==='encrypted_json')) db.prepare("DELETE FROM direct_messages WHERE user_id=? AND encrypted_json<>''").run(user.id);
    db.prepare("UPDATE direct_messages SET client_message_id='' WHERE user_id=?").run(user.id);
    erasePersonalNotes(db,user.id);
    if (db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='moderator_applications'").get()) db.prepare('DELETE FROM moderator_applications WHERE user_id=?').run(user.id);
    for (const table of messageTables) {
      if(purgeContent)db.prepare(`DELETE FROM ${table} WHERE user_id=?`).run(user.id);
      else db.prepare(`UPDATE ${table} SET user_id=? WHERE user_id=?`).run(authorId,user.id);
      if (user.public_id) {
        const mention = `<@${user.public_id}>`;
        db.prepare(`UPDATE ${table} SET content=replace(content,?,'@Deleted User') WHERE instr(content,?)>0`).run(mention,mention);
      }
    }
    if(purgeContent){db.prepare('DELETE FROM communities WHERE owner_id=?').run(user.id);eraseBugContent(db,user.id);}
    // Keep one-to-one conversations readable, but discard the deleted user's membership preferences.
    db.prepare(`INSERT OR IGNORE INTO direct_conversation_members(conversation_id,user_id)
      SELECT m.conversation_id,? FROM direct_conversation_members m
      JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.user_id=? AND c.is_group=0`).run(authorId,user.id);
    db.prepare(`UPDATE direct_conversations SET owner_id=(
      SELECT user_id FROM direct_conversation_members WHERE conversation_id=direct_conversations.id AND user_id<>?
      ORDER BY joined_at,user_id LIMIT 1) WHERE owner_id=? AND is_group=1`).run(user.id,user.id);

    const references = userReferences(db);
    const existingTables = new Set(references.map(([table])=>table));
    // Bot event queues may hold this user's messages; drop them along with the account.
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='bot_events'").get())db.prepare("DELETE FROM bot_events WHERE json_extract(payload,'$.userId')=?").run(user.id);
    const apps = db.prepare('SELECT id FROM developer_applications WHERE owner_id=?').all(user.id);
    for (const {id} of apps) {
      for (const table of [...oauthTables,'oauth_clients','bot_installations','bot_commands','bot_verification_applications','bot_events','bot_nonces','bot_api_logs','bot_interactions','developer_bots']) {
        if(existingTables.has(table))db.prepare(`DELETE FROM ${table} WHERE application_id=?`).run(id);
      }
    }
    if (existingTables.has('account_request_limits')) {
      const keys = [`account-mail:${user.id}`, `delete-password:${user.id}`, `mailbox:${user.email}`];
      const removeLimit = db.prepare('DELETE FROM account_request_limits WHERE key=?');
      for (const key of keys) removeLimit.run(createHash('sha256').update(key).digest('hex'));
    }
    for (const table of accountIdTables) {
      if(existingTables.has(table))db.prepare(`DELETE FROM ${table} WHERE user_id=?`).run(user.id);
    }
    // Mooted used to have a paid plan with gift links. Older databases still hold its tables.
    if(existingTables.has('subscription_gift_credits'))db.prepare('DELETE FROM subscription_gift_credits WHERE user_id=? OR gift_id IN (SELECT id FROM plus_gifts WHERE creator_id=?)').run(user.id,user.id);
    if(existingTables.has('plus_gifts')){
      db.prepare('DELETE FROM plus_gifts WHERE creator_id=? OR (inventory_owner_id=? AND redeemed_by IS NULL)').run(user.id,user.id);
      db.prepare('UPDATE plus_gifts SET redeemed_by=NULL,revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE redeemed_by=?').run(user.id);
      db.prepare('UPDATE plus_gifts SET inventory_owner_id=NULL WHERE inventory_owner_id=?').run(user.id);
    }
    for(const table of ['verification_email_limits','pending_registrations']){
      if(existingTables.has(table))db.prepare(`DELETE FROM ${table} WHERE email=? COLLATE NOCASE`).run(user.email);
    }

    // SQLite cascades the ordinary account data. Older integration tables have restrictive foreign keys.
    for (const [table, keys] of references) {
      for (const key of keys.filter(key=>['NO ACTION','RESTRICT'].includes(key.on_delete))) {
        db.prepare(`DELETE FROM ${quote(table)} WHERE ${quote(key.from)}=?`).run(user.id);
      }
    }
    // The staff audit trail survives erasure: deleting these rows let a staff member act and then remove
    // the record by deleting an account. Staff-route rows are kept and only stripped of what identifies the erased
    // person: as actor they move to the "Deleted User" placeholder with an opaque tag that still groups one
    // person's rows, as target the row loses its target and free-text details. The erased account's ordinary
    // request log (no staff routes) is removed as before.
    const auditTriggers = db.prepare("SELECT name,sql FROM sqlite_schema WHERE type='trigger' AND name IN ('platform_audit_no_delete','platform_audit_no_update')").all();
    for (const {name} of auditTriggers) db.exec(`DROP TRIGGER IF EXISTS ${quote(name)}`);
    db.prepare("DELETE FROM platform_audit_log WHERE actor_id=? AND route NOT LIKE '/api/staff/%'").run(user.id);
    db.prepare(`UPDATE platform_audit_log SET details=json_patch(json_object('erasedTarget',json('true')),
      CASE WHEN json_extract(details,'$.erasedActor') IS NULL THEN '{}' ELSE json_object('erasedActor',json_extract(details,'$.erasedActor')) END)
      WHERE route LIKE '/api/staff/users/%' AND CAST(json_extract(details,'$.target') AS TEXT)=?`).run(String(user.id));
    const erasedActor = createHash('sha256').update(`audit-actor:${user.id}:${user.public_id}`).digest('hex').slice(0,12);
    db.prepare(`UPDATE platform_audit_log SET actor_id=?,details=json_set(CASE WHEN json_valid(details) THEN details ELSE '{}' END,'$.erasedActor',?)
      WHERE actor_id=?`).run(authorId,erasedActor,user.id);
    for (const {sql} of auditTriggers) db.exec(sql);
    db.prepare('DELETE FROM users WHERE id=?').run(user.id);
    onErase?.();
    const queue = db.prepare('INSERT OR IGNORE INTO erased_media_queue(file_path) VALUES(?)');
    for (const file of files) {
      const bucket = Object.keys(directories).find(key=>file.startsWith(directories[key]+path.sep));
      const url = `/${bucket}/${path.relative(directories[bucket],file).split(path.sep).join('/')}`;
      const retained = messageTables.some(table=>db.prepare(`SELECT 1 FROM ${table} WHERE image_url=? LIMIT 1`).get(url));
      if (!retained) queue.run(file);
    }
  })();
  purgeErasedMedia(db);
}
