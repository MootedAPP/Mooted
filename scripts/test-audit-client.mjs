// Regression checks for the client-side audit fixes.
import fs from 'node:fs/promises';import vm from 'node:vm';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {transformSync} from 'rolldown/utils';
const load=async(file,names,context={})=>{const source=await fs.readFile(file,'utf8'),code=transformSync(file,source.replace(/^import .*$/gm,'').replace(/^export (default )?/gm,''),{jsx:{runtime:'classic'}}).code;return vm.runInNewContext(code+';({'+names.join(',')+'})',{React,URL,console,setTimeout,clearTimeout,...context})};

// opening an invite link never joins by itself; only an invite accepted on the card is joined by the app shell.
{
 const store=new Map(),requests=[],reviewed=[],opened=[];
 const sessionStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value)),removeItem:key=>store.delete(key)};
 const fetch=async(url,options={})=>{requests.push((options.method||'GET')+' '+url);return {ok:true,json:async()=>url.includes('/preview')?{community:{id:7,joined:false}}:{community:{id:7}}}};
 const hooks={...React,useRef:value=>({current:value}),useEffect:effect=>{effect()},useState:value=>[value,()=>{}]};
 const page=await load('src/invite-page.jsx',['rememberPendingInvite','usePendingInviteJoin','InviteAccept'],{React:hooks,sessionStorage,fetch,window:{dispatchEvent(){}},CustomEvent:class{}});
 page.rememberPendingInvite('abc123');
 page.usePendingInviteJoin(true,community=>opened.push(community.id),code=>reviewed.push(code));
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.deepEqual(reviewed,['abc123'],'a remembered invite goes back to the invite card');
 assert.ok(!requests.some(request=>request.startsWith('POST')),'a remembered invite is not joined without a click');
 store.set('mooted:accepted-invite','abc123');
 page.usePendingInviteJoin(true,community=>opened.push(community.id),code=>reviewed.push(code));
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.deepEqual(opened,[7],'an invite accepted on the card is opened');
 const html=renderToStaticMarkup(React.createElement(page.InviteAccept,{code:'abc123',preview:{community:{name:'Test'}},onJoined(){},Link:props=>React.createElement('a',props)}));
 assert.match(html,/<button[^>]*>Join community<\/button>/);
 const main=await fs.readFile('src/main.jsx','utf8'),finish=main.match(/const finish=\(\)=>\{if\(invite\)[^\n]*/)?.[0]||'';
 assert.match(finish,/if\(invite\)\{[^}]*setInviteSignedIn\(true\)[^}]*return\}/,'AuthPage shows the invite card instead of entering the app for a signed-in visitor');
 assert.doesNotMatch(finish,/rememberPendingInvite/,'AuthPage does not queue an automatic join');
}
console.log('Client audit fixes: invite links need an explicit Join click.');

// full CSP; uploaded PDFs framable by this origin only; HSTS covers subdomains.
{
 const {installSecurityHeaders}=await import('../src/production-security.js');
 let middleware;installSecurityHeaders({use:fn=>{middleware=fn}},true);
 const headers=path=>{const set={};middleware({path},{set:(name,value)=>typeof name==='string'?set[name]=value:Object.assign(set,name)},()=>{});return set};
 const page=headers('/channels/@me'),csp=page['Content-Security-Policy'];
 for(const directive of ["default-src 'self'","script-src 'self'","object-src 'none'","base-uri 'self'","frame-ancestors 'none'","form-action 'self'","connect-src 'self' wss://mooted.app","worker-src 'self'"])assert.ok(csp.split('; ').includes(directive),directive);
 assert.doesNotMatch(csp.match(/script-src[^;]*/)[0],/unsafe/);assert.equal(page['X-Frame-Options'],'DENY');
 assert.equal(page['Strict-Transport-Security'],'max-age=31536000; includeSubDomains');
 for(const path of ['/community-uploads/2770a8726a0f2cc95b4b499690d796da/doc.pdf','/uploads/abc.pdf']){const pdf=headers(path);assert.equal(pdf['X-Frame-Options'],'SAMEORIGIN',path);assert.equal(pdf['Content-Security-Policy'],"frame-ancestors 'self'",path)}
 for(const path of ['/community-uploads/x/image.png','/docs/file.pdf','/uploads/a/b/c.pdf'])assert.equal(headers(path)['X-Frame-Options'],'DENY',path);
 const index=await fs.readFile('index.html','utf8'),offline=await fs.readFile('public/offline.html','utf8');
 for(const html of [index,offline]){assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)(?! type="application\/ld\+json">)[^>]*>/i,'no inline scripts');assert.doesNotMatch(html,/\son[a-z]+\s*=/i,'no inline event handlers')}
}
console.log('Client audit fixes: full Content Security Policy, framable upload PDFs, HSTS includeSubDomains.');

