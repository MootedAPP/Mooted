import React from 'react';
import {Bold,Italic,Underline,Strikethrough,EyeOff,Code,SquareCode,Quote,ChevronDown,ArrowUp,ArrowDown,Copy,Trash2,Plus,ExternalLink,MousePointerClick,ListChecks,CircleAlert,Pencil,Unlink,Link2,LoaderCircle} from 'lucide-react';
import {WebhookEmbedEditor} from './webhook-embed-editor.jsx';
import {webhookEmbedText} from './webhook-embeds.js';
import {buttonProblem,messageIdFrom,newPress,MAX_PRESS_DEPTH} from './webhook-drafts.js';

const MAX_LENGTH=2000;
const tools=[
  {label:'Bold',icon:Bold,before:'**',key:'b'},
  {label:'Italic',icon:Italic,before:'*',key:'i'},
  {label:'Underline',icon:Underline,before:'__',key:'u'},
  {label:'Strikethrough',icon:Strikethrough,before:'~~'},
  {label:'Spoiler',icon:EyeOff,before:'||'},
  {label:'Inline code',icon:Code,before:'`'},
  {label:'Code block',icon:SquareCode,before:'```\n',after:'\n```',block:true},
  {label:'Quote',icon:Quote,line:'> '},
];
const styles=[[1,'Primary'],[2,'Secondary'],[3,'Success'],[4,'Danger'],[5,'Link']];
const swap=(list,index,delta)=>{const next=[...list];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next};
const replace=(list,index,value)=>list.map((item,i)=>i===index?value:item);
const without=(list,index)=>list.filter((_,i)=>i!==index);
const newButton=depth=>({type:2,style:depth<MAX_PRESS_DEPTH?1:5,label:'',url:'',custom_id:'',disabled:false,...(depth<MAX_PRESS_DEPTH?{press:newPress()}:{})});

function Controls({name,index,count,full,onMove,onCopy,onRemove}){
  return <span className="whs-embed-controls" onClick={event=>event.preventDefault()}>
    {count>1&&<><button type="button" title="Move up" aria-label={`Move ${name} up`} disabled={!index} onClick={()=>onMove(-1)}><ArrowUp/></button>
    <button type="button" title="Move down" aria-label={`Move ${name} down`} disabled={index===count-1} onClick={()=>onMove(1)}><ArrowDown/></button></>}
    {onCopy&&<button type="button" title="Duplicate" aria-label={`Duplicate ${name}`} disabled={full} onClick={onCopy}><Copy/></button>}
    {onRemove&&<button type="button" title="Remove" aria-label={`Remove ${name}`} onClick={onRemove}><Trash2/></button>}
  </span>;
}

// The message a button sends, and who it is for.
function PressFields({press,interactive,defaultName,depth,onChange}){
  const patch=value=>onChange({...press,...value});
  return <div className="whs-press">
    <b className="whs-label">When pressed, send this</b>
    <label className="whs-embed-inline"><input type="checkbox" checked={press.reply} onChange={event=>patch({reply:event.target.checked})}/>As a reply to the message with the button</label>
    <label className="whs-embed-inline"><input type="checkbox" checked={press.ephemeral} onChange={event=>patch({ephemeral:event.target.checked})}/>Only the person who pressed it can see it</label>
    <MessageFields message={press.message} interactive={interactive} defaultName={defaultName} depth={depth+1} onChange={message=>patch({message})}/>
  </div>;
}

