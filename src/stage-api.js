// Stage channels. Moderators (Mute members, Move members or Manage channels) start the stage and choose who speaks.
// Anyone listening can raise a hand; someone who did not ask has to accept before they are put on stage.
// Only people on stage may talk. All of this lives in memory with the voice room and ends when the room empties.
export const STAGE_TOPIC_LIMIT=120;

export function createStageStore({isStage}){
 const stages=new Map(),blank=()=>({speakers:new Set(),hands:new Set(),invites:new Set(),live:null});
 const read=id=>stages.get(Number(id))||blank(),write=id=>{let stage=stages.get(Number(id));if(!stage){stage=blank();stages.set(Number(id),stage)}return stage};
 return {
  read,write,
  isStage:id=>Boolean(id&&isStage(Number(id))),
  isSpeaker:(id,userId)=>read(id).speakers.has(Number(userId)),
  // Invitations are private: only moderators and the invited person hear about them.
  view(id,userId=null,moderator=false){const stage=read(id);return {live:stage.live,speakers:[...stage.speakers],hands:[...stage.hands],...(userId===null?{}:{invited:stage.invites.has(Number(userId))}),...(moderator?{invites:[...stage.invites]}:{})}},
  drop(id,userId){const stage=stages.get(Number(id));if(stage)for(const people of [stage.speakers,stage.hands,stage.invites])people.delete(Number(userId))},
  clear:id=>stages.delete(Number(id)),
 };
}

export function registerStages({app,db,requireUser,can,communityMembership,denyPermission,store,roomUserIds,refreshVoice,notifyRoom}){
 const findChannel=(id,userId)=>{const channel=db.prepare("SELECT id,community_id AS communityId,stage FROM community_channels WHERE id=? AND kind='voice'").get(Number(id));return channel?.stage&&communityMembership(channel.communityId,userId)&&can(channel.communityId,userId,'connect',channel.id)?channel:null};
 const moderates=(channel,userId)=>['muteMembers','moveMembers','manageChannels'].some(permission=>can(channel.communityId,userId,permission,channel.id));
 const inRoom=(channel,userId)=>roomUserIds(channel.id).includes(Number(userId));
 const cleanTopic=value=>String(value??'').replace(/\s+/g,' ').trim();
 const route=(method,path,handle)=>app[method]('/api/stage/:id'+path,requireUser,(req,res)=>{
  const channel=findChannel(req.params.id,req.user.id);if(!channel)return res.status(404).json({error:'Stage not found.'});
  const moderator=moderates(channel,req.user.id),reply=()=>res.json({...store.view(channel.id,req.user.id,moderator),canModerate:moderator});
  handle({req,res,channel,moderator,stage:store.read(channel.id),reply,changed:(...userIds)=>{for(const id of userIds)refreshVoice(channel.communityId,id);notifyRoom(channel.communityId,channel.id);reply()}});
 });

 route('get','',({reply})=>reply());
 // Start the stage (the person starting it goes on stage) or change its topic.
 route('put','/live',({req,res,channel,moderator,changed})=>{
  if(!moderator)return denyPermission(res,'muteMembers');
  if(!inRoom(channel,req.user.id))return res.status(409).json({error:'Join the stage first.'});
  const topic=cleanTopic(req.body.topic);if(topic.length>STAGE_TOPIC_LIMIT)return res.status(400).json({error:`A topic can be up to ${STAGE_TOPIC_LIMIT} characters.`});
  const stage=store.write(channel.id);
  if(stage.live){stage.live={...stage.live,topic};return changed()}
  stage.live={topic,startedAt:new Date().toISOString()};stage.speakers.add(req.user.id);stage.hands.delete(req.user.id);changed(req.user.id);
 });
 route('delete','/live',({res,channel,moderator,stage,changed})=>{
  if(!moderator)return denyPermission(res,'muteMembers');
  const speakers=[...stage.speakers];store.clear(channel.id);changed(...speakers);
 });
 route('post','/hand',({req,res,channel,stage,changed})=>{
  if(!inRoom(channel,req.user.id))return res.status(409).json({error:'Join the stage first.'});
  if(req.body.raised!==true){stage.hands.delete(req.user.id);return changed()}
  if(!stage.live)return res.status(409).json({error:'The stage has not started yet.'});
  if(!stage.speakers.has(req.user.id))stage.hands.add(req.user.id);
  changed();
 });
 // Answer an invitation to speak.
 route('post','/invite',({req,res,channel,stage,changed})=>{
  if(!stage.live||!stage.invites.has(req.user.id)||!inRoom(channel,req.user.id))return res.status(409).json({error:'That invitation has ended.'});
  stage.invites.delete(req.user.id);if(req.body.accept!==true)return changed();
  stage.hands.delete(req.user.id);stage.speakers.add(req.user.id);changed(req.user.id);
 });
 // Anyone can step down. Moderators bring up people who raised a hand, invite others, or move someone off the stage.
 route('post','/speakers',({req,res,channel,moderator,stage,changed})=>{
  const target=Number(req.body.userId)||req.user.id,own=target===req.user.id,speaker=req.body.speaker===true;
  if(!moderator&&(speaker||!own))return denyPermission(res,'muteMembers');
  if(!speaker){const moved=stage.speakers.delete(target);stage.hands.delete(target);stage.invites.delete(target);return changed(...(moved?[target]:[]))}
  if(!stage.live)return res.status(409).json({error:'Go live first.'});
  if(!inRoom(channel,target))return res.status(409).json({error:'That person is not in this stage.'});
  if(stage.speakers.has(target))return changed();
  if(!own&&!stage.hands.has(target)){stage.invites.add(target);return changed()}
  stage.hands.delete(target);stage.invites.delete(target);stage.speakers.add(target);changed(target);
 });
}
