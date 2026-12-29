// Hydrate a whole history page with one indexed reaction query.
export function dmReactionsForMessages(db,messageIds,userId){
 const result=new Map();if(!messageIds.length)return result;
 const rows=db.prepare(`SELECT message_id AS messageId,emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM direct_message_reactions WHERE message_id IN (${messageIds.map(()=>'?').join(',')}) GROUP BY message_id,emoji ORDER BY MIN(rowid)`).all(userId,...messageIds);
 for(const {messageId,...reaction} of rows){if(!result.has(messageId))result.set(messageId,[]);result.get(messageId).push({...reaction,reacted:Boolean(reaction.reacted),reactors:[]})}
 const people=db.prepare(`SELECT r.message_id AS messageId,r.emoji,u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM direct_message_reactions r JOIN users u ON u.id=r.user_id WHERE r.message_id IN (${messageIds.map(()=>'?').join(',')}) ORDER BY r.rowid`).all(...messageIds);
 for(const {messageId,emoji,...person} of people)result.get(messageId)?.find(item=>item.emoji===emoji)?.reactors.push(person)
 return result;
}
