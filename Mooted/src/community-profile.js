export function resolveCommunityProfile(detail,author){
 const fullMember=detail?.members?.find(member=>String(member.id)===String(author?.id));
 const member=fullMember?{...author,...fullMember}:author;
 const ids=new Set((member?.roleIds||[]).map(String));
 const roles=(detail?.roles||[]).filter(role=>role.name!=='@everyone'&&ids.has(String(role.id))).sort((a,b)=>b.position-a.position);
 return {member,community:detail?.community,roles,allRoles:detail?.roles||[],permissions:detail?.permissions||null};
}
