// Roles.
import {validRoleColour} from '../role-colour.js';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export function registerRoles({
 communityUploadDir,db,app,normalize,requireUser,can,memberRank,mayManageRole,cleanPermissions,mayChangePermissions,denyPermission,purgeDiscardedUploads,
 communityIconUpload,notifyCommunity,auditCommunity,validRoleEmoji
}){
 app.post('/api/communities/:id/roles',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name||'New role')
   if(!community||!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
   if(!name||name.length>100||name.toLowerCase()==='@everyone')return res.status(400).json({error:'Choose a role name other than @everyone, up to 100 characters.'})
   if(community.owner_id!==req.user.id&&memberRank(community.id,req.user.id)<1)return res.status(403).json({error:'New roles must be below your highest role.'})
   // New roles start at the bottom, just above @everyone; every other role moves up one.
   const result=db.transaction(()=>{db.prepare("UPDATE community_roles SET position=position+1 WHERE community_id=? AND name<>'@everyone'").run(community.id);return db.prepare('INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,?,?,?,1)').run(community.id,name,'#ffffff','{}')})()
   auditCommunity(community.id,req.user.id,'ROLE_CREATE',name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid)})
 })

 app.post('/api/communities/:id/roles/reorder',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);
  if(!can(communityId,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles');
  const roles=db.prepare("SELECT * FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC,id").all(communityId),ids=req.body.roleIds;
  if(!Array.isArray(ids)||ids.length!==roles.length||new Set(ids).size!==roles.length||ids.some(id=>!roles.some(role=>role.id===id)))return res.status(400).json({error:'Provide every server role exactly once, excluding @everyone.'});
  const owner=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(communityId)?.owner_id===req.user.id,rank=memberRank(communityId,req.user.id);
  for(const role of roles){const position=ids.length-ids.indexOf(role.id);if(!owner&&position!==role.position&&(!mayManageRole(communityId,req.user.id,role)||position>=rank))return res.status(403).json({error:'Roles must stay below your highest role.'})}
  db.transaction(()=>{ids.forEach((id,index)=>db.prepare('UPDATE community_roles SET position=? WHERE id=?').run(ids.length-index,id));db.prepare("UPDATE community_roles SET position=0 WHERE community_id=? AND name='@everyone'").run(communityId)})();
  auditCommunity(communityId,req.user.id,'ROLE_REORDER','Roles',JSON.stringify(ids));notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end();
 });

 function prepareRoleEdit(role,userId,changes){
   const name=role.name==='@everyone'?'@everyone':normalize(changes.name??role.name)
   const color=role.name==='@everyone'?'':validRoleColour(changes.color)?changes.color:role.color
   const previous=cleanPermissions(JSON.parse(role.permissions_json||'{}'))
   const permissions=changes.permissions&&typeof changes.permissions==='object'?cleanPermissions(changes.permissions):previous
   if(!name||name.length>100||role.name!=='@everyone'&&name.toLowerCase()==='@everyone')return {status:400,error:'Choose a valid role name; @everyone is reserved.'}
   if(!mayManageRole(role.community_id,userId,role)||!mayChangePermissions(role.community_id,userId,previous,permissions))return {status:403,error:'You cannot edit this role or grant these permissions.'}
   // A picture is uploaded through /api/roles/:id/icon; here an icon can only be kept, cleared or set to an emoji.
   const icon=role.name==='@everyone'?'':changes.icon??role.icon
   if(icon!==''&&icon!==role.icon&&!validRoleEmoji(icon))return {status:400,error:'Choose one emoji or upload a picture for the role icon.'}
   return {id:role.id,name,color,icon,permissions,mentionable:Number(Boolean(changes.mentionable??role.mentionable)),hoisted:Number(Boolean(changes.hoisted??role.hoisted))}
 }
 function saveRoleEdits(communityId,userId,edits){
   const update=db.prepare('UPDATE community_roles SET name=?,color=?,permissions_json=?,mentionable=?,hoisted=?,icon=? WHERE id=?')
   db.transaction(()=>{
     for(const role of edits){
       update.run(role.name,role.color,JSON.stringify(role.permissions),role.mentionable,role.hoisted,role.icon,role.id)
       auditCommunity(communityId,userId,'ROLE_UPDATE',role.name)
     }
   })()
   purgeDiscardedUploads()
   notifyCommunity(communityId,{type:'communities-updated',communityId})
 }
 app.patch('/api/roles/:id',requireUser,(req,res)=>{
   const role=db.prepare('SELECT * FROM community_roles WHERE id=?').get(Number(req.params.id))
   if(!role||!can(role.community_id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
   const edit=prepareRoleEdit(role,req.user.id,req.body)
   if(edit.error)return res.status(edit.status).json({error:edit.error})
   saveRoleEdits(role.community_id,req.user.id,[edit])
   res.status(204).end()
 })
 app.patch('/api/communities/:id/roles',requireUser,(req,res)=>{
   const communityId=Number(req.params.id),userId=req.user.id
   if(!can(communityId,userId,'manageRoles'))return denyPermission(res,'manageRoles')
   const changes=req.body?.roles
   if(!Array.isArray(changes)||!changes.length||changes.length>250||changes.some(change=>!Number.isSafeInteger(change?.id)||change.id<1)||new Set(changes.map(change=>change.id)).size!==changes.length)return res.status(400).json({error:'Provide a list of distinct roles to save.'})
   const lookup=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?')
   const edits=[]
   for(const change of changes){
     const role=lookup.get(change.id,communityId)
     if(!role)return res.status(404).json({error:'One of the edited roles no longer exists.'})
     const edit=prepareRoleEdit(role,userId,change)
     if(edit.error)return res.status(edit.status).json({error:`${role.name}: ${edit.error}`})
     edits.push(edit)
   }
   saveRoleEdits(communityId,userId,edits)
   res.status(204).end()
 })

 app.post('/api/roles/:id/icon',requireUser,(req,res)=>{
   const editable=()=>{const role=db.prepare('SELECT * FROM community_roles WHERE id=?').get(Number(req.params.id));return role&&role.name!=='@everyone'&&can(role.community_id,req.user.id,'manageRoles')&&mayManageRole(role.community_id,req.user.id,role)?role:null}
   if(!editable())return denyPermission(res,'manageRoles')
   communityIconUpload.single('icon')(req,res,async error=>{
     if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'})
     const discard=file=>fs.rm(file,{force:true},()=>{}),filename='role-'+path.parse(req.file.filename).name+'.webp',target=path.join(communityUploadDir,filename)
     // Icons are shown at about 20 pixels, so a small still picture is enough.
     try{await sharp(await fs.promises.readFile(req.file.path)).rotate().resize(128,128,{fit:'inside',withoutEnlargement:true}).webp({quality:90}).toFile(target)}
     catch{discard(target);return res.status(400).json({error:'That image could not be processed.'})}
     finally{discard(req.file.path)}
     const role=editable();if(!role){discard(target);return denyPermission(res,'manageRoles')}
     const icon='/community-uploads/'+filename
     db.prepare('UPDATE community_roles SET icon=? WHERE id=?').run(icon,role.id);purgeDiscardedUploads()
     auditCommunity(role.community_id,req.user.id,'ROLE_UPDATE',role.name);notifyCommunity(role.community_id,{type:'communities-updated',communityId:role.community_id});res.json({icon})
   })
 })

 app.delete('/api/roles/:id',requireUser,(req,res)=>{
   const role=db.prepare('SELECT r.*,c.owner_id FROM community_roles r JOIN communities c ON c.id=r.community_id WHERE r.id=?').get(Number(req.params.id))
   if(!role||!can(role.community_id,req.user.id,'manageRoles')||role.name==='@everyone')return res.status(403).json({error:'This role cannot be deleted.'})
   if(!mayManageRole(role.community_id,req.user.id,role))return res.status(403).json({error:'You cannot delete a role at or above your highest role.'})
   // A bot's managed role can be deleted like any other role; detach it from the installation first (role_id has no ON DELETE action).
   db.transaction(()=>{try{db.prepare('UPDATE bot_installations SET role_id=NULL WHERE role_id=?').run(role.id)}catch{}db.prepare('DELETE FROM community_roles WHERE id=?').run(role.id)})();auditCommunity(role.community_id,req.user.id,'ROLE_DELETE',role.name);purgeDiscardedUploads();notifyCommunity(role.community_id,{type:'communities-updated',communityId:role.community_id});res.status(204).end()
 })
}
