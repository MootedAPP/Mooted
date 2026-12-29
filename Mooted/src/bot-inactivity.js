// Verified bots have to be running. A week offline brings their owner a warning from the Mooted account; another week
// without a sign of life and the bot is no longer verified. Coming online at any point starts the count again.
const WEEK=7*864e5;

export function installBotInactivity({db,send,notify,siteOrigin='https://mooted.app',clock=Date.now}){
 const columns=new Set(db.prepare('PRAGMA table_info(developer_bots)').all().map(column=>column.name));
 for(const name of ['idle_from','idle_warned_at'])if(!columns.has(name))db.exec(`ALTER TABLE developer_bots ADD COLUMN ${name} INTEGER NOT NULL DEFAULT 0`);
 const verified=db.prepare(`SELECT a.id,a.name,a.owner_id AS ownerId,b.user_id AS userId,b.last_seen AS lastSeen,b.idle_from AS idleFrom,b.idle_warned_at AS warnedAt,v.reviewed_at AS reviewedAt
  FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id JOIN users u ON u.id=b.user_id LEFT JOIN bot_verification_applications v ON v.application_id=a.id
  WHERE u.bot_verified=1 AND u.deleted_at IS NULL AND a.deleted_at IS NULL`);
 const save=db.prepare('UPDATE developer_bots SET idle_from=?,idle_warned_at=? WHERE application_id=?');
 const page=id=>`${siteOrigin}/developers/applications/${id}`;
 const date=time=>new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
 const plain=name=>String(name).replace(/[\\*_~`|[\]()<>@#:]/g,'').trim()||'Your bot';
 // A deleted owner has nobody to tell.
 const tell=(ownerId,text)=>{if(db.prepare('SELECT 1 FROM users WHERE id=? AND deleted_at IS NULL').get(ownerId))send(ownerId,text)};

 const check=()=>{
  const now=clock();
  for(const bot of verified.all())try{
   // last_seen goes back to 0 when a token is removed; count from when that was noticed. A new verification gets a full week.
   const from=Math.max(bot.lastSeen||bot.idleFrom||now,Date.parse(String(bot.reviewedAt||'').replace(' ','T')+'Z')||0),warnedAt=from>bot.warnedAt?0:bot.warnedAt;
   if(warnedAt&&now-warnedAt>=WEEK){
    db.transaction(()=>{
     db.prepare('UPDATE users SET bot_verified=0 WHERE id=?').run(bot.userId);
     db.prepare("UPDATE bot_verification_applications SET status='revoked',review_note='Offline for two weeks.',reviewer_id=NULL,reviewed_at=CURRENT_TIMESTAMP WHERE application_id=?").run(bot.id);
     save.run(0,0,bot.id);
     tell(bot.ownerId,`**${plain(bot.name)}** has lost its verification because it was offline for two weeks.\n\nIt still works, but it no longer has the verified tick or a place in Explore. Once it’s running again, you can [apply for verification](${page(bot.id)}) again.`);
    })();
    notify(bot.userId);notify(bot.ownerId);
   }else if(!warnedAt&&now-from>=WEEK){
    db.transaction(()=>{
     save.run(from,now,bot.id);
     tell(bot.ownerId,`**${plain(bot.name)}** has been offline for a week.\n\nIf it stays offline until **${date(now+WEEK)}**, it will lose its verification. To keep it, start your bot again before then. You can check on it in the [Developer Portal](${page(bot.id)}).`);
    })();
   }else if(from!==bot.idleFrom||warnedAt!==bot.warnedAt)save.run(from,warnedAt,bot.id);
  }catch(error){console.error('A bot inactivity check failed:',error.code||error.message)}
 };
 return {check};
}
