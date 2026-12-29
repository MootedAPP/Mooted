// A busy chat must keep up: messages are never dropped while one is loading, and a new one only redraws itself.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createLiveChatLoads} from '../src/live-chat-loads.js';
import {withChannelRead} from '../src/channel-pings.js';
import {channelNamesKey} from '../src/channel-names.js';
import {createApiLimiter,installApiIngressLimits} from '../src/api-protection.js';

// Messages every 5 ms on a connection that takes 20 ms: they still arrive during the rush, and the last one is seen.
{let newest=0;const shown=[];const live=createLiveChatLoads({isOpen:()=>true,load:async()=>{const seen=newest;await new Promise(r=>setTimeout(r,20));shown.push(seen);return {}}});
 let last;for(let i=1;i<=30;i++){newest=i;last=live(7);await new Promise(r=>setTimeout(r,5))}const during=shown.length;await last;
 assert.ok(during>=3,'nothing appeared during a busy chat: '+during);assert.equal(shown.at(-1),30);assert.ok(shown.length<20,'loads are joined together')}
// A refused or lost load is tried again, but not for a channel somebody has left.
{let tries=0;const live=createLiveChatLoads({isOpen:()=>true,wait:async()=>{},load:async()=>{if(++tries===1)throw Error('offline');return tries<3?undefined:{ok:1}}});await live(1);assert.equal(tries,3)}
{let tries=0,open=true;const live=createLiveChatLoads({isOpen:()=>open,wait:async()=>{open=false},load:async()=>{tries++}});await live(1);assert.equal(tries,1)}

const detail={channels:[{id:1,name:'a',mentionCount:0,unreadCount:0},{id:2,name:'b',unreadCount:3}]};
assert.equal(withChannelRead(detail,1),detail);assert.equal(withChannelRead(detail,2).channels[1].unreadCount,0);
assert.equal(channelNamesKey(detail.channels),channelNamesKey(withChannelRead(detail,2).channels));
assert.notEqual(channelNamesKey(detail.channels),channelNamesKey([{id:1,name:'renamed'},detail.channels[1]]));

// Everybody signed in has an allowance of their own, even when a proxy gives them all one address.
{const chain=[],app={use:(_path,...handlers)=>chain.push(...handlers)};installApiIngressLimits(app,{accountOf:req=>req.account});
 const ask=account=>{let status=200;const req={ip:'162.158.1.1',path:'/x',method:'GET',account},res={status(s){status=s;return this},set(){return this},json(){return this}};let i=0;const next=()=>chain[i++]?.(req,res,next);next();return status};
 for(let i=0;i<900;i++)assert.equal(ask(1),200);assert.equal(ask(1),429);assert.equal(ask(2),200);
 for(let i=0;i<900;i++)ask(null);assert.equal(ask(null),429)}
assert.ok(createApiLimiter);

// A rule like ".card:has(.x)>button" makes the browser check every button in the chat again for each new message.
const slow=[/community-channel-row[^\s,{]*:has\(>\s*button\.active\)/,/:has\(\.mooted-gif-browser\)\s*>/,/\.event-radio:has\(input:checked\)>svg/,/row-people\)>button:first-child|channel-members\)>button:first-child/];
const src=new URL('../src/',import.meta.url);
for(const file of readdirSync(src).filter(name=>name.endsWith('.css'))){const css=readFileSync(new URL(file,src),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');for(const rule of slow)assert.ok(!rule.test(css),file+" "+rule)}
console.log('A busy chat keeps up');
process.exit(0);
