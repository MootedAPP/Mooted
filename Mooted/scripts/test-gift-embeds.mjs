// Gift links in a message show the gift card.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {openClient} from './source.mjs';

const client=await openClient();
try{
 const {default:LinkPreviews}=await client.load('src/link-preview.jsx');
 const show=text=>renderToStaticMarkup(React.createElement(LinkPreviews,{text})),origin=location.origin;
 for(const token of ['bVI7QbJ2IcIFP1z_rZdrIIY0','a'.repeat(32)])for(const text of [`${origin}/gift/${token}`,`[Gift](${origin}/gift/${token})`,`${origin}/channels/@me?gift=${token}`])assert.match(show(text),/gift/i,text);
 assert.doesNotMatch(show('https://unknown.example/gift/'+'a'.repeat(32)),/gift/i,'A gift link of another site is not a gift');
 console.log('Old and new gift links embed correctly, including pasted Markdown and original query links.');
}finally{await client.close()}
