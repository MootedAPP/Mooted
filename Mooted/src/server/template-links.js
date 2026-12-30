// Links that make a new server from a template.
import crypto from 'node:crypto';

export function registerTemplateLinks({
 db,app,normalize,plusEntitlements,notifyUsers,requireUser,denyRestricted,can,denyPermission,communitySummary,auditCommunity,communityTemplateSnapshot,
 createCommunityFromSnapshot
}){
 app.get('/api/communities/:id/templates',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
   const templates=db.prepare('SELECT id,code,name,description,usage_count AS usageCount,created_at AS createdAt,updated_at AS updatedAt FROM community_templates WHERE community_id=? ORDER BY updated_at DESC,id DESC').all(communityId)
   res.json({templates})
 })
 app.post('/api/communities/:id/templates',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId),name=normalize(req.body.name||`${community.name} template`).slice(0,100),description=String(req.body.description||'').trim().slice(0,300);if(name.length<2)return res.status(400).json({error:'Template names must be at least 2 characters.'})
   let code;do{code=crypto.randomBytes(6).toString('base64url')}while(db.prepare('SELECT 1 FROM community_templates WHERE code=?').get(code))
   const result=db.prepare('INSERT INTO community_templates(community_id,creator_id,code,name,description,snapshot_json) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM community_templates WHERE community_id=?)').run(communityId,req.user.id,code,name,description,JSON.stringify(communityTemplateSnapshot(communityId)),communityId)
   if(!result.changes)return res.status(409).json({error:'This server already has a template. Delete it before creating another.'})
   auditCommunity(communityId,req.user.id,'TEMPLATE_CREATE',name,code)
   res.status(201).json({template:db.prepare('SELECT id,code,name,description,usage_count AS usageCount,created_at AS createdAt,updated_at AS updatedAt FROM community_templates WHERE id=?').get(result.lastInsertRowid)})
 })
 app.patch('/api/communities/:id/templates/:templateId',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
   const template=db.prepare('SELECT * FROM community_templates WHERE id=? AND community_id=?').get(Number(req.params.templateId),communityId);if(!template)return res.status(404).json({error:'Template not found.'})
   const name=normalize(req.body.name??template.name).slice(0,100),description=String(req.body.description??template.description).trim().slice(0,300),snapshot=req.body.sync?JSON.stringify(communityTemplateSnapshot(communityId)):template.snapshot_json;if(name.length<2)return res.status(400).json({error:'Template names must be at least 2 characters.'})
   db.prepare('UPDATE community_templates SET name=?,description=?,snapshot_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name,description,snapshot,template.id);auditCommunity(communityId,req.user.id,req.body.sync?'TEMPLATE_SYNC':'TEMPLATE_UPDATE',name,template.code);res.json({ok:true})
 })
 app.delete('/api/communities/:id/templates/:templateId',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
   const template=db.prepare('SELECT * FROM community_templates WHERE id=? AND community_id=?').get(Number(req.params.templateId),communityId);if(!template)return res.status(404).json({error:'Template not found.'});db.prepare('DELETE FROM community_templates WHERE id=?').run(template.id);auditCommunity(communityId,req.user.id,'TEMPLATE_DELETE',template.name,template.code);res.status(204).end()
 })
 app.get('/api/community-templates/:code',requireUser,(req,res)=>{
   const record=db.prepare('SELECT t.code,t.name,t.description,t.usage_count AS usageCount,t.updated_at AS updatedAt,t.snapshot_json AS snapshotJson,c.name AS sourceName FROM community_templates t JOIN communities c ON c.id=t.community_id WHERE t.code=?').get(String(req.params.code))
   if(!record)return res.status(404).json({error:'Template not found.'})
   const {snapshotJson,...template}=record
   const snapshot=JSON.parse(snapshotJson||'{}')
   const channels=(Array.isArray(snapshot.channels)?snapshot.channels:[]).slice(0,250).map(({id,name,kind})=>({id,name,kind}))
   res.json({template:{...template,channels}})
 })
 app.post('/api/community-templates/:code/use',requireUser,(req,res)=>{
   if(denyRestricted(req,res,'communities'))return;const template=db.prepare('SELECT * FROM community_templates WHERE code=?').get(String(req.params.code));if(!template)return res.status(404).json({error:'Template not found.'});const entitlements=plusEntitlements(req.user.id),count=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(count>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})
   let created;try{created=createCommunityFromSnapshot(JSON.parse(template.snapshot_json||'{}'),req.user.id,req.body.name)}catch(error){return res.status(400).json({error:error.message||'Could not use this template.'})}db.prepare('UPDATE community_templates SET usage_count=usage_count+1 WHERE id=?').run(template.id);auditCommunity(created.id,req.user.id,'COMMUNITY_CREATE',created.name,`Created from template ${template.code}`);notifyUsers([req.user.id],{type:'communities-updated'});res.status(201).json({community:communitySummary(created,req.user.id)})
 })
}
