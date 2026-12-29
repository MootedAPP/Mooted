import {formatNumber} from './numbers.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {Hand,Mic,MicOff,ArrowDown,RadioTower,Headphones,HeadphoneOff,ChevronDown,ChevronRight,ChevronUp,Ellipsis,Maximize,Minimize,PhoneOff,Video,VideoOff,ScreenShare,ScreenShareOff,UserRoundPlus,UserRoundMinus,X,Check,Settings,SquarePen,CircleStop,RefreshCw} from 'lucide-react';
import {openVoiceMemberMenu} from './voice-participant-menu.jsx';
import {VoiceCallOptions} from './voice-call-options.jsx';
import {LIVE_UPDATE_EVENT} from './live-updates.js';
import './stage.css';
const TOPIC_LIMIT=120;
const send=name=>window.dispatchEvent(new Event(name));
const complain=message=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Stage',message,tone:'warning'}}));
async function stageRequest(channelId,path,method,body){
 try{
  const response=await fetch(`/api/stage/${channelId}${path}`,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||'That did not work. Please try again.');
  window.dispatchEvent(new CustomEvent('mooted-stage-changed',{detail:{channelId,state:data}}));return data;
 }catch(error){complain(error.message);return null}
}

// Who is live, on stage, asking to speak or invited. A null channelId means "not a stage".
export function useStage(channelId){
 const empty={live:null,speakers:[],hands:[],invites:[],invited:false,canModerate:false};
 const [state,setState]=React.useState(empty);
 React.useEffect(()=>{
  setState(empty);if(!channelId)return;
  let active=true;
  const refresh=async()=>{try{const response=await fetch(`/api/stage/${channelId}`);if(response.ok){const data=await response.json();if(active)setState({...empty,...data})}}catch{}};
  const changed=event=>{if(String(event.detail.channelId)===String(channelId))setState({...empty,...event.detail.state})};
  void refresh();const timer=setInterval(refresh,4000);
  window.addEventListener(LIVE_UPDATE_EVENT,refresh);window.addEventListener('mooted-stage-changed',changed);
  return()=>{active=false;clearInterval(timer);window.removeEventListener(LIVE_UPDATE_EVENT,refresh);window.removeEventListener('mooted-stage-changed',changed)};
 },[channelId]);
 return {
  active:Boolean(channelId),...state,
  isSpeaker:id=>state.speakers.includes(Number(id)),hasHand:id=>state.hands.includes(Number(id)),isInvited:id=>state.invites.includes(Number(id)),
  goLive:topic=>stageRequest(channelId,'/live','PUT',{topic}),end:()=>stageRequest(channelId,'/live','DELETE'),
  raiseHand:raised=>stageRequest(channelId,'/hand','POST',{raised}),answerInvite:accept=>stageRequest(channelId,'/invite','POST',{accept}),
  setSpeaker:(userId,speaker)=>stageRequest(channelId,'/speakers','POST',{userId,speaker}),
 };
}

