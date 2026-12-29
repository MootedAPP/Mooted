// The role a bot was given when it was added stays on that bot: without it the bot loses its permissions,
// and only adding the bot again would bring it back.
export const botOwnRole=(db,communityId,userId)=>{try{return db.prepare('SELECT i.role_id FROM bot_installations i JOIN developer_bots b ON b.application_id=i.application_id WHERE i.community_id=? AND b.user_id=? AND i.role_id IS NOT NULL').get(Number(communityId),Number(userId))?.role_id??null}catch{return null}};
export const BOT_OWN_ROLE_ERROR="This role belongs to the bot, so it can't be removed from it.";
