export const validRoleColour=value=>typeof value==='string'&&(value===''||/^#[0-9a-f]{6}$/i.test(value)||/^linear-gradient\(90deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/i.test(value));
// Role colours are picked against dark backgrounds, so light mode uses the same colour darkened just enough to read.
const channels=hex=>[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16));
const brightness=rgb=>{const [r,g,b]=rgb.map(value=>value/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const PAPER=brightness([240,241,246]);
const inks=new Map();
export function roleInk(hex){
 const saved=inks.get(hex);if(saved)return saved;
 let rgb=channels(hex);
 while((PAPER+.05)/(brightness(rgb)+.05)<4.5)rgb=rgb.map(value=>Math.floor(value*.95));
 const ink='#'+rgb.map(value=>value.toString(16).padStart(2,'0')).join('');
 inks.set(hex,ink);return ink;
}
export function roleColourStyle(value){
 if(!validRoleColour(value)||!value)return {};
 // It runs there and back over twice the width: the same at rest, and it can move on hover without a seam (name-motion.js).
 const [one,two=one]=value.match(/#[0-9a-f]{6}/gi),image=`linear-gradient(90deg, ${one}, ${two}, ${one})`;
 return value.startsWith('linear-gradient')?{backgroundImage:image,backgroundSize:'200% 100%',backgroundClip:'text',WebkitBackgroundClip:'text',color:'transparent',WebkitTextFillColor:'transparent',textShadow:'none','--role-ink-image':image.replace(/#[0-9a-f]{6}/gi,roleInk)}:{color:value,'--role-ink':roleInk(value)};
}
export function memberRoleColour(roles=[],member){
 const assigned=new Set((member?.roleIds||[]).map(String));
 return roles.filter(role=>role.name!=='@everyone'&&assigned.has(String(role.id))&&role.color&&validRoleColour(role.color))
  .sort((a,b)=>(Number(b.position)||0)-(Number(a.position)||0))[0]?.color;
}
