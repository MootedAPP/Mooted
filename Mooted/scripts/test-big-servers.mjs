// A server with thousands of members must stay quick: people going on and offline may not re-download anything,
// and the member list may only draw what is on screen.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {patchPresence,presenceBatch,knowsAnyone} from '../src/live-presence.js';
import {formatNumber} from '../src/numbers.js';
import {visibleRows,OFFLINE_MEMBERS_LIMIT} from '../src/row-window.js';

const people=[{id:1,online:false,status:'idle'},{id:2,online:true,mobile:false,status:'online'}];
const next=patchPresence(people,new Map([['1',{online:true,mobile:true,status:'dnd'}]]));
assert.deepEqual(next[0],{id:1,online:true,mobile:true,status:'dnd'});assert.equal(next[1],people[1]);
assert.equal(patchPresence(people,new Map([['2',{online:true,mobile:false}]])),people);
assert.equal(patchPresence(people,new Map([['9',{online:true}]])),people);
assert.equal(patchPresence(people,new Map([['2',{online:false}]]))[1].online,false);

let run,applied=[];const batch=presenceBatch(changes=>applied.push(changes),5,{later:task=>{run=task;return 1},cancel:()=>{run=null}});
for(let id=0;id<300;id++)batch.add({userId:id,online:true});batch.add({userId:7,online:false});batch.add({});run();
assert.equal(applied.length,1);assert.equal(applied[0].size,300);assert.equal(applied[0].get('7').online,false);
batch.add({userId:1,online:true});batch.stop();assert.equal(run,null);assert.equal(applied.length,1);
assert.equal(knowsAnyone([{id:50,userId:3}],new Map([['3',{}]])),true);assert.equal(knowsAnyone([{id:3}],new Map([['4',{}]])),false);

const window=offset=>visibleRows({offset,view:800,rowHeight:45,total:5000});
for(const offset of [-300,0,1,5000,100000,224200,400000]){const [start,end]=window(offset);assert.ok(start>=0&&end<=5000&&end-start<=100,`${offset}: ${start}-${end}`)}
for(const offset of [0,5000,100000]){const [start,end]=window(offset);assert.ok(start*45<=offset&&end*45>=offset+800)}
assert.deepEqual(visibleRows({offset:0,view:800,rowHeight:45,total:0}),[0,0]);
// The first 50 to begin with, then the next 50 on the way down.
assert.deepEqual(window(0),[0,50]);assert.deepEqual(window(30*45),[0,100]);assert.deepEqual(window(65*45),[50,100]);

const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');
const handler=main.slice(main.indexOf('if (message.type === "presence-updated") {'),main.indexOf('if (message.type === "profile-updated") {'));
assert.match(handler,/presence\.add\(message\)/);assert.doesNotMatch(handler,/loadCommunity\(|loadCommunities\(|loadDms\(|loadFriends\(/);
assert.match(main,/<MemberRows /);assert.match(main,/<GrowingGroups /);
// Offline members are left out from 250 members, and a save cannot bring them back.
assert.equal(OFFLINE_MEMBERS_LIMIT,250);
const server=readFileSync(new URL('../server.js',import.meta.url),'utf8');
assert.match(server,/if\(locked\)visible\.hideOfflineMembers=true/);
assert.match(server,/sent\('hideOfflineMembers'\)&&!offlineMembersLocked\(community\.id\)/);
assert.deepEqual([1100,15000,130000,999,null].map(formatNumber),['1,100','15,000','130,000','999','0']);
console.log('Big servers stay quick');
