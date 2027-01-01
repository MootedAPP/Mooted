import {freePort} from './start-test-server.mjs';
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from 'ws'

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const fixture=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-live-'))
const port=await freePort()
let server
const sockets=[]
try{
  server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,NODE_ENV:'test',PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:fixture,MOOTED_PURPLE:'900000000001',MOOTED_ADMIN_IDS:'900000000001',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']})
  await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Test server did not start')),10000)
    server.once('exit',code=>{clearTimeout(timeout);reject(new Error(`Server exited: ${code}`))})
    server.stderr.on('data',data=>console.error(String(data)))
    server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timeout);resolve()}})
  })
  const api=async(endpoint,{cookie,method='GET',body}={})=>fetch(`http://127.0.0.1:${port}/api${endpoint}`,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
  const account=async username=>{
    const response=await api('/register',{method:'POST',body:{email:`${username}@example.test`,username,displayName:username,password:'test-password-123',birthday:'2000-01-01'}})
    assert.equal(response.status,201)
    return response.headers.get('set-cookie').split(';')[0]
  }
  const cookie=await account('liveuser'),otherCookie=await account('otheruser')
  assert.equal((await api('/account/standing')).status,401);const standing=await api('/account/standing',{cookie});assert.equal(standing.status,200);assert.equal((await standing.json()).level,0);

  const timeDraft=await api('/me',{cookie,method:'PATCH',body:{profileTimeZone:'Europe/London',profileTimeEnabled:false}});assert.equal(timeDraft.status,200);assert.equal((await timeDraft.json()).user.localTimeOffset,null);
  const timeEnabled=await api('/me',{cookie,method:'PATCH',body:{profileTimeEnabled:true}});assert.equal(typeof (await timeEnabled.json()).user.localTimeOffset,'number');
  assert.equal((await api('/me',{cookie,method:'PATCH',body:{profileTimeZone:'invalid/zone'}})).status,400);
  const timeDisabled=await api('/me',{cookie,method:'PATCH',body:{profileTimeEnabled:false}});assert.equal((await timeDisabled.json()).user.localTimeOffset,null);

  const staffCookie=await account('Morgan')
  const Database=(await import('better-sqlite3')).default
  // Staff are named by public ID in MOOTED_PURPLE, so this account takes the ID the server was started with.
  const staffDb=new Database(path.join(fixture,'mooted.db'))
  try{staffDb.prepare("UPDATE users SET public_id='900000000001' WHERE username='morgan' COLLATE NOCASE").run()}finally{staffDb.close()}
  const liveUser=(await (await api('/me',{cookie})).json()).user
  assert.equal(liveUser.entitlements,undefined);assert.equal(liveUser.subscription,undefined)
  // The paid plan is gone: nothing about buying, gifting or managing it answers any more.
  for(const [method,path,who] of [['GET','/me/subscription',cookie],['POST','/gifts/redeem',cookie],['GET','/gifts/inventory',cookie],['POST','/staff/gifts',staffCookie],['PATCH',`/staff/users/${liveUser.id}/subscription`,staffCookie],['POST',`/staff/users/${liveUser.id}/plus`,staffCookie],['POST','/webhooks/kofi',cookie]])assert.equal((await api(path,{cookie:who,method,...(method==='GET'?{}:{body:{}})})).status,404,path)
  assert.equal((await api('/me/banner',{cookie,method:'POST'})).status,400)
  assert.equal((await api('/me',{cookie,method:'PATCH',body:{aboutMe:'x'.repeat(600)}})).status,200)
  assert.equal((await (await api('/me',{cookie})).json()).user.settings.aboutMe.length,300)
  const sharp=(await import('sharp')).default
  const form=new FormData();form.append('banner',new Blob([await sharp({create:{width:100,height:100,channels:3,background:'#6655aa'}}).png().toBuffer()],{type:'image/png'}),'banner.png')
  const bannerResponse=await fetch(`http://127.0.0.1:${port}/api/me/banner`,{method:'POST',headers:{Cookie:cookie},body:form})
  assert.equal(bannerResponse.status,200)
  assert.ok((await bannerResponse.json()).user.bannerUrl.startsWith('/community-uploads/'))
  assert.equal((await api('/settings',{cookie,method:'PATCH',body:{aboutMe:'x'.repeat(600)}})).status,200)
  assert.equal((await (await api('/me',{cookie})).json()).user.settings.aboutMe.length,300)
  assert.equal((await api('/me/banner',{cookie,method:'DELETE'})).status,204)
  assert.equal((await api('/staff/users/'+liveUser.id+'/badges',{cookie:staffCookie,method:'PATCH',body:{badges:['staff']}})).status,200);assert.equal((await api('/staff/users',{cookie})).status,403,'The staff badge is only a picture and gives no access');await api('/staff/users/'+liveUser.id+'/badges',{cookie:staffCookie,method:'PATCH',body:{badges:[]}});
  await new Promise(resolve=>setTimeout(resolve,350));
  console.log('No paid plan, shared limits, banner upload and profile validation passed.');

  const connect=async cookie=>{
    const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:cookie}})
    sockets.push(socket)
    const messages=[];socket.on('message',raw=>messages.push(JSON.parse(String(raw))))
    await once(socket,'open')
    return messages
  }
  const first=await connect(cookie),second=await connect(cookie),other=await connect(otherCookie)
  const response=await api('/notes',{cookie,method:'POST'})
  assert.equal(response.status,201)
  const notes=`/dms/${(await response.json()).id}/messages`
  assert.equal((await api(notes,{cookie,method:'POST',body:{content:'Live test note'}})).status,201)
  await new Promise(resolve=>setTimeout(resolve,350))
  for(const messages of [first,second])assert.ok(messages.some(message=>message.type==='state-updated'))
  assert.equal(other.some(message=>message.type==='state-updated'),false,'Private notes must not invalidate unrelated accounts')
  assert.equal((await api(notes,{cookie})).status,200)
  assert.equal((await api(notes,{cookie:otherCookie})).status,404,'Nobody else can read the notes')
  const before=first.filter(message=>message.type==='state-updated').length
  assert.equal((await api(notes,{cookie,method:'POST',body:{content:''}})).status,400)
  await new Promise(resolve=>setTimeout(resolve,250))
  assert.equal(first.filter(message=>message.type==='state-updated').length,before)
  const createdCommunity=await api('/communities',{cookie,method:'POST',body:{name:'Report Test Community'}})
  assert.equal(createdCommunity.status,201)
  const communityId=(await createdCommunity.json()).community.id
  const otherUser=(await (await api('/me',{cookie:otherCookie})).json()).user
  const dmDb=new Database(path.join(fixture,'mooted.db'))
  // Friends, so the direct message is delivered straight away instead of waiting as a request.
  try{dmDb.prepare('INSERT INTO friendships(user_one_id,user_two_id) VALUES(?,?)').run(...[liveUser.id,otherUser.id].sort((a,b)=>a-b));dmDb.prepare("INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(communityId,otherUser.id);const everyone=dmDb.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(communityId);dmDb.prepare('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,otherUser.id,everyone.id)}finally{dmDb.close()}
  const dmResponse=await api('/dms',{cookie,method:'POST',body:{userId:otherUser.id}})
  assert.equal(dmResponse.status,201)
  const dmId=(await dmResponse.json()).id
  const messageResponse=await api(`/dms/${dmId}/messages`,{cookie,method:'POST',body:{content:'DM sending regression'}})
  assert.equal(messageResponse.status,201)
  const messageId=(await messageResponse.json()).id
  assert.equal((await api(`/dms/${dmId}/messages`,{cookie:otherCookie,method:'POST',body:{content:'Reply sending regression',replyToId:messageId}})).status,201)
  const received=(await (await api(`/dms/${dmId}/messages`,{cookie:otherCookie})).json()).messages
  assert.ok(received.some(message=>message.content==='DM sending regression'))
  assert.ok(received.some(message=>message.replyToId===messageId))
  console.log('DM delivery and replies passed for both conversation participants.')
  const forumChannelResponse=await api(`/communities/${communityId}/channels`,{cookie,method:'POST',body:{name:'Forum Test',kind:'forum'}})
  assert.equal(forumChannelResponse.status,201)
  const forumDetail=(await (await api(`/communities/${communityId}`,{cookie})).json())
  const forum=forumDetail.channels.find(channel=>channel.kind==='forum')
  assert.ok(forum)
  assert.equal((await api(`/channels/${forum.id}/forum-settings`,{cookie,method:'PATCH',body:{tags:['Help','Chat'],requireTag:true,defaultReaction:'👍'}})).status,204)
  const postUrl=`/channels/${forum.id}/forum-posts`
  assert.equal((await api(postUrl,{cookie,method:'POST',body:{title:'Test post',content:'Hello',tags:[]}})).status,400)
  const createPost=await api(postUrl,{cookie,method:'POST',body:{title:'Test post',content:'Hello',tags:['Help']}})
  assert.equal(createPost.status,201)
  const post=(await createPost.json()).post
  assert.ok(post.following)
  assert.equal((await api(`/forum-posts/${post.id}`,{cookie,method:'PATCH',body:{tags:[]}})).status,400)
  assert.equal((await api(`/forum-posts/${post.id}/preferences`,{cookie,method:'PATCH',body:{muted:true}})).status,200)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts[0].muted,true)
  assert.equal((await api(`/forum-posts/${post.id}/follow`,{cookie,method:'POST'})).status,200)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts[0].following,false)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST'})).status,200)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts[0].reaction.count,1)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST'})).status,200)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts[0].reaction,null)
  assert.equal((await api(`/channels/${forum.id}/forum-settings`,{cookie,method:'PATCH',body:{defaultReaction:''}})).status,204)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST',body:{emoji:'🔥'}})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie:otherCookie,method:'POST',body:{emoji:'🔥'}})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST',body:{emoji:'❤️'}})).status,200)
  const reactions=(await (await api(postUrl,{cookie})).json()).posts[0].reactions
  assert.equal(reactions.length,2)
  assert.equal(reactions.find(reaction=>reaction.emoji==='🔥').count,2)
  assert.ok(reactions.every(reaction=>reaction.reacted))
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST',body:{emoji:'🔥'}})).status,200)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts[0].reactions.find(reaction=>reaction.emoji==='🔥').count,1)
  assert.equal((await api(`/forum-posts/${post.id}/react`,{cookie,method:'POST',body:{emoji:'invalid'}})).status,400)
  assert.equal((await api(`/forum-posts/${post.id}/follow`,{cookie,method:'POST'})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}/preferences`,{cookie,method:'PATCH',body:{muted:false}})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}/replies`,{cookie:otherCookie,method:'POST',body:{content:'Forum reply'}})).status,201)
  const replyPost=(await (await api(postUrl,{cookie})).json()).posts[0]
  assert.equal(replyPost.replyCount,1)
  await new Promise(resolve=>setTimeout(resolve,50))
  assert.ok(first.some(message=>message.type==='forum-reply'&&message.postId===post.id))
  const replyId=replyPost.replies[0].id
  assert.equal(replyPost.replies[0].pinned,false)
  assert.equal(replyPost.replies[0].updatedAt,replyPost.replies[0].createdAt)
  assert.equal((await api(`/forum-replies/${replyId}/reactions`,{cookie,method:'PUT',body:{emoji:'👍'}})).status,204)
  const reactedReply=(await (await api(postUrl,{cookie})).json()).posts.find(item=>item.id===post.id).replies[0]
  assert.equal(reactedReply.reactions[0].count,1)
  assert.ok(reactedReply.reactions[0].reacted)
  assert.equal(reactedReply.reactions[0].reactors[0].id,liveUser.id)
  assert.equal((await api(`/forum-posts/${post.id}/reactions`,{cookie,method:'PUT',body:{emoji:'🎉'}})).status,200)
  assert.equal((await api(`/forum-replies/${replyId}`,{cookie,method:'PATCH',body:{pinned:true}})).status,200)
  assert.ok((await (await api(postUrl,{cookie})).json()).posts.find(item=>item.id===post.id).replies[0].pinned)
  assert.equal((await (await api(postUrl,{cookie})).json()).posts.find(item=>item.id===post.id).replies[0].updatedAt,replyPost.replies[0].createdAt)
  assert.equal((await api(`/forum-replies/${replyId}`,{cookie:otherCookie,method:'PATCH',body:{pinned:false}})).status,403)
  assert.equal((await api(`/forum-posts/${post.id}/replies`,{cookie,method:'POST',body:{content:'Quoted reply',replyToId:replyId}})).status,201)
  const quote=(await (await api(postUrl,{cookie})).json()).posts.find(item=>item.id===post.id).replies.find(item=>item.content==='Quoted reply')
  assert.equal(quote.replyToId,replyId)
  assert.equal(quote.replyContent,'Forum reply')
  assert.equal((await api('/reports',{cookie,method:'POST',body:{forumReplyId:replyId,communityId,reportedUserId:otherUser.id,reason:'Spam'}})).status,201)
  assert.equal((await api(`/forum-replies/${replyId}`,{cookie:otherCookie,method:'PATCH',body:{content:'Edited reply'}})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}`,{cookie,method:'PATCH',body:{locked:true,pinned:true}})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}/replies`,{cookie:otherCookie,method:'POST',body:{content:'Blocked reply'}})).status,403)
  assert.equal((await api(`/forum-posts/${post.id}`,{cookie:staffCookie,method:'PATCH',body:{title:'Not a member'}})).status,404)
  assert.equal((await api(`/forum-posts/${post.id}`,{cookie,method:'PATCH',body:{locked:false,title:'Edited title'}})).status,200)
  const forumImage=await sharp({create:{width:40,height:40,channels:3,background:'#625bea'}}).png().toBuffer()
  const imagePostBody=new FormData();imagePostBody.append('image',new Blob([forumImage],{type:'image/png'}),'forum.png');imagePostBody.append('title','Image post');imagePostBody.append('tags','["Chat"]')
  const imagePostResponse=await fetch(`http://127.0.0.1:${port}/api/channels/${forum.id}/forum-posts/image`,{method:'POST',headers:{Cookie:cookie},body:imagePostBody})
  assert.equal(imagePostResponse.status,201)
  assert.ok((await imagePostResponse.json()).post.imageUrl.startsWith('/community-uploads/'))
  const imageReplyBody=new FormData();imageReplyBody.append('image',new Blob([forumImage],{type:'image/png'}),'reply.png')
  const imageReplyResponse=await fetch(`http://127.0.0.1:${port}/api/forum-posts/${post.id}/replies/image`,{method:'POST',headers:{Cookie:cookie},body:imageReplyBody})
  assert.equal(imageReplyResponse.status,201)
  assert.ok((await imageReplyResponse.json()).post.replies.some(reply=>reply.imageUrl.startsWith('/community-uploads/')))
  assert.equal((await api(`/channels/${forum.id}/forum-settings`,{cookie,method:'PATCH',body:{messageSlowmode:60}})).status,204)
  assert.equal((await api(`/forum-posts/${post.id}/replies`,{cookie:otherCookie,method:'POST',body:{content:'Too soon'}})).status,429)
  assert.equal((await api(`/forum-posts/${post.id}/preferences`,{cookie,method:'PATCH',body:{muted:true}})).status,200)
  const notificationsBefore=first.filter(message=>message.type==='forum-reply').length
  assert.equal((await api(`/channels/${forum.id}/forum-settings`,{cookie,method:'PATCH',body:{messageSlowmode:0,postSlowmode:60}})).status,204)
  assert.equal((await api(`/forum-posts/${post.id}/replies`,{cookie:otherCookie,method:'POST',body:{content:'Muted notification check'}})).status,201)
  await new Promise(resolve=>setTimeout(resolve,50))
  assert.equal(first.filter(message=>message.type==='forum-reply').length,notificationsBefore)
  assert.equal((await api(postUrl,{cookie:otherCookie,method:'POST',body:{title:'Member post',content:'Hello',tags:['Chat']}})).status,201)
  assert.equal((await api(postUrl,{cookie:otherCookie,method:'POST',body:{title:'Too soon',content:'Hello',tags:['Chat']}})).status,429)
  assert.equal((await api(`/forum-replies/${replyId}`,{cookie:otherCookie,method:'DELETE'})).status,200)
  assert.equal((await api(`/forum-posts/${post.id}`,{cookie,method:'DELETE'})).status,204)
  assert.ok(!(await (await api(postUrl,{cookie})).json()).posts.some(item=>item.id===post.id))
  assert.equal((await api(`/channels/${forum.id}/forum-settings`,{cookie,method:'PATCH',body:{tags:['Help','Chat','🐱 Cats']}})).status,204)
  const emojiTaggedResponse=await api(postUrl,{cookie,method:'POST',body:{title:'Emoji tag post',content:'Tags can have emoji',tags:['🐱 Cats']}})
  assert.equal(emojiTaggedResponse.status,201)
  assert.deepEqual((await emojiTaggedResponse.json()).post.tags,['🐱 Cats'])
  assert.ok((await (await api(postUrl,{cookie})).json()).settings.tags.includes('🐱 Cats'))
  console.log('Forum creation, required tags, notifications, follows, reactions, replies, edits, locking, pinning, permission isolation and deletion passed.')
  assert.equal((await api('/reports',{cookie,method:'POST',body:{communityId,reason:'Spam',details:'Community report test'}})).status,201)
  assert.equal((await api('/reports',{cookie:staffCookie,method:'POST',body:{communityId,reason:'Spam'}})).status,403)
  assert.equal((await api('/reports',{cookie,method:'POST',body:{reason:'Spam'}})).status,400)
  const secondLogin=await api('/login',{method:'POST',body:{email:'liveuser@example.test',password:'test-password-123'}})
  assert.equal(secondLogin.status,200)
  const secondCookie=secondLogin.headers.get('set-cookie').split(';')[0]
  const devices=await (await api('/account/sessions',{cookie})).json()
  assert.equal(devices.sessions.length,2)
  assert.equal(devices.sessions.filter(session=>session.current).length,1)
  assert.ok(devices.sessions.every(session=>typeof session.userAgent==='string'&&!('token_hash' in session)))
  const otherSession=devices.sessions.find(session=>!session.current)
  assert.equal((await api(`/account/sessions/${otherSession.id}`,{cookie,method:'DELETE'})).status,204)
  assert.equal((await api('/me',{cookie:secondCookie})).status,401)
  assert.equal((await api('/me',{cookie})).status,200)
  assert.equal((await api('/account/sessions',{cookie,method:'DELETE'})).status,204)
  assert.equal((await api('/me',{cookie})).status,401)
  assert.equal((await api('/me',{cookie:otherCookie})).status,200)
  console.log('Authenticated two-tab WebSocket updates, private recipient isolation, and failed mutation checks passed.')
  console.log('Device listing, individual logout, logout-all, and account isolation checks passed.')
}finally{
  for(const socket of sockets)socket.terminate()
  if(server&&server.exitCode===null){const exited=once(server,'exit');server.kill();await exited}
  await fs.rm(fixture,{recursive:true,force:true,maxRetries:10,retryDelay:200}).catch(error=>console.warn('Could not remove the test folder:',error.message))
}
