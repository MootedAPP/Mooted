import {MessageEditor} from './webhook-message-editor.jsx';
import {MAX_MESSAGES,emptyMessage,isEmpty,prepareMessage,readMessage,readImport,encodeShare,draftFields} from './webhook-drafts.js';
import {prepareWebhookEmbeds} from './webhook-embeds.js';
import {MessageEmbeds} from './message-embeds.jsx';
import {MessageComponents} from './bot-interactions.jsx';
import './message-embeds.css';
import React from 'react';
import {Send,Trash2,CircleAlert,CircleCheck,LoaderCircle,Link2,Hash,Info,Webhook,Keyboard,Bookmark,Copy,X,Plus,Share2,Download,Archive,Eye} from 'lucide-react';
import {LandingMasthead} from './landing-header.jsx';
import MessageMarkdown from './message-markdown.jsx';
import LinkPreviews from './link-preview.jsx';
import {BotTag} from './bot-verification.jsx';
import {formatMessageTime} from './message-time.js';

// Webhook composer for Mooted webhooks (Discohook-style): paste a URL, write one or more messages, preview, send, and edit them later.
const PRODUCTION_ORIGIN='https://mooted.app';
const DRAFT_KEY='mooted-webhook-sender-draft';

// Accepts only Mooted webhook execute URLs: this site's origin or https://mooted.app, path /api/webhooks/<token>.
export function parseWebhookUrl(value,origin=globalThis.location?.origin){
  const raw=String(value||'').trim();
  if(!raw)return {empty:true};
  let url;
  try{url=new URL(raw)}catch{return {error:'That isn’t a full URL. Paste the whole webhook URL, starting with https://'}}
  if(/(^|\.)discord(app)?\.com$/i.test(url.hostname))return {error:'Discord webhooks can’t be used here. Paste a Mooted webhook URL instead.'};
  if(url.origin!==origin&&url.origin!==PRODUCTION_ORIGIN)return {error:'Only Mooted webhook URLs work here. They start with '+PRODUCTION_ORIGIN+'/api/webhooks/'};
  const match=url.pathname.match(/^\/api\/webhooks\/([\w-]{20,64})\/?$/);
  if(url.username||url.password||url.search||url.hash||!match)return {error:'This isn’t a Mooted webhook URL. It should look like '+url.origin+'/api/webhooks/ followed by a long token.'};
  return {token:match[1],endpoint:url.origin+'/api/webhooks/'+match[1],sameOrigin:url.origin===origin,origin:url.origin};
}

// Webhooks kept for next time, only when asked and only in this browser: anyone with the URL can post.
const SAVED_KEY='mooted-webhook-sender-saved',MAX_SAVED=10;
const readSaved=()=>{try{const value=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');return Array.isArray(value)?value.filter(item=>item&&typeof item.name==='string'&&parseWebhookUrl(item.url).token).slice(0,MAX_SAVED):[]}catch{return []}};

const templates=[
  ['Announcement',{content:'',embeds:[{title:'Big news',description:'Tell everyone what’s happening and why it matters.\n\n**What to do next**\nAdd a link or a short list of steps.',color:0x625bea}],components:[{type:1,components:[{type:2,style:5,label:'Read more',url:'https://mooted.app/'}]}]}],
  ['Update notes',{content:'A new update is out!',embeds:[{title:'What’s new',description:'',color:0x2fa36b,fields:[{name:'Added',value:'- Something new',inline:false},{name:'Fixed',value:'- Something that was broken',inline:false}]}]}],
  ['Event',{content:'',embeds:[{title:'Movie night',description:'Bring snacks. Everyone is welcome.',color:0xe0609a,fields:[{name:'When',value:'Friday, 8 pm',inline:true},{name:'Where',value:'Voice channel',inline:true}]}]}],
];

function useDebounced(value,delay){
  const [debounced,setDebounced]=React.useState(value);
  React.useEffect(()=>{const timer=setTimeout(()=>setDebounced(value),delay);return()=>clearTimeout(timer)},[value,delay]);
  return debounced;
}

function useNow(){
  const [now,setNow]=React.useState(()=>new Date());
  React.useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),30000);return()=>clearInterval(timer)},[]);
  return now;
}

