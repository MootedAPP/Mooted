import assert from 'node:assert/strict';
import {publicAddress,websiteUrl,websiteMetadata,imagePreview,takeSlot,remoteImage} from './website-preview.mjs';

for(const address of ['127.0.0.1','10.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','100.64.0.1','::1','::ffff:127.0.0.1','fc00::1'])assert.equal(publicAddress(address),false,address);
assert.equal(publicAddress('1.1.1.1'),true);
for(const url of ['http://localhost','http://127.1','http://2130706433','http://[::1]','https://user:pass@example.com','file:///etc/passwd','http://example.com:8080'])assert.throws(()=>websiteUrl(url),undefined,url);
const metadata=websiteMetadata(`<title>Fallback</title><meta content='A &quot;great&quot; page' property='og:title'><meta name="description" content="Find news &amp; updates"><meta property="og:image" content="/image.png"><meta property="og:site_name" content="Example">`,'https://example.com/news');
assert.equal(metadata.title,'A "great" page');
assert.equal(metadata.description,'Find news & updates');
assert.equal(metadata.thumbnailUrl,'https://example.com/image.png');
assert.equal(metadata.service,'Example');
assert.equal(websiteMetadata('<title>Plain website</title>','https://example.com/').thumbnailUrl,'');
assert.equal(websiteMetadata('<meta property="og:image" content="http://127.0.0.1/private">','https://example.com/').thumbnailUrl,'');
for(const type of ['image/png','image/jpeg','image/gif','image/webp','image/avif; charset=binary']){
 const image=imagePreview('https://i.postimg.cc/example/image.png',type);
 assert.equal(image.directImage,true);assert.equal(image.thumbnailUrl,'https://i.postimg.cc/example/image.png');
}
assert.equal(imagePreview('https://example.com/image.svg','image/svg+xml'),null);
assert.equal(imagePreview('https://example.com/page','text/html'),null);
assert.throws(()=>imagePreview('http://127.0.0.1/private.png','image/png'));
// Fetched pages are hostile input parsed on the server's only thread: the largest accepted page (700,000 bytes) must
// parse quickly whatever it contains. These shapes took minutes with the previous regular expressions.
const largest=700000,parseTime=html=>{const start=performance.now();websiteMetadata(html,'https://example.com/');return performance.now()-start};
for(const [name,html] of [
  ['one tag holding a very long word','<meta '+'a'.repeat(largest-7)+'>'],
  ['meta tags that are never closed','<meta '.repeat(Math.floor(largest/6))],
  ['titles that are never closed','<title>'.repeat(Math.floor(largest/7))],
  ['attributes with empty values','<meta '+'a= '.repeat(Math.floor((largest-7)/3))+'>'],
  ['unterminated quotes','<meta '+'a=" b=\' '.repeat(Math.floor((largest-7)/8))+'>'],
  ['a very long quoted value','<meta property="og:title" content="'+'&amp;'.repeat(Math.floor((largest-40)/5))+'">'],
])assert.ok(parseTime(html)<1000,`Parsing stays fast for ${name}`);
assert.equal(websiteMetadata('<TITLE lang="en">Upper  Case\n Title</TITLE><META NAME=description CONTENT=unquoted>','https://example.com/').title,'Upper Case Title');
assert.equal(websiteMetadata('<meta name=description content=unquoted><metadata name="og:title" content="not meta">','https://example.com/').description,'unquoted');
assert.equal(websiteMetadata('<meta __proto__="x" constructor="y" property="og:title" content="Safe">','https://example.com/').title,'Safe');
assert.equal(websiteMetadata('<title>no closing tag','https://example.com/').title,'example.com');
// 6to4, Teredo (also written as 2001::), ORCHID and documentation ranges embed or stand for non-public addresses.
for(const address of ['2002:c0a8:101::1','2001::1','2001:0:4136:e378:8000:63bf:3fff:fdd2','2001:db8::1','2001:10::1','2001:2f::5','fe80::1','64:ff9b::7f00:1','4000::1'])assert.equal(publicAddress(address),false,address);
for(const address of ['2606:4700::1111','2001:4860:4860::8888','2a00:1450:4001:80b::200e','2001:470::1'])assert.equal(publicAddress(address),true,address);
// One account gets 4 fetch slots; its further requests wait instead of filling the shared queue.
{const held=[];for(let i=0;i<4;i++)held.push(await takeSlot(7));let fifth=false;const waiting=takeSlot(7).then(release=>{fifth=true;return release});
 const other=await takeSlot(8);await new Promise(resolve=>setTimeout(resolve,10));assert.equal(fifth,false,'the fifth request waits');other();
 held.shift()();(await waiting)();assert.equal(fifth,true,'a freed slot goes to the waiting request');for(const release of held)release();
 const flood=[];for(let i=0;i<4;i++)flood.push(await takeSlot(9));const queued=Array.from({length:40},()=>takeSlot(9));await assert.rejects(takeSlot(9),/Busy/);
 for(const release of flood)release();for(const promise of queued)(await promise)();}
for(const url of ['http://127.0.0.1/a.png','http://localhost/a.png','http://169.254.169.254/latest','file:///etc/passwd','http://[::1]/a.png','not a url'])await assert.rejects(remoteImage(url,1),undefined,url);
console.log('Website preview parsing and private-network checks passed.');
