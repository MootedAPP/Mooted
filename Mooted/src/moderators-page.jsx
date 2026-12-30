// /moderators: apply for the Verified Moderator badge. The answers are saved on the server while you write.
import React from 'react';
import {ArrowLeft,ArrowRight,Check,CheckCircle2,Clock3,Flag,MessageCircleQuestion,PenLine,ListChecks,MessagesSquare,UserRound,XCircle} from 'lucide-react';
import {LandingMasthead} from './landing-header.jsx';
import {useHomepageTheme} from './landing-page.jsx';
import {Ago,CaseDialog,Field,RichText,api,signInPath,useViewer} from './case-ui.jsx';
import {ACTIONS,EXPERIENCE,HOURS,RULES,STEPS,WRITTEN,missing} from './moderator-shared.js';
import './support-page.css';
import './moderators-page.css';

const base='/api/moderator-application';
const day=value=>new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'long'});
const when=value=>new Date(value).toLocaleString('en-GB',{weekday:'long',hour:'2-digit',minute:'2-digit'});

export function ModeratorsPage({Link,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme(),viewer=useViewer(),[info,setInfo]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
 const load=React.useCallback(()=>api(base).then(data=>{setInfo(data);setError('')}).catch(problem=>setError(problem.message)),[]);
 React.useEffect(()=>{if(viewer)void load()},[viewer,load]);
 const start=async()=>{setBusy(true);setError('');try{setInfo(await api(base,'POST'));window.scrollTo(0,0)}catch(problem){setError(problem.message)}finally{setBusy(false)}};
 const application=info?.application,home=!application||info.badge&&application.status!=='accepted';
 const bar=children=><LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>{children}</LandingMasthead>;
 return <div className={'lp-home case-page support-page mod-page'+(home?' safety-library sl-home':' case-inner')} data-appearance={appearance}>
  {home?<Home masthead={bar} viewer={viewer} info={info} error={error} busy={busy} onStart={start}/>:<>{bar(<div className="support-bar"><b className="mod-bar"><img src="/moderator-badge.svg" alt=""/>Moderator application</b></div>)}
   <main className="support-main mod-main">{application.status==='draft'?<Form key={application.id} info={info} setInfo={setInfo}/>:<Status info={info} setInfo={setInfo} onStart={start} busy={busy} error={error}/>}</main></>}
  {footer}
 </div>;
}

const parts=[[UserRound,'About you','Your time, languages and experience.'],[ListChecks,'A quiz',`${RULES.quizQuestions} questions about what you’d do as a moderator.`],[MessagesSquare,'Practice cases',`${RULES.cases} pretend chats. Find what’s wrong and decide what to do.`],[PenLine,'In your words',`${WRITTEN.length} written answers, so we get to know you.`]];
function Home({masthead,viewer,info,error,busy,onStart}){
 const [shut,setShut]=React.useState(false);
 React.useEffect(()=>{if(viewer===null)api(base+'/open').then(data=>setShut(data.closed)).catch(()=>{})},[viewer]);
 const closed=viewer===null?shut:info?.closed,problem=info?.badge?'':closed?'We’re not taking new applications right now. Check back later.':!info?'':!info.goodStanding?'Your account has a restriction right now, so you can’t apply.':info.reapplyAt?`You can apply again from ${day(info.reapplyAt)}.`:'';
 return <>{masthead(<div className="sl-hero mod-hero"><div><img src="/moderator-badge.svg" alt=""/><h1>Become a Verified Moderator</h1><p>Good at keeping a chat friendly? Show us how you’d handle it and earn the badge.</p>
   <div className="support-cta">{closed&&!info?.badge?<button type="button" className="support-contact" disabled>Applications are closed</button>:viewer===null?<a className="support-contact" href={signInPath()}>Log in to apply</a>:info?.badge?<p className="mod-has"><CheckCircle2 aria-hidden="true"/>You already have this badge</p>:<button type="button" className="support-contact" disabled={!info||busy||!info.mayApply} onClick={onStart}>{busy?'Starting…':'Start your application'}<ArrowRight aria-hidden="true"/></button>}</div>
   {(problem||error)&&<p className="mod-problem" role="alert">{problem||error}</p>}</div></div>)}
  <main><ol className="mod-parts">{parts.map(([Icon,title,text])=><li key={title}><Icon aria-hidden="true"/><b>{title}</b><p>{text}</p></li>)}</ol>
   <section className="mod-facts"><h2>Good to know</h2><ul>
    <li>It takes about 30 minutes. Your answers are saved, so you can stop and come back.</li>
    <li>You need to be 14 or older.</li>
    <li>You don’t need any experience. How you think matters more.</li>
    <li>A person on the Mooted team reads every application. If it’s a no, we tell you why and you can try again after {RULES.reapplyDays} days.</li>
    <li>The badge shows that you are trusted. It doesn’t give you any powers in servers.</li></ul></section></main></>;
}

function Form({info,setInfo}){
 const {application}=info,{quiz,cases}=application,[step,setStep]=React.useState(()=>{const at=STEPS.findIndex(([id])=>missing(id,application.data,{quizPassed:quiz.passed,cases}));return at<0?STEPS.length-1:at});
 const [data,setData]=React.useState(application.data),[saved,setSaved]=React.useState('saved'),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[agree,setAgree]=React.useState(false);
 const dirty=React.useRef(null),saving=React.useRef(Promise.resolve()),top=React.useRef(null),shown=React.useRef(false);
 // One save at a time, in order. What is typed during a save goes with the next one.
 const flush=React.useCallback(()=>{
  saving.current=saving.current.then(async()=>{const next=dirty.current;if(!next)return true;dirty.current=null;setSaved('saving');try{await api(base,'PATCH',next);if(!dirty.current)setSaved('saved');return true}catch(problem){dirty.current??=next;setSaved('failed');setError(problem.message);return false}});
  return saving.current;
 },[]);
 React.useEffect(()=>{if(!dirty.current)return;const timer=setTimeout(flush,700);return()=>clearTimeout(timer)},[data,flush]);
 React.useEffect(()=>{
  const hide=()=>{if(document.visibilityState==='hidden')void flush()},leave=event=>{if(dirty.current)event.preventDefault()};
  document.addEventListener('visibilitychange',hide);window.addEventListener('beforeunload',leave);return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('beforeunload',leave);void flush()};
 },[flush]);
 React.useEffect(()=>{if(shown.current)top.current?.focus({preventScroll:true});shown.current=true;window.scrollTo(0,0)},[step]);
 const change=(part,values)=>setData(current=>{const next={...current,[part]:{...current[part],...(typeof values==='function'?values(current[part]||{}):values)}};dirty.current=next;return next});
 const dealt={quizPassed:quiz.passed,cases},id=STEPS[step][0],go=to=>{setError('');void flush();setStep(to)};
 const next=()=>{const problem=missing(id,data,dealt);if(problem)setError(problem);else go(step+1)};
 // The quiz and sending both need everything saved first.
 const finish=async(path,body)=>{setBusy(true);setError('');try{if(!await flush())return false;setInfo(await api(base+path,'POST',body));window.scrollTo(0,0);return true}catch(problem){setError(problem.message);return false}finally{setBusy(false)}};
 return <div className="mod-form">
  <nav aria-label="Steps"><ol className="mod-steps">{STEPS.map(([key,label],at)=>{const done=key!=='send'&&!missing(key,data,dealt);return <li key={key}><button type="button" aria-current={at===step?'step':undefined} className={done?'done':''} onClick={()=>go(at)}><i aria-hidden="true">{done?<Check/>:at+1}</i><span>{label}</span>{done&&<span className="mod-hidden">, done</span>}</button></li>})}</ol></nav>
  {info.closed&&<p className="mod-closed" role="status">Applications are closed right now. Your answers are saved, and you can send them when we open again.</p>}
  <header><h1 ref={top} tabIndex={-1}>{STEPS[step][1]}</h1><span role="status">{saved==='saving'?'Saving…':saved==='failed'?<button type="button" className="case-button" onClick={flush}>Not saved. Try again</button>:'Saved'}</span></header>
  {id==='about'?<About value={data.about||{}} change={values=>change('about',values)}/>:id==='quiz'?<Quiz key={quiz.retryAt||'quiz'} quiz={quiz} picks={data.quiz||{}} busy={busy} change={values=>change('quiz',values)} onFinish={async()=>{if(await finish('/quiz',{answers:data.quiz}))setData(current=>({...current,quiz:{}}))}}/>:id==='cases'?<Cases cases={cases} value={data.cases||{}} change={(key,values)=>change('cases',current=>{const before={marked:[],action:'',reason:'',...current[key]};return {[key]:{...before,...(typeof values==='function'?values(before):values)}}})}/>:id==='written'?<Written value={data.written||{}} change={values=>change('written',values)}/>
   :<Send data={data} dealt={dealt} go={go} agree={agree} setAgree={setAgree}/>}
  {error&&<p className="case-error" role="alert">{error}</p>}
  <div className="mod-next">{step>0&&<button type="button" className="case-button" onClick={()=>go(step-1)}><ArrowLeft aria-hidden="true"/>Back</button>}
   {id==='send'?<button type="button" className="case-button primary" disabled={busy||info.closed||!agree||STEPS.some(([key])=>missing(key,data,dealt))} onClick={()=>finish('/send',{agree:true})}>{busy?'Sending…':'Send application'}</button>
    :(id!=='quiz'||quiz.passed)&&<button type="button" className="case-button primary" onClick={next}>Next<ArrowRight aria-hidden="true"/></button>}</div>
 </div>;
}

