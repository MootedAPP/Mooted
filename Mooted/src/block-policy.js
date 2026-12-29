export function usersBlocked(db,first,second){
 return Boolean(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(first,second,second,first));
}
export function dmBlocked(db,conversationId,userId){
 const conversation=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(conversationId);
 if(!conversation||conversation.is_group)return false;
 return db.prepare('SELECT user_id FROM direct_conversation_members WHERE conversation_id=? AND user_id<>?').all(conversationId,userId).some(member=>usersBlocked(db,userId,member.user_id));
}
