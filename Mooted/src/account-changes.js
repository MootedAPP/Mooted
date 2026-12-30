// Signing in, out or over to another account reloads the other open tabs.
import {clientId} from './client-id.js';
const accountTabId=clientId();
export function watchAccountChanges(){if(typeof BroadcastChannel==='undefined')return;const channel=new BroadcastChannel('mooted-account-change');channel.onmessage=e=>{if(e.data?.sender!==accountTabId)location.reload()};return()=>channel.close()}
export function notifyAccountChange(){if(typeof BroadcastChannel!=='undefined'){const channel=new BroadcastChannel('mooted-account-change');channel.postMessage({sender:accountTabId});channel.close()}}
