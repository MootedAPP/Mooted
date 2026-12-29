// The webhook sender's drafts: turning them into what the server takes, and reading JSON and Discohook links back in.
import {prepareWebhookEmbeds} from './webhook-embeds.js';
import {validateComponents} from './message-components.js';

export const MAX_MESSAGES=10;
// How many messages deep buttons can lead to other buttons. The server has the same limit.
export const MAX_PRESS_DEPTH=3;
let nextKey=1;
export const emptyMessage=(data={})=>({key:nextKey++,content:'',username:'',avatarUrl:'',embeds:[],components:[],target:null,...data});
export const isEmpty=message=>!message.content.trim()&&!message.embeds.length&&!message.components.length&&!message.username&&!message.avatarUrl;

// What a button sends when it is pressed.
export const newPress=()=>({reply:true,ephemeral:true,message:emptyMessage()});
export function buttonProblem(item,interactive){
 if(!item.label&&!item.emoji)return 'Give the button a label or an emoji.';
 if(item.style===5){
  if(!item.url)return 'Add the link this button opens.';
  try{if(!['http:','https:'].includes(new URL(item.url).protocol))throw 0}catch{return 'Use a full link, starting with https://'}
  return '';
 }
 if(item.press){const {error}=prepareMessage(item.press.message,interactive);return error&&'The message it sends: '+error}
 if(!interactive)return 'Write the message this button sends.';
 return item.custom_id?'':'Add the ID your bot listens for.';
}
const cleanButton=({label,emoji,url,custom_id,style,disabled})=>({type:2,style,...(label?{label}:{}),...(emoji?{emoji}:{}),...(style===5?{url}:{custom_id}),...(disabled?{disabled:true}:{})});
export function prepareComponents(rows,interactive){
 const pressed=item=>item.type===2&&item.style!==5&&item.press;
 for(const row of rows)for(const item of row.components){
  if(item.type===2){const problem=buttonProblem(item,interactive);if(problem)throw Error((item.label?'“'+item.label+'”: ':'Buttons: ')+problem)}
  else if(!interactive)throw Error('Select menus need a webhook created by a bot.');
 }
 const built=rows.filter(row=>row.components.length).map(row=>row.components);
 try{
  // Buttons that send a message need no ID of their own: the server picks one.
  return validateComponents(built.map((items,r)=>({type:1,components:items.map((item,c)=>item.type===2?cleanButton(pressed(item)&&!item.custom_id?{...item,custom_id:`press ${r} ${c}`}:item):item)}))).map((row,r)=>({...row,components:row.components.map((made,c)=>{
   const item=built[r][c];if(!pressed(item))return made;
   const {custom_id,...rest}=made,{reply,ephemeral,message}=item.press;
   return {...rest,...(item.custom_id?{custom_id}:{}),on_press:{reply:Boolean(reply),ephemeral:Boolean(ephemeral),message:prepareMessage(message,interactive).payload}};
  })}));
 }catch(error){
  const twice=/^custom_id "(.*)" is used more than once/.exec(error.message);
  throw Error(twice?`Two buttons use the ID “${twice[1]}”. Give each one its own.`:error.message);
 }
}
// What the server is sent, or a reason it cannot be sent yet.
export function prepareMessage(message,interactive=false){
 const out={content:message.content.trim(),embeds:[],components:[]};
 try{
  out.embeds=prepareWebhookEmbeds(message.embeds);
  out.components=prepareComponents(message.components,interactive);
  if(message.username.trim())out.username=message.username.trim();
  if(message.avatarUrl.trim()){let url;try{url=new URL(message.avatarUrl.trim())}catch{}if(url?.protocol!=='https:')throw Error('The picture needs a full link, starting with https://');out.avatar_url=url.href}
  if(out.content.length>2000)throw Error('Messages can be up to 2,000 characters.');
  if(!out.content&&!out.embeds.length)throw Error(out.components.length?'Buttons need some text or an embed above them.':'Write something or add an embed.');
 }catch(error){return {payload:out,error:error.message}}
 return {payload:out,error:''};
}

