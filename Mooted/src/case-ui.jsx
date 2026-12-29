// Pieces shared by the support pages, the bug board and their staff panels.
import React from 'react';
import {FileText,LoaderCircle,Paperclip,X} from 'lucide-react';
import {clientDetails,formatBuildDate,isMootedDesktop,desktopAppName,refinedSystem} from './client-info.js';
import './case-ui.css';

export async function api(url,method='GET',body){
 const form=body instanceof FormData;
 let response;
 try{response=await fetch(url,{method,headers:body&&!form?{'Content-Type':'application/json'}:undefined,body:form?body:body?JSON.stringify(body):undefined})}
 catch{throw Error('Mooted could not be reached. Check your connection and try again.')}
 const data=response.status===204?{}:await response.json().catch(()=>({}));
 if(!response.ok){const error=Error(data.error||'Something went wrong. Try again.');error.status=response.status;throw error}
 return data;
}

// undefined while loading, null when signed out.
export function useViewer(){
 const [viewer,setViewer]=React.useState(undefined);
 React.useEffect(()=>{let active=true;api('/api/me').then(data=>active&&setViewer(data.user)).catch(()=>active&&setViewer(null));return()=>{active=false}},[]);
 return viewer;
}
export const signInPath=()=>'/login?next='+encodeURIComponent(location.pathname+location.search);

// Calls again every few seconds, but only while the page is visible.
export function usePolling(callback,delay){
 const latest=React.useRef(callback);latest.current=callback;
 React.useEffect(()=>{
  const run=()=>{if(document.visibilityState==='visible')latest.current()};
  const timer=setInterval(run,delay);document.addEventListener('visibilitychange',run);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',run)};
 },[delay]);
}

const units=[['year',31536e6],['month',2592e6],['week',6048e5],['day',864e5],['hour',36e5],['minute',6e4]];
export function Ago({value}){
 if(!value)return null;
 // SQLite's own timestamps (account creation) are UTC without saying so.
 const date=new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value)?value.replace(' ','T')+'Z':value),passed=date-Date.now(),[unit,size]=units.find(([,size])=>Math.abs(passed)>=size)||[];
 const label=unit?new Intl.RelativeTimeFormat('en-GB',{numeric:'auto'}).format(Math.round(passed/size),unit):'just now';
 return <time dateTime={value} title={date.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})}>{label}</time>;
}

