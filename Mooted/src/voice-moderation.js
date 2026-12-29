export function createVoiceModerationStore(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS community_voice_moderation (
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    muted INTEGER NOT NULL DEFAULT 0, deafened INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(community_id,user_id))`);
  const get=(communityId,userId)=>{
    const row=communityId?db.prepare('SELECT muted,deafened FROM community_voice_moderation WHERE community_id=? AND user_id=?').get(communityId,userId):null;
    return {serverMuted:Boolean(row?.muted),serverDeafened:Boolean(row?.deafened)};
  };
  const set=(communityId,userId,action,active)=>{
    const state=get(communityId,userId);
    state[action==='mute'?'serverMuted':'serverDeafened']=active;
    db.prepare('INSERT INTO community_voice_moderation(community_id,user_id,muted,deafened) VALUES(?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET muted=excluded.muted,deafened=excluded.deafened').run(communityId,userId,Number(state.serverMuted),Number(state.serverDeafened));
    return state;
  };
  return {get,set};
}
export function effectiveVoiceState(peer, flags) {
  return {...peer.participant,...flags,
    muted:Boolean(peer.selfMuted||peer.selfDeafened||flags.serverMuted||flags.serverDeafened),
    deafened:Boolean(peer.selfDeafened||flags.serverDeafened)};
}
export function registerVoiceModeration(app,{db,requireUser,can,mayManageMember,store,broadcast,auditCommunity,denyModeration2fa=()=>false}) {
  const context=(req,res)=>{
    const communityId=Number(req.params.id),userId=Number(req.params.userId),channelId=Number(req.method==='GET'?req.query.channelId:req.body.channelId);
    const community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId);
    const channel=db.prepare("SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind='voice'").get(channelId,communityId);
    if(!community||!channel||!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,req.user.id)||!can(communityId,req.user.id,'viewChannel',channelId)||!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,userId)){
      res.status(404).json({error:'Voice member not found.'});return null;
    }
    const manageable=mayManageMember(community,req.user.id,userId);
    return {communityId,userId,channelId,mayMute:manageable&&can(communityId,req.user.id,'muteMembers',channelId),mayDeafen:manageable&&can(communityId,req.user.id,'deafenMembers',channelId)};
  };
  app.get('/api/communities/:id/voice-moderation/:userId',requireUser,(req,res)=>{
    const ctx=context(req,res);if(ctx)res.json({...store.get(ctx.communityId,ctx.userId),mayMute:ctx.mayMute,mayDeafen:ctx.mayDeafen});
  });
  app.post('/api/communities/:id/voice-moderation/:userId',requireUser,(req,res)=>{
    const ctx=context(req,res);if(!ctx)return;
    const {action,active}=req.body;
    if(!['mute','deafen'].includes(action)||typeof active!=='boolean')return res.status(400).json({error:'Choose a voice action and an enabled state.'});
    if(!(action==='mute'?ctx.mayMute:ctx.mayDeafen))return res.status(403).json({error:'You cannot moderate this voice member.'});
    if(denyModeration2fa(req,res,ctx.communityId))return; // the community requires 2FA for moderation
    const state=store.set(ctx.communityId,ctx.userId,action,active);
    auditCommunity(ctx.communityId,req.user.id,'VOICE_'+action.toUpperCase(),String(ctx.userId),active?'Enabled':'Removed');
    broadcast(ctx.communityId,ctx.userId,state);res.json({...state,mayMute:ctx.mayMute,mayDeafen:ctx.mayDeafen});
  });
}
