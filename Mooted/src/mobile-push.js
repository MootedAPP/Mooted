import {isVoiceMessage} from './voice-message-format.js';
import {ECDH} from 'node:crypto';
import * as library from 'web-push';
// A plain copy, so the tests can replace sendNotification.
export const webPush={...library};

const firstLine=text=>String(text||'').trim().split(/\r?\n/,1)[0].slice(0,180);

function allowedPushEndpoint(endpoint){
  if(typeof endpoint!=='string'||endpoint.length>2048)return false;
  const url=new URL(endpoint);
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash)return false;
  if(url.hostname.endsWith('.push.apple.com'))return true;
  if(url.search)return false;
  if(url.hostname==='fcm.googleapis.com')return /^\/fcm\/send\/[\w:-]+$/.test(url.pathname);
  if(url.hostname==='updates.push.services.mozilla.com')return /^\/wpush\/v[12]\/[\w.-]+$/.test(url.pathname);
  return false;
}

// The VAPID key pair can come from MOOTED_VAPID_PUBLIC_KEY / MOOTED_VAPID_PRIVATE_KEY instead of the database.
export function vapidKeysFromEnvironment(environment){
  const publicKey=String(environment.MOOTED_VAPID_PUBLIC_KEY||'').trim(),privateKey=String(environment.MOOTED_VAPID_PRIVATE_KEY||'').trim();
  if(!publicKey&&!privateKey)return null;
  if(!/^[\w-]{87}$/.test(publicKey)||!/^[\w-]{43}$/.test(privateKey))throw Error('MOOTED_VAPID_PUBLIC_KEY and MOOTED_VAPID_PRIVATE_KEY must both be set to a base64url VAPID key pair.');
  return {public_key:publicKey,private_key:privateKey};
}

// Android holds normal-urgency messages back while the phone sleeps, and drops them once the TTL runs out, so chat
// notifications are sent as urgent and wait up to a day for a phone that is off or has no signal.
const PUSH_OPTIONS={TTL:24*60*60,urgency:'high',timeout:5000};
const TEST_DELAY_MS=5000,TEST_EVERY_MS=15000;