const Options=({name,options,value,onChange,label})=><fieldset className="mod-options"><legend>{label}</legend><div>{options.map(([id,text])=><label key={id}><input type="radio" name={name} checked={value===id} onChange={()=>onChange(id)}/><span>{text}</span></label>)}</div></fieldset>;
const Count=({value,min,max})=>{const length=String(value||'').trim().length;return <small className="mod-count" data-done={length>=min||undefined}>{length<min?`${min-length} more to go`:`${String(value).length.toLocaleString('en-GB')} / ${max.toLocaleString('en-GB')}`}</small>};
const Writing=({label,hint,value,min,max,rows=5,onChange})=><div className="mod-writing"><Field label={label} hint={hint}><textarea rows={rows} maxLength={max} value={value||''} onChange={event=>onChange(event.target.value)}/></Field><Count value={value} min={min} max={max}/></div>;

function About({value,change}){
 const here=React.useMemo(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{return ''}},[]);
 return <div className="mod-fields">
  <Options name="mod-hours" label="How much time could you give each week?" options={HOURS} value={value.hours} onChange={hours=>change({hours})}/>
  <div className="mod-pair"><Field label="Your time zone"><input value={value.timezone||''} maxLength={60} placeholder={here||'Europe/London'} onChange={event=>change({timezone:event.target.value})}/></Field>
   <Field label="Languages you speak well"><input value={value.languages||''} maxLength={120} placeholder="English, French" onChange={event=>change({languages:event.target.value})}/></Field></div>
  {here&&!value.timezone&&<button type="button" className="case-button mod-here" onClick={()=>change({timezone:here})}>Use {here.replaceAll('_',' ')}</button>}
  <Options name="mod-experience" label="How long have you moderated for?" options={EXPERIENCE} value={value.experience} onChange={experience=>change({experience})}/>
  {value.experience&&value.experience!=='none'&&<Writing label="Where have you moderated?" hint="Name the communities, how big they are and what you did there. They don’t have to be on Mooted." value={value.background} min={RULES.backgroundMin} max={RULES.backgroundMax} onChange={background=>change({background})}/>}
  <label className="support-check"><input type="checkbox" checked={Boolean(value.age)} onChange={event=>change({age:event.target.checked})}/><span>I am 14 or older</span></label>
 </div>;
}

