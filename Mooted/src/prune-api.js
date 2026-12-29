// Pruning: remove everyone who hasn't used Mooted for a while from one server. People with a role stay unless their role
// was chosen too, and nobody is removed that the moderator could not remove by hand.
export const PRUNE_DAYS=[7,14,30,90];

// When each account was last here. It is kept apart from the account so that no profile can ever include it.
export function trackLastSeen(db){
 db.transaction(()=>{
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='user_last_seen'").get())return;
  db.exec('CREATE TABLE user_last_seen(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,at INTEGER NOT NULL)');
  // Start from what is known: the latest sign-in, visit or message. Signed-out devices leave no visit behind.
  db.exec(`INSERT INTO user_last_seen(user_id,at) SELECT u.id,1000*MAX(COALESCE(unixepoch(u.created_at),0),
    COALESCE((SELECT MAX(unixepoch(COALESCE(s.last_active_at,s.created_at))) FROM sessions s WHERE s.user_id=u.id),0),
    COALESCE((SELECT MAX(unixepoch(m.created_at)) FROM community_messages m WHERE m.user_id=u.id),0),
    COALESCE((SELECT MAX(unixepoch(d.created_at)) FROM direct_messages d WHERE d.user_id=u.id),0)) FROM users u WHERE u.is_bot=0`);
 })();
 const save=db.prepare('INSERT INTO user_last_seen(user_id,at) SELECT user_id,? FROM sessions WHERE token_hash=? ON CONFLICT(user_id) DO UPDATE SET at=excluded.at');
 return (sessionHash,at)=>save.run(at,sessionHash);
}

export function registerPrune({app,db,requireUser,can,denyPermission,denyModeration2fa,mayManageMember,removeMember,disconnectVoice,auditCommunity,notifyCommunity,notifyUsers}){
 const candidates=db.prepare(`SELECT m.user_id AS id FROM community_members m JOIN users u ON u.id=m.user_id LEFT JOIN user_last_seen s ON s.user_id=u.id
  WHERE m.community_id=? AND u.is_bot=0 AND unixepoch(m.joined_at)*1000<? AND COALESCE(s.at,unixepoch(u.created_at)*1000)<?`);
 const rolesOf=db.prepare("SELECT mr.role_id AS id FROM community_member_roles mr JOIN community_roles r ON r.id=mr.role_id WHERE mr.community_id=? AND mr.user_id=? AND r.name<>'@everyone'");
 const allowed=(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));
  for(const permission of ['kickMembers','manageCommunity'])if(!community||!can(community.id,req.user.id,permission)){denyPermission(res,permission);return null}
  return community;
 };
 const find=(community,userId,days,roleIds)=>{
  const before=Date.now()-days*864e5,chosen=new Set(roleIds);
  return candidates.all(community.id,before,before).map(row=>row.id).filter(id=>rolesOf.all(community.id,id).every(role=>chosen.has(role.id))&&mayManageMember(community,userId,id));
 };
 const read=(source,res)=>{
  const days=Number(source.days),list=Array.isArray(source.roles)?source.roles:String(source.roles||'').split(',').filter(Boolean),roles=list.map(Number);
  if(!PRUNE_DAYS.includes(days)){res.status(400).json({error:'Choose how long members have been away.'});return null}
  if(roles.length>250||roles.some(id=>!Number.isSafeInteger(id)||id<1)){res.status(400).json({error:'Choose valid roles.'});return null}
  return {days,roles};
 };
 app.get('/api/communities/:id/prune',requireUser,(req,res)=>{
  const community=allowed(req,res),choice=community&&read(req.query,res);if(!choice)return;
  res.set('Cache-Control','no-store').json({count:find(community,req.user.id,choice.days,choice.roles).length});
 });
 app.post('/api/communities/:id/prune',requireUser,(req,res)=>{
  const community=allowed(req,res),choice=community&&read(req.body,res);if(!choice||denyModeration2fa(req,res,community.id))return;
  const ids=find(community,req.user.id,choice.days,choice.roles);
  // Never remove more people than the moderator was shown.
  if(ids.length>Number(req.body.expected))return res.status(409).json({error:'More members match than before. Check the new number and try again.',count:ids.length});
  if(!(Number(req.body.expected)>=0))return res.status(400).json({error:'Check how many members would be removed first.'});
  if(!ids.length)return res.json({removed:0});
  db.transaction(()=>{
   const kicked=db.prepare('INSERT OR REPLACE INTO community_member_kicks(community_id,user_id) VALUES(?,?)');
   for(const id of ids){kicked.run(community.id,id);removeMember(community.id,id)}
   auditCommunity(community.id,req.user.id,'MEMBER_PRUNE','',`${ids.length} ${ids.length===1?'member':'members'} away for ${choice.days} days or more`);
  })();
  for(const id of ids)disconnectVoice(community.id,id);
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});notifyUsers(ids,{type:'communities-updated',communityId:community.id});
  res.json({removed:ids.length});
 });
}
