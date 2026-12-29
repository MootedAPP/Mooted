export function normaliseEmojiFavourites(value){
 if(!Array.isArray(value))return [];
 const seen=new Set();return value.filter(item=>{
  if(!item||typeof item.key!=='string'||typeof item.token!=='string'||typeof item.name!=='string'||!['unicode','custom'].includes(item.kind)||item.key.length>200||item.token.length>200||item.name.length>100||seen.has(item.key))return false;
  seen.add(item.key);return true;
 }).slice(0,100);
}
export function toggleEmojiFavourite(saved,item){
 const current=normaliseEmojiFavourites(saved);
 return current.some(entry=>entry.key===item.key)?current.filter(entry=>entry.key!==item.key):normaliseEmojiFavourites([...current,item]);
}
