// Streamer mode's settings page and the button in the top bar while it is on (logic: streamer-mode.js).
import React from 'react';
import {Radio} from 'lucide-react';
import {dismissStreamerMode,useStreamerMode} from './streamer-mode.js';
import './streamer-mode.css';

const REASONS={manual:'Streamer mode is on.',live:'On because you’re live on Twitch.',software:'On because your streaming software is open.'};

export function StreamerModeButton({user}){
  if(!useStreamerMode(user).on)return null;
  return <button type="button" className="streamer-mode-button" title="Streamer mode is on" aria-label="Streamer mode is on. Open its settings" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-settings',{detail:'streamer'}))}><Radio aria-hidden="true"/></button>;
}

export function StreamerModeSettings({user,control,Section,onSave}){
  const mode=useStreamerMode(user),desktop=Boolean(window.mootedDesktop?.settings);
  return <div className="account-sections">
    <Section id="streamer-main" title="Streamer mode">
      {control('streamingPrivacy','Turn on streamer mode','Hide private details before you stream or share your screen.')}
      {control('streamingAuto','Turn on by itself when I stream',desktop?'While you’re live on your connected Twitch account, or OBS, Streamlabs or XSplit is open on this PC.':'While you’re live on your connected Twitch account.')}
      {mode.on&&<div className="streamer-mode-status" role="status"><Radio aria-hidden="true"/><span>{REASONS[mode.why]}</span><button type="button" onClick={()=>{dismissStreamerMode();if(user.settings.streamingPrivacy)onSave({streamingPrivacy:false}).catch(()=>{})}}>Turn off</button></div>}
    </Section>
    <Section id="streamer-hides" title="While it’s on">
      {control('streamingHideDetails','Hide personal details','Covers your email, connected accounts, devices, security codes, gift links and webhook addresses.')}
      {control('streamingHideInvites','Hide invite links','You can still copy and open them.')}
      {control('streamingMuteSounds','Mute sounds','Messages and call changes are silent.')}
      {control('streamingQuiet','Hide notifications','No message pop-ups from the desktop app.')}
    </Section>
  </div>;
}
