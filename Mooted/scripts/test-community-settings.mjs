// The overview page of the server settings.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {clientSource,openClient} from './source.mjs';

const source=clientSource();
for(const name of ['CommunityOverview','CommunityTemplates','CommunityPreferenceModal']){
 const start=source.indexOf(`function ${name}(`);assert.ok(start>=0,name);
 assert.ok(!source.slice(start,source.indexOf('\n}\n',start)).includes('user.entitlements'),'Community forms must not access an out-of-scope user');
}
const client=await openClient();
try{
 const {CommunityOverview}=await client.load('src/app/community-settings.jsx');
 const markup=renderToStaticMarkup(React.createElement(CommunityOverview,{detail:{community:{id:1,name:'Test community',description:'Test',settings:{}},channels:[],permissions:{}},save(){},reload(){}}));
 assert.ok(markup.includes('Description'));assert.ok(markup.includes('maxLength="300"'));assert.ok(markup.includes('Test community'));
 console.log('Community settings overview renders without a user object; related form scope checks passed.');
}finally{await client.close()}
