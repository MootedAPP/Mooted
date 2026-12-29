// Optional: everyone starts in one server, the one behind the invite named in MOOTED_HOME_INVITE. Off unless that is set.
// New accounts join when they are made. Accounts that already existed are added once, ever: the server's row in
// home_server records that it happened, so anyone who leaves afterwards stays out.

export function installHomeServer({db,welcome,audit,notify,paused=()=>false,invite}){
 // The server is remembered by its ID, so nobody can take over the link later and receive every new account.
 db.exec('CREATE TABLE IF NOT EXISTS home_server(id INTEGER PRIMARY KEY CHECK(id=1),community_id INTEGER NOT NULL,everyone_added_at TEXT NOT NULL,added_count INTEGER NOT NULL)');
 const server=()=>db.prepare('SELECT c.* FROM home_server h JOIN communities c ON c.id=h.community_id WHERE h.id=1').get();
 const everyoneRole=id=>db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(id)?.id;
 const addMember=(communityId,userId,role)=>{
  const added=db.prepare("INSERT OR IGNORE INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(communityId,userId).changes>0;
  if(added&&role)db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,userId,role);
  return added;
 };

 const addEveryoneOnce=()=>{
  if(!invite||db.prepare('SELECT 1 FROM home_server').get())return 0;
  const found=db.prepare("SELECT id,owner_id,settings_json FROM communities WHERE vanity_code=? COLLATE NOCASE").get(invite)||db.prepare("SELECT c.id,c.owner_id,c.settings_json FROM community_invites i JOIN communities c ON c.id=i.community_id WHERE i.code=?").get(invite);
  if(!found)return 0;
  return db.transaction(()=>{
   // Bots and webhooks are both marked is_bot.
   const people=db.prepare(`SELECT id FROM users u WHERE is_bot=0 AND deleted_at IS NULL
    AND NOT EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=? AND m.user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM community_bans b WHERE b.community_id=? AND b.user_id=u.id)`).all(found.id,found.id);
   const role=everyoneRole(found.id);let auto=[];try{auto=JSON.parse(found.settings_json||'{}').autoRoleIds}catch{}
   const roles=(Array.isArray(auto)?auto:[]).filter(id=>db.prepare("SELECT 1 FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(Number(id),found.id));
   const give=db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)');
   const lastEvent=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM bot_events').get().id,waiting=db.prepare('SELECT user_id FROM bot_member_dirty WHERE community_id=?').all(found.id).map(row=>row.user_id);
   // No welcome message each: that would bury the channel under one line per account.
   for(const {id} of people){addMember(found.id,id,role);for(const extra of roles)give.run(found.id,id,Number(extra))}
   // Nor a "member joined" event each, or every welcome bot in the server would post hundreds of messages at once.
   db.prepare("DELETE FROM bot_events WHERE id>? AND community_id=? AND type='MEMBER_ADD'").run(lastEvent,found.id);
   db.prepare('DELETE FROM bot_member_dirty WHERE community_id=? AND user_id NOT IN (SELECT value FROM json_each(?))').run(found.id,JSON.stringify(waiting));
   db.prepare('INSERT INTO home_server(id,community_id,everyone_added_at,added_count) VALUES(1,?,CURRENT_TIMESTAMP,?)').run(found.id,people.length);
   audit(found.id,found.owner_id,'MEMBER_JOIN',`${people.length} existing accounts`,'Added once by Mooted');
   return people.length;
  })();
 };

 // Joining must never stop somebody from making an account.
 const join=userId=>{
  try{
   const community=server(),communityId=community?.id;
   // While the server has paused invites (a raid), new accounts do not get in this way either.
   if(!community||paused(community))return false;
   const user=db.prepare('SELECT username,is_bot FROM users WHERE id=?').get(userId);if(!user||user.is_bot)return false;
   const joined=db.transaction(()=>{
    if(!addMember(communityId,userId,everyoneRole(communityId)))return false;
    welcome(communityId,userId);audit(communityId,userId,'MEMBER_JOIN',user.username,'Joined with a new account');return true;
   })();
   if(joined)setImmediate(()=>{try{notify(communityId,{type:'communities-updated',communityId})}catch{}});
   return joined;
  }catch(error){console.error('A new account could not join the Mooted server:',error.message);return false}
 };
 return {addEveryoneOnce,join};
}
