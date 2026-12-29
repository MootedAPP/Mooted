export const CHAT_MEDIA_TYPES={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif','video/mp4':'.mp4','video/webm':'.webm','video/quicktime':'.mov','video/ogg':'.ogv','application/pdf':'.pdf','audio/mpeg':'.mp3'};
export const CHAT_MEDIA_ACCEPT=[...Object.keys(CHAT_MEDIA_TYPES),'.mp3'].join(',');
export const mediaLimitMB=user=>user===true||user?.entitlements?.active?20:5;

export function chatMediaType(type,name){
  if(type==='audio/mp3'||type==='audio/x-mp3'||((!type||type==='application/octet-stream')&&/\.mp3$/i.test(name||'')))return 'audio/mpeg';
  return type;
}

export const isVideoMedia=(url,file)=>file?.type?.startsWith('video/')||/\.(?:mp4|webm|mov|ogv)(?:$|[?#])/i.test(String(url||''));
export const isPdfMedia=(url,file)=>file?.type==='application/pdf'||/\.pdf(?:$|[?#])/i.test(String(url||''));
export const isMp3Media=(url,file)=>chatMediaType(file?.type,file?.name)==='audio/mpeg'||/\.mp3(?:$|[?#])/i.test(String(url||''));

export function chatMediaError(file,user){
  if(!Object.hasOwn(CHAT_MEDIA_TYPES,chatMediaType(file?.type,file?.name)))return 'Choose an image, supported video, MP3 or PDF file.';
  const pdf=isPdfMedia('',file),limit=pdf?10:mediaLimitMB(user);
  if(file.size<=limit*1024*1024)return '';
  return pdf?'PDF files must be 10 MB or smaller.':`Attachments must be ${limit} MB or smaller${limit<20?' (20 MB with Mooted Plus)':''}.`;
}