// A small, safe subset of Markdown. Everything becomes React elements, so nothing typed can turn into HTML.
const inline=/`([^`\n]+)`|\*\*([^*\n]+)\*\*|(https?:\/\/[^\s<>"'`]+[^\s<>"'`.,;:!?)\]}])|(^|[\s(])#(\d{1,9})\b/g;
function Inline({text}){
 const out=[];let last=0,key=0;
 for(const match of text.matchAll(inline)){
  if(match.index>last)out.push(text.slice(last,match.index));
  if(match[1])out.push(<code key={key++}>{match[1]}</code>);
  else if(match[2])out.push(<strong key={key++}>{match[2]}</strong>);
  else if(match[3])out.push(<a key={key++} href={match[3]} target="_blank" rel="noopener noreferrer nofollow ugc">{match[3]}</a>);
  else out.push(match[4],<a key={key++} href={'/bugs/'+match[5]}>#{match[5]}</a>);
  last=match.index+match[0].length;
 }
 if(last<text.length)out.push(text.slice(last));
 return out;
}
const Lines=({lines})=>lines.map((line,index)=><React.Fragment key={index}>{index>0&&<br/>}<Inline text={line}/></React.Fragment>);
export function RichText({text}){
 const blocks=[];
 String(text||'').split(/```(?:[\w-]*\n)?/).forEach((part,index)=>{
  if(index%2){if(part.trim())blocks.push({type:'pre',text:part.replace(/\n$/,'')});return}
  for(const chunk of part.split(/\n{2,}/)){
   for(const line of chunk.split('\n')){
    if(!line.trim())continue;
    const item=/^\s*(?:([-*])|(\d{1,3})[.)])\s+(.*)$/.exec(line),quote=/^>\s?(.*)$/.exec(line),type=item?(item[1]?'ul':'ol'):quote?'quote':'p',value=item?item[3]:quote?quote[1]:line;
    const previous=blocks.at(-1);
    if(previous?.type===type&&previous.open)previous.lines.push(value);else{if(previous)previous.open=false;blocks.push({type,lines:[value],start:item?.[2],open:true})}
   }
   if(blocks.length&&!['ol','ul'].includes(blocks.at(-1).type))blocks.at(-1).open=false;
  }
  if(blocks.length)blocks.at(-1).open=false;
 });
 return <div className="case-text" data-no-translate>{blocks.map((block,index)=>block.type==='pre'?<pre key={index}><code>{block.text}</code></pre>
  :block.type==='ul'?<ul key={index}>{block.lines.map((line,item)=><li key={item}><Inline text={line}/></li>)}</ul>
  :block.type==='ol'?<ol key={index} start={Number(block.start)||1}>{block.lines.map((line,item)=><li key={item}><Inline text={line}/></li>)}</ol>
  :block.type==='quote'?<blockquote key={index}><Lines lines={block.lines}/></blockquote>
  :<p key={index}><Lines lines={block.lines}/></p>)}</div>;
}

const fileSize=bytes=>bytes>=1048576?`${(bytes/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(bytes/1024))} KB`;
export function Files({files}){
 if(!files?.length)return null;
 return <ul className="case-files" aria-label="Attachments">{files.map(file=><li key={file.id}>
  {file.mime.startsWith('image/')?<a href={file.url} target="_blank" rel="noopener noreferrer"><img src={file.url} alt={file.name} loading="lazy"/></a>
   :file.mime.startsWith('video/')?<video src={file.url} controls preload="metadata" aria-label={file.name}/>
   :<a className="case-file" href={file.url} download={file.name}><FileText aria-hidden="true"/><span>{file.name}<small>{fileSize(file.size)}</small></span></a>}
 </li>)}</ul>;
}

// Uploads as soon as a file is chosen, dropped or pasted. `files` holds what the server accepted.
export function useUploads(url,limit){
 const [files,setFiles]=React.useState([]),[pending,setPending]=React.useState(0),[error,setError]=React.useState('');
 const count=React.useRef(0);count.current=files.length+pending;
 const add=async chosen=>{
  const picked=[...chosen].slice(0,Math.max(0,limit-count.current));
  setError(picked.length<chosen.length?`You can add up to ${limit} files.`:'');
  setPending(value=>value+picked.length);
  await Promise.all(picked.map(async file=>{
   const form=new FormData();form.append('file',file,file.name||'pasted.png');
   try{const data=await api(url,'POST',form);setFiles(current=>[...current,data.file])}
   catch(problem){setError(`${file.name}: ${problem.message}`)}
   finally{setPending(value=>value-1)}
  }));
 };
 const remove=file=>{setFiles(current=>current.filter(item=>item.id!==file.id));const [path,query]=url.split('?');api(`${path}/${file.id}${query?'?'+query:''}`,'DELETE').catch(()=>{})};
 return {files,pending,error,add,remove,reset:()=>{setFiles([]);setError('')},ids:files.map(file=>file.id),limit};
}
export function FilePicker({uploads,hint}){
 const input=React.useRef(null),{files,pending,limit}=uploads;
 return <div className="case-picker">
  {(files.length>0||pending>0)&&<ul className="case-picked">{files.map(file=><li key={file.id}><FileText aria-hidden="true"/><span>{file.name}</span><small>{fileSize(file.size)}</small><button type="button" aria-label={'Remove '+file.name} onClick={()=>uploads.remove(file)}><X/></button></li>)}
   {pending>0&&<li role="status"><LoaderCircle className="case-spin" aria-hidden="true"/><span>Uploading…</span></li>}</ul>}
  <div className="case-picker-row"><button type="button" className="case-button" disabled={files.length+pending>=limit} onClick={()=>input.current.click()}><Paperclip aria-hidden="true"/>Add files</button>{hint&&<small>{hint}</small>}</div>
  <input ref={input} type="file" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,.txt,.log,.json,.md" onChange={event=>{uploads.add(event.target.files);event.target.value=''}}/>
  {uploads.error&&<p className="case-error" role="alert">{uploads.error}</p>}
 </div>;
}
// Spread on a form or text box to accept dropped and pasted files.
export const fileTarget=uploads=>({
 onPaste:event=>{const files=event.clipboardData?.files;if(files?.length){event.preventDefault();uploads.add(files)}},
 onDragOver:event=>{if(event.dataTransfer?.types.includes('Files'))event.preventDefault()},
 onDrop:event=>{if(event.dataTransfer?.files.length){event.preventDefault();uploads.add(event.dataTransfer.files)}},
});

export function Field({label,hint,error,count,limit,children}){
 const id=React.useId();
 return <div className="case-field"><label htmlFor={id}>{label}</label>{hint&&<p id={id+'-hint'}>{hint}</p>}
  {React.cloneElement(children,{id,'aria-describedby':hint?id+'-hint':undefined,'aria-invalid':error?true:undefined})}
  {limit&&count>limit*.8&&<small className={count>limit?'over':''}>{count.toLocaleString('en-GB')} / {limit.toLocaleString('en-GB')}</small>}</div>;
}

export function Pager({page,pages,onPage}){
 if(pages<2)return null;
 return <nav className="case-pager" aria-label="Pages"><button type="button" className="case-button" disabled={page<=1} onClick={()=>onPage(page-1)}>Previous</button><span>Page {page} of {pages}</span><button type="button" className="case-button" disabled={page>=pages} onClick={()=>onPage(page+1)}>Next</button></nav>;
}

// The native dialog keeps focus inside, closes with Escape and returns focus when it closes.
export function CaseDialog({title,children,onClose}){
 const dialog=React.useRef(null),heading=React.useId();
 React.useEffect(()=>{const element=dialog.current;if(!element.open)element.showModal();return()=>element.close()},[]);
 return <dialog ref={dialog} className="case-dialog" aria-labelledby={heading} onCancel={event=>{event.preventDefault();onClose()}} onMouseDown={event=>{if(event.target===dialog.current)onClose()}}>
  <div><header><h2 id={heading}>{title}</h2><button type="button" aria-label="Close" onClick={onClose}><X/></button></header>{children}</div>
 </dialog>;
}

export function Avatar({person,size=36}){
 return <span className="case-avatar" style={{width:size,height:size,fontSize:size*.42}} aria-hidden="true">{person?.avatarUrl?<img src={person.avatarUrl} alt="" loading="lazy"/>:(person?.displayName||'?')[0].toUpperCase()}</span>;
}

// "Chrome 140 · macOS 26 (Apple silicon) · build 21/12/2026", as in Settings.
export async function buildSummary(){
 const details=clientDetails(),system=await refinedSystem(details);
 let desktop='';
 if(isMootedDesktop()){try{desktop=(await window.mootedDesktop?.updates?.state?.())?.current||''}catch{}desktop=desktopAppName()+(desktop?' '+desktop:'')}
 const date=formatBuildDate();
 return [desktop||details.browser,system,date&&'build '+date].filter(Boolean).join(' · ');
}
