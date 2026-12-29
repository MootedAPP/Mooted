import React from 'react';
import {streamerMode} from './streamer-mode.js';
import {
  claimNotificationSound,
  createNotificationAudio,
  createNotificationSoundController,
  notificationSoundChanged,
  notificationSoundKey,
  notificationSounds,
  readNotificationSound,
} from './notification-sound.js';

export function useMessageNotificationSound(user){
  const latest=React.useRef(user);
  latest.current=user;
  React.useEffect(()=>{
    const audio=createNotificationAudio(window);
    const controller=createNotificationSoundController({
      // Streamer mode can mute sounds.
      getUser:()=>{const user=latest.current;return user&&streamerMode().muteSounds?{...user,settings:{...user.settings,notificationSounds:false}}:user},
      play:kind=>audio.play(kind,readNotificationSound(window,latest.current?.id,latest.current?.settings?.notificationTone),undefined,(latest.current?.settings?.notificationVolume??100)/100),
      ready:()=>audio.ready(),
      claim:claimNotificationSound,
    });
    const unlock=()=>{void audio.unlock()};
    // Starting the sound system takes a moment, so it waits for a pause in the typing.
    let soon=0;const unlockSoon=()=>{if(audio.ready())return;clearTimeout(soon);soon=setTimeout(unlock,400)};
    const receive=event=>{void controller(event.detail).catch(()=>{})};
    const stop=()=>audio.stop();
    const storageChanged=event=>{
      const key=notificationSoundKey(latest.current?.id);
      if(!event.key||event.key===key||event.key===key+':custom')stop();
    };
    window.addEventListener('pointerdown',unlock,true);
    window.addEventListener('keydown',unlockSoon,true);
    window.addEventListener('mooted-message-notification',receive);
    window.addEventListener(notificationSoundChanged,stop);
    window.addEventListener('storage',storageChanged);
    if(navigator.userActivation?.hasBeenActive)unlock();
    return ()=>{
      window.removeEventListener('pointerdown',unlock,true);
      window.removeEventListener('keydown',unlockSoon,true);
      clearTimeout(soon);
      window.removeEventListener('mooted-message-notification',receive);
      window.removeEventListener(notificationSoundChanged,stop);
      window.removeEventListener('storage',storageChanged);
      audio.close();
    };
  },[user?.id]);
  // Someone who already went back from a custom sound here, before the choice was saved to the account:
  // save it now, so their other apps stop playing the old one.
  const id=user?.id,tone=user?.settings?.notificationTone;
  React.useEffect(()=>{
    if(!id||tone!=='')return;
    let preset;try{const key=notificationSoundKey(id);preset=localStorage.getItem(key+':custom')&&localStorage.getItem(key)}catch{}
    if(notificationSounds.some(([sound])=>sound===preset))void fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({notificationTone:preset})}).catch(()=>{});
  },[id,tone]);
}
