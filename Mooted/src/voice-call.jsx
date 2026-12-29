// The page for a voice call: everyone in tiles, one tile (or a game) enlarged, and the call buttons, which never go away.
import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,ChevronDown,ChevronUp,Ellipsis,Gamepad2,HeadphoneOff,Headphones,LogOut,Maximize,Maximize2,Mic,MicOff,Minimize,Minimize2,PhoneOff,RadioTower,RefreshCw,RotateCcw,ScreenShare,ScreenShareOff,Square,TriangleAlert,Users,Video,VideoOff,Volume2,X} from 'lucide-react';
import {ActivityPicker,ActivityStage} from './lazy-parts.jsx';
import {VoiceActivityShelf,activityLabel} from './activities/VoiceActivityShelf.jsx';
import {recentActivities,useVoiceActivities} from './voice-activity.js';
import {VoiceCallOptions} from './voice-call-options.jsx';
import {openVoiceMemberMenu} from './voice-participant-menu.jsx';
import {StageBar,StageView,useStage} from './stage.jsx';
import {bestTiles,callTiles} from './voice-tiles.js';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import './voice-bar.css';
import './voice-call.css';

const send=event=>window.dispatchEvent(new Event(event));
const toast=(title,message)=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title,message,tone:'warning'}}));
const failed=title=>error=>toast(title,error.message);
const connected=state=>state.status==='In voice chat';

// One MediaStream per track: a new one on every render would make the video reload and flash black.
const trackStreams=new WeakMap();
function streamOf(track){
 if(!track)return null;
 if(!trackStreams.has(track))trackStreams.set(track,new MediaStream([track]));
 return trackStreams.get(track);
}
function LiveVideo({stream,mirrored}){
 const ref=React.useRef(null);
 React.useEffect(()=>{if(ref.current&&ref.current.srcObject!==stream)ref.current.srcObject=stream},[stream]);
 return <video ref={ref} autoPlay playsInline muted style={mirrored?{transform:'scaleX(-1)'}:undefined}/>;
}

function Tile({tile,focused,Avatar,mirrored,onFocus,onMenu,onKick}){
 const {person,kind}=tile,stream=streamOf(tile.track),screen=kind==='screen',Quiet=person.deafened?HeadphoneOff:person.muted?MicOff:null;
 const speaking=!screen&&person.speaking&&!person.muted&&!person.deafened,name=screen?`${person.displayName}’s screen`:person.displayName;
 const enlarge=focused?'Back to everyone':`Enlarge ${name}`;
 return <article className={`vc-tile${speaking?' speaking':''}${stream?' has-video':''}${screen?' screen':''}`} style={/^#(?!6c63ff)[0-9a-f]{6}$/i.test(person.accentColor||'')?{'--who':person.accentColor}:undefined} onContextMenu={onMenu}>
  {stream?<LiveVideo stream={stream} mirrored={mirrored&&!screen}/>:screen?<span className="vc-tile-wait"><ScreenShare/>Loading screen…</span>:<Avatar user={person} className="vc-avatar"/>}
  <button type="button" className="vc-tile-open" aria-label={enlarge} title={enlarge} onClick={onFocus}/>
  <b className="vc-name">{screen?<ScreenShare/>:Quiet&&<Quiet className="off" aria-label={person.deafened?'Sound off':'Muted'}/>}<span translate="no">{name}</span></b>
  <span className="vc-tile-tools">
   <button type="button" aria-label={enlarge} title={enlarge} onClick={onFocus}>{focused?<Minimize2/>:<Maximize2/>}</button>
   <button type="button" aria-label={`Options for ${person.displayName}`} title="Options" onClick={onMenu}><Ellipsis/></button>
   {onKick&&<button type="button" className="danger" aria-label={`Disconnect ${person.displayName}`} title="Disconnect" onClick={onKick}><PhoneOff/></button>}
  </span>
 </article>;
}

// Everyone at once: tiles are as big as they can be with nobody cut off.
function TileGrid({count,children}){
 const ref=React.useRef(null),[size,setSize]=React.useState(null);
 React.useLayoutEffect(()=>{
  const node=ref.current,fit=()=>setSize(bestTiles(count,node.clientWidth,node.clientHeight));
  const watch=new ResizeObserver(fit);fit();watch.observe(node);return()=>watch.disconnect();
 },[count]);
 return <div className="vc-grid" ref={ref} style={size?{'--tile-w':`${size.width}px`,'--tile-h':`${size.height}px`,'--tile-gap':`${size.gap}px`}:undefined}><div>{children}</div></div>;
}

// Leave and End ask first only when it would cost somebody a game.
function AskButton({question,className='',children,onConfirm}){
 const [open,setOpen]=React.useState(false),root=React.useRef(null);
 React.useEffect(()=>{
  if(!open)return;
  const away=event=>{if(!root.current?.contains(event.target))setOpen(false)},key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false)}};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key,true)};
 },[open]);
 return <span className="vc-ask" ref={root}><button type="button" className={className} aria-expanded={question?open:undefined} onClick={()=>question?setOpen(value=>!value):onConfirm()}>{children}</button>
  {open&&question&&<span className="vc-ask-box" role="alertdialog" aria-label={question.text}><span>{question.text}</span><span><button type="button" autoFocus onClick={()=>setOpen(false)}>Cancel</button><button type="button" className="danger" onClick={()=>{setOpen(false);onConfirm()}}>{question.yes}</button></span></span>}
 </span>;
}

