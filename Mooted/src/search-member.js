export function matchesSearchMember(member,value,currentUserId){
 const query=String(value||'').trim().replace(/^@/,'').toLowerCase();
 if(query==='me')return String(member.id??member.userId)===String(currentUserId);
 return `${member.displayName||''} ${member.username||''}`.toLowerCase().includes(query);
}
