import {formatNumber} from './numbers.js';
// Polls: the "Create a poll" dialog and the poll card shown in place of a message's text.
import React from 'react';
import {createPortal} from 'react-dom';
import {X,Trash2,Plus,Smile,Check,BarChart3,Trophy,EyeOff} from 'lucide-react';
import './poll.css';
import {noticeTime} from './pin-message.jsx';
import {AvatarImage} from './animated-media.jsx';
import {Twemoji} from './twemoji.jsx';

export const POLL_DURATION_OPTIONS=[[1,'1 hour'],[4,'4 hours'],[8,'8 hours'],[24,'1 day'],[72,'3 days'],[168,'1 week'],[336,'2 weeks']];
const QUESTION_MAX=300,ANSWER_MAX=55,MAX_ANSWERS=10;
const plural=(n,word)=>`${formatNumber(n)} ${word}${n===1?'':'s'}`;

export const PollMenuIcon=BarChart3;

// Escape closes only the top dialog, and focus returns to where it was.
function useDialog(onClose){
 const close=React.useRef(onClose);close.current=onClose;
 React.useEffect(()=>{
  const before=document.activeElement,key=event=>{if(event.key==='Escape'){event.stopPropagation();close.current()}};
  window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('keydown',key,true);before?.focus?.({preventScroll:true})};
 },[]);
}

function Toggle({checked,onChange,label,hint}){
 return <button type="button" role="switch" aria-checked={checked} className={`poll-toggle${checked?' on':''}`} onClick={()=>onChange(!checked)}><span><b>{label}</b><small>{hint}</small></span><i aria-hidden="true"/></button>;
}

// Closing the dialog keeps what was typed, per channel, until the poll is posted or cancelled.
const drafts=new Map();
let nextKey=0;
const blank=(text='')=>({key:++nextKey,text,emoji:''});

