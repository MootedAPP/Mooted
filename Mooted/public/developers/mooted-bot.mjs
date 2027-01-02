/** Mooted bot client. Node.js 20+, no dependencies. Never use a bot token in browser code. */

// ---- Component builders (Discord-compatible JSON; use them or write the objects yourself)
export const ButtonStyle={Primary:1,Secondary:2,Success:3,Danger:4,Link:5};
export const actionRow=(...components)=>({type:1,components:components.flat()});
export const button=({customId,label,style=ButtonStyle.Primary,emoji,disabled})=>({type:2,style,custom_id:customId,...(label?{label}:{}),...(emoji?{emoji:typeof emoji==='string'?{name:emoji}:emoji}:{}),...(disabled?{disabled:true}:{})});
export const linkButton=({label,url,emoji,disabled})=>({type:2,style:ButtonStyle.Link,url,...(label?{label}:{}),...(emoji?{emoji:typeof emoji==='string'?{name:emoji}:emoji}:{}),...(disabled?{disabled:true}:{})});
// Webhooks only: sends another message when somebody presses it, as a reply, only for them (ephemeral), or both.
export const messageButton=({label,style=ButtonStyle.Primary,emoji,disabled,message,reply=false,ephemeral=false})=>({type:2,style,...(label?{label}:{}),...(emoji?{emoji:typeof emoji==='string'?{name:emoji}:emoji}:{}),...(disabled?{disabled:true}:{}),on_press:{reply,ephemeral,message:typeof message==='string'?{content:message}:message}});
export const selectMenu=({customId,options,placeholder,minValues,maxValues,required,disabled})=>({type:3,custom_id:customId,options,...(required!==undefined?{required}:{}),...(placeholder?{placeholder}:{}),...(minValues!==undefined?{min_values:minValues}:{}),...(maxValues!==undefined?{max_values:maxValues}:{}),...(disabled?{disabled:true}:{})});
export const textInput=({customId,label,style=1,placeholder,value,required=true,minLength,maxLength,emojiButton})=>actionRow({type:4,custom_id:customId,label,style,required,...(placeholder?{placeholder}:{}),...(value?{value}:{}),...(minLength!==undefined?{min_length:minLength}:{}),...(maxLength!==undefined?{max_length:maxLength}:{}),...(emojiButton!==undefined?{emoji_button:emojiButton}:{})});
// Menus that Mooted fills in with people, roles or channels.
const entityMenu=type=>({customId,placeholder,minValues,maxValues,defaultValues,channelTypes,required,disabled})=>({type,custom_id:customId,...(placeholder?{placeholder}:{}),...(minValues!==undefined?{min_values:minValues}:{}),...(maxValues!==undefined?{max_values:maxValues}:{}),...(defaultValues?{default_values:defaultValues.map(id=>typeof id==='object'?id:{id})}:{}),...(channelTypes?{channel_types:channelTypes}:{}),...(required!==undefined?{required}:{}),...(disabled?{disabled:true}:{})});
export const userSelect=entityMenu(5),roleSelect=entityMenu(6),channelSelect=entityMenu(8);
// Modal parts: label('Region', radioGroup({...}), 'Optional help'), or textDisplay('Some words').
export const label=(text,component,description)=>({type:18,label:text,...(description?{description}:{}),component});
export const textDisplay=content=>({type:10,content});
export const textField=({customId,style=1,placeholder,value,required=true,minLength,maxLength,emojiButton})=>({type:4,custom_id:customId,style,required,...(placeholder?{placeholder}:{}),...(value?{value}:{}),...(minLength!==undefined?{min_length:minLength}:{}),...(maxLength!==undefined?{max_length:maxLength}:{}),...(emojiButton!==undefined?{emoji_button:emojiButton}:{})});
export const radioGroup=({customId,options,required=true})=>({type:21,custom_id:customId,options,required});
export const checkboxGroup=({customId,options,minValues,maxValues,required=true})=>({type:22,custom_id:customId,options,required,...(minValues!==undefined?{min_values:minValues}:{}),...(maxValues!==undefined?{max_values:maxValues}:{})});
export const checkbox=({customId,checked=false})=>({type:23,custom_id:customId,default:checked});
export const modal=({customId,title,inputs})=>({custom_id:customId,title,components:inputs});

