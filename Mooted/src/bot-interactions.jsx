// Bot interactions in the web and mobile clients: buttons and select menus on bot messages, modals opened by
// bots, ephemeral ("Only you can see this") messages and the "<Bot> is thinking…" placeholder.
// Live events arrive from the websocket in app/mooted-app.jsx as `mooted-interaction-event` window events.
import React from 'react';
import {Check,ExternalLink,Eye,Slash,X} from 'lucide-react';
import MessageMarkdown from './message-markdown.jsx';
import LinkPreviews from './link-preview.jsx';
import {ComponentSelect,EmojiLabel,MENU_TYPES} from './bot-menus.jsx';
import {BotModal} from './bot-modal.jsx';
import './bot-interactions.css';

export const INTERACTION_EVENT='mooted-interaction-event';
export const INTERACTION_EVENT_TYPES=['ephemeral-message','ephemeral-message-deleted','interaction-ack','interaction-modal','interaction-choices'];
const ACK_TIMEOUT_MS=15000,FAILED='This interaction failed';

// ---- Shared store
const ephemeral=new Map(),pending=new Map(),busyControls=new Set(),failures=new Map(),acked=new Map(),listeners=new Set(),modalListeners=new Set();
let version=0;
const changed=()=>{version++;for(const listener of listeners)listener()};
const subscribe=listener=>{listeners.add(listener);return ()=>listeners.delete(listener)};
const useStore=()=>React.useSyncExternalStore(subscribe,()=>version,()=>version);
const clearPending=interactionId=>{const entry=pending.get(interactionId);if(!entry)return false;clearTimeout(entry.timer);pending.delete(interactionId);if(entry.key)busyControls.delete(entry.key);return true};
function handle(message){
 if(!message?.type)return;
 if(message.type==='ephemeral-message'&&message.message){ephemeral.set(String(message.message.id),message.message);changed()}
 else if(message.type==='ephemeral-message-deleted'){if(ephemeral.delete(String(message.id)))changed()}
 else if(message.type==='interaction-ack'){acked.set(message.interactionId,Date.now());for(const [id,time] of acked)if(Date.now()-time>60000)acked.delete(id);if(clearPending(message.interactionId))changed()}
 else if(message.type==='interaction-modal'){clearPending(message.interactionId);changed();for(const listener of modalListeners)listener(message)}
}
if(typeof window!=='undefined')window.addEventListener(INTERACTION_EVENT,event=>handle(event.detail));

// Waits for the bot to acknowledge an interaction; after 15 seconds the control shows "This interaction failed".
function track(interactionId,{key,messageKey,onFail}={}){
 if(acked.has(interactionId)){if(key)busyControls.delete(key);changed();return}
 const timer=setTimeout(()=>{pending.delete(interactionId);if(key)busyControls.delete(key);if(messageKey)failures.set(messageKey,FAILED);onFail?.();changed()},ACK_TIMEOUT_MS);
 pending.set(interactionId,{key,timer});
}

// ---- Ephemeral messages
const time=value=>{const text=String(value||'');return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(text)?text:text.replace(' ','T')+'Z')||0};
export function useEphemeralMessages({channelId,conversationId}){
 const revision=useStore();
 return React.useMemo(()=>[...ephemeral.values()].filter(message=>conversationId?String(message.conversationId)===String(conversationId):!message.conversationId&&String(message.channelId)===String(channelId)).sort((a,b)=>time(a.createdAt)-time(b.createdAt)||a.id-b.id),[revision,channelId,conversationId]);
}
// Places ephemeral messages between the channel's messages by time. An answer to a command goes where the command was
// run: above anything the same bot posted itself before answering (item.afterMessageId is the newest message at that moment).
export function withEphemeral(messages,extra){
 if(!extra?.length)return messages;
 const result=[];let index=0;
 for(const item of extra){while(index<messages.length&&time(messages[index].createdAt)<=time(item.createdAt))result.push(messages[index++]);
  let place=result.length;
  if(item.afterMessageId!=null)while(place>0&&!result[place-1].ephemeral&&result[place-1].userId===item.userId&&Number(result[place-1].id)>item.afterMessageId)place--;
  result.splice(place,0,{...item,grouped:false});
 }
 while(index<messages.length)result.push(messages[index++]);
 // A message below an ephemeral one shows its author again.
 return result.map((message,position)=>message.grouped&&result[position-1]?.ephemeral?{...message,grouped:false}:message);
}
const dismiss=async id=>{ephemeral.delete(String(id));changed();await fetch('/api/ephemeral-messages/'+encodeURIComponent(id),{method:'DELETE'}).catch(()=>{})};

export function ThinkingIndicator({name}){return <div className="bot-thinking" role="status"><span aria-hidden="true"><i/><i/><i/></span>{name||'The bot'} is thinking…</div>}