export function CreatePollDialog({channelId,channelName,EmojiPicker,onClose,onPosted}){
 const saved=drafts.get(channelId);
 const [question,setQuestion]=React.useState(saved?.question||''),[answers,setAnswers]=React.useState(()=>saved?.answers||[blank(),blank()]);
 const [duration,setDuration]=React.useState(saved?.duration||24),[allowMultiple,setAllowMultiple]=React.useState(Boolean(saved?.allowMultiple)),[anonymous,setAnonymous]=React.useState(Boolean(saved?.anonymous));
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[picking,setPicking]=React.useState(null);
 const inputs=React.useRef(new Map()),focusNext=React.useRef(null);
 React.useEffect(()=>{drafts.set(channelId,{question,answers,duration,allowMultiple,anonymous})},[channelId,question,answers,duration,allowMultiple,anonymous]);
 React.useEffect(()=>{if(focusNext.current===null)return;inputs.current.get(focusNext.current)?.focus();focusNext.current=null},[answers]);
 const cancel=()=>{drafts.delete(channelId);onClose()};
 useDialog(()=>{if(picking!==null)setPicking(null);else onClose()});
 const filled=answers.filter(answer=>answer.text.trim()),names=filled.map(answer=>answer.text.trim().toLowerCase());
 const repeated=new Set(names.filter((name,index)=>names.indexOf(name)!==index));
 const missing=!question.trim()?'Write a question to get started.':filled.length<2?'Add at least two answers.':repeated.size?'Two answers are the same.':'';
 const ends=new Date(Date.now()+duration*3600000).toLocaleString(undefined,{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
 const update=(key,patch)=>setAnswers(list=>list.map(answer=>answer.key===key?{...answer,...patch}:answer));
 const add=()=>{if(answers.length>=MAX_ANSWERS)return;const answer=blank();focusNext.current=answer.key;setAnswers([...answers,answer])};
 const remove=index=>{if(answers.length<=2)return;focusNext.current=answers[index?index-1:1].key;setAnswers(answers.filter((_,i)=>i!==index))};
 const answerKey=(event,index)=>{
  if(event.nativeEvent.isComposing)return;
  if(event.key==='Enter'&&!event.ctrlKey&&!event.metaKey){event.preventDefault();const next=answers[index+1];if(next)inputs.current.get(next.key)?.focus();else if(answers[index].text.trim())add()}
  else if(event.key==='Backspace'&&!answers[index].text&&!answers[index].emoji&&answers.length>2){event.preventDefault();remove(index)}
 };
 // Pasting a list fills one answer per line.
 const pasteAnswers=(event,index)=>{
  const lines=event.clipboardData.getData('text').split(/\r?\n/).map(line=>line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/,'').trim()).filter(Boolean);
  if(lines.length<2)return;event.preventDefault();
  setAnswers(list=>{const next=[...list];lines.forEach((line,offset)=>{const at=index+offset,text=line.slice(0,ANSWER_MAX);if(at>=MAX_ANSWERS)return;if(offset&&next[at]?.text.trim())next.splice(at,0,blank(text));else next[at]=next[at]?{...next[at],text}:blank(text)});
   // Never push out something already typed.
   return next.filter(answer=>answer.text.trim()).length>MAX_ANSWERS?list:next.slice(0,Math.max(MAX_ANSWERS,2))});
 };
 const post=async()=>{
  if(missing||busy)return;setBusy(true);setError('');
  try{
   const response=await fetch(`/api/channels/${channelId}/polls`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:question.trim(),answers:filled.map(answer=>({text:answer.text.trim(),emoji:answer.emoji})),durationHours:duration,allowMultiple,anonymous})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||'Could not post the poll.');
   onPosted?.(data);cancel();
  }catch(err){setError(err.message);setBusy(false)}
 };
 return createPortal(<div className="poll-dialog-backdrop" onPointerDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <div className="poll-dialog" role="dialog" aria-modal="true" aria-labelledby="poll-dialog-title" onKeyDown={event=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();post()}}}>
   <header><div><h2 id="poll-dialog-title">Create a poll</h2>{channelName&&<small>in #{channelName}</small>}</div><button type="button" className="poll-close" aria-label="Close" onClick={onClose}><X/></button></header>
   <div className="poll-dialog-body">
    <div className="poll-field-head"><label htmlFor="poll-question">Question</label>{question.length>QUESTION_MAX-60&&<small>{QUESTION_MAX-question.length} left</small>}</div>
    <textarea id="poll-question" className="poll-input" rows={1} autoFocus maxLength={QUESTION_MAX} placeholder="What do you want to ask?" value={question} onChange={event=>setQuestion(event.target.value.replace(/\n/g,' '))} onKeyDown={event=>{if(event.key==='Enter'&&!event.ctrlKey&&!event.metaKey&&!event.nativeEvent.isComposing){event.preventDefault();inputs.current.get(answers[0].key)?.focus()}}}/>
    <div className="poll-field-head"><span>Answers</span><small>{answers.length} of {MAX_ANSWERS}</small></div>
    <div className="poll-answer-list">
     {answers.map((answer,index)=><div className={`poll-input poll-answer-input${repeated.has(answer.text.trim().toLowerCase())?' repeated':''}`} key={answer.key}>
      <button type="button" className="poll-answer-emoji" aria-label={answer.emoji?`Change emoji for answer ${index+1}`:`Add an emoji to answer ${index+1}`} aria-expanded={picking===answer.key} onClick={()=>setPicking(picking===answer.key?null:answer.key)}>{answer.emoji?<Twemoji>{answer.emoji}</Twemoji>:<Smile/>}</button>
      <input ref={node=>{if(node)inputs.current.set(answer.key,node);else inputs.current.delete(answer.key)}} maxLength={ANSWER_MAX} placeholder={`Answer ${index+1}`} aria-label={`Answer ${index+1}`} value={answer.text} onChange={event=>update(answer.key,{text:event.target.value})} onKeyDown={event=>answerKey(event,index)} onPaste={event=>pasteAnswers(event,index)}/>
      {answer.text.length>ANSWER_MAX-15&&<small>{ANSWER_MAX-answer.text.length}</small>}
      {answers.length>2&&<button type="button" className="poll-remove-answer" aria-label={`Remove answer ${index+1}`} onClick={()=>remove(index)}><X/></button>}
     </div>)}
     {answers.length<MAX_ANSWERS&&<button type="button" className="poll-add-answer" onClick={add}><Plus/>Add an answer</button>}
    </div>
    <div className="poll-field-head"><span id="poll-duration">How long should it run?</span></div>
    <div className="poll-durations" role="radiogroup" aria-labelledby="poll-duration">{POLL_DURATION_OPTIONS.map(([hours,label])=><button type="button" role="radio" aria-checked={duration===hours} key={hours} onClick={()=>setDuration(hours)}>{label}</button>)}</div>
    <p className="poll-ends">Ends {ends}</p>
    <div className="poll-toggles">
     <Toggle checked={allowMultiple} onChange={setAllowMultiple} label="Allow multiple answers" hint="People can pick more than one."/>
     <Toggle checked={anonymous} onChange={setAnonymous} label="Anonymous voting" hint="Nobody can see who voted for what."/>
    </div>
   </div>
   <footer>{error?<p className="poll-error" role="alert">{error}</p>:<p>{missing}</p>}<button type="button" className="poll-button" onClick={cancel}>Cancel</button><button type="button" className="poll-button primary" disabled={Boolean(missing)||busy} onClick={post}>{busy?'Posting…':'Post poll'}</button></footer>
  </div>
  {picking!==null&&EmojiPicker&&<div className="poll-emoji-layer" onPointerDown={event=>{if(event.target===event.currentTarget)setPicking(null)}}><div>
   {answers.find(answer=>answer.key===picking)?.emoji&&<button type="button" className="poll-button" onClick={()=>{update(picking,{emoji:''});setPicking(null)}}>Remove emoji</button>}
   <EmojiPicker emojiOnly className="poll-emoji-picker" onClose={()=>setPicking(null)} onPick={emoji=>{update(picking,{emoji});setPicking(null);inputs.current.get(picking)?.focus()}}/>
  </div></div>}
 </div>,document.body);
}