// Name the stage and start it, or change the topic while it is live.
function TopicDialog({channelId,live,onClose,inline=false}){
 const [topic,setTopic]=React.useState(live?.topic||''),[busy,setBusy]=React.useState(false),box=React.useRef(null),opener=React.useRef(document.activeElement);
 React.useEffect(()=>{box.current?.querySelector('input')?.focus();const back=opener.current;return()=>back?.focus?.()},[]);
 const submit=async event=>{event.preventDefault();if(busy)return;setBusy(true);const done=await stageRequest(channelId,'/live','PUT',{topic});setBusy(false);if(done)onClose()};
 const keys=event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose()}
  if(event.key!=='Tab')return;
  const all=[...box.current.querySelectorAll('button,input')].filter(item=>!item.disabled),edge=event.shiftKey?all[0]:all.at(-1);
  if(document.activeElement===edge){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus()}
 };
 const dialog=<div className="stage-dialog-layer" onMouseDown={event=>event.target===event.currentTarget&&onClose()} onKeyDown={keys}>
  <form className="stage-dialog" role="dialog" aria-modal="true" aria-label={live?'Edit stage topic':'Go live'} ref={box} onSubmit={submit}>
   <span className="stage-dialog-icon"><RadioTower aria-hidden="true"/></span>
   <h2>{live?'Edit the topic':'Start the stage'}</h2>
   <p>{live?'Everyone on this server can see the topic.':'You go on stage straight away. Everyone else listens until you bring them up.'}</p>
   <label><span>Topic <small>optional</small></span><input value={topic} maxLength={TOPIC_LIMIT} placeholder="What will you talk about?" onChange={event=>setTopic(event.target.value)}/><i aria-hidden="true">{topic.length}/{TOPIC_LIMIT}</i></label>
   <footer><button type="button" onClick={onClose}>Cancel</button><button type="submit" className="go" disabled={busy}>{live?'Save topic':'Go live'}</button></footer>
  </form>
 </div>;
 return inline?dialog:createPortal(dialog,document.body);
}

const nameOf=person=>person.displayName||person.username||'Someone';
const listNames=people=>people.length>2?`${nameOf(people[0])}, ${nameOf(people[1])} and ${people.length-2} more`:people.map(nameOf).join(' and ');

function StageSection({title,count,children}){
 const [open,setOpen]=React.useState(true),id=React.useId();
 return <section className="stage-section"><h2><button type="button" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}><span>{title} <small>{formatNumber(count)}</small></span>{open?<ChevronDown aria-hidden="true"/>:<ChevronRight aria-hidden="true"/>}</button></h2><div id={id} hidden={!open}>{children}</div></section>;
}

// One small menu at a time, closed by Escape, an outside click, or choosing something.
function StageMenu({label,className='',children,onClose}){
 const menu=React.useRef(null);
 React.useEffect(()=>{
  menu.current?.querySelector('button')?.focus();
  const away=event=>{if(!event.target.closest('.stage-menu-host'))onClose()};document.addEventListener('mousedown',away);return()=>document.removeEventListener('mousedown',away);
 },[]);
 const keys=event=>{
  const all=[...menu.current.querySelectorAll('button')],at=all.indexOf(document.activeElement);
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();menu.current.closest('.stage-menu-host')?.querySelector('[aria-haspopup]')?.focus();onClose()}
  else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();all[(at+(event.key==='ArrowDown'?1:-1)+all.length)%all.length]?.focus()}
 };
 return <div className={`stage-menu ${className}`} role="menu" aria-label={label} ref={menu} onKeyDown={keys} onClick={event=>event.target.closest('button')&&onClose()}>{children}</div>;
}

