export function channelUiPermissions(detail,channelId,userId){
  const base=detail.permissions||{};
  const selected=detail.channels?.find(channel=>String(channel.id)===String(channelId))?.permissions;
  const owner=!detail.rolePreview&&(detail.community?.owner===true||(detail.community?.ownerId!=null&&String(detail.community.ownerId)===String(userId)));
  const administrator=selected?.administrator===true||(!detail.rolePreview&&base.administrator===true);
  if(owner||administrator)return {...base,...selected,administrator:true,manageMessages:true,pinMessages:true};
  return selected||base;
}

export const canManageChatMessages=permissions=>Boolean(permissions?.administrator||permissions?.manageMessages);
