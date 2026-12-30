import React from 'react';
import {createPortal} from 'react-dom';
import {Mic,Pause,Play,RotateCcw,Send,Square,Volume2,VolumeX,X} from 'lucide-react';
import {requestMicrophone} from './voice-media.js';
import {useSheetDrag} from './use-sheet-drag.js';
import {shortcutHint} from './shortcuts.js';
import {parseVoiceMessage,voiceMessageName,waveform,VOICE_MESSAGE_MAX_SECONDS} from './voice-message-format.js';
import './voice-message.css';

const clock=seconds=>{const whole=Math.max(0,Math.floor(seconds));return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')};
const SPEEDS=[1,1.5,2];
let playingNow=null;

// Recordings made by the browser can report an endless length until the end has been read once.
async function loadAudio(audio){
  const wait=(name,limit)=>new Promise((resolve,reject)=>{
    const finish=action=>()=>{clearTimeout(timer);audio.removeEventListener(name,done);audio.removeEventListener('error',failed);action()};
    const done=finish(resolve),failed=finish(()=>reject(Error('This voice message could not be played.')));
    const timer=setTimeout(failed,limit);
    audio.addEventListener(name,done);audio.addEventListener('error',failed);
  });
  if(audio.readyState<1){const ready=wait('loadedmetadata',15000);audio.preload='auto';audio.load();await ready}
  if(!Number.isFinite(audio.duration)){
    const ready=wait('durationchange',15000);audio.currentTime=1e7;await ready;audio.currentTime=0;
  }
}

export function VoiceMessagePlayer({src,seconds,bars}){
  const audio=React.useRef(null),track=React.useRef(null),busy=React.useRef(false);
  const [playing,setPlaying]=React.useState(false),[position,setPosition]=React.useState(0),[speed,setSpeed]=React.useState(1);
  const [muted,setMuted]=React.useState(false),[error,setError]=React.useState(false);
  React.useEffect(()=>{
    if(!playing)return;
    const timer=setInterval(()=>setPosition(audio.current?.currentTime||0),80);
    return()=>clearInterval(timer);
  },[playing]);
  React.useEffect(()=>{const element=audio.current;return()=>{element?.pause();if(playingNow===element)playingNow=null}},[]);

  const toggle=async()=>{
    const element=audio.current;
    if(!element.paused){element.pause();return}
    if(busy.current)return;
    busy.current=true;
    try{
      await loadAudio(element);
      if(audio.current!==element)return;
      if(playingNow&&playingNow!==element)playingNow.pause();
      playingNow=element;
      element.currentTime=position>=seconds-.1?0:position;element.playbackRate=speed;
      await element.play();setError(false);
    }catch(reason){if(reason?.name!=='AbortError')setError(true)}finally{busy.current=false}
  };
  const seek=value=>{
    const next=Math.max(0,Math.min(seconds,value)),element=audio.current;
    setPosition(next);
    if(element.readyState>=1&&Number.isFinite(element.duration))element.currentTime=Math.min(next,element.duration);
  };
  const seekTo=event=>{const box=track.current.getBoundingClientRect();if(box.width)seek((event.clientX-box.left)/box.width*seconds)};
  const keys=event=>{
    const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
    if(step)seek(position+step);else if(event.key==='Home')seek(0);else if(event.key==='End')seek(seconds);else return;
    event.preventDefault();event.stopPropagation();
  };
  const active=playing||position>0,progress=position/seconds*bars.length;

  return <div className={`voice-message${active?' active':''}`} role="group" aria-label="Voice message" onClick={event=>event.stopPropagation()}>
    <audio ref={audio} src={src} preload="none" onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setPosition(0)}}/>
    <button type="button" className="voice-message-play" aria-label={playing?'Pause':'Play'} onClick={toggle}>{playing?<Pause/>:<Play/>}</button>
    <div ref={track} className="voice-message-wave" role="slider" tabIndex={0} aria-label="Seek voice message" aria-valuemin={0} aria-valuemax={Math.round(seconds)} aria-valuenow={Math.round(position)} aria-valuetext={`${clock(position)} of ${clock(seconds)}`}
      onKeyDown={keys} onPointerDown={event=>{if(event.button)return;event.currentTarget.setPointerCapture(event.pointerId);seekTo(event)}} onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))seekTo(event)}}>
      {bars.map((level,index)=><i key={index} className={active&&index<progress?'past':undefined} style={{height:`${Math.max(14,level*100)}%`}}/>)}
    </div>
    <span className="voice-message-time">{error?'Unavailable':clock(active?position:Math.max(1,seconds))}</span>
    <button type="button" className="voice-message-speed" aria-label={`Playback speed, ${speed}×`} title="Playback speed" onClick={()=>{const next=SPEEDS[(SPEEDS.indexOf(speed)+1)%SPEEDS.length];audio.current.playbackRate=next;setSpeed(next)}}>{speed}×</button>
    <button type="button" className="voice-message-mute" aria-label={muted?'Unmute':'Mute'} title={muted?'Unmute':'Mute'} onClick={()=>{audio.current.muted=!muted;setMuted(!muted)}}>{muted?<VolumeX/>:<Volume2/>}</button>
    {error&&<span className="voice-message-sr" role="alert">This voice message could not be played.</span>}
  </div>;
}

