import React from 'react';
import {parse} from '@twemoji/parser';
import './twemoji.css';
import {DefaultEmojiImage} from './emoji-popout.jsx';
function EmojiImage({entity,interactive}){const [failed,setFailed]=React.useState(false);if(failed)return entity.text;const src=entity.url.replace('@latest/','@17.0.3/');if(interactive)return <DefaultEmojiImage entity={entity} src={src} onError={()=>setFailed(true)}/>;return <img className="mooted-twemoji" src={src} alt={entity.text} draggable={false} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>}
// The parser misses some symbols ("✌️", "☝️", "✌🏻"): it returns only the trailing U+FE0F (with an empty url)
// or the skin-tone modifier. Join that back onto the preceding symbol; a bare selector with nothing to join
// stays plain text, so no <img> is ever rendered without a src.
const TWEMOJI_BASE='https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/';
const VARIATION_SELECTOR=String.fromCharCode(0xFE0F);
const isSkinTone=text=>/^\uD83C[\uDFFB-\uDFFF]$/.test(text);
function withImage(text,entity,offset){
 const selector=entity.text===VARIATION_SELECTOR,tone=isSkinTone(entity.text);
 if(entity.url&&!tone)return entity;
 const start=entity.indices[0]-1,previous=text.charCodeAt(start);
 const symbol=start>=offset&&previous>=0x2000&&previous<0xD800&&previous!==0xFE0F&&previous!==0x200D;
 if(!symbol)return entity.url?entity:null;
 if(!selector&&!tone)return null;
 const code=previous.toString(16)+(tone?'-'+entity.text.codePointAt(0).toString(16):'');
 return {...entity,url:TWEMOJI_BASE+code+'.svg',indices:[start,entity.indices[1]],text:text.slice(start,entity.indices[1])};
}
// `interactive` (messages): clicking an emoji opens the default emoji popout.
export const Twemoji=React.memo(function Twemoji({children,interactive=false}){const text=String(children??'');return React.useMemo(()=>{const nodes=[];let offset=0;for(const parsed of parse(text)){const entity=withImage(text,parsed,offset);if(!entity)continue;if(entity.indices[0]>offset)nodes.push(text.slice(offset,entity.indices[0]));nodes.push(<EmojiImage key={entity.indices[0]+entity.text} entity={entity} interactive={interactive}/>);offset=entity.indices[1]}if(offset<text.length)nodes.push(text.slice(offset));return <>{nodes}</>},[text,interactive])});