export function StageView({call,stage,participants,me,state,Avatar,videoFor,onWatch,onLeave,onOpenSettings}){
 const root=React.useRef(null),[menu,setMenu]=React.useState(''),[topicOpen,setTopicOpen]=React.useState(false),[options,setOptions]=React.useState(false),[full,setFull]=React.useState(false);
 const ready=state.status==='In voice chat',speaker=stage.isSpeaker(me.id),hand=stage.hasHand(me.id),moderator=stage.canModerate;
 const onStage=participants.filter(person=>stage.isSpeaker(person.id)),listening=participants.filter(person=>!stage.isSpeaker(person.id)).sort((a,b)=>Number(stage.hasHand(b.id))-Number(stage.hasHand(a.id)));
 const asking=listening.filter(person=>stage.hasHand(person.id)),media=Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);
 React.useEffect(()=>{const sync=()=>setFull(document.fullscreenElement===root.current&&Boolean(root.current));document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync)},[]);
 React.useEffect(()=>{if(!options)return;const away=event=>{if(!event.target.closest('.voice-options-wrap,.mooted-select-menu,.mobile-app-sheet'))setOptions(false)},escape=event=>{if(event.key==='Escape')setOptions(false)};document.addEventListener('mousedown',away);window.addEventListener('keydown',escape);return()=>{document.removeEventListener('mousedown',away);window.removeEventListener('keydown',escape)}},[options]);
 // Listeners do not need a microphone, so a blocked one is only worth mentioning on stage.
 const problem=state.error&&(speaker||!/microphone/i.test(state.error))?state.error:'';
 const toggleFull=async()=>{try{if(full)await document.exitFullscreen();else await root.current.requestFullscreen()}catch{complain('Full screen is not available here.')}};
 const leaveFull=async()=>{if(full)try{await document.exitFullscreen()}catch{}};
 const memberMenu=(event,person)=>{void leaveFull();openVoiceMemberMenu(event,person,call.community,call.channel)};
 const personMenu=person=>menu==='person:'+person.peerId&&<StageMenu label={`Options for ${nameOf(person)}`} onClose={()=>setMenu('')}>
  {moderator&&stage.live&&(stage.isSpeaker(person.id)?<button type="button" role="menuitem" onClick={()=>stage.setSpeaker(person.id,false)}><UserRoundMinus/>Move to listening</button>
   :stage.isInvited(person.id)?<button type="button" role="menuitem" onClick={()=>stage.setSpeaker(person.id,false)}><X/>Cancel invitation</button>
   :<button type="button" role="menuitem" onClick={()=>stage.setSpeaker(person.id,true)}><UserRoundPlus/>{stage.hasHand(person.id)?'Bring on stage':'Invite to speak'}</button>)}
  {String(person.id)!==String(me.id)&&<button type="button" role="menuitem" onClick={event=>memberMenu(event,person)}><Settings/>Volume and more</button>}
 </StageMenu>;
 const face=person=>{
  const self=String(person.id)===String(me.id),choices=moderator&&Boolean(stage.live)||!self,talking=person.speaking&&!person.muted&&!person.deafened,asked=stage.hasHand(person.id);
  return <><button type="button" className={`stage-face${talking?' speaking':''}`} disabled={!choices} aria-haspopup={choices?'menu':undefined} aria-expanded={choices?menu==='person:'+person.peerId:undefined} aria-label={`${nameOf(person)}${asked?', hand raised':''}${person.muted&&stage.isSpeaker(person.id)?', muted':''}`} onClick={()=>setMenu(current=>current==='person:'+person.peerId?'':'person:'+person.peerId)}>
    <Avatar user={person} className="stage-face-avatar"/>{asked?<i className="hand" title="Hand raised"><Hand/></i>:stage.isInvited(person.id)?<i title="Invited to speak"><UserRoundPlus/></i>:stage.isSpeaker(person.id)&&(person.muted||person.deafened)?<i className="muted" title={person.deafened?'Deafened':'Muted'}>{person.deafened?<HeadphoneOff/>:<MicOff/>}</i>:null}
   </button><b title={nameOf(person)}>{nameOf(person)}</b></>;
 };
 const control=(label,Icon,{off=false,active=false,...props})=><button type="button" className={`stage-control${off?' off':''}${active?' on':''}`} aria-label={label} title={label} {...props}><Icon aria-hidden="true"/></button>;
 return <section ref={root} className={`voice-channel-view is-stage stage-page${stage.live?' live':''}`} data-call-status={state.status}>
  <header><b><RadioTower aria-hidden="true"/><span>{call.channel.name}</span></b>{stage.live&&<><em className="stage-live-tag">LIVE</em>{stage.live.topic&&<p title={stage.live.topic}>{stage.live.topic}</p>}</>}<span className="stage-gap"/>
   <div className="stage-menu-host"><button type="button" aria-label="Stage options" title="Stage options" aria-haspopup="menu" aria-expanded={menu==='header'} onClick={()=>setMenu(current=>current==='header'?'':'header')}><Ellipsis/></button>
    {menu==='header'&&<StageMenu label="Stage options" className="below" onClose={()=>setMenu('')}>
     <button type="button" role="menuitem" onClick={()=>{void leaveFull();onOpenSettings()}}><Settings/>Voice and video settings</button>
    </StageMenu>}</div>
  </header>
  <main>

   <div className="stage-scroll">
    <StageSection title="On stage" count={onStage.length}>
     {onStage.length?<ul className="stage-people speakers">{onStage.map(person=>{
      const stream=videoFor(person,person.sharingScreen),self=person.peerId===participants[0]?.peerId;
      return <li key={person.peerId} className={`stage-menu-host${stream?' has-video':''}${person.sharingScreen?' sharing':''}`} onContextMenu={event=>memberMenu(event,person)}>
       {stream&&<div className="stage-video"><video autoPlay playsInline muted style={{transform:self&&state.mirrorCamera&&!person.sharingScreen?'scaleX(-1)':'none'}} ref={element=>{if(element&&element.srcObject!==stream)element.srcObject=stream}}/>{person.sharingScreen&&<button type="button" onClick={()=>{void leaveFull();onWatch(person,stream)}}><Maximize/>Watch full screen</button>}</div>}
       {face(person)}{personMenu(person)}</li>})}</ul>
      :<p className="stage-wait">{stage.live?'Nobody is on stage right now.':'Waiting for the stage to start.'}</p>}
    </StageSection>
    <StageSection title="Listening" count={listening.length}>
     {listening.length?<ul className="stage-people">{listening.map(person=><li key={person.peerId} className="stage-menu-host" onContextMenu={event=>memberMenu(event,person)}>{face(person)}{personMenu(person)}</li>)}</ul>:<p className="stage-wait small">Nobody is listening yet.</p>}
    </StageSection>
   </div>
   <div className="stage-dock">
    {problem&&<p className="stage-error" role="alert">{problem}</p>}
    {state.status==='Disconnected'?<button type="button" className="stage-card" onClick={state.reconnect}><span className="warn"><RefreshCw/></span><span><b>Disconnected</b><small>Select to join again.</small></span><ChevronRight/></button>
     :stage.invited&&!speaker?<div className="stage-card" role="alert"><span><Mic/></span><span><b>You are invited to speak</b><small>You go on stage as soon as you accept.</small></span><button type="button" aria-label="Not now" title="Not now" onClick={()=>stage.answerInvite(false)}><X/></button><button type="button" className="go" onClick={()=>stage.answerInvite(true)}>Join the stage</button></div>
     :moderator&&!stage.live?<button type="button" className="stage-card" disabled={!ready} onClick={()=>setTopicOpen(true)}><span><RadioTower/></span><span><b>Go live</b><small>{ready?'Everyone can listen once it is live.':'Joining the stage…'}</small></span><ChevronRight/></button>
     :moderator&&asking.length>0?<div className="stage-requests" aria-label="People asking to speak"><header><Hand/><b>{asking.length===1?'1 person wants to speak':`${asking.length} people want to speak`}</b></header><ul>{asking.map(person=><li key={person.peerId}><Avatar user={person} className="stage-request-avatar"/><b>{nameOf(person)}</b><button type="button" aria-label={`Dismiss ${nameOf(person)}`} title="Dismiss" onClick={()=>stage.setSpeaker(person.id,false)}><X/></button><button type="button" className="go" aria-label={`Bring ${nameOf(person)} on stage`} title="Bring on stage" onClick={()=>stage.setSpeaker(person.id,true)}><Check/></button></li>)}</ul></div>
     :hand?<p className="stage-hint"><Hand/>Your hand is up. A moderator can bring you on stage.</p>:null}
    <div className="stage-controls" role="group" aria-label="Stage controls">
     {speaker&&control(state.muted?'Unmute microphone':'Mute microphone',state.muted?MicOff:Mic,{off:state.muted,disabled:!ready||!media,'aria-pressed':Boolean(state.muted),onClick:()=>send('mooted-voice-mute')})}
     <div className="voice-options-wrap">{control(state.deafened?'Turn sound on':'Turn sound off',state.deafened?HeadphoneOff:Headphones,{off:state.deafened,disabled:!ready,'aria-pressed':Boolean(state.deafened),onClick:()=>send('mooted-voice-deafen')})}
      <button type="button" className="stage-control-more" aria-label="Sound and device options" title="Sound and device options" aria-expanded={options} onClick={()=>setOptions(value=>!value)}>{options?<ChevronUp/>:<ChevronDown/>}</button>
      {options&&<VoiceCallOptions state={state} portalTarget={full?root.current:undefined} onOpenSettings={()=>{void leaveFull();onOpenSettings()}} onClose={()=>setOptions(false)}/>}</div>
     {speaker?<>
      {control(state.cameraOn?'Turn camera off':'Turn camera on',state.cameraOn?Video:VideoOff,{active:state.cameraOn,disabled:!ready||!media,'aria-pressed':Boolean(state.cameraOn),onClick:()=>send('mooted-voice-camera')})}
      {control(state.sharingScreen?'Stop sharing your screen':'Share your screen',state.sharingScreen?ScreenShareOff:ScreenShare,{active:state.sharingScreen,disabled:!ready||!state.sharingScreen&&!globalThis.navigator?.mediaDevices?.getDisplayMedia,'aria-pressed':Boolean(state.sharingScreen),onClick:()=>send('mooted-voice-screen')})}
      {control('Move to listening',ArrowDown,{disabled:!ready,onClick:()=>stage.setSpeaker(me.id,false)})}</>
      :<>{moderator&&control(stage.live?'Go on stage':'Go live first to go on stage',UserRoundPlus,{disabled:!ready||!stage.live,onClick:()=>stage.setSpeaker(me.id,true)})}
      {control(!stage.live?'You can raise your hand once it is live':hand?'Lower your hand':'Raise your hand',Hand,{active:hand,disabled:!ready||!stage.live,'aria-pressed':hand,onClick:()=>stage.raiseHand(!hand)})}</>}
     {moderator&&stage.live&&<div className="stage-menu-host">{control('More',Ellipsis,{'aria-haspopup':'menu','aria-expanded':menu==='more',onClick:()=>setMenu(current=>current==='more'?'':'more')})}
      {menu==='more'&&<StageMenu label="Stage tools" className="above" onClose={()=>setMenu('')}>
       <button type="button" role="menuitem" onClick={()=>setTopicOpen(true)}><SquarePen/>Edit the topic</button>
       <button type="button" role="menuitem" className="danger" onClick={()=>stage.end()}><CircleStop/>End the stage</button>
      </StageMenu>}</div>}
     <button type="button" className="stage-control leave" aria-label="Leave the stage" title="Leave the stage" onClick={onLeave}><PhoneOff aria-hidden="true"/></button>
    </div>
   </div>
   {document.fullscreenEnabled&&<button type="button" className="stage-full" aria-label={full?'Exit full screen':'Full screen'} title={full?'Exit full screen':'Full screen'} onClick={toggleFull}>{full?<Minimize/>:<Maximize/>}</button>}
  </main>
  {topicOpen&&<TopicDialog channelId={call.channel.id} live={stage.live} inline={full} onClose={()=>setTopicOpen(false)}/>}
 </section>;
}

