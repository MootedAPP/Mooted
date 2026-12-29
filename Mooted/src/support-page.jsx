// /support: guides, the request form and conversations with Mooted Support.
import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Activity,ArrowRight,Bug,ChevronRight,Compass,Gift,Headphones,Inbox,KeyRound,MailCheck,MessageCircle,Palette,Search,Send,ShieldCheck,ThumbsDown,ThumbsUp,Users} from 'lucide-react';
import {LandingMasthead} from './landing-header.jsx';
import {useHomepageTheme} from './landing-page.jsx';
import {helpArticles,helpCategories,searchHelp} from './help-content.js';
import {SUPPORT_CATEGORIES,SUPPORT_LIMITS,SUPPORT_STATUSES,supportCategory} from './support-shared.js';
import {REPORT_GROUPS,reportChoices} from './report-reasons.js';
import {SafetyObject} from './safety-objects.jsx';
import {bugStatus} from './bugs-shared.js';
import {Ago,FilePicker,Files,Field,Pager,RichText,api,buildSummary,fileTarget,signInPath,usePolling,useUploads,useViewer} from './case-ui.jsx';
import './support-page.css';

const icons={Compass,KeyRound,Palette,MessageCircle,Users,Headphones,Gift,ShieldCheck};
const tones={open:'go',pending:'wait',solved:'good',closed:''};
const StatusChip=({status})=><span className="case-chip" data-tone={tones[status]}>{SUPPORT_STATUSES[status]}</span>;
// The address people can write to, or '' while support by email is not set up.
function useSupportAddress(){const [address,setAddress]=React.useState('');React.useEffect(()=>{api('/api/support/email').then(data=>setAddress(data.address||'')).catch(()=>{})},[]);return address}
const guidePath=article=>'/support/guides/'+article.id;

export function supportTitle(path){
 const [,,section,category,slug]=path.split('/');
 if(section==='guides'&&category){const article=slug&&helpArticles.find(item=>item.id===category+'/'+slug);return (article?.title||helpCategories.find(item=>item.id===category)?.name||'Support')+' | Mooted Support'}
 return ({new:'Contact Support',requests:'Your Requests',open:'Open Your Request'}[section]||'Support')+' | Mooted';
}

