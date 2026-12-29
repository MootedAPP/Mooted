import crypto from 'node:crypto';
import {offensiveName} from './name-filter.js';
export function botUsername(db,name,{userId=0,previous=''}={}){
 const base=String(name).replace(/[#\r\n]/g,'').trim().slice(0,32)||'Bot';
 const preferred=previous.match(/#(\d{4})$/)?.[1],start=preferred&&Number(preferred)>0?Number(preferred):crypto.randomInt(1,10000);
 for(let offset=0;offset<9999;offset++){
  const tag=String((start-1+offset)%9999+1).padStart(4,'0'),username=base+'#'+tag;
  if(!db.prepare('SELECT 1 FROM users WHERE username=? COLLATE NOCASE AND id<>?').get(username,userId))return username;
 }
 throw Error('No bot tags are available for this name. Choose another name.');
}

// Names that could pass a bot off as Mooted itself or its team.
const RESERVED=['staff','admin','moderator','official','support','trustsafety'];
// Letters of other scripts that read as a Latin letter: Cyrillic (0430–051d), Greek (03b1–03f3), Armenian (0570–0585)
// and a few Latin letters that NFKD leaves alone. Written as code point + letter. Capital Greek letters whose
// look-alike differs from their lower-case form (Η reads as H but η as n) are listed separately.
const table=pairs=>Object.fromEntries(pairs.split(' ').map(pair=>[String.fromCharCode(parseInt(pair.slice(0,4),16)),pair[4]]));
const LOOKALIKES=table('0430a 0432b 0433r 0435e 043ak 043cm 043dh 043eo 043fn 0440p 0441c 0442t 0443y 0445x 044cb 0454e 0455s 0456i 0458j 0475v 04afy 04bbh 04cfl 04e9o 0501d 051bq 051dw 03b1a 03b2b 03b3y 03b5e 03b7n 03b9i 03bak 03bcu 03bdv 03bfo 03c1p 03c3o 03c4t 03c5u 03c7x 03c9w 03f2c 03f3j 0570h 0578n 057du 0585o 00f8o 0131i 0142l 0192f 0251a 0261g 0280r');
const CAPITALS=table('0392b 0396z 0397h 039cm 039dn 03a1p 03a5y');
const leet=text=>text.replace(/[0@]/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e');
export function reservedBotName(name,{allowMooted=false}={}){
 // Accents are dropped, look-alike letters become the Latin letter they imitate, then the usual digit swaps are undone.
 const folded=leet([...String(name||'').normalize('NFKD').replace(/[̀-ͯ]/g,'')].map(char=>CAPITALS[char]||LOOKALIKES[char.toLowerCase()]||char.toLowerCase()).join(''));
 const words=allowMooted?RESERVED:['mooted',...RESERVED],plain=folded.replace(/[^a-z]/g,'');
 if(words.some(word=>plain.includes(word)))return true;
 // A name that mixes Latin letters with letters this table does not know is matched with each unknown letter standing
 // for any one letter, so swapping a letter for yet another look-alike does not get a reserved word through. Most of a
 // word still has to be spelled in Latin letters: one unknown letter per word, two in the longer ones.
 const skeleton=folded.replace(/[^a-z\p{L}]/gu,'').replace(/[^a-z]/g,'.');
 if(skeleton.includes('.'))for(const word of words)for(let at=0;at+word.length<=skeleton.length;at++){let unknown=0,same=true;for(let index=0;index<word.length&&same;index++){const char=skeleton[at+index];if(char==='.')unknown++;else same=char===word[index]}if(same&&unknown&&unknown<=Math.max(1,Math.floor(word.length/4)))return true}
 return offensiveName(name);
}
