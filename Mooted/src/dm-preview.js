// The one-line preview and short time shown for each conversation in the phone message list.
import {formatTimestamp,parseTimestampToken} from './message-timestamp.js';
import {attachmentLabel} from './voice-message-format.js';
import {localDate} from './local-date.js';

export function plainMessageText(content,members=[]){
  return String(content||'')
    .replace(/\|\|[\s\S]+?\|\|/g,'Spoiler')
    .replace(/<t:-?\d+(?::[tTdDfFRsS])?>/g,token=>{const time=parseTimestampToken(token);return time?formatTimestamp(time.seconds,time.style):token})
    .replace(/<@!?(\d+)>/g,(_,id)=>'@'+(members.find(member=>String(member.id)===id)?.displayName||'someone'))
    .replace(/<@&\d+>/g,'@role').replace(/<#\d+>/g,'#channel')
    .replace(/```(?:\w+\n)?([\s\S]*?)```/g,'$1')
    .replace(/\[([^\]\n]+)\]\(https?:\/\/[^\s)]+\)/g,'$1')
    .replace(/(\*\*|~~|`)(\S(?:[\s\S]*?\S)?)\1/g,'$2').replace(/__(\S(?:.*?\S)?)__/g,'$1')
    .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\w*])/g,'$1$2')
    .replace(/^\s*(?:#{1,3}|>{1,3}|-)\s+/gm,'')
    .replace(/\s+/g,' ').trim();
}

const gifLink=content=>/^https:\/\/(?:[\w-]+\.)*(?:klipy|giphy|tenor)\.com\/\S+$/i.test(content);

export function dmPreview(conversation,userId){
  const message=conversation.lastMessage;
  if(!message)return '';
  let attachments=[];try{attachments=JSON.parse(message.attachmentsJson||'[]')}catch{}
  const content=String(message.content||'').trim(),media=message.imageUrl||(Array.isArray(attachments)&&(attachments[0]?.url||attachments[0]));
  const text=gifLink(content)?'GIF':plainMessageText(content,conversation.members)||(media?/klipy\.com\//i.test(media)?'GIF':attachmentLabel(String(media)).replace('Image attachment',/\.pdf(?:$|\?)/i.test(media)?'File':/\.(?:mp4|webm|mov|m4v|ogv)(?:$|\?)/i.test(media)?'Video':'Photo'):'Message');
  const who=String(message.userId)===String(userId)?'You':conversation.group?message.displayName:'';
  return who?`${who}: ${text}`:text;
}

export function shortAge(value,now=Date.now()){
  const time=localDate(value),minutes=Math.floor((now-time)/60000);
  if(!value||Number.isNaN(+time))return '';
  if(minutes<1)return 'now';
  if(minutes<60)return minutes+'m';
  if(minutes<1440)return Math.floor(minutes/60)+'h';
  if(minutes<10080)return Math.floor(minutes/1440)+'d';
  if(minutes<525600)return Math.floor(minutes/10080)+'w';
  return Math.floor(minutes/525600)+'y';
}
