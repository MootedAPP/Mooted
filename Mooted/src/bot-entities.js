// People, roles and channels a member can pick in a bot's menus (on messages and in modals): what the picker offers,
// and what the bot receives. The same rules apply to both, so nothing can be sent that was not offered:
//   people    members of the community, or everyone in the DM
//   roles     the community's roles, without @everyone
//   channels  channels that both the member and the bot can view
const PAGE=25;
const NAMES={5:'person',6:'role',8:'channel'};
const like=text=>'%'+text.replace(/[\\%_]/g,'\\$&')+'%';

export function createEntities({db,api,can}){
 const people=(ctx,where,values,limit)=>ctx.communityId
  ?db.prepare(`SELECT u.id,u.username,u.is_bot AS bot,COALESCE(NULLIF(p.nickname,''),u.display_name) AS name,COALESCE(NULLIF(p.avatar_url,''),u.avatar_url) AS avatarUrl FROM community_members m JOIN users u ON u.id=m.user_id LEFT JOIN community_user_preferences p ON p.community_id=m.community_id AND p.user_id=m.user_id WHERE m.community_id=? AND u.deleted_at IS NULL AND ${where} ORDER BY name COLLATE NOCASE,u.id LIMIT ${limit}`).all(ctx.communityId,...values)
  :db.prepare(`SELECT u.id,u.username,u.is_bot AS bot,u.display_name AS name,u.avatar_url AS avatarUrl FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? AND m.request_state='accepted' AND u.deleted_at IS NULL AND ${where.replaceAll('p.nickname','u.display_name')} ORDER BY name COLLATE NOCASE,u.id LIMIT ${limit}`).all(ctx.conversationId,...values);
 const roles=(ctx,where,values,limit)=>ctx.communityId?db.prepare(`SELECT id,name,color,position FROM community_roles WHERE community_id=? AND name<>'@everyone' AND ${where} ORDER BY position DESC,id LIMIT ${limit}`).all(ctx.communityId,...values):[];
 const channels=(ctx,component,where,values,limit)=>{if(!ctx.communityId)return [];const kinds=component.channel_types||['text','voice','forum'],found=[];
  for(const row of db.prepare(`SELECT id,name,kind,category_id AS categoryId FROM community_channels WHERE community_id=? AND kind IN (${kinds.map(()=>'?').join(',')}) AND ${where} ORDER BY position,id`).iterate(ctx.communityId,...kinds,...values))if(found.length<limit)found.push(row);
  return found.filter(row=>can(ctx.communityId,ctx.userId,'viewChannel',row.id)&&api.grant(ctx.bot,ctx.communityId,'viewChannel',row.id))};
 const rows=(ctx,component,{query='',ids=null})=>{
  const marks=ids?.map(()=>'?').join(',');
  if(component.type===5)return ids?people(ctx,`u.id IN (${marks})`,ids,ids.length):people(ctx,"(u.display_name LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\' OR p.nickname LIKE ? ESCAPE '\\')",[like(query),like(query),like(query)],PAGE);
  if(component.type===6)return ids?roles(ctx,`id IN (${marks})`,ids,ids.length):roles(ctx,"name LIKE ? ESCAPE '\\'",[like(query)],PAGE);
  // Hidden channels are left out after reading, so every channel is read before the page is cut.
  return ids?channels(ctx,component,`id IN (${marks})`,ids,ids.length):channels(ctx,component,"name LIKE ? ESCAPE '\\'",[like(query)],1000).slice(0,PAGE);
 };
 return {
  /** The picker's list for what the member typed, and the names of the choices the bot made in advance. */
  options(ctx,component,query){
   const shown=row=>({id:row.id,name:row.name,...(component.type===5?{username:row.username,avatarUrl:row.avatarUrl||'',bot:Boolean(row.bot)}:component.type===6?{color:row.color}:{kind:row.kind})});
   const preset=(component.default_values||[]).map(item=>item.id);
   return {options:rows(ctx,component,{query:String(query||'').trim().slice(0,100)}).map(shown),selected:preset.length?rows(ctx,component,{ids:preset}).map(shown):[]};
  },
  /** Checks picked IDs. Adds the details to `resolved` and returns the IDs as numbers, or throws. */
  resolve(ctx,component,values,resolved){
   const ids=values.map(Number);if(ids.some(id=>!Number.isSafeInteger(id)||id<=0)||new Set(ids).size!==ids.length)throw Error('Choose from the list.');
   if(!ids.length)return ids;
   const found=new Map(rows(ctx,component,{ids}).map(row=>[row.id,row]));
   for(const id of ids){
    const row=found.get(id);if(!row)throw Error(`That ${NAMES[component.type]} is not available any more. Choose another one.`);
    if(component.type===5)resolved.users[id]=ctx.communityId?{...api.authorFor(id,ctx.communityId),member:api.memberSummary(ctx.communityId,id)}:api.authorFor(id);
    else (component.type===6?resolved.roles:resolved.channels)[id]=row;
   }
   return ids;
  }
 };
}
