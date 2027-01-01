import React from 'react';
import {Bell,ChevronDown,Send} from 'lucide-react';
import './mobile-notifications.css';

const prompted=new Set();
const wasPrompted=key=>{try{return prompted.has(key)||Boolean(localStorage.getItem(key))}catch{return prompted.has(key)}};
const rememberPrompt=key=>{prompted.add(key);try{localStorage.setItem(key,'1')}catch{}};

function pushPlatform(){
  if(!window.isSecureContext||!('Notification' in window)||!('PushManager' in window)||!('serviceWorker' in navigator))return null;
  if(/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android')return 'android';
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  return apple&&(navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'apple':null;
}

// Chrome gives websites normal priority on Android phones, so Android puts their notifications in the list without popping
// them up. Only the person can raise that, in Android's own settings; a page can't change it or open them.
function AndroidNotificationHelp(){
  const [state,setState]=React.useState(''),[error,setError]=React.useState('');
  React.useEffect(()=>{if(state!=='sent')return;const timer=setTimeout(()=>setState(''),15000);return()=>clearTimeout(timer)},[state]);
  async function test(){
    setState('busy');setError('');
    try{
      const response=await fetch('/api/mobile-push/test',{method:'POST'});
      if(!response.ok)throw Error((await response.json().catch(()=>null))?.error||'Could not send a test. Please try again.');
      setState('sent');
    }catch(error){setError(error.message);setState('')}
  }
  return <details className="mobile-push-help" name="mobile-push-help">
    <summary><span><b>Not popping up on your screen?</b><small>Android needs one setting switched on.</small></span><ChevronDown aria-hidden="true"/></summary>
    <ol>
      <li>Send a test, then go to your home screen.</li>
      <li>Swipe down, hold your finger on the Mooted notification and tap the settings cog.</li>
      <li>Choose <b>Default</b> or <b>Alerting</b>, then turn on <b>Pop on screen</b>. On Samsung it’s called <b>Show as pop-up</b>.</li>
    </ol>
    <button type="button" onClick={test} disabled={Boolean(state)}><Send aria-hidden="true"/>{state==='busy'?'Sending…':state==='sent'?'Arriving in 5 seconds':'Send a test'}</button>
    {error&&<p role="alert">{error}</p>}
    <p>Too quiet? Check the notification volume on your phone. Newer Android versions also turn the sound down when lots arrive at once: look for <b>Notification cooldown</b> in your phone’s notification settings.</p>
  </details>;
}

export function MobileNotifications({userId,prompt=false,Toggle}){
  const platform=pushPlatform();
  // -2: the first prompt was invisible on phones for a while, yet counted as seen, so everyone is offered it once more.
  const seenKey=`mooted:${platform}-push-prompt-2:${userId}`;
  const [visible,setVisible]=React.useState(false);
  const [enabled,setEnabled]=React.useState(false);
  const [silent,setSilent]=React.useState(false);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  React.useEffect(()=>{
    if(!platform||!userId)return;
    if(prompt){
      if(Notification.permission==='default'&&!wasPrompted(seenKey)){
        rememberPrompt(seenKey);
        setVisible(true);
      }
      return;
    }
    let active=true;
    fetch('/api/mobile-push').then(response=>response.ok?response.json():null).then(async data=>{
      if(!data)return;
      const registration=await navigator.serviceWorker.getRegistration();
      const subscription=await registration?.pushManager.getSubscription();
      if(!active)return;
      if(subscription&&Notification.permission==='granted'&&!data.enabled){
        // This device is still subscribed but the server does not know it (for example after a database reset or a
        // rotated endpoint): register the existing subscription again so new alerts arrive straight away.
        const saved=await fetch('/api/mobile-push',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription)}).catch(()=>null);
        if(!active)return;
        setEnabled(Boolean(saved?.ok));
      } else setEnabled(data.enabled&&!!subscription&&Notification.permission==='granted');
      setSilent(Boolean(data.silent));
    }).catch(()=>{});
    return()=>{active=false};
  },[platform,prompt,userId,seenKey]);
  function dismiss(){
    rememberPrompt(seenKey);
    setVisible(false);
  }
  async function changeSound(on){
    setSilent(!on);setError('');
    try{
      const response=await fetch('/api/mobile-push',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({silent:!on})});
      if(!response.ok)throw Error('Could not change the sound. Please try again.');
    }catch(error){setSilent(on);setError(error.message)}
  }
  async function toggle(){
    if(busy)return;
    setBusy(true);
    setError('');
    try{
      if(enabled){
        const response=await fetch('/api/mobile-push',{method:'DELETE'});
        if(!response.ok)throw Error('Could not disable notifications.');
        setEnabled(false);setSilent(false);
        const registration=await navigator.serviceWorker.getRegistration();
        await (await registration?.pushManager.getSubscription())?.unsubscribe();
        return;
      }
      // Request permission directly from the tap, before any network work.
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission!=='granted')throw Error(platform==='android'
        ? 'Allow notifications for Mooted in your browser’s site settings and check Android’s notification settings.'
        : 'Allow Mooted notifications in your iPhone or iPad settings to enable them.');
      const response=await fetch('/api/mobile-push');
      if(!response.ok)throw Error('Could not set up notifications. Please try again.');
      const {publicKey}=await response.json();
      await navigator.serviceWorker.register('/sw.js');
      const registration=await navigator.serviceWorker.ready;
      const key=Uint8Array.from(atob(publicKey.replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));
      const existing=await registration.pushManager.getSubscription();
      const subscription=existing||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      const saved=await fetch('/api/mobile-push',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription)});
      if(!saved.ok){
        if(!existing)await subscription.unsubscribe().catch(()=>{});
        const data=await saved.json().catch(()=>null);
        throw Error(data?.error||'Could not save notifications. Please try again.');
      }
      setEnabled(true);
      dismiss();
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }
  if(!platform||prompt&&!visible)return null;
  const action=<button type="button" disabled={busy} onClick={toggle}>{busy?'Working…':enabled?'Turn off':'Enable notifications'}</button>;
  if(prompt)return <aside className="mobile-push-prompt" aria-label="Enable notifications">
    <Bell size={20}/><div><b>Get notified on this device</b><p>{platform==='android'?'Get alerts for messages, mentions and friend requests even with Mooted closed.':'Get alerts for messages, mentions and friend requests.'}</p>{error&&<p role="alert">{error}</p>}</div>
    <div className="mobile-push-actions"><button type="button" onClick={dismiss} disabled={busy}>No thanks</button>{action}</div>
  </aside>;
  return <><div className="setting-action"><span><b>{platform==='android'?'Android browser notifications':'Apple web app notifications'}</b><small>{error||'Messages, mentions and friend requests on this device.'}</small></span>{action}</div>
    {platform==='android'&&enabled&&<>
      {Toggle&&<Toggle title="Sound on this phone" description="Turn off to get phone notifications without a sound, vibration or pop-up." value={!silent} onChange={changeSound}/>}
      <AndroidNotificationHelp/>
    </>}
  </>;
}