function Quiz({quiz,picks,busy,change,onFinish}){
 const {questions}=quiz,[at,setAt]=React.useState(()=>Math.max(0,questions.findIndex(item=>picks[item.id]===undefined))),heading=React.useRef(null),moved=React.useRef(false);
 React.useEffect(()=>{if(moved.current)heading.current?.focus({preventScroll:true})},[at]);
 if(quiz.passed)return <div className="mod-result good"><CheckCircle2 aria-hidden="true"/><h2>You passed</h2><p>Nice work. You don’t need to do this part again.</p></div>;
 if(quiz.retryAt)return <div className="mod-result"><Clock3 aria-hidden="true"/><h2>Not this time</h2><p>You didn’t get enough right to pass. You can try again on {when(quiz.retryAt)}, with new questions. The other steps are still open.</p><a className="case-button" href="/safety" target="_blank" rel="noopener noreferrer">Read the Safety Library</a></div>;
 const item=questions[at],answered=questions.filter(question=>picks[question.id]!==undefined).length,last=at===questions.length-1,move=to=>{moved.current=true;setAt(to)};
 if(!item)return <p role="status">Loading the quiz…</p>;
 return <section className="mod-quiz"><p className="mod-lead">Pick the best answer to each question.</p>
  <div className="mod-dots" role="group" aria-label="Questions">{questions.map((question,index)=><button type="button" key={question.id} className={picks[question.id]!==undefined?'done':''} aria-current={index===at||undefined} aria-label={`Question ${index+1}${picks[question.id]!==undefined?', answered':''}`} onClick={()=>move(index)}>{index+1}</button>)}</div>
  <h2 ref={heading} tabIndex={-1} id="mod-question">{item.question}</h2>
  <div className="mod-answers" role="radiogroup" aria-labelledby="mod-question" key={item.id}>{item.options.map((option,index)=><label key={index}><input type="radio" name={'q-'+item.id} checked={picks[item.id]===index} onChange={()=>change({[item.id]:index})}/><span>{option}</span></label>)}</div>
  <div className="case-actions">{at>0&&<button type="button" className="case-button" onClick={()=>move(at-1)}>Previous question</button>}{!last&&<button type="button" className="case-button primary" disabled={picks[item.id]===undefined} onClick={()=>move(at+1)}>Next question</button>}
   {(last||answered===questions.length)&&<button type="button" className="case-button primary" disabled={busy||answered<questions.length} onClick={onFinish}>{busy?'Checking…':answered<questions.length?`${questions.length-answered} left to answer`:'Finish the quiz'}</button>}</div>
 </section>;
}

