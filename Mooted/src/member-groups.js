export const groupCommunityMembers=(members,roles)=>{
  const hoistedRoles=roles.filter(role=>role.hoisted).sort((a,b)=>b.position-a.position)
  const groups=new Map()
  for(const member of members){
    const role=member.online?hoistedRoles.find(role=>member.roleIds.includes(role.id)):null
    const key=member.online?(role?`role:${role.id}`:'online'):'offline'
    if(!groups.has(key))groups.set(key,{
      key,
      label:role?.name||(member.online?'Online':'Offline'),
      color:role?.color||'',icon:role?.icon||'',
      order:member.online?(role?hoistedRoles.indexOf(role):hoistedRoles.length):hoistedRoles.length+1,
      members:[],
    })
    groups.get(key).members.push(member)
  }
  return [...groups.values()].sort((a,b)=>a.order-b.order)
}
