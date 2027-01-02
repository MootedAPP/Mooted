// Checks the generated docs are complete: every endpoint in scripts/api-reference.mjs is rendered (without
// JavaScript) with its method/path, description, credential, parameters, example request and response, errors
// and rate-limit note, and the OpenAPI file, Markdown pages, search index and llms files agree with it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ENDPOINTS,GROUPS,LIMITS,openApiPath} from './api-reference.mjs';
const read=file=>fs.readFileSync(file,'utf8');
const routes=JSON.parse(read('public/docs/routes.json')),spec=JSON.parse(read('public/docs/openapi.json')),search=JSON.parse(read('public/docs/search.json'));
const pages=search.filter(item=>item.type==='page');
assert.equal(spec.servers[0].url,'https://mooted.app');
assert.equal(routes.length,ENDPOINTS.length);assert.ok(pages.length<=25,'navigation stays compact');
const index=read('public/docs/index.html');
assert.match(index,/<main id="content">.*<h1>Build for Mooted<\/h1>/);
for(const id of ['quickstart','reference','webhooks','oauth2','authentication','permissions','rate-limits','sdk','mooted-go'])assert.ok(index.includes('href="/docs/'+id+'/"'),'the front page links to '+id);
const quickstart=read('public/docs/quickstart/index.html');
for(const step of ['1. Create an application','2. Set up your bot','3. Copy the token','4. Install the bot in a community','5. Make your first request','6. Receive events'])assert.ok(quickstart.includes(step),'Getting started covers: '+step);
assert.ok(read('public/docs/authentication/index.html').includes('401'),'401-without-token explanation is published');
const limits=read('public/docs/rate-limits/index.html');
for(const value of [LIMITS.rest,LIMITS.restVerified,LIMITS.pollsPerBot,LIMITS.pollsPerOwner,LIMITS.webhookPerMinute])assert.ok(limits.includes(String(value)),'rate limit '+value+' documented');
for(const page of pages){
 const id=page.url==='/docs/'?'introduction':page.url.split('/')[2],html=read('public/docs/'+id+'/index.html');
 assert.ok(html.includes('<h1>'),id+' is pre-rendered');assert.ok(html.includes('View this page as Markdown'));
 assert.ok(read('public/docs/'+id+'.md').length>300,id+' has Markdown');
 assert.doesNotMatch(html,/server\.js|\/api\/staff\/|registered operations|200 requests per hour/i);
}
for(const endpoint of ENDPOINTS){
 const html=read('public/docs/'+endpoint.group+'/index.html'),start=html.indexOf(`<article class="endpoint" id="${endpoint.id}">`);
 assert.ok(start>=0,endpoint.id+' rendered without JavaScript');
 const block=html.slice(start,html.indexOf('</article>',start));
 assert.ok(block.includes(`<span class="method ${endpoint.method}">${endpoint.method}</span><code>${openApiPath(endpoint.path)}</code>`),endpoint.id+' method and path');
 for(const heading of ['Parameters','Example request','Example response','Errors'])assert.ok(block.includes(`<h3>${heading}</h3>`),endpoint.id+' has '+heading);
 assert.ok(block.includes('Rate limit')&&block.includes('Credential'),endpoint.id+' credential and rate limit');
 if(endpoint.auth==='bot')assert.ok(block.includes('Authorization: Bot $TOKEN'),endpoint.id+' curl uses the bot token');
 if(endpoint.permission)assert.ok(block.includes('Permission'),endpoint.id+' permission');
 if(endpoint.intent)assert.ok(block.includes(endpoint.intent),endpoint.id+' intent');
 for(const param of endpoint.params)assert.ok(block.includes(`<td>${param.name}</td>`),endpoint.id+' documents '+param.name);
 const op=spec.paths[openApiPath(endpoint.path)]?.[endpoint.method.toLowerCase()];
 assert.ok(op,endpoint.id+' in OpenAPI');assert.ok(op.responses[endpoint.response.status],endpoint.id+' success status in OpenAPI');
 assert.ok(op.parameters.every(p=>p.in!=='path'||p.required));
 if(endpoint.params.some(p=>p.in==='body'))assert.ok(op.requestBody,endpoint.id+' JSON body in OpenAPI');
 if(endpoint.form)assert.ok(op.requestBody.content['multipart/form-data']&&block.includes('image=@welcome.png'),endpoint.id+' is documented as a form');
 assert.ok(search.some(item=>item.url.endsWith('#'+endpoint.id)),endpoint.id+' searchable');
 assert.ok(read('public/llms.txt').includes(endpoint.method+' '+openApiPath(endpoint.path)),endpoint.id+' in llms.txt');
 assert.ok(read('public/llms-full.txt').includes('`'+endpoint.method+' '+openApiPath(endpoint.path)+'`'),endpoint.id+' in llms-full.txt');
}
function visit(value){if(!value||typeof value!=='object')return;if(value.$ref){const name=value.$ref.split('/').at(-1);assert.ok(spec.components.schemas[name],name)}for(const v of Object.values(value))visit(v)}visit(spec);
for(const group of GROUPS)assert.ok(fs.existsSync('public/docs/'+group.id+'/index.html'),group.id+' page');
assert.match(read('public/docs/invites/index.html'),/url=\/docs\/communities\/#create-invite/,'old links redirect');
assert.equal(read('public/llms.txt'),read('public/docs/llms.txt'));
assert.match(read('public/docs/sdk.md'),/interaction\.reply\('Pong!'\)/);
console.log(`Public docs checks passed: ${pages.length} pages, ${ENDPOINTS.length} endpoints fully documented in HTML, Markdown, OpenAPI and llms files.`);
