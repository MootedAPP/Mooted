// Runs the test scripts, a few at a time (half the processor's cores, from 2 to 6): npm test, or npm test -- voice to run only those with "voice" in the name.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const folder=path.dirname(fileURLToPath(import.meta.url)),wanted=process.argv.slice(2);
const waiting=fs.readdirSync(folder).filter(file=>/^test-.+\.mjs$/.test(file)&&(!wanted.length||wanted.some(word=>file.includes(word)))).sort();
const failed=[],lanes=Math.min(6,Math.max(2,os.availableParallelism()>>1));let passed=0;
const run=file=>new Promise(resolve=>{
 const name=file.slice(5,-4),child=spawn(process.execPath,[path.join(folder,file)],{cwd:path.dirname(folder),windowsHide:true,stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-3000)});
 const timer=setTimeout(()=>{output+='\nTimed out.';child.kill()},180000);
 child.on('close',code=>{
  clearTimeout(timer);
  if(code===0){passed++;console.log('pass  '+name)}
  else{failed.push(name);console.log('FAIL  '+name+'\n'+output.trim()+'\n')}
  resolve();
 });
});
await Promise.all(Array.from({length:lanes},async()=>{while(waiting.length)await run(waiting.shift())}));
console.log(`\n${passed} passed, ${failed.length} failed.${failed.length?' Failed: '+failed.join(', '):''}`);
process.exitCode=failed.length?1:0;
