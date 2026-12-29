// Extra gateway events for moderation and logging bots:
//   MESSAGE_REACTION_ADD / MESSAGE_REACTION_REMOVE   someone reacts or removes a reaction (Read message history)
//   MEMBER_UPDATE                                    a member's roles, nickname or timeout changed (Server Members intent)
//   MEMBER_BAN_REMOVE                                a ban was lifted (Server Members intent)
//   CHANNEL_CREATE / CHANNEL_UPDATE / CHANNEL_DELETE (View channels, for that channel)
//   ROLE_CREATE / ROLE_UPDATE / ROLE_DELETE          (View channels)
//   FORUM_POST_CREATE / FORUM_REPLY_CREATE           a new post or reply in a forum (Read message history)
//   VOICE_STATE_UPDATE                               someone joins or leaves a voice channel (View channels)
// Like the other events they are written to bot_events by triggers (or, for voice, by the voice socket code) for
// every installation of the community, and filtered per bot when polled. CHANNEL_DELETE is the exception: once the
// channel is gone nobody can tell who could see it, so its trigger runs before the delete, while the channel's
// overrides still exist, and writes the event only for bots that can view the channel at that moment.
// Triggers avoid INSERT OR IGNORE: SQLite applies the outer statement's conflict rule (for example an upsert) to
// statements inside triggers, so a duplicate marker would fail the member's own request.

// can(community, user, permission, channel) from server.js as an SQL expression, for triggers: they cannot call
// JavaScript, and a deleted channel can no longer be checked when its event is polled. It resolves in the same order:
// the owner and Administrator hold everything; otherwise the member's own channel override beats the overrides of
// their roles (any allow beats any deny), which beat the @everyone override, which beats what @everyone and their
// roles grant; and nothing is held in a channel the member cannot view. Role permissions count only when they are
// JSON true, override entries when they are truthy, as in communityPermissions. Timeouts are left out (they never
// take away viewing or reading). `user`, `community` and `channel` are SQL expressions; the perm_ aliases keep a
// table alias in those expressions from being captured in here.
// scripts/test-audit-botapi.mjs compares this with the API's own answers over a few hundred random configurations.
export function channelPermissionSql(permission,{user,community,channel}){
 const set=(json,key)=>`COALESCE(CASE WHEN json_valid(${json}) THEN json_extract(${json},'$.${key}') END NOT IN (0,''),0)`;
 const holds=key=>`(CASE WHEN json_valid(perm_r.permissions_json) THEN json_type(perm_r.permissions_json,'$.${key}') END)='true'`;
 const assigned=`SELECT perm_mr.role_id FROM community_member_roles perm_mr WHERE perm_mr.community_id=${community} AND perm_mr.user_id=${user}`;
 const granted=key=>`(EXISTS(SELECT 1 FROM community_roles perm_r WHERE perm_r.community_id=${community} AND perm_r.name='@everyone' AND ${holds(key)}) OR EXISTS(SELECT 1 FROM community_roles perm_r WHERE perm_r.community_id=${community} AND perm_r.id IN (${assigned}) AND ${holds(key)}))`;
 const choice=key=>`CASE WHEN ${set('perm_o.allow_json',key)} THEN 1 WHEN ${set('perm_o.deny_json',key)} THEN 0 END`;
 const resolved=key=>`COALESCE((SELECT ${choice(key)} FROM community_channel_member_overrides perm_o WHERE perm_o.channel_id=${channel} AND perm_o.user_id=${user}),(SELECT CASE WHEN MAX(${set('perm_o.allow_json',key)}) THEN 1 WHEN MAX(${set('perm_o.deny_json',key)}) THEN 0 END FROM community_channel_overrides perm_o JOIN community_roles perm_r ON perm_r.id=perm_o.role_id WHERE perm_o.channel_id=${channel} AND perm_r.community_id=${community} AND perm_r.name<>'@everyone' AND perm_r.id IN (${assigned})),(SELECT ${choice(key)} FROM community_channel_overrides perm_o JOIN community_roles perm_r ON perm_r.id=perm_o.role_id WHERE perm_o.channel_id=${channel} AND perm_r.community_id=${community} AND perm_r.name='@everyone'),${granted(key)})`;
 return `(EXISTS(SELECT 1 FROM community_members perm_m WHERE perm_m.community_id=${community} AND perm_m.user_id=${user}) AND ((SELECT perm_c.owner_id FROM communities perm_c WHERE perm_c.id=${community})=${user} OR ${granted('administrator')} OR (${[...new Set(['viewChannel',permission])].map(resolved).join(' AND ')})))`;
}

