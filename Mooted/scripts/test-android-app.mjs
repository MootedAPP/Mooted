// The Android app only opens full screen if this address answers with exactly this, without a redirect.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import {installAndroidAppLink} from '../src/server/android-app.js';
const app=express();installAndroidAppLink(app);app.use((req,res)=>res.type('html').send('<!doctype html>'));
const server=app.listen(0,'127.0.0.1');await new Promise(done=>server.once('listening',done));
try{
 const response=await fetch(`http://127.0.0.1:${server.address().port}/.well-known/assetlinks.json`,{redirect:'manual'});
 assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^application\/json/);
 const [link,...rest]=await response.json();assert.equal(rest.length,0);
 assert.deepEqual(link.relation,['delegate_permission/common.handle_all_urls']);assert.equal(link.target.namespace,'android_app');assert.equal(link.target.package_name,'app.mooted.android');
 for(const print of link.target.sha256_cert_fingerprints)assert.match(print,/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/);
 console.log('Android app link passed');
}finally{server.close()}
// The offer to turn on notifications once lost its styles in a clean-up, which left it hidden behind the phone screen.
{
 const source=fs.readFileSync(new URL('../src/mobile-notifications.jsx',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../src/mobile-notifications.css',import.meta.url),'utf8');
 assert.match(source,/className="mobile-push-prompt"/);assert.match(css,/\.mobile-push-prompt\{position:fixed;z-index:\d{4,};/);
 console.log('Notification prompt styles passed');
}
