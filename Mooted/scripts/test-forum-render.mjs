// A forum channel: the list of posts, one post, the sort menu and the form for a new post.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {clientSource,openClient,renderWith} from './source.mjs';

const now=new Date().toISOString();
const post={id:1,title:'A new discussion',content:'A place for the community to talk.',tags:['Chat'],author:{id:1,displayName:'Alex',username:'alex'},createdAt:now,updatedAt:now,lastActivityAt:now,replies:[{id:2,userId:1,displayName:'Alex',username:'alex',content:'Hello everyone',createdAt:now,updatedAt:now,reactions:[],canEdit:true,canDelete:true}],replyCount:1,reactions:[{emoji:'👍',count:1,reacted:true,reactors:[]}],following:true,canEdit:true,canManage:true};
const settings={defaultLayout:'list',tags:['Chat'],defaultReaction:'👍'},detail={community:{id:1,name:'Test community',settings:{}},members:[],roles:[],channels:[],permissions:{createForumPosts:true,sendForumMessages:true,addReactions:true}};
const client=await openClient();
try{
 const {ForumChannelView}=await client.load('src/app/forum.jsx');
 const show=states=>renderWith(React,()=>renderToStaticMarkup(React.createElement(ForumChannelView,{channel:{id:1,name:'general-forum',kind:'forum',forum:settings},detail,user:{id:1,displayName:'Alex',username:'alex',settings:{}}})),'ForumChannelView',{data:{posts:[post],settings},...states});
 const list=show({}),thread=show({open:post}),sort=show({sortMenu:true}),create=show({creating:true});
 assert.ok(list.includes('A new discussion')&&list.includes('Sort &amp; view'));assert.ok(!list.includes('Hello everyone'),'Replies stay inside the post');
 assert.ok(thread.includes('forum-thread')&&thread.includes('Hello everyone'));
 assert.ok(sort.length>list.length&&!list.includes('forum-sort-menu')&&sort.includes('forum-sort-menu'));
 assert.ok(create.length>list.length,'The form for a new post opens in the list');
 console.log('Forum list, thread, sort menu and inline composer render checks passed.');
}finally{await client.close()}
assert.match(clientSource(),/createPortal\(<div className="community-mode message-reaction-overlay"/,'Message reaction picker must escape thread clipping');