const withoutNulls=value=>Array.isArray(value)?value.map(withoutNulls):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([,item])=>item!==null).map(([key,item])=>[key,withoutNulls(item)])):value;
const text=value=>typeof value==='string'?value:'';
// Discord writes its emojis <:name:id>; those IDs mean nothing here, so only the name is kept.
const plainEmoji=value=>text(value).replace(/<a?:(\w+):\d+>/g,':$1:');
export function readMessage(raw){
 const value=withoutNulls(raw);
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Each message must be an object with “content”, “embeds” or both.');
 if(value.content!==undefined&&typeof value.content!=='string')throw Error('“content” must be text.');
 if(value.embeds!==undefined&&!Array.isArray(value.embeds))throw Error('“embeds” must be a list.');
 if(value.components!==undefined&&!Array.isArray(value.components))throw Error('“components” must be a list.');
 const embeds=prepareWebhookEmbeds((value.embeds||[]).map(embed=>embed&&typeof embed==='object'?{...embed,...(embed.title?{title:plainEmoji(embed.title)}:{}),...(embed.description?{description:plainEmoji(embed.description)}:{})}:{}));
 const components=(value.components||[]).slice(0,5).map(row=>{
  if(row?.type!==1||!Array.isArray(row.components))throw Error('Only rows of buttons and select menus work here. Discord’s newer component messages can’t be used.');
  return {type:1,components:row.components.slice(0,5).filter(item=>[2,3,5,6,8].includes(item?.type)).map(item=>item.type!==2?item:{type:2,style:[1,2,3,4,5].includes(item.style)?item.style:5,label:text(item.label),emoji:item.emoji?.id?undefined:typeof item.emoji==='string'?{name:item.emoji}:item.emoji,url:text(item.url),custom_id:text(item.custom_id),disabled:item.disabled===true,...(item.on_press?.message?{press:{reply:item.on_press.reply===true,ephemeral:item.on_press.ephemeral===true,message:readMessage(item.on_press.message)}}:{})})};
 }).filter(row=>row.components.length);
 return emptyMessage({content:plainEmoji(value.content),username:text(value.username).slice(0,80),avatarUrl:text(value.avatar_url),embeds,components});
}

export function encodeShare(messages){
 const bytes=new TextEncoder().encode(JSON.stringify({version:'d2',messages:messages.map(data=>({data}))}));
 let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function decodeShare(value){
 try{const binary=atob(value.replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,''));return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,char=>char.charCodeAt(0))))}
 catch{throw Error('That link doesn’t hold a message, or part of it is missing.')}
}
// Takes message JSON, several messages, or a share link from this page or Discohook.
export function readImport(input){
 const raw=String(input||'').trim();if(!raw)throw Error('Paste some JSON or a link first.');
 let value;
 if(/^https?:\/\//i.test(raw)){
  let data;try{const url=new URL(raw);data=url.searchParams.get('data')||new URLSearchParams(url.hash.slice(1)).get('data')}catch{}
  if(!data)throw Error('That link has no message in it. Short links can’t be read; use the long one.');
  value=decodeShare(data);
 }else try{value=JSON.parse(raw)}catch{throw Error('This isn’t valid JSON. Check for missing quotes or commas.')}
 const list=Array.isArray(value)?value:Array.isArray(value?.messages)?value.messages:[value];
 if(!list.length)throw Error('There are no messages in that.');
 if(list.length>MAX_MESSAGES)throw Error('You can have up to '+MAX_MESSAGES+' messages at once.');
 return list.map(item=>readMessage(item?.data&&typeof item.data==='object'?item.data:item));
}

// The ID in a message link, or a bare ID.
export const messageIdFrom=value=>/(?:^|[/#=-])(\d{1,15})\/?$/.exec(String(value||'').trim())?.[1]||'';
export const draftFields=({content,username,avatarUrl,embeds,components,target})=>({content,username,avatarUrl,embeds,components,target});