function ButtonFields({item,interactive,defaultName,depth,onChange}){
  const problem=buttonProblem(item,interactive),patch=value=>onChange({...item,...value});
  return <div className="whs-embed-body">
    {depth<MAX_PRESS_DEPTH&&<div className="whs-button-styles" role="group" aria-label="Button style">{styles.map(([style,label])=><button key={style} type="button" className={'style-'+style} aria-pressed={item.style===style} onClick={()=>patch({style,...(style!==5&&!item.press&&!(interactive&&item.custom_id)?{press:newPress()}:{})})}>{style===5&&<ExternalLink aria-hidden="true"/>}{label}</button>)}</div>}
    <div className="whs-button-row"><label>Label<input maxLength={80} value={item.label||''} onChange={event=>patch({label:event.target.value})}/></label>
      <label>Emoji<input maxLength={32} placeholder="None" value={item.emoji?.name||''} onChange={event=>patch({emoji:event.target.value.trim()?{name:event.target.value.trim()}:undefined})}/></label></div>
    {item.style===5?<label>Link<input type="url" maxLength={512} placeholder="https://" value={item.url||''} onChange={event=>patch({url:event.target.value})}/></label>
      :<>{interactive&&<div className="whs-press-kind" role="group" aria-label="When pressed">{[[true,'Send a message'],[false,'Tell your bot']].map(([sends,label])=><button key={label} type="button" aria-pressed={Boolean(item.press)===sends} onClick={()=>Boolean(item.press)===sends||patch({press:sends?newPress():undefined})}>{label}</button>)}</div>}
      {item.press?<PressFields press={item.press} interactive={interactive} defaultName={defaultName} depth={depth} onChange={press=>patch({press})}/>:<label>Button ID<input maxLength={100} placeholder="What your bot listens for, like signup:friday" value={item.custom_id||''} onChange={event=>patch({custom_id:event.target.value})}/></label>}</>}
    <label className="whs-embed-inline"><input type="checkbox" checked={Boolean(item.disabled)} onChange={event=>patch({disabled:event.target.checked})}/>Greyed out, can’t be pressed</label>
    {problem&&<p className="whs-inline-error"><CircleAlert aria-hidden="true"/><span>{problem}</span></p>}
  </div>;
}

// Up to five rows, each with up to five buttons. Select menus arrive through JSON and can be moved or removed here.
export function ButtonsEditor({rows,interactive,defaultName,depth=0,onChange}){
  const setRow=(index,components)=>onChange(components.length?replace(rows,index,{type:1,components}):without(rows,index));
  return <section aria-label="Buttons">
    <div className="whs-label-row"><b className="whs-label">Buttons</b>{rows.length>0&&<span className="whs-count">{rows.length} of 5 rows</span>}</div>
    <div className="whs-embeds">
      {rows.map((row,r)=><div className="whs-row-card" key={r}>
        <header><b>Row {r+1}</b><Controls name={'row '+(r+1)} index={r} count={rows.length} onMove={delta=>onChange(swap(rows,r,delta))} onRemove={()=>onChange(without(rows,r))}/></header>
        {row.components.map((item,c)=>{const Icon=item.type!==2?ListChecks:item.style===5?ExternalLink:MousePointerClick,problem=item.type===2&&buttonProblem(item,interactive),name=item.type!==2?item.placeholder||'Select menu':item.label||item.emoji?.name||'New button';
          const summary=<><Icon aria-hidden="true"/><b>{item.type===2&&item.label&&item.emoji?.name?item.emoji.name+' ':''}{name}</b>{problem&&<CircleAlert className="whs-warn" aria-label="Needs attention"/>}<Controls name={name} index={c} count={row.components.length} full={row.components.length>=5} onMove={delta=>setRow(r,swap(row.components,c,delta))} onCopy={item.type===2?()=>setRow(r,[...row.components.slice(0,c+1),{...item,custom_id:item.custom_id?item.custom_id.slice(0,95)+'-copy':''},...row.components.slice(c+1)]):undefined} onRemove={()=>setRow(r,without(row.components,c))}/></>;
          return item.type!==2?<div className="whs-embed-card whs-button-card" key={c}><div className="whs-button-summary">{summary}</div><p className="whs-muted">Change this menu’s options in the JSON tab.</p></div>
          :<details className={'whs-embed-card whs-button-card style-'+item.style} key={c} open={item.open||undefined}><summary><ChevronDown aria-hidden="true"/>{summary}</summary><ButtonFields item={item} interactive={interactive} defaultName={defaultName} depth={depth} onChange={value=>setRow(r,replace(row.components,c,value))}/></details>})}
        {row.components.length<5&&(row.components[0]?.type??2)===2&&<button type="button" className="whs-secondary" onClick={()=>setRow(r,[...row.components,{...newButton(depth),open:true}])}><Plus/>Add button</button>}
      </div>)}
      <button type="button" className="whs-add-embed" disabled={rows.length>=5} onClick={()=>onChange([...rows,{type:1,components:[{...newButton(depth),open:true}]}])}><Plus/>{rows.length?'Add another row':'Add a button'}</button>
    </div>
  </section>;
}

