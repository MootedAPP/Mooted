import React from 'react';
import {createPortal} from 'react-dom';
import {clientId} from './client-id.js';
import {Trash2,Upload,X} from 'lucide-react';
import {createNotificationAudio,maxNotificationClipSeconds,notificationSoundKey,notificationSounds,notificationSoundChanged,readNotificationSound} from './notification-sound.js';

const maxClipMs=maxNotificationClipSeconds*1000;
const seconds=milliseconds=>(milliseconds/1000).toFixed(2);

function waveformPath(buffer){
  const count=220;
  const samples=Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index));
  return Array.from({length:count},(_,index)=>{
    const start=Math.floor(index*buffer.length/count);
    const end=Math.max(start+1,Math.floor((index+1)*buffer.length/count));
    let peak=0;
    for(const channel of samples){
      for(let sample=start;sample<end;sample+=Math.max(1,Math.floor((end-start)/128)))peak=Math.max(peak,Math.abs(channel[sample]||0));
    }
    const height=Math.max(1,Math.min(45,peak*45));
    return `M${index+.5} ${50-height}v${height*2}`;
  }).join(' ');
}

function TrimWaveform({clip,onChange}){
  const track=React.useRef(null),drag=React.useRef(null);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const startMax=clip.durationMs-1;
  const endMax=Math.min(clip.durationMs,clip.startMs+maxClipMs);
  const move=(edge,value)=>onChange(current=>{
    if(edge==='end')return {...current,endMs:clamp(value,current.startMs+1,Math.min(current.durationMs,current.startMs+maxClipMs))};
    const startMs=clamp(value,0,current.durationMs-1);
    const end= startMs>=current.endMs ? startMs+current.endMs-current.startMs : current.endMs;
    const endMs=clamp(end,startMs+1,Math.min(current.durationMs,startMs+maxClipMs));
    return {...current,startMs,endMs};
  });
  const start=clip.startMs/clip.durationMs*100,end=clip.endMs/clip.durationMs*100;
  const handles=[['start','Start',clip.startMs,0,startMax,start],['end','End',clip.endMs,clip.startMs+1,endMax,end]];
  return <>
    <div className="notification-waveform" ref={track}>
      <svg viewBox="0 0 220 100" preserveAspectRatio="none" aria-hidden="true"><path d={clip.waveform}/></svg>
      <svg className="notification-waveform-active" style={{clipPath:`inset(0 ${100-end}% 0 ${start}%)`}} viewBox="0 0 220 100" preserveAspectRatio="none" aria-hidden="true"><path d={clip.waveform}/></svg>
      <div className="notification-waveform-selection" style={{left:`${start}%`,width:`${end-start}%`}}/>
      {handles.map(([edge,label,value,min,max,position])=><button key={edge} type="button" role="slider" className={`notification-trim-handle is-${edge}`} style={{left:`${position}%`}}
        aria-label={`${label} trim handle`} aria-valuemin={min/1000} aria-valuemax={max/1000} aria-valuenow={value/1000} aria-valuetext={`${seconds(value)} seconds`}
        onPointerDown={event=>{if(event.button!==0)return;drag.current={pointer:event.pointerId,x:event.clientX,value};event.currentTarget.setPointerCapture(event.pointerId)}}
        onPointerMove={event=>{const current=drag.current;if(current?.pointer!==event.pointerId)return;const width=track.current.getBoundingClientRect().width;if(width)move(edge,Math.round(current.value+(event.clientX-current.x)*clip.durationMs/width))}}
        onLostPointerCapture={()=>{drag.current=null}}
        onKeyDown={event=>{
          const step=event.shiftKey?100:10;
          const values={ArrowLeft:value-step,ArrowDown:value-step,ArrowRight:value+step,ArrowUp:value+step,Home:min,End:max};
          if(!Object.hasOwn(values,event.key))return;
          event.preventDefault();move(edge,values[event.key]);
        }}
      />)}
    </div>
    <div className="community-crop-controls notification-trim-times">
      {handles.map(([edge,label,value,min,max])=><label key={edge}><b>{label} (seconds)</b>
        <input key={value} type="number" step="0.001" min={min/1000} max={max/1000} defaultValue={value/1000}
          onBlur={event=>{const number=event.target.valueAsNumber;const next=Number.isFinite(number)?Math.round(number*1000):value;event.target.value=clamp(next,min,max)/1000;move(edge,next)}}
          onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}/>
      </label>)}
    </div>
  </>;
}