// Accepts a string or {content, embeds, components, allowedMentions | allowed_mentions, ephemeral, replyToId}.
const messageBody=(value,extra={})=>{const options=typeof value==='string'||value===undefined||value===null?{content:value??undefined,...extra}:{...value,...extra};const body={};for(const key of ['content','embeds','components','replyToId','ephemeral'])if(options[key]!==undefined)body[key]=options[key];const allowed=options.allowed_mentions??options.allowedMentions;if(allowed!==undefined)body.allowed_mentions=allowed;return body};
const matches=(key,id)=>key instanceof RegExp?key.test(id):id===key||String(id).startsWith(key+':');

export class MootedBot {
 constructor({token,baseUrl,pollTimeout=30000}){if(!token||!baseUrl)throw new Error('token and baseUrl are required');this.token=token;this.baseUrl=baseUrl.replace(/\/$/,'');this.pollTimeout=pollTimeout;this.listeners=new Map();this.commands=new Map();this.componentHandlers=[];this.modalHandlers=[];this.running=false;this.controller=null}
 // options: typed options ({name, description, type, required, choices, minValue, maxValue}); permission: a permission
 // name members need to see and run the command; autocomplete: a handler that answers with interaction.suggest([...])
 // while a member types an option that has autocomplete: true. Handlers get interaction.options already parsed.
 command(name,description,handler,{options,permission,contexts,autocomplete}={}){this.commands.set(name,{name,description,handler,options,permission,contexts,autocomplete});return this}
 // Handle buttons and selects by custom_id: an exact string, a prefix ("reg" matches "reg:abc123") or a RegExp.
 component(customId,handler){this.componentHandlers.push({key:customId,handler});return this}
 modal(customId,handler){this.modalHandlers.push({key:customId,handler});return this}
 on(type,listener){const list=this.listeners.get(type)||[];list.push(listener);this.listeners.set(type,list);return this}
 async emit(type,data){for(const listener of this.listeners.get(type)||[])try{await listener(data)}catch(error){if(type!=='error')await this.emit('error',error)}}
 async request(path,{method='GET',body,form,signal,idempotencyKey}={}){for(let attempt=0;attempt<4;attempt++){const response=await fetch(this.baseUrl+'/api/v1'+path,{method,signal,headers:{Authorization:'Bot '+this.token,...(body?{'Content-Type':'application/json'}:{}),...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},...(form?{body:form}:body?{body:JSON.stringify(body)}:{})});const data=response.status===204?null:await response.json();if(response.status===429&&attempt<3){await new Promise(resolve=>setTimeout(resolve,Math.max(1,Number(response.headers.get('Retry-After'))||1)*1000));continue}if(!response.ok){const error=new Error(data?.error||'Mooted API request failed');error.status=response.status;error.code=data?.code;throw error}return data}}

