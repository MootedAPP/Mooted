export function encodeDmMentions(value,members=[]){
  let text=String(value||'');
  const names=members.flatMap(member=>[member.username,member.displayName].filter(Boolean).map(name=>({name,id:member.publicId||member.id}))).sort((a,b)=>b.name.length-a.name.length);
  for(const {name,id} of names){
    const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    text=text.replace(new RegExp(`(^|\\s)@${escaped}(?=\\s|$|[.,!?;:])`,'gi'),(_,prefix)=>`${prefix}<@${id}>`);
  }
  return text;
}
