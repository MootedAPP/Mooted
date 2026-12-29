// Builds public/docs, openapi.json and llms(-full).txt from scripts/api-reference.mjs.
// Before writing anything it checks that the reference matches the routes the server actually registers,
// so an endpoint cannot be added, removed or renamed without updating the docs.
import fs from 'node:fs';
import {ENDPOINTS,routeKey} from './api-reference.mjs';
import {publishPublicDocs} from './public-api-docs.mjs';

// Public token-authenticated routes. Session-only routes (developer portal CRUD, OAuth consent, grants) are not part of the public API.
const SOURCES=[
 {file:'src/bot-api.js',match:/^\/api\/v1(\/|$)/},
 {file:'src/bot-management.js',match:/^\/api\/v1\//},
 {file:'src/bot-webhooks.js',match:/^\/api\/v1\//},
 {file:'src/bot-moderation.js',match:/^\/api\/v1\//},
 {file:'src/bot-commands.js',match:/^\/api\/v1\//},
 {file:'src/bot-intents.js',match:/^\/api\/v1\//},
 {file:'src/bot-interactions.js',match:/^\/api\/v1\//},
 {file:'src/bot-lookups.js',match:/^\/api\/v1\//},
 {file:'src/bot-extras.js',match:/^\/api\/v1\//},
 {file:'src/bot-channel-permissions.js',match:/^\/api\/v1\//},
 {file:'src/oauth-api.js',match:/^\/api\/oauth2\/(token|users\/@me)/},
 {file:'src/webhook-messages.js',match:/^\/api\/webhooks\/:token/}
];
const registered=new Set();
for(const {file,match} of SOURCES){
 const text=fs.readFileSync(file,'utf8');
 for(const m of text.matchAll(/app\.(get|post|put|patch|delete)\(\s*\[?\s*(['"])(\/api\/[^'"\n]+)\2/g))if(match.test(m[3]))registered.add(routeKey(m[1],m[3]));
}
const documented=new Set(ENDPOINTS.map(e=>routeKey(e.method,e.path)));
const undocumented=[...registered].filter(key=>!documented.has(key)),stale=[...documented].filter(key=>!registered.has(key));
const duplicates=ENDPOINTS.filter((e,i)=>ENDPOINTS.findIndex(o=>o.id===e.id||routeKey(o.method,o.path)===routeKey(e.method,e.path))!==i);
if(undocumented.length||stale.length||duplicates.length){
 console.error('scripts/api-reference.mjs is out of sync with the server routes.');
 if(undocumented.length)console.error('Registered but not documented:\n  '+undocumented.join('\n  '));
 if(stale.length)console.error('Documented but not registered:\n  '+stale.join('\n  '));
 if(duplicates.length)console.error('Duplicate entries:\n  '+duplicates.map(e=>e.id).join('\n  '));
 process.exit(1);
}
publishPublicDocs();
