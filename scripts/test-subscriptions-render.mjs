import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {transformSync} from 'rolldown/utils';
const source=await fs.readFile('src/subscription-settings.jsx','utf8');
const code=transformSync('subscriptions.jsx',source.replace(/^import .*$/gm,'').replace('export function','function'),{jsx:{runtime:'classic'}}).code;
const scenarios=[null,{subscription:{status:'inactive'},entitlements:{active:false},credits:[]},{subscription:{endsAt:'2027-01-01T00:00:00Z',cancelAtEnd:0},entitlements:{active:true},credits:[{id:1,period:'month',startsAt:'2026-12-01T00:00:00Z',endsAt:'2027-01-01T00:00:00Z'}]},{subscription:{endsAt:'2027-01-01T00:00:00Z',cancelAtEnd:1},entitlements:{active:true},credits:[]}];
for(const data of scenarios){let index=0;const mock={...React,useState:initial=>[index++===0?data:initial,()=>{}],useCallback:callback=>callback};const Component=vm.runInNewContext(code+';SubscriptionSettings',{React:mock,useLiveEffect:()=>{},Date});const html=renderToStaticMarkup(React.createElement(Component,{onUser:()=>{}}));assert.ok(html.includes('Your membership'));if(!data)assert.ok(html.includes('Loading your membership'));else if(!data.entitlements.active)assert.ok(html.includes('Redeem a gift'));else if(data.subscription.cancelAtEnd){assert.ok(html.includes('Cancelled'));assert.ok(html.includes('Undo cancellation'));}else{assert.ok(html.includes('1 month saved up'));assert.ok(html.includes('Cancel'));}}
console.log('Subscription loading, inactive, active with credit, and cancelled views render.');

for(const periods of [['month','month'],['month','month','year']]){
 const data={subscription:{endsAt:'2028-01-01T00:00:00Z'},entitlements:{active:true},credits:periods.map((period,id)=>({id,period,startsAt:'2026-12-01T00:00:00Z',endsAt:'2028-01-01T00:00:00Z'}))};
 let index=0;const mock={...React,useState:initial=>[index++===0?data:initial,()=>{}],useCallback:callback=>callback};const Component=vm.runInNewContext(code+';SubscriptionSettings',{React:mock,useLiveEffect:()=>{},Date});const html=renderToStaticMarkup(React.createElement(Component,{onUser:()=>{}}));assert.ok(html.includes(periods.length===2?'2 months':'14 months'));
}
console.log('Monthly gifts add up; yearly gifts add 12 months.');
