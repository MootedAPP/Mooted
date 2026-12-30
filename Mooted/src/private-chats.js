// Private chats in the app: which chats are private, sending locked messages, and showing them opened.
import React from 'react';
import {forgetCodes,keepCode,keptCode,takeRecoveryLink} from './private-recovery-link.js';
import {createPrivateChatEngine,PrivateChatError} from './private-chat-engine.js';
import {saveMessageEdit} from './message-edit.js';
import {privatePin} from './private-chat-pin.js';
import {keepEmojisPrivate} from './custom-emoji-lookup.js';
import {cleanPrivateContent} from './private-chat-format.js';
import {onFileOpened,openedFile,openFile,sendFile} from './private-files.js';
import {attachmentLabel} from './voice-message-format.js';
import {findMessageMatches,parseMessageSearch} from './message-search.js';

export async function postJson(url,body){
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new PrivateChatError(data.error||'Check your connection and try again.',data.code);
 return data;
}
const engines=new Map();
// One tab at a time. Browsers without locks still take turns within the tab.
let queue=Promise.resolve();
const exclusive=account=>task=>navigator.locks?navigator.locks.request('mooted-private-'+account,task):queue=queue.catch(()=>{}).then(task);
function engineFor(account){
 if(!engines.has(account))engines.set(account,createPrivateChatEngine({account,request:postJson,storage:localStorage,exclusive:exclusive(account)}));
 return engines.get(account);
}
export const preparePrivateDevice=account=>engineFor(account).prepare();
export const openPrivateFile=(account,file)=>openFile(engineFor(account),file);

// Opened text lives only in memory. It is never written to this device's chat cache.
const opened=new Map(),keyOf=(account,clientMessageId,encrypted)=>`${account}:${clientMessageId}:${encrypted}`;
const remember=(key,value)=>{keepEmojisPrivate(value.text);opened.delete(key);opened.set(key,value);if(opened.size>30000)opened.delete(opened.keys().next().value)};