// Drafts and backups stay in this browser.
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
const write=(key,value)=>{try{value?localStorage.setItem(key,JSON.stringify(value)):localStorage.removeItem(key);return true}catch{return false}};
const MESSAGES_KEY=DRAFT_KEY+'-messages',BACKUPS_KEY='mooted-webhook-sender-backups',MAX_BACKUPS=20;
const revive=list=>(Array.isArray(list)?list:[]).filter(item=>item&&typeof item==='object').slice(0,MAX_MESSAGES).map(item=>emptyMessage({content:String(item.content||''),username:String(item.username||''),avatarUrl:String(item.avatarUrl||''),embeds:Array.isArray(item.embeds)?item.embeds:[],components:(Array.isArray(item.components)?item.components:[]).filter(row=>Array.isArray(row?.components)),target:item.target||null}));
const readBackups=()=>{const list=read(BACKUPS_KEY,[]);return Array.isArray(list)?list.filter(item=>item?.name&&Array.isArray(item.messages)):[]};
// What the page opens with: a message in the link (from Share or Discohook), or the last draft.
function openingState(){
  let messages=revive(read(MESSAGES_KEY,null));
  if(!messages.length){let content='';try{content=localStorage.getItem(DRAFT_KEY)||'';localStorage.removeItem(DRAFT_KEY);const embeds=read(DRAFT_KEY+'-embeds',[]);localStorage.removeItem(DRAFT_KEY+'-embeds');messages=revive([{content,embeds}])}catch{messages=[emptyMessage()]}}
  let url='';try{url=sessionStorage.getItem('mooted-webhook-sender-open')||localStorage.getItem('mooted-webhook-sender-open')||'';localStorage.removeItem('mooted-webhook-sender-open');if(url)sessionStorage.setItem('mooted-webhook-sender-open',url)}catch{}
  if(!/[?#&]data=/.test(location.search+location.hash))return {messages,url,note:null};
  try{
    const shared=readImport(location.href);
    if(!messages.every(isEmpty))write(BACKUPS_KEY,[{name:'Before opening a link',savedAt:Date.now(),messages:messages.map(draftFields)},...readBackups()].slice(0,MAX_BACKUPS));
    return {messages:shared,url,note:messages.every(isEmpty)?null:{ok:true,text:'Opened the message from your link. What you had before is in Backups.'}};
  }catch(error){return {messages,url,note:{text:error.message}}}
}

// Every message as JSON: copy it for a script, or paste a saved one and apply it.
function JsonPanel({payloads,onApply}){
  const current=JSON.stringify(payloads.length===1?payloads[0]:{messages:payloads},null,2);
  const [draft,setDraft]=React.useState(null),[note,setNote]=React.useState(null);
  const apply=()=>{try{onApply(readImport(draft));setDraft(null);setNote({ok:true,text:'Applied to your message.'})}catch(error){setNote({text:error.message})}};
  const copy=async()=>{try{await navigator.clipboard.writeText(draft??current);setNote({ok:true,text:'Copied.'})}catch{setNote({text:'Couldn’t copy. Select the text and copy it yourself.'})}};
  return <div className="whs-json">
    <textarea aria-label="Message as JSON" spellCheck={false} value={draft??current} onChange={event=>{setDraft(event.target.value);setNote(null)}}/>
    <div><span className={note?.ok?'whs-json-ok':'whs-json-error'} role="status">{note?.text}</span>
      {draft!==null&&<button type="button" className="whs-secondary" onClick={()=>{setDraft(null);setNote(null)}}>Discard</button>}
      <button type="button" className="whs-secondary" onClick={copy}><Copy aria-hidden="true"/>Copy</button>
      <button type="button" className="whs-primary" disabled={draft===null} onClick={apply}>Apply</button></div>
  </div>;
}

function ImportPanel({onImport}){
  const [text,setText]=React.useState(''),[error,setError]=React.useState('');
  return <form className="whs-panel" onSubmit={event=>{event.preventDefault();try{onImport(readImport(text))}catch(failure){setError(failure.message)}}}>
    <label>Paste a Discohook link, a share link or JSON<textarea autoFocus rows={3} spellCheck={false} value={text} onChange={event=>{setText(event.target.value);setError('')}} placeholder="https://discohook.app/?data=…"/></label>
    {error&&<p className="whs-inline-error" role="alert"><CircleAlert aria-hidden="true"/><span>{error}</span></p>}
    <button type="submit" className="whs-primary" disabled={!text.trim()}>Import</button>
  </form>;
}

function BackupsPanel({canSave,backups,onSave,onOpen,onRemove}){
  const [name,setName]=React.useState('');
  return <div className="whs-panel">
    <form onSubmit={event=>{event.preventDefault();onSave(name.trim()||'Untitled');setName('')}}><label>Save what you have now<input maxLength={60} value={name} onChange={event=>setName(event.target.value)} placeholder="Name this backup"/></label><button type="submit" className="whs-primary" disabled={!canSave}>Save</button></form>
    {backups.length?<ul>{backups.map(item=><li key={item.savedAt}><span><b>{item.name}</b><small>{new Date(item.savedAt).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}, {item.messages.length} message{item.messages.length===1?'':'s'}</small></span><button type="button" className="whs-secondary" onClick={()=>onOpen(item)}>Open</button><button type="button" className="whs-icon-button" aria-label={'Delete '+item.name} title="Delete" onClick={()=>onRemove(item)}><Trash2/></button></li>)}</ul>:<p className="whs-muted">Backups are kept in this browser only.</p>}
  </div>;
}

function PreviewAvatar({name,avatarUrl}){
  const [failed,setFailed]=React.useState(false);
  React.useEffect(()=>setFailed(false),[avatarUrl]);
  return <div className="community-message-avatar">{avatarUrl&&!failed?<img src={avatarUrl} alt="" onError={()=>setFailed(true)}/>:(name||'W')[0].toUpperCase()}</div>;
}

// One bad embed should not hide the others from the preview.
const previewEmbeds=embeds=>{try{return prepareWebhookEmbeds(embeds)}catch{return embeds.flatMap(embed=>{try{return prepareWebhookEmbeds([embed])}catch{return []}})}};
const previewRows=rows=>rows.map((row,r)=>({type:1,components:row.components.filter(item=>item.type===3||item.label||item.emoji).map((item,c)=>({...item,url:/^https?:\/\//i.test(item.url||'')?item.url:undefined,custom_id:'preview-'+r+'-'+c}))})).filter(row=>row.components.length);
function PreviewMessage({message,identity,previous,now,replyTo,ephemeral}){
  const [pressed,setPressed]=React.useState('');
  const text=message.content.trim(),linkText=useDebounced(text,800),embeds=React.useMemo(()=>previewEmbeds(message.embeds),[message.embeds]),rows=React.useMemo(()=>previewRows(message.components),[message.components]);
  if(!text&&!embeds.length&&!rows.length)return null;
  const look=item=>[item.username.trim()||identity.name,item.avatarUrl.trim()||identity.avatarUrl],[name,avatarUrl]=look(message),grouped=previous&&look(previous).join('\n')===[name,avatarUrl].join('\n');
  // Pressing a button here shows what it would send.
  const press=rows.flatMap(row=>row.components).find(item=>item.custom_id===pressed&&item.style!==5)?.press;
  return <><article className={'community-message'+(grouped?' whs-grouped':'')+(ephemeral?' bot-ephemeral-message':'')}>
    <span className="community-message-profile-button">{!grouped&&<PreviewAvatar name={name} avatarUrl={avatarUrl}/>}</span>
    <div className="community-message-content">
      {replyTo&&<div className="community-message-reply-reference"><b>{replyTo.name}</b><span>{replyTo.text}</span></div>}
      {!grouped&&<header><span className="community-message-author"><span>{name}</span></span><BotTag/><time>{formatMessageTime(now,now)}</time></header>}
      {text&&<MessageMarkdown text={text}/>}
      <MessageEmbeds embeds={embeds}/>
      <LinkPreviews text={linkText}/>
      <MessageComponents preview={item=>setPressed(current=>current===item.custom_id?'':item.custom_id)} message={{id:'preview-'+message.key,components:rows}}/>
      {ephemeral&&<p className="bot-ephemeral-note"><Eye aria-hidden="true"/>Only the person who pressed it can see this</p>}
    </div>
  </article>
  {press&&<PreviewMessage key={pressed} message={press.message} identity={identity} now={now} ephemeral={press.ephemeral} replyTo={press.reply&&!ephemeral?{name,text:text.split('\n')[0]||embeds[0]?.title||'Message'}:null}/>}</>;
}

export function WebhookSender({Link}){
  const [opening]=React.useState(openingState);
  const [url,setUrl]=React.useState(opening.url);
  const [messages,setMessages]=React.useState(opening.messages);
  const [lookup,setIdentity]=React.useState({state:'idle'});
  const [result,setResult]=React.useState(opening.note);
  const [sending,setSending]=React.useState(false);
  const [saved,setSaved]=React.useState(readSaved),[view,setView]=React.useState('preview'),[panel,setPanel]=React.useState(''),[backups,setBackups]=React.useState(readBackups);
  const keep=next=>{setSaved(next);write(SAVED_KEY,next.length?next:null)};
  const keepBackups=next=>{setBackups(next);write(BACKUPS_KEY,next.length?next:null)};
  const now=useNow();
  const target=React.useMemo(()=>parseWebhookUrl(url),[url]);
  // Only trust a lookup that belongs to the URL currently in the field.
  const identity=!target.token?{state:'idle'}:lookup.endpoint===target.endpoint?lookup:{state:'checking'};
  const debouncedUrl=useDebounced(url,350);
  // When the webhook cannot be looked up, the server decides which buttons it may use.
  const interactive=identity.state==='ok'?Boolean(identity.interactive):['remote','unknown'].includes(identity.state);
  const prepared=React.useMemo(()=>messages.map(message=>prepareMessage(message,interactive)),[messages,interactive]);
  const empty=messages.every(isEmpty);

  React.useEffect(()=>{if(/[?#&]data=/.test(location.search+location.hash))history.replaceState(history.state,'',location.pathname)},[]);
  React.useEffect(()=>{const timer=setTimeout(()=>write(MESSAGES_KEY,messages.every(isEmpty)?null:messages.map(draftFields)),300);return()=>clearTimeout(timer)},[messages]);

  // Look up the webhook's name, avatar and channel. Cross-origin lookups would be blocked, so only same-origin URLs are checked.
  React.useEffect(()=>{
    const parsed=parseWebhookUrl(debouncedUrl);
    if(!parsed.token){setIdentity({state:'idle'});return}
    if(!parsed.sameOrigin){setIdentity({state:'remote',endpoint:parsed.endpoint});return}
    const controller=new AbortController();
    const endpoint=parsed.endpoint;
    fetch(parsed.endpoint,{credentials:'omit',cache:'no-store',signal:controller.signal})
      .then(async response=>{
        const data=await response.json().catch(()=>({}));
        if(response.ok&&data.webhook)setIdentity({state:'ok',...data.webhook,endpoint});
        else if(response.status===404&&data.error==='Webhook not found.')setIdentity({state:'missing',endpoint});
        else setIdentity({state:'unknown',endpoint});
      })
      .catch(error=>{if(error.name!=='AbortError')setIdentity({state:'unknown',endpoint})});
    return()=>controller.abort();
  },[debouncedUrl]);

  React.useEffect(()=>{setResult(null)},[url]);

  const update=(key,next)=>setMessages(current=>current.map(item=>item.key===key?{...next,delivered:false}:item));
  const call=async(path,options={})=>{
    let response;
    try{response=await fetch(target.endpoint+path,{credentials:'omit',cache:'no-store',...options,...(options.body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(options.body)}:{})})}
    catch{throw Error(target.sameOrigin?'We couldn’t reach Mooted. Check your connection and try again.':'This page can’t reach '+target.origin+'. Open '+target.origin+'/webhooks to use this webhook.')}
    const data=response.status===204?null:await response.json().catch(()=>({}));
    if(response.ok)return data;
    if(response.status===404&&data.error==='Webhook not found.')setIdentity({state:'missing',endpoint:target.endpoint});
    throw Error(data.error||'Mooted couldn’t do that (error '+response.status+').');
  };
  // After a failure part of the way through, the messages that already went out are skipped the next time.
  const waiting=messages.map((message,index)=>({message,index,...prepared[index]})).filter(item=>!item.message.delivered&&!(messages.length>1&&isEmpty(item.message)));
  const problem=waiting.find(item=>item.error),edits=waiting.filter(item=>item.message.target).length;
  const canSend=Boolean(target.token)&&waiting.length>0&&!problem&&!sending&&identity.state!=='missing';
  const send=async()=>{
    if(!canSend)return;
    setSending(true);setResult(null);
    const done=new Map(),many=messages.length>1;let failure='';
    for(const item of waiting){
      const {username,avatar_url,...changes}=item.payload;
      try{const data=item.message.target?await call('/messages/'+item.message.target,{method:'PATCH',body:changes}):await call('?wait=true',{method:'POST',body:item.payload});done.set(item.message.key,data?.id||null)}
      catch(error){failure=(many?'Message '+(item.index+1)+': ':'')+error.message;break}
    }
    setMessages(current=>current.map(item=>done.has(item.key)||!failure?{...item,delivered:Boolean(failure),...(done.get(item.key)&&!item.target?{sent:String(done.get(item.key))}:{})}:item));
    const where=identity.state==='ok'?' #'+identity.channelName:'';
    setResult(failure?{ok:false,text:failure+(done.size?' The '+(done.size===1?'message':done.size+' messages')+' before it went through and won’t be sent again.':'')}
      :{ok:true,text:edits===waiting.length?'Changes saved.':(waiting.length>1?waiting.length+' messages sent':'Sent')+(where?' to'+where:'')+'.'});
    setSending(false);
  };
  const loadSent=async(key,id)=>{const data=await call('/messages/'+id),loaded=readMessage(data);setMessages(current=>current.map(item=>item.key===key?{...loaded,key,username:'',avatarUrl:'',look:data.author,target:String(data.id),sent:null}:item))};
  const deleteSent=async(key,id)=>{await call('/messages/'+id,{method:'DELETE'});setMessages(current=>current.map(item=>item.key===key?{...item,target:null,sent:null}:item));setResult({ok:true,text:'Message deleted from the channel.'})};
  const share=async()=>{
    const link=location.origin+'/webhooks#data='+encodeShare(prepared.map(item=>item.payload));
    try{await navigator.clipboard.writeText(link);setResult({ok:true,text:'Link copied. Anyone who opens it gets a copy of your message, without your webhook URL.'})}catch{setResult({ok:false,text:'Couldn’t copy the link.'})}
  };
  const open=next=>{setMessages(next.length?next:[emptyMessage()]);setPanel('');setResult(null)};

  React.useEffect(()=>{const key=event=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!event.defaultPrevented&&event.target.closest?.('.whs-editor')){event.preventDefault();send()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)});

  const urlError=!target.empty&&target.error;
  const name=identity.state==='ok'?identity.name:'Webhook';
  const avatarUrl=identity.state==='ok'?identity.avatarUrl:'';

  const isSaved=saved.some(item=>parseWebhookUrl(item.url).endpoint===target.endpoint);

  return <div className="whs-page">
    <LandingMasthead Link={Link} dark>
      <section className="whs-intro">
        <h1>Say it with a webhook</h1>
        <p>Design messages with embeds and buttons, see exactly how they’ll look, then send them or change ones you already sent.</p>
      </section>
    </LandingMasthead>
    <main className="whs-main">
      <section className="whs-editor" aria-label="Compose">
        <div className="whs-section">
          <label className="whs-label" htmlFor="whs-url">Webhook URL</label>
          <div className={'whs-url'+(urlError||identity.state==='missing'?' invalid':target.token?' valid':'')}>
            <Link2 aria-hidden="true"/>
            <input id="whs-url" type="url" inputMode="url" value={url} onChange={event=>setUrl(event.target.value)} placeholder={PRODUCTION_ORIGIN+'/api/webhooks/…'} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={Boolean(urlError)||identity.state==='missing'} aria-describedby="whs-url-status"/>
            {url&&<button type="button" className="whs-icon-button" aria-label="Clear webhook URL" title="Clear" onClick={()=>setUrl('')}><X aria-hidden="true"/></button>}
          </div>
          <div id="whs-url-status" className="whs-url-status" aria-live="polite">
            {urlError?<p className="whs-inline-error"><CircleAlert aria-hidden="true"/><span>{urlError}</span></p>
            :identity.state==='checking'?<p className="whs-muted"><LoaderCircle className="whs-spin" aria-hidden="true"/><span>Checking webhook…</span></p>
            :identity.state==='ok'?<div className="whs-identity"><PreviewAvatar name={identity.name} avatarUrl={identity.avatarUrl}/><div><b>{identity.name}</b><span>Posts in <Hash aria-hidden="true"/>{identity.channelName}</span></div>{isSaved?<CircleCheck className="whs-ok" aria-label="Webhook found and saved"/>:<button type="button" className="whs-secondary" disabled={saved.length>=MAX_SAVED} title={saved.length>=MAX_SAVED?'You can save up to '+MAX_SAVED+' webhooks':'Keep this webhook in this browser'} onClick={()=>keep([...saved,{name:identity.name,channelName:identity.channelName,avatarUrl:identity.avatarUrl,url:target.endpoint}])}><Bookmark aria-hidden="true"/>Save</button>}</div>
            :identity.state==='missing'?<p className="whs-inline-error"><CircleAlert aria-hidden="true"/><span>This webhook doesn’t exist or was deleted. Copy a fresh URL from the channel’s settings.</span></p>
            :identity.state==='remote'||identity.state==='unknown'?<p className="whs-muted"><Info aria-hidden="true"/><span>{identity.state==='remote'?'This webhook is on '+target.origin+'.':'We couldn’t load this webhook’s details.'} The preview uses a placeholder name and avatar, but you can still send.</span></p>
            :<p className="whs-muted"><span>Find it in a text channel’s settings under <b>Integrations → Webhooks</b>. Anyone with the URL can post, so keep it private.</span></p>}
          </div>
          {saved.length>0&&<div className="whs-saved" role="group" aria-label="Saved webhooks">
            {saved.map(item=>{const endpoint=parseWebhookUrl(item.url).endpoint,active=endpoint===target.endpoint;return <span key={endpoint} className={active?'active':undefined}>
              <button type="button" aria-pressed={active} onClick={()=>setUrl(item.url)}><PreviewAvatar name={item.name} avatarUrl={item.avatarUrl}/><b>{item.name}</b>{item.channelName&&<small>#{item.channelName}</small>}</button>
              <button type="button" aria-label={'Forget '+item.name} title="Forget" onClick={()=>keep(saved.filter(other=>other!==item))}><X aria-hidden="true"/></button>
            </span>})}
          </div>}
        </div>

        <div className="whs-tools">
          <button type="button" aria-expanded={panel==='import'} onClick={()=>setPanel(panel==='import'?'':'import')}><Download aria-hidden="true"/>Import</button>
          <button type="button" aria-expanded={panel==='backups'} onClick={()=>setPanel(panel==='backups'?'':'backups')}><Archive aria-hidden="true"/>Backups</button>
          <button type="button" disabled={empty} onClick={share}><Share2 aria-hidden="true"/>Share</button>
          <button type="button" disabled={empty} onClick={()=>open([])}><Trash2 aria-hidden="true"/>Clear all</button>
          {panel==='import'&&<ImportPanel onImport={open}/>}
          {panel==='backups'&&<BackupsPanel canSave={!empty} backups={backups} onSave={name=>keepBackups([{name,savedAt:Date.now(),messages:messages.map(draftFields)},...backups].slice(0,MAX_BACKUPS))} onOpen={item=>open(revive(item.messages))} onRemove={item=>keepBackups(backups.filter(other=>other!==item))}/>}
          {empty&&!panel&&<div className="whs-templates"><span>Start with</span>{templates.map(([label,value])=><button key={label} type="button" onClick={()=>open([emptyMessage(structuredClone(value))])}>{label}</button>)}</div>}
        </div>

        {messages.map((message,index)=><MessageEditor key={message.key} message={message} index={index} count={messages.length} full={messages.length>=MAX_MESSAGES} interactive={interactive} ready={Boolean(target.token)&&identity.state!=='missing'} defaultName={name}
          onChange={next=>update(message.key,next)} onSend={send}
          onMove={delta=>setMessages(current=>{const next=[...current];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next})}
          onCopy={()=>setMessages(current=>[...current.slice(0,index+1),emptyMessage({...structuredClone(draftFields(message)),target:null}),...current.slice(index+1)])}
          onRemove={()=>setMessages(current=>current.filter(item=>item.key!==message.key))}
          onLoad={id=>loadSent(message.key,id)} onDelete={id=>deleteSent(message.key,id)}/>)}
        <div className="whs-section"><button type="button" className="whs-add-embed" disabled={messages.length>=MAX_MESSAGES} onClick={()=>setMessages(current=>[...current,emptyMessage()])}><Plus aria-hidden="true"/>Add another message</button></div>

        <div className="whs-actions">
          <div className="whs-result" aria-live="polite">{!result&&problem&&!empty&&<p className="whs-hint"><Info aria-hidden="true"/>{messages.length>1?'Message '+(problem.index+1)+': ':''}{problem.error}</p>}{result&&<p className={result.ok?'whs-success':'whs-failure'}>{result.ok?<CircleCheck aria-hidden="true"/>:<CircleAlert aria-hidden="true"/>}{result.text}</p>}</div>
          <span className="whs-shortcut"><Keyboard aria-hidden="true"/><kbd>Ctrl</kbd>+<kbd>Enter</kbd> to send</span>
          <button type="button" className="whs-primary" onClick={send} disabled={!canSend}>{sending?<LoaderCircle className="whs-spin" aria-hidden="true"/>:<Send aria-hidden="true"/>}{sending?'Sending…':edits&&edits===waiting.length?'Save changes':waiting.length>1?'Send '+waiting.length+' messages':'Send message'}</button>
        </div>
      </section>

      <section className="whs-preview" aria-label="Preview">
        <header><b><Hash aria-hidden="true"/>{identity.state==='ok'?identity.channelName:'channel'}</b>
          <div className="whs-tabs">{[['preview','Preview'],['json','JSON']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</div>
        </header>
        {view==='json'?<JsonPanel payloads={prepared.map(item=>item.payload)} onApply={next=>setMessages(next)}/>:<div className="whs-preview-chat">
          {!empty?<div className="community-messages whs-preview-messages">
            {messages.map((message,index)=><PreviewMessage key={message.key} message={message} identity={message.look?{name:message.look.displayName,avatarUrl:message.look.avatarUrl}:{name,avatarUrl}} previous={messages[index-1]?.look||message.look?null:messages[index-1]} now={now}/>)}
          </div>:<div className="whs-preview-empty"><Webhook aria-hidden="true"/><b>Nothing to preview yet</b><span>Start writing and your message appears here, just as it will in the channel.</span></div>}
        </div>}
      </section>
    </main>
  </div>;
}