 // ---- Messages
 send(channelId,content,options={}){return this.request(`/channels/${channelId}/messages`,{method:'POST',body:messageBody(content,options),idempotencyKey:crypto.randomUUID()})}
 // Upload a picture and send it: image is a Buffer, Uint8Array or Blob (PNG, JPEG, WebP or GIF).
 sendImage(channelId,image,{content,filename,...options}={}){
  const head=image instanceof Uint8Array?Buffer.from(image.buffer,image.byteOffset,Math.min(12,image.byteLength)):null;
  const type=head?(head[0]===0xff?'image/jpeg':head.toString('latin1',0,3)==='GIF'?'image/gif':head.toString('latin1',8,12)==='WEBP'?'image/webp':'image/png'):image.type||'image/png';
  const form=new FormData();form.append('image',head?new Blob([image],{type}):image,filename||'image.'+type.split('/')[1].replace('jpeg','jpg'));
  for(const [key,value] of Object.entries(messageBody(content,options)))if(key!=='ephemeral')form.append(key,typeof value==='object'?JSON.stringify(value):String(value));
  return this.request(`/channels/${channelId}/messages/image`,{method:'POST',form,idempotencyKey:crypto.randomUUID()});
 }
 edit(channelId,messageId,content,options={}){return this.request(`/channels/${channelId}/messages/${messageId}`,{method:'PATCH',body:messageBody(content,options)})}
 delete(channelId,messageId){return this.request(`/channels/${channelId}/messages/${messageId}`,{method:'DELETE'})}
 message(channelId,messageId){return this.request(`/channels/${channelId}/messages/${messageId}`)}
 react(channelId,messageId,emoji){return this.request(`/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`,{method:'PUT'})}
 createWebhook(channelId,name){return this.request(`/channels/${channelId}/webhooks`,{method:'POST',body:{name}})}
 webhooks(channelId){return this.request(`/channels/${channelId}/webhooks`)}
 editWebhook(webhookId,changes){return this.request(`/webhooks/${webhookId}`,{method:'PATCH',body:changes})}
 deleteWebhook(webhookId){return this.request(`/webhooks/${webhookId}`,{method:'DELETE'})}
 typing(channelId){return this.request(`/channels/${channelId}/typing`,{method:'POST'})}
 history(channelId,{limit=50,before}={}){return this.request(`/channels/${channelId}/messages?limit=${limit}${before?'&before='+before:''}`)}
 bulkDelete(channelId,messageIds,reason){return this.request(`/channels/${channelId}/messages/bulk-delete`,{method:'POST',body:{messages:messageIds,...(reason?{reason}:{})}})}
 unreact(channelId,messageId,emoji,userId){return this.request(`/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}${userId?'/'+userId:''}`,{method:'DELETE'})}
 reactions(channelId,messageId,emoji,{limit=50,after=0}={}){return this.request(`/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}?limit=${limit}&after=${after}`)}
 pins(channelId){return this.request(`/channels/${channelId}/pins`)}

 // ---- Forum posts and polls
 posts(channelId,{limit=25,before}={}){return this.request(`/channels/${channelId}/posts?limit=${limit}${before?'&before='+before:''}`)}
 post(channelId,postId,{limit=50,before}={}){return this.request(`/channels/${channelId}/posts/${postId}?limit=${limit}${before?'&before='+before:''}`)}
 createPost(channelId,{title,content,tags}){return this.request(`/channels/${channelId}/posts`,{method:'POST',body:{title,content,...(tags?{tags}:{})}})}
 updatePost(channelId,postId,changes){return this.request(`/channels/${channelId}/posts/${postId}`,{method:'PATCH',body:changes})}
 deletePost(channelId,postId){return this.request(`/channels/${channelId}/posts/${postId}`,{method:'DELETE'})}
 replyToPost(channelId,postId,content,{replyToId}={}){return this.request(`/channels/${channelId}/posts/${postId}/replies`,{method:'POST',body:{content,...(replyToId?{replyToId}:{})}})}
 deletePostReply(channelId,postId,replyId){return this.request(`/channels/${channelId}/posts/${postId}/replies/${replyId}`,{method:'DELETE'})}
 createPoll(channelId,poll){return this.request(`/channels/${channelId}/polls`,{method:'POST',body:poll})}
 poll(channelId,messageId){return this.request(`/channels/${channelId}/polls/${messageId}`)}
 endPoll(channelId,messageId){return this.request(`/channels/${channelId}/polls/${messageId}/end`,{method:'POST'})}

 // ---- Direct messages (403 CANNOT_DM when the person cannot be messaged)
 dm(userId,content,options={}){return this.request(`/users/${userId}/messages`,{method:'POST',body:messageBody(content,options)})}
 editDm(userId,messageId,content,options={}){return this.request(`/users/${userId}/messages/${messageId}`,{method:'PATCH',body:messageBody(content,options)})}
 deleteDm(userId,messageId){return this.request(`/users/${userId}/messages/${messageId}`,{method:'DELETE'})}