function PreviewButton({label,onClick,disabled,active}){
  const title=active?'Stop preview':label;
  return <button type="button" className="mic-test-button notification-play-button" aria-label={title} aria-pressed={active} title={title} onClick={onClick} disabled={disabled}>
    <svg key={String(active)} className={active?'notification-play-pulse':undefined} viewBox="0 0 24 24" aria-hidden="true">
      {active?<rect x="6" y="6" width="12" height="12" rx="2"/>:<path d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.2-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6Z"/>}
    </svg>
  </button>;
}

export function NotificationSoundPicker({userId,tone='',volume=100,onSave,Select}){
  const key=notificationSoundKey(userId);
  const [{id,custom},setChoice]=React.useState(()=>readChoice(tone));
  const latestTone=React.useRef(tone);latestTone.current=tone;
  React.useEffect(()=>{setChoice(readChoice(tone))},[tone]);
  function readChoice(tone){
    const {id}=readNotificationSound(window,userId,tone);
    try{return {id,custom:JSON.parse(localStorage.getItem(key+':custom')||'null')};}
    catch{return {id,custom:null};}
  }
  React.useEffect(()=>{
    const sync=event=>{if(!event.key||event.key===key||event.key===key+':custom')setChoice(readChoice(latestTone.current))};
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[key]);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [clip,setClip]=React.useState(null);
  const [playing,setPlaying]=React.useState(null);
  const playRequest=React.useRef(0);
  const uploadInput=React.useRef(null);
  const audio=React.useMemo(()=>createNotificationAudio(window),[]);
  React.useEffect(()=>()=>audio.close(),[audio]);
  const stopPreview=()=>{playRequest.current++;audio.stop();setPlaying(null)};
  const closeClip=()=>{stopPreview();setClip(null);setError('')};
  const trimming=Boolean(clip);
  React.useEffect(()=>{
    if(!trimming)return;
    const escape=event=>{
      if(event.key!=='Escape')return;
      event.stopPropagation();
      closeClip();
    };
    window.addEventListener('keydown',escape,true);
    return()=>window.removeEventListener('keydown',escape,true);
  },[trimming]);

  const savedClip=()=>JSON.parse(localStorage.getItem(key+':custom')||'null');
  // Saved to the account, so other apps and browsers stop playing the previous sound too.
  const apply=async id=>{
    let next=id;
    if(id==='custom'){
      const clip=savedClip();
      if(!clip.id){clip.id=clientId().replace(/[^A-Za-z0-9-]/g,'').slice(0,32);localStorage.setItem(key+':custom',JSON.stringify(clip))}
      next='custom:'+clip.id;
    }
    localStorage.setItem(key,id);
    setChoice(readChoice(next));
    window.dispatchEvent(new Event(notificationSoundChanged));
    await onSave({notificationTone:next});
  };
  const select=async event=>{
    const id=event.target.value;
    setError('');
    try{const saving=apply(id);void preview(readNotificationSound(window,userId,id==='custom'?'custom:'+savedClip().id:id));await saving}
    catch{setError('Could not save your sound. Check your connection and try again.')}
  };
  const removeClip=async()=>{
    stopPreview();setError('');
    try{if(id==='custom')await apply('classic');localStorage.removeItem(key+':custom');setChoice(current=>({...current,custom:null}))}
    catch{setError('Could not remove your sound. Check your connection and try again.')}
  };
  const upload=async event=>{
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file||busy)return;
    setError('');
    if(!/\.mp3$/i.test(file.name)||file.size>1_000_000){
      setError('Choose an MP3 file no larger than 1 MB.');
      return;
    }
    setBusy(true);
    try{
      const unlocked=await audio.unlock();
      if(!unlocked)throw Error('Audio is unavailable in this browser.');
      const bytes=new Uint8Array(await file.arrayBuffer());
      const hasTag=bytes[0]===0x49&&bytes[1]===0x44&&bytes[2]===0x33;
      const hasFrame=bytes[0]===0xff&&(bytes[1]&0xe6)===0xe2;
      if(!hasTag&&!hasFrame)throw Error('Choose a valid MP3 file.');
      const buffer=await audio.decode(bytes.slice().buffer).catch(()=>{throw Error('Could not read this MP3 file.')});
      const durationMs=Math.floor(buffer.duration*1000);
      if(durationMs<1)throw Error('Choose an MP3 with audio.');
      let binary='';
      for(let offset=0;offset<bytes.length;offset+=0x4000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x4000));
      setClip({name:file.name,data:window.btoa(binary),durationMs,startMs:0,endMs:Math.min(durationMs,maxClipMs),waveform:waveformPath(buffer)});
    }catch(reason){setError(reason.message)}
    finally{setBusy(false)}
  };
  const clipSelection=clip&&{name:clip.name,data:clip.data,durationMs:clip.durationMs,start:clip.startMs/1000,length:(clip.endMs-clip.startMs)/1000};
  const saveClip=async()=>{
    setError('');
    try{
      localStorage.setItem(key+':custom',JSON.stringify(clip.editing?{...clipSelection,id:custom?.id}:clipSelection));
      if(!clip.editing||id==='custom')await apply('custom');else setChoice(readChoice(tone));
      closeClip();
    }catch{setError('Could not save the MP3 on this device.')}
  };
  const preview=async(selection,target='sound')=>{
    stopPreview();
    const request=playRequest.current;
    setError('');
    setPlaying(target);
    const unlocked=await audio.unlock();
    if(request!==playRequest.current)return;
    const played=unlocked&&await audio.play('dm',selection,()=>{if(request===playRequest.current)setPlaying(null)},Math.max(.05,volume/100));
    if(!played&&request===playRequest.current){setPlaying(null);setError('Could not play the preview.')}
  };
  const editClip=async()=>{
    setBusy(true);
    setError('');
    try{
      await audio.unlock();
      const bytes=Uint8Array.from(window.atob(custom.data),char=>char.charCodeAt(0));
      const buffer=await audio.decode(bytes.buffer);
      setClip({...custom,editing:true,startMs:Math.round(custom.start*1000),endMs:Math.round((custom.start+custom.length)*1000),waveform:waveformPath(buffer)});
    }catch{setError('Could not open the saved clip.')}
    finally{setBusy(false)}
  };
  return <section className="notification-sound-picker" aria-labelledby="notification-sound-heading">
    <header className="notification-sound-heading">
      <div><h3 id="notification-sound-heading">Notification sound</h3><p>Used everywhere you’re signed in. An MP3 you add only plays on this device; your others play Classic.</p></div>
    </header>
    <div className="notification-sound-actions">
      <Select ariaLabel="Notification sound" value={id} onChange={select} disabled={busy}>
        {notificationSounds.map(([value,label])=><option key={value} value={value}>{label}</option>)}
        {custom&&<option value="custom">Custom · {custom.name}</option>}
      </Select>
      <PreviewButton label="Preview notification sound" onClick={()=>playing==='sound'?stopPreview():preview(readNotificationSound(window,userId,tone))} disabled={busy} active={playing==='sound'}/>
      {custom?.durationMs&&!clip&&<button type="button" disabled={busy} onClick={editClip}>Edit clip</button>}
      {custom&&!clip&&<button type="button" className="notification-remove-clip" aria-label="Remove your MP3" title="Remove your MP3" disabled={busy} onClick={removeClip}><Trash2 size={16} aria-hidden="true"/></button>}
    </div>
    <div className="notification-upload-row">
      <small>MP3 up to 1 MB. Trim it to two seconds or less.</small>
      <div className="notification-sound-actions"><button type="button" className="notification-upload-button" onClick={()=>uploadInput.current?.click()} disabled={busy}><Upload size={16} aria-hidden="true"/>{busy?'Reading MP3…':'Upload MP3'}</button></div>
      <input ref={uploadInput} type="file" accept=".mp3,audio/mpeg" onChange={upload} disabled={busy} hidden/>
    </div>
    {clip&&createPortal(<div className="community-crop-shade notification-trim-shade" onMouseDown={event=>{if(event.target===event.currentTarget)closeClip()}}>
      <section className="community-crop-modal notification-trim" role="dialog" aria-modal="true" aria-labelledby="notification-trim-title">
      <header><h2 id="notification-trim-title">Trim notification sound</h2><button type="button" aria-label="Close" onClick={closeClip}><X/></button></header>
      <p>{clip.name} · {seconds(clip.endMs-clip.startMs)} s selected</p>
      <TrimWaveform clip={clip} onChange={setClip}/>
      {error&&<p role="alert">{error}</p>}
      <footer className="notification-sound-actions">
        <button type="button" autoFocus onClick={closeClip}>Cancel</button>
        <button type="button" className="primary" onClick={saveClip}>Save clip</button>
        <PreviewButton label="Preview clip" onClick={()=>playing==='clip'?stopPreview():preview({id:'custom',...clipSelection},'clip')} disabled={busy} active={playing==='clip'}/>
      </footer>
      </section>
    </div>,document.body)}
    {error&&!clip&&<small role="alert">{error}</small>}
  </section>;
}
