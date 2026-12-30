import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {openClient} from './source.mjs';import {pageData,legalPages} from '../src/page-content/index.js';
const client=await openClient(),{PublicSection:Component}=await client.load('src/public-sections.jsx');await client.close();
const icon=()=>React.createElement('svg');
const Link=({href,children,...props})=>React.createElement('a',{href,...props},children);
const entries=[...Object.entries(pageData),...Object.entries(legalPages).map(([key,value])=>['/'+key,value])];
const render=(path,data)=>renderToStaticMarkup(React.createElement(Component,{path,data,Link,Logo:icon,Footer:()=>null,legal:path==='/terms'||path==='/privacy'}));
for(const [path,data]of entries){
 const html=render(path,data);
 assert.ok(html.includes('ps-hero'),path);assert.ok(html.includes('Explore Mooted'),path);assert.ok(!html.includes('Article coming soon'),path);
 for(const [title] of data.sections||[])assert.ok(html.includes(title.replaceAll('&','&amp;')),path+' '+title);
 assert.ok(!/github\.com|bsky\.app|bluesky/i.test(html),path+' must not link to GitHub or Bluesky');
 for(const email of html.match(/[a-z0-9._%+-]+@mooted\.app/gi)||[])assert.ok(['contact@mooted.app','legal@mooted.app','privacy@mooted.app'].includes(email.toLowerCase()),path+' uses unexpected address '+email);
 for(const href of [...html.matchAll(/href="([^"]*)"/g)].map(m=>m[1]))assert.ok(href&&!['soon','#','print'].includes(href),path+' has a dead link: '+href);
 if(data.legal||path==='/terms'||path==='/privacy'){assert.ok(html.includes('Last updated'),path+' shows a last updated date');assert.ok(html.includes('Plain-language document'),path+' shows the plain-language note')}
}
assert.ok(render('/terms',legalPages.terms).includes('class="ps-placeholder"'),'Legal placeholders are visibly marked');
assert.ok(!pageData['/careers'],'The careers page is gone');
console.log(`All ${entries.length} public subsections render with navigation, section content, real links and placeholder buttons.`);
