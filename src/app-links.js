// Links on a bot's Discovery page. Used by the server (checking) and the client (drafts and icons).
export const MAX_APP_LINKS=8;
const parse=value=>{const raw=String(value||'').trim();if(!raw)return null;try{return new URL(/^[a-z][a-z\d+.-]*:/i.test(raw)?raw:'https://'+raw)}catch{return null}};
/** [{label,url}] with clean https links, or an error the developer can act on. */
export function cleanAppLinks(value){
 if(!Array.isArray(value)||value.length>MAX_APP_LINKS)throw Error(`Add up to ${MAX_APP_LINKS} links.`);
 return value.map(item=>{
  const label=typeof item?.label==='string'?item.label.replace(/\s+/g,' ').trim():'';
  if(!label||label.length>32)throw Error('Give each link a name of up to 32 characters.');
  const url=typeof item.url==='string'&&item.url.length<=300?parse(item.url):null;
  if(!url||url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.'))throw Error(`“${label}” needs a full https:// link.`);
  return {label,url:url.href};
 });
}
/** The address of a GitHub repository, '' for none. */
export function cleanSourceUrl(value){
 if(typeof value!=='string')throw Error('Add the link to your GitHub repository.');
 if(!value.trim())return '';
 const url=parse(value),match=url&&/^(?:www\.)?github\.com$/i.test(url.hostname)&&url.protocol==='https:'&&!url.username&&!url.password&&/^\/([a-z\d](?:[a-z\d-]{0,38}))\/([\w.-]{1,100}?)(?:\.git)?\/?$/i.exec(url.pathname);
 if(!match||/^\.+$/.test(match[2]))throw Error('Use the link to a GitHub repository, like https://github.com/you/your-bot.');
 return `https://github.com/${match[1]}/${match[2]}`;
}
/** The person to name as a bot's creator, or null when they turned that off. */
export const listedCreator=(db,listing,ownerId)=>listing.showCreator===false?null:db.prepare('SELECT id,username,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=? AND deleted_at IS NULL').get(ownerId)||null;
/** What Discovery shows besides the description. */
export const publicListingExtras=(db,listing,ownerId)=>({
 links:Array.isArray(listing.links)?listing.links:[],sourceUrl:listing.sourceUrl||'',
 creator:listedCreator(db,listing,ownerId),
});
