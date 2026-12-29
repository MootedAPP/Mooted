// Per-workspace memory only: never share account data between signed-in sessions.
export function boundedCache(limit=20){
 const entries=new Map();
 return {get(key){return entries.get(String(key))},set(key,value){key=String(key);entries.delete(key);entries.set(key,value);while(entries.size>limit)entries.delete(entries.keys().next().value);return value},delete(key){entries.delete(String(key))}};
}
export function requestPool(fetcher=fetch){
 const pending=new Map();
 return (url,{fresh=false}={})=>{
  if(!fresh&&pending.has(url))return pending.get(url);
  const request=fetcher(url).then(async response=>({ok:response.ok,status:response.status,data:await response.json().catch(()=>({}))})).finally(()=>{if(pending.get(url)===request)pending.delete(url)});
  pending.set(url,request);return request;
 };
}
export function acknowledgedMessage({id,imageUrl='',createdAt=new Date().toISOString(),clientMessageId},content,user,reply,replyPing=true){
 return {id,clientMessageId,content,imageUrl,createdAt,updatedAt:createdAt,userId:user.id,username:user.username,displayName:user.displayName,avatarUrl:user.avatarUrl,bot:!!user.bot,reactions:[],embeds:[],pinned:false,suppressEmbeds:false,replyToId:reply?.id||null,replyPing,replyContent:reply?.content,replyImageUrl:reply?.imageUrl,replyUserId:reply?.userId,replyDisplayName:reply?.displayName,replyUsername:reply?.username,replyAvatarUrl:reply?.avatarUrl};
}

// Preserve member references so unchanged message rows stay memoised after list updates.
export function reconcileDmConversations(current,incoming){
 const previous=new Map(current.map(item=>[String(item.id),item]));
 const result=incoming.map(item=>{const old=previous.get(String(item.id));if(!old)return item;
  const members=(item.members||[]).map(member=>{const existing=old.members?.find(value=>String(value.id)===String(member.id));return existing&&JSON.stringify(existing)===JSON.stringify(member)?existing:member});
  const stableMembers=members.length===old.members?.length&&members.every((member,index)=>member===old.members[index])?old.members:members;
  const next={...item,members:stableMembers};
  return JSON.stringify(old)===JSON.stringify(next)?old:next;
 });
 return result.length===current.length&&result.every((item,index)=>item===current[index])?current:result;
}

// Serialize bursts, with one trailing refresh so changes during a request are not lost.
export function createRefreshQueue(){
 let running=null,requested=false,latest;
 return task=>{
  latest=task;requested=true;
  if(!running)running=Promise.resolve().then(async()=>{try{while(requested){requested=false;await latest()}}finally{running=null}});
  return running;
 };
}
