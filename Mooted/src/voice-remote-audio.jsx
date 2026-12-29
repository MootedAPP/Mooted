import React from 'react';
export const VoiceRemoteAudio=React.memo(function VoiceRemoteAudio({stream,muted,volume,sink,onError,onBlocked}) {
 const ref=React.useRef(null);
 React.useEffect(()=>{
  const element=ref.current;let active=true;
  const play=()=>{if(active&&element.paused)element.play().catch(error=>{if(active&&error.name==='NotAllowedError')onBlocked?.(true)})};
  const heard=()=>onBlocked?.(false);element.addEventListener('playing',heard);
  element.srcObject=stream;
  // Mobile browsers may block the first remote stream until a touch gesture.
  // Retry on interaction and when returning to the call, without recapturing audio.
  const visible=()=>{if(document.visibilityState==='visible')play()};
  document.addEventListener('pointerdown',play);
  document.addEventListener('keydown',play);
  document.addEventListener('visibilitychange',visible);
  play();
  return()=>{active=false;heard();element.removeEventListener('playing',heard);document.removeEventListener('pointerdown',play);document.removeEventListener('keydown',play);document.removeEventListener('visibilitychange',visible);element.pause();element.srcObject=null};
 },[stream]);
 React.useEffect(()=>{ref.current.volume=volume},[volume]);
 React.useEffect(()=>{const element=ref.current;if(element.setSinkId&&element.sinkId!==sink)element.setSinkId(sink).catch(()=>onError('Could not switch audio output.'))},[sink,onError]);
 return <audio ref={ref} autoPlay playsInline muted={muted}/>;
});