 // ---- Lookups
 setPresence(status='online',activity=''){return this.request('/presence',{method:'PATCH',body:{status,activity}})}
 communities(){return this.request('/communities')}
 community(communityId){return this.request(`/communities/${communityId}`)}
 member(communityId,userId){return this.request(`/communities/${communityId}/members/${userId}`)}
 members(communityId,{limit=50,after=0,ids}={}){return this.request(`/communities/${communityId}/members?`+(ids?'ids='+[].concat(ids).join(','):`limit=${limit}&after=${after}`))}
 user(userId){return this.request(`/users/${userId}`)}
 presences(communityId,{limit=50,after=0}={}){return this.request(`/communities/${communityId}/presences?limit=${limit}&after=${after}`)}
 roles(communityId){return this.request(`/communities/${communityId}/roles`)}

 searchMembers(communityId,text,{limit=25}={}){return this.request(`/communities/${communityId}/members/search?limit=${limit}&query=${encodeURIComponent(text)}`)}
 invites(communityId){return this.request(`/communities/${communityId}/invites`)}
 deleteInvite(communityId,code){return this.request(`/communities/${communityId}/invites/${encodeURIComponent(code)}`,{method:'DELETE'})}

 // ---- Events, voice and emojis. An emoji image is a data:image/...;base64 URI, up to 1 MB.
 events(communityId){return this.request(`/communities/${communityId}/events`)}
 event(communityId,eventId){return this.request(`/communities/${communityId}/events/${eventId}`)}
 createEvent(communityId,event){return this.request(`/communities/${communityId}/events`,{method:'POST',body:event})}
 updateEvent(communityId,eventId,changes){return this.request(`/communities/${communityId}/events/${eventId}`,{method:'PATCH',body:changes})}
 deleteEvent(communityId,eventId){return this.request(`/communities/${communityId}/events/${eventId}`,{method:'DELETE'})}
 voiceStates(communityId){return this.request(`/communities/${communityId}/voice-states`)}
 moveMember(communityId,userId,channelId){return this.request(`/communities/${communityId}/voice-states/${userId}`,{method:'PATCH',body:{channelId}})}
 disconnectMember(communityId,userId){return this.moveMember(communityId,userId,null)}
 emojis(communityId){return this.request(`/communities/${communityId}/emojis`)}
 createEmoji(communityId,name,image){return this.request(`/communities/${communityId}/emojis`,{method:'POST',body:{name,image}})}
 renameEmoji(communityId,emojiId,name){return this.request(`/communities/${communityId}/emojis/${emojiId}`,{method:'PATCH',body:{name}})}
 deleteEmoji(communityId,emojiId){return this.request(`/communities/${communityId}/emojis/${emojiId}`,{method:'DELETE'})}
 stickers(communityId){return this.request(`/communities/${communityId}/stickers`)}

 // ---- Moderation
 kick(communityId,userId,reason){return this.request(`/communities/${communityId}/members/${userId}`,{method:'DELETE',body:reason?{reason}:{}})}
 ban(communityId,userId,{reason,deleteMessageSeconds}={}){return this.request(`/communities/${communityId}/bans/${userId}`,{method:'PUT',body:{...(reason?{reason}:{}),...(deleteMessageSeconds?{deleteMessageSeconds}:{})}})}
 unban(communityId,userId){return this.request(`/communities/${communityId}/bans/${userId}`,{method:'DELETE'})}
 bans(communityId,{limit=50,after=0}={}){return this.request(`/communities/${communityId}/bans?limit=${limit}&after=${after}`)}
 editMember(communityId,userId,body){return this.request(`/communities/${communityId}/members/${userId}`,{method:'PATCH',body})}
 // until: a Date, an ISO string, or null to lift the timeout.
 timeout(communityId,userId,until,reason){return this.editMember(communityId,userId,{timeoutUntil:until?new Date(until).toISOString():null,...(reason?{reason}:{})})}
 addRole(communityId,userId,roleId){return this.request(`/communities/${communityId}/members/${userId}/roles/${roleId}`,{method:'PUT'})}
 removeRole(communityId,userId,roleId){return this.request(`/communities/${communityId}/members/${userId}/roles/${roleId}`,{method:'DELETE'})}

