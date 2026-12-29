import React from 'react';
import {audioConstraints} from './voice-media.js';

// Settings › Voice & video › Mic test: a live input level meter (no playback).
const BARS=20;

export function MicTest({settings}){
  const [running,setRunning]=React.useState(false),[starting,setStarting]=React.useState(false),[error,setError]=React.useState('');
  const bars=React.useRef(null),session=React.useRef(null),attempt=React.useRef(0);

  const paint=React.useCallback(lit=>{
    const nodes=bars.current?.children;if(!nodes)return;
    for(let index=0;index<nodes.length;index++)nodes[index].classList.toggle('lit',index<lit);
  },[]);

  const stop=React.useCallback(()=>{
    attempt.current++;
    const current=session.current;session.current=null;
    if(current){
      clearInterval(current.timer);
      current.stream.getTracks().forEach(track=>track.stop());
      try{current.source.disconnect()}catch{}
      current.context.close().catch(()=>{});
    }
    paint(0);setRunning(false);setStarting(false);
  },[paint]);

  const start=async()=>{
    setError('');
    const mediaDevices=globalThis.navigator?.mediaDevices,Context=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!mediaDevices?.getUserMedia||!Context){setError('Mic test is not available in this browser.');return}
    const id=++attempt.current;setStarting(true);
    let stream;
    try{
      try{stream=await mediaDevices.getUserMedia({audio:audioConstraints(settings||{}),video:false})}
      catch(reason){
        if(settings?.inputDevice&&settings.inputDevice!=='Default'&&['NotFoundError','OverconstrainedError'].includes(reason.name))
          stream=await mediaDevices.getUserMedia({audio:audioConstraints({...settings,inputDevice:'Default'}),video:false});
        else throw reason;
      }
    }catch(reason){
      if(id!==attempt.current)return;
      setStarting(false);
      setError(['NotAllowedError','SecurityError'].includes(reason?.name)?'Microphone access was denied. Allow it in your browser to test your mic.':reason?.name==='NotFoundError'?'No microphone was found.':'Could not start the mic test.');
      return;
    }
    if(id!==attempt.current){stream.getTracks().forEach(track=>track.stop());return}
    const context=new Context(),source=context.createMediaStreamSource(stream),analyser=context.createAnalyser();
    analyser.fftSize=1024;analyser.smoothingTimeConstant=0.4;
    source.connect(analyser);// analyser only: nothing is routed to the speakers
    context.resume?.().catch(()=>{});
    const samples=new Float32Array(analyser.fftSize);let level=0;
    // A timer keeps the meter moving even when animation frames are throttled.
    const timer=setInterval(()=>{
      analyser.getFloatTimeDomainData(samples);
      let sum=0;for(const value of samples)sum+=value*value;
      const rms=Math.sqrt(sum/samples.length),db=20*Math.log10(Math.max(rms,1e-5));
      const target=Math.min(1,Math.max(0,(db+60)/50));// -60 dB → silent, -10 dB → full
      level=target>level?target:level*0.85+target*0.15;
      paint(Math.round(level*BARS));
    },50);
    stream.getAudioTracks()[0]?.addEventListener('ended',stop);
    session.current={stream,context,source,timer};
    setStarting(false);setRunning(true);
  };

  // Stop when leaving the page, the settings tab or settings altogether.
  React.useEffect(()=>{
    const leave=()=>stop();
    window.addEventListener('pagehide',leave);
    return()=>{window.removeEventListener('pagehide',leave);stop()};
  },[stop]);
  // Stop if the device or processing options change mid-test, so the next run uses them.
  const key=`${settings?.inputDevice}|${settings?.echoCancellation}|${settings?.noiseCancellation}|${settings?.autoGainControl}`;
  const previousKey=React.useRef(key);
  React.useEffect(()=>{if(previousKey.current===key)return;previousKey.current=key;if(session.current)stop()},[key,stop]);

  const active=running||starting;
  return <section className="mic-test">
    <h2>Mic test</h2>
    <div className={`mic-test-box${running?' running':''}`}>
      <div className="mic-test-bars" ref={bars} aria-hidden="true">{Array.from({length:BARS},(_,index)=><i key={index}/>)}</div>
      <button type="button" className="mic-test-button" aria-label={active?'Stop mic test':'Start mic test'} title={active?'Stop mic test':'Start mic test'} aria-pressed={active} onClick={active?stop:start}>
        {active?<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.2-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6Z"/></svg>}
      </button>
    </div>
    {error&&<p className="mic-test-error" role="alert">{error}</p>}
  </section>;
}
