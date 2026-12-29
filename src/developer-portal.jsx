import React from 'react';
import {ArrowLeft,ArrowUpRight,BadgeCheck,Bot,Code2,Compass,Copy,Download,Info,KeyRound,LayoutGrid,Plus,Search,SquareSlash,Terminal,Upload,X} from 'lucide-react';
import {DeveloperDiscoverySettings} from './app-discovery.jsx';
import {DeveloperAccountMenu} from './developer-account-menu.jsx';
import {BotVerificationForm} from './bot-verification.jsx';
import {DeveloperOAuthPanel,OAuthConsentPage} from './developer-oauth.jsx';
import {DeveloperBotPanel,BotInstallPage} from './developer-bot-panel.jsx';
import {DeveloperCommandsPanel} from './developer-commands.jsx';
import {DevUnsavedBar} from './developer-unsaved-bar.jsx';
import {TagInput} from './tag-input.jsx';
import {MootedSelect} from './mooted-select.jsx';
import './developer-portal.css';
import './developer-workspace.css';
import './developer-app.css';

async function request(url,options){
 const response=await fetch(url,options);
 if(response.status===204)return null;
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||'The request failed. Please try again.'),{status:response.status});
 return data;
}
const json=body=>({headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const HOME='/developers/applications';
const IMAGE_TYPES=['image/png','image/jpeg','image/webp','image/gif'];

// Pages of an application: address, name, icon and one line about it. Grouped the way they appear in the sidebar.
const APP_GROUPS=[
 [null,[['general','General',Info,'The name, icon and description people see.']]],
 ['Bot',[
  ['bot','Bot',Bot,'Your bot’s profile, token and what it can receive.'],
  ['commands','Slash Commands',SquareSlash,'Commands members can run by typing / in a channel.'],
  ['installation','Installation',Download,'Choose permissions, share a link and see where your bot is.'],
  ['api','Connect & Logs',Terminal,'Connect your code and check the requests your bot makes.'],
 ]],
 ['Sign-in',[['oauth2','OAuth2',KeyRound,'Let people sign in to your app with Mooted.']]],
 ['Publish',[
  ['verification','Verification',BadgeCheck,'Get a verified tick on your BOT tag.'],
  ['discovery','Bot Discovery',Compass,'Choose how your bot looks in Explore.'],
 ]],
];
const APP_PAGES=Object.fromEntries(APP_GROUPS.flatMap(([,pages])=>pages).map(([key,label,Icon,about])=>[key,{label,Icon,about}]));

export const portalTheme=user=>user?.theme==='light'?'light':'dark';

function AppIcon({application}){
 return application?.iconUrl?<img src={application.iconUrl} alt=""/>:<span>{application?.name?.slice(0,2).toUpperCase()||<Code2/>}</span>;
}

function GeneralPage({application,onChange,onDelete,onDirty,attention}){
 const start=()=>({name:application.name,description:application.description,tags:application.tags});
 const [draft,setDraft]=React.useState(start),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[copied,setCopied]=React.useState(false);
 const icon=React.useRef(null),url='/api/developer/applications/'+application.id;
 const dirty=draft.name!==application.name||draft.description!==application.description||draft.tags.join(',')!==application.tags.join(',');
 React.useEffect(()=>{onDirty(dirty)},[dirty,onDirty]);
 React.useEffect(()=>()=>onDirty(false),[onDirty]);
 const perform=async action=>{setBusy(true);setError('');try{await action()}catch(problem){setError(problem.message)}finally{setBusy(false)}};
 const save=event=>{event.preventDefault();if(dirty)perform(async()=>{const {application:next}=await request(url,{method:'PATCH',...json(draft)});onChange(next);setDraft({name:next.name,description:next.description,tags:next.tags})})};
 const upload=file=>{
  if(!file)return;
  if(!IMAGE_TYPES.includes(file.type)||file.size>3*1024*1024){setError('Choose a PNG, JPG, WebP or GIF image up to 3 MB.');return}
  perform(async()=>{const body=new FormData();body.append('icon',file);onChange((await request(url+'/icon',{method:'POST',body})).application)});
 };
 const copy=async()=>{try{await navigator.clipboard.writeText(application.id);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{setError('Could not copy the ID. You can select and copy it instead.')}};
 return <form onSubmit={save}>
  {error&&<div className="dev-error" role="alert">{error}<button type="button" aria-label="Dismiss error" onClick={()=>setError('')}><X/></button></div>}
  <section className="dev-bot-card dev-general-card">
   <div className="dev-general-icon">
    <button type="button" className="dev-icon-upload" aria-label="Upload app icon" disabled={busy} onClick={()=>icon.current.click()}><AppIcon application={application}/><span className="dev-icon-overlay"><Upload/>Change icon</span></button>
    <input type="file" ref={icon} hidden accept={IMAGE_TYPES.join()} onChange={event=>{upload(event.target.files[0]);event.target.value=''}}/>
    <small>PNG, JPG, GIF or WebP, up to 3 MB</small>
   </div>
   <div className="dev-fields">
    <label>Name<input value={draft.name} minLength={2} maxLength={100} required onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
    <label><span className="dev-label-row">Description<small>{draft.description.length} / 400</small></span><textarea rows={4} maxLength={400} value={draft.description} placeholder="What does it do?" onChange={event=>setDraft({...draft,description:event.target.value})}/></label>
    <div className="dev-field"><span className="dev-label-row">Tags<small>{draft.tags.length} / 5</small></span><TagInput tags={draft.tags} placeholder="Type a tag and press Enter" onChange={tags=>setDraft(value=>({...value,tags}))}/></div>
   </div>
  </section>
  <section className="dev-bot-card dev-line-card"><div><h2>Application ID</h2><code>{application.id}</code></div><button type="button" className="dev-secondary" onClick={copy}><Copy/>{copied?'Copied':'Copy'}</button></section>
  <section className="dev-bot-card dev-line-card"><div><h2>Delete application</h2><p>This also turns off its bot token and removes the bot from every server.</p></div><button type="button" className="dev-delete" disabled={busy} onClick={onDelete}>Delete</button></section>
  {dirty&&<DevUnsavedBar attention={attention} busy={busy} onReset={()=>{setDraft(start());setError('')}}/>}
 </form>;
}

function PortalDialog({title,text,label,confirm,danger,ready,onSubmit,onClose}){
 const [value,setValue]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),box=React.useRef(null);
 React.useEffect(()=>{const before=document.activeElement;box.current?.querySelector('input')?.focus();return()=>before?.focus?.()},[]);
 const key=event=>{
  if(event.key==='Escape'&&!busy)onClose();
  if(event.key!=='Tab')return;
  const items=[...box.current.querySelectorAll('button:not(:disabled),input')],first=items[0],last=items.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 };
 const submit=async event=>{event.preventDefault();if(busy||!ready(value))return;setBusy(true);setError('');try{await onSubmit(value)}catch(problem){setError(problem.message);setBusy(false)}};
 return <div className="dev-modal-shade" onKeyDown={key} onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose()}}>
  <form ref={box} className="dev-modal" role="dialog" aria-modal="true" aria-labelledby="dev-modal-title" onSubmit={submit}>
   <header><h2 id="dev-modal-title">{title}</h2><button type="button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X/></button></header>
   <p>{text}</p>
   <label>{label}<input value={value} minLength={2} maxLength={100} required autoComplete="off" onChange={event=>setValue(event.target.value)}/></label>
   {error&&<p className="dev-field-error" role="alert">{error}</p>}
   <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button className={danger?'dev-delete':'dev-primary'} disabled={busy||!ready(value)}>{busy?'Working…':confirm}</button></footer>
  </form>
 </div>;
}