 // ---- Channels, categories and permission overwrites ({id, type: 'role' | 'member', allow: [...], deny: [...]})
 channels(communityId){return this.request(`/communities/${communityId}/channels`)}
 channel(channelId){return this.request(`/channels/${channelId}`)}
 createChannel(communityId,body){return this.request(`/communities/${communityId}/channels`,{method:'POST',body})}
 updateChannel(channelId,body){return this.request(`/channels/${channelId}`,{method:'PATCH',body})}
 /** A channel only the bot, the listed people and roles, and administrators can see. */
 createPrivateChannel(communityId,name,{users=[],roles=[],...options}={}){return this.createChannel(communityId,{...options,name,private:true,allowedUsers:users,allowedRoles:roles})}
 addToChannel(channelId,userId){return this.updateChannel(channelId,{private:true,allowedUsers:[userId]})}
 removeFromChannel(channelId,userId){return this.deleteChannelPermission(channelId,'member',userId)}
 deleteChannel(channelId){return this.request(`/channels/${channelId}`,{method:'DELETE'})}
 setChannelPermission(channelId,type,targetId,{allow=[],deny=[]}={}){return this.request(`/channels/${channelId}/permissions/${type}/${targetId}`,{method:'PUT',body:{allow,deny}})}
 deleteChannelPermission(channelId,type,targetId){return this.request(`/channels/${channelId}/permissions/${type}/${targetId}`,{method:'DELETE'})}
 categories(communityId){return this.request(`/communities/${communityId}/categories`)}
 createCategory(communityId,body){return this.request(`/communities/${communityId}/categories`,{method:'POST',body})}
 updateCategory(communityId,categoryId,body){return this.request(`/communities/${communityId}/categories/${categoryId}`,{method:'PATCH',body})}
 setCategoryPermission(communityId,categoryId,type,targetId,{allow=[],deny=[]}={}){return this.request(`/communities/${communityId}/categories/${categoryId}/permissions/${type}/${targetId}`,{method:'PUT',body:{allow,deny}})}
 deleteCategoryPermission(communityId,categoryId,type,targetId){return this.request(`/communities/${communityId}/categories/${categoryId}/permissions/${type}/${targetId}`,{method:'DELETE'})}

 // ---- The bot's own membership
 leave(communityId){return this.request(`/communities/${communityId}/members/@me`,{method:'DELETE'})}
 setCommunityProfile(communityId,{nickname,avatar,banner,bio}={}){const body={};for(const [key,value] of Object.entries({nickname,avatar,banner,bio}))if(value!==undefined)body[key]=value;return this.request(`/communities/${communityId}/members/@me`,{method:'PATCH',body})}

