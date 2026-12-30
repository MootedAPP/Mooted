// The settings window: every page renders with the navigation around it.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {openClient} from './source.mjs';

const client=await openClient();
try{
 const {FullSettingsModal}=await client.load('src/app/settings.jsx');
 const user={id:1,email:'test@example.com',displayName:'Morgan',username:'morgan',pronouns:'He/Him',localTimeOffset:60,settings:{aboutMe:'Hihi',accentColor:'#625bea'},badges:[],entitlements:{active:true},subscription:{},createdAt:'2026-10-01'};
 // The profile page opens on top of the app (a portal), which a string render cannot show.
 for(const tab of ['privacy','appearance','account','language','standing']){
  const html=renderToStaticMarkup(React.createElement(FullSettingsModal,{user,tab,setTab(){},onClose(){},onSave(){},onUser(){}}));
  for(const text of ['settings-mooted','Search settings','settings-navigation-scroll','settings-content'])assert.ok(html.includes(text),`${tab} shows ${text}`);
  if(tab==='account')assert.ok(html.includes('Morgan'));
  if(tab==='language')for(const text of ['Time','12-hour','24-hour'])assert.ok(html.includes(text),text);
 }
 console.log('Settings pages render with existing navigation and controls.');
}finally{await client.close()}
