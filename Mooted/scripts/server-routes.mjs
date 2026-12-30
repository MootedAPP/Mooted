// Every route of the server, read from its source, with the field names the routes use. For the tests that attack all of them.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
export async function readRoutes(){
 const files=['server.js',...(await fs.readdir(path.join(root,'src'))).filter(name=>name.endsWith('.js')).map(name=>'src/'+name),...(await fs.readdir(path.join(root,'src/server'))).map(name=>'src/server/'+name)],routes=new Map(),bodyKeys=new Set(),queryKeys=new Set();
 for(const file of files){
  const text=await fs.readFile(path.join(root,file),'utf8');
  for(const {1:method,2:list,index} of text.matchAll(/\bapp\.(get|post|put|patch|delete)\(\s*(\[[^\]]+\]|(?:base\s*(?:\+\s*)?)?(?:'[^']*'|`[^`]*`)|base\b)/g)){
   const base=/\bbase\s*=\s*'([^']+)'/.exec(text)?.[1]||'';
   const paths=list.startsWith('[')?[...list.matchAll(/'([^']+)'/g)].map(match=>match[1]):[list.replace(/^base\s*(\+\s*)?/,base).replace(/['`]/g,'').replace('${scope.path}','channels')];
   for(const route of paths)if(route.startsWith('/')&&!route.includes('${')){
    // The fields read near the route come first; the rest fill the request up to the size a real one may have.
    const near=[...text.slice(index,index+6000).matchAll(/\b(?:req\.)?body\??\.([a-zA-Z_]+)|\bbody,\s*'(\w+)'|\bbody\[?'?(\w+)'\]/g)].map(match=>match[1]||match[2]||match[3]);
    routes.set(method.toUpperCase()+' '+route,[method.toUpperCase(),route,near]);
   }
  }
  if(!/^(server\.js|src\/.*)$/.test(file)||!/\bapp\.|\breq\b/.test(text))continue;
  for(const [,key] of text.matchAll(/\b(?:req\.body\??|body\??)\.([a-zA-Z_]+)/g))bodyKeys.add(key);
  for(const [,key] of text.matchAll(/\bhasOwn\((?:req\.)?body,\s*['"](\w+)['"]\)/g))bodyKeys.add(key);
  for(const [,key] of text.matchAll(/\breq\.query\??\.([a-zA-Z_]+)/g))queryKeys.add(key);
  for(const [,names] of text.matchAll(/\{([^{}]{1,200})\}\s*=\s*req\.(?:query|body)\b/g))for(const name of names.split(',')){const key=name.trim().split(/[=:]/)[0].trim();if(/^\w+$/.test(key)){queryKeys.add(key);bodyKeys.add(key)}}
 }
 for(const key of ['map','filter','length','toString','slice'])bodyKeys.delete(key);
 assert.ok(routes.size>500&&bodyKeys.size>150&&queryKeys.size>20,`Found ${routes.size} routes, ${bodyKeys.size} body fields, ${queryKeys.size} query fields`);
 return {files,routes,bodyKeys,queryKeys};
}
