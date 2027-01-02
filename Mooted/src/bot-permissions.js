export const BOT_PERMISSION_GROUPS=[
 {name:'General',permissions:[['administrator','Administrator'],['manageCommunity','Manage community'],['viewAuditLog','View audit log'],['createInvites','Create invites']]},
 {name:'Channels and roles',permissions:[['viewChannel','View channels'],['manageChannels','Manage channels and categories'],['manageRoles','Manage roles'],['manageWebhooks','Manage webhooks'],['manageExpressions','Manage emojis and stickers']]},
 {name:'Members',permissions:[['kickMembers','Kick members'],['banMembers','Ban and unban members'],['moderateMembers','Time out members'],['manageNicknames','Manage nicknames']]},
 {name:'Messages',permissions:[['readHistory','Read message history'],['sendMessages','Send messages'],['attachFiles','Attach files'],['addReactions','Add reactions'],['manageMessages','Manage messages'],['pinMessages','Pin messages'],['createPolls','Create polls']]},
 {name:'Forums, events and voice',permissions:[['createForumPosts','Create forum posts'],['sendForumMessages','Reply in forum posts'],['manageForumPosts','Manage forum posts'],['createEvents','Create events'],['manageEvents','Manage events'],['moveMembers','Move members in voice']]}
];
export const BOT_PERMISSION_LABELS=Object.fromEntries(BOT_PERMISSION_GROUPS.flatMap(group=>group.permissions));
export const BOT_PERMISSIONS=Object.keys(BOT_PERMISSION_LABELS);
export function approvedBotPermission(permissions,permission){return permissions.includes('administrator')||permissions.includes(permission)}
// Every permission name a role or channel override can hold. Overwrites sent through the API are checked against this list.
export const MOOTED_PERMISSIONS=['administrator','manageCommunity','viewAuditLog','createInvites','changeNickname','manageNicknames','manageExpressions','manageWebhooks','manageTemplates','createEvents','manageEvents','viewChannel','viewMembers','manageChannels','manageRoles','kickMembers','banMembers','moderateMembers','readHistory','sendMessages','embedLinks','attachFiles','addReactions','useExternalEmoji','mentionEveryone','mentionRoles','manageMessages','pinMessages','forwardMessages','bypassSlowmode','createForumPosts','sendForumMessages','manageForumPosts','createPolls','connect','speak','stream','useVoiceActivity','prioritySpeaker','muteMembers','deafenMembers','moveMembers'];
// Resolved community-level permission names for a member (owners and administrators hold all of them).
export function permissionNames(resolved){if(!resolved)return [];if(resolved.administrator)return [...MOOTED_PERMISSIONS];return MOOTED_PERMISSIONS.filter(key=>resolved[key]===true)}
