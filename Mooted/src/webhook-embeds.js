import {validateEmbeds} from './message-embeds.js';
export const emptyWebhookEmbed=()=>({title:'',description:'',color:0x625bea});
// Omit blank optional inputs, but retain incomplete fields so validation explains the problem.
export function prepareWebhookEmbeds(drafts){
 return validateEmbeds(drafts.map(draft=>{
  const embed={};
  for(const key of ['title','description','url'])if(draft[key])embed[key]=draft[key];
  if(draft.color!==undefined)embed.color=draft.color;
  for(const key of ['image','thumbnail'])if(draft[key]?.url)embed[key]={url:draft[key].url};
  if(draft.author&&Object.values(draft.author).some(Boolean))embed.author=Object.fromEntries(Object.entries(draft.author).filter(([,value])=>value!==''));
  if(draft.footer&&Object.values(draft.footer).some(Boolean))embed.footer=Object.fromEntries(Object.entries(draft.footer).filter(([,value])=>value!==''));
  if(draft.fields?.length)embed.fields=draft.fields;
  return embed;
 }));
}
export function webhookEmbedText(embeds){
 return embeds.flatMap(embed=>[embed.title,embed.description,embed.author?.name,embed.footer?.text,...(embed.fields||[]).flatMap(field=>[field.name,field.value])]).filter(Boolean).join('\n');
}
