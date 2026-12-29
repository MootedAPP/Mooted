import {createServer} from 'vite';
import fs from 'node:fs/promises';import vm from 'node:vm';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {transformSync} from 'rolldown/utils';import {composerFormatParts} from '../src/composer-formatting.js';
const examples=[['**bold**','bold'],['***both***','bolditalic'],['__under__','underline'],['~~gone~~','strike'],['*italic*','italic'],['||secret||','spoiler'],['`code`','code'],['```js\nconst x=1\n```','codeblock'],['# Heading','heading1'],['## Heading','heading2'],['### Heading','heading3'],['-# Small','subtext'],['> quote','quote'],['>>> quote','quote'],['- bullet','list'],['  1. ordered','list'],['[Mooted](https://mooted.app)','link'],['\\*literal','escape'],['@everyone','mention'],['@here','mention']];
assert.ok(!composerFormatParts('me@everyone @everyones').some(part=>part.kind));assert.deepEqual(composerFormatParts('hi @everyone!').map(part=>part.kind),[undefined,'mention',undefined]);
for(const [raw,kind] of examples){const parts=composerFormatParts(raw);assert.equal(parts.map(part=>part.text).join(''),raw);assert.equal(parts[0].kind,kind,raw)}
// Empty headings must return to normal-sized text after deleting their content.
for(const raw of ['# ','## ','### ','#    '])assert.ok(!composerFormatParts(raw).some(part=>part.kind?.startsWith('heading')),raw);
const multiline=composerFormatParts('# Word\nnext');
assert.equal(multiline[0].kind,'heading1');
assert.equal(multiline[0].text,'# Word');
assert.equal(multiline.slice(1).map(part=>part.text).join(''),'\nnext');
for(const raw of ['# Word <#12345678901> suffix','Text <#12345678901> suffix'])assert.equal(composerFormatParts(raw).map(part=>part.text).join(''),raw);
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const {default:Markdown}=await server.ssrLoadModule('/src/message-markdown.jsx');await server.close();
const html=renderToStaticMarkup(React.createElement(Markdown,{text:'__***combined***__\n# Heading\n-# Small\n- item\n  - nested\n1. numbered\n> quote\n```js\n**literal**\n```\n||secret||\n[Mooted](https://mooted.app)\n\\*plain\\*'}));
for(const snippet of ['<u><strong><em>combined</em></strong></u>','md-heading-1','md-subtext','md-list-item','md-blockquote','md-code-block','**literal**','md-spoiler','href="https://mooted.app"','*plain*'])assert.ok(html.includes(snippet),snippet);
assert.ok(!html.includes('<em>plain</em>'));
const controls=(await fs.readFile('src/composer-controls.jsx','utf8')).replace(/^import .*$/gm,'').replaceAll('export function','function').replace('export const','const');const compiled=transformSync('controls.jsx',controls,{jsx:{runtime:'classic'}}).code;const frames=[];const resize=vm.runInNewContext(compiled+';resizeComposerTextarea',{React,requestAnimationFrame:callback=>(frames.push(callback),frames.length),getComputedStyle:()=>({lineHeight:'24px',paddingTop:'8px',paddingBottom:'8px',borderTopWidth:'0px',borderBottomWidth:'0px',boxSizing:'border-box'})});
for(const [lines,height,overflow] of [[1,40,'hidden'],[10,256,'hidden'],[15,256,'auto']]){const element={isConnected:true,style:{},scrollHeight:lines*24+16};resize(element);resize(element);assert.equal(frames.length,1);frames.shift()();assert.equal(element.style.height,`${height}px`);assert.equal(element.style.overflowY,overflow)}
console.log('Live formatting, sent Markdown, escaped characters and one/ten/fifteen-line composer sizing pass.');