const hues=[262,18,152,205,326,42];
export function CaseChat({messages,marked=[],onToggle,wrong}){
 const names=[...new Set(messages.map(item=>item.name))];
 return <ul className="mod-chat">{messages.map(item=>{const on=marked.includes(item.id),body=<><i aria-hidden="true" style={{background:`hsl(${hues[names.indexOf(item.name)%hues.length]} 55% 48%)`}}>{item.name[0].toUpperCase()}</i><span><b>{item.name}</b><span>{item.body}</span></span>{(on||wrong?.includes(item.id))&&<em className={wrong&&!on?'missed':wrong&&!wrong.includes(item.id)?'extra':''}><Flag aria-hidden="true"/>{!wrong?'Breaks a rule':!on?'Missed':wrong.includes(item.id)?'Found':'Not a problem'}</em>}</>;
  return <li key={item.id}>{onToggle?<button type="button" aria-pressed={on} onClick={()=>onToggle(item.id)}>{body}</button>:<div className={on?'on':''}>{body}</div>}</li>})}</ul>;
}
function Cases({cases,value,change}){
 return <div className="mod-cases"><p className="mod-lead">These chats are made up. Click every message that breaks a rule. Some chats might be fine as they are.</p>
  {cases.map((item,index)=>{const answer=value[item.id]||{marked:[]},toggle=id=>change(item.id,({marked})=>({marked:marked.includes(id)?marked.filter(key=>key!==id):[...marked,id]}));
   return <section key={item.id}><h2>{index+1}. {item.title}</h2><p>{item.about}</p><CaseChat messages={item.messages} marked={answer.marked} onToggle={toggle}/>
    <Options name={'case-'+item.id} label="What do you do?" options={ACTIONS} value={answer.action} onChange={action=>change(item.id,{action})}/>
    <Writing label="Why, and what else would you do?" rows={3} value={answer.reason} min={RULES.reasonMin} max={RULES.reasonMax} onChange={reason=>change(item.id,{reason})}/></section>})}</div>;
}

const Written=({value,change})=><div className="mod-fields"><p className="mod-lead">There are no perfect answers. Be honest and use your own words. Please don’t use AI to write them.</p>{WRITTEN.map(([id,label,hint])=><Writing key={id} label={label} hint={hint} rows={6} value={value[id]} min={RULES.writtenMin} max={RULES.writtenMax} onChange={text=>change({[id]:text})}/>)}</div>;