function BotState({bot}){
 if(!bot)return <small className="dev-app-state">No bot yet</small>;
 return <small className="dev-app-state" data-online={bot.online||undefined}>{bot.online?'Online':'Offline'} · {bot.servers} {bot.servers===1?'server':'servers'}</small>;
}

function ApplicationList({applications,onOpen,onCreate}){
 const [search,setSearch]=React.useState('');
 const visible=applications.filter(app=>app.name.toLowerCase().includes(search.trim().toLowerCase()));
 return <>
  <header className="dev-page-heading"><div><h1>Applications</h1><p>Make a bot, add slash commands, or let people sign in with Mooted. New here? Read <a href="/docs/quickstart/">Getting started</a>.</p></div>{applications.length>0&&<button className="dev-primary" onClick={onCreate}><Plus/>New application</button>}</header>
  {!applications.length?<section className="dev-empty"><Bot/><h2>Make your first app</h2><p>It comes with its own bot. You can add slash commands, or let people sign in with Mooted.</p><button className="dev-primary" onClick={onCreate}><Plus/>New application</button></section>:<>
   <label className="dev-search"><Search/><input type="search" aria-label="Search applications" placeholder="Search applications" value={search} onChange={event=>setSearch(event.target.value)}/></label>
   <div className="dev-app-grid">{visible.map(app=><button className="dev-app-card" key={app.id} title={app.name} onClick={()=>onOpen(app.id)}><AppIcon application={app}/><b>{app.name}</b><BotState bot={app.bot}/></button>)}</div>
   {!visible.length&&<p role="status">No applications match your search.</p>}
  </>}
 </>;
}