export function installMobilePush({app,db,requireUser,sessionHash,can,blocked,moderationFor,viewingChat=()=>false,appVisible=()=>false,environment=process.env}){
  db.exec(`
    CREATE TABLE IF NOT EXISTS mobile_push_keys (id INTEGER PRIMARY KEY CHECK(id=1), public_key TEXT NOT NULL, private_key TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS mobile_push_subscriptions (endpoint TEXT PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, keys_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS mobile_push_events (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, source_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  `);
  // silent: this device shows notifications without a sound (Android only; Apple devices use their own settings).
  if(!db.prepare('PRAGMA table_info(mobile_push_subscriptions)').all().some(column=>column.name==='silent'))db.exec('ALTER TABLE mobile_push_subscriptions ADD COLUMN silent INTEGER NOT NULL DEFAULT 0');
  for(const [table,kind] of [['friend_requests','friend'],['direct_messages','dm'],['community_messages','mention']]){
    db.exec(`CREATE TRIGGER IF NOT EXISTS mobile_push_${kind} AFTER INSERT ON ${table}
      WHEN EXISTS(SELECT 1 FROM mobile_push_subscriptions)
      ${kind==='mention'?"AND (NEW.reply_ping=1 OR instr(NEW.content,'@')>0)":''}
      BEGIN INSERT INTO mobile_push_events(kind,source_id) VALUES('${kind}',NEW.id); END;`);
  }
  const configured=vapidKeysFromEnvironment(environment);
  // With configured keys nothing is generated, and a stored copy of the same private key is blanked so it is no longer kept in plaintext.
  if(configured)db.prepare("UPDATE mobile_push_keys SET private_key='' WHERE id=1 AND public_key=? AND private_key<>''").run(configured.public_key);
  else if(!db.prepare('SELECT 1 FROM mobile_push_keys').get()){
    const keys=webPush.generateVAPIDKeys();
    db.prepare('INSERT OR IGNORE INTO mobile_push_keys VALUES(1,?,?)').run(keys.publicKey,keys.privateKey);
  }
  const keys=configured||db.prepare('SELECT * FROM mobile_push_keys WHERE id=1').get();
  if(!keys.private_key)throw Error('The stored VAPID private key was removed; set MOOTED_VAPID_PUBLIC_KEY and MOOTED_VAPID_PRIVATE_KEY.');
  const session=req=>db.prepare('SELECT id FROM sessions WHERE token_hash=? AND user_id=?').get(sessionHash(req),req.user.id)?.id;
  const send=(subscription,{title,body,icon,url,chat})=>webPush.sendNotification({endpoint:subscription.endpoint,keys:JSON.parse(subscription.keys_json)},
    // One notification per conversation: a newer message replaces the older one instead of stacking up.
    JSON.stringify({title,body,icon,url,tag:chat?'chat-'+chat.replace(':','-'):'mooted-friend-requests',...(subscription.silent?{silent:true}:{})}),{...PUSH_OPTIONS,vapidDetails:{subject:'mailto:support@mooted.app',publicKey:keys.public_key,privateKey:keys.private_key}})
    .catch(error=>{if([404,410].includes(error.statusCode))db.prepare('DELETE FROM mobile_push_subscriptions WHERE endpoint=? AND session_id=?').run(subscription.endpoint,subscription.session_id)});
  app.get('/api/mobile-push',requireUser,(req,res)=>{
    const row=db.prepare('SELECT silent FROM mobile_push_subscriptions WHERE session_id=?').get(session(req));
    res.json({publicKey:keys.public_key,enabled:Boolean(row),silent:Boolean(row?.silent)});
  });
  app.patch('/api/mobile-push',requireUser,(req,res)=>{
    if(typeof req.body?.silent!=='boolean')return res.status(400).json({error:'Choose whether notifications make a sound.'});
    if(!db.prepare('UPDATE mobile_push_subscriptions SET silent=? WHERE session_id=?').run(req.body.silent?1:0,session(req)).changes)return res.status(404).json({error:'Turn on notifications on this device first.'});
    res.status(204).end();
  });
  // A test for this device only. It waits a few seconds so there is time to leave Mooted or lock the phone.
  const lastTest=new Map();
  app.post('/api/mobile-push/test',requireUser,(req,res)=>{
    const sessionId=session(req),now=Date.now(),find=()=>db.prepare('SELECT * FROM mobile_push_subscriptions WHERE session_id=?').get(sessionId);
    if(!find())return res.status(404).json({error:'Turn on notifications on this device first.'});
    for(const [id,at] of lastTest)if(now-at>=TEST_EVERY_MS)lastTest.delete(id);
    if(lastTest.has(sessionId))return res.status(429).json({error:'Wait a few seconds before sending another test.'});
    lastTest.set(sessionId,now);
    setTimeout(()=>{try{const subscription=find();if(subscription)void send(subscription,{title:'Mooted',body:'This is a test. Your notifications are working.',url:'/channels/@me'})}catch(error){console.error('Test notification failed:',error.code||error.name)}},TEST_DELAY_MS).unref();
    res.status(202).json({delay:TEST_DELAY_MS/1000});
  });
  app.put('/api/mobile-push',requireUser,(req,res)=>{
    const {endpoint,keys:subscriptionKeys}=req.body||{};
    try{
      if(!allowedPushEndpoint(endpoint))throw Error();
      if(!/^[\w-]{87}$/.test(subscriptionKeys?.p256dh)||!/^[-\w]{22}$/.test(subscriptionKeys?.auth))throw Error();
      ECDH.convertKey(Buffer.from(subscriptionKeys.p256dh,'base64url'),'prime256v1');
    }catch{return res.status(400).json({error:'Invalid web push subscription.'})}
    const sessionId=session(req);
    if(!sessionId)return res.status(401).end();
    // An endpoint registered by another account moves to this one only when the request proves it comes from the same
    // browser by presenting the same subscription keys (switching accounts on one device). Knowing the endpoint alone is
    // not enough.
    const owner=db.prepare('SELECT s.user_id AS userId,p.keys_json AS keysJson FROM mobile_push_subscriptions p JOIN sessions s ON s.id=p.session_id WHERE p.endpoint=?').get(endpoint);
    if(owner&&owner.userId!==req.user.id){
      let stored={};try{stored=JSON.parse(owner.keysJson||'{}')}catch{}
      if(stored.p256dh!==subscriptionKeys.p256dh||stored.auth!==subscriptionKeys.auth)return res.status(409).json({error:'This push subscription belongs to another account.'});
    }
    db.transaction(()=>{
      db.prepare('DELETE FROM mobile_push_subscriptions WHERE session_id=? AND endpoint<>?').run(sessionId,endpoint);
      db.prepare('INSERT INTO mobile_push_subscriptions(endpoint,session_id,keys_json) VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET session_id=excluded.session_id,keys_json=excluded.keys_json').run(endpoint,sessionId,JSON.stringify({p256dh:subscriptionKeys.p256dh,auth:subscriptionKeys.auth}));
    })();
    res.status(204).end();
  });
  app.delete('/api/mobile-push',requireUser,(req,res)=>{
    db.prepare('DELETE FROM mobile_push_subscriptions WHERE session_id=?').run(session(req));
    res.status(204).end();
  });

  // Mentions are stored as ids. Alerts show names instead, and only names of people in that chat or server.
  const withNames=(text,person,role=()=>null)=>String(text||'')
    .replace(/<@!?(\d+)>/g,(_,id)=>'@'+(person(id)?.name||'someone'))
    .replace(/<@&(\d+)>/g,(_,id)=>'@'+(role(id)?.name||'role'))
    .replace(/<#\d+>/g,'#channel');

  function audience(event){
    if(event.kind==='friend'){
      const request=db.prepare('SELECT sender_id,receiver_id FROM friend_requests WHERE id=?').get(event.source_id);
      return request?{sender:request.sender_id,ids:[request.receiver_id],setting:'notifyFriendRequests',body:'You have a new friend request.',url:'/channels/@me?pushFriends=1'}:null;
    }
    if(event.kind==='dm'){
      const message=db.prepare('SELECT m.user_id,m.conversation_id,m.content,m.image_url,u.username,u.display_name,u.avatar_url,u.is_bot,u.bot_verified,c.is_group,c.name AS group_name,c.avatar_url AS group_avatar FROM direct_messages m JOIN users u ON u.id=m.user_id JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.id=?').get(event.source_id);
      if(!message)return null;
      // Only accepted members get message text; pending requests get a notice without content, ignored ones nothing.
      const members=db.prepare("SELECT user_id,request_state FROM direct_conversation_members WHERE conversation_id=? AND muted=0 AND request_state IN ('accepted','pending')").all(message.conversation_id);
      const ids=members.filter(row=>row.request_state==='accepted').map(row=>row.user_id);
      const requests={ids:members.filter(row=>row.request_state==='pending').map(row=>row.user_id),title:'Message request',body:'You have a new message request.',icon:'/mooted-home-icon-192.png',url:'/channels/@me'};
      const text=firstLine(withNames(message.content,id=>db.prepare('SELECT u.display_name AS name FROM users u JOIN direct_conversation_members m ON m.user_id=u.id WHERE m.conversation_id=? AND (u.id=? OR u.public_id=?)').get(message.conversation_id,Number(id),id)))||(isVoiceMessage(message.image_url)?'Sent a voice message.':'Sent an attachment.');
      // Group chats show the group's name and picture; the sender goes in the message line.
      if(message.is_group){const title=message.group_name||db.prepare('SELECT GROUP_CONCAT(u.display_name, ", ") AS names FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=?').get(message.conversation_id)?.names||'Group chat';return {sender:message.user_id,ids,requests,chat:`dm:${message.conversation_id}`,setting:'notifyDMs',title:String(title).slice(0,80),icon:message.group_avatar||'/mooted-home-icon-192.png',body:`${message.display_name||message.username}: ${text}`.slice(0,200),url:`/channels/@me?pushDm=${message.conversation_id}`};}
      if(message.is_bot&&message.bot_verified===2)return {sender:message.user_id,ids,chat:`dm:${message.conversation_id}`,setting:'notifyDMs',title:message.display_name,icon:message.avatar_url,body:text.replaceAll('**',''),url:`/channels/@me?pushDm=${message.conversation_id}`};
      return {sender:message.user_id,ids,requests,chat:`dm:${message.conversation_id}`,setting:'notifyDMs',title:`DM - @${message.username}`,icon:message.avatar_url,body:text,url:`/channels/@me?pushDm=${message.conversation_id}`};
    }
    const message=db.prepare(`SELECT m.*,c.community_id,c.public_id AS channel_public,g.public_id AS server_public,g.name AS server_name,g.icon_url AS server_icon,c.name AS channel_name,r.user_id AS reply_user
      FROM community_messages m JOIN community_channels c ON c.id=m.channel_id JOIN communities g ON g.id=c.community_id
      LEFT JOIN community_messages r ON r.id=m.reply_to_id WHERE m.id=?`).get(event.source_id);
    if(!message)return null;
    const tokens=new Set([...message.content.matchAll(/<@!?(\d+)>/g)].map(match=>match[1]));
    const roleIds=new Set([...message.content.matchAll(/<@&(\d+)>/g)].map(match=>Number(match[1])));
    const everyone=/(^|\s)@(everyone|here)\b/i.test(message.content);
    if(!tokens.size&&!roleIds.size&&!everyone&&!message.reply_ping)return null;
    const quiet=JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(message.community_id)?.settings_json||'{}').defaultNotifications==='none';
    const ids=db.prepare(`SELECT DISTINCT u.id,u.public_id FROM mobile_push_subscriptions p
      JOIN sessions s ON s.id=p.session_id JOIN users u ON u.id=s.user_id
      JOIN community_members cm ON cm.user_id=u.id WHERE cm.community_id=?`).all(message.community_id)
      .filter(user=>{
        const pinged=everyone||tokens.has(String(user.id))||tokens.has(user.public_id)||(message.reply_ping&&message.reply_user===user.id)||
          (roleIds.size&&db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(message.community_id,user.id).some(role=>roleIds.has(role.role_id)));
        if(!pinged||!can(message.community_id,user.id,'viewChannel',message.channel_id)||!can(message.community_id,user.id,'readHistory',message.channel_id))return false;
        const row=db.prepare('SELECT settings_json FROM community_user_preferences WHERE community_id=? AND user_id=?').get(message.community_id,user.id);
        const prefs=JSON.parse(row?.settings_json||'{}'),channel=prefs.channelOptions?.[message.channel_id]||{};
        return !prefs.mute&&channel.muteUntil!==1&&Number(channel.muteUntil||0)<=Date.now()&&(channel.notificationLevel&&channel.notificationLevel!=='inherit'?channel.notificationLevel:prefs.notificationLevel||(quiet?'nothing':'mentions'))!=='nothing';
      }).map(user=>user.id);
    return {sender:message.user_id,ids,chat:`channel:${message.channel_id}`,setting:'notifyMentions',title:`${message.server_name} - #${message.channel_name}`,icon:message.server_icon,body:firstLine(withNames(message.content,
      id=>db.prepare('SELECT u.display_name AS name FROM users u JOIN community_members m ON m.user_id=u.id WHERE m.community_id=? AND (u.id=? OR u.public_id=?)').get(message.community_id,Number(id),id),
      id=>db.prepare('SELECT name FROM community_roles WHERE community_id=? AND id=?').get(message.community_id,Number(id))))||'You were mentioned in a server.',url:`/channels/${message.server_public}/${message.channel_public}?pushChannel=1`};
  }

  // A temporary push-service error may be retried; events are dropped after three attempts or one day.
  if(!db.prepare('PRAGMA table_info(mobile_push_events)').all().some(column=>column.name==='attempts'))db.exec('ALTER TABLE mobile_push_events ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0');
  let busy=false;
  // Poll often: events are inserted by database triggers the moment a message is saved, so waiting seconds only adds delay.
  setInterval(async()=>{
    if(busy)return;
    busy=true;
    try{
      const events=db.prepare("SELECT * FROM mobile_push_events WHERE attempts<3 AND created_at>=datetime('now','-1 day') ORDER BY id LIMIT 50").all();
      if(events.length)db.prepare("DELETE FROM mobile_push_events WHERE created_at<datetime('now','-1 day')").run();
      for(const event of events){
        try{
          const target=audience(event);
          if(target){
            const deliveries=[];
            for(const [id,content] of [...target.ids.map(id=>[id,target]),...(target.requests?.ids||[]).map(id=>[id,target.requests])]){
              if(id===target.sender||blocked(target.sender,id)||['banned','suspended'].includes(moderationFor(id)?.status))continue;
              // Don't buzz the phone for a chat the user currently has open and visible.
              if(target.chat&&viewingChat(id,target.chat))continue;
              // No phone notifications while the person has Mooted open and visible on any device.
              if(appVisible(id))continue;
              const subscriptions=db.prepare(`SELECT p.*,u.settings_json,u.disabled,u.status FROM mobile_push_subscriptions p
                JOIN sessions s ON s.id=p.session_id JOIN users u ON u.id=s.user_id WHERE s.user_id=? AND s.expires_at>?`).all(id,new Date().toISOString());
              for(const subscription of subscriptions){
                const settings=JSON.parse(subscription.settings_json||'{}');
                if(subscription.disabled||subscription.status==='dnd'||settings.quietHours||settings[target.setting]===false)continue;
                deliveries.push(send(subscription,content));
              }
            }
            await Promise.all(deliveries);
          }
          db.prepare('DELETE FROM mobile_push_events WHERE id=?').run(event.id);
        }catch(error){
          console.error('Mobile push delivery failed:',error.code||error.name);
          db.prepare('UPDATE mobile_push_events SET attempts=attempts+1 WHERE id=?').run(event.id);
          db.prepare('DELETE FROM mobile_push_events WHERE id=? AND attempts>=3').run(event.id);
        }
      }
    }catch(error){console.error('Mobile push processing failed:',error.code||error.name)}
    finally{busy=false}
  },300).unref();
}