function Send({data,dealt,go,agree,setAgree}){
 const parts=STEPS.slice(0,-1).map(([id,label],at)=>[label,missing(id,data,dealt),at]),ready=parts.every(([,problem])=>!problem);
 return <div className="mod-fields"><p className="mod-lead">{ready?'Everything is filled in. You can’t change your answers after you send them.':'A few things are still missing.'}</p>
  <ul className="mod-check">{parts.map(([label,problem,at])=><li key={label}>{problem?<XCircle className="bad" aria-hidden="true"/>:<CheckCircle2 aria-hidden="true"/>}<span><b>{label}</b><small>{problem||'Done'}</small></span><button type="button" className="case-button" onClick={()=>go(at)}>{problem?'Finish it':'Look again'}</button></li>)}</ul>
  <label className="support-check"><input type="checkbox" checked={agree} onChange={event=>setAgree(event.target.checked)}/><span>These are my own answers, and I’ll follow the <a href="/guidelines" target="_blank" rel="noopener noreferrer">community guidelines</a></span></label></div>;
}

function Status({info,setInfo,onStart,busy,error}){
 const {application}=info,{status,messages}=application,[body,setBody]=React.useState(''),[leaving,setLeaving]=React.useState(false),[problem,setProblem]=React.useState(''),[working,setWorking]=React.useState(false);
 const run=async(path,values)=>{setWorking(true);setProblem('');try{setInfo(await api(base+path,'POST',values));setBody('');setLeaving(false)}catch(failure){setProblem(failure.message)}finally{setWorking(false)}};
 const [Icon,title,text]=status==='pending'?[Clock3,'We’ve got your application','Someone on the Mooted team will read it. We’ll send you a message on Mooted when there’s news.']:status==='question'?[MessageCircleQuestion,'We have a question','Answer it below and your application goes back in the queue.']:status==='accepted'?[null,'You’re a Verified Moderator','Thanks for helping to keep Mooted a good place to talk. The badge is on your profile.']:[XCircle,'It’s a no for now',info.reapplyAt?`Read the note below. You can apply again from ${day(info.reapplyAt)}.`:info.closed?'Applications are closed right now. You can apply again when we open them.':'You can apply again whenever you’re ready.'];
 return <div className="mod-status"><header>{Icon?<Icon aria-hidden="true" className={status}/>:<img src="/moderator-badge.svg" alt=""/>}<h1>{title}</h1><p>{text}</p><small>Sent <Ago value={application.sentAt}/></small></header>
  {messages.length>0&&<ol className="support-messages">{messages.map(item=><li key={item.id} className={item.kind}><header><b>{item.author}</b><Ago value={item.createdAt}/></header><RichText text={item.body}/></li>)}</ol>}
  {status==='question'&&<form className="support-reply" onSubmit={event=>{event.preventDefault();void run('/reply',{body})}}><Field label="Your answer"><textarea rows={5} maxLength={RULES.messageMax} value={body} onChange={event=>setBody(event.target.value)}/></Field><div className="case-actions"><button className="case-button primary" disabled={working||!body.trim()}>{working?'Sending…':'Send answer'}</button></div></form>}
  {(problem||error)&&!leaving&&<p className="case-error" role="alert">{problem||error}</p>}
  <div className="case-actions">{status==='declined'&&info.mayApply&&<button type="button" className="case-button primary" disabled={busy} onClick={onStart}>Apply again</button>}{['pending','question'].includes(status)&&<button type="button" className="case-button quiet" onClick={()=>setLeaving(true)}>Withdraw application</button>}</div>
  {leaving&&<CaseDialog title="Withdraw your application?" onClose={()=>setLeaving(false)}><p>We’ll stop looking at it. You can apply again, but you’ll start from the beginning.</p>{problem&&<p className="case-error" role="alert">{problem}</p>}<div className="case-actions end"><button type="button" className="case-button" onClick={()=>setLeaving(false)}>Keep it</button><button type="button" className="case-button danger" disabled={working} onClick={()=>run('/withdraw')}>Withdraw</button></div></CaseDialog>}
 </div>;
}