export function VoiceCallView({user,call,state,permissions={},onLeave,onOpenSettings,Avatar,embedded=false}){
 const people=state.participants?.length?state.participants:[{...user,peerId:'local-preview',muted:true,deafened:state.deafened,speaking:false,cameraOn:false,sharingScreen:false}],me=people[0];
 const games=useVoiceActivities(call.community?call.channel.id:null),game=games.focused;
 // Stage channels: only speakers get a tile; everyone else is the audience.
 const stage=useStage(call.community&&call.channel?.stage?call.channel.id:null);
 const tracksOf=person=>(person.peerId===me.peerId?state.localStream:state.remoteStreams?.[person.peerId])?.getVideoTracks?.().filter(track=>track.readyState==='live')||[];
 const tiles=callTiles(stage.active?people.filter(person=>stage.isSpeaker(person.id)):people,tracksOf);
 const [focusKey,setFocusKey]=React.useState(null),[strip,setStrip]=React.useState(true),[picker,setPicker]=React.useState(false),[options,setOptions]=React.useState(false),[watching,setWatching]=React.useState(null);
 const main=game?null:tiles.find(tile=>tile.key===focusKey)||null,others=game?tiles:tiles.filter(tile=>tile!==main);
 const root=React.useRef(null),[full,setFull]=React.useState(false),[idle,setIdle]=React.useState(false);

 // A screen that somebody starts sharing opens by itself, unless you are already looking at something.
 const screens=tiles.filter(tile=>tile.kind==='screen'&&tile.person.peerId!==me.peerId).map(tile=>tile.key).join(' '),seenScreens=React.useRef('');
 React.useEffect(()=>{
  const before=seenScreens.current.split(' '),fresh=screens.split(' ').find(key=>key&&!before.includes(key));seenScreens.current=screens;
  if(fresh)setFocusKey(current=>tiles.some(tile=>tile.key===current)?current:fresh);
 },[screens]);

 React.useEffect(()=>{const sync=()=>setFull(Boolean(root.current)&&document.fullscreenElement===root.current);document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync)},[]);
 const exitFull=async()=>{if(full)try{await document.exitFullscreen()}catch{}};
 const toggleFull=async()=>{if(full)return exitFull();try{await root.current.requestFullscreen()}catch{toast('Full screen is not available here.')}};
 // Windows that open outside the call would be hidden behind it in full screen.
 const outside=async open=>{await exitFull();open()};
 // Only while watching a video in full screen, the buttons fade until you move.
 const mayFade=full&&Boolean(main?.track)&&!options;
 React.useEffect(()=>{
  if(!mayFade){setIdle(false);return}
  let timer;const wake=()=>{setIdle(false);clearTimeout(timer);timer=setTimeout(()=>setIdle(true),3000)};wake();
  const events=['pointermove','pointerdown','keydown'];for(const name of events)document.addEventListener(name,wake);
  return()=>{clearTimeout(timer);for(const name of events)document.removeEventListener(name,wake)};
 },[mayFade]);

 const back=()=>{if(game)games.focus('call');else setFocusKey(null)};
 const zoomed=Boolean(game||main),latestBack=React.useRef(back);latestBack.current=back;
 React.useEffect(()=>{
  if(!zoomed)return;
  const key=event=>{if(event.key!=='Escape'||event.defaultPrevented||event.target.closest?.('input,textarea,select,[contenteditable=true]')||document.querySelector('[aria-modal=true],[role=menu],[role=alertdialog],.voice-member-menu,.voice-options-menu,.act-picker-backdrop'))return;latestBack.current()};
  document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
 },[zoomed]);
 React.useEffect(()=>{
  if(!options)return;
  const close=event=>{if(!event.target.closest('.voice-options-wrap,.mooted-select-menu,.mobile-app-sheet'))setOptions(false)},escape=event=>{if(event.key==='Escape')setOptions(false)};
  document.addEventListener('mousedown',close);window.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('mousedown',close);window.removeEventListener('keydown',escape)};
 },[options]);

 const may=name=>Boolean(call.community?.owner||permissions?.administrator||permissions?.[name]);
 const mayEnd=activity=>activity.startedBy===user.id||may('manageChannels');
 const leaveGame=id=>games.leave(id).catch(failed('Could not leave activity')),endGame=id=>games.end(id).catch(failed('Could not end activity'));
 const kick=person=>window.dispatchEvent(new CustomEvent('mooted-voice-moderate',{detail:{targetPeerId:person.peerId,action:'disconnect'}}));
 const tile=item=><Tile key={item.key} tile={item} focused={item===main} Avatar={Avatar} mirrored={item.person.peerId===me.peerId&&state.mirrorCamera}
  onFocus={()=>{if(game)games.focus('call');setFocusKey(item===main?null:item.key)}}
  onMenu={event=>{void exitFull();openVoiceMemberMenu(event,item.person,call.dmId?null:call.community,call.channel)}}
  onKick={item.kind==='person'&&item.person.peerId!==me.peerId&&may('moveMembers')?()=>kick(item.person):undefined}/>;

 const media=globalThis.navigator?.mediaDevices,phone=useMobileAppSheet();
 const control=(label,Icon,event,{off=false,on=false,needs=true}={})=><button type="button" className={`voice-bar-button${off?' off':''}${on?' on':''}`} aria-label={label} title={label} aria-pressed={Boolean(off||on)} disabled={!connected(state)||!needs} onClick={()=>send(event)}><Icon/></button>;
 const controls=<div className="voice-call-controls" role="group" aria-label="Call controls">
  {control(state.muted?'Unmute microphone':'Mute microphone',state.muted?MicOff:Mic,'mooted-voice-mute',{off:state.muted,needs:media?.getUserMedia})}
  <div className="voice-options-wrap">
   {control(state.deafened?'Turn sound on':'Turn sound off',state.deafened?HeadphoneOff:Headphones,'mooted-voice-deafen',{off:state.deafened})}
   <button type="button" className="voice-bar-more" aria-label="Sound and device options" title="Sound and device options" aria-expanded={options} onClick={()=>setOptions(value=>!value)}>{options?<ChevronUp/>:<ChevronDown/>}</button>
   {options&&<VoiceCallOptions state={state} portalTarget={full?root.current:undefined} onOpenSettings={()=>outside(onOpenSettings)} onClose={()=>setOptions(false)}/>}
  </div>
  {control(state.cameraOn?'Turn camera off':'Turn camera on',state.cameraOn?Video:VideoOff,'mooted-voice-camera',{on:state.cameraOn,needs:media?.getUserMedia})}
  {state.cameraOn&&<button type="button" className="voice-bar-button mobile-camera-flip" aria-label="Switch front and back camera" onClick={()=>send('mooted-voice-camera-flip')}><RotateCcw/></button>}
  {control(state.sharingScreen?'Stop sharing your screen':'Share your screen',state.sharingScreen?ScreenShareOff:ScreenShare,'mooted-voice-screen',{on:state.sharingScreen,needs:state.sharingScreen||media?.getDisplayMedia})}
  {call.community&&!phone&&<button type="button" className="voice-bar-button" aria-label="Start an activity" title={games.full?'No more activities can run here':'Start an activity'} aria-haspopup="dialog" disabled={!connected(state)||games.full} onClick={()=>outside(()=>setPicker(true))}><Gamepad2/></button>}
  <i className="voice-bar-line" aria-hidden="true"/>
  <button type="button" className="voice-bar-button disconnect" aria-label="Leave call" title="Leave call" onClick={onLeave}><PhoneOff/></button>
 </div>;

 // Stage channels draw their own page, unless a game is open.
 if(stage.active&&!game)return <><StageView call={call} stage={stage} participants={people} me={user} state={state} Avatar={Avatar} videoFor={(person,screenOnly)=>{const tracks=tracksOf(person);return streamOf(screenOnly?tracks.at(-1):tracks[0])}} onWatch={(participant,stream)=>setWatching({participant,stream})} onLeave={onLeave} onOpenSettings={onOpenSettings}/>
  {watching&&createPortal(<div className="voice-screen-modal" onMouseDown={event=>event.target===event.currentTarget&&setWatching(null)}><header><b>{watching.participant.displayName}’s screen</b><button aria-label="Close" onClick={()=>setWatching(null)}><X/></button></header><LiveVideo stream={watching.stream}/></div>,document.body)}</>;

 const shelf=games.activities.filter(activity=>activity!==game),label=game&&activityLabel(game,games.activities);
 const playing=game?.game==='chess'&&game.state?.status==='playing'&&Boolean(game.state.mySeat),shared=(game?.members.length||0)>1;
 const lost=state.status==='Disconnected';
 const problem=lost?null:connected(state)&&!state.microphoneReady?{text:state.error||(media?.getUserMedia?'Your microphone is not connected.':'Your microphone is not available here. Open Mooted over HTTPS in a supported browser.'),again:Boolean(media?.getUserMedia)}
  :state.error?{text:state.error}:state.connectionProblem?{text:state.connectionProblem,link:true}:null;
 const everyone=main&&!lost&&<button type="button" className="vc-back" onClick={back}><ArrowLeft/>Everyone</button>;
 const waiting=!connected(state)&&<small className="vc-status" role="status" data-bad={lost||undefined}>{state.status==='Connecting'||!state.status?'Connecting…':state.status}</small>;
 return <section ref={root} aria-label={embedded?'Current call':undefined} className={`voice-channel-view vc-page${stage.active?' is-stage':''}`} data-call-status={state.status} data-idle={idle||undefined}>
  {!embedded&&<header>
   {everyone}
   <b>{stage.active?<RadioTower/>:<Volume2/>}{call.channel.name}</b>
   {waiting}
   <span/>
  </header>}
  <main className="vc-main">
   {embedded&&!lost&&(everyone||waiting)&&<div className="vc-corner">{everyone}{waiting}</div>}
   <div className="mobile-voice-stage-summary"><span data-connected={connected(state)}>{connected(state)?'Voice connected':state.status||'Connecting'}</span><small>{people.length} {people.length===1?'person':'people'} in this call</small></div>
   {!phone&&!main&&!lost&&<VoiceActivityShelf activities={shelf} participants={people} canEnd={mayEnd} full onJoin={id=>games.join(id).catch(failed('Could not join activity'))} onLeave={leaveGame} onFocus={games.focus} onEnd={endGame}/>}
   {picker&&createPortal(<ActivityPicker onPick={id=>games.start(id).then(()=>setPicker(false),failed('Could not start activity'))} onClose={()=>setPicker(false)} recentIds={recentActivities()}/>,document.body)}
   {lost?<div className="vc-lost" role="alert"><i aria-hidden="true"><PhoneOff/></i><h2>You were disconnected</h2><p>{state.error&&!/microphone/i.test(state.error)?state.error:`The connection to ${call.channel.name} was lost.`}</p><div><button type="button" className="primary" onClick={state.reconnect}><RefreshCw/>Reconnect</button><button type="button" onClick={onLeave}>Leave call</button></div></div>
    :game?<div className="vc-activity"><ActivityStage key={game.id} channelId={call.channel.id} activity={game} title={label} me={{id:user.id}} participants={people} onAction={action=>games.act(game.id,action)}
     before={<button type="button" className="vc-back" onClick={back} title="Go back to the call. The activity stays open."><ArrowLeft/>Back to call</button>}
     after={<>
      <AskButton className="vc-exit" question={playing&&{text:'If you leave now, you lose this game.',yes:'Leave game'}} onConfirm={()=>leaveGame(game.id)}><LogOut/>Leave</AskButton>
      {mayEnd(game)&&shared&&<AskButton className="vc-exit danger" question={{text:'This closes it for everyone.',yes:'End it'}} onConfirm={()=>endGame(game.id)}><Square/><span>End<em> for everyone</em></span></AskButton>}
     </>}/></div>
    :main?<div className="vc-focus">{tile(main)}</div>
    :<TileGrid count={tiles.length}>{tiles.map(tile)}</TileGrid>}
   {!lost&&zoomed&&others.length>0&&<button type="button" className="vc-strip-toggle" title={strip?'Hide people':'Show people'} aria-expanded={strip} onClick={()=>setStrip(value=>!value)}>{strip?<ChevronDown/>:<ChevronUp/>}<Users/>{strip?'Hide people':`Show people (${people.length})`}</button>}
   {!lost&&zoomed&&others.length>0&&strip&&<div className="vc-strip"><div>{others.map(tile)}</div></div>}
   {stage.active&&state.participants?.length>0&&<StageBar stage={stage} me={user}/>}
   {problem&&!game&&<p className="vc-notice" role="alert">{problem.link?<TriangleAlert/>:<MicOff/>}<span>{problem.text}</span>{problem.again&&<button type="button" onClick={()=>send('mooted-voice-mute')}><RefreshCw/>Try again</button>}</p>}
   {!lost&&controls}
   {!lost&&document.fullscreenEnabled&&<button type="button" className="voice-bar-full" aria-label={full?'Exit full screen':'Full screen'} title={full?'Exit full screen':'Full screen'} onClick={toggleFull}>{full?<Minimize/>:<Maximize/>}</button>}
  </main>
 </section>;
}
