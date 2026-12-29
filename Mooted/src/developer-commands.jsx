// Slash command editor: a form for everyday edits, with the full JSON one click away.
import React from 'react';
import {Braces,ChevronDown,List,Plus,SquareSlash,Trash2} from 'lucide-react';
import {MootedSelect} from './mooted-select.jsx';
import {DevUnsavedBar} from './developer-unsaved-bar.jsx';
import {MOOTED_PERMISSIONS} from './bot-permissions.js';
import {isCommandBranch} from './command-structure.js';

const TYPES=[['string','Text'],['integer','Whole number'],['number','Number'],['boolean','Yes or no'],['user','Member'],['role','Role'],['channel','Channel'],['mentionable','Member or role']];
const PLACES=[[0,'Servers'],[1,'DMs with the bot'],[2,'Other DMs and groups']];
const MAX_OPTIONS=10,MAX_COMMANDS=100;
const permissionLabel=key=>key.replace(/[A-Z]/g,letter=>' '+letter.toLowerCase()).replace(/^./,letter=>letter.toUpperCase());
const cleanName=value=>value.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9_-]/g,'').slice(0,32);
// Mooted needs required fields before optional ones, so the form keeps them in that order when saving.
const ordered=options=>(options||[]).map(option=>isCommandBranch(option)?{...option,options:ordered(option.options)}:option).sort((a,b)=>Number(Boolean(b.required))-Number(Boolean(a.required)));
const pretty=commands=>JSON.stringify(commands,null,2);

async function send(url,options){
 const response=await fetch(url,options),data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||'The request failed. Please try again.');
 return data.commands;
}

function OptionList({options=[],onChange,depth=0,path}){
 // A command holds either subcommands or plain fields, never both.
 const branches=options.some(isCommandBranch),plain=options.some(option=>!isCommandBranch(option));
 const types=[...(branches&&options.length>1?[]:TYPES),...(plain&&options.length>1?[]:[...(depth<2?[['subcommand','Subcommand']]:[]),...(depth===0?[['subcommand_group','Subcommand group']]:[])])];
 const allowed=depth===1&&path.group?[['subcommand','Subcommand']]:depth===0?types:TYPES;
 const update=(index,values)=>onChange(options.map((option,at)=>at===index?{...option,...values}:option));
 const setType=(index,type)=>onChange(options.map((option,at)=>{
  if(at!==index)return option;
  const base={name:option.name,description:option.description,type};
  return type.startsWith('subcommand')?{...base,options:isCommandBranch(option)&&option.type===type?option.options:[]}:{...base,required:Boolean(option.required)};
 }));
 const add=()=>onChange([...options,{name:'',description:'',...(branches||path.group?{type:'subcommand',options:[]}:{type:'string',required:false})}]);
 return <div className="dev-options">
  {options.map((option,index)=>{
   const label=`${path.label} field ${index+1}`,branch=isCommandBranch(option);
   return <div className="dev-option" key={index}>
    <div className="dev-option-row">
     <label>Name<input aria-label={label+' name'} value={option.name} placeholder={branch?'clear':'member'} onChange={event=>update(index,{name:cleanName(event.target.value)})}/></label>
     <label>Type<MootedSelect aria-label={label+' type'} value={option.type} onChange={event=>setType(index,event.target.value)}>{allowed.map(([key,name])=><option key={key} value={key}>{name}</option>)}</MootedSelect></label>
     <label className="dev-option-description">Description<input aria-label={label+' description'} value={option.description} maxLength={100} placeholder="What to enter here" onChange={event=>update(index,{description:event.target.value})}/></label>
     {!branch&&<label className="dev-option-required">Required<input type="checkbox" role="switch" aria-label={label+' required'} checked={Boolean(option.required)} onChange={event=>update(index,{required:event.target.checked})}/></label>}
     <button type="button" className="dev-icon-button danger" aria-label={'Remove '+(option.name||label)} title="Remove" onClick={()=>onChange(options.filter((_,at)=>at!==index))}><Trash2/></button>
    </div>
    {option.choices?.length>0&&<small>{option.choices.length} set {option.choices.length===1?'choice':'choices'}. Use the JSON view to change them.</small>}
    {branch&&<OptionList options={option.options} depth={depth+1} path={{label:option.name||label,group:option.type==='subcommand_group'}} onChange={next=>update(index,{options:next})}/>}
   </div>;
  })}
  {options.length<MAX_OPTIONS&&<button type="button" className="dev-add-line" onClick={add}><Plus/>{branches||path.group?'Add subcommand':'Add field'}</button>}
 </div>;
}