// Shown under an activity that is running on a stage, where the page above is replaced by the activity.
export function StageBar({stage,me}){
 const speaker=stage.isSpeaker(me.id),hand=stage.hasHand(me.id);
 return <div className="stage-bar"><span><RadioTower aria-hidden="true"/>{speaker?'You are on stage':'You are listening'}</span>
  {speaker?<button type="button" onClick={()=>stage.setSpeaker(me.id,false)}>Move to listening</button>
   :stage.live&&(stage.canModerate?<button type="button" onClick={()=>stage.setSpeaker(me.id,true)}>Go on stage</button>
   :stage.invited?<button type="button" onClick={()=>stage.answerInvite(true)}>Join the stage</button>
   :<button type="button" aria-pressed={hand} onClick={()=>stage.raiseHand(!hand)}>{hand?'Lower your hand':'Raise your hand'}</button>)}
 </div>;
}

const splitPeople=channel=>{const speakers=new Set(channel.stageState?.speakers||[]),people=channel.voiceParticipants||[];return {onStage:people.filter(person=>speakers.has(Number(person.id))),listening:people.filter(person=>!speakers.has(Number(person.id)))}};

// Line under a stage's name in the channel list.
export function StageRowStatus({channel}){
 if(!channel.stage||!channel.stageState?.live&&!channel.voiceParticipants?.length)return null;
 return <small className="stage-row-status">{channel.stageState?.live?channel.stageState.live.topic||'Live now':'Waiting for the stage to start'}</small>;
}
// The people below a stage: everyone on stage by name, everyone else as a number.
export function StageRowPeople({channel,participants,community,Avatar}){
 const {onStage,listening}=splitPeople({...channel,voiceParticipants:participants});
 return <div className="stage-row-people">
  {onStage.map(person=><button type="button" key={person.peerId} onClick={event=>openVoiceMemberMenu(event,person,community,channel)} onContextMenu={event=>openVoiceMemberMenu(event,person,community,channel)}><Avatar user={person} className={`stage-row-avatar${person.speaking&&!person.muted?' speaking':''}`}/><span>{nameOf(person)}</span>{person.muted&&<MicOff/>}</button>)}
  {listening.length>0&&<p><Headphones aria-hidden="true"/>{listening.length} listening</p>}
 </div>;
}

