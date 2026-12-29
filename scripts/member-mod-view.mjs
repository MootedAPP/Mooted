import {mayOpenModView,mayModerateTarget} from '../src/mod-permissions.js';
import {botOwnRole,BOT_OWN_ROLE_ERROR} from '../src/bot-own-role.js';

export function registerMemberModView(app,{db,requireUser,communityPermissions,can,defaultRolePermissions,auditCommunity,notifyCommunity,notifyUsers,disconnectMember=()=>{},removeMember,denyModeration2fa=()=>false}){
  const rolesFor=(communityId,userId)=>db.prepare("SELECT r.id,r.name,r.color,r.position,r.permissions_json FROM community_roles r WHERE r.community_id=? AND (r.name='@everyone' OR r.id IN (SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?)) ORDER BY r.position DESC,r.id").all(communityId,communityId,userId);
  const rank=roles=>Math.max(0,...roles.filter(role=>role.name!=='@everyone').map(role=>Number(role.position)||0));
  function context(req,res){
    const communityId=Number(req.params.id),targetId=Number(req.params.userId),actorId=req.user.id;
    const community=db.prepare('SELECT id,public_id AS publicId,name,owner_id AS ownerId FROM communities WHERE id=?').get(communityId),permissions=communityPermissions(communityId,actorId);
    if(!community||!mayOpenModView(permissions,community.ownerId===actorId)){res.status(403).json({error:'You need a server moderation permission to open Mod View.'});return null;}
    const member=db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.created_at AS createdAt,u.is_bot AS bot,m.joined_at AS joinedAt,m.timeout_until AS timeoutUntil FROM users u JOIN community_members m ON m.user_id=u.id WHERE m.community_id=? AND u.id=?').get(communityId,targetId);
    if(!member){res.status(404).json({error:'This member is no longer in the community.'});return null;}
    const actorRoles=rolesFor(communityId,actorId),roles=rolesFor(communityId,targetId),actorRank=rank(actorRoles),targetPermissions=communityPermissions(communityId,targetId),hierarchy=mayModerateTarget({actorId,targetId,ownerId:community.ownerId,actorRank,targetRank:rank(roles)});
    const actions={kick:hierarchy&&Boolean(permissions.kickMembers),ban:hierarchy&&Boolean(permissions.banMembers),timeout:hierarchy&&!targetPermissions?.administrator&&Boolean(permissions.moderateMembers),roles:hierarchy&&Boolean(permissions.manageRoles)};
    return {communityId,targetId,actorId,community,member,permissions,roles,actorRank,targetPermissions,actions};
  }
  app.get('/api/communities/:id/members/:userId/mod-view',requireUser,(req,res)=>{
    const ctx=context(req,res);if(!ctx)return;
    const {communityId,targetId,actorId,community,member,permissions,roles,targetPermissions,actions}=ctx;
    const visible=db.prepare('SELECT id FROM community_channels WHERE community_id=?').all(communityId).filter(channel=>can(communityId,actorId,'viewChannel',channel.id)&&can(communityId,actorId,'readHistory',channel.id)).map(channel=>channel.id);
    let recent=[],counts={messages:0,links:0,media:0,audit:0};
    if(visible.length){
      const ids=visible.map(()=>'?').join(','),scope=`ch.id IN (${ids})`;
      const activity=`SELECT m.id,'message' AS kind,NULL AS postId,m.content,m.image_url AS imageUrl,m.created_at AS createdAt,ch.id AS channelId,ch.public_id AS channelPublicId,ch.name AS channelName FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id WHERE m.user_id=? AND ${scope}
        UNION ALL SELECT p.id,'post',p.id,p.content,p.image_url,p.created_at,ch.id,ch.public_id,ch.name FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.user_id=? AND ${scope}
        UNION ALL SELECT r.id,'reply',r.post_id,r.content,r.image_url,r.created_at,ch.id,ch.public_id,ch.name FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.user_id=? AND ${scope}`;
      const args=[targetId,...visible,targetId,...visible,targetId,...visible];
      counts={...counts,...db.prepare(`SELECT COUNT(*) AS messages,COALESCE(SUM(content LIKE '%http://%' OR content LIKE '%https://%'),0) AS links,COALESCE(SUM(imageUrl<>''),0) AS media FROM (${activity})`).get(...args)};
      const filter=['links','media'].includes(req.query.activity)?req.query.activity:'messages',where=filter==='links'?"WHERE content LIKE '%http://%' OR content LIKE '%https://%'":filter==='media'?"WHERE imageUrl<>''":'';
      recent=db.prepare(`SELECT * FROM (${activity}) ${where} ORDER BY createdAt DESC,id DESC LIMIT 30`).all(...args);
    }
    const mayAudit=Boolean(permissions.viewAuditLog),auditWhere="community_id=? AND (actor_id=? OR target=? OR target=?)",auditArgs=[communityId,targetId,String(targetId),member.username];
    const audit=mayAudit?db.prepare(`SELECT id,action,target,details,created_at AS createdAt FROM community_audit_log WHERE ${auditWhere} ORDER BY id DESC LIMIT 30`).all(...auditArgs):null;
    if(mayAudit)counts.audit=db.prepare(`SELECT COUNT(*) AS total FROM community_audit_log WHERE ${auditWhere}`).get(...auditArgs).total;
    const ownRole=botOwnRole(db,communityId,targetId),heldOwnRole=roles.some(role=>role.id===ownRole)?ownRole:null;
    const availableRoles=actions.roles?db.prepare("SELECT id,name,color,position,permissions_json FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC,id").all(communityId).filter(role=>role.id!==heldOwnRole&&(actorId===community.ownerId||role.position<ctx.actorRank)&&Object.entries(JSON.parse(role.permissions_json||'{}')).every(([key,value])=>!value||permissions[key])).map(({permissions_json,...role})=>role):[];
    const permissionKeys=[...new Set([...Object.keys(defaultRolePermissions),'administrator','manageChannels','manageCommunity','manageMessages','manageRoles','manageForumPosts','moderateMembers','kickMembers','banMembers','viewAuditLog',...Object.keys(targetPermissions||{}),...roles.flatMap(role=>Object.keys(JSON.parse(role.permissions_json||'{}')))])];
    res.json({community,member:{...member,bot:Boolean(member.bot)},roles:roles.filter(role=>role.name!=='@everyone').map(({permissions_json,...role})=>role),permissions:permissionKeys.filter(key=>targetPermissions?.[key]),counts,recent,audit,actions,availableRoles});
  });
  app.post('/api/communities/:id/members/:userId/mod-action',requireUser,(req,res)=>{
    const ctx=context(req,res);if(!ctx)return;
    const {communityId,targetId,actorId,actions,roles}=ctx,action=req.body.action,reason=String(req.body.reason||'').trim().slice(0,300);
    if(!['kick','ban','timeout','roles'].includes(action)||!actions[action])return res.status(403).json({error:'You do not have permission to perform this action on this member.'});
    // The community's "Require 2FA for moderation" setting covers kick, ban and timeout; the server answers the request when it refuses.
    if(action!=='roles'&&denyModeration2fa(req,res,communityId))return;
    if(action==='timeout'){
      const minutes=Number(req.body.minutes);if(![0,1,5,10,60,1440,10080,40320].includes(minutes))return res.status(400).json({error:'Choose a valid timeout duration.'});
      db.prepare('UPDATE community_members SET timeout_until=? WHERE community_id=? AND user_id=?').run(minutes?new Date(Date.now()+minutes*60000).toISOString():'',communityId,targetId);
      auditCommunity(communityId,actorId,minutes?'MEMBER_TIMEOUT':'MEMBER_TIMEOUT_REMOVE',String(targetId),JSON.stringify({minutes,reason}));
    }else if(action==='roles'){
      if(!Array.isArray(req.body.roleIds))return res.status(400).json({error:'Choose valid roles.'});
      const requested=[...new Set(req.body.roleIds.map(Number))],all=db.prepare('SELECT id,name,position,permissions_json FROM community_roles WHERE community_id=?').all(communityId),previous=roles.filter(role=>role.name!=='@everyone').map(role=>role.id),changed=all.filter(role=>requested.includes(role.id)!==previous.includes(role.id));
      const ownRole=botOwnRole(db,communityId,targetId);if(ownRole&&previous.includes(ownRole)&&!requested.includes(ownRole))return res.status(400).json({error:BOT_OWN_ROLE_ERROR});
      if(requested.some(id=>!all.some(role=>role.id===id&&role.name!=='@everyone'))||changed.some(role=>role.name==='@everyone'||actorId!==ctx.community.ownerId&&role.position>=ctx.actorRank||Object.entries(JSON.parse(role.permissions_json||'{}')).some(([key,value])=>value&&!ctx.permissions[key])))return res.status(403).json({error:'You can only change roles below your highest role and within your permissions.'});
      db.transaction(()=>{for(const role of changed){if(requested.includes(role.id))db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,targetId,role.id);else db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=? AND role_id=?').run(communityId,targetId,role.id)}})();
      auditCommunity(communityId,actorId,'MEMBER_ROLES_UPDATE',String(targetId),reason);
    }else{
      // removeMember is the server's shared removal: roles, personal overrides and the community profile go with the membership.
      db.transaction(()=>{if(action==='ban')db.prepare('INSERT OR REPLACE INTO community_bans(community_id,user_id,moderator_id,reason) VALUES(?,?,?,?)').run(communityId,targetId,actorId,reason);removeMember(communityId,targetId)})();
      auditCommunity(communityId,actorId,action==='ban'?'MEMBER_BAN':'MEMBER_KICK',String(targetId),reason);
    }
    if(['kick','ban'].includes(action)||action==='timeout'&&Number(req.body.minutes)>0)disconnectMember(communityId,targetId);
    notifyCommunity(communityId,{type:'communities-updated',communityId});notifyUsers([targetId],{type:'communities-updated',communityId});res.json({ok:true});
  });
}
