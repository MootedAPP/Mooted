import {formatNumber} from './numbers.js';
// /bugs: the public bug board.
import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Bell,BellOff,ChevronRight,ChevronUp,Flag,Lock,MessageSquare,Pin,Search,SlidersHorizontal} from 'lucide-react';
import {LandingMasthead} from './landing-header.jsx';
import {useHomepageTheme} from './landing-page.jsx';
import {BUG_LIMITS,BUG_PLATFORMS,BUG_PRIORITIES,BUG_SORTS,BUG_STATUSES,BUG_TAGS,bugPath,bugStatus} from './bugs-shared.js';
import {Ago,Avatar,Field,FilePicker,Files,Pager,RichText,api,buildSummary,fileTarget,signInPath,useUploads,useViewer} from './case-ui.jsx';
import {BugPriority,BugStatus,ChoiceSet,ModerateBug,ReasonDialog,eventText,platformLabel,tagLabel,tagOptions} from './bug-parts.jsx';
import './support-page.css';
import './bugs-page.css';

export function bugsTitle(path){
 const [,,section='',slug]=path.split('/');
 if(/^\d+$/.test(section))return `Bug #${section} | Mooted`;
 return ({new:'Report a Bug',log:'Moderation Log',updates:'Your Updates'}[section]||'Bug Reports')+' | Mooted';
}

