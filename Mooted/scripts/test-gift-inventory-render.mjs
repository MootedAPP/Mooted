// The gift pages: your own links, and the staff page that makes them.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {openClient} from './source.mjs';

const client=await openClient();
try{
 const {GiftInventory}=await client.load('src/gift-inventory.jsx');
 const render=(user,staffPage)=>renderToStaticMarkup(React.createElement(GiftInventory,{user,staffPage,onUser(){}}));
 for(const staffAccess of [false,true]){const html=render({staffAccess},false);for(const text of ['Your gift links','No gift links yet','Redeem a gift'])assert.ok(html.includes(text),text);assert.ok(!html.includes('Create Plus gifts'))}
 const staff=render({staffAccess:true},true);assert.ok(staff.includes('Create Plus gifts'));assert.ok(!staff.includes('Redeem a gift'));
 assert.ok(render({staffAccess:false},true).includes('Staff access required'));
 assert.ok(render({staffAccess:false,badges:['staff']},true).includes('Staff access required'),'The staff badge is only a picture');
 console.log('Empty gift links, separate staff activation, and staff-only access render correctly.');
}finally{await client.close()}
