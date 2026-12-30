// The official message about a private chat has a link to the recovery code, which works for an hour. The code is never in the
// message, because the server could read it there. This device keeps it for that hour and shows it when the link is opened.
export const RECOVERY_LINK_MS=60*60000;
const key=account=>`mooted-private:${account}:kept-code`,ending=':kept-code';
const read=name=>{
 try{const kept=JSON.parse(localStorage.getItem(name));if(kept&&typeof kept.code==='string'&&kept.until>Date.now()&&kept.until<=Date.now()+RECOVERY_LINK_MS)return kept;localStorage.removeItem(name)}catch{}
 return null;
};
const all=()=>{try{return Object.keys(localStorage).filter(name=>name.startsWith('mooted-private:')&&name.endsWith(ending))}catch{return []}};
export const keptCode=account=>read(key(account));
export function keepCode(account,code){try{localStorage.setItem(key(account),JSON.stringify({code,until:Date.now()+RECOVERY_LINK_MS}))}catch{}}
export function forgetCodes(account){for(const name of account==null?all():[key(account)])try{localStorage.removeItem(name)}catch{}}
// Reading an old one removes it, so none stays longer than the hour while Mooted is open, or past the next time it opens.
if(typeof window!=='undefined'&&typeof localStorage!=='undefined'){all().forEach(read);setInterval(()=>all().forEach(read),60000)}

// Which chat the link was opened for. The chat picks it up once it is showing.
let wanted=null;
export function openRecoveryLink(conversationId,until){wanted={id:Number(conversationId),expired:!(Number(until)>Date.now()),at:Date.now()};window.dispatchEvent(new Event('mooted-recovery-link'))}
export function takeRecoveryLink(conversationId){if(!wanted||wanted.id!==conversationId)return null;const link=wanted;wanted=null;return Date.now()-link.at<20000?link:null}
