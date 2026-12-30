import React from 'react';
import './chat-video.css';
import {MootedSelect} from './mooted-select.jsx';
import {isVideoMedia,isPdfMedia,isMp3Media} from './chat-media.js';
import {HoverGif,mayBeAnimatedImage} from './gif-hover.jsx';
import {VoiceMessage} from './voice-message.jsx';
import {isVoiceMessage} from './voice-message-format.js';
import {FileText,Download,MoreHorizontal,Play,Pause,Volume2,VolumeX,Maximize,PictureInPicture2,Check} from 'lucide-react';
import {PdfViewer} from './pdf-viewer.jsx';
import {OffsiteImageGate} from './message-embeds.jsx';
import {knownGifHost} from './gif-message.js';
// A stray % in the address is not valid text; show it as it is.
const videoName=src=>{const raw=String(src).split('/').pop().split('?')[0];try{return decodeURIComponent(raw)}catch{return raw}};
export function ChatVideo({src,className='',name}){
 const video=React.useRef(null),root=React.useRef(null);
 const [playing,setPlaying]=React.useState(false),[muted,setMuted]=React.useState(false),[current,setCurrent]=React.useState(0),[duration,setDuration]=React.useState(0),[menu,setMenu]=React.useState(false),[speed,setSpeed]=React.useState(1),[error,setError]=React.useState('');
 const filename=name||videoName(src);
 React.useEffect(()=>{if(!menu)return;const close=e=>{if(!root.current?.contains(e.target))setMenu(false)},key=e=>{if(e.key==='Escape')setMenu(false)};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key)}},[menu]);
 React.useEffect(()=>{setMenu(false);setCurrent(0);setDuration(0);setPlaying(false);setError('')},[src]);
 const toggle=()=>{if(video.current.paused)video.current.play().catch(()=>setError('Could not play this video. You can download it below.'));else video.current.pause()};
 const clock=n=>Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'0:00';
 const pip=async()=>{try{if(document.pictureInPictureElement===video.current)await document.exitPictureInPicture();else await video.current.requestPictureInPicture();setMenu(false)}catch{setError('Picture in picture is unavailable for this video.')}};
 const fullscreen=async()=>{
  const player=root.current,media=video.current;
  try{
   if(document.fullscreenElement===player){await document.exitFullscreen();return;}
   if(document.fullscreenEnabled&&player.requestFullscreen){await player.requestFullscreen();return;}
   if(media.webkitEnterFullscreen){media.webkitEnterFullscreen();return;}
  }catch{
   try{if(media.webkitEnterFullscreen){media.webkitEnterFullscreen();return;}}catch{}
  }
  setError('Fullscreen is unavailable for this video.');
 };
 return <div ref={root} className={'mooted-video '+className} onClick={e=>e.stopPropagation()} onContextMenu={e=>{e.preventDefault();setMenu(true)}}>
  <video ref={video} className="chat-video" src={src} playsInline preload="metadata" onClick={toggle} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onTimeUpdate={e=>setCurrent(e.currentTarget.currentTime)} onLoadedMetadata={e=>{setDuration(e.currentTarget.duration);window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded'))}} onError={()=>setError('This video could not be played. You can download it below.')} />
  <div className="mooted-video-controls">
   <button type="button" aria-label={playing?'Pause':'Play'} onClick={toggle}>{playing?<Pause/>:<Play/>}</button>
   <span>{clock(current)} / {clock(duration)}</span>
   <input aria-label="Seek video" type="range" min="0" max={Number.isFinite(duration)?duration:0} step="0.1" value={current} onChange={e=>{video.current.currentTime=Number(e.target.value);setCurrent(Number(e.target.value))}}/>
   <button type="button" aria-label={muted?'Unmute':'Mute'} onClick={()=>{video.current.muted=!muted;setMuted(!muted)}}>{muted?<VolumeX/>:<Volume2/>}</button>
   <button type="button" aria-label="Fullscreen" onClick={fullscreen}><Maximize/></button>
   <button type="button" aria-label="Video options" aria-haspopup="menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}><MoreHorizontal/></button>
  </div>
  {menu&&<div className="mooted-video-menu" role="menu" aria-label="Video options">
   <a role="menuitem" href={src} download={filename} onClick={()=>setMenu(false)}><Download/>Download</a>
   <div className="mooted-video-speed"><span>Playback speed</span><div>{[.5,.75,1,1.25,1.5,2].map(rate=><button key={rate} type="button" role="menuitemradio" aria-checked={rate===speed} onClick={()=>{video.current.playbackRate=rate;setSpeed(rate)}}>{rate}×{rate===speed&&<Check/>}</button>)}</div></div>
   {document.pictureInPictureEnabled&&<button type="button" role="menuitem" onClick={pip}><PictureInPicture2/>Picture in picture</button>}
  </div>}
  {error&&<p className="mooted-video-error" role="status">{error} <a href={src} download={filename}>Download</a></p>}
 </div>
}
const audioRates=[.75,1,1.25,1.5,2];
const mediaClock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');

function ChatAudio({src,name}){
 const audio=React.useRef(null);
 const [playing,setPlaying]=React.useState(false);
 const [muted,setMuted]=React.useState(false);
 const [duration,setDuration]=React.useState(0);
 const [current,setCurrent]=React.useState(0);
 const [speed,setSpeed]=React.useState(1);
 const [error,setError]=React.useState(false);

 const togglePlayback=()=>{
  if(!audio.current.paused){audio.current.pause();return;}
  audio.current.play().then(()=>setError(false)).catch(()=>setError(true));
 };

 return <div className="chat-audio-card" onClick={event=>event.stopPropagation()}>
  <audio ref={audio} src={src} preload="metadata"
   onDurationChange={event=>setDuration(Number.isFinite(event.currentTarget.duration)?event.currentTarget.duration:0)}
   onTimeUpdate={event=>setCurrent(event.currentTarget.currentTime)}
   onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
   onVolumeChange={event=>setMuted(event.currentTarget.muted)}
   onError={()=>{setError(true);setPlaying(false)}} />
  <div className="chat-audio-heading">
   <button className="chat-audio-play" type="button" aria-label={playing?'Pause':'Play'} onClick={togglePlayback}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
   <div><strong title={name}>{name}</strong><small>MP3 audio</small></div>
   <a href={src} download={name} aria-label="Download MP3" title="Download MP3"><Download size={19}/></a>
  </div>
  <div className="chat-audio-progress">
   <input type="range" aria-label="Seek audio" min="0" max={duration} step="any" value={Math.min(current,duration)} disabled={!duration} onChange={event=>{audio.current.currentTime=Number(event.target.value);setCurrent(audio.current.currentTime)}}/>
   <span>{mediaClock(current)} / {mediaClock(duration)}</span>
   <button type="button" aria-label={muted?'Unmute':'Mute'} onClick={()=>{audio.current.muted=!audio.current.muted}}>{muted?<VolumeX size={18}/>:<Volume2 size={18}/>}</button>
   <MootedSelect className="chat-audio-speed" ariaLabel={`Playback speed, ${speed}×`} value={speed} onChange={event=>{const rate=Number(event.target.value);audio.current.playbackRate=rate;setSpeed(rate)}}>
    {audioRates.map(rate=><option value={rate} key={rate}>{rate}×</option>)}
   </MootedSelect>
  </div>
  {error&&<small role="status">Could not play this audio. You can still download it.</small>}
 </div>;
}

export function ChatMedia({src,file,...props}){
  const [pdfOpen,setPdfOpen]=React.useState(false);
  if(!file&&isVoiceMessage(src))return <VoiceMessage src={src}/>;
  if(isPdfMedia(src,file)){
    let name=file?.name||'PDF document';if(!file)try{const stored=src.startsWith('blob:')?videoName(src):decodeURIComponent(new URL(src,location.origin).pathname.split('/').pop());name=stored.replace(/^message-\d+-\d+-[a-f0-9]+-/,'')||name}catch{}
    return <><div className="chat-pdf-card" onClick={event=>event.stopPropagation()}><FileText aria-hidden="true"/><span><button type="button" className="chat-pdf-open" onClick={()=>setPdfOpen(true)} title="View PDF in Mooted">{name}</button><small>PDF document</small></span><button type="button" className="chat-pdf-action" onClick={()=>setPdfOpen(true)} aria-label="View PDF in Mooted" title="View PDF in Mooted"><FileText/></button><a className="chat-pdf-action" href={src} download={name} aria-label="Download PDF" title="Download PDF"><Download/></a></div>{pdfOpen&&<PdfViewer src={src} name={name} onClose={()=>setPdfOpen(false)}/>}</>;
  }
  if(isMp3Media(src,file)){
    let name=file?.name||'MP3 attachment';
    if(!file)try{name=(src.startsWith('blob:')?videoName(src):decodeURIComponent(new URL(src,location.origin).pathname.split('/').pop()))||name}catch{}
    return <ChatAudio key={src} src={src} name={name}/>;
  }
  return <OffsiteImageGate src={src} trusted={Boolean(file)||knownGifHost(src)} className="offsite-image-gate">{isVideoMedia(src,file)?<ChatVideo src={src} name={file?.name} className={props.className}/>:(url,failed)=>mayBeAnimatedImage(src)?<HoverGif src={url} hoverTarget=".message-gif-embed" {...props} onError={failed||props.onError}/>:<img src={url} {...props} onError={failed||props.onError}/>}</OffsiteImageGate>;
}
