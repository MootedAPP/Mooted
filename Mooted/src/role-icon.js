// A role's icon is either an uploaded picture ("/community-uploads/…") or one emoji. '' means the role has none.
export const roleIconIsImage=icon=>/^(?:\/community-uploads\/|blob:)/.test(String(icon||''));
/** The role whose icon goes beside a member's name: their highest one that has an icon. */
export function memberIconRole(roles=[],member){
 const assigned=new Set((member?.roleIds||[]).map(String));let best=null;
 for(const role of roles)if(role.icon&&role.name!=='@everyone'&&assigned.has(String(role.id))&&(!best||(Number(role.position)||0)>(Number(best.position)||0)))best=role;
 return best;
}
