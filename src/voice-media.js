const microphoneGains=new WeakMap();
export function setMicrophoneVolume(stream,volume=100){
  const value=Number(volume),gain=Math.max(0,Math.min(100,Number.isFinite(value)?value:100))/100;
  for(const track of stream?.getAudioTracks()||[])microphoneGains.get(track)?.gain.setTargetAtTime(gain,0,.015);
}
function volumeControlledMicrophone(stream,settings){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Context||!stream?.getAudioTracks)return stream;
  let context;
  try{
    context=new Context();
    const source=context.createMediaStreamSource(stream),gain=context.createGain(),destination=context.createMediaStreamDestination();
    source.connect(gain);gain.connect(destination);
    const track=destination.stream.getAudioTracks()[0],stop=track.stop.bind(track);
    let stopped=false;
    track.stop=()=>{if(stopped)return;stopped=true;stop();stream.getTracks().forEach(item=>item.stop());source.disconnect();gain.disconnect();void context.close().catch(()=>{})};
    microphoneGains.set(track,gain);setMicrophoneVolume(destination.stream,settings.inputVolume);
    void context.resume().catch(()=>{});
    return destination.stream;
  }catch{void context?.close().catch(()=>{});return stream}
}
export const audioConstraints=settings=>({
  echoCancellation:settings.echoCancellation!==false,
  noiseSuppression:settings.noiseCancellation!==false,
  autoGainControl:settings.autoGainControl!==false,
  ...(settings.inputDevice&&settings.inputDevice!=='Default'?{deviceId:{exact:settings.inputDevice}}:{}),
})

export async function replaceMicrophone(stream,peers,settings,muted,mediaDevices=navigator.mediaDevices,isActive=()=>true){
  const captured=volumeControlledMicrophone(await mediaDevices.getUserMedia({audio:audioConstraints(settings),video:false}),settings)
  if(!isActive()){captured.getTracks().forEach(track=>track.stop());throw new Error('Call settings changed before the microphone was ready.')}
  const next=captured.getAudioTracks()[0],previous=stream.getAudioTracks(),replaced=[]
  if(!next){captured.getTracks().forEach(track=>track.stop());throw new Error('No microphone was available.')}
  next.enabled=!muted
  try{
    for(const peer of peers.values())for(const sender of peer.getSenders())if(sender.track?.kind==='audio'){
      const old=sender.track;await sender.replaceTrack(next);replaced.push({sender,old})
    }
    if(!isActive())throw new Error('Call ended before the microphone was ready.')
    for(const track of previous)stream.removeTrack(track)
    stream.addTrack(next)
    previous.forEach(track=>track.stop())
  }catch(error){
    await Promise.allSettled(replaced.map(({sender,old})=>sender.replaceTrack(old)))
    captured.getTracks().forEach(track=>track.stop());throw error
  }
}

export async function requestMicrophone(settings,mediaDevices=globalThis.navigator?.mediaDevices){
  if(!mediaDevices?.getUserMedia)throw new Error('Microphone access requires HTTPS or localhost. Open the secure Mooted address to join a call.');
  try{return volumeControlledMicrophone(await mediaDevices.getUserMedia({audio:audioConstraints(settings),video:false}),settings)}
  catch(error){
    if(settings.inputDevice&&settings.inputDevice!=='Default'&&['NotFoundError','OverconstrainedError'].includes(error.name))
      return volumeControlledMicrophone(await mediaDevices.getUserMedia({audio:audioConstraints({...settings,inputDevice:'Default'}),video:false}),settings);
    if(error.name==='NotAllowedError')throw new Error('Microphone access is blocked. Allow microphone access in your browser site settings and your operating system privacy settings, then retry.');
    throw error;
  }
}

// Perfect negotiation: one polite peer rolls back when simultaneous offers collide.
export function negotiateVoicePeer(peer,polite,send){
  let makingOffer=false,ignoreOffer=false,answerPending=false;
  const candidates=[];
  peer.onnegotiationneeded=async()=>{
    try{
      makingOffer=true;
      await peer.setLocalDescription();
      send({description:peer.localDescription});
    }finally{makingOffer=false}
  };
  return async({description,candidate})=>{
    if(description){
      const ready=!makingOffer&&(peer.signalingState==='stable'||answerPending);
      ignoreOffer=!polite&&description.type==='offer'&&!ready;
      if(ignoreOffer)return;
      answerPending=description.type==='answer';
      try{await peer.setRemoteDescription(description)}finally{answerPending=false}
      for(const queued of candidates.splice(0))await peer.addIceCandidate(queued);
      if(description.type==='offer'){
        await peer.setLocalDescription();
        send({description:peer.localDescription});
      }
    }else if(candidate&&!ignoreOffer){
      if(peer.remoteDescription)await peer.addIceCandidate(candidate);
      else candidates.push(candidate);
    }
  };
}