export function registerBotEvents({db}){
 db.exec(`CREATE TABLE IF NOT EXISTS bot_member_dirty(community_id INTEGER NOT NULL,user_id INTEGER NOT NULL,PRIMARY KEY(community_id,user_id));
 CREATE INDEX IF NOT EXISTS community_roles_community_idx ON community_roles(community_id,name);`);
 // The bots of a community that hold a permission in one of its channels right now.
 const installsWith=(permission,community,channel)=>`SELECT i.application_id,i.community_id FROM bot_installations i JOIN developer_bots b ON b.application_id=i.application_id WHERE i.community_id=${community} AND ${channelPermissionSql(permission,{user:'b.user_id',community,channel})}`;
 const installs=(community)=>`SELECT i.application_id,i.community_id FROM bot_installations i WHERE i.community_id=${community}`;
 const channelJson=ref=>`json_object('id',${ref}.id,'communityId',${ref}.community_id,'name',${ref}.name,'kind',${ref}.kind,'topic',${ref}.topic,'categoryId',${ref}.category_id,'position',${ref}.position,'slowmode',${ref}.slowmode)`;
 const roleJson=ref=>`json_object('id',${ref}.id,'communityId',${ref}.community_id,'name',${ref}.name,'color',${ref}.color,'position',${ref}.position,'permissions',json(CASE WHEN json_valid(${ref}.permissions_json) THEN ${ref}.permissions_json ELSE '{}' END),'mentionable',${ref}.mentionable,'hoist',${ref}.hoisted)`;
 // Reaction events, like message events, are stored only for bots that can read the channel right now.
 const readers=channelPermissionSql('readHistory',{user:'b.user_id',community:'i.community_id',channel:'m.channel_id'});
 const forumReaders=channelPermissionSql('readHistory',{user:'b.user_id',community:'i.community_id',channel:'c.id'});
 const triggers=['bot_forum_post_insert','bot_forum_reply_insert','bot_reaction_insert','bot_reaction_delete','bot_ban_delete','bot_channel_insert','bot_channel_update','bot_channel_delete','bot_role_insert','bot_role_update','bot_role_delete','bot_member_dirty_role_insert','bot_member_dirty_role_delete','bot_member_dirty_timeout','bot_member_dirty_nick_insert','bot_member_dirty_nick_update'];
 db.exec(triggers.map(name=>`DROP TRIGGER IF EXISTS ${name};`).join('')+`
 CREATE TRIGGER bot_forum_post_insert AFTER INSERT ON community_forum_posts BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,c.id,'FORUM_POST_CREATE',json_object('id',NEW.id,'channelId',c.id,'communityId',i.community_id,'userId',NEW.user_id,'title',NEW.title,'content',NEW.content,'tags',json(CASE WHEN json_valid(NEW.tags_json) THEN NEW.tags_json ELSE '[]' END),'imageUrl',NEW.image_url) FROM community_channels c JOIN bot_installations i ON i.community_id=c.community_id JOIN developer_bots b ON b.application_id=i.application_id WHERE c.id=NEW.channel_id AND ${forumReaders}; END;
 CREATE TRIGGER bot_forum_reply_insert AFTER INSERT ON community_forum_replies BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,c.id,'FORUM_REPLY_CREATE',json_object('id',NEW.id,'postId',NEW.post_id,'channelId',c.id,'communityId',i.community_id,'userId',NEW.user_id,'content',NEW.content,'replyToId',NEW.reply_to_id,'imageUrl',NEW.image_url) FROM community_forum_posts p JOIN community_channels c ON c.id=p.channel_id JOIN bot_installations i ON i.community_id=c.community_id JOIN developer_bots b ON b.application_id=i.application_id WHERE p.id=NEW.post_id AND ${forumReaders}; END;
 CREATE TRIGGER bot_reaction_insert AFTER INSERT ON community_message_reactions BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,m.channel_id,'MESSAGE_REACTION_ADD',json_object('messageId',NEW.message_id,'channelId',m.channel_id,'communityId',i.community_id,'userId',NEW.user_id,'emoji',NEW.emoji,'messageAuthorId',m.user_id) FROM community_messages m JOIN community_channels c ON c.id=m.channel_id JOIN bot_installations i ON i.community_id=c.community_id JOIN developer_bots b ON b.application_id=i.application_id WHERE m.id=NEW.message_id AND ${readers}; END;
 CREATE TRIGGER bot_reaction_delete AFTER DELETE ON community_message_reactions BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,m.channel_id,'MESSAGE_REACTION_REMOVE',json_object('messageId',OLD.message_id,'channelId',m.channel_id,'communityId',i.community_id,'userId',OLD.user_id,'emoji',OLD.emoji,'messageAuthorId',m.user_id) FROM community_messages m JOIN community_channels c ON c.id=m.channel_id JOIN bot_installations i ON i.community_id=c.community_id JOIN developer_bots b ON b.application_id=i.application_id WHERE m.id=OLD.message_id AND ${readers}; END;
 CREATE TRIGGER bot_ban_delete AFTER DELETE ON community_bans BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,0,'MEMBER_BAN_REMOVE',json_object('communityId',i.community_id,'userId',OLD.user_id) FROM (${installs('OLD.community_id')}) i; END;
 CREATE TRIGGER bot_channel_insert AFTER INSERT ON community_channels BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,NEW.id,'CHANNEL_CREATE',${channelJson('NEW')} FROM (${installs('NEW.community_id')}) i; END;
 CREATE TRIGGER bot_channel_update AFTER UPDATE OF name,topic,slowmode,category_id,kind ON community_channels WHEN OLD.name IS NOT NEW.name OR OLD.topic IS NOT NEW.topic OR OLD.slowmode IS NOT NEW.slowmode OR OLD.category_id IS NOT NEW.category_id OR OLD.kind IS NOT NEW.kind BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,NEW.id,'CHANNEL_UPDATE',json_set(${channelJson('NEW')},'$.previous',json_object('name',OLD.name,'topic',OLD.topic,'slowmode',OLD.slowmode,'categoryId',OLD.category_id)) FROM (${installs('NEW.community_id')}) i; END;
 CREATE TRIGGER bot_channel_delete BEFORE DELETE ON community_channels BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,0,'CHANNEL_DELETE',${channelJson('OLD')} FROM (${installsWith('viewChannel','OLD.community_id','OLD.id')}) i; END;
 CREATE TRIGGER bot_role_insert AFTER INSERT ON community_roles WHEN NEW.name<>'@everyone' BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,0,'ROLE_CREATE',${roleJson('NEW')} FROM (${installs('NEW.community_id')}) i; END;
 CREATE TRIGGER bot_role_update AFTER UPDATE OF name,color,permissions_json,mentionable,hoisted ON community_roles WHEN OLD.name IS NOT NEW.name OR OLD.color IS NOT NEW.color OR OLD.permissions_json IS NOT NEW.permissions_json OR OLD.mentionable IS NOT NEW.mentionable OR OLD.hoisted IS NOT NEW.hoisted BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,0,'ROLE_UPDATE',json_set(${roleJson('NEW')},'$.previous',json_object('name',OLD.name,'color',OLD.color)) FROM (${installs('NEW.community_id')}) i; END;
 CREATE TRIGGER bot_role_delete AFTER DELETE ON community_roles BEGIN INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT i.application_id,i.community_id,0,'ROLE_DELETE',${roleJson('OLD')} FROM (${installs('OLD.community_id')}) i; END;
 CREATE TRIGGER bot_member_dirty_role_insert AFTER INSERT ON community_member_roles WHEN EXISTS(SELECT 1 FROM bot_installations WHERE community_id=NEW.community_id) BEGIN INSERT INTO bot_member_dirty SELECT NEW.community_id,NEW.user_id WHERE NOT EXISTS(SELECT 1 FROM bot_member_dirty WHERE community_id=NEW.community_id AND user_id=NEW.user_id); END;
 CREATE TRIGGER bot_member_dirty_role_delete AFTER DELETE ON community_member_roles WHEN EXISTS(SELECT 1 FROM bot_installations WHERE community_id=OLD.community_id) BEGIN INSERT INTO bot_member_dirty SELECT OLD.community_id,OLD.user_id WHERE NOT EXISTS(SELECT 1 FROM bot_member_dirty WHERE community_id=OLD.community_id AND user_id=OLD.user_id); END;
 CREATE TRIGGER bot_member_dirty_timeout AFTER UPDATE OF timeout_until ON community_members WHEN OLD.timeout_until IS NOT NEW.timeout_until AND EXISTS(SELECT 1 FROM bot_installations WHERE community_id=NEW.community_id) BEGIN INSERT INTO bot_member_dirty SELECT NEW.community_id,NEW.user_id WHERE NOT EXISTS(SELECT 1 FROM bot_member_dirty WHERE community_id=NEW.community_id AND user_id=NEW.user_id); END;
 CREATE TRIGGER bot_member_dirty_nick_insert AFTER INSERT ON community_user_preferences WHEN NEW.nickname<>'' AND EXISTS(SELECT 1 FROM bot_installations WHERE community_id=NEW.community_id) BEGIN INSERT INTO bot_member_dirty SELECT NEW.community_id,NEW.user_id WHERE NOT EXISTS(SELECT 1 FROM bot_member_dirty WHERE community_id=NEW.community_id AND user_id=NEW.user_id); END;
 CREATE TRIGGER bot_member_dirty_nick_update AFTER UPDATE OF nickname ON community_user_preferences WHEN OLD.nickname IS NOT NEW.nickname AND EXISTS(SELECT 1 FROM bot_installations WHERE community_id=NEW.community_id) BEGIN INSERT INTO bot_member_dirty SELECT NEW.community_id,NEW.user_id WHERE NOT EXISTS(SELECT 1 FROM bot_member_dirty WHERE community_id=NEW.community_id AND user_id=NEW.user_id); END;`);

 // MEMBER_UPDATE is coalesced: changes made together (for example replacing every role at once) become one event with
 // the member's state afterwards. Members who left in the meantime get no MEMBER_UPDATE (their MEMBER_REMOVE has the roles).
 const memberState=db.prepare(`SELECT m.timeout_until AS timeoutUntil,p.nickname,(SELECT json_group_array(mr.role_id) FROM community_member_roles mr JOIN community_roles r ON r.id=mr.role_id WHERE mr.community_id=m.community_id AND mr.user_id=m.user_id AND r.name<>'@everyone') AS roleIds FROM community_members m LEFT JOIN community_user_preferences p ON p.community_id=m.community_id AND p.user_id=m.user_id WHERE m.community_id=? AND m.user_id=?`);
 const flushMembers=db.transaction(()=>{
  const rows=db.prepare('SELECT community_id,user_id FROM bot_member_dirty LIMIT 500').all();if(!rows.length)return;
  const insert=db.prepare("INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT b.application_id,i.community_id,0,'MEMBER_UPDATE',? FROM bot_installations i JOIN developer_bots b ON b.application_id=i.application_id WHERE i.community_id=? AND b.members_intent=1 AND b.user_id<>?"),clear=db.prepare('DELETE FROM bot_member_dirty WHERE community_id=? AND user_id=?');
  for(const row of rows){clear.run(row.community_id,row.user_id);const state=memberState.get(row.community_id,row.user_id);if(!state)continue;const timeout=state.timeoutUntil&&Date.parse(state.timeoutUntil)>Date.now()?state.timeoutUntil:null;insert.run(JSON.stringify({communityId:row.community_id,userId:row.user_id,roleIds:JSON.parse(state.roleIds||'[]'),nickname:state.nickname||null,timeoutUntil:timeout}),row.community_id,row.user_id)}
 });
 setInterval(()=>{try{flushMembers()}catch{}},500).unref();

 // Voice joins and leaves come from the voice socket (they are not stored anywhere), so server.js reports them here.
 const recordVoice=({communityId,userId,channelId=null,previousChannelId=null})=>{if(!communityId)return;const payload=JSON.stringify({communityId,userId,channelId,previousChannelId});db.prepare("INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) SELECT application_id,community_id,0,'VOICE_STATE_UPDATE',? FROM bot_installations WHERE community_id=?").run(payload,communityId)};

 const MEMBER_EVENTS=['MEMBER_UPDATE','MEMBER_BAN_REMOVE'];
 const COMMUNITY_EVENTS=['CHANNEL_DELETE','ROLE_CREATE','ROLE_UPDATE','ROLE_DELETE','VOICE_STATE_UPDATE'];
 return {flushMembers,recordVoice,MEMBER_EVENTS,COMMUNITY_EVENTS};
}