function Composer({value,onChange,onSend}){
  const textarea=React.useRef(null),pending=React.useRef(null),id=React.useId();
  React.useLayoutEffect(()=>{const range=pending.current,el=textarea.current;if(!range||!el)return;pending.current=null;el.focus();el.setSelectionRange(range[0],range[1])},[value]);
  React.useLayoutEffect(()=>{const el=textarea.current;if(!el)return;el.style.height='auto';el.style.height=Math.min(Math.max(el.scrollHeight+2,110),420)+'px'},[value]);
  const length=value.trim().length;
  const apply=tool=>{
    const el=textarea.current;if(!el)return;
    const start=el.selectionStart,end=el.selectionEnd,selected=value.slice(start,end);
    if(tool.line){
      const lineStart=value.lastIndexOf('\n',start-1)+1,quoted=value.slice(lineStart,end).split('\n').map(line=>tool.line+line).join('\n');
      pending.current=[lineStart,lineStart+quoted.length];onChange(value.slice(0,lineStart)+quoted+value.slice(end));return;
    }
    let before=tool.before,after=tool.after??tool.before;const text=selected||'text';
    // Code block fences need lines of their own.
    if(tool.block){if(start>0&&value[start-1]!=='\n')before='\n'+before;if(end<value.length&&value[end]!=='\n')after+='\n'}
    pending.current=[start+before.length,start+before.length+text.length];onChange(value.slice(0,start)+before+text+after+value.slice(end));
  };
  const onKeyDown=event=>{
    if(!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey)return;
    if(event.key==='Enter'){if(!onSend)return;event.preventDefault();onSend();return}
    const tool=tools.find(item=>item.key===event.key.toLowerCase());if(tool){event.preventDefault();apply(tool)}
  };
  return <section aria-label="Text">
    <div className="whs-label-row"><label className="whs-label" htmlFor={id}>Text</label><span className={'whs-count'+(length>MAX_LENGTH?' over':length>MAX_LENGTH*.9?' near':'')}>{length.toLocaleString('en-GB')} / {MAX_LENGTH.toLocaleString('en-GB')}</span></div>
    <div className="whs-composer">
      <textarea id={id} ref={textarea} value={value} onChange={event=>onChange(event.target.value)} onKeyDown={onKeyDown} placeholder="Write your message. Markdown works here." rows={4}/>
      <div className="whs-toolbar" role="toolbar" aria-label="Formatting">{tools.map(tool=>{const Icon=tool.icon;return <button key={tool.label} type="button" title={tool.label} aria-label={tool.label} onClick={()=>apply(tool)}><Icon aria-hidden="true"/></button>})}</div>
    </div>
  </section>;
}