 // ---- Interactions. Every helper below is outside the REST budget.
 interaction(data){
  const id=data.id,path='/interactions/'+id;
  const respond=body=>this.request(path+'/response',{method:'POST',body});
  return {...data,
   reply:(content,options={})=>respond({type:'reply',...messageBody(content,options)}),
   defer:({ephemeral=false}={})=>respond({type:'defer',ephemeral}),
   update:(content,options={})=>respond({type:'update',...messageBody(content,options)}),
   deferUpdate:()=>respond({type:'defer_update'}),
   showModal:value=>respond({type:'modal',...value}),
   // Up to 25 suggestions: {name, value}, or plain texts and numbers.
   suggest:choices=>respond({type:'autocomplete',choices:choices.slice(0,25).map(choice=>choice&&typeof choice==='object'?choice:{name:String(choice),value:choice})}),
   editReply:(content,options={})=>this.request(path+'/response',{method:'PATCH',body:messageBody(content,options)}),
   deleteReply:()=>this.request(path+'/response',{method:'DELETE'}),
   followUp:(content,options={})=>this.request(path+'/followups',{method:'POST',body:messageBody(content,options)}),
   editFollowUp:(messageId,content,options={})=>this.request(`${path}/followups/${messageId}`,{method:'PATCH',body:messageBody(content,options)}),
   deleteFollowUp:messageId=>this.request(`${path}/followups/${messageId}`,{method:'DELETE'})
  };
 }
 async dispatch(event){
  await this.emit(event.type,event.data);
  const alias={MEMBER_ADD:'memberAdd',MEMBER_REMOVE:'memberRemove',MEMBER_BAN_ADD:'memberBanAdd',PRESENCE_UPDATE:'presenceUpdate',COMMUNITY_CREATE:'communityCreate',COMMUNITY_DELETE:'communityDelete',MESSAGE_UPDATE:'messageUpdate',MESSAGE_DELETE:'messageDelete',MESSAGE_REACTION_ADD:'reactionAdd',MESSAGE_REACTION_REMOVE:'reactionRemove',MEMBER_UPDATE:'memberUpdate',MEMBER_BAN_REMOVE:'memberBanRemove',CHANNEL_CREATE:'channelCreate',CHANNEL_UPDATE:'channelUpdate',CHANNEL_DELETE:'channelDelete',ROLE_CREATE:'roleCreate',ROLE_UPDATE:'roleUpdate',ROLE_DELETE:'roleDelete',VOICE_STATE_UPDATE:'voiceStateUpdate',FORUM_POST_CREATE:'forumPostCreate',FORUM_REPLY_CREATE:'forumReplyCreate'}[event.type];
  if(alias)await this.emit(alias,event.data);
  if(event.type==='INTERACTION_CREATE'){
   const interaction=this.interaction(event.data),kind=interaction.type||'APPLICATION_COMMAND';
   const handler=kind==='APPLICATION_COMMAND'?this.commands.get(interaction.name)?.handler:kind==='AUTOCOMPLETE'?this.commands.get(interaction.name)?.autocomplete:(kind==='MESSAGE_COMPONENT'?this.componentHandlers:this.modalHandlers).find(item=>matches(item.key,interaction.customId))?.handler;
   if(handler)try{await handler(interaction)}catch(error){await this.emit('error',error)}
   await this.emit('interactionCreate',interaction);
  }
  if(event.type==='MESSAGE_CREATE'&&!event.data.author?.bot)await this.emit('messageCreate',event.data);
 }
 async start({cursor}={}){if(this.running)return;this.running=true;try{const me=await this.request('/users/@me'),gateway=await this.request('/gateway');this.user=me;this.cursor=cursor??gateway.cursor;if(this.commands.size)await this.request('/applications/@me/commands',{method:'PUT',body:{commands:[...this.commands.values()].map(({name,description,options,permission,contexts})=>({name,description,...(contexts?{contexts}:{}),...(options?{options}:{}),...(permission?{permission}:{})}))}});await this.emit('ready',me);while(this.running){this.controller=new AbortController();try{const result=await this.request('/gateway/events?after='+this.cursor,{signal:this.controller.signal});for(const event of result.events)await this.dispatch(event);this.cursor=result.cursor;await this.emit('cursor',this.cursor)}catch(error){if(!this.running)break;await this.emit('error',error);if([401,403].includes(error.status))throw error;await new Promise(resolve=>setTimeout(resolve,2000))}}}finally{this.running=false}}
 stop(){this.running=false;this.controller?.abort()}
}

// Posts through a webhook URL; no bot token needed. Buttons other than links need a webhook created by a bot.
export class MootedWebhook{
 constructor(url){if(!/^https?:\/\/[^/]+\/api\/webhooks\/[\w-]{20,64}\/?$/.test(String(url||'')))throw Error('Pass a full Mooted webhook URL.');this.url=String(url).replace(/\/$/,'')}
 async request(path='',{method='GET',body}={}){for(let attempt=0;;attempt++){const response=await fetch(this.url+path,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(response.status===429&&attempt<2){await new Promise(done=>setTimeout(done,(Number(response.headers.get('Retry-After'))||60)*1000));continue}const data=response.status===204?null:await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(Error(data?.error||'Webhook request failed ('+response.status+').'),{status:response.status,data});return data}}
 async info(){return (await this.request()).webhook}
 send(content,{username,avatarUrl,...options}={}){return this.request('?wait=true',{method:'POST',body:{...messageBody(content,options),...(username?{username}:{}),...(avatarUrl?{avatar_url:avatarUrl}:{})}})}
 message(messageId){return this.request('/messages/'+messageId)}
 edit(messageId,content,options={}){return this.request('/messages/'+messageId,{method:'PATCH',body:messageBody(content,options)})}
 delete(messageId){return this.request('/messages/'+messageId,{method:'DELETE'})}
}