const initials=name=>String(name||'?').trim().slice(0,1).toUpperCase();
export function EphemeralMessage({message,members,roles,channels,customEmojis,onMemberClick,ImageViewer,source='ephemeral'}){
 const [imagePreview,setImagePreview]=React.useState(null);
 const sent=new Date(time0(message.createdAt));
 return <article className="community-message bot-ephemeral-message" id={'ephemeral-'+message.id}>
  <span className="community-message-profile-button bot-ephemeral-avatar" aria-hidden="true">{message.avatarUrl?<img src={message.avatarUrl} alt=""/>:<b>{initials(message.displayName)}</b>}</span>
  <div className="community-message-content">
   {message.replyToId&&message.replyDisplayName&&<button type="button" className="community-message-reply-reference" onClick={()=>document.getElementById('community-message-'+message.replyToId)?.scrollIntoView({block:'center'})}><b>{message.replyDisplayName}</b><span>{String(message.replyContent||'').split('\n').find(line=>line.trim())||'Message'}</span></button>}
   <UsedCommand message={message} members={members} onProfile={onMemberClick}/>
   <header><span className="community-message-author">{message.displayName||message.username}</span>{Boolean(message.bot)&&<span className="mooted-bot-tag">{message.botVerified&&<Check style={{width:10,height:10,strokeWidth:3}}/>}BOT</span>}<time title={sent.toLocaleString('en-GB')}>{sent.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</time></header>
   {message.thinking?<ThinkingIndicator name={message.displayName}/>:message.content&&<MessageMarkdown text={message.content} emojis={customEmojis} members={members} roles={roles} channels={channels} onMemberClick={onMemberClick}/>}
   {!message.thinking&&<LinkPreviews text={message.content||''} embeds={message.embeds||[]} members={members} roles={roles} channels={channels} onMemberClick={onMemberClick} onImageClick={ImageViewer?setImagePreview:undefined}/>}
   {!message.thinking&&<MessageComponents message={message} source={source}/>}
   {imagePreview&&ImageViewer&&<ImageViewer src={imagePreview} onClose={()=>setImagePreview(null)}/>}
   <p className="bot-ephemeral-note"><Eye aria-hidden="true"/>Only you can see this<span aria-hidden="true">·</span><button type="button" onClick={()=>dismiss(message.id)}>Dismiss message</button></p>
  </div>
 </article>;
}
const time0=value=>time(value)||Date.now();

// ---- Components
async function sendComponent(source,message,component,values){
 const messageKey=`${source}:${message.id}`,key=`${messageKey}:${component.custom_id}`;
 if(busyControls.has(key))return;busyControls.add(key);failures.delete(messageKey);changed();
 try{
  const response=await fetch('/api/interactions/components',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({source,messageId:message.id,customId:component.custom_id,values})});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||FAILED);
  track(data.id,{key,messageKey});
 }catch(error){busyControls.delete(key);failures.set(messageKey,error.message||FAILED);changed()}
}
function ComponentButton({component,busy,onPress}){
 const style=['','primary','secondary','success','danger','link'][component.style]||'secondary',content=<><EmojiLabel emoji={component.emoji}/>{component.label&&<span>{component.label}</span>}</>;
 if(component.style===5)return component.disabled?<span className="bot-button link disabled" aria-disabled="true">{content}<ExternalLink aria-hidden="true"/></span>:<a className="bot-button link" href={component.url} target="_blank" rel="noreferrer noopener">{content}<ExternalLink aria-hidden="true"/></a>;
 return <button type="button" className={`bot-button ${style}${busy?' busy':''}`} disabled={component.disabled||busy} aria-busy={busy||undefined} onClick={onPress}>{busy&&<i className="bot-button-spinner" aria-hidden="true"/>}{content}</button>;
}
// Renders a bot message's action rows. `source` tells the server which kind of message it is.
// `preview` draws them without sending anything (the webhook sender); as a function, it is told which button was pressed.
export function MessageComponents({message,source='channel',preview=false}){
 useStore();
 const rows=Array.isArray(message?.components)?message.components:[];if(!rows.length||!message?.id||String(message.id).startsWith('local-'))return null;
 const messageKey=`${source}:${message.id}`,failure=failures.get(messageKey);
 return <div className="bot-components">
  {rows.map((row,index)=><div className="bot-component-row" key={index}>{(row.components||[]).map(component=>{const busy=busyControls.has(`${messageKey}:${component.custom_id}`);return component.type===2?<ComponentButton key={component.custom_id||component.url} component={component} busy={busy} onPress={()=>preview?typeof preview==='function'&&preview(component):sendComponent(source,message,component,[])}/>:MENU_TYPES.includes(component.type)?<ComponentSelect key={component.custom_id} component={component} busy={busy} where={preview?null:{source,messageId:message.id}} onChoose={values=>preview||sendComponent(source,message,component,values)}/>:null})}</div>)}
  {failure&&<p className="bot-interaction-failed" role="alert">{failure}<button type="button" aria-label="Dismiss" onClick={()=>{failures.delete(messageKey);changed()}}><X/></button></p>}
 </div>;
}

// ---- Modals opened by bots (mounted once for the whole app)
export function InteractionModalHost({EmojiPicker}){
 const [modal,setModal]=React.useState(null);
 React.useEffect(()=>{modalListeners.add(setModal);return ()=>modalListeners.delete(setModal)},[]);
 if(!modal)return null;
 return <BotModal key={modal.interactionId} open={modal} EmojiPicker={EmojiPicker} onClose={()=>setModal(null)} onSent={id=>track(id,{onFail:()=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:FAILED,tone:'warning',message:'The bot did not respond in time.'}}))})}/>;
}

// "Name used /command" above a bot's reply, in servers and DMs.
export function UsedCommand({message,members,onProfile}){
 if(!message.interactionName)return null;
 const member=members?.find?.(item=>String(item.id)===String(message.interactionUserId));
 return <div className="community-message-interaction">
  <span className="community-message-interaction-spine" aria-hidden="true"/>
  <button type="button" className="community-message-interaction-user" onClick={event=>{if(member)onProfile?.(event,member)}}>
   {message.interactionAvatarUrl?<img src={message.interactionAvatarUrl} alt=""/>:<i>{(message.interactionDisplayName||'?')[0].toUpperCase()}</i>}
   <b>{message.interactionDisplayName||'Someone'}</b>
  </button>
  <span>used</span>
  <span className="community-message-interaction-command"><Slash aria-hidden="true"/>{message.interactionName}</span>
 </div>;
}
