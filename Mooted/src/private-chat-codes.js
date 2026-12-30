// The two codes people see in private chats: the recovery code they keep, and the safety code they compare.
const LETTERS='0123456789ABCDEFGHJKMNPQRSTVWXYZ';// No I, L, O or U: too easy to misread.
const digest=async(name,bytes)=>new Uint8Array(await crypto.subtle.digest(name,bytes));
const groups=text=>text.match(/.{1,5}/g).join(' ');

// 32 secret bytes and 2 to catch typing mistakes, as 55 letters and numbers.
export async function recoveryCode(secret){
 const bytes=Uint8Array.from(atob(secret),char=>char.charCodeAt(0)),all=[...bytes,...(await digest('SHA-256',bytes)).slice(0,2)];
 let text='',held=0,bits=0;
 for(const byte of all){held=held<<8|byte;bits+=8;while(bits>=5){bits-=5;text+=LETTERS[held>>bits&31];held&=(1<<bits)-1}}
 if(bits)text+=LETTERS[held<<5-bits&31];
 return groups(text);
}
// Answers '' when the code was mistyped.
export async function readRecoveryCode(code){
 const text=String(code||'').toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
 if(text.length!==55||[...text].some(letter=>!LETTERS.includes(letter)))return '';
 const all=[];let held=0,bits=0;
 for(const letter of text){held=held<<5|LETTERS.indexOf(letter);bits+=5;if(bits>=8){bits-=8;all.push(held>>bits&255);held&=(1<<bits)-1}}
 if(held)return '';
 const bytes=Uint8Array.from(all.slice(0,32)),check=await digest('SHA-256',bytes);
 return check[0]===all[32]&&check[1]===all[33]?btoa(String.fromCharCode(...bytes)):'';
}

// lists is {accountId:[device keys]}. Both people work out the same 60 digits from every device that can read the chat, so
// if the numbers match, nobody has slipped in an extra device or swapped a key.
export async function safetyCode(lists){
 const text='mooted private chat 1\n'+Object.keys(lists).sort((a,b)=>a-b).map(id=>id+':'+[...lists[id]].sort().join(',')).join('\n');
 const hash=await digest('SHA-512',new TextEncoder().encode(text));let digits='';
 for(let index=0;index<12;index++)digits+=String(hash.slice(index*5,index*5+5).reduce((total,byte)=>total*256+byte,0)%100000).padStart(5,'0');
 return groups(digits);
}
