import data from 'emoji-picker-react/src/data/emojis.json' with {type:'json'};
const slug=value=>String(value||'emoji').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'emoji';
const codes=new Map(),counts=new Map(),primary=new Map();
const variationSelector=new RegExp(String.fromCharCode(0xfe0f),'g'),bare=value=>String(value||'').replace(variationSelector,'');
for(const category of ['smileys_people','animals_nature','food_drink','activities','travel_places','objects','symbols','flags']){
  for(const item of data.emojis[category]||[]){
    const names=item.n||[],name=item.u.toLowerCase()==='1f525'?'fire':names.at(-1)||'emoji';
    const base=slug(name),count=(counts.get(base)||0)+1;counts.set(base,count);
    const emoji=item.u.split('-').map(code=>String.fromCodePoint(parseInt(code,16))).join('');
    codes.set(count===1?base:`${base}_${count}`,emoji);
    if(!primary.has(bare(emoji)))primary.set(bare(emoji),count===1?base:`${base}_${count}`);
    for(const alias of names.map(slug))if(!codes.has(alias))codes.set(alias,emoji);
  }
}
codes.set('smile','🙂');
export const renderEmojiShortcodes=value=>String(value??'').replace(/:([a-z0-9_+-]+):/gi,(token,name)=>codes.get(name.toLowerCase())||token);
// Reverse lookup for the default emoji popout: the emoji's primary shortcode name (e.g. "grinning_face").
const skinTones=new RegExp('['+String.fromCodePoint(0x1f3fb)+'-'+String.fromCodePoint(0x1f3ff)+']','gu');
export const emojiShortcodeFor=emoji=>primary.get(bare(emoji))||primary.get(bare(emoji).replace(skinTones,''))||'';
