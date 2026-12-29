import React from 'react';
import {Plus,Trash2,Copy,ArrowUp,ArrowDown,ChevronDown,X} from 'lucide-react';
import {emptyWebhookEmbed} from './webhook-embeds.js';
import './webhook-embed-editor.css';

const colours=[0x625bea,0x2f93d8,0x2fa36b,0xe5b93c,0xe8833a,0xd8434f,0xe0609a,0x8b8a98];
const hex=value=>'#'+(value??0x625bea).toString(16).padStart(6,'0');

export function WebhookEmbedEditor({embeds,onChange,length=0}){
 const update=(index,patch)=>onChange(embeds.map((embed,i)=>i===index?{...embed,...patch}:embed));
 const updateField=(index,at,patch)=>update(index,{fields:embeds[index].fields.map((field,i)=>i===at?{...field,...patch}:field)});
 const move=(index,delta)=>{const next=[...embeds];[next[index],next[index+delta]]=[next[index+delta],next[index]];onChange(next)};
 const input=(index,label,key,maxLength=2048,placeholder)=><label>{label}<input maxLength={maxLength} placeholder={placeholder} value={embeds[index][key]||''} onChange={event=>update(index,{[key]:event.target.value})}/></label>;
 const nested=(index,label,key,field,maxLength=2048,placeholder)=><label>{label}<input maxLength={maxLength} placeholder={placeholder} value={embeds[index][key]?.[field]||''} onChange={event=>update(index,{[key]:{...embeds[index][key],[field]:event.target.value}})}/></label>;
 const part=(title,detail,children)=><details className="whs-embed-part"><summary><ChevronDown aria-hidden="true"/>{title}{detail&&<small>{detail}</small>}</summary><div>{children}</div></details>;
 return <section aria-label="Message embeds">
  <div className="whs-label-row"><b className="whs-label">Embeds</b>{embeds.length>0&&<span className={'whs-count'+(length>6000?' over':'')}>{embeds.length} of 10 · {length.toLocaleString('en-GB')} / 6,000</span>}</div>
  <div className="whs-embeds">
  {embeds.map((embed,index)=>{const colour=embed.color??0x625bea,custom=!colours.includes(colour);return <details className="whs-embed-card" key={index} open style={{'--embed':hex(colour)}}>
   <summary><ChevronDown aria-hidden="true"/><b>{embed.title||'Embed '+(index+1)}</b>
    <span className="whs-embed-controls" onClick={event=>event.preventDefault()}>
     <button type="button" title="Move up" aria-label={`Move embed ${index+1} up`} disabled={!index} onClick={()=>move(index,-1)}><ArrowUp/></button>
     <button type="button" title="Move down" aria-label={`Move embed ${index+1} down`} disabled={index===embeds.length-1} onClick={()=>move(index,1)}><ArrowDown/></button>
     <button type="button" title="Duplicate" aria-label={`Duplicate embed ${index+1}`} disabled={embeds.length>=10} onClick={()=>onChange([...embeds.slice(0,index+1),structuredClone(embed),...embeds.slice(index+1)])}><Copy/></button>
     <button type="button" title="Remove" aria-label={`Remove embed ${index+1}`} onClick={()=>onChange(embeds.filter((_,i)=>i!==index))}><Trash2/></button>
    </span>
   </summary>
   <div className="whs-embed-body">
    {input(index,'Title','title',256)}
    <label>Description<textarea rows={3} maxLength={4096} placeholder="Markdown works here" value={embed.description||''} onChange={event=>update(index,{description:event.target.value})}/></label>
    {input(index,'Title link','url',2048,'https://')}
    <div className="whs-embed-colour" role="group" aria-label={`Embed ${index+1} colour`}><span>Colour</span><div>
     {colours.map(value=><button key={value} type="button" aria-label={hex(value)} aria-pressed={colour===value} style={{background:hex(value)}} onClick={()=>update(index,{color:value})}/>)}
     <label title="Pick any colour" style={{background:custom?hex(colour):undefined}} className={custom?'picked':undefined}><Plus aria-hidden="true"/><input aria-label={`Embed ${index+1} custom colour`} type="color" value={hex(colour)} onChange={event=>update(index,{color:parseInt(event.target.value.slice(1),16)})}/></label>
    </div></div>
    {part('Author',embed.author?.name,<>{nested(index,'Name','author','name',256)}{nested(index,'Link','author','url',2048,'https://')}{nested(index,'Icon URL','author','icon_url',2048,'https://')}</>)}
    {part('Images',[embed.image?.url&&'Image',embed.thumbnail?.url&&'Thumbnail'].filter(Boolean).join(', '),<>{nested(index,'Large image URL','image','url',2048,'https://')}{nested(index,'Thumbnail URL','thumbnail','url',2048,'https://')}</>)}
    {part('Fields',embed.fields?.length?embed.fields.length+' of 25':'',<>
     {(embed.fields||[]).map((field,at)=><fieldset key={at}><legend>Field {at+1}</legend>
      <label>Name<input maxLength={256} value={field.name} onChange={event=>updateField(index,at,{name:event.target.value})}/></label>
      <label>Value<textarea rows={2} maxLength={1024} value={field.value} onChange={event=>updateField(index,at,{value:event.target.value})}/></label>
      <label className="whs-embed-inline"><input type="checkbox" checked={!!field.inline} onChange={event=>updateField(index,at,{inline:event.target.checked})}/>Show side by side</label>
      <button type="button" className="whs-icon-button" title="Remove field" aria-label={`Remove field ${at+1}`} onClick={()=>update(index,{fields:embed.fields.filter((_,i)=>i!==at)})}><X/></button>
     </fieldset>)}
     <button type="button" className="whs-secondary" disabled={(embed.fields?.length||0)>=25} onClick={()=>update(index,{fields:[...(embed.fields||[]),{name:'',value:'',inline:false}]})}><Plus/>Add field</button>
    </>)}
    {part('Footer',embed.footer?.text,<>{nested(index,'Text','footer','text',2048)}{nested(index,'Icon URL','footer','icon_url',2048,'https://')}</>)}
   </div>
  </details>})}
  <button type="button" className="whs-add-embed" disabled={embeds.length>=10} onClick={()=>onChange([...embeds,emptyWebhookEmbed()])}><Plus/>Add embed</button>
  </div>
 </section>;
}
