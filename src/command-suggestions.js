// Suggestions a bot gives while someone types a command option. The question goes to the server, the bot's answer
// comes back over the live connection (`interaction-choices`), sometimes before the server has replied to the question.
import React from 'react';

const WAIT_MS=250,NONE=[],answers=new Map(),waiting=new Map();
if(typeof window!=='undefined')window.addEventListener('mooted-interaction-event',({detail})=>{
 if(detail?.type!=='interaction-choices')return;
 const show=waiting.get(detail.interactionId);if(show){waiting.delete(detail.interactionId);show(detail.choices||[]);return}
 answers.set(detail.interactionId,detail.choices||[]);while(answers.size>10)answers.delete(answers.keys().next().value);
});

/** The bot's suggestions for `option` ([] until it answers). Pass a null option when none are needed. */
export function useCommandSuggestions(url,command,option,values){
 const [shown,setShown]=React.useState({name:'',choices:NONE}),name=url&&option?.autocomplete?option.name:'',body=name?JSON.stringify({applicationId:command.applicationId,name:command.name,arguments:(command.commandPath||[]).join(' '),options:Object.fromEntries(Object.entries(values).filter(([key,value])=>key!==name&&value!==''&&value!=null)),focused:name,value:String(values[name]??'')}):'';
 React.useEffect(()=>{
  if(!body)return;let id=null,stopped=false;
  const show=choices=>{if(!stopped)setShown({name,choices})};
  const timer=setTimeout(async()=>{
   try{
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body}),data=await response.json().catch(()=>({}));if(!response.ok||!data.id||stopped)return;
    if(answers.has(data.id)){const choices=answers.get(data.id);answers.delete(data.id);show(choices)}else{id=data.id;waiting.set(id,show)}
   }catch{}
  },WAIT_MS);
  return()=>{stopped=true;clearTimeout(timer);if(id)waiting.delete(id)};
 },[url,body]);
 return name&&shown.name===name?shown.choices:NONE;
}
