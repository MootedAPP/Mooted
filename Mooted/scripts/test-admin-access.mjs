import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import vm from 'node:vm'
import {isMootedAdmin,hasStaffAccess,ownsBackups,configureAdminAccounts,configureStaffAccounts,configureBackupOwner} from '../src/admin-access.js'

// Staff are the accounts in MOOTED_PURPLE and nobody else: not badges, not names, not administrators.
const admins=['900000000001','900000000002','900000000003'],listed='1231313123123'
for(const public_id of [...admins,listed])assert.equal(hasStaffAccess({public_id,badges_json:'["staff"]'}),false,'An empty list lets nobody in')
assert.deepEqual(configureStaffAccounts(' '+listed+' , morgan,12, '),['morgan','12'],'Entries that are not account IDs give nobody access')
for(const user of [{public_id:listed},{publicId:listed},{public_id:Number(listed)}])assert.equal(hasStaffAccess(user),true)
for(const user of [null,{},{public_id:'morgan'},{public_id:'12'},{public_id:listed+'1'},{public_id:listed.slice(1)},{id:Number(listed)},{username:listed,displayName:listed},{public_id:'900000000011',badges_json:'["staff"]',isAdmin:true,isStaff:true,staffAccess:true},{public_id:listed,is_bot:1},{public_id:admins[0]}])assert.equal(hasStaffAccess(user),false,JSON.stringify(user))
// Administrators are staff who are also named in MOOTED_ADMIN_IDS.
assert.equal(isMootedAdmin({public_id:listed}),false,'Nobody is an administrator until MOOTED_ADMIN_IDS names them')
assert.throws(()=>configureAdminAccounts('morgan'),/public IDs/)
configureAdminAccounts(listed);assert.equal(isMootedAdmin({public_id:listed}),true)
configureAdminAccounts(admins.join());assert.equal(isMootedAdmin({public_id:admins[0]}),false,'An administrator who is not staff gets nothing')
configureStaffAccounts(admins.join());for(const public_id of admins)assert.equal(isMootedAdmin({public_id}),true)
assert.equal(isMootedAdmin({public_id:listed}),false,'Off the list means out, whatever MOOTED_ADMIN_IDS says')
for(const public_id of admins)assert.equal(ownsBackups({public_id}),false,'Nobody can download backups by default')
configureBackupOwner(admins[2]);assert.equal(ownsBackups({public_id:admins[2]}),true);assert.equal(ownsBackups({public_id:admins[0]}),false)
configureStaffAccounts(listed);assert.equal(ownsBackups({public_id:'900000000003'}),false)

const source=await fs.readFile(new URL('../server.js',import.meta.url),'utf8')
const guardSource=source.split('\n').find(line=>line.startsWith('const requireStaff='))
const requireStaff=vm.runInNewContext(guardSource+'\nrequireStaff',{hasStaffAccess})
for(const username of ['morgan','Morgan','MORGAN','casey','Casey','morgant',' morgan','morgan ']){
  let reached=false;const res={statusCode:200,status(code){this.statusCode=code;return this},json(){return this}}
  requireStaff({user:{id:999,public_id:'123456789012',username}},res,()=>{reached=true})
  assert.equal(res.statusCode,403,'Staff API must reject username impersonation');assert.equal(reached,false)
}
configureStaffAccounts('900000000011')
let trustedReached=false
requireStaff({user:{public_id:'900000000011',username:'renamed_account'}},{status(){throw Error('Trusted user denied')}},()=>{trustedReached=true})
assert.equal(trustedReached,true)
{let status=200;requireStaff({user:{public_id:'123456789012',badges_json:'["staff"]'}},{status(code){status=code;return this},json(){}},()=>assert.fail('A staff badge opens nothing'));assert.equal(status,403)}
const helper=source.slice(source.indexOf('const communityPermissions='),source.indexOf('const communityRolePreviewPermissions='))
for(const username of ['Morgan','Casey']){
  const permissions=vm.runInNewContext(`${helper}\ncommunityPermissions(1,2,3)`,{
    isMootedAdmin,
    communityMembership:()=>({owner_id:1}),
    db:{prepare:sql=>{if(sql.includes('FROM community_channel_overrides')||sql.includes('FROM community_channel_member_overrides'))return {get:()=>null};assert.ok(sql.includes('FROM community_roles'));return {all:()=>[{id:1,name:'@everyone',permissions_json:JSON.stringify({viewChannel:true,sendMessages:true})}]}}},
  })
  assert.equal(permissions.viewChannel,true)
  for(const permission of ['administrator','manageCommunity','manageChannels','manageRoles','banMembers','mentionEveryone'])assert.ok(!permissions[permission],`${username} must not bypass server roles`)
}
for(const permissionSet of [{manageChannels:true},{administrator:true}]){
  const permissions=vm.runInNewContext(`${helper}\ncommunityPermissions(1,2)`,{communityMembership:()=>({owner_id:1}),db:{prepare:()=>({all:()=>[{id:1,name:'@everyone',permissions_json:JSON.stringify(permissionSet)}]})}})
  assert.equal(permissions.manageChannels,true,'Explicit role permissions must work')
}
const owner=vm.runInNewContext(`${helper}\ncommunityPermissions(1,2)`,{communityMembership:()=>({owner_id:2})})
assert.equal(owner.manageChannels,true,'Server owners can manage channels')
for(const route of ['/api/communities/:id/categories','/api/communities/:id/channels']){
  let handler,denied=false;
  const start=source.indexOf(`app.post('${route}',`),end=source.indexOf('\n})',start)+3;
  vm.runInNewContext(source.slice(start,end),{app:{post:(_path,_auth,callback)=>{handler=callback}},requireUser(){},normalize:value=>String(value||''),db:{prepare:sql=>{assert.ok(sql.startsWith('SELECT * FROM communities'),'Denied users must not mutate channels/categories');return {get:()=>({id:1})}}},can:()=>false,denyPermission:(_res,permission)=>{assert.equal(permission,'manageChannels');denied=true}});
  handler({params:{id:1},body:{name:'Unauthorized'},user:{id:2}},{});
  assert.equal(denied,true,`${route} must reject users without manageChannels`);
}
console.log('Admin username, staff access, and community permission checks passed.')
