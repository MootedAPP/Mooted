// Joining a server with an invite.
import {hasStaffAccess} from '../admin-access.js';
import {offensiveName} from '../name-filter.js';

export function registerJoining({
 db,app,normalize,plusEntitlements,currentUser,requireUser,communityMembership,can,welcomeNewMember,denyPermission,communitySummary,invitesPaused,
 denyPausedInvites,communityLiveCounts,blockedCommunityName,notifyCommunity,auditCommunity
}){
 // Custom invite links (Engagement page): 2-32 characters, "mooted" reserved for staff and verified communities, no profanity, unique across all invite codes.
 app.put('/api/communities/:id/vanity-invite',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   const code=String(req.body.code??'').trim().replace(/^https?:\/\/[^/]+\/invite\//i,'').replace(/\/+$/,'').toLowerCase()
   if(!code){db.prepare("UPDATE communities SET vanity_code='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'VANITY_INVITE_UPDATE','');notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});return res.json({vanityCode:''})}
   if(code.length<2)return res.status(400).json({error:'Your custom invite link must be at least 2 characters long.'})
   if(code.length>32)return res.status(400).json({error:'Your custom invite link can be up to 32 characters long.'})
   if(!/^[a-z0-9_-]+$/.test(code))return res.status(400).json({error:'Use only letters, numbers, dashes and underscores.'})
   if(!community.verified&&/m[o0]{2}t[e3]d/i.test(code)&&!hasStaffAccess(req.user))return res.status(400).json({error:'Only staff and verified servers can use “mooted” in custom invite links.'})
   if(offensiveName(code)||blockedCommunityName(code))return res.status(400).json({error:'That invite link contains language that isn’t allowed.'})
   const taken=db.prepare("SELECT 1 FROM communities WHERE id<>? AND (vanity_code=? COLLATE NOCASE OR invite_code=? COLLATE NOCASE)").get(community.id,code,code)||db.prepare('SELECT 1 FROM community_invites WHERE code=? COLLATE NOCASE').get(code)
   if(taken)return res.status(409).json({error:'That invite link is already taken.'})
   db.prepare('UPDATE communities SET vanity_code=? WHERE id=?').run(code,community.id)
   auditCommunity(community.id,req.user.id,'VANITY_INVITE_UPDATE',code)
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({vanityCode:code})
 })

 app.post('/api/communities/join',requireUser,(req,res)=>{
   const supplied=normalize(req.body.invite)
   const code=supplied.split('/').filter(Boolean).pop()||''
   const invite=db.prepare("SELECT * FROM community_invites WHERE code=? AND (expires_at='' OR expires_at>?) AND (max_uses=0 OR uses<max_uses)").get(code,new Date().toISOString())
   const community=invite?db.prepare('SELECT * FROM communities WHERE id=?').get(invite.community_id):(db.prepare('SELECT * FROM communities WHERE invite_code=?').get(code)||(code?db.prepare("SELECT * FROM communities WHERE vanity_code<>'' AND vanity_code=? COLLATE NOCASE").get(code):null))
   if(!community)return res.status(404).json({error:'That invite is invalid or has expired.'})
   if(db.prepare('SELECT 1 FROM community_bans WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(403).json({error:'You are banned from this community.'})
   if(denyPausedInvites(req,res,community))return
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id)){const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(communityCount>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
   const joinedNow=db.prepare("INSERT OR IGNORE INTO community_members (community_id,user_id,role) VALUES (?,?,'member')").run(community.id,req.user.id).changes>0
   const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id)
   if(everyone)db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(community.id,req.user.id,everyone.id)
   if(joinedNow)welcomeNewMember(community.id,req.user.id)
   // Only a real join uses up an invite or is logged: an existing member could otherwise exhaust a limited invite by re-submitting it.
   if(invite&&joinedNow)db.prepare('UPDATE community_invites SET uses=uses+1 WHERE id=?').run(invite.id)
   if(joinedNow)auditCommunity(community.id,req.user.id,'MEMBER_JOIN',req.user.username,invite?`Invite ${invite.code}`:'Legacy invite')
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({community:communitySummary(community,req.user.id)})
 })

 // Public so the /invite/<code> landing page can show the server to signed-out visitors (rate limited in api-protection.js).
 app.get('/api/invites/:code/preview',(req,res,next)=>currentUser(req)?requireUser(req,res,next):next(),(req,res)=>{
   const code=String(req.params.code||'').trim().slice(0,100),now=new Date().toISOString()
   const invite=db.prepare("SELECT community_id AS communityId FROM community_invites WHERE code=? AND (expires_at='' OR expires_at>?) AND (max_uses=0 OR uses<max_uses)").get(code,now)
   const community=invite
     ?db.prepare('SELECT * FROM communities WHERE id=?').get(invite.communityId)
     :(db.prepare('SELECT * FROM communities WHERE invite_code=?').get(code)||(code?db.prepare("SELECT * FROM communities WHERE vanity_code<>'' AND vanity_code=? COLLATE NOCASE").get(code):null))
   if(!community)return res.status(404).json({error:'This invite is invalid or has expired.'})
   const counts=communityLiveCounts(community.id)
   res.json({
     code,
     community:{
       id:community.id,
       publicId:community.public_id,
       name:community.name,
       iconUrl:community.icon_url||'',
       bannerUrl:community.banner_url||'',
       inviteBackgroundUrl:community.invite_background_url||'',
       createdAt:community.created_at,
       description:community.description||'',
       verified:Boolean(community.verified),
       discoverable:Boolean(JSON.parse(community.settings_json||'{}').discoverable),
       invitesPaused:invitesPaused(community),
       ...counts,
       joined:Boolean(req.user&&communityMembership(community.id,req.user.id)),
     },
   })
 })
}
