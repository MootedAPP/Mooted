import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {helpCategories,helpArticles,searchHelp} from '../src/help-content.js';
assert.equal(helpCategories.length,8);assert.equal(helpArticles.length,24);assert.equal(new Set(helpArticles.map(a=>a.id)).size,24);
for(const category of helpCategories){assert.equal(category.articles.length,3);assert.ok(helpArticles.some(a=>a.category===category.id))}
for(const query of ['password','microphone','badges','blocked','subscription','timestamp'])assert.ok(searchHelp(query).length,query);
assert.equal(searchHelp('nonexistent-example-query').length,0);
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{const {HelpCentre}=await server.ssrLoadModule('/src/help-centre.jsx');const Link=({children,...props})=>React.createElement('a',props,children);const html=renderToStaticMarkup(React.createElement(HelpCentre,{Link}));assert.ok(html.includes('Search the help centre'));for(const c of helpCategories)assert.ok(html.includes(c.name.replaceAll('&','&amp;')),c.name);assert.ok(html.includes('mh-categories'));console.log('Help categories, 24 guides, search and page rendering checks passed.')}finally{await server.close()}