// every sign-out path clears the on-device chat cache; a 401 from /api/me clears all of it.
{
 const {deviceChats}=await import('../src/device-chat-cache.js');
 deviceChats.set(1,'dm:1',{messages:[{id:1}]});deviceChats.set(2,'dm:2',{messages:[{id:2}]});
 await deviceChats.clearAll();assert.equal(deviceChats.peek(1,'dm:1'),null);assert.equal(deviceChats.peek(2,'dm:2'),null);
 deviceChats.set(3,'dm:3',{messages:[]});await deviceChats.clear(4);assert.ok(deviceChats.peek(3,'dm:3'),'clearing one account keeps the others');
 const read=file=>fs.readFile(file,'utf8');
 assert.match(await read('src/developer-account-menu.jsx'),/await deviceChats\.clear\(user\.id\);const response=await fetch\('\/api\/logout'/);
 assert.match(await read('src/restricted-account.jsx'),/await deviceChats\.clear\(user\.id\);await fetch\('\/api\/logout'/);
 assert.match(await read('src/account-switcher.jsx'),/if\(remove\)await deviceChats\.clear\(account\.id\)/);
 const main=await read('src/main.jsx');assert.match(main,/if \(r\.status === 401\) await deviceChats\.clearAll\(\);/);
 assert.equal((main.match(/fetch\(["']\/api\/logout["']/g)||[]).length,(main.match(/await deviceChats\.clear\(user\.id\);\s*(?:const response\s*=\s*)?await fetch\(["']\/api\/logout["']/g)||[]).length,'every app sign-out clears the cache first');
 assert.match(await read('src/device-chat-cache.js'),/void deviceChats\.purgeExpired\(\)/);
}
console.log('Client audit fixes: chat cache cleared on every sign-out path and purged of expired rows.');

// link channels go through the external-link warning and never get window.opener.
{
 const main=await fs.readFile('src/main.jsx','utf8'),guard=await fs.readFile('src/external-link-guard.jsx','utf8');
 assert.doesNotMatch(main,/window\.open\(channel\.linkUrl/);assert.equal((main.match(/openExternalLink\(channel\.linkUrl\)/g)||[]).length,2);
 assert.match(guard,/addEventListener\('mooted-open-external-link'/);
 for(const file of ['src/main.jsx','src/external-link-guard.jsx','src/dm.jsx','src/link-preview.jsx'])for(const call of (await fs.readFile(file,'utf8')).match(/window\.open\([^;]*?\)/g)||[])assert.match(call,/noopener/,file+': '+call);
}
console.log('Client audit fixes: link channels use the external-link warning with noopener.');

// pictures from unknown hosts load through Mooted's own image route, and videos wait for a click.
{
 const {createServer}=await import('vite');globalThis.location??={href:'http://127.0.0.1:5173/channels/@me',origin:'http://127.0.0.1:5173',hostname:'127.0.0.1'};
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
 try{
  const {ChatMedia}=await server.ssrLoadModule('/src/chat-video.jsx'),{knownGifHost}=await server.ssrLoadModule('/src/gif-message.js');
  const render=src=>renderToStaticMarkup(React.createElement(ChatMedia,{src,className:'community-message-image'}));
  for(const src of ['https://tracker.example/pixel.gif','http://media.klipy.com/a.gif','https://klipy.com.evil.example/a.gif']){const html=render(src);assert.ok(html.includes('/api/image-proxy?url='+encodeURIComponent(src)),src);assert.ok(!html.includes('"'+src),src+' is never requested directly')}
  {const html=render('https://tracker.example/clip.mp4');assert.match(html,/Show image from/);assert.doesNotMatch(html,/<video/)}
  for(const src of ['https://media.klipy.com/a.gif','https://media1.giphy.com/media/x/giphy.gif','/community-uploads/abc/photo.png']){const html=render(src);assert.doesNotMatch(html,/Show image from/,src);assert.ok(html.includes(src),src)}
  assert.equal(knownGifHost('https://i.imgur.com/a.gif'),true);assert.equal(knownGifHost('https://evil.example/tenor.com.gif'),false);
 }finally{await server.close()}
 const preview=await fs.readFile('src/link-preview.jsx','utf8');
 assert.equal((preview.match(/<OffsiteImageGate src=\{preview\.thumbnailUrl\}/g)||[]).length,2,'both link-preview thumbnails are gated');
 assert.doesNotMatch(preview,/<img src=\{preview\.thumbnailUrl\}/,'link-preview thumbnails never load straight from the site');
}
console.log('Client audit fixes: off-site pictures go through Mooted and off-site videos are click-to-load.');

// a profile's accentColor reaches a style only as #rrggbb.
{
 const {safeHex}=await import('../src/safe-colour.js');
 assert.equal(safeHex('#A1b2C3','#000000'),'#A1b2C3');
 for(const value of ['url("https://tracker.example/x.gif") center/cover','#fff','red','#12345g',' #123456','#123456;background:url(x)',null,undefined,{}])assert.equal(safeHex(value,'#625bea'),'#625bea',String(value));
 for(const file of ['src/main.jsx','src/dm.jsx','src/mobile-navigation.jsx','src/dm-profile-panel.jsx','src/webhook-profile.jsx','src/staff-reports.jsx']){
  const source=await fs.readFile(file,'utf8');
  assert.doesNotMatch(source.replace(/safeHex\([^)]*\)/g,''),/accentColor\s*\|\|\s*["']#/,file+' uses accentColor in a style without safeHex');
 }
}
console.log('Client audit fixes: accent colours are #rrggbb only.');

// bot modals name the app that sent them.
{
 const source=await fs.readFile('src/bot-modal.jsx','utf8');
 assert.match(source,/\{open\.app&&<p>From \{open\.app\}<\/p>\}/);
 assert.match(await fs.readFile('src/bot-interactions.js','utf8'),/type:'interaction-modal',interactionId:row\.id,modal,app:userRow\(req\.bot\.user_id\)\?\.displayName/);
}
console.log('Client audit fixes: bot modals name the app.');
