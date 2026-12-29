export function shouldPlayMessageSound(user,event){const settings=user?.settings||{};return Boolean(user?.id)&&event?.sound!==false&&user.status==='online'&&String(user.id)!==String(event?.senderId)&&['dm','mention'].includes(event?.kind)&&settings.notificationSounds!==false&&!settings.quietHours&&(event.kind==='dm'?settings.notifyDMs!==false:settings.notifyMentions!==false)}
export function createNotificationSoundController({getUser,play,ready=()=>true,claim=async()=>true}){let account,seen=new Set();return async event=>{const user=getUser();if(account!==user?.id){account=user?.id;seen=new Set()}if(!shouldPlayMessageSound(user,event)||!event.messageId||!ready())return false;const key=(event.source||event.kind)+':'+event.messageId;if(seen.has(key))return false;seen.add(key);while(seen.size>500)seen.delete(seen.values().next().value);if(!await claim(user.id,key)||getUser()?.id!==user.id||!shouldPlayMessageSound(getUser(),event))return false;return play(event.kind)}}
export async function claimNotificationSound(account,key){const claim=()=>{try{const storageKey='mooted:notification-sounds:'+account,now=Date.now(),stored=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(item=>now-item.time<60000);if(stored.some(item=>item.key===key))return false;localStorage.setItem(storageKey,JSON.stringify([...stored,{key,time:now}].slice(-100)));return true}catch{return true}};if(globalThis.navigator?.locks?.request)return navigator.locks.request('mooted:notification-sound-claim',claim);return claim()}
export const notificationSounds = [
  ['classic', 'Classic'], ['soft', 'Soft chime'], ['bright', 'Bright'],
  ['pulse', 'Pulse'], ['drop', 'Drop'],
];
const presets = {
  soft: [523.25, 659.25, 783.99],
  bright: [987.77, 1318.51],
  pulse: [440, 440],
  drop: [784, 523.25],
};
export const notificationSoundKey = userId => 'mooted:notification-tone:' + userId;
export const maxNotificationClipSeconds = 2;
export const notificationSoundChanged = 'mooted-notification-sound-changed';
// `tone` is the choice saved to the account, so every app and browser follows the latest one. A clip's audio stays
// on the device it was added on; `custom:<clip id>` only plays where that very clip exists, never an older one.
// Without a saved tone (nothing chosen since it was added) the device's own choice still counts.
export function readNotificationSound(host, userId, tone='') {
  try {
    const key=notificationSoundKey(userId),id=tone?tone.split(':')[0]:host.localStorage.getItem(key)||'classic';
    if(id==='custom'){
      const clip=JSON.parse(host.localStorage.getItem(key+':custom')||'null');
      if(typeof clip?.data==='string'&&clip.data&&(!tone||tone==='custom:'+clip.id))return {...clip,id:'custom'};
    }
    return {id:notificationSounds.some(([preset])=>preset===id)?id:'classic'};
  }
  catch { return {id:'classic'}; }
}

export function createNotificationAudio(host) {
  let context, unlocked=false, cachedSource, cachedBuffer, playingClip, generation=0;
  const playing=new Set();
  const stop=()=>{
    generation++;
    for(const node of playing){
      try{node.stop()}catch{}
      node.disconnect();
    }
    playing.clear();
    playingClip=null;
  };
  const unlock=async()=>{
    try {
      const Engine=host.AudioContext||host.webkitAudioContext;
      if(!Engine)return false;
      context??=new Engine();
      if(context.state==='suspended')await context.resume();
      unlocked=context.state==='running';
      return unlocked;
    }catch{return false}
  };
  const decode=async bytes=>{
    if(!context)throw Error('Audio is unavailable in this browser.');
    return context.decodeAudioData(bytes);
  };
  return {
    unlock,decode,stop,ready:()=>unlocked&&context?.state!=='closed',
    async play(kind, selection,onEnded,volume=1){
      if(!unlocked||!context)return false;
      if(!(volume>0)){onEnded?.();return true}
      const playbackGeneration=generation;
      try {
        if(context.state==='suspended')await context.resume();
        if(playbackGeneration!==generation||context.state!=='running')return false;
        if(selection?.id==='custom'&&selection.data){
          try{
            let buffer=cachedSource===selection.data?cachedBuffer:null;
            if(!buffer){
              const bytes=Uint8Array.from(host.atob(selection.data),char=>char.charCodeAt(0));
              buffer=await decode(bytes.buffer);
              if(playbackGeneration!==generation)return false;
              cachedBuffer=buffer;
              cachedSource=selection.data;
            }
            if(playbackGeneration!==generation)return false;
            const audio=context.createBufferSource();
            audio.buffer=buffer;
            const start=Number.isFinite(selection.start)?Math.max(0,selection.start):0;
            const length=Math.min(maxNotificationClipSeconds,selection.length>0?selection.length:maxNotificationClipSeconds,buffer.duration-start);
            if(length<=0)throw Error('Empty notification clip.');
            if(playingClip)playingClip.stop();
            playingClip=audio;
            if(volume===1)audio.connect(context.destination);
            else{const level=context.createGain();level.gain.value=volume;audio.connect(level);level.connect(context.destination)}
            playing.add(audio);
            audio.onended=()=>{playing.delete(audio);audio.disconnect();if(playingClip===audio)playingClip=null;if(playbackGeneration===generation)onEnded?.()};
            audio.start(0,start,length);
            return true;
          }catch{/* Play the default if the saved audio cannot be decoded. */}
        }
        if(playbackGeneration!==generation)return false;
        const start=context.currentTime;
        const tones=Object.hasOwn(presets,selection?.id)?presets[selection.id]:kind==='mention'?[880,1174.66]:[659.25,880];
        tones.forEach((frequency,index)=>{
          const tone=context.createOscillator(),gain=context.createGain(),at=start+index*.105;
          tone.type='sine';
          tone.frequency.setValueAtTime(frequency,at);
          gain.gain.setValueAtTime(0,at);
          gain.gain.linearRampToValueAtTime(Math.max(.0011,.065*volume),at+.009);
          gain.gain.exponentialRampToValueAtTime(.001,at+.16);
          tone.connect(gain);
          gain.connect(context.destination);
          playing.add(tone);
          tone.onended=()=>{playing.delete(tone);tone.disconnect();gain.disconnect();if(index===tones.length-1&&playbackGeneration===generation)onEnded?.()};
          tone.start(at);
          tone.stop(at+.18);
        });
        return true;
      }catch{return false}
    },
    close(){stop();unlocked=false;void context?.close().catch(()=>{});context=null},
  };
}
