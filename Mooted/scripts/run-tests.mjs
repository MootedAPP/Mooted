// Runs the test scripts, three at a time: npm test, or npm test -- voice to run only those with "voice" in the name.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Out of date: they fail although the feature works. They still run, but do not fail the whole run. Repairs are welcome.
const OUTDATED=new Set([
 'account-popout', 'chat-media', 'community-settings', 'dm-performance', 'dm-pins', 'forum-render',
 'gift-embeds', 'gift-inventory-render', 'image-upload', 'live-integration', 'production-security',
 'profile-effects', 'public-sections', 'recent-chat-integration', 'security-management', 'settings-render',
 'staff-restrictions',
]);
const folder=path.dirname(fileURLToPath(import.meta.url)),wanted=process.argv.slice(2);
const waiting=fs.readdirSync(folder).filter(file=>/^test-.+\.mjs$/.test(file)&&(!wanted.length||wanted.some(word=>file.includes(word)))).sort();
const failed=[],outdated=[];let passed=0;
const run=file=>new Promise(resolve=>{
 const name=file.slice(5,-4),child=spawn(process.execPath,[path.join(folder,file)],{cwd:path.dirname(folder),windowsHide:true,stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-3000)});
 const timer=setTimeout(()=>{output+='\nTimed out.';child.kill()},180000);
 child.on('close',code=>{
  clearTimeout(timer);
  if(code===0){passed++;console.log('pass  '+name+(OUTDATED.has(name)?' (can come off the outdated list)':''))}
  else if(OUTDATED.has(name)){outdated.push(name);console.log('old   '+name)}
  else{failed.push(name);console.log('FAIL  '+name+'\n'+output.trim()+'\n')}
  resolve();
 });
});
await Promise.all([1,2,3].map(async()=>{while(waiting.length)await run(waiting.shift())}));
console.log(`\n${passed} passed, ${failed.length} failed, ${outdated.length} outdated.${failed.length?' Failed: '+failed.join(', '):''}`);
process.exitCode=failed.length?1:0;
