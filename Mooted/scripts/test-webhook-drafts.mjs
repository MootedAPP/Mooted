// The webhook sender's drafts: what gets sent, and reading JSON, share links and Discohook links back in.
import assert from 'node:assert/strict';
import {emptyMessage,prepareMessage,readImport,readMessage,encodeShare,messageIdFrom} from '../src/webhook-drafts.js';
const link=(label='Open',url='https://example.com/')=>({type:2,style:5,label,url,custom_id:'',disabled:false,open:true});
const row=(...components)=>({type:1,components});
let made=prepareMessage(emptyMessage({content:' Hi ',username:' Desk ',avatarUrl:'https://example.com/a.png',components:[row(link())]}));
assert.equal(made.error,'');assert.deepEqual(made.payload,{content:'Hi',embeds:[],components:[row({type:2,style:5,label:'Open',url:'https://example.com/'})],username:'Desk',avatar_url:'https://example.com/a.png'});
for(const bad of [{},{content:'x'.repeat(2001)},{content:'x',avatarUrl:'http://example.com/a.png'},{components:[row(link())]},{content:'x',components:[row(link('',''))]},{content:'x',components:[row(link('A','javascript:alert(1)'))]}])assert.ok(prepareMessage(emptyMessage(bad)).error);
const press={type:2,style:1,label:'Join',custom_id:'join'};
assert.ok(prepareMessage(emptyMessage({content:'x',components:[row(press)]}),false).error);assert.equal(prepareMessage(emptyMessage({content:'x',components:[row(press)]}),true).error,'');
assert.match(prepareMessage(emptyMessage({content:'x',components:[row(press,press)]}),true).error,/own/);
// A button that sends a message, which has a button of its own.
const inner=emptyMessage({content:'Deeper',components:[row(link())]}),sends={type:2,style:2,label:'More',press:{reply:true,ephemeral:false,message:inner}};
const pressing=prepareMessage(emptyMessage({content:'x',components:[row(sends,{...sends,style:4})]}));assert.equal(pressing.error,'');
assert.deepEqual(pressing.payload.components[0].components[0],{type:2,style:2,label:'More',on_press:{reply:true,ephemeral:false,message:{content:'Deeper',embeds:[],components:[row({type:2,style:5,label:'Open',url:'https://example.com/'})]}}});
assert.deepEqual(prepareMessage(readImport(JSON.stringify(pressing.payload))[0]).payload,pressing.payload);
assert.match(prepareMessage(emptyMessage({content:'x',components:[row({...sends,press:{message:emptyMessage()}})]})).error,/The message it sends/);
assert.deepEqual(prepareMessage(emptyMessage({content:'x',components:[row({...sends,style:5,url:'https://example.com/'})]})).payload.components[0].components[0],{type:2,style:5,label:'More',url:'https://example.com/'});
// A share link gives back the same messages, in this page's form and in Discohook's.
const second=prepareMessage(emptyMessage({content:'Two ✅',embeds:[{title:'T',color:5}]})).payload,data=encodeShare([made.payload,second]);
for(const address of ['https://mooted.app/webhooks#data='+data,'https://discohook.app/?data='+data]){const back=readImport(address);assert.equal(back.length,2);assert.deepEqual(back.map(item=>prepareMessage(item).payload),[made.payload,second])}
// Discord exports use null for empty values and its own emoji codes.
const discord=readImport(JSON.stringify({content:'Hey <:wave:736648398081622016>',embeds:[{title:'A',color:null}],components:null,username:null}))[0];assert.equal(discord.content,'Hey :wave:');assert.equal(discord.embeds[0].title,'A');assert.deepEqual(discord.components,[]);
for(const bad of ['','{','[]','"x"','https://discohook.app/?share=abc','https://discohook.app/?data=%%%',JSON.stringify({components:[{type:17,components:[]}]}),JSON.stringify(Array.from({length:11},()=>({content:'x'})))])assert.throws(()=>readImport(bad));
assert.throws(()=>readMessage({content:5}));
assert.equal(messageIdFrom('https://mooted.app/channels/11069004688884/12665082976778#message-204'),'204');assert.equal(messageIdFrom(' 204 '),'204');assert.equal(messageIdFrom('nope'),'');
console.log('Webhook drafts, share links and imports work.');
