// Whether a role is the one a bot got when it was added (role.botUserId comes with the server's details).
export const isOwnBotRole=(role,member)=>role?.botUserId!=null&&String(role.botUserId)===String(member?.id);
export const OWN_BOT_ROLE_HINT="This is the bot's own role, so it can't be removed.";