export function SupportPage({path,Link,go,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme(),viewer=useViewer();
 const [,,section='',first='',second='']=path.split('/');
 const shared={Link,go,viewer};
 const masthead=children=><LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>{children}</LandingMasthead>;
 let body=null;
 if(section==='new')body=<NewRequest {...shared}/>;
 else if(section==='requests'&&/^\d{8}$/.test(first))body=<Conversation {...shared} id={first}/>;
 else if(section==='requests')body=<Requests {...shared}/>;
 else if(section==='open')body=<OpenLink {...shared}/>;
 else if(section==='guides'&&helpCategories.some(category=>category.id===first)){
  const article=second&&helpArticles.find(item=>item.id===first+'/'+second);
  body=article?<Guide {...shared} article={article}/>:<GuideList {...shared} category={helpCategories.find(category=>category.id===first)}/>;
 }
 return <div className={'lp-home case-page support-page'+(body?' case-inner':' safety-library sl-home')} data-appearance={appearance}>
  {!body?<SupportHome {...shared} masthead={masthead}/>:<>{masthead(<div className="support-bar"><nav aria-label="Support"><Link href="/support">Support</Link><Link href="/support/requests" aria-current={section==='requests'?'page':undefined}>Your requests</Link><Link href="/support/new" aria-current={section==='new'?'page':undefined}>Contact support</Link><Link href="/bugs">Bug reports</Link></nav></div>)}<main className="support-main">{body}</main></>}
  {footer}
 </div>;
}

// The ways in that most people need. Each opens the form with its topic already chosen.
const doors=[
 {category:'account',object:'account-security',title:'I can’t sign in',hint:'Passwords, codes and your email address',from:'#2d2690',to:'#7a70ff'},
 {category:'safety',object:'reporting',title:'Report something',hint:'A person, a server or something unsafe',from:'#8a1741',to:'#ff6a72'},
 {category:'technical',object:'technical',title:'Fix a problem',hint:'Messages, calls, notifications, the app',from:'#07544f',to:'#23b58f'},
 {category:'billing',object:'billing',title:'Plus and payments',hint:'Subscriptions, gifts and refunds',from:'#8a3712',to:'#ff9a4a'},
 {category:'security',object:'moderation',title:'I’ve been hacked',hint:'Someone else is using your account',from:'#14347f',to:'#4b84ff'},
 {category:'appeal',object:'appeal',title:'Appeal a decision',hint:'Your account was limited',from:'#5a1f86',to:'#c665ee'},
];

function SupportHome({Link,viewer,masthead}){
 const address=useSupportAddress(),[query,setQuery]=React.useState(()=>new URLSearchParams(location.search).get('q')||''),[unread,setUnread]=React.useState(0),answers=React.useRef(null);
 const search=query.trim(),results=search?searchHelp(search):[];
 React.useEffect(()=>{if(viewer)api('/api/support/summary').then(data=>setUnread(data.unread)).catch(()=>{})},[viewer]);
 React.useEffect(()=>{if(search)answers.current?.scrollIntoView({block:'start'})},[]);
 return <>{masthead(<div className="sl-hero support-hero"><h1>Need a hand?</h1><p>Tell us what’s going on and we’ll reply by email.</p>
   <div className="support-cta"><Link href="/support/new" className="support-contact"><Send aria-hidden="true"/>Contact support</Link><Link href="/support/requests"><Inbox aria-hidden="true"/>Your requests{unread>0&&<em>{unread} new</em>}</Link></div>
   {address&&<p className="support-address">Or write to <a href={'mailto:'+address}>{address}</a></p>}</div>)}
  <main>
   <nav className="sl-topics" aria-label="Contact us about">{doors.map(door=><Link key={door.category} href={'/support/new?category='+door.category} style={{'--from':door.from,'--to':door.to}}><span><b>{door.title}</b><span>{door.hint}</span></span><SafetyObject topic={{id:door.object}}/></Link>)}</nav>
   <section className="support-answers" ref={answers}>
    <h2>Find an answer yourself</h2>
    <form role="search" className="support-search" onSubmit={event=>event.preventDefault()}><Search aria-hidden="true"/><input type="search" aria-label="Search guides" placeholder="Search guides" value={query} onChange={event=>setQuery(event.target.value)}/></form>
    {search?<div aria-live="polite">{results.length?<><p className="support-found">{results.length} {results.length===1?'guide':'guides'}</p><GuideLinks articles={results} Link={Link} showCategory/></>:<div className="case-empty"><p>No guides match “{search}”. Try fewer words, or ask us.</p><Link href="/support/new" className="case-button primary">Contact support</Link></div>}</div>
    :<div className="support-topics">{helpCategories.map(category=>{const Icon=icons[category.icon]||Compass,count=helpArticles.filter(article=>article.category===category.id).length;return <Link key={category.id} href={'/support/guides/'+category.id}><Icon aria-hidden="true"/><span><b>{category.name}</b><small>{count} {count===1?'guide':'guides'}</small></span></Link>})}</div>}
   </section>
   <nav className="support-also" aria-label="More help"><Link href="/bugs"><Bug aria-hidden="true"/><span><b>Bug reports</b>See known problems or add one</span></Link><a href="https://status.mooted.app"><Activity aria-hidden="true"/><span><b>Service status</b>Is Mooted down right now?</span></a><Link href="/safety"><ShieldCheck aria-hidden="true"/><span><b>Safety Library</b>Stay safe on Mooted</span></Link></nav>
  </main></>;
}

const GuideLinks=({articles,Link,showCategory})=><ul className="support-guides">{articles.map(article=><li key={article.id}><Link href={guidePath(article)}><span><b>{article.title}</b>{showCategory&&<small>{article.categoryName}</small>}</span><ChevronRight aria-hidden="true"/></Link></li>)}</ul>;

function GuideList({category,Link}){
 return <section><nav className="support-crumbs" aria-label="Breadcrumb"><Link href="/support">Support</Link><ChevronRight aria-hidden="true"/><span aria-current="page">{category.name}</span></nav>
  <h1>{category.name}</h1><p className="support-lead">{category.summary}</p><GuideLinks articles={helpArticles.filter(article=>article.category===category.id)} Link={Link}/></section>;
}

function Guide({article,Link}){
 const [answer,setAnswer]=React.useState(null),siblings=helpArticles.filter(item=>item.category===article.category&&item.id!==article.id);
 const vote=helpful=>{setAnswer(helpful);api('/api/support/articles/vote','POST',{article:article.id,helpful}).catch(()=>{})};
 return <div className="support-columns"><article className="support-guide">
   <nav className="support-crumbs" aria-label="Breadcrumb"><Link href="/support">Support</Link><ChevronRight aria-hidden="true"/><Link href={'/support/guides/'+article.category}>{article.categoryName}</Link></nav>
   <h1>{article.title}</h1>{article.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
   <footer>{answer===null?<><span>Did this answer your question?</span><button type="button" className="case-button" onClick={()=>vote(true)}><ThumbsUp aria-hidden="true"/>Yes</button><button type="button" className="case-button" onClick={()=>vote(false)}><ThumbsDown aria-hidden="true"/>No</button></>
    :<p role="status">{answer?'Glad it helped. Thanks for letting us know.':<>Sorry about that. <Link href="/support/new">Contact support</Link> and we’ll help you directly.</>}</p>}</footer>
  </article>
  <aside><h2>More in {article.categoryName}</h2><ul>{siblings.map(item=><li key={item.id}><Link href={guidePath(item)}>{item.title}</Link></li>)}</ul></aside></div>;
}

const draftKey='mooted:support-draft';
function NewRequest({Link,go,viewer}){
 const params=React.useMemo(()=>new URLSearchParams(location.search),[]),followupOf=/^\d{8}$/.test(params.get('followup')||'')?params.get('followup'):'';
 const address=useSupportAddress(),[form,setForm]=React.useState(()=>{let draft={};try{draft=JSON.parse(sessionStorage.getItem(draftKey))||{}}catch{}return {email:'',subject:'',body:'',group:'',choice:'',target:'',...draft,category:supportCategory(params.get('category'))?.id||draft.category||''}});
 const [device,setDevice]=React.useState(''),[shareDevice,setShareDevice]=React.useState(true),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[sent,setSent]=React.useState(null);
 const uploads=useUploads('/api/support/uploads',SUPPORT_LIMITS.files);
 React.useEffect(()=>{buildSummary().then(setDevice)},[]);
 React.useEffect(()=>{try{sessionStorage.setItem(draftKey,JSON.stringify(form))}catch{}},[form]);
 const set=key=>event=>setForm(current=>({...current,[key]:event.target.value}));
 const category=supportCategory(form.category),guest=viewer===null,reporting=form.category==='safety'&&!followupOf,choices=REPORT_GROUPS.some(item=>item.id===form.group)?reportChoices(form.group,'profile'):[],choice=choices.find(item=>item.key===form.choice);
 const suggestions=React.useMemo(()=>{
  const words=form.subject.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(word=>word.length>3);
  const scored=helpArticles.map(article=>{const title=article.title.toLowerCase(),text=article.paragraphs.join(' ').toLowerCase();return {article,score:words.reduce((sum,word)=>sum+(title.includes(word)?3:text.includes(word)?1:0),article.category===category?.guides?1:0)}});
  return category||words.length?scored.filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,4).map(item=>item.article):[];
 },[form.subject,category]);
 const submit=async event=>{
  event.preventDefault();if(busy)return;
  if(!form.category)return setError('Choose what you need help with.');
  if(reporting&&!choice)return setError('Choose what’s wrong.');
  if(uploads.pending)return setError('Wait for your files to finish uploading.');
  setBusy(true);setError('');
  const request={category:form.category,...(reporting?{report:{category:choice.category,detail:choice.detail,target:form.target}}:{subject:form.subject}),body:form.body,clientInfo:shareDevice?device:''};
  try{
   const data=await api(guest?'/api/support/guest/tickets':'/api/support/tickets','POST',guest?{...request,email:form.email}:{...request,files:uploads.ids,followupOf:followupOf||undefined});
   try{sessionStorage.removeItem(draftKey)}catch{}
   if(guest)setSent(data);else go('/support/requests/'+data.ticket.id);
  }catch(problem){setError(problem.message);setBusy(false)}
 };
 if(sent)return <div className="case-empty support-sent"><MailCheck aria-hidden="true"/><h1>Check your email</h1><p>We sent a link to <b>{form.email}</b>. Open it to send your request. We only receive it once you do.</p>{sent.developmentLink&&<p className="case-note">Development only: no email was sent. <a href={sent.developmentLink}>Open the link</a></p>}</div>;
 if(!category)return <section className="support-pick"><h1>{followupOf?'Follow up on a request':'What do you need help with?'}</h1><ul>{SUPPORT_CATEGORIES.map(item=><li key={item.id}><button type="button" onClick={()=>{setForm(current=>({...current,category:item.id}));window.scrollTo(0,0)}}><span><b>{item.label}</b><small>{item.hint}</small></span><ChevronRight aria-hidden="true"/></button></li>)}</ul></section>;
 return <div className="support-columns"><form className="support-form" onSubmit={submit} {...(guest?{}:fileTarget(uploads))}>
   <h1>{followupOf?'Follow up on a request':reporting?'Report something':'Contact support'}</h1>
   {followupOf&&<p className="case-note">This continues request #{followupOf}, which is closed. We’ll see the earlier conversation.</p>}
   {guest&&<p className="case-note">Have an account? <Link href={signInPath()}>Log in</Link> to add files and keep your requests in one place. Can’t get in? Carry on here and we’ll reply by email.</p>}
   {guest&&<Field label="Your email address" hint="We’ll send a link to confirm it before your request reaches us. If it’s about an account, use that account’s address."><input type="email" required autoComplete="email" value={form.email} onChange={set('email')}/></Field>}
   <div className="support-chosen"><span><b>{category.label}</b>{!reporting&&<small>{category.hint}</small>}</span><button type="button" className="case-button" onClick={()=>{setError('');setForm(current=>({...current,category:''}))}}>Change</button></div>
   {form.category==='technical'&&<p className="case-note">If other people could run into this too, a <Link href="/bugs/new">public bug report</Link> usually gets fixed faster.</p>}
   {form.category==='safety'&&<p className="case-note">If someone could be hurt right now, <b>call your local emergency number first</b>.{!followupOf&&<> Reporting a message? Choosing <b>Report</b> on it in the app is quicker, because it sends us a copy.</>}</p>}
   {reporting&&<><Field label="What’s wrong?"><MootedSelect required value={form.group} onChange={event=>setForm(current=>({...current,group:event.target.value,choice:''}))}><option value="" disabled>Choose a category</option>{REPORT_GROUPS.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</MootedSelect></Field>
    {choices.length>0&&<Field label="Which fits best?" hint={choice?.hint}><MootedSelect required value={choice?.key||''} onChange={set('choice')}><option value="" disabled>Choose one</option>{choices.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</MootedSelect></Field>}
    <Field label="Who or what are you reporting?" hint="Their @username, or a link to the server or message."><input required minLength={2} maxLength={SUPPORT_LIMITS.reportTarget} value={form.target} onChange={set('target')}/></Field></>}
   {!reporting&&<Field label="Subject" count={form.subject.length} limit={SUPPORT_LIMITS.subject}><input required minLength={4} maxLength={SUPPORT_LIMITS.subject} value={form.subject} onChange={set('subject')}/></Field>}
   <Field label="What happened?" hint={reporting?'Say what they did and roughly when. Add screenshots if you have them, but never pictures of a child being harmed.':"Include what you were trying to do and roughly when. Never send passwords, sign-in codes or bot tokens."} count={form.body.length} limit={SUPPORT_LIMITS.body}><textarea required minLength={15} rows={9} maxLength={SUPPORT_LIMITS.body} value={form.body} onChange={set('body')}/></Field>
   {!guest&&<FilePicker uploads={uploads} hint="Up to 5 pictures, videos, PDFs or text files. You can also paste a screenshot."/>}
   {device&&<label className="support-check"><input type="checkbox" checked={shareDevice} onChange={event=>setShareDevice(event.target.checked)}/><span>Include my device details<small>{device}</small></span></label>}
   {error&&<p className="case-error" role="alert">{error}</p>}
   <div className="case-actions"><button className="case-button primary" disabled={busy||viewer===undefined}>{busy?'Sending…':reporting?'Send report':'Send request'}</button></div>
  </form>
  <aside aria-live="polite">{suggestions.length>0?<><h2>These might help</h2><ul>{suggestions.map(article=><li key={article.id}><a href={guidePath(article)} target="_blank" rel="noopener">{article.title}</a></li>)}</ul></>:<><h2>What happens next</h2><p>{reporting?'Our safety team looks at it, most serious first. We email you when we’ve decided, and never tell the other person who reported them.':'We read every request. Our answer comes by email and appears here too.'}</p>{address&&<p>Rather use email? Write to <a href={'mailto:'+address}>{address}</a>.</p>}</>}</aside></div>;
}

function SignInPrompt({Link,title,children}){return <div className="case-empty"><h1>{title}</h1><p>{children}</p><Link href={signInPath()} className="case-button primary">Log in</Link></div>}

function Requests({Link,viewer}){
 const [status,setStatus]=React.useState('all'),[query,setQuery]=React.useState(''),[page,setPage]=React.useState(1),[data,setData]=React.useState(null),[error,setError]=React.useState('');
 const load=React.useCallback(()=>api(`/api/support/tickets?status=${status}&page=${page}&q=${encodeURIComponent(query)}`).then(result=>{setData(result);setError('')}).catch(problem=>setError(problem.message)),[status,page,query]);
 React.useEffect(()=>{if(!viewer)return;const timer=setTimeout(load,query?250:0);return()=>clearTimeout(timer)},[viewer,load,query]);
 usePolling(()=>{if(viewer)load()},30000);
 if(viewer===undefined)return <p role="status">Loading…</p>;
 if(viewer===null)return <><SignInPrompt Link={Link} title="Your requests">Log in to see the requests you sent from your account.</SignInPrompt><ResendLink/></>;
 return <section><div className="support-title"><h1>Your requests</h1><Link href="/support/new" className="case-button primary">New request</Link></div>
  <div className="support-filters"><label className="support-find"><Search aria-hidden="true"/><input type="search" aria-label="Search your requests" placeholder="Search your requests" value={query} onChange={event=>{setQuery(event.target.value);setPage(1)}}/></label>
   <div role="group" aria-label="Filter by status">{[['all','All'],['active','Open'],['solved','Solved'],['closed','Closed']].map(([id,label])=><button type="button" key={id} className="case-button" aria-pressed={status===id} onClick={()=>{setStatus(id);setPage(1)}}>{label}</button>)}</div></div>
  {error&&<p className="case-error" role="alert">{error}</p>}
  {!data?!error&&<p role="status">Loading your requests…</p>:data.tickets.length?<ul className="support-requests">{data.tickets.map(ticket=><li key={ticket.id}><Link href={'/support/requests/'+ticket.id}><span className="support-request-main"><b>{ticket.unread&&<i aria-label="New reply"/>}{ticket.subject}</b><small>#{ticket.id} · {supportCategory(ticket.category)?.label} · updated <Ago value={ticket.updatedAt}/></small></span><StatusChip status={ticket.status}/></Link></li>)}</ul>
   :<div className="case-empty"><h2>{query||status!=='all'?'Nothing matches':'No requests yet'}</h2><p>{query||status!=='all'?'Try another search or filter.':'When you contact support, the conversation will appear here.'}</p></div>}
  {data&&<Pager page={data.page} pages={data.pages} onPage={setPage}/>}</section>;
}

function ResendLink(){
 const [email,setEmail]=React.useState(''),[state,setState]=React.useState('');
 const submit=async event=>{event.preventDefault();setState('busy');try{await api('/api/support/guest/link','POST',{email});setState('sent')}catch(problem){setState(problem.message)}};
 return <form className="support-resend" onSubmit={submit}><h2>Asked for help by email?</h2>
  {state==='sent'?<p role="status">If that address has a request, a new link is on its way.</p>:<><p>Enter the address you used and we’ll send you a new link to your request.</p><div className="case-actions"><input className="case-input" type="email" required aria-label="Email address" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)}/><button className="case-button" disabled={state==='busy'}>Send link</button></div>{state&&state!=='busy'&&<p className="case-error" role="alert">{state}</p>}</>}</form>;
}

// The emailed link. The token sits after # so it never reaches server logs, and is removed from the address bar.
function OpenLink({Link,go}){
 const [failed,setFailed]=React.useState(false),started=React.useRef(false);
 React.useEffect(()=>{
  if(started.current)return;started.current=true;
  const params=new URLSearchParams(location.hash.slice(1));history.replaceState(null,'',location.pathname);
  api('/api/support/guest/open','POST',{ticket:params.get('request'),token:params.get('token')}).then(data=>go('/support/requests/'+data.ticket)).catch(()=>setFailed(true));
 },[go]);
 return failed?<><div className="case-empty"><h1>This link no longer works</h1><p>It may have expired, or part of it may be missing. Ask for a new one below, or <Link href="/support/new">send a new request</Link>.</p></div><ResendLink/></>:<p role="status">Opening your request…</p>;
}

function Conversation({id,Link,viewer}){
 const address=useSupportAddress(),[ticket,setTicket]=React.useState(null),[error,setError]=React.useState(null),[reply,setReply]=React.useState(''),[busy,setBusy]=React.useState(false),[problem,setProblem]=React.useState('');
 const uploads=useUploads('/api/support/uploads?ticket='+id,SUPPORT_LIMITS.files),end=React.useRef(null),seen=React.useRef(0);
 const load=React.useCallback(()=>api('/api/support/tickets/'+id).then(data=>{setTicket(data.ticket);setError(null)}).catch(setError),[id]);
 React.useEffect(()=>{load()},[load]);usePolling(load,15000);
 React.useEffect(()=>{if(!ticket)return;if(seen.current&&ticket.messages.length>seen.current)end.current?.scrollIntoView({block:'nearest'});seen.current=ticket.messages.length},[ticket]);
 const act=async(path,body)=>{setBusy(true);setProblem('');try{setTicket((await api(`/api/support/tickets/${id}/${path}`,'POST',body||{})).ticket);return true}catch(reason){setProblem(reason.message);return false}finally{setBusy(false)}};
 const send=async event=>{event.preventDefault();if(busy)return;if(uploads.pending)return setProblem('Wait for your files to finish uploading.');if(await act('messages',{body:reply,files:uploads.ids})){setReply('');uploads.reset()}};
 if(!ticket){
  if(!error)return <p role="status">Loading your request…</p>;
  if(error.status!==404)return <div className="case-empty"><h1>We couldn’t load this request</h1><p>{error.message}</p><button className="case-button" onClick={load}>Try again</button></div>;
  return viewer===null?<><SignInPrompt Link={Link} title="Log in to see this request">Requests are private. Log in to the account that sent it.</SignInPrompt><ResendLink/></>:<div className="case-empty"><h1>Request not found</h1><p>{error.message}</p><Link href="/support/requests" className="case-button">Your requests</Link></div>;
 }
 const active=['open','pending'].includes(ticket.status);
 return <div className="support-columns"><section className="support-thread">
   {!ticket.guest&&<nav className="support-crumbs" aria-label="Breadcrumb"><Link href="/support/requests">Your requests</Link><ChevronRight aria-hidden="true"/><span aria-current="page">#{ticket.id}</span></nav>}
   <h1>{ticket.subject}</h1>
   <ol className="support-messages">{ticket.messages.map(message=><li key={message.id} className={message.kind}><header>{message.kind==='staff'?<img src="/mooted-app-icon-192.png" alt=""/>:null}<b>{message.kind==='staff'?'Mooted Support':'You'}</b>{message.via==='email'&&<small>by email</small>}<Ago value={message.createdAt}/></header>{message.body&&<RichText text={message.body}/>}<Files files={message.files}/></li>)}</ol><div ref={end}/>
   {['solved','closed'].includes(ticket.status)&&<Rating ticket={ticket} act={act} busy={busy}/>}
   {ticket.status==='closed'?<div className="case-note support-closed">This request is closed.{!ticket.guest&&<> Still need help? <Link href={`/support/new?followup=${ticket.id}&category=${ticket.category}`}>Send a follow-up</Link>.</>}</div>
   :<form className="support-reply" onSubmit={send} {...fileTarget(uploads)}><label className="case-label" htmlFor="support-reply">{active?'Reply':'Still need help? Reply to reopen this request'}</label><textarea id="support-reply" className="case-input" rows={5} maxLength={SUPPORT_LIMITS.body} value={reply} onChange={event=>setReply(event.target.value)}/><FilePicker uploads={uploads}/>
     {address&&<p className="case-hint">You can also answer by replying to our email.</p>}
     {problem&&<p className="case-error" role="alert">{problem}</p>}
     <div className="case-actions"><button className="case-button primary" disabled={busy||(!reply.trim()&&!uploads.files.length)}>{busy?'Sending…':'Send reply'}</button>{active&&<button type="button" className="case-button" disabled={busy} onClick={()=>act('solve')}>Mark as solved</button>}</div></form>}
  </section>
  <aside><h2>Details</h2><dl><dt>Status</dt><dd><StatusChip status={ticket.status}/></dd><dt>Request</dt><dd>#{ticket.id}</dd><dt>Topic</dt><dd>{supportCategory(ticket.category)?.label}</dd><dt>Sent</dt><dd><Ago value={ticket.createdAt}/></dd>{ticket.closesAt&&<><dt>Closes</dt><dd><Ago value={ticket.closesAt}/></dd></>}{ticket.bug&&<><dt>Linked bug</dt><dd><Link href={'/bugs/'+ticket.bug.id}>#{ticket.bug.id} {ticket.bug.title}</Link><br/>{bugStatus(ticket.bug.status)?.label}</dd></>}</dl></aside></div>;
}

function Rating({ticket,act,busy}){
 const [good,setGood]=React.useState(null),[comment,setComment]=React.useState('');
 if(ticket.rating!==null)return <p className="case-note" role="status">Thanks for rating this conversation.</p>;
 return <form className="case-note support-rating" onSubmit={event=>{event.preventDefault();act('rating',{good,comment})}}><b>How did we do?</b><div className="case-actions"><button type="button" className="case-button" aria-pressed={good===true} onClick={()=>setGood(true)}><ThumbsUp aria-hidden="true"/>Good</button><button type="button" className="case-button" aria-pressed={good===false} onClick={()=>setGood(false)}><ThumbsDown aria-hidden="true"/>Not good</button></div>
  {good!==null&&<><textarea className="case-input" aria-label="Comment (optional)" placeholder="Anything you’d like to add? (optional)" maxLength={SUPPORT_LIMITS.ratingComment} value={comment} onChange={event=>setComment(event.target.value)}/><div><button className="case-button primary" disabled={busy}>Send feedback<ArrowRight aria-hidden="true"/></button></div></>}</form>;
}
