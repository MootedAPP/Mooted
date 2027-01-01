import {LIMITS} from './limits.js';
export const videoExpiry=(now=Date.now())=>new Date(now+LIMITS.videoRetentionDays*86400000).toISOString();
export function installVideoRetention(db,{removeFile,onChange=()=>{}}){
 db.exec('CREATE TABLE IF NOT EXISTS uploaded_video_expiry(url TEXT PRIMARY KEY,expires_at TEXT NOT NULL)');
 return {
  record(url){const expires=videoExpiry();db.prepare('INSERT OR REPLACE INTO uploaded_video_expiry(url,expires_at) VALUES(?,?)').run(url,expires);return expires},
  cleanup(now=new Date().toISOString()){
   const expired=db.prepare('SELECT url,expires_at FROM uploaded_video_expiry WHERE expires_at<=?').all(now);
   for(const video of expired){
    db.transaction(()=>{
     for(const table of ['community_messages','direct_messages']){
      const rows=db.prepare(`SELECT id,image_url,attachments_json FROM ${table} WHERE image_url=? OR EXISTS(SELECT 1 FROM json_each(attachments_json) WHERE value=?)`).all(video.url,video.url);
      for(const row of rows){const remaining=JSON.parse(row.attachments_json||'[]').filter(url=>url!==video.url);const primary=row.image_url===video.url?(remaining[0]||''):row.image_url;db.prepare(`UPDATE ${table} SET image_url=?,attachments_json=?,image_expires_at=CASE WHEN ?='' THEN ? ELSE image_expires_at END WHERE id=?`).run(primary,JSON.stringify(remaining),primary,video.expires_at,row.id);onChange(table,row.id)}
     }
     for(const table of ['personal_notes','community_forum_posts','community_forum_replies']){
      const rows=db.prepare(`SELECT id FROM ${table} WHERE image_url=?`).all(video.url);
      db.prepare(`UPDATE ${table} SET image_url='',image_expires_at=? WHERE image_url=?`).run(video.expires_at,video.url);
      for(const row of rows)onChange(table,row.id);
     }
     db.prepare('DELETE FROM uploaded_video_expiry WHERE url=?').run(video.url);
    })();
    removeFile(video.url);
   }
   return expired.length;
  }
 };
}
