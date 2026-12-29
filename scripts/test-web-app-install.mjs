import assert from 'node:assert/strict';
import {createWebAppInstall,isInstalledWebApp} from '../src/web-app-install.js';
function browser(standalone=false){const events=new Map(),media=new Map();return {navigator:{standalone},matchMedia:query=>{if(!media.has(query))media.set(query,{matches:false,addEventListener(){},removeEventListener(){}});return media.get(query)},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name),emit:(name,event)=>events.get(name)?.(event)}}
assert.equal(isInstalledWebApp(browser(true)),true);
const standalone=browser();standalone.matchMedia('(display-mode: standalone)').matches=true;assert.equal(isInstalledWebApp(standalone),true);
const host=browser(),app=createWebAppInstall(host);let prompts=0,prevented=false;
assert.equal(app.getSnapshot().installed,false);assert.equal(await app.prompt(),false);
host.emit('beforeinstallprompt',{preventDefault(){prevented=true},async prompt(){prompts++},userChoice:Promise.resolve({outcome:'dismissed'})});
assert.equal(prevented,true);assert.equal(app.getSnapshot().available,true);assert.equal(prompts,0,'Installation must wait for a user action');
await app.prompt();assert.equal(prompts,1);assert.equal(app.getSnapshot().installed,false);assert.equal(app.getSnapshot().available,false);assert.equal(await app.prompt(),false,'Consumed events are never reused');
host.emit('beforeinstallprompt',{preventDefault(){},async prompt(){prompts++},userChoice:Promise.resolve({outcome:'accepted'})});
await app.prompt();assert.equal(app.getSnapshot().installed,true);assert.equal(app.getSnapshot().busy,false);assert.equal(await app.prompt(),false);
app.dispose();
const secondHost=browser(),second=createWebAppInstall(secondHost);secondHost.emit('appinstalled');assert.equal(second.getSnapshot().installed,true);second.dispose();
console.log('Standalone/iOS detection, deferred prompting, dismissal, one-use prompts and successful installation visibility checks passed.');