// Everyone who voted, one answer at a time.
function VotersDialog({messageId,poll,onClose}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),[tab,setTab]=React.useState(()=>{const most=Math.max(...poll.answers.map(answer=>answer.votes));return poll.answers.findIndex(answer=>answer.votes===most)});
 useDialog(onClose);
 React.useEffect(()=>{let live=true;fetch(`/api/polls/${messageId}/votes`).then(async response=>{const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(body.error||'Could not load the votes.');if(live){setData(body.answers);setError('')}}).catch(err=>{if(live)setError(err.message)});return()=>{live=false}},[messageId,poll]);
 const people=data?.[tab]?.voters||[],hidden=(data?.[tab]?.votes||0)-people.length;
 return createPortal(<div className="poll-dialog-backdrop" onClick={event=>event.stopPropagation()} onPointerDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <div className="poll-dialog poll-voters" role="dialog" aria-modal="true" aria-labelledby="poll-voters-title">
   <header><div><h2 id="poll-voters-title">Votes</h2><small>{poll.question}</small></div><button type="button" className="poll-close" aria-label="Close" autoFocus onClick={onClose}><X/></button></header>
   <div className="poll-voter-tabs" role="tablist">{poll.answers.map((answer,index)=><button type="button" role="tab" aria-selected={tab===index} key={index} onClick={()=>setTab(index)}><span>{answer.emoji&&<Twemoji>{answer.emoji}</Twemoji>}{answer.text}</span><b>{formatNumber(answer.votes)}</b></button>)}</div>
   <div className="poll-voter-list" role="tabpanel">
    {error?<p className="poll-error" role="alert">{error}</p>:!data?<p>Loading…</p>:people.length?people.map(person=><div key={person.id}><AvatarImage src={person.avatarUrl||'/mooted-profile-logo.png'} alt=""/><span>{person.displayName}</span></div>):<p>Nobody has picked this yet.</p>}
    {hidden>0&&data&&<p>and {hidden} more</p>}
   </div>
  </div>
 </div>,document.body);
}

