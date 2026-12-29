export function isMootedUrl(parsed,origin=globalThis.location?.origin){
 if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)return false;
 return ['mooted.app','www.mooted.app'].includes(parsed.hostname.toLowerCase())||parsed.origin===origin;
}
export function channelLink(value,origin){
 try{const url=new URL(value);if(!isMootedUrl(url,origin))return null;const match=url.pathname.match(/^\/channels\/(\d+)\/(\d+)(?:\/(\d+))?\/?$/);return match?{communityId:match[1],channelId:match[2],messageId:match[3]||url.hash.match(/^#(?:message|community-message)-(\d+)$/)?.[1]||(/^\d+$/.test(url.searchParams.get('message')||'')?url.searchParams.get('message'):null)}:null}catch{return null}
}
