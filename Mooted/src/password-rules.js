// Turns down the passwords everybody tries first. Only for new passwords: existing ones keep working.
const words=new Set('password passw0rd p@ssword p@ssw0rd passwort motdepasse qwerty qwertyuiop qwertyui azerty azertyuiop qwertz asdfgh asdfghjkl zxcvbnm iloveyou letmein letmeinnow welcome admin administrator root login access master monkey dragon football baseball basketball soccer sunshine princess superman batman spiderman pokemon minecraft roblox fortnite starwars shadow michael jordan charlie trustno whatever freedom secret changeme default guest abc abcd abcde abcdef abcdefg abcdefgh qazwsx qazwsxedc 1q2w3e4r 1q2w3e4r5t 1qaz2wsx q1w2e3r4 q1w2e3r4t5 hello hellohello lovely computer internet samsung google discord mooted mootedapp'.split(' '));
const runs='01234567890123456789 98765432109876543210 abcdefghijklmnopqrstuvwxyz zyxwvutsrqponmlkjihgfedcba qwertyuiopasdfghjklzxcvbnm'.split(' ');
export const weakPasswordMessage='That password is too easy to guess. Pick something longer or less common.';
export function weakPassword(password,...own){
  const value=String(password).toLowerCase(),base=value.replace(/[^a-z]+$/,'').replace(/^[^a-z]+/,'');
  if(new Set(value).size<=2||runs.some(run=>run.includes(value)))return true;
  // A common word with only digits and signs around it ("Password123!"), or the same thing twice.
  if(words.has(value)||words.has(base)||/^(.{1,6})\1+$/.test(value))return true;
  // The account's own name or email address, with or without digits after it.
  return own.flatMap(name=>{const text=String(name||'').toLowerCase();return [text,text.split('@')[0]]}).some(name=>name.length>=4&&(value===name||(value.startsWith(name)&&/^[^a-z]*$/.test(value.slice(name.length)))));
}