export function BugsPage({path,Link,go,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme(),viewer=useViewer(),[unread,setUnread]=React.useState(0);
 const [,,section='']=path.split('/'),shared={Link,go,viewer};
 React.useEffect(()=>{if(viewer)api('/api/bugs/updates').then(data=>setUnread(data.unread)).catch(()=>{})},[viewer]);
 const links=[['/bugs','All reports',''],['/bugs/updates','Your updates','updates'],['/bugs/log','Moderation log','log'],['/support','Support','support']];
 return <div className="lp-home case-page bugs-page" data-appearance={appearance}>
  <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark><div className="support-bar"><nav aria-label="Bug reports">{links.map(([href,label,id])=><Link key={href} href={href} aria-current={section===id?'page':undefined}>{label}{id==='updates'&&unread>0?` (${unread})`:''}</Link>)}</nav></div></LandingMasthead>
  <main className="support-main">{/^\d+$/.test(section)?<Report {...shared} id={section}/>:section==='new'?<ReportForm {...shared}/>:section==='log'?<Log {...shared}/>:section==='updates'?<Updates {...shared}/>:<Board {...shared}/>}</main>
  {footer}
 </div>;
}

const needAccount=viewer=>{if(viewer)return false;location.assign(signInPath());return true};

function VoteButton({bug,viewer,url,onVote,compact}){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const vote=async()=>{if(needAccount(viewer)||busy)return;setBusy(true);setError('');try{onVote(await api(url,'PUT',{on:!bug.voted}))}catch(problem){setError(problem.message)}finally{setBusy(false)}};
 return <><button type="button" className={'bug-vote'+(compact?' compact':'')} aria-pressed={bug.voted} disabled={viewer===undefined} title={compact?'This helped':'This affects me too'} aria-label={`${compact?'Mark as helpful':'This affects me too'}, ${bug.votes} ${bug.votes===1?'vote':'votes'}`} onClick={vote}><ChevronUp aria-hidden="true"/><span>{formatNumber(bug.votes)}</span></button>{error&&<p className="case-error" role="alert">{error}</p>}</>;
}

// ---- The list

const readFilters=()=>{const params=new URLSearchParams(location.search),list=key=>(params.get(key)||'').split(',').filter(Boolean);return {status:params.get('status')||'open',sort:params.get('sort')||'hot',q:params.get('q')||'',tags:list('tags'),hide:list('hide'),platforms:list('platforms'),priority:list('priority'),mine:params.get('mine')||'',page:Number(params.get('page'))||1}};
const filterQuery=filters=>{const params=new URLSearchParams();for(const [key,value] of Object.entries(filters)){const text=Array.isArray(value)?value.join(','):String(value);if(text&&!(key==='status'&&text==='open')&&!(key==='sort'&&text==='hot')&&!(key==='page'&&text==='1'))params.set(key,text)}return params.toString()};

function Board({Link,viewer}){
 const [filters,setFilters]=React.useState(readFilters),[data,setData]=React.useState(null),[error,setError]=React.useState(''),[panel,setPanel]=React.useState(false);
 const query=filterQuery(filters);
 React.useEffect(()=>{
  history.replaceState(history.state,'','/bugs'+(query?'?'+query:''));let active=true;
  const timer=setTimeout(()=>api('/api/bugs?'+query).then(result=>{if(active){setData(result);setError('')}}).catch(problem=>{if(active){setError(problem.message);setData(null)}}),filters.q?250:0);
  return()=>{active=false;clearTimeout(timer)};
 },[query]);
 const change=values=>setFilters(current=>({...current,page:1,...values}));
 const statuses=filters.status.split(',').filter(bugStatus),group=['open','closed','all'].includes(filters.status)?filters.status:'';
 const cycle=tag=>change(filters.tags.includes(tag)?{tags:filters.tags.filter(item=>item!==tag),hide:[...filters.hide,tag]}:filters.hide.includes(tag)?{hide:filters.hide.filter(item=>item!==tag)}:{tags:[...filters.tags,tag]});
 const active=filters.tags.length+filters.hide.length+filters.platforms.length+filters.priority.length+statuses.length;
 const count=key=>data?` ${data.counts[key].toLocaleString('en-GB')}`:'';
 return <section><div className="support-title"><div><h1>Bug reports</h1><p className="support-lead">Vote for problems you run into too. The most affected ones get looked at first.</p></div><Link href="/bugs/new" className="case-button primary">Report a bug</Link></div>
  <div className="support-filters"><label className="support-find"><Search aria-hidden="true"/><input type="search" aria-label="Search bug reports" placeholder="Search or enter a number, like #42" value={filters.q} onChange={event=>change({q:event.target.value})}/></label>
   <label className="bug-sort">Sort<MootedSelect className="case-input" value={filters.sort} onChange={event=>change({sort:event.target.value})}>{BUG_SORTS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</MootedSelect></label>
   <button type="button" className="case-button" aria-expanded={panel} onClick={()=>setPanel(!panel)}><SlidersHorizontal aria-hidden="true"/>Filters{active>0&&` (${active})`}</button></div>
  <div className="bug-tabs"><div role="group" aria-label="Reports to show">{[['open','Open'],['closed','Closed'],['all','All']].map(([id,label])=><button type="button" key={id} aria-pressed={group===id} onClick={()=>change({status:id})}>{label}<small>{count(id)}</small></button>)}</div>
   {viewer&&<div role="group" aria-label="Your reports">{[['reported','Reported by me'],['following','Following'],['voted','Voted']].map(([id,label])=><button type="button" key={id} aria-pressed={filters.mine===id} onClick={()=>change({mine:filters.mine===id?'':id,...(filters.mine!==id&&group==='open'?{status:'all'}:{})})}>{label}</button>)}</div>}</div>
  {panel&&<div className="bug-panel"><div><b>Status</b><ChoiceSet label="Status" options={BUG_STATUSES.map(status=>[status.id,status.label])} value={statuses} onChange={value=>change({status:value.join(',')||'open'})}/></div>
   <div><b>Platform</b><ChoiceSet label="Platform" options={BUG_PLATFORMS} value={filters.platforms} onChange={platforms=>change({platforms})}/></div>
   <div><b>Priority</b><ChoiceSet label="Priority" options={[...BUG_PRIORITIES,['none','Not set']]} value={filters.priority} onChange={priority=>change({priority})}/></div>
   <div><b>Tags</b><p className="case-help">Select once to show only that tag, twice to hide it.</p><div className="bug-choices" role="group" aria-label="Tags">{BUG_TAGS.map(tag=>{const shown=filters.tags.includes(tag),hidden=filters.hide.includes(tag);return <button type="button" key={tag} aria-pressed={shown||hidden} data-hidden={hidden||undefined} aria-label={tagLabel(tag)+(shown?', shown':hidden?', hidden':'')} onClick={()=>cycle(tag)}>{hidden?'Not ':''}{hidden?tag:tagLabel(tag)}</button>})}</div></div>
   {active>0&&<button type="button" className="case-button" onClick={()=>change({tags:[],hide:[],platforms:[],priority:[],status:group||'open'})}>Clear filters</button>}</div>}
  {error&&<p className="case-error" role="alert">{error}</p>}
  {!data?!error&&<p role="status">Loading reports…</p>:data.bugs.length?<ol className="bug-list">{data.bugs.map(bug=><li key={bug.id}>
    <VoteButton bug={bug} viewer={viewer} url={`/api/bugs/${bug.id}/vote`} onVote={result=>setData(current=>({...current,bugs:current.bugs.map(item=>item.id===bug.id?{...item,...result}:item)}))}/>
    <div><h2>{bug.pinned&&<Pin aria-label="Pinned"/>}{bug.locked&&<Lock aria-label="Locked"/>}<Link href={bugPath(bug)} data-no-translate>{bug.title}</Link></h2>
     <p><BugStatus status={bug.status}/><BugPriority priority={bug.priority}/>{bug.tags.map(tag=><span className="case-chip" key={tag}>{tagLabel(tag)}</span>)}</p>
     <small>#{bug.id} · {bug.author.displayName} · <Ago value={bug.createdAt}/> · {bug.platforms.map(platformLabel).join(', ')}</small></div>
    <span className="bug-comments" title="Comments"><MessageSquare aria-hidden="true"/>{bug.comments}<span className="bug-sr"> comments</span></span></li>)}</ol>
   :<div className="case-empty"><h2>No reports match</h2><p>{filters.q||active||filters.mine?'Try another search or fewer filters. If you found something new, report it.':'Nothing has been reported yet.'}</p><Link href="/bugs/new" className="case-button">Report a bug</Link></div>}
  {data&&<Pager page={data.page} pages={data.pages} onPage={page=>{change({page});scrollTo({top:0})}}/>}</section>;
}

// ---- Reporting and editing

const emptyReport={title:'',steps:'',expected:'',actual:'',buildInfo:'',platforms:[],tags:[]};
const draftKey='mooted:bug-draft';
function ReportForm({Link,go,viewer,bug,onSaved,onCancel}){
 const [form,setForm]=React.useState(()=>{if(bug)return Object.fromEntries(Object.keys(emptyReport).map(key=>[key,bug[key]]));let draft={};try{draft=JSON.parse(sessionStorage.getItem(draftKey))||{}}catch{}return {...emptyReport,...draft}});
 const [similar,setSimilar]=React.useState([]),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const uploads=useUploads('/api/bugs/uploads',BUG_LIMITS.files);
 React.useEffect(()=>{if(!bug)buildSummary().then(summary=>setForm(current=>current.buildInfo?current:{...current,buildInfo:summary}))},[bug]);
 React.useEffect(()=>{if(!bug)try{sessionStorage.setItem(draftKey,JSON.stringify(form))}catch{}},[bug,form]);
 React.useEffect(()=>{
  if(bug||form.title.trim().length<5){setSimilar([]);return}
  let active=true;const timer=setTimeout(()=>api('/api/bugs/similar?q='+encodeURIComponent(form.title)).then(data=>active&&setSimilar(data.bugs)).catch(()=>{}),350);
  return()=>{active=false;clearTimeout(timer)};
 },[bug,form.title]);
 const set=key=>event=>setForm(current=>({...current,[key]:event.target.value}));
 if(!bug&&viewer===undefined)return <p role="status">Loading…</p>;
 if(!bug&&!viewer)return <div className="case-empty"><h1>Log in to report a bug</h1><p>We need an account so we can ask you questions and tell you when it’s fixed. If you can’t get into your account, contact support instead.</p><div className="case-actions bug-center"><Link href={signInPath()} className="case-button primary">Log in</Link><Link href="/support/new?category=account" className="case-button">Contact support</Link></div></div>;
 const submit=async event=>{
  event.preventDefault();if(busy)return;
  if(uploads.pending)return setError('Wait for your files to finish uploading.');
  setBusy(true);setError('');
  try{
   const data=await api(bug?'/api/bugs/'+bug.id:'/api/bugs',bug?'PATCH':'POST',{...form,files:bug?undefined:uploads.ids});
   if(bug)return onSaved(data.bug);
   try{sessionStorage.removeItem(draftKey)}catch{}
   go(bugPath(data.bug));
  }catch(problem){setError(problem.message);setBusy(false)}
 };
 const Heading=bug?'h2':'h1';
 return <div className={bug?'':'support-columns'}><form className="support-form" onSubmit={submit} {...(bug?{}:fileTarget(uploads))}>
   <Heading>{bug?'Edit report':'Report a bug'}</Heading>
   {!bug&&<p className="case-note">Reports are public. Leave out personal details and private messages. Found a security problem? <Link href="/support/new?category=security">Tell us privately</Link> instead.</p>}
   <Field label="Title" hint="One bug per report. Say what goes wrong and where." count={form.title.length} limit={BUG_LIMITS.title}><input required minLength={8} maxLength={BUG_LIMITS.title} placeholder="Muting a channel doesn’t stop its notification sound" value={form.title} onChange={set('title')}/></Field>
   {similar.length>0&&<div className="case-note bug-similar" role="status"><b>Is it one of these?</b><p>Voting for an existing report helps more than a second one.</p><ul>{similar.map(item=><li key={item.id}><a href={bugPath(item)} target="_blank" rel="noopener">#{item.id} {item.title}</a> <BugStatus status={item.status}/></li>)}</ul></div>}
   <Field label="Steps to reproduce" hint="What we need to do to see it ourselves." count={form.steps.length} limit={BUG_LIMITS.section}><textarea required rows={5} maxLength={BUG_LIMITS.section} placeholder={'1. Open…\n2. Select…'} value={form.steps} onChange={set('steps')}/></Field>
   <Field label="What did you expect?" count={form.expected.length} limit={BUG_LIMITS.section}><textarea required rows={3} maxLength={BUG_LIMITS.section} value={form.expected} onChange={set('expected')}/></Field>
   <Field label="What happened instead?" count={form.actual.length} limit={BUG_LIMITS.section}><textarea required rows={3} maxLength={BUG_LIMITS.section} value={form.actual} onChange={set('actual')}/></Field>
   <div className="case-field"><span className="case-label">Where does it happen?</span><ChoiceSet label="Where does it happen?" options={BUG_PLATFORMS} value={form.platforms} onChange={platforms=>setForm(current=>({...current,platforms}))}/></div>
   <div className="case-field"><span className="case-label">Tags (optional, up to {BUG_LIMITS.tags})</span><ChoiceSet label="Tags" options={tagOptions} limit={BUG_LIMITS.tags} value={form.tags} onChange={tags=>setForm(current=>({...current,tags}))}/></div>
   <Field label="Build information" hint={bug?undefined:'Filled in for this device. Change it if the bug happens on another one.'}><input maxLength={BUG_LIMITS.build} value={form.buildInfo} onChange={set('buildInfo')}/></Field>
   {!bug&&<div className="case-field"><span className="case-label">Screenshots, recordings or logs (optional)</span><FilePicker uploads={uploads} hint="Up to 5 files. You can paste or drop them here."/></div>}
   {error&&<p className="case-error" role="alert">{error}</p>}
   <div className="case-actions"><button className="case-button primary" disabled={busy}>{busy?'Saving…':bug?'Save changes':'Submit report'}</button>{bug&&<button type="button" className="case-button" onClick={onCancel}>Cancel</button>}</div>
  </form>
  {!bug&&<aside><h2>What makes a good report</h2><ul><li>Steps someone else can follow from start to finish.</li><li>A screenshot or short recording.</li><li>Whether it happens every time.</li></ul></aside>}</div>;
}

// ---- One report

const Badge=({person})=>person?.badge==='staff'?<span className="case-chip" data-tone="go">Staff</span>:person?.badge==='hunter'?<span className="case-chip" data-tone="good">Bug Hunter</span>:null;

function Report({id,Link,viewer}){
 const params=new URLSearchParams(location.search);
 const [data,setData]=React.useState(null),[error,setError]=React.useState(null),[sort,setSort]=React.useState('top'),[page,setPage]=React.useState(1),[tab,setTab]=React.useState(params.get('tab')==='history'?'history':'comments'),[editing,setEditing]=React.useState(false),[flag,setFlag]=React.useState(null),[notice,setNotice]=React.useState(''),[problem,setProblem]=React.useState('');
 const load=React.useCallback(()=>api(`/api/bugs/${id}?sort=${sort}&page=${page}`).then(result=>{setData(result);setError(null)}).catch(setError),[id,sort,page]);
 React.useEffect(()=>{load()},[load,viewer?.id]);
 const title=data?.bug.title;
 React.useEffect(()=>{if(title){document.title=`${title} | Mooted Bug Reports`;history.replaceState(history.state,'',bugPath({id,title})+location.search+location.hash)}},[id,title]);
 // Comments arrive after the page does, so the browser can't jump to a linked one by itself.
 const loaded=Boolean(data);React.useEffect(()=>{const target=/^#comment-\d+$/.test(location.hash)&&document.getElementById(location.hash.slice(1));if(loaded&&target)target.scrollIntoView({block:'center'})},[loaded]);
 if(!data)return error?<div className="case-empty"><h1>{error.status===404?'Report not found':'We couldn’t load this report'}</h1><p>{error.message}</p>{error.status===404?<Link href="/bugs" className="case-button">All reports</Link>:<button className="case-button" onClick={load}>Try again</button>}</div>:<p role="status">Loading report…</p>;
 const {bug,comments}=data,setBug=next=>setData(current=>({...current,bug:{...current.bug,...next}}));
 const act=async(run)=>{setProblem('');try{await run()}catch(reason){setProblem(reason.message)}};
 const writable=!bug.removed&&(!bug.locked||bug.canModerate);
 return <div className="support-columns"><article className="bug-report">
   <nav className="support-crumbs" aria-label="Breadcrumb"><Link href="/bugs">Bug reports</Link><ChevronRight aria-hidden="true"/><span aria-current="page">#{bug.id}</span></nav>
   {editing?<ReportForm bug={bug} viewer={viewer} Link={Link} onCancel={()=>setEditing(false)} onSaved={next=>{setBug(next);setEditing(false)}}/>:<>
   <header className="bug-head"><VoteButton bug={bug} viewer={viewer} url={`/api/bugs/${bug.id}/vote`} onVote={setBug}/><div><h1 data-no-translate>{bug.title}</h1><p className="bug-by"><Avatar person={bug.author} size={24}/><b>{bug.author.displayName}</b><Badge person={bug.author}/> reported <Ago value={bug.createdAt}/>{bug.editedAt&&<> · edited <Ago value={bug.editedAt}/></>}</p></div></header>
   {bug.removed&&<p className="case-error">This report was removed from the board. Reason: {bug.removed.reason}</p>}
   {bug.canonical&&<p className="case-note">This is a duplicate of <Link href={bugPath(bug.canonical)}>#{bug.canonical.id} {bug.canonical.title}</Link>. Votes and updates continue there.</p>}
   {bug.status==='info'&&bug.mine&&<p className="case-note">We need more information. Answer in a comment or edit your report and it goes back in the queue.</p>}
   {bug.canConfirm&&<div className="case-note"><b>We think this is fixed. Is it?</b><div className="case-actions bug-confirm"><button className="case-button primary" onClick={()=>act(async()=>{await api(`/api/bugs/${bug.id}/confirm`,'POST',{fixed:true});await load()})}>Yes, it’s fixed</button><button className="case-button" onClick={()=>act(async()=>{await api(`/api/bugs/${bug.id}/confirm`,'POST',{fixed:false});await load()})}>No, it still happens</button></div></div>}
   {[['Steps to reproduce',bug.steps],['What was expected',bug.expected],['What happened',bug.actual]].map(([name,text])=><section key={name}><h2>{name}</h2><RichText text={text}/></section>)}
   {bug.files.length>0&&<section><h2>Attachments</h2><Files files={bug.files}/></section>}
   {bug.buildInfo&&<section><h2>Build information</h2><p className="bug-build" data-no-translate>{bug.buildInfo}</p></section>}
   {problem&&<p className="case-error" role="alert">{problem}</p>}{notice&&<p className="case-note" role="status">{notice}</p>}
   <div className="case-actions bug-actions"><button className="case-button" aria-pressed={bug.following} disabled={viewer===undefined} onClick={()=>!needAccount(viewer)&&act(async()=>setBug(await api(`/api/bugs/${bug.id}/follow`,'PUT',{on:!bug.following})))}>{bug.following?<BellOff aria-hidden="true"/>:<Bell aria-hidden="true"/>}{bug.following?'Stop following':'Follow'}</button>{bug.canEdit&&<button className="case-button" onClick={()=>setEditing(true)}>Edit</button>}{!bug.mine&&!bug.removed&&<button className="case-button quiet" onClick={()=>!needAccount(viewer)&&setFlag({title:'Report this to staff',body:{}})}><Flag aria-hidden="true"/>Flag</button>}</div>
   </>}
   <div className="bug-tabs"><div role="group" aria-label="Show"><button type="button" aria-pressed={tab==='comments'} onClick={()=>setTab('comments')}>Comments<small> {bug.comments}</small></button><button type="button" aria-pressed={tab==='history'} onClick={()=>setTab('history')}>History</button></div>{tab==='comments'&&comments.total>1&&<label className="bug-sort">Sort<MootedSelect className="case-input" value={sort} onChange={event=>{setSort(event.target.value);setPage(1)}}><option value="top">Top</option><option value="new">Newest</option><option value="old">Oldest</option></MootedSelect></label>}</div>
   {tab==='history'?<History bug={bug}/>:<>
    {bug.removed?null:!writable?<p className="case-note"><Lock size={15} aria-hidden="true"/> This report is locked, so nobody can comment.</p>:viewer?<CommentForm bug={bug} onSent={load}/>:viewer===null&&<p className="case-note"><Link href={signInPath()}>Log in</Link> to comment.</p>}
    <ol className="bug-thread">{comments.items.map(comment=><Comment key={comment.id} comment={comment} bug={bug} viewer={viewer} writable={writable&&Boolean(viewer)} reload={load} onFlag={target=>!needAccount(viewer)&&setFlag(target)}/>)}</ol>
    {!comments.items.length&&writable&&<p className="case-help">No comments yet. Add details that could help, like when it started.</p>}
    <Pager page={comments.page} pages={comments.pages} onPage={setPage}/></>}
  </article>
  <aside><h2>Details</h2><dl><dt>Status</dt><dd><BugStatus status={bug.status}/><br/><small>since <Ago value={bug.statusAt}/></small></dd><dt>Priority</dt><dd>{bug.priority?BUG_PRIORITIES.find(([key])=>key===bug.priority)[1]:'Not set'}</dd><dt>Platforms</dt><dd>{bug.platforms.map(platformLabel).join(', ')}</dd>{bug.issue&&<><dt>GitHub</dt><dd><a href={bug.issue.url} target="_blank" rel="noopener noreferrer">#{bug.issue.number}</a></dd></>}{bug.tags.length>0&&<><dt>Tags</dt><dd className="bug-tags">{bug.tags.map(tag=><Link key={tag} className="case-chip" href={'/bugs?tags='+encodeURIComponent(tag)}>{tagLabel(tag)}</Link>)}</dd></>}{bug.duplicates.length>0&&<><dt>Duplicates</dt><dd>{bug.duplicates.map(item=><div key={item.id}><Link href={bugPath(item)}>#{item.id} {item.title}</Link></div>)}</dd></>}</dl>
   {bug.canModerate&&<ModerateBug bug={bug} onChange={next=>{setBug(next);load()}}/>}</aside>
  {flag&&<ReasonDialog title={flag.title} text="Only staff see this. Use it for spam, abuse or private information, not to disagree." label="What’s wrong with it?" action="Send" onClose={()=>setFlag(null)} onSubmit={async reason=>{await api(`/api/bugs/${bug.id}/flag`,'POST',{...flag.body,reason});setNotice('Thanks. Staff will take a look.')}}/>}
 </div>;
}

function CommentForm({bug,parentId,onSent,onCancel}){
 const [body,setBody]=React.useState(''),[official,setOfficial]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const uploads=useUploads('/api/bugs/uploads',BUG_LIMITS.files);
 const submit=async event=>{event.preventDefault();if(busy)return;if(uploads.pending)return setError('Wait for your files to finish uploading.');setBusy(true);setError('');try{await api(`/api/bugs/${bug.id}/comments`,'POST',{body,parentId,official,files:uploads.ids});setBody('');setOfficial(false);uploads.reset();await onSent();onCancel?.()}catch(problem){setError(problem.message)}finally{setBusy(false)}};
 return <form className="bug-comment-form" onSubmit={submit} {...fileTarget(uploads)}><textarea className="case-input" aria-label={parentId?'Your reply':'Your comment'} placeholder={parentId?'Write a reply':'Add a comment'} rows={3} maxLength={BUG_LIMITS.comment} value={body} autoFocus={Boolean(parentId)} onChange={event=>setBody(event.target.value)}/>
  {(body||uploads.files.length>0||uploads.pending>0||parentId)?<><FilePicker uploads={uploads}/>{error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions"><button className="case-button primary" disabled={busy||(!body.trim()&&!uploads.files.length)}>{parentId?'Reply':'Comment'}</button>{onCancel&&<button type="button" className="case-button" onClick={onCancel}>Cancel</button>}{bug.canModerate&&!parentId&&<label className="support-check"><input type="checkbox" checked={official} onChange={event=>setOfficial(event.target.checked)}/><span>Official reply, shown first</span></label>}</div></>:null}</form>;
}

function Comment({comment,bug,viewer,writable,reload,onFlag,reply}){
 const [mode,setMode]=React.useState(''),[text,setText]=React.useState(comment.body),[votes,setVotes]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{setVotes(null);setText(comment.body)},[comment]);
 const shown={...comment,...votes},staffDelete=bug.canModerate&&!comment.mine;
 const save=async event=>{event.preventDefault();setError('');try{await api('/api/bugs/comments/'+comment.id,'PATCH',{body:text});setMode('');await reload()}catch(problem){setError(problem.message)}};
 return <li id={'comment-'+comment.id} className={comment.official?'official':''}>
  {comment.removed&&!comment.author?<p className="case-help">{comment.removed==='author'?'Deleted by its author.':'Removed by staff.'}</p>:<>
   <header><Avatar person={comment.author} size={28}/><b>{comment.author?.displayName}</b><Badge person={comment.author}/>{comment.official&&<span className="case-chip" data-tone="go">Official reply</span>}{comment.removed&&<span className="case-chip" data-tone="bad">Removed</span>}<Ago value={comment.createdAt}/>{comment.editedAt&&<small>edited</small>}</header>
   {mode==='edit'?<form className="bug-comment-form" onSubmit={save}><textarea className="case-input" aria-label="Edit comment" maxLength={BUG_LIMITS.comment} value={text} onChange={event=>setText(event.target.value)}/>{error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions"><button className="case-button primary" disabled={!text.trim()}>Save</button><button type="button" className="case-button" onClick={()=>{setMode('');setText(comment.body)}}>Cancel</button></div></form>:<><RichText text={comment.body}/><Files files={comment.files}/></>}
   {!comment.removed&&mode!=='edit'&&<div className="case-actions bug-comment-actions"><VoteButton compact bug={shown} viewer={viewer} url={`/api/bugs/comments/${comment.id}/vote`} onVote={setVotes}/>{writable&&!reply&&<button className="case-button quiet" onClick={()=>setMode('reply')}>Reply</button>}{comment.mine&&writable&&<button className="case-button quiet" onClick={()=>setMode('edit')}>Edit</button>}{(comment.mine||staffDelete)&&<button className="case-button quiet" onClick={()=>setMode('delete')}>{staffDelete?'Remove':'Delete'}</button>}{!comment.mine&&<button className="case-button quiet" onClick={()=>onFlag({title:'Flag this comment',body:{commentId:comment.id}})}>Flag</button>}</div>}</>}
  {mode==='delete'&&<ReasonDialog title={staffDelete?'Remove this comment?':'Delete this comment?'} text={staffDelete?'The reason appears in the public history.':'Its text and files are deleted for good.'} label={staffDelete?'Reason':'Note to yourself'} optional action={staffDelete?'Remove':'Delete'} danger onClose={()=>setMode('')} onSubmit={async reason=>{await api('/api/bugs/comments/'+comment.id,'DELETE',{reason});await reload()}}/>}
  {comment.replies?.length>0&&<ol>{comment.replies.map(item=><Comment key={item.id} reply comment={item} bug={bug} viewer={viewer} writable={writable} reload={reload} onFlag={onFlag}/>)}</ol>}
  {mode==='reply'&&<CommentForm bug={bug} parentId={comment.id} onSent={reload} onCancel={()=>setMode('')}/>}
 </li>;
}

function History({bug}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{api(`/api/bugs/${bug.id}/history`).then(setData).catch(problem=>setError(problem.message))},[bug]);
 if(error)return <p className="case-error" role="alert">{error}</p>;if(!data)return <p role="status">Loading history…</p>;
 return <><Events events={data.events}/>{data.revisions.length>0&&<section><h2>Earlier versions</h2>{data.revisions.map(version=><details className="bug-revision" key={version.id}><summary>Before the edit <Ago value={version.createdAt}/></summary><h3 data-no-translate>{version.title}</h3><RichText text={version.steps}/><RichText text={version.expected}/><RichText text={version.actual}/>{version.buildInfo&&<p className="bug-build">{version.buildInfo}</p>}</details>)}</section>}</>;
}
const Events=({events,Link})=><ol className="bug-events">{events.map(event=><li key={event.id}><span><b>{event.actor}</b>{event.staff&&event.action!=='created'&&' (staff)'} {eventText(event)}{Link&&<> on <Link href={bugPath({id:event.bugId,title:event.title})}>#{event.bugId} {event.title}</Link></>}{event.reason&&<small>{event.reason}</small>}</span><Ago value={event.createdAt}/></li>)}</ol>;

function Log({Link}){
 const [page,setPage]=React.useState(1),[data,setData]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{api('/api/bugs/log?page='+page).then(setData).catch(problem=>setError(problem.message))},[page]);
 return <section><h1>Moderation log</h1><p className="support-lead">Every change staff make to reports, newest first.</p>{error&&<p className="case-error" role="alert">{error}</p>}{!data?!error&&<p role="status">Loading…</p>:data.events.length?<Events events={data.events} Link={Link}/>:<p className="case-help">Nothing here yet.</p>}
  {data&&(page>1||data.more)&&<Pager page={page} pages={data.more?page+1:page} onPage={setPage}/>}</section>;
}

function Updates({Link,viewer}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{if(viewer)api('/api/bugs/updates').then(result=>{setData(result);if(result.unread)api('/api/bugs/updates/read','POST').catch(()=>{})}).catch(problem=>setError(problem.message))},[viewer]);
 if(viewer===null)return <div className="case-empty"><h1>Your updates</h1><p>Log in to see news about the reports you follow.</p><Link href={signInPath()} className="case-button primary">Log in</Link></div>;
 return <section><h1>Your updates</h1><p className="support-lead">News about reports you follow. You follow a report when you submit it or comment on it.</p>{error&&<p className="case-error" role="alert">{error}</p>}{!data?!error&&<p role="status">Loading…</p>:data.updates.length?<ul className="support-requests">{data.updates.map(update=><li key={update.id}><Link href={bugPath({id:update.bugId,title:update.title})}><span className="support-request-main"><b>{!update.read&&<i aria-label="New"/>}{update.message}</b><small>#{update.bugId} {update.title}</small></span><Ago value={update.createdAt}/></Link></li>)}</ul>:<div className="case-empty"><h2>No updates yet</h2><p>Follow a report to hear when its status changes or someone comments.</p></div>}</section>;
}