// Card at the top of the channel list for a stage you are in, or one that is live.
export function StageSidebarCard({channels,connectedId,onOpen}){
 const [hidden,setHidden]=React.useState({}),[topicFor,setTopicFor]=React.useState(null);
 const stages=channels.filter(channel=>channel.stage),channel=stages.find(item=>String(item.id)===String(connectedId))||stages.find(item=>item.stageState?.live);
 if(!channel)return null;
 const live=channel.stageState?.live,key=`${channel.id}:${live?.startedAt||'waiting'}`,connected=String(channel.id)===String(connectedId);
 if(hidden[key])return null;
 const {onStage,listening}=splitPeople(channel),mayStart=['muteMembers','moveMembers','manageChannels'].some(name=>channel.permissions?.[name]||channel.permissions?.administrator);
 return <aside className="stage-side-card" aria-label={`Stage: ${channel.name}`}>
  <header><i className={live?'live':''} aria-hidden="true"/><b title={live?.topic||undefined}>{live?.topic||(live?'Live now':'No topic yet')}</b><button type="button" aria-label="Hide this card" title="Hide" onClick={()=>setHidden(current=>({...current,[key]:true}))}><X/></button></header>
  <p><RadioTower aria-hidden="true"/><span>{channel.name}</span><s aria-hidden="true">•</s><Headphones aria-hidden="true"/>{listening.length} listening</p>
  <p><Mic aria-hidden="true"/><span>{onStage.length?`${listNames(onStage)} ${onStage.length===1?'is':'are'} on stage`:'Nobody is on stage'}</span></p>
  {!connected?<button type="button" className="go" onClick={()=>onOpen(channel.id)}>Listen in</button>:!live&&mayStart?<button type="button" className="go" onClick={()=>setTopicFor(channel.id)}>Go live</button>:null}
  {topicFor===channel.id&&<TopicDialog channelId={channel.id} live={live} onClose={()=>setTopicFor(null)}/>}
 </aside>;
}