export function DeveloperPortal({path,onNavigate}){
 React.useLayoutEffect(()=>{if(/^\/developers\/docs\/?$/.test(path))window.location.replace('/docs/'+location.search+location.hash)},[path]);
 if(path==='/developers/oauth2/authorize')return <OAuthConsentPage/>;
 if(path==='/developers/authorize')return <BotInstallPage onNavigate={onNavigate}/>;
 return <PortalShell path={path} onNavigate={onNavigate}/>;
}

function PortalShell({path,onNavigate}){
 const appId=path.match(/^\/developers\/applications\/([a-f0-9]{24})(?:\/(?:bot|installation|oauth2|commands|api|verification|discovery))?$/)?.[1];
 // Any other address under /developers goes to the list of applications.
 React.useLayoutEffect(()=>{if(!appId&&path!==HOME)window.location.replace(HOME)},[appId,path]);
 const [user,setUser]=React.useState(null),[applications,setApplications]=React.useState([]),[status,setStatus]=React.useState('loading'),[error,setError]=React.useState('');
 const [dialog,setDialog]=React.useState(''),[dirty,setDirty]=React.useState(false),[attention,setAttention]=React.useState(0);
 const root=React.useRef(null),sidebar=React.useRef(null),tab=appId?path.split('/')[4]||'general':'',page=APP_PAGES[tab],application=applications.find(app=>app.id===appId);
 const load=React.useCallback(async()=>{
  try{const me=await request('/api/me');setUser(me.user);setApplications((await request('/api/developer/applications')).applications);setStatus('ready')}
  catch(problem){if(problem.status===401)setStatus('signed-out');else{setError(problem.message);setStatus('failed')}}
 },[]);
 // Opening the list again picks up new servers and whether each bot is online.
 React.useEffect(()=>{load()},[load,Boolean(appId)]);
 // On phones the sidebar is a row of tabs, so keep the open one in sight.
 React.useEffect(()=>{root.current?.scrollTo(0,0);const bar=sidebar.current,open=bar?.querySelector('[aria-current=page]');if(open&&bar.scrollWidth>bar.clientWidth)bar.scrollLeft=open.offsetLeft-(bar.clientWidth-open.offsetWidth)/2},[path,status]);
 React.useEffect(()=>{if(!dirty)return;const warn=event=>{event.preventDefault();event.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty]);
 // Leaving a page with unsaved edits is blocked; the save bar asks for attention instead.
 const leave=next=>{if(next===path)return;if(dirty){setAttention(count=>count+1);return}onNavigate(next)};
 const link=(href,props)=>({href,onClick:event=>{if(event.ctrlKey||event.metaKey||event.shiftKey)return;event.preventDefault();leave(href)},...props});
 const change=next=>setApplications(current=>current.map(app=>app.id===next.id?{...app,...next}:app));
 const create=()=>setDialog('create');
 const panel={application,onDirty:setDirty,attention};
 return <div ref={root} className="developer-portal dev-app-shell" data-dev-theme={portalTheme(user)}>
  <header className="dev-topbar">
   <a {...link(HOME)} className="dev-brand" aria-label="Mooted developers"><img src="/mooted-white-wordmark.png" alt=""/><span>developers</span></a>
   <nav aria-label="Developer tools"><a href="/docs/">Docs<ArrowUpRight/></a><a href="/channels/@me">Open Mooted<ArrowUpRight/></a>{user&&<DeveloperAccountMenu user={user}/>}</nav>
  </header>
  <div className="dev-layout">
   <aside ref={sidebar} className="dev-sidebar">{appId?<>
    <a {...link(HOME)} className="dev-back"><ArrowLeft/><span>All applications</span></a>
    {application&&<div className="dev-app-select"><span><AppIcon application={application}/></span><MootedSelect aria-label="Select application" value={appId} onChange={event=>leave(HOME+'/'+event.target.value)}>{applications.map(app=><option key={app.id} value={app.id}>{app.name}</option>)}</MootedSelect></div>}
    <nav aria-label="Application pages">{APP_GROUPS.map(([title,pages])=><React.Fragment key={title||'app'}>{title&&<h2>{title}</h2>}{pages.map(([key,label,Icon])=><a key={key} {...link(HOME+'/'+appId+(key==='general'?'':'/'+key))} aria-current={tab===key?'page':undefined}><Icon/>{label}</a>)}</React.Fragment>)}</nav>
   </>:<nav aria-label="Developer portal"><a {...link(HOME)} aria-current="page"><LayoutGrid/>Applications</a></nav>}</aside>
   <main className="dev-page">
    {error&&<div className="dev-error" role="alert">{error}<button aria-label="Dismiss error" onClick={()=>setError('')}><X/></button></div>}
    {status==='loading'?<div className="dev-loading" role="status">Loading your apps…</div>
    :status==='signed-out'?<section className="dev-empty"><Code2/><h2>Build something for Mooted</h2><p>Sign in with your Mooted account to make bots and apps.</p><div><a className="dev-primary" href={'/login?next='+encodeURIComponent(path)}>Sign in to Mooted</a><a className="dev-secondary" href="/docs/">Read the docs</a></div></section>
    :status==='failed'?<section className="dev-empty"><h2>Your apps didn’t load</h2><p>Check your connection, then try again.</p><div><button className="dev-primary" onClick={()=>{setError('');setStatus('loading');load()}}>Try again</button></div></section>
    :!appId?<ApplicationList applications={applications} onOpen={id=>leave(HOME+'/'+id)} onCreate={create}/>
    :!application?<section className="dev-empty"><Search/><h2>We couldn’t find that app</h2><p>It may have been deleted, or it belongs to another account.</p><div><button className="dev-primary" onClick={()=>onNavigate(HOME)}><ArrowLeft/>Your applications</button></div></section>
    :<div key={appId}><header className="dev-page-heading"><div><h1>{page.label}</h1><p>{page.about}</p></div></header>
     {tab==='general'?<GeneralPage {...panel} onChange={change} onDelete={()=>setDialog('delete')}/>
     :tab==='discovery'?<DeveloperDiscoverySettings application={application}/>
     :tab==='verification'?<BotVerificationForm applicationId={appId}/>
     :tab==='oauth2'?<DeveloperOAuthPanel {...panel}/>
     :<DeveloperBotPanel key={tab} {...panel} tab={tab} onNavigate={leave} onChange={load} Commands={DeveloperCommandsPanel}/>}
    </div>}
   </main>
  </div>
  {dialog==='create'&&<PortalDialog title="New application" text="Give it a name. It comes with its own bot, and you can change both later." label="Name" confirm="Create" ready={value=>value.trim().length>=2} onClose={()=>setDialog('')} onSubmit={async name=>{const data=await request('/api/developer/applications',{method:'POST',...json({name})});setApplications(current=>[data.application,...current]);setDialog('');onNavigate(HOME+'/'+data.application.id)}}/>}
  {dialog==='delete'&&application&&<PortalDialog danger title={'Delete '+application.name} text={<>This can’t be undone. Type <b>{application.name}</b> to confirm.</>} label="Application name" confirm="Delete application" ready={value=>value===application.name} onClose={()=>setDialog('')} onSubmit={async()=>{await request('/api/developer/applications/'+appId,{method:'DELETE'});setDialog('');setDirty(false);onNavigate(HOME);setApplications(current=>current.filter(app=>app.id!==appId))}}/>}
 </div>;
}
