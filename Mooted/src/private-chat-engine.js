// Locks and unlocks messages in private chats on this device. The encryption itself is Matrix's audited library
// (vodozemac, through matrix-sdk-crypto-wasm); this file only connects it to Mooted's server.
// It is a large download, so it is loaded the first time somebody uses a private chat.
import {cleanPrivateContent} from './private-chat-format.js';
import {readRecoveryCode,recoveryCode,safetyCode} from './private-chat-codes.js';

export const userAddress=id=>`@${id}:mooted`;
const roomAddress=id=>`!dm${id}:mooted`;
const MESSAGE='m.room.message';

export class PrivateChatError extends Error{constructor(message,code){super(message);this.code=code}}

const newDeviceId=()=>{const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return Array.from(crypto.getRandomValues(new Uint8Array(16)),value=>letters[value%32]).join('')};
let library;
const loadLibrary=()=>library??=import('@matrix-org/matrix-sdk-crypto-wasm').then(async lib=>{await lib.initAsync();return lib}).catch(error=>{library=undefined;throw error});

// request(path, body) sends JSON to the server. storage is localStorage. exclusive(task) lets one tab at a time use the
// keys: two tabs changing the same keys at once would break them.
export function createPrivateChatEngine({account,request,storage,exclusive,inMemory=false}){
 const key=name=>`mooted-private:${account}:${name}`,tab=newDeviceId(),storeName=device=>`mooted-private-${account}-${device}`;
 let lib,machine=null,deviceId='',devicesSeen={};

 async function open(){
  lib=await loadLibrary();
  const saved=storage.getItem(key('device'));
  // Another tab used the keys since: what this tab has in memory is out of date.
  if(machine&&(saved!==deviceId||!inMemory&&storage.getItem(key('turn'))!==tab)){machine.close();machine=null}
  if(!machine){
   deviceId=saved||newDeviceId();devicesSeen={};
   machine=await lib.OlmMachine.initialize(new lib.UserId(userAddress(account)),new lib.DeviceId(deviceId),inMemory?undefined:storeName(deviceId));
   // Off: asking other devices for missing keys would tell the server which messages could not be read.
   machine.roomKeyRequestsEnabled=false;machine.roomKeyForwardingEnabled=false;
   storage.setItem(key('device'),deviceId);
  }
  storage.setItem(key('turn'),tab);
 }

 const call=(path,body)=>request('/api/private/'+path,{...body,deviceId});
 async function send(item){
  const body=JSON.parse(item.body),types=lib.RequestType;let answer;
  if(item.type===types.KeysUpload)answer=await call('keys/upload',body);
  else if(item.type===types.KeysQuery)answer=await call('keys/query',body);
  else if(item.type===types.KeysClaim)answer=await call('keys/claim',body);
  else if(item.type===types.ToDevice)answer=await call('envelopes',{type:item.event_type,messages:body.messages});
  else return;
  await machine.markRequestAsSent(item.id,item.type,JSON.stringify(answer));
 }
 const flush=async()=>{for(let round=0;round<5;round++){const waiting=await machine.outgoingRequests();if(!waiting.length)return;for(const item of waiting)await send(item)}};

 // Collect what other devices sent, notice changed devices, and answer whatever the library wants to send.
 async function sync(){
  let more=true;
  while(more){
   const got=await call('sync',{after:Number(storage.getItem(key('after:'+deviceId)))||0});
   const changed=Object.keys(got.devices).filter(id=>devicesSeen[id]!==got.devices[id]);
   await machine.receiveSyncChanges(JSON.stringify(got.events),new lib.DeviceLists(changed.map(id=>new lib.UserId(userAddress(id)))),new Map(Object.entries(got.counts)),new Set(got.unusedFallback),new lib.DecryptionSettings(lib.TrustRequirement.Untrusted));
   devicesSeen=got.devices;
   // Only now: the keys in those envelopes are saved, so the server may delete them.
   storage.setItem(key('after:'+deviceId),String(got.next));more=got.more;
  }
  await flush();
 }

 // The server does not know this device any more. Start again as a new device, taking along the keys that open old messages.
 async function renew(){
  const kept=await machine.exportRoomKeys(()=>true).catch(()=>'[]'),backup=await machine.getBackupKeys().catch(()=>null),secret=backup?.decryptionKeyBase64,version=backup?.backupVersion;
  machine.close();machine=null;storage.removeItem(key('device'));await open();
  if(kept!=='[]')await machine.importExportedRoomKeys(kept,()=>{});
  if(secret&&version)await useBackup(lib.BackupDecryptionKey.fromBase64(secret),version);
  await flush();
 }

 // Recovery: every key that opens messages is also kept on the server, locked with a code only this person has.
 async function useBackup(secret,version){
  const lockKey=secret.megolmV1PublicKey.publicKeyBase64;
  await machine.saveBackupDecryptionKey(secret,version);await machine.enableBackupV1(lockKey,version);storage.setItem(key('backup'),version);
 }
 async function backUp(){
  // Set again after a reload: the library remembers the code but not that backing up is on.
  if(!await machine.isBackupEnabled()){const saved=await machine.getBackupKeys(),secret=saved.decryptionKeyBase64;if(!secret||!saved.backupVersion)return;await machine.enableBackupV1(lib.BackupDecryptionKey.fromBase64(secret).megolmV1PublicKey.publicKeyBase64,saved.backupVersion)}
  for(let round=0;round<200;round++){
   const item=await machine.backupRoomKeys();if(!item)return;
   try{const answer=await call('backup/keys',{version:item.version,...JSON.parse(item.body)});await machine.markRequestAsSent(item.id,item.type,JSON.stringify(answer))}
   catch(error){if(error.code==='BACKUP_CHANGED'){await machine.disableBackup();storage.removeItem(key('backup'))}else throw error;return}
  }
 }
 async function makeRecovery(){
  const secret=lib.BackupDecryptionKey.createRandomKey(),text=secret.toBase64(),{version}=await call('backup/create',{publicKey:secret.megolmV1PublicKey.publicKeyBase64});
  await machine.disableBackup();await useBackup(lib.BackupDecryptionKey.fromBase64(text),version);await backUp();
  return recoveryCode(text);
 }
 async function recover(code){
  const wrong=()=>new PrivateChatError('That recovery code isn’t right. Check it and try again.','WRONG_CODE'),text=await readRecoveryCode(code);
  if(!text)throw wrong();
  const secret=lib.BackupDecryptionKey.fromBase64(text),backup=await call('backup',{}),trim=value=>value.replace(/=+$/,'');
  if(!backup.version)throw new PrivateChatError('There is no recovery code for this account.','NO_BACKUP');
  if(trim(backup.publicKey)!==trim(secret.megolmV1PublicKey.publicKeyBase64))throw wrong();
  let after=0,more=true,count=0;
  while(more){
   const got=await call('backup/fetch',{version:backup.version,after}),rooms=new Map(),names=new Map();
   for(const item of got.keys)try{
    const opened=JSON.parse(secret.decryptV1(item.data.ephemeral,item.data.mac,item.data.ciphertext));
    if(!names.has(item.room)){names.set(item.room,new lib.RoomId(item.room));rooms.set(names.get(item.room),new Map())}
    rooms.get(names.get(item.room)).set(item.session,opened);
   }catch{/* One damaged copy must not stop the others. */}
   if(rooms.size)count+=(await machine.importBackedUpRoomKeys(rooms,undefined,backup.version)).importedCount;
   after=got.next;more=got.more;
  }
  await useBackup(lib.BackupDecryptionKey.fromBase64(text),backup.version);await backUp();
  return count;
 }

 // Which devices can read a chat. The first ones seen are taken as they are; any that appear later are pointed out, because
 // a device added by somebody else would look just the same.
 const trustOf=peerId=>{try{return JSON.parse(storage.getItem(key('trust:'+peerId)))}catch{return null}};
 async function devicesWith(peerId){
  const own=machine.identityKeys.ed25519.toBase64(),lists={};
  for(const id of [account,peerId])lists[id]=(await machine.getUserDevices(new lib.UserId(userAddress(id)))).devices().map(device=>device.ed25519Key?.toBase64()).filter(Boolean);
  if(!lists[account].includes(own))lists[account].push(own);
  const everyone=[...lists[account],...lists[peerId]],trust=trustOf(peerId),fresh=trust?everyone.filter(item=>item!==own&&!trust.known.includes(item)):[];
  return {lists,everyone,trust,fresh,mine:fresh.some(item=>lists[account].includes(item)),theirs:fresh.some(item=>lists[peerId].includes(item))};
 }
 const saveTrust=(peerId,known,checked)=>storage.setItem(key('trust:'+peerId),JSON.stringify({known,checked}));
 async function refreshDevices(peerId){await machine.updateTrackedUsers([account,peerId].map(id=>new lib.UserId(userAddress(id))));await flush()}
 async function safety(peerId){
  await refreshDevices(peerId);const now=await devicesWith(peerId);
  if(!now.trust&&now.lists[peerId].length)saveTrust(peerId,now.everyone,false);
  return {code:now.lists[peerId].length?await safetyCode(now.lists):'',checked:Boolean(now.trust?.checked),changed:now.fresh.length>0,mine:now.mine,theirs:now.theirs};
 }
 async function acceptDevices(peerId,checked,code){
  const now=await devicesWith(peerId);
  // The code on screen must still be the current one, or a device added meanwhile would be accepted unseen.
  if(code!==await safetyCode(now.lists))throw new PrivateChatError('The code just changed. Compare it again.','CODE_CHANGED');
  saveTrust(peerId,now.everyone,checked);
 }
 const run=task=>exclusive(async()=>{
  await open();
  if(!storage.getItem(key('ready:'+deviceId))){await flush();storage.setItem(key('ready:'+deviceId),'1')}
  try{await sync()}catch(error){if(error.code!=='UNKNOWN_DEVICE')throw error;await renew();storage.setItem(key('ready:'+deviceId),'1');await sync()}
  const answer=await task();
  // A failed backup must not stop a message. It is tried again next time.
  await backUp().catch(()=>{});
  return answer;
 });

 async function lock(conversationId,peerId,content){
  const fresh=()=>[account,peerId].map(id=>new lib.UserId(userAddress(id))),room=new lib.RoomId(roomAddress(conversationId));
  await refreshDevices(peerId);
  if(!(await machine.getUserDevices(new lib.UserId(userAddress(peerId)))).devices().length)throw new PrivateChatError('They need to open Mooted again before you can send a private message.','NO_DEVICES');
  const now=await devicesWith(peerId);
  if(!now.trust)saveTrust(peerId,now.everyone,false);
  // Somebody who compared codes is asked before anything is locked for a device they have not seen.
  else if(now.fresh.length&&now.trust.checked)throw new PrivateChatError('A new device can read this chat. Open the lock at the top to check it first.','NEW_DEVICE');
  const claim=await machine.getMissingSessions(fresh());if(claim)await send(claim);
  const settings=new lib.EncryptionSettings();settings.sharingStrategy=lib.CollectStrategy.allDevices();
  for(const item of await machine.shareRoomKey(new lib.RoomId(roomAddress(conversationId)),fresh(),settings))await send(item);
  // In the order the server stores them, so what comes back is recognised as the same text.
  const {algorithm,ciphertext,session_id,sender_key,device_id}=JSON.parse(await machine.encryptRoomEvent(room,MESSAGE,JSON.stringify(content)));
  return {algorithm,ciphertext,session_id,sender_key,device_id};
 }

 async function unlock({conversationId,userId,clientMessageId,encrypted}){
  const event={type:'m.room.encrypted',event_id:'$'+clientMessageId,sender:userAddress(userId),origin_server_ts:0,content:JSON.parse(encrypted),room_id:roomAddress(conversationId)};
  const opened=await machine.decryptRoomEvent(JSON.stringify(event),new lib.RoomId(roomAddress(conversationId)),new lib.DecryptionSettings(lib.TrustRequirement.Untrusted));
  const code=opened.shieldState(false).code,inside=JSON.parse(opened.event);
  // The server says who sent a message and where it belongs. The locked part must agree, or it was tampered with.
  if(code===lib.ShieldStateCode.MismatchedSender||inside.type!==MESSAGE||inside.content?.id!==clientMessageId||typeof inside.content.body!=='string')throw new PrivateChatError('This message does not match who sent it.','MISMATCH');
  return cleanPrivateContent(inside.content);
 }

 return {
  // Makes this device ready to take part. Returns its id, which the server checks when a chat turns private.
  prepare:()=>run(async()=>deviceId),
  // value is the text, or {body,files,emojis,gif,sticker}.
  lock:(conversationId,peerId,clientMessageId,value)=>run(()=>lock(conversationId,peerId,{...(typeof value==='string'?{body:value}:value),msgtype:'m.text',id:clientMessageId})),
  // Answers with {text, and any files} or {error} for each message, in order.
  unlockAll:messages=>run(async()=>{const results=[];for(const message of messages)try{results.push(await unlock(message))}catch(error){results.push({error:error?.code==='MISMATCH'?'mismatch':'missing'})}return results}),
  // Files are locked on their own, each with a new key that then travels inside the message.
  async lockFile(bytes){const {Attachment}=await loadLibrary(),locked=Attachment.encrypt(bytes);return {data:locked.encryptedData,info:locked.mediaEncryptionInfo}},
  async unlockFile(bytes,info){const {Attachment,EncryptedAttachment}=await loadLibrary();return Attachment.decrypt(new EncryptedAttachment(bytes,info))},
  makeRecovery:()=>run(makeRecovery),recover:code=>run(()=>recover(code)),
  // 'on' when this device has the recovery code, 'elsewhere' when only another one does, otherwise 'none'.
  recovery:()=>run(async()=>{const {version}=await call('backup',{});return !version?'none':storage.getItem(key('backup'))===version?'on':'elsewhere'}),
  safety:peerId=>run(()=>safety(peerId)),acceptDevices:(peerId,checked,code)=>run(()=>acceptDevices(peerId,checked,code)),
  close(){machine?.close();machine=null},
 };
}
