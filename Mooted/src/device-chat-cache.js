import {forgetCodes} from './private-recovery-link.js';
import {forgetDrafts} from './channel-draft.js';
// Bounded, account-scoped snapshots. IndexedDB stores data, never executable markup.
const MAX_CHATS=24,MAX_MESSAGES=300,MAX_AGE=6*60*60*1000;
export function createChatSnapshots({now=Date.now,limit=MAX_CHATS}={}){
 const entries=new Map();const key=(account,chat)=>JSON.stringify([String(account),String(chat)]);
 return {get(account,chat){const id=key(account,chat),entry=entries.get(id);if(!entry)return null;if(now()-entry.savedAt>MAX_AGE){entries.delete(id);return null}entries.delete(id);entries.set(id,entry);return entry},set(account,chat,data,savedAt=now()){const id=key(account,chat),entry={id,account:String(account),chat:String(chat),savedAt,data:{...data,messages:(data.messages||[]).slice(-MAX_MESSAGES)}};entries.delete(id);entries.set(id,entry);while(entries.size>limit)entries.delete(entries.keys().next().value);return entry},delete(account,chat){entries.delete(key(account,chat))},clear(account){for(const [id,entry]of entries)if(account==null||entry.account===String(account))entries.delete(id)}};
}
export function reconcileChatMessages(current,incoming){
 const previous=new Map(current.map(message=>[String(message.id),message]));
 const result=incoming.map(message=>{const old=previous.get(String(message.id));return old===message||(old&&JSON.stringify(old)===JSON.stringify(message))?old:message});
 return result.length===current.length&&result.every((message,index)=>message===current[index])?current:result;
}
const memory=createChatSnapshots();let database;
function db(){if(!globalThis.indexedDB)return Promise.resolve(null);return database??=new Promise(resolve=>{const request=indexedDB.open('mooted-chat-snapshots',2);request.onupgradeneeded=event=>{const store=event.oldVersion===0?request.result.createObjectStore('chats',{keyPath:'id'}):request.transaction.objectStore('chats');store.createIndex('savedAt','savedAt')};request.onsuccess=()=>{const connection=request.result;connection.onversionchange=()=>{connection.close();database=undefined};resolve(connection)};request.onerror=()=>resolve(null);request.onblocked=()=>resolve(null)}).catch(()=>null)}
function operation(database,mode,action){return new Promise(resolve=>{try{const transaction=database.transaction('chats',mode);let result;action(transaction.objectStore('chats'),value=>result=value);transaction.oncomplete=()=>resolve(result);transaction.onerror=transaction.onabort=()=>resolve(null)}catch{resolve(null)}})}
// generation invalidates every account's in-flight reads and writes when the whole cache is cleared.
let generation=0;const versions=new Map(),version=account=>(versions.get(String(account))||0)+generation;
export const deviceChats={
 peek(account,chat){return memory.get(account,chat)?.data||null},
 async read(account,chat){const cached=memory.get(account,chat);if(cached)return cached.data;const revision=version(account),database=await db();if(!database)return null;const entry=await operation(database,'readonly',(store,done)=>{const request=store.get(JSON.stringify([String(account),String(chat)]));request.onsuccess=()=>done(request.result)});if(revision!==version(account)||!entry||Date.now()-entry.savedAt>MAX_AGE)return null;const latest=memory.get(account,chat);return latest?.data||memory.set(account,chat,entry.data,entry.savedAt).data},
 set(account,chat,data){if(account==null)return;const entry=memory.set(account,chat,data),revision=version(account);return db().then(database=>{if(!database||revision!==version(account))return;return operation(database,'readwrite',store=>{store.put(entry);const request=store.index('savedAt').openKeyCursor(null,'prev');let count=0;request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;if(++count>MAX_CHATS||Date.now()-cursor.key>MAX_AGE)store.delete(cursor.primaryKey);cursor.continue()}})})},
 async delete(account,chat){versions.set(String(account),version(account)+1);memory.delete(account,chat);const database=await db();if(database)await operation(database,'readwrite',store=>store.delete(JSON.stringify([String(account),String(chat)])))},
 // Every sign-out path and an expired session (401 from /api/me) clear the cache, so recent chats do not stay
 // on a shared device. clearAll is for when the signed-out account is not known.
 async clearAll(){forgetDrafts();forgetCodes();generation++;memory.clear();const database=await db();if(database)await operation(database,'readwrite',store=>{store.clear()})},
 // The six-hour limit was enforced only on read; expired rows are now also removed at startup.
 async purgeExpired(){
  const database=await db();
  if(!database)return;
  await operation(database,'readwrite',store=>{
   const request=store.index('savedAt').openKeyCursor(IDBKeyRange.upperBound(Date.now()-MAX_AGE,true));
   request.onsuccess=()=>{const cursor=request.result;if(cursor){store.delete(cursor.primaryKey);cursor.continue()}};
  });
 },
 async clear(account){forgetDrafts(account);forgetCodes(account);versions.set(String(account),(versions.get(String(account))||0)+1);memory.clear(account);const database=await db();if(database)await operation(database,'readwrite',store=>{const request=store.openCursor();request.onsuccess=()=>{const cursor=request.result;if(cursor){if(cursor.value.account===String(account))cursor.delete();cursor.continue()}}})}
};
// Ask for changed records while retaining unchanged message objects locally.
export async function fetchDeviceChat(url,account,chat,{signal}={}){
 const saved=deviceChats.peek(account,chat);if(!saved)return fetch(url,{signal});
 let response=await fetch(url+'/sync',{signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({known:saved.messages.filter(message=>message.cacheVersion).map(message=>[message.id,message.cacheVersion])})});
 if([404,405].includes(response.status))return fetch(url,{signal});
 if(!response.ok)return response;const data=await response.json();if(!data.snapshotDelta)return {ok:true,status:response.status,json:async()=>data};
 const records=new Map([...saved.messages,...data.messages].map(message=>[String(message.id),message]));
 // Missing baseline records require a full refresh, never an incomplete chat.
 if(!data.messageIds.every(id=>records.has(String(id))))return fetch(url,{signal});
 const result={...data,messages:data.messageIds.map(id=>records.get(String(id)))};delete result.snapshotDelta;delete result.messageIds;
 return {ok:true,status:response.status,json:async()=>result};
}
if(globalThis.indexedDB&&globalThis.document)void deviceChats.purgeExpired();
