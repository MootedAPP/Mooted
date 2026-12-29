import {isMootedUrl} from './mooted-links.js';
export function botInstallLink(value,origin=globalThis.location?.origin){
 try{
  const url=new URL(value,origin);if(!isMootedUrl(url,origin)||!/^\/developers\/authorize\/?$/.test(url.pathname))return null;
  const id=url.searchParams.get('application_id')||url.searchParams.get('client_id')||'';if(!/^[A-Za-z0-9_-]{6,64}$/.test(id))return null;
  const communityId=url.searchParams.get('community_id');
  return {id,name:'Bot',communityId:/^\d+$/.test(communityId||'')?communityId:undefined,permissions:(url.searchParams.get('permissions')||'').split(',').filter(Boolean).slice(0,30)};
 }catch{return null}
}
export function botInstallChatUrl(value,origin){
 const bot=botInstallLink(value,origin);if(!bot)return '/channels/@me';
 const query=new URLSearchParams({install_bot:bot.id});if(bot.communityId)query.set('install_community',bot.communityId);if(bot.permissions.length)query.set('install_permissions',bot.permissions.join(','));
 return '/channels/@me?'+query;
}
export function pendingBotInstall(query){
 const id=query.get('install_bot')||'';if(!/^[A-Za-z0-9_-]{6,64}$/.test(id))return null;
 return {id,name:'Bot',communityId:query.get('install_community')||undefined,permissions:(query.get('install_permissions')||'').split(',').filter(Boolean)};
}
