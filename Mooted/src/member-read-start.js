// People who join a server start with everything already posted there read, however they join: an invite, Discovery,
// a new account or a bot being added. Without this, every old message and ping would count as new to them.
export function installMemberReadStart(db){
 // Joining again starts from now too, so what was posted while they were away doesn't pile up.
 db.exec(`CREATE TRIGGER IF NOT EXISTS member_read_start AFTER INSERT ON community_members BEGIN
  DELETE FROM community_channel_reads WHERE user_id=NEW.user_id AND channel_id IN (SELECT id FROM community_channels WHERE community_id=NEW.community_id);
  INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id)
   SELECT NEW.user_id,ch.id,CASE WHEN ch.kind='forum' THEN (SELECT COALESCE(MAX(id),0) FROM forum_channel_activity WHERE channel_id=ch.id) ELSE (SELECT COALESCE(MAX(id),0) FROM community_messages WHERE channel_id=ch.id) END
   FROM community_channels ch WHERE ch.community_id=NEW.community_id;
 END`);
 // Once: forums that people who are already members have never opened stop counting what was there before they joined.
 const name='member-read-start-2026-12-28';
 if(db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get(name))return;
 db.transaction(()=>{
  db.exec(`INSERT OR IGNORE INTO community_channel_reads(user_id,channel_id,last_read_message_id)
   SELECT m.user_id,ch.id,0 FROM community_members m JOIN community_channels ch ON ch.community_id=m.community_id WHERE ch.kind='forum';
  UPDATE community_channel_reads AS seen SET last_read_message_id=COALESCE((
   SELECT MAX(activity.id) FROM forum_channel_activity activity JOIN community_forum_posts post ON post.id=activity.post_id LEFT JOIN community_forum_replies reply ON reply.id=activity.reply_id
   WHERE activity.channel_id=seen.channel_id AND datetime(COALESCE(reply.created_at,post.created_at))<datetime((SELECT m.joined_at FROM community_members m JOIN community_channels ch ON ch.community_id=m.community_id WHERE ch.id=seen.channel_id AND m.user_id=seen.user_id))),0)
   WHERE last_read_message_id=0 AND manual_unread=0 AND channel_id IN (SELECT id FROM community_channels WHERE kind='forum')`);
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run(name,new Date().toISOString());
 })();
}
