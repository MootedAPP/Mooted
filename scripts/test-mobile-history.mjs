// The phone's Back button: the list is the bottom step, one open screen sits above it, and nothing piles up.
import assert from 'node:assert/strict';
import {createMobileHistory,ownBack} from '../src/mobile-history.js';
const entries=[{state:null}];let at=0,listener;
const later=()=>new Promise(resolve=>setTimeout(resolve,5));
const go=step=>setTimeout(()=>{if(entries[at+step]){at+=step;listener({state:entries[at].state})}else left=true});
let left=false,screen={page:'home',drawer:true};
const win={location:{href:'/'},navigator:{},history:{get state(){return entries[at].state},pushState(state){entries.splice(++at);entries.push({state})},replaceState(state){entries[at]={state}},back(){go(-1)}},addEventListener(_,fn){listener=fn},removeEventListener(){}};
const steps=createMobileHistory(win,{screen:()=>screen,restore:next=>{screen=next;steps.sync()}});
const show=async(page,drawer)=>{screen={page,drawer};steps.sync();await later()};
steps.sync();
for(let i=0;i<4;i++){await show('home',false);assert.equal(at,1);await show('home',true);assert.equal(at,0);assert.equal(ownBack.pending,false)}
assert.equal(entries.length,2,'opening and closing chats does not pile up steps');
await show('home',false);await show('you',false);assert.equal(at,1,'switching screens stays on one step');
go(-1);await later();assert.deepEqual([screen.page,screen.drawer,at],['home',true,0]);
go(-1);await later();assert.equal(left,true,'Back on the list leaves instead of opening a chat');assert.equal(screen.drawer,true);
await show('home',false);screen={page:'home',drawer:true};steps.sync();screen={page:'home',drawer:false};steps.sync();await later();
assert.deepEqual([screen.drawer,at],[false,1],'a chat opened while stepping back stays open');
win.history.pushState({...win.history.state,mootedMobileSettings:'x'});await show('home',true);assert.equal(at,2);go(-1);await later();await later();
assert.deepEqual([screen.drawer,at],[true,0],'a change made under settings is caught up afterwards');
steps.stop();console.log('Phone Back button checks passed');