// Links this draft to a message the webhook already sent, so sending saves changes to it instead.
function SentMessage({message,ready,onLoad,onUnlink,onDelete}){
  const [open,setOpen]=React.useState(false),[link,setLink]=React.useState(''),[busy,setBusy]=React.useState(''),[error,setError]=React.useState(''),[sure,setSure]=React.useState(false);
  const id=messageIdFrom(link);
  const run=async(kind,work)=>{setBusy(kind);setError('');try{await work();setOpen(false);setLink('');setSure(false)}catch(failure){setError(failure.message)}finally{setBusy('')}};
  const known=message.target||message.sent;
  return <div className="whs-sent">
    {message.target?<p><Pencil aria-hidden="true"/><span>Editing message {message.target}. Saving changes the one in the channel.</span></p>:message.sent?<p><span>This was sent as message {message.sent}.</span></p>:null}
    <div>
      {known?<>
        {message.target?<button type="button" className="whs-secondary" onClick={onUnlink}><Unlink aria-hidden="true"/>Send as new instead</button>
        :<button type="button" className="whs-secondary" disabled={!ready||Boolean(busy)} onClick={()=>run('load',()=>onLoad(message.sent))}><Pencil aria-hidden="true"/>Edit it</button>}
        <button type="button" className="whs-secondary danger" disabled={!ready||Boolean(busy)} onClick={()=>sure?run('delete',()=>onDelete(known)):setSure(true)} onBlur={()=>setSure(false)}>{busy==='delete'?<LoaderCircle className="whs-spin"/>:<Trash2 aria-hidden="true"/>}{sure?'Delete it for everyone?':'Delete from channel'}</button>
      </>:!open&&<button type="button" className="whs-text-button" onClick={()=>setOpen(true)}><Link2 aria-hidden="true"/>Edit a message you already sent</button>}
    </div>
    {open&&!known&&<form onSubmit={event=>{event.preventDefault();if(id&&ready)run('load',()=>onLoad(id))}}>
      <label>Message link<input autoFocus value={link} onChange={event=>{setLink(event.target.value);setError('')}} placeholder="Right-click the message, then Copy message link"/></label>
      <div><button type="button" className="whs-secondary" onClick={()=>{setOpen(false);setError('')}}>Cancel</button><button type="submit" className="whs-primary" disabled={!id||!ready||Boolean(busy)}>{busy?'Loading…':'Load message'}</button></div>
      {!ready&&<p className="whs-muted">Add the webhook URL that sent it first.</p>}
    </form>}
    {error&&<p className="whs-inline-error" role="alert"><CircleAlert aria-hidden="true"/><span>{error}</span></p>}
  </div>;
}

// Everything a message can hold. Buttons use it too, for the message they send.
function MessageFields({message,interactive,defaultName,depth=0,onChange,onSend}){
  const set=patch=>onChange({...message,...patch});
  const embedLength=React.useMemo(()=>webhookEmbedText(message.embeds).replace(/\n/g,'').length,[message.embeds]);
  return <>
      <Composer value={message.content} onChange={content=>set({content})} onSend={onSend}/>
      {!message.target&&<details className="whs-embed-part whs-profile"><summary><ChevronDown aria-hidden="true"/>Name and picture<small>{message.username||(message.avatarUrl?'Own picture':defaultName)}</small></summary><div>
        <label>Name<input maxLength={80} placeholder={defaultName} value={message.username} onChange={event=>set({username:event.target.value})}/></label>
        <label>Picture link<input type="url" maxLength={2048} placeholder="https://" value={message.avatarUrl} onChange={event=>set({avatarUrl:event.target.value})}/></label>
        <p className="whs-muted">Only for this message. Leave them empty to use the webhook’s own.</p>
      </div></details>}
      <WebhookEmbedEditor embeds={message.embeds} onChange={embeds=>set({embeds})} length={embedLength}/>
      <ButtonsEditor rows={message.components} interactive={interactive} defaultName={defaultName} depth={depth} onChange={components=>set({components})}/>
  </>;
}

export function MessageEditor({message,index,count,full,interactive,ready,defaultName,onChange,onMove,onCopy,onRemove,onSend,onLoad,onDelete}){
  const set=patch=>onChange({...message,...patch}),title=message.content.trim().split('\n')[0]||message.embeds.find(embed=>embed.title)?.title||'';
  return <details className="whs-message" open>
    <summary><ChevronDown aria-hidden="true"/><b>{count>1?'Message '+(index+1):'Message'}</b><small>{title}</small>
      <Controls name={'message '+(index+1)} index={index} count={count} full={full} onMove={onMove} onCopy={onCopy} onRemove={count>1?onRemove:undefined}/></summary>
    <div className="whs-message-body">
      <MessageFields message={message} interactive={interactive} defaultName={defaultName} onChange={onChange} onSend={onSend}/>
      <SentMessage message={message} ready={ready} onLoad={onLoad} onUnlink={()=>set({target:null,sent:null})} onDelete={onDelete}/>
    </div>
  </details>;
}
