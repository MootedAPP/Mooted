import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{const {DownloadPage}=await server.ssrLoadModule('/src/download-page.jsx');const Link=({children,...props})=>React.createElement('a',props,children);const html=renderToStaticMarkup(React.createElement(DownloadPage,{Link}));for(const section of ['desktop','mobile','browser'])assert.ok(html.includes(`id="${section}"`));for(const name of ['Windows','macOS','Linux'])assert.ok(html.includes(name));assert.ok(html.includes('Native installers are not published yet'));assert.ok(html.includes('href="/login"'));for(const match of html.matchAll(/src="(\/[^"]+)"/g))assert.ok(fs.existsSync('public'+match[1]),match[1]);assert.ok(!/href="[^\"]+\.(exe|dmg|deb|apk)"/.test(html));console.log('Download sections, platform availability, browser links and screenshot checks passed.')}finally{await server.close()}
