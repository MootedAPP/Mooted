export const MOD_VIEW_PERMISSIONS=['manageMessages','manageForumPosts','moderateMembers','kickMembers','banMembers','manageRoles','viewAuditLog','manageCommunity'];
export const mayOpenModView=(permissions={},owner=false)=>Boolean(owner||permissions?.administrator||MOD_VIEW_PERMISSIONS.some(key=>permissions?.[key]));
export function mayModerateTarget({actorId,targetId,ownerId,actorRank,targetRank}){return actorId!==targetId&&targetId!==ownerId&&(actorId===ownerId||actorRank>targetRank);}