export function VoiceMessage({src}){
  const parsed=React.useMemo(()=>parseVoiceMessage(src),[src]);
  return parsed?<VoiceMessagePlayer key={src} src={src} seconds={Math.max(.1,parsed.seconds)} bars={parsed.bars}/>:null;
}

export function VoiceMessageMenuItem({user,onClick}){
  const hint=shortcutHint('voiceMessage',user?.settings?.shortcuts);
  return <button type="button" className="composer-voice-item" onClick={onClick}>
    <span><span className="composer-voice-label">Send voice message</span>{hint&&hint!=='Disabled'&&<span className="composer-voice-keys" aria-hidden="true">{hint.split(' + ').map(key=><kbd key={key}>{key}</kbd>)}</span>}</span>
    <Mic/>
  </button>;
}

// The keyboard shortcut opens the recorder of whichever chat is on screen.
export function useVoiceMessageShortcut(open){
  const latest=React.useRef(open);latest.current=open;
  React.useEffect(()=>{const run=()=>latest.current?.();window.addEventListener('mooted-voice-message',run);return()=>window.removeEventListener('mooted-voice-message',run)},[]);
}

// Returns '' once the message is sent, or the reason it was not.
export async function uploadVoiceMessage(url,file,{replyToId,replyPing}={}){
  const body=new FormData();
  body.append('image',file,file.name);
  if(replyToId)body.append('replyToId',String(replyToId));
  if(replyPing!==undefined)body.append('replyPing',String(replyPing));
  let response;
  try{response=await fetch(url,{method:'POST',body})}catch{return 'Check your connection and try again.'}
  if(response.ok)return '';
  if(response.status===429)return 'You are sending too fast. Wait a few seconds, then try again.';
  return (await response.json().catch(()=>({}))).error||'Could not send your voice message. Try again.';
}

// AAC first: every browser can play it. Chromium builds without it fall back to Opus.
const FORMATS=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'];
const pickFormat=()=>FORMATS.find(type=>MediaRecorder.isTypeSupported(type));