function CommandCard({command,open,onToggle,onChange,onRemove}){
 const contexts=command.contexts||[0,1,2],set=values=>onChange({...command,...values});
 return <article className="dev-command" data-open={open||undefined}>
  <header>
   <button type="button" className="dev-command-toggle" aria-expanded={open} onClick={onToggle}>
    <span className="dev-command-icon"><SquareSlash/></span>
    <span><b>/{command.name||'new-command'}</b><small>{command.description||'No description yet'}</small></span>
    <ChevronDown/>
   </button>
   <button type="button" className="dev-icon-button danger" aria-label={'Delete /'+(command.name||'new-command')} title="Delete command" onClick={onRemove}><Trash2/></button>
  </header>
  {open&&<div className="dev-command-body">
   <div className="dev-field-pair">
    <label>Name<input value={command.name} placeholder="new-command" onChange={event=>set({name:cleanName(event.target.value)})}/></label>
    <label>Who can use it<MootedSelect aria-label="Permission needed" value={command.permission||''} onChange={event=>set({permission:event.target.value||null})}><option value="">Everyone</option>{MOOTED_PERMISSIONS.map(key=><option key={key} value={key}>{permissionLabel(key)}</option>)}</MootedSelect></label>
   </div>
   <label>Description<input value={command.description} maxLength={100} placeholder="What this command does" onChange={event=>set({description:event.target.value})}/></label>
   <fieldset className="dev-places"><legend>Where it works</legend>{PLACES.map(([key,label])=><label key={key}><input type="checkbox" checked={contexts.includes(key)} disabled={contexts.length===1&&contexts[0]===key} onChange={event=>set({contexts:event.target.checked?[...contexts,key].sort():contexts.filter(value=>value!==key)})}/>{label}</label>)}</fieldset>
   <h3>Fields</h3>
   <OptionList options={command.options} path={{label:'/'+(command.name||'new-command')}} onChange={options=>set({options})}/>
  </div>}
 </article>;
}

export function DeveloperCommandsPanel({applicationId,onDirty,attention}){
 const url='/api/developer/applications/'+applicationId+'/commands';
 const [saved,setSaved]=React.useState(null),[commands,setCommands]=React.useState([]),[raw,setRaw]=React.useState(null),[open,setOpen]=React.useState(-1),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
 React.useEffect(()=>{let active=true;send(url).then(result=>{if(active){setSaved(pretty(result));setCommands(result)}}).catch(problem=>{if(active)setError(problem.message)});return()=>{active=false}},[url]);
 const dirty=saved!==null&&(raw??pretty(commands))!==saved;
 React.useEffect(()=>{onDirty(dirty)},[dirty,onDirty]);
 React.useEffect(()=>()=>onDirty(false),[onDirty]);
 const parse=()=>{let value;try{value=JSON.parse(raw)}catch{throw Error('This isn’t valid JSON yet. Check for a missing comma, quote or bracket.')}if(!Array.isArray(value)||value.some(item=>!item||typeof item!=='object'||item.options!==undefined&&!Array.isArray(item.options)))throw Error('Commands must be a JSON list, like [ { "name": "ping", "description": "…" } ].');return value};
 const showForm=()=>{try{const value=parse();setCommands(value);setRaw(null);setOpen(-1);setError('')}catch(problem){setError(problem.message)}};
 const save=async()=>{
  setBusy(true);setError('');
  try{
   const next=raw===null?commands.map(command=>({...command,options:ordered(command.options)})):parse();
   const result=await send(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({commands:next})});
   setSaved(pretty(result));setCommands(result);setOpen(-1);if(raw!==null)setRaw(pretty(result));
  }catch(problem){setError(problem.message)}finally{setBusy(false)}
 };
 const reset=()=>{setCommands(JSON.parse(saved));setRaw(raw===null?null:saved);setOpen(-1);setError('')};
 const change=(index,next)=>setCommands(current=>current.map((command,at)=>at===index?next:command));
 return <>
  <div className="dev-toolbar">
   <div className="dev-segment" role="group" aria-label="Editor view">
    <button type="button" aria-pressed={raw===null} onClick={()=>raw!==null&&showForm()}><List/>Commands</button>
    <button type="button" aria-pressed={raw!==null} disabled={saved===null} onClick={()=>{if(raw===null){setRaw(pretty(commands));setError('')}}}><Braces/>JSON</button>
   </div>
   {raw===null&&<button type="button" className="dev-primary" disabled={saved===null||commands.length>=MAX_COMMANDS} onClick={()=>{setCommands([...commands,{name:'',description:'',options:[],permission:null,contexts:[0,1,2]}]);setOpen(commands.length)}}><Plus/>New command</button>}
  </div>
  {error&&<div className="dev-error" role="alert">{error}</div>}
  {saved===null?!error&&<p role="status">Loading commands…</p>:raw!==null?<section className="dev-bot-card"><p>Everything a command can hold, including set choices and number limits. See the <a href="/docs/reference/">API reference</a> for each setting.</p><textarea className="dev-json" aria-label="Command definitions JSON" rows={22} spellCheck={false} value={raw} disabled={busy} onChange={event=>setRaw(event.target.value)}/></section>
  :commands.length?<div className="dev-command-list">{commands.map((command,index)=><CommandCard key={index} command={command} open={open===index} onToggle={()=>setOpen(open===index?-1:index)} onChange={next=>change(index,next)} onRemove={()=>{setCommands(commands.filter((_,at)=>at!==index));setOpen(-1)}}/>)}</div>
  :<section className="dev-empty"><SquareSlash/><h2>No commands yet</h2><p>Add one and members can run it by typing / in a channel.</p></section>}
  {dirty&&<DevUnsavedBar attention={attention} busy={busy} onReset={reset} onSave={save}/>}
 </>;
}
