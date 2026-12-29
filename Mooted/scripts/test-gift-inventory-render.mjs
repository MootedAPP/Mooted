import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {transformSync} from 'rolldown/utils';
import {Gift,Copy,Check,Link2} from 'lucide-react';
const source=await fs.readFile('src/gift-inventory.jsx','utf8');
const code=transformSync('inventory.jsx',source.replace(/^import .*$/gm,'').replace('export function','function'),{jsx:{runtime:'classic'}}).code;
const Component=vm.runInNewContext(code+';GiftInventory',{React,Gift,Copy,Check,Link2,useLiveEffect:()=>{},URLSearchParams,location:{search:'',origin:'http://localhost:5173'},sessionStorage:{getItem:()=>null}});
const render=(staff,staffPage)=>renderToStaticMarkup(React.createElement(Component,{user:{isStaff:staff,badges:staff?['staff']:[]},staffPage,onUser:()=>{}}));
for(const staff of [false,true]){const html=render(staff,false);assert.ok(html.includes('Your gift links'));assert.ok(html.includes('No gift links yet'));assert.ok(html.includes('Redeem a gift'));assert.ok(!html.includes('Generate link'));}
const staff=render(true,true);assert.ok(staff.includes('Generate link'));assert.ok(!staff.includes('Redeem a gift'));assert.ok(staff.includes('>None<'));
assert.ok(render(false,true).includes('Staff access required'));
console.log('Empty gift links, separate staff activation, and staff-only access render correctly.');