export function VoiceMessageRecorder({user,onSend,onClose}){
  const [phase,setPhase]=React.useState('starting'),[seconds,setSeconds]=React.useState(0),[levels,setLevels]=React.useState([]);
  const [clip,setClip]=React.useState(null),[error,setError]=React.useState('');
  const session=React.useRef(null),attempt=React.useRef(0),panel=React.useRef(null);
  const phaseRef=React.useRef(phase);phaseRef.current=phase;
  const closeSheet=React.useCallback(()=>{if(phaseRef.current!=='sending')onClose?.()},[onClose]);
  const drag=useSheetDrag('.voice-recorder',closeSheet,{expandable:true});

  const release=current=>{
    if(!current)return;
    clearInterval(current.timer);
    current.stream.getTracks().forEach(item=>item.stop());
    current.context?.close().catch(()=>{});
  };
  const stop=React.useCallback(()=>{const current=session.current;if(current?.recorder.state==='recording')current.recorder.stop()},[]);

  const start=React.useCallback(async()=>{
    const id=++attempt.current;
    setPhase('starting');setError('');setSeconds(0);setLevels([]);setClip(null);
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'||!pickFormat()){setPhase('failed');setError('Voice messages are not supported in this browser.');return}
    let stream,context;
    try{
      stream=await requestMicrophone(user?.settings||{});
      if(id!==attempt.current){stream.getTracks().forEach(item=>item.stop());return}
      const format=pickFormat(),recorder=new MediaRecorder(stream,{mimeType:format,audioBitsPerSecond:64000});
      const chunks=[],heard=[];
      context=new (window.AudioContext||window.webkitAudioContext)();
      const analyser=context.createAnalyser();analyser.fftSize=2048;context.createMediaStreamSource(stream).connect(analyser);void context.resume().catch(()=>{});
      const samples=new Float32Array(analyser.fftSize),began=performance.now();
      const current={recorder,stream,context};session.current=current;
      const elapsed=()=>Math.min(VOICE_MESSAGE_MAX_SECONDS,(performance.now()-began)/1000);
      current.timer=setInterval(()=>{
        analyser.getFloatTimeDomainData(samples);
        heard.push(Math.sqrt(samples.reduce((sum,sample)=>sum+sample*sample,0)/samples.length));
        setLevels(heard.slice(-90));setSeconds(elapsed());
        if(elapsed()>=VOICE_MESSAGE_MAX_SECONDS)stop();
      },80);
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onstop=()=>{
        const length=elapsed();
        release(current);
        if(session.current===current)session.current=null;
        if(id!==attempt.current)return;
        const type=format.split(';')[0],blob=new Blob(chunks,{type});
        if(!blob.size||length<.5){setPhase('failed');setError('That recording was too short. Try again.');return}
        const file=new File([blob],voiceMessageName(length,heard,type),{type});
        setSeconds(length);setClip({file,url:URL.createObjectURL(blob),seconds:length,bars:[...waveform(heard)].map(char=>parseInt(char,36)/35)});setPhase('ready');
      };
      // A microphone that is unplugged ends the recording but keeps what was said.
      stream.getAudioTracks()[0]?.addEventListener('ended',stop);
      recorder.start(1000);setPhase('recording');
    }catch(reason){
      stream?.getTracks().forEach(item=>item.stop());context?.close().catch(()=>{});session.current=null;
      if(id!==attempt.current)return;
      setPhase('failed');
      setError(reason?.name==='NotFoundError'?'No microphone was found. Connect one and try again.':reason?.message||'Could not start recording.');
    }
  },[user,stop]);
  const begin=React.useRef(start);begin.current=start;
  React.useEffect(()=>{
    const previous=document.activeElement;
    panel.current?.focus();void begin.current();
    return()=>{attempt.current++;const current=session.current;session.current=null;if(current?.recorder.state!=='inactive')current?.recorder.stop();release(current);if(previous?.isConnected)previous.focus?.()};
  },[]);
  React.useEffect(()=>()=>{if(clip)URL.revokeObjectURL(clip.url)},[clip]);

  const send=async()=>{
    if(!clip||phase!=='ready')return;
    setPhase('sending');setError('');
    const reason=await onSend(clip.file);
    if(reason){setError(reason);setPhase('ready')}else onClose();
  };
  const keys=event=>{
    event.stopPropagation();
    if(event.key==='Escape'&&phase!=='sending'){event.preventDefault();onClose()}
    if(event.key==='Tab'){
      const items=[...panel.current.querySelectorAll('button:not(:disabled),[tabindex="0"]')],first=items[0],last=items.at(-1);
      if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }
  };
  const shown=clip&&(phase==='ready'||phase==='sending');
  return createPortal(<div className="voice-recorder-shade" onKeyDown={keys} onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget&&phase!=='sending')onClose()}}>
    <section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="voice-recorder-title" className="voice-recorder" onMouseDown={event=>event.stopPropagation()}>
      <div className="voice-recorder-grip" aria-label="Drag down to close" {...drag}><span/></div>
      <header><h2 id="voice-recorder-title">Send voice message</h2><button type="button" aria-label="Close" disabled={phase==='sending'} onClick={onClose}><X/></button></header>
      {shown?<VoiceMessagePlayer key={clip.url} src={clip.url} seconds={clip.seconds} bars={clip.bars}/>:
        <div className="voice-recorder-live" aria-hidden="true">{levels.map((level,index)=><i key={index} style={{height:`${Math.max(4,Math.min(100,Math.sqrt(level)*190))}%`}}/>)}</div>}
      <div className="voice-recorder-meta">
        <span role="status" className={phase==='recording'?'live':undefined}>{phase==='recording'?'Recording':phase==='starting'?'Starting your microphone…':phase==='sending'?'Sending…':phase==='ready'?'Ready to send':'Not recording'}</span>
        <span>{clock(seconds)} / {clock(VOICE_MESSAGE_MAX_SECONDS)}</span>
      </div>
      {error&&<p role="alert">{error}</p>}
      <div className="voice-recorder-actions">
        {(phase==='ready'||phase==='sending'||phase==='failed')&&<button type="button" disabled={phase==='sending'} onClick={start}><RotateCcw/>{phase==='failed'?'Try again':'Record again'}</button>}
        <button type="button" disabled={phase==='sending'} onClick={onClose}>Cancel</button>
        {phase==='recording'||phase==='starting'?<button type="button" className="primary stop" disabled={phase==='starting'} onClick={stop}><Square/>Stop</button>:
          <button type="button" className="primary" disabled={phase!=='ready'} onClick={send}><Send/>Send</button>}
      </div>
    </section>
  </div>,document.body);
}
