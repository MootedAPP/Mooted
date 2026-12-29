// Channel and category permission overwrites for bots (role and member overrides), single channel lookups and
// channel/category positions. Overwrites use Discord's shape with Mooted permission names:
//   { "id": 7, "type": "role" | "member", "allow": ["viewChannel"], "deny": ["sendMessages"] }
import {keepInnerPlaces} from './category-tree.js';
import {MOOTED_PERMISSIONS} from './bot-permissions.js';

export function registerBotChannelPermissions({app,db,grant,api,notifyCommunity,auditCommunity,memberRank,syncChannelWithCategory,keepChannelsSynced,uniquePublicId}){
 const denied=(res,error='Missing permission or role hierarchy access.')=>res.status(403).json({error,code:'MISSING_PERMISSIONS'});
 const tables={channel:{role:'community_channel_overrides',member:'community_channel_member_overrides',column:'channel_id'},category:{role:'community_category_overrides',member:'community_category_member_overrides',column:'category_id'}};
 const flags=json=>{try{return Object.entries(JSON.parse(json||'{}')).filter(([,value])=>value===true).map(([key])=>key)}catch{return []}};
 const overwrites=(kind,targetId)=>{const t=tables[kind];return [...db.prepare(`SELECT role_id AS id,allow_json,deny_json FROM ${t.role} WHERE ${t.column}=? ORDER BY role_id`).all(Number(targetId)).map(row=>({id:row.id,type:'role',allow:flags(row.allow_json),deny:flags(row.deny_json)})),...db.prepare(`SELECT user_id AS id,allow_json,deny_json FROM ${t.member} WHERE ${t.column}=? ORDER BY user_id`).all(Number(targetId)).map(row=>({id:row.id,type:'member',allow:flags(row.allow_json),deny:flags(row.deny_json)}))]};
 const channelOverwrites=id=>overwrites('channel',id);
 const everyoneRole=communityId=>db.prepare("SELECT * FROM community_roles WHERE community_id=? AND name='@everyone'").get(Number(communityId));

 // Validates one overwrite object (or the allow/deny body of a PUT) and returns {id,type,allow:[...],deny:[...]}.
 const parseOverwrite=(value,communityId,where='permissionOverwrites')=>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw new api.HttpError(400,`${where} must be an object with id, type, allow and deny.`);
  if(!['role','member'].includes(value.type))throw new api.HttpError(400,`${where}.type must be "role" or "member".`);
  const id=Number(value.id);if(!Number.isSafeInteger(id)||id<=0)throw new api.HttpError(400,`${where}.id must be a role ID or user ID.`);
  const list=(items,key)=>{if(items===undefined)return [];if(!Array.isArray(items)||items.some(item=>typeof item!=='string'))throw new api.HttpError(400,`${where}.${key} must be an array of permission names.`);const unknown=items.filter(item=>!MOOTED_PERMISSIONS.includes(item));if(unknown.length)throw new api.HttpError(400,`Unknown permission name${unknown.length===1?'':'s'}: ${unknown.join(', ')}.`);return [...new Set(items)]};
  const allow=list(value.allow,'allow'),deny=list(value.deny,'deny');
  if(allow.some(key=>deny.includes(key)))throw new api.HttpError(400,`${where} allows and denies the same permission.`);
  if(value.type==='role'&&!db.prepare('SELECT 1 FROM community_roles WHERE id=? AND community_id=?').get(id,Number(communityId)))throw new api.HttpError(400,`Role ${id} is not in this community.`);
  if(value.type==='member'&&!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(communityId),id))throw new api.HttpError(400,`User ${id} is not a member of this community.`);
  return {id,type:value.type,allow,deny};
 };
 const parseList=(value,communityId)=>{if(value===undefined)return undefined;if(!Array.isArray(value)||value.length>100)throw new api.HttpError(400,'permissionOverwrites must be an array of up to 100 overwrites.');const list=value.map((item,index)=>parseOverwrite(item,communityId,`permissionOverwrites[${index}]`));const keys=list.map(item=>item.type+':'+item.id);if(new Set(keys).size!==keys.length)throw new api.HttpError(400,'permissionOverwrites contains the same role or member twice.');return list};
 // A bot may only allow or deny permissions it holds itself (community-wide), and role overrides follow the
 // role hierarchy. Member overrides need no hierarchy, so a bot can always give itself access to a channel it hides.
 const mayWrite=(bot,communityId,item,before)=>{
  const changed=[...new Set([...item.allow,...item.deny,...(before?.allow||[]),...(before?.deny||[])])].filter(key=>item.allow.includes(key)!==Boolean(before?.allow?.includes(key))||item.deny.includes(key)!==Boolean(before?.deny?.includes(key)));
  if(changed.some(key=>!grant(bot,communityId,key)))return false;
  if(item.type==='role'){const role=db.prepare('SELECT * FROM community_roles WHERE id=?').get(item.id);const owner=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(communityId)?.owner_id;if(role.name!=='@everyone'&&owner!==bot.user_id&&role.position>=memberRank(communityId,bot.user_id))return false}
  return true;
 };
 const current=(kind,targetId,item)=>{const t=tables[kind],row=db.prepare(`SELECT allow_json,deny_json FROM ${item.type==='role'?t.role:t.member} WHERE ${t.column}=? AND ${item.type==='role'?'role_id':'user_id'}=?`).get(Number(targetId),item.id);return row?{allow:flags(row.allow_json),deny:flags(row.deny_json)}:null};
 // Channels that match a category follow its changes, also when a bot makes them.
 const following=(kind,targetId,change)=>kind==='category'?keepChannelsSynced(targetId,change):change();
 const write=(kind,targetId,item)=>{const t=tables[kind],json=list=>JSON.stringify(Object.fromEntries(list.map(key=>[key,true])));db.prepare(`INSERT OR REPLACE INTO ${item.type==='role'?t.role:t.member}(${t.column},${item.type==='role'?'role_id':'user_id'},allow_json,deny_json) VALUES(?,?,?,?)`).run(Number(targetId),item.id,json(item.allow),json(item.deny))};
 const erase=(kind,targetId,type,id)=>{const t=tables[kind];return db.prepare(`DELETE FROM ${type==='role'?t.role:t.member} WHERE ${t.column}=? AND ${type==='role'?'role_id':'user_id'}=?`).run(Number(targetId),Number(id)).changes};
 // Replaces the whole set (PATCH / create). Checks every change before writing anything.
 const replaceAll=(bot,kind,targetId,communityId,list)=>{
  const existing=overwrites(kind,targetId),next=new Map(list.map(item=>[item.type+':'+item.id,item]));
  for(const item of list)if(!mayWrite(bot,communityId,item,current(kind,targetId,item)))return false;
  for(const old of existing)if(!next.has(old.type+':'+old.id)&&!mayWrite(bot,communityId,{...old,allow:[],deny:[]},old))return false;
  following(kind,targetId,()=>db.transaction(()=>{const t=tables[kind];db.prepare(`DELETE FROM ${t.role} WHERE ${t.column}=?`).run(Number(targetId));db.prepare(`DELETE FROM ${t.member} WHERE ${t.column}=?`).run(Number(targetId));for(const item of list)write(kind,targetId,item)})());
  return true;
 };
 // The short way to a private channel: {"private": true, "allowedUsers": [ids], "allowedRoles": [ids]}.
 // Options that look like an attempt at privacy but are not ours are refused; ignoring them would leave the channel public.
 const LOOKALIKES=['permission_overwrites','overwrites','permissions','isPrivate','is_private','allowed_users','allowed_roles'];
 const parsePrivacy=(body,communityId)=>{
  const wrong=LOOKALIKES.find(key=>body?.[key]!==undefined);if(wrong)throw new api.HttpError(400,`Unknown field ${wrong}. Use private, allowedUsers and allowedRoles, or permissionOverwrites.`);
  if(body.private!==undefined&&typeof body.private!=='boolean')throw new api.HttpError(400,'private must be true or false.');
  if(body.private!==undefined&&body.permissionOverwrites!==undefined)throw new api.HttpError(400,'Send either private or permissionOverwrites, not both.');
  const ids=key=>{const list=body[key];if(list===undefined)return [];if(body.private!==true)throw new api.HttpError(400,`${key} needs "private": true.`);if(!Array.isArray(list)||list.length>50||list.some(id=>!/^[1-9]\d{0,14}$/.test(String(id))))throw new api.HttpError(400,`${key} must be an array of up to 50 IDs.`);return list.map(Number)};
  const users=ids('allowedUsers').map(id=>{const row=db.prepare('SELECT u.id FROM community_members m JOIN users u ON u.id=m.user_id WHERE m.community_id=? AND (u.id=? OR u.public_id=?) ORDER BY u.id=? DESC LIMIT 1').get(Number(communityId),id,String(id),id);if(!row)throw new api.HttpError(400,`User ${id} is not a member of this community.`);return row.id});
  const roles=ids('allowedRoles').map(id=>{const row=db.prepare('SELECT id,name FROM community_roles WHERE id=? AND community_id=?').get(id,Number(communityId));if(!row)throw new api.HttpError(400,`Role ${id} is not in this community.`);if(row.name==='@everyone')throw new api.HttpError(400,'allowedRoles cannot contain @everyone; that would make the channel public.');return row.id});
  return body.private===undefined?undefined:{private:body.private,users:[...new Set(users)],roles:[...new Set(roles)]};
 };
 // The overwrites to write for a privacy change, on top of those the channel already has.
 const privacyOverwrites=(bot,communityId,kind,privacy,existing=[])=>{
  const everyone=everyoneRole(communityId).id,find=(type,id)=>existing.find(item=>item.type===type&&item.id===id)||{id,type,allow:[],deny:[]};
  const merge=(item,allow,deny)=>({...item,allow:[...new Set([...item.allow.filter(key=>!deny.includes(key)),...allow])],deny:[...new Set([...item.deny.filter(key=>!allow.includes(key)),...deny])]});
  if(!privacy.private){const item=find('role',everyone);return item.deny.includes('viewChannel')?[{...item,deny:item.deny.filter(key=>key!=='viewChannel')}]:[]}
  const access=['viewChannel',...(kind==='voice'?['connect','speak']:kind==='forum'?['readHistory','sendForumMessages','createForumPosts']:['readHistory','sendMessages']).filter(key=>grant(bot,communityId,key))];
  return [merge(find('role',everyone),[],['viewChannel']),merge(find('member',bot.user_id),access,[]),...privacy.users.filter(id=>id!==bot.user_id).map(id=>merge(find('member',id),access,[])),...privacy.roles.map(id=>merge(find('role',id),access,[]))];
 };
 const applyPrivacy=(bot,channel,privacy)=>{
  const list=privacyOverwrites(bot,channel.community_id,channel.kind,privacy,channelOverwrites(channel.id));
  if(!list.every(item=>mayWrite(bot,channel.community_id,item,current('channel',channel.id,item))))return false;
  for(const item of list)if(item.allow.length||item.deny.length)write('channel',channel.id,item);else erase('channel',channel.id,item.type,item.id);
  return true;
 };
 // Private = people with no more than @everyone cannot see it.
 const isPrivate=channel=>{const everyone=everyoneRole(channel.community_id??channel.communityId);if(!everyone)return false;const own=current('channel',channel.id,{type:'role',id:everyone.id});if(own?.allow.includes('viewChannel'))return false;return Boolean(own?.deny.includes('viewChannel'))||!['viewChannel','administrator'].some(key=>flags(everyone.permissions_json).includes(key))};
 const PRIVACY_DENIED='The bot needs View channels itself, and every role in allowedRoles must be below the bot’s highest role.';
 // Clients refetch the community on communities-updated, so a channel appears or disappears for the affected people straight away.
 const changed=(bot,communityId,action,target,details='Bot API')=>{auditCommunity(communityId,bot.user_id,action,String(target),details);notifyCommunity(communityId,{type:'communities-updated',communityId})};
 // Moves an item to `position` (0 = top) in its list and renumbers the rest.
 const reposition=(table,communityId,id,position)=>{const rows=db.prepare(`SELECT id FROM ${table} WHERE community_id=? AND id<>? ORDER BY position,id`).all(Number(communityId),Number(id)).map(row=>row.id);const index=Math.max(0,Math.min(rows.length,position));rows.splice(index,0,Number(id));const update=db.prepare(`UPDATE ${table} SET position=? WHERE id=?`);const write=()=>rows.forEach((rowId,i)=>update.run(i,rowId));if(table==='community_channels')keepInnerPlaces(db,Number(communityId),write);else db.transaction(write)()};
 const positionValue=value=>{if(value===undefined)return undefined;if(!Number.isInteger(value)||value<0||value>10000)throw new api.HttpError(400,'position must be an integer of 0 or more (0 is the top).');return value};

 const channelJson=channel=>({id:channel.id,communityId:channel.community_id,name:channel.name,kind:channel.kind,topic:channel.topic,categoryId:channel.category_id,position:channel.position,slowmode:channel.slowmode,private:isPrivate(channel),permissionOverwrites:channelOverwrites(channel.id)});
 app.get('/api/v1/channels/:channelId',(req,res)=>{const channel=api.getChannel(req,res);if(channel)res.json(channelJson(channel))});

 const manageableChannel=(req,res)=>{const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.channelId));if(!channel||!grant(req.bot,channel.community_id,'viewChannel',channel.id)||!grant(req.bot,channel.community_id,'manageChannels',channel.id)){denied(res);return null}return channel};
 const manageableCategory=(req,res)=>{const communityId=Number(req.params.communityId);if(!grant(req.bot,communityId,'manageChannels')){denied(res);return null}const category=db.prepare('SELECT * FROM community_categories WHERE id=? AND community_id=?').get(Number(req.params.categoryId),communityId);if(!category){res.status(404).json({error:'Category not found.'});return null}return category};
 const target=(req,res)=>{const type=req.params.type,id=Number(req.params.targetId);if(!['role','member'].includes(type)){res.status(400).json({error:'type must be role or member.'});return null}if(!Number.isSafeInteger(id)||id<=0){res.status(400).json({error:'Invalid target ID.'});return null}return {type,id}};
 const putOverwrite=kind=>(req,res)=>{try{
  const owner=kind==='channel'?manageableChannel(req,res):manageableCategory(req,res);if(!owner)return;const t=target(req,res);if(!t)return;
  const communityId=owner.community_id,item=parseOverwrite({...req.body,id:t.id,type:t.type},communityId,'body');
  if(!mayWrite(req.bot,communityId,item,current(kind,owner.id,item)))return denied(res,'The bot can only allow or deny permissions it has itself, and role overrides need a role below the bot.');
  following(kind,owner.id,()=>write(kind,owner.id,item));changed(req.bot,communityId,kind==='channel'?'CHANNEL_PERMISSIONS_UPDATE':'CATEGORY_PERMISSIONS_UPDATE',owner.name,`${t.type} ${t.id}`);res.status(204).end();
 }catch(error){api.fail(res,error)}};
 const deleteOverwrite=kind=>(req,res)=>{
  const owner=kind==='channel'?manageableChannel(req,res):manageableCategory(req,res);if(!owner)return;const t=target(req,res);if(!t)return;
  const before=current(kind,owner.id,t);if(before&&!mayWrite(req.bot,owner.community_id,{...t,allow:[],deny:[]},before))return denied(res);
  if(following(kind,owner.id,()=>erase(kind,owner.id,t.type,t.id)))changed(req.bot,owner.community_id,kind==='channel'?'CHANNEL_PERMISSIONS_DELETE':'CATEGORY_PERMISSIONS_DELETE',owner.name,`${t.type} ${t.id}`);res.status(204).end();
 };
 app.put('/api/v1/channels/:channelId/permissions/:type/:targetId',putOverwrite('channel'));
 app.delete('/api/v1/channels/:channelId/permissions/:type/:targetId',deleteOverwrite('channel'));
 app.put('/api/v1/communities/:communityId/categories/:categoryId/permissions/:type/:targetId',putOverwrite('category'));
 app.delete('/api/v1/communities/:communityId/categories/:categoryId/permissions/:type/:targetId',deleteOverwrite('category'));

 return {channelOverwrites,categoryOverwrites:id=>overwrites('category',id),parseList,parsePrivacy,privacyOverwrites,applyPrivacy,isPrivate,PRIVACY_DENIED,replaceAll,mayWrite,reposition,positionValue,channelJson,everyoneRole,syncChannelWithCategory,changed,uniquePublicId};
}
