const customEmoji=/:\d+_[a-zA-Z0-9_]+:/g;
export const canShowStatus=user=>Boolean(user)&&user.online!==false&&!['offline','invisible'].includes(user.status);
export function splitStatus(value=''){
  const source=String(value),custom=source.match(customEmoji);
  if(custom)return {emoji:custom[0],text:source.replace(customEmoji,'').trim()};
  const first=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(source)][0]?.segment||'';
  if(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(first))return {emoji:first,text:source.slice(first.length).trimStart()};
  return {emoji:'',text:source};
}
export function joinStatus(emoji,text){
  const clean=String(text).replace(customEmoji,'').trim();
  const prefix=emoji?`${emoji}${clean?' ':''}`:'';
  return prefix+clean.slice(0,Math.max(0,128-prefix.length));
}