const timeLeft=expiresAt=>{
 const ms=Date.parse(expiresAt)-Date.now();if(ms<=0)return 'Poll ended';
 if(ms<60000)return 'Less than a minute left';
 const minutes=Math.ceil(ms/60000);if(minutes<60)return `${plural(minutes,'minute')} left`;
 const hours=Math.round(minutes/60);if(hours<48)return `${plural(hours,'hour')} left`;
 return `${plural(Math.round(hours/24),'day')} left`;
};
// The poll as it will look once the server accepts these votes.
const withVotes=(poll,answers)=>({...poll,myVotes:answers,totalVoters:poll.totalVoters+(answers.length?1:0)-(poll.myVotes.length?1:0),answers:poll.answers.map((answer,index)=>({...answer,votes:answer.votes+(answers.includes(index)?1:0)-(poll.myVotes.includes(index)?1:0)}))});

// One answer: a click votes, another click moves the vote. Several answers: tick them, then Vote.
export function PollCard({messageId,poll:initial,canEnd,onChanged}){
 const [poll,setPoll]=React.useState(initial),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[,tick]=React.useState(0);
 const [selected,setSelected]=React.useState([]),[peek,setPeek]=React.useState(false),[editing,setEditing]=React.useState(false),[ending,setEnding]=React.useState(false),[voters,setVoters]=React.useState(false);
 const pending=React.useRef(false);
 React.useEffect(()=>{if(!pending.current)setPoll(initial)},[initial]);
 const remaining=Date.parse(poll.expiresAt)-Date.now(),ended=poll.ended||remaining<=0;
 React.useEffect(()=>{if(ended)return;const timer=setTimeout(()=>tick(n=>n+1),Math.min(30000,Math.max(250,remaining+50)));return()=>clearTimeout(timer)});
 const multiple=poll.allowMultiple,voted=poll.myVotes.length>0,showResults=ended||(voted&&!editing)||peek;
 const canPick=!ended&&(!multiple||!showResults);
 const leader=Math.max(0,...poll.answers.map(answer=>answer.votes)),leaders=poll.answers.filter(answer=>answer.votes===leader).length;
 const call=async(url,init,guess)=>{
  if(pending.current)return;pending.current=true;const before=poll;setBusy(true);setError('');if(guess)setPoll(guess);
  try{const response=await fetch(url,{headers:{'Content-Type':'application/json'},...init});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Something went wrong.');setPoll(data.poll);pending.current=false;onChanged?.()}
  catch(err){setPoll(before);setError(err.message)}finally{pending.current=false;setBusy(false)}
 };
 const vote=answers=>{if(pending.current)return;setSelected([]);setEditing(false);setPeek(false);call(`/api/polls/${messageId}/votes`,{method:'PUT',body:JSON.stringify({answers})},withVotes(poll,answers))};
 const choose=index=>{
  if(!canPick)return;
  if(multiple)setSelected(list=>list.includes(index)?list.filter(i=>i!==index):[...list,index]);
  else vote(poll.myVotes.includes(index)?[]:[index]);
 };
 const hint=ended?(leader===0?'Ended with no votes':leaders>1?'Final results: a tie':'Final results'):multiple?'Pick as many as you like':voted?'Pick another answer to change your vote':'Pick one answer';
 const total=poll.totalVoters;
 return <div className={`poll-card${ended?' ended':''}${showResults?' results':''}`} onClick={event=>event.stopPropagation()}>
  <b className="poll-question">{poll.question}</b>
  <div className="poll-hint"><span>{hint}</span>{poll.anonymous&&<span><EyeOff aria-hidden="true"/>Anonymous</span>}</div>
  <div className="poll-options" role={multiple?'group':'radiogroup'} aria-label={poll.question}>
   {poll.answers.map((answer,index)=>{const mine=poll.myVotes.includes(index),on=multiple&&!showResults?selected.includes(index):mine,percent=total?Math.round(answer.votes/total*100):0,won=ended&&leader>0&&answer.votes===leader;
    return <button type="button" key={index} role={multiple?'checkbox':'radio'} aria-checked={on} aria-disabled={!canPick||busy} tabIndex={canPick?0:-1}
     aria-label={showResults?`${answer.text}, ${percent}%, ${plural(answer.votes,'vote')}`:undefined}
     className={`poll-option${on?' on':''}${won?' winner':''}${canPick?' can-pick':''}`} onClick={()=>choose(index)}>
     <span className="poll-option-bar" style={{transform:`scaleX(${showResults?percent/100:0})`}} aria-hidden="true"/>
     {won?<Trophy className="poll-option-trophy" aria-hidden="true"/>:<span className={`poll-option-mark${multiple?' box':''}${canPick||on?'':' ghost'}`} aria-hidden="true"><Check/></span>}
     <span className="poll-option-label">{answer.emoji&&<Twemoji>{answer.emoji}</Twemoji>}<span>{answer.text}</span></span>
     {showResults&&<span className="poll-option-result">{answer.voters?.length>0&&<span className="poll-faces" aria-hidden="true">{answer.voters.map(person=><AvatarImage key={person.id} src={person.avatarUrl||'/mooted-profile-logo.png'} alt=""/>)}</span>}<b>{percent}%</b></span>}
    </button>})}
  </div>
  {error&&<p className="poll-error" role="alert">{error}</p>}
  <footer className="poll-footer">
   {ending&&!ended?<><span>End this poll for everyone?</span><button type="button" className="poll-button" autoFocus onClick={()=>setEnding(false)}>Keep it open</button><button type="button" className="poll-button danger" disabled={busy} onClick={()=>{setEnding(false);call(`/api/polls/${messageId}/end`,{method:'POST'})}}>End poll</button></>
   :<><span>{!poll.anonymous&&total>0?<button type="button" className="poll-text" onClick={()=>setVoters(true)}>{plural(total,'vote')}</button>:plural(total,'vote')}<i aria-hidden="true">•</i><time dateTime={poll.expiresAt} title={new Date(poll.expiresAt).toLocaleString()}>{ended?'Poll ended':timeLeft(poll.expiresAt)}</time></span>
    {canEnd&&!ended&&!editing&&<button type="button" className="poll-text" onClick={()=>setEnding(true)}>End poll</button>}
    {!ended&&!voted&&<button type="button" className="poll-text" onClick={()=>setPeek(value=>!value)}>{peek?'Hide results':'Show results'}</button>}
    {multiple&&!ended&&voted&&!editing&&<button type="button" className="poll-button" onClick={()=>{setSelected(poll.myVotes);setEditing(true)}}>Change vote</button>}
    {editing&&!ended&&<button type="button" className="poll-text" onClick={()=>{setEditing(false);setSelected([])}}>Cancel</button>}
    {multiple&&canPick&&<button type="button" className="poll-button primary" disabled={busy||(!selected.length&&!editing)} onClick={()=>vote(selected)}>{editing?(selected.length?'Save':'Remove vote'):'Vote'}</button>}</>}
  </footer>
  {voters&&<VotersDialog messageId={messageId} poll={poll} onClose={()=>setVoters(false)}/>}
 </div>;
}

// One line in the same style as the pin notice: "<name>'s poll <question> has closed. <answer> won with 75%. See the results."
export function PollClosedNotice({message,id,time,onJump,onDelete}){
 const system=message.system||{},winner=system.winner,open=()=>onJump?.(system.pollId);
 return <article id={id} className="poll-closed-notice">
  <BarChart3 className="poll-closed-icon" aria-hidden="true"/>
  <div><b>{message.displayName||message.username||'Someone'}</b>'s poll <button type="button" onClick={open}>{system.question}</button> has closed. {winner?<><b>{winner.emoji&&<><Twemoji>{winner.emoji}</Twemoji> </>}{winner.text}</b> won with {winner.percent}%.</>:system.tie?'It was a tie.':'Nobody voted.'} See <button type="button" onClick={open}>the results</button>.<time>{noticeTime(message.createdAt,time)}</time></div>
  {onDelete&&<button type="button" className="poll-closed-delete" aria-label="Delete notice" title="Delete message" onClick={onDelete}><Trash2/></button>}
 </article>;
}
