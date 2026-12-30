// Your own card, opened from the bar at the bottom left.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {openClient,renderWith} from './source.mjs';

const client=await openClient();
try{
 const {BottomAccountPanel}=await client.load('src/app/account-panel.jsx');
 const user={id:1,publicId:'1234',username:'morgan',displayName:'Morgan',pronouns:'He/Him',status:'online',settings:{aboutMe:'Hihi',accentColor:'#625bea'},badges:[],entitlements:{}};
 const render=()=>renderToStaticMarkup(React.createElement(BottomAccountPanel,{user,openSettings(){},onUser(){}}));
 const closed=render(),open=renderWith(React,render,'BottomAccountPanel',{open:true});
 assert.ok(closed.includes('Morgan')&&!closed.includes('Edit profile'),'The card starts closed');
 for(const text of ['moot-pronouns','He/Him','Switch accounts','Copy user ID','Edit profile','Hihi'])assert.ok(open.includes(text),text);
 assert.ok(!open.includes('ABOUT ME'));
 console.log('Account popout renders identity, pronouns and functional action controls.');
}finally{await client.close()}
