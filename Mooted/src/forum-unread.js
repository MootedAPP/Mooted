export function installForumUnread(db){
 const existed=!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='forum_channel_activity'").get();
 db.exec(`CREATE TABLE IF NOT EXISTS forum_channel_activity (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id INTEGER NOT NULL REFERENCES community_forum_posts(id) ON DELETE CASCADE,
 reply_id INTEGER REFERENCES community_forum_replies(id) ON DELETE CASCADE
 );
 CREATE INDEX IF NOT EXISTS forum_activity_channel ON forum_channel_activity(channel_id,id);
 CREATE TRIGGER IF NOT EXISTS forum_unread_post AFTER INSERT ON community_forum_posts BEGIN
 INSERT INTO forum_channel_activity(channel_id,user_id,post_id) VALUES(NEW.channel_id,NEW.user_id,NEW.id); END;
 CREATE TRIGGER IF NOT EXISTS forum_unread_reply AFTER INSERT ON community_forum_replies BEGIN
 INSERT INTO forum_channel_activity(channel_id,user_id,post_id,reply_id)
 SELECT channel_id,NEW.user_id,NEW.post_id,NEW.id FROM community_forum_posts WHERE id=NEW.post_id; END;`);
 if(!existed)db.exec(`INSERT INTO forum_channel_activity(channel_id,user_id,post_id,reply_id)
 SELECT channel_id,user_id,post_id,reply_id FROM (
 SELECT channel_id,user_id,id AS post_id,NULL AS reply_id,created_at FROM community_forum_posts
 UNION ALL SELECT p.channel_id,r.user_id,r.post_id,r.id,r.created_at FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id
 ) ORDER BY created_at,post_id,reply_id`);
}
