import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import http from 'node:http';
import https from 'node:https';

export function publicAddress(address){
  if(isIP(address)===4){const [a,b]=address.split('.').map(Number);return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19));}
  // Only globally routable IPv6 (2000::/3); mapped IPv4 and local ranges are excluded. The first two groups are read from
  // the expanded address, so "2001::1" counts as Teredo like "2001:0:…". Excluded: Teredo 2001::/32, ORCHID 2001:10::/28 and
  // 2001:20::/28, documentation 2001:db8::/32 and 6to4 2002::/16, which both embed an IPv4 address.
  if(isIP(address)!==6)return false;
  const [head,tail='']=address.toLowerCase().split('::'),left=head?head.split(':'):[],right=tail?tail.split(':'):[];
  const groups=address.includes('::')?[...left,...Array(Math.max(0,8-left.length-right.length)).fill('0'),...right]:left;
  const first=parseInt(groups[0],16),second=parseInt(groups[1]||'0',16);
  return first>=0x2000&&first<=0x3fff&&first!==0x2002&&!(first===0x2001&&(second===0||second===0xdb8||second>=0x10&&second<=0x2f));
}
export function websiteUrl(value,base){
  const url=new URL(value,base);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port&&!['80','443'].includes(url.port)||url.href.length>4096)throw new Error('Invalid website URL');
  const host=url.hostname.replace(/^\[|\]$/g,'').toLowerCase();
  if(!host.includes('.')&&!isIP(host)||/\.(?:localhost|local|internal|test|invalid)$/.test(host)||host==='localhost'||isIP(host)&&!publicAddress(host))throw new Error('Private address');
  return url;
}
export function imagePreview(value,contentType){
  if(!/^image\/(?:png|jpe?g|gif|webp|avif)(?:\s*;|$)/i.test(contentType||''))return null;
  const url=websiteUrl(value);let name=url.pathname.split('/').pop()||'Image';
  try{name=decodeURIComponent(name)}catch{}
  return {url:url.href,service:url.hostname,title:name.slice(0,300),description:'',thumbnailUrl:url.href,video:false,directImage:true};
}
// With `images` set it returns the picture itself instead of a page.
const imageType=/^image\/(?:png|jpe?g|gif|webp|avif)(?=\s*;|$)/i,IMAGE_LIMIT=10*1024*1024;
async function page(value,signal,redirects=0,images=false){
  const url=websiteUrl(value),host=url.hostname.replace(/^\[|\]$/g,'');
  const addresses=await lookup(host,{all:true});
  if(!addresses.length||addresses.some(item=>!publicAddress(item.address)))throw new Error('Private address');
  const selected=addresses[0];
  const response=await new Promise((resolve,reject)=>{
    const request=(url.protocol==='https:'?https:http).get(url,{signal,autoSelectFamily:true,autoSelectFamilyAttemptTimeout:600,headers:{Accept:images?'image/avif,image/webp,image/png,image/jpeg,image/gif':'text/html,application/xhtml+xml','User-Agent':'Mozilla/5.0 (compatible; MootedLinkPreview/1.0)'},lookup:(_host,options,callback)=>callback(null,options.all?addresses:selected.address,selected.family)},res=>{
      if([301,302,303,307,308].includes(res.statusCode)){res.resume();resolve({redirect:res.headers.location});return;}
      if(res.statusCode<200||res.statusCode>=300){res.resume();reject(new Error('Website unavailable'));return;}
      if(images){
        const type=imageType.exec(res.headers['content-type']||'')?.[0].toLowerCase();
        if(!type||Number(res.headers['content-length'])>IMAGE_LIMIT){res.destroy();reject(new Error('Not a supported image'));return;}
        let size=0;const chunks=[];res.on('data',chunk=>{size+=chunk.length;if(size>IMAGE_LIMIT){res.destroy(new Error('Image too large'));return;}chunks.push(chunk)});res.on('end',()=>resolve({type,body:Buffer.concat(chunks)}));res.on('aborted',()=>reject(new Error('Image cut off')));res.on('error',reject);return;
      }
      const image=imagePreview(url.href,res.headers['content-type']);
      if(image){resolve(image);res.destroy();return;}
      if(!/text\/html|application\/xhtml\+xml/i.test(res.headers['content-type']||'')){res.resume();reject(new Error('Not a webpage'));return;}
      let size=0;const chunks=[];res.on('data',chunk=>{size+=chunk.length;if(size>700000){res.destroy(new Error('Page too large'));return;}chunks.push(chunk)});res.on('end',()=>resolve({html:Buffer.concat(chunks).toString('utf8'),url:url.href}));res.on('error',reject);
    });request.on('error',reject);
  });
  if(response.redirect){if(redirects>=4)throw new Error('Too many redirects');return page(websiteUrl(response.redirect,url).href,signal,redirects+1,images);}
  return response;
}
const decode=value=>String(value||'').replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,(whole,key)=>{if(key[0]==='#'){const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '}[key.toLowerCase()]||whole;});
// Fetched HTML is attacker-controlled and parsed on the server's only thread, so it is read in a single linear pass.
// No regular expression with a quantifier runs across the document or across a whole tag: the previous patterns were
// quadratic and a crafted 700 KB page blocked every request for minutes.
const nameCode=code=>code>=48&&code<=58||code>=65&&code<=90||code>=97&&code<=122||code===95||code===45; // [\w:-]
const spaceCode=code=>code===32||code>=9&&code<=13||code===160||code===0x1680||code>=0x2000&&code<=0x200a||code===0x2028||code===0x2029||code===0x202f||code===0x205f||code===0x3000||code===0xfeff; // \s
function tagAttributes(tag){
  const attrs=Object.create(null),length=tag.length,unclosed={'"':false,"'":false};let index=0;
  while(index<length){
    while(index<length&&!nameCode(tag.charCodeAt(index)))index++;
    const start=index;while(index<length&&nameCode(tag.charCodeAt(index)))index++;
    if(index===start)break;
    let cursor=index;while(cursor<length&&spaceCode(tag.charCodeAt(cursor)))cursor++;
    if(tag[cursor]!=='=')continue;
    cursor++;while(cursor<length&&spaceCode(tag.charCodeAt(cursor)))cursor++;
    if(cursor>=length)break;
    const quote=tag[cursor],quoted=quote==='"'||quote==="'",close=quoted&&!unclosed[quote]?tag.indexOf(quote,cursor+1):-1;
    let value,end;
    if(close>=0){value=tag.slice(cursor+1,close);end=close+1;}
    // An unterminated quote is read as a bare value up to the next space; remember it so the tag is never rescanned.
    else{if(quoted)unclosed[quote]=true;end=cursor;while(end<length&&!spaceCode(tag.charCodeAt(end)))end++;value=tag.slice(cursor,end);}
    attrs[tag.slice(start,index).toLowerCase()]=decode(value);index=end;
  }
  return attrs;
}
function pageTitle(html){
  const open=/<title\b/i.exec(html);if(!open)return '';
  const start=html.indexOf('>',open.index+open[0].length);if(start<0)return '';
  const closing=/<\/title>/gi;closing.lastIndex=start+1;const close=closing.exec(html);
  return close?html.slice(start+1,Math.min(close.index,start+1+4096)):'';
}
export function websiteMetadata(html,url){
  const values=new Map(),metaTag=/<meta\b/gi;
  for(let match;(match=metaTag.exec(html));){
    const end=html.indexOf('>',metaTag.lastIndex);if(end<0)break; // no later tag can be closed either
    const attrs=tagAttributes(html.slice(metaTag.lastIndex,end)),key=(attrs.property||attrs.name||'').toLowerCase();
    if(key&&attrs.content&&!values.has(key))values.set(key,attrs.content);
    metaTag.lastIndex=end+1;
  }
  const clean=(value,limit)=>decode(value).replace(/\s+/g,' ').trim().slice(0,limit);
  let thumbnailUrl='';const image=values.get('og:image')||values.get('twitter:image')||values.get('twitter:image:src');if(image)try{thumbnailUrl=websiteUrl(image,url).href}catch{}
  return {url,service:clean(values.get('og:site_name')||new URL(url).hostname.replace(/^www\./,''),100),title:clean(values.get('og:title')||values.get('twitter:title')||pageTitle(html)||new URL(url).hostname,300),description:clean(values.get('og:description')||values.get('twitter:description')||values.get('description'),600),thumbnailUrl,video:false};
}
const cache=new Map(),pending=new Map();
async function mediaPreview(url){
  const host=url.hostname.toLowerCase().replace(/^www\./,''),youtube=['youtube.com','m.youtube.com','youtu.be'].includes(host),spotify=host==='open.spotify.com';
  if(!youtube&&!spotify)return null;
  const endpoint=new URL(youtube?'https://www.youtube.com/oembed':'https://open.spotify.com/oembed');endpoint.searchParams.set('url',url.href);endpoint.searchParams.set('format','json');
  try{const response=await fetch(endpoint,{redirect:'error',signal:AbortSignal.timeout(3000)});if(!response.ok)return null;const data=await response.json();let thumbnailUrl='';if(data.thumbnail_url)try{thumbnailUrl=websiteUrl(data.thumbnail_url).href}catch{}return {url:url.href,service:youtube?'YouTube':'Spotify',title:String(data.title||url.hostname).slice(0,300),author:String(data.author_name||'').slice(0,200),description:'',thumbnailUrl,video:youtube};}catch{return null;}
}
// Fetch slots are shared fairly: one account has at most 4 fetches in flight and further requests from it wait their turn
// (up to 40), so a few slow URLs from one person can no longer deny previews to everyone.
const userSlots=new Map(),PER_USER=4,PER_USER_WAITING=40,TOTAL=100;
export async function takeSlot(userId){
  let slot=userSlots.get(userId);if(!slot){slot={active:0,waiting:[]};userSlots.set(userId,slot)}
  if(slot.active>=PER_USER){if(slot.waiting.length>=PER_USER_WAITING)throw new Error('Busy');await new Promise(resolve=>slot.waiting.push(resolve))}else slot.active++;
  return ()=>{const next=slot.waiting.shift();if(next)next();else if(--slot.active===0)userSlots.delete(userId)};
}
export async function websitePreview(value,userId=0){
  const url=websiteUrl(value);url.hash='';const key=url.href;
  const saved=cache.get(key);if(saved&&saved.expires>Date.now())return saved.value;
  if(pending.has(key))return pending.get(key);
  if(pending.size>=TOTAL)throw new Error('Busy');
  const release=await takeSlot(userId);
  try{
    const ready=cache.get(key);if(ready&&ready.expires>Date.now())return ready.value;
    if(pending.has(key))return await pending.get(key);
    if(pending.size>=TOTAL)throw new Error('Busy');
    return await runPreview(url,key);
  }finally{release()}
}
// Pictures from other sites are fetched here and passed on, so they can show without the site seeing who is looking.
const images=new Map(),imageJobs=new Map(),imageSlot=userId=>'image:'+userId,IMAGE_CACHE=64*1024*1024;let imageBytes=0;
const forgetImage=key=>{const saved=images.get(key);if(saved){imageBytes-=saved.value.body.length;images.delete(key)}};
export async function remoteImage(value,userId=0){
  const url=websiteUrl(value);url.hash='';const key=url.href;
  const cached=()=>{const saved=images.get(key);if(!saved)return null;if(saved.expires<=Date.now()){forgetImage(key);return null}images.delete(key);images.set(key,saved);return saved.value};
  const ready=cached();if(ready)return ready;
  if(imageJobs.has(key))return imageJobs.get(key);
  // Pictures have their own share of slots, so a page full of them does not hold up link previews.
  const release=await takeSlot(imageSlot(userId));
  try{
    const now=cached();if(now)return now;
    if(imageJobs.has(key))return await imageJobs.get(key);
    if(imageJobs.size>=24)throw new Error('Busy');
    const job=page(key,AbortSignal.timeout(10000),0,true).then(value=>{forgetImage(key);images.set(key,{value,expires:Date.now()+60*60*1000});imageBytes+=value.body.length;while(imageBytes>IMAGE_CACHE)forgetImage(images.keys().next().value);return value});
    imageJobs.set(key,job);try{return await job}finally{imageJobs.delete(key)}
  }finally{release()}
}
async function runPreview(url,key){
  const job=(async()=>{let result=await mediaPreview(url);if(!result)try{const response=await page(key,AbortSignal.timeout(7000));result=response.directImage?response:websiteMetadata(response.html,response.url);}catch{result={url:key,service:url.hostname.replace(/^www\./,''),title:url.hostname.replace(/^www\./,''),description:'',thumbnailUrl:'',video:false};}
    if(cache.size>=500)cache.delete(cache.keys().next().value);cache.set(key,{value:result,expires:Date.now()+15*60*1000});return result;})();
  pending.set(key,job);try{return await job}finally{pending.delete(key)}
}