// value is the text, or {body,files,emojis,gif,sticker}.
export async function lockMessage(account,conversationId,peerId,clientMessageId,value){
 const content=typeof value==='string'?{body:value}:value,encrypted=await engineFor(account).lock(conversationId,peerId,clientMessageId,content);
 return {encrypted,readable:stored=>remember(keyOf(account,clientMessageId,stored),cleanPrivateContent(content))};
}
const EMOJI=/:(\d+)_([a-z0-9_]+):/gi,fetchBlob=async url=>{const response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('This picture could not be loaded. Try again.');return response.blob()};
// Sends anything to a private chat. If any part cannot be locked, nothing is sent. Answers with the server's response.
// items: [{file,name}]. emojis: the custom emojis this person can use, so the ones in the text travel with it.
export async function sendPrivately({account,conversationId,peerId,clientMessageId,replyToId,text='',items=[],gif,sticker,emojis=[]}){
 const engine=engineFor(account),content={body:text};
 if(gif)content.gif=gif;
 if(sticker){const blob=await fetchBlob(sticker.imageUrl),random=Array.from(crypto.getRandomValues(new Uint8Array(8)),byte=>byte.toString(16).padStart(2,'0')).join('');content.files=[await sendFile(engine,conversationId,blob,`sticker-${String(sticker.name).toLowerCase()}-${random}.${blob.type.split('/')[1]?.replace('jpeg','jpg')}`)];content.sticker=true}
 else if(items.length){content.files=[];for(const item of items)content.files.push(await sendFile(engine,conversationId,item.file,item.name))}
 const used=[...new Map([...text.matchAll(EMOJI)].map(match=>[match[0].toLowerCase(),match])).values()].slice(0,20);
 for(const [,community,name] of used){
  const emoji=emojis.find(item=>String(item.communityId)===community&&item.name.toLowerCase()===name.toLowerCase());if(!emoji?.imageUrl)continue;
  // Without its picture the message still makes sense, so this never stops it.
  try{const blob=await fetchBlob(emoji.imageUrl);(content.emojis??=[]).push({communityId:Number(community),name,file:await sendFile(engine,conversationId,blob,'emoji.'+blob.type.split('/')[1])})}catch{}
 }
 const {encrypted,readable}=await lockMessage(account,conversationId,peerId,clientMessageId,content);
 readable(JSON.stringify(encrypted));
 return fetch(`/api/dms/${conversationId}/messages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({encrypted,clientMessageId,replyToId,files:[...(content.files||[]),...(content.emojis||[]).map(emoji=>emoji.file)].map(file=>file.url)})});
}
export async function saveEdit(url,message,value,{account,members}){
 if(!message.encrypted)return saveMessageEdit(url,value);
 if(message.locked)throw Error('This message can’t be edited on this device.');
 const peer=members.find(member=>member.id!==account),{encrypted,readable}=await lockMessage(account,message.conversationId,peer?.id,message.clientMessageId,{...message.privateContent,body:value});
 const response=await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({encrypted})});
 if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not save your message. Please try again.');
 readable(JSON.stringify(encrypted));
}

const partsOf=message=>[
 message.encrypted&&{conversationId:message.conversationId,userId:message.userId,clientMessageId:message.clientMessageId,encrypted:message.encrypted},
 message.replyEncrypted&&{conversationId:message.conversationId,userId:message.replyUserId,clientMessageId:message.replyClientMessageId,encrypted:message.replyEncrypted},
].filter(Boolean);
const PROBLEMS={missing:'This message can’t be opened on this device.',mismatch:'This message was blocked because it doesn’t match who sent it.'};
const views=new WeakMap();
export const contentLabel=content=>content.gif?'GIF':content.files?content.files.length>1?content.files.length+' attachments':attachmentLabel(content.sticker?'blob:#/'+content.files[0].name:content.files[0].name):'Private message';
// What this device showed, for reports: the server cannot look it up.
const shownTexts=new Map();
function rememberShown(conversationId,id,own){if(!Number(id))return;let chat=shownTexts.get(conversationId);if(!chat)shownTexts.set(conversationId,chat=new Map());chat.set(Number(id),[own.text,own.files||own.gif?`[${contentLabel(own)}]`:''].filter(Boolean).join(' '))}
export function revealedAround(message){
 if(!message.encrypted)return undefined;
 const all=[...(shownTexts.get(message.conversationId)||[])].map(([id,text])=>({id,text})).sort((a,b)=>a.id-b.id),at=all.findIndex(item=>item.id===Number(message.id));
 return all.slice(Math.max(0,at-5),at+4).map(item=>({id:item.id,text:item.text.slice(0,item.id===Number(message.id)?6000:1500)}));
}
function view(message,account){
 if(!message.encrypted&&!message.replyEncrypted)return message;
 const read=(id,encrypted)=>encrypted&&opened.get(keyOf(account,id,encrypted)),own=read(message.clientMessageId,message.encrypted),reply=read(message.replyClientMessageId,message.replyEncrypted);
 const files=own?.files||[],pictures=[...files,...(own?.emojis||[]).map(emoji=>emoji.file)].map(openedFile),last=views.get(message);
 if(last&&last.own===own&&last.reply===reply&&last.pictures.every((value,index)=>value===pictures[index]))return last.shown;
 const shown={...message,suppressEmbeds:Boolean(message.encrypted)||message.suppressEmbeds};
 if(message.encrypted){shown.content=own?own.text??PROBLEMS[own.error]:'Opening private message…';shown.locked=!own||own.text===undefined;
  shown.privateContent=own&&!own.error?{files:own.files,emojis:own.emojis,gif:own.gif,sticker:own.sticker}:undefined;
  const ready=files.map(openedFile);shown.imageUrl='';shown.attachmentsJson='[]';shown.lockedFiles=undefined;
  if(own?.gif)shown.imageUrl=own.gif;
  else if(files.length&&ready.every(value=>typeof value==='string')){shown.imageUrl=ready[0];shown.attachmentsJson=JSON.stringify(ready)}
  else if(files.length)shown.lockedFiles=files;
  shown.customEmojis=(own?.emojis||[]).flatMap(emoji=>typeof openedFile(emoji.file)==='string'?[{id:emoji.file.url,communityId:emoji.communityId,name:emoji.name,imageUrl:openedFile(emoji.file)}]:[]);
  if(own?.text!==undefined)rememberShown(message.conversationId,message.id,own);
 }
 if(message.replyEncrypted)shown.replyContent=reply?.text||(reply?.error||!reply?'Private message':contentLabel(reply));
 views.set(message,{own,reply,pictures,shown});return shown;
}

// The same messages, with private ones opened. Rows that did not change stay the same objects, so they do not redraw.
export function useOpenedMessages(messages,account){
 const [round,again]=React.useReducer(value=>value+1,0),[retry,setRetry]=React.useState(0);
 React.useEffect(()=>{
  // Keys can arrive after the message they open.
  const keys=()=>{for(const [id,value] of opened)if(value.error==='missing')opened.delete(id);setRetry(value=>value+1)};
  window.addEventListener('mooted-private-keys',keys);const stop=onFileOpened(again);return()=>{window.removeEventListener('mooted-private-keys',keys);stop()};
 },[]);
 // Emojis are part of the text, so they open with it. Photos wait until they are nearly on screen.
 React.useEffect(()=>{for(const message of messages)if(message.encrypted)for(const emoji of opened.get(keyOf(account,message.clientMessageId,message.encrypted))?.emojis||[])if(!openedFile(emoji.file))openFile(engineFor(account),emoji.file)},[messages,account,round]);
 React.useEffect(()=>{
  const locked=new Map(messages.flatMap(partsOf).map(part=>[keyOf(account,part.clientMessageId,part.encrypted),part]));
  for(const id of [...locked.keys()])if(opened.has(id))locked.delete(id);
  if(!locked.size)return;
  let live=true;const ids=[...locked.keys()];
  engineFor(account).unlockAll([...locked.values()]).then(results=>{results.forEach((result,index)=>remember(ids[index],result));if(live)again()})
   .catch(()=>{if(live)setTimeout(()=>live&&setRetry(value=>value+1),4000)});
  return()=>{live=false};
 },[messages,account,retry]);
 return React.useMemo(()=>messages.some(message=>message.encrypted||message.replyEncrypted)?messages.map(message=>view(message,account)):messages,[messages,account,round,retry]);
}

// This device remembers that a chat was private. If the server later says it is not, nothing is sent unlocked until the
// person here has agreed to it.
export function usePrivateChat(conversation,account){
 const info=conversation.private,id=conversation.id,[,redraw]=React.useReducer(value=>value+1,0);
 const state=info?.state||'off',pinned=privatePin.has(account,id);
 React.useEffect(()=>{if(state==='on'&&!pinned){privatePin.set(account,id);redraw()}},[state,pinned,account,id]);
 return {available:Boolean(info),state,mine:info?.by===account,by:info?.by||null,on:state==='on',turnedOff:pinned&&state!=='on',
  acceptOff(){privatePin.clear(account,id);redraw()}};
}
export async function setPrivateChat(account,conversationId,on){
 const deviceId=on?await preparePrivateDevice(account):undefined;
 return postJson(`/api/dms/${conversationId}/private`,{action:on?'on':'off',deviceId});
}

// Searches a private chat on this device. Nothing about the search reaches the server, only a request for the whole chat.
export async function searchPrivateChat(conversation,user,title,text,{range,sort,page}){
 const rows=[];let before='',more=true;
 while(more&&rows.length<25000){
  const response=await fetch(`/api/dms/${conversation.id}/private-history?before=${before}`),data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||'Could not search messages. Try again.');
  rows.push(...data.messages);more=data.more&&data.messages.length>0;before=data.messages.at(-1)?.id;
 }
 const locked=rows.filter(row=>row.encrypted&&!opened.get(keyOf(user.id,row.clientMessageId,row.encrypted)));
 if(locked.length)(await engineFor(user.id).unlockAll(locked)).forEach((result,index)=>remember(keyOf(user.id,locked[index].clientMessageId,locked[index].encrypted),result));
 const messages=rows.flatMap(row=>{
  const common={...row,kind:'dm',channelName:title,peerId:conversation.members.find(member=>member.id!==user.id)?.id,embeds:[]};
  if(!row.encrypted)return [common];
  const own=opened.get(keyOf(user.id,row.clientMessageId,row.encrypted));if(!own||own.error)return [];
  const names=own.gif?[own.gif]:(own.files||[]).map(file=>typeof openedFile(file)==='string'?openedFile(file):'private:/'+encodeURIComponent(file.name));
  return [{...common,encrypted:undefined,content:own.text,imageUrl:names[0]||'',attachmentsJson:JSON.stringify(names)}];
 }).filter(row=>{const stamp=Date.parse(/^\d{4}-\d\d-\d\d \d\d:/.test(row.createdAt)?row.createdAt.replace(' ','T')+'Z':row.createdAt);return stamp>=range.since&&stamp<range.until});
 const parsed=parseMessageSearch(text);for(const name of ['before','after','on','during'])delete parsed.values[name];
 parsed.values.sort=sort==='relevance'?'relevance':'timestamp';
 const matches=findMessageMatches(messages,parsed,{members:conversation.members,user,sort:sort==='oldest'?'oldest':'recent'}),pages=Math.max(1,Math.ceil(matches.length/25)),shown=Math.min(pages,Math.max(1,page||1));
 return {total:matches.length,page:shown,pages,limited:rows.length>=25000,messages:matches.slice((shown-1)*25,shown*25)};
}

// The recovery code and the safety check of the chat on screen.
export function usePrivateCare(conversation,account,on){
 const peerId=conversation.members.find(member=>member.id!==account)?.id,[care,setCare]=React.useState({}),[open,show]=React.useState(false),[link,setLink]=React.useState(null),live=React.useRef(null);
 const refresh=React.useCallback(async()=>{
  if(!on||!peerId)return;const mine=live.current={};
  try{const engine=engineFor(account),recovery=await engine.recovery(),safety=await engine.safety(peerId);if(live.current===mine)setCare({recovery,safety})}catch{}
 },[on,peerId,account,conversation.id]);
 React.useEffect(()=>{
  setCare({});let timer;const later=()=>{clearTimeout(timer);timer=setTimeout(refresh,600)};void refresh();
  window.addEventListener('mooted-private-keys',later);return()=>{live.current=null;clearTimeout(timer);window.removeEventListener('mooted-private-keys',later)};
 },[refresh]);
 // Someone opened the link to their recovery code in an official message.
 React.useEffect(()=>{setLink(null);if(!on)return;const take=()=>{const found=takeRecoveryLink(conversation.id);if(found){setLink(found);show(true)}};take();window.addEventListener('mooted-recovery-link',take);return()=>window.removeEventListener('mooted-recovery-link',take)},[on,conversation.id]);
 const setOpen=value=>{show(value);if(!value)setLink(null)};
 const read=()=>window.dispatchEvent(new Event('mooted-private-keys'));
 return {...care,open,setOpen,link,keptCode:()=>care.recovery==='on'?keptCode(account):null,
  makeRecovery:async()=>{const code=await engineFor(account).makeRecovery();keepCode(account,code);void refresh();return code},
  recover:async code=>{await engineFor(account).recover(code);forgetCodes(account);read();await refresh()},
  accept:async checked=>{try{await engineFor(account).acceptDevices(peerId,checked,care.safety.code)}finally{await refresh()}}};
}
