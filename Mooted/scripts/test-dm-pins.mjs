// Pinned messages, older-message context and read positions in direct messages, against the real server.
import assert from 'node:assert/strict';
import {startTestServer} from './start-test-server.mjs';

const {db,api,account,stop}=await startTestServer('dm-pins');
try{
  const owner=account('owner'),member=account('member',{display_name:'Member'}),outsider=account('outsider');
  const conversation=isGroup=>{
    const id=Number(db.prepare('INSERT INTO direct_conversations(owner_id,is_group,name) VALUES(?,?,?)').run(owner.id,isGroup,isGroup?'Group':'').lastInsertRowid);
    for(const user of [owner,member])db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)').run(id,user.id);
    return id;
  };
  const group=conversation(1),direct=conversation(0),insert=db.prepare('INSERT INTO direct_messages(id,conversation_id,user_id,content,pinned) VALUES(?,?,?,?,?)');
  db.transaction(()=>{for(let id=1;id<=450;id++)insert.run(id,group,member.id,'Message '+id,id===440?1:0)})();
  insert.run(500,direct,owner.id,'Private message',1);
  const call=(who,method,url,body)=>api('/dms/'+url,{cookie:who.cookie,method,body});
  const readTo=()=>db.prepare('SELECT last_read_message_id AS id FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(group,owner.id).id;

  assert.equal((await call(outsider,'GET',`${group}/pins`)).status,404);
  const pins=await call(member,'GET',`${group}/pins`);assert.equal(pins.data.messages.length,1);assert.equal(pins.data.messages[0].id,440);assert.equal(pins.data.messages[0].displayName,'Member');
  assert.equal((await call(outsider,'GET',`${group}/messages`)).status,404);
  assert.equal((await call(member,'GET',`${group}/messages?around=440`)).data.messages.some(message=>message.id===440),true);
  assert.equal((await call(member,'GET',`${group}/messages?around=500`)).data.messages.some(message=>message.id===500),false,'A message from another conversation is never shown');
  assert.equal((await call(member,'PATCH',`${group}`,{name:'New group name'})).status,204);
  assert.equal(db.prepare('SELECT name FROM direct_conversations WHERE id=?').get(group).name,'New group name');
  assert.equal((await call(outsider,'PATCH',`${group}`,{name:'Unauthorized'})).status,404);
  assert.equal((await call(member,'PATCH',`${direct}`,{name:'Not a group'})).status,403);
  const recent=(await call(owner,'GET',`${group}/messages`)).data.messages;
  assert.equal(recent.length,300);assert.equal(recent[0].id,151);assert.equal(recent.at(-1).id,450,'Latest incoming messages are included');
  await call(owner,'PATCH',`${group}`,{read:true,lastReadMessageId:440});
  assert.equal(readTo(),440,'Only fetched messages are marked read');
  await call(owner,'PATCH',`${group}`,{read:true,lastReadMessageId:100});
  assert.equal(readTo(),440,'Older reads do not move the cursor backwards');
  assert.equal((await call(owner,'PATCH',`${group}`,{read:true,lastReadMessageId:-1})).status,400);
  await call(owner,'PATCH',`${group}`,{read:true,lastReadMessageId:9999});
  assert.equal(readTo(),450,'Read cursor cannot move past the latest message');
  console.log('DM/group pins, older-message context, membership restrictions and group editing checks passed.');
}finally{await stop()}
