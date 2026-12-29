// The voice sheet on phones: who is in the call, the call buttons, and a way back to the call page.
// Games are left to larger screens, where there is room to play them.
import React from 'react';
import {ChevronRight,Headphones,HeadphoneOff,Mic,MicOff,PhoneOff,RefreshCw,ScreenShare,ScreenShareOff,Settings,SwitchCamera,Video,VideoOff,Volume2} from 'lucide-react';
import {openVoiceMemberMenu} from './voice-participant-menu.jsx';
import './phone-voice-controls.css';

const send=name=>window.dispatchEvent(new Event(name));

export function PhoneVoiceControls({call,participants,status,error,muted,deafened,cameraOn,sharingScreen,Avatar,onOpen,onSettings,onLeave,onReconnect,onClose}){
 const live=status==='In voice chat',lost=status==='Disconnected',media=globalThis.navigator?.mediaDevices;
 const button=(label,text,Icon,event,{off=false,on=false,can=true}={})=><button type="button" className={`pvc-button${off?' off':''}${on?' on':''}`} aria-label={label} aria-pressed={off||on} disabled={!live||!can} onClick={()=>send(event)}><i aria-hidden="true"><Icon/></i><span>{text}</span></button>;
 return <div className="pvc">
  <button type="button" className="pvc-call" onClick={onOpen}>
   <i aria-hidden="true"><Volume2/></i>
   <span><b>{call.channel.name}</b><small data-state={live?'live':lost?'lost':'wait'} role="status">{live?`Connected · ${participants.length} ${participants.length===1?'person':'people'}`:lost?'Disconnected':'Connecting…'}</small></span>
   <em>Open</em><ChevronRight aria-hidden="true"/>
  </button>
  {error&&<p className="pvc-error" role="alert">{error}</p>}
  {lost?<button type="button" className="pvc-reconnect" onClick={onReconnect}><RefreshCw/>Reconnect</button>:<ul className="pvc-people" aria-label="People in this call">{participants.map(person=>{
   const Quiet=person.deafened||person.serverDeafened?HeadphoneOff:person.muted||person.serverMuted?MicOff:null;
   return <li key={person.peerId}><button type="button" className={person.speaking&&!Quiet?'speaking':''} onClick={event=>{const at={clientX:event.clientX,clientY:event.clientY,preventDefault(){},stopPropagation(){}};onClose();openVoiceMemberMenu(at,person,call.community,call.channel)}}><Avatar user={person} className="pvc-avatar"/><b translate="no">{person.displayName}</b>{person.sharingScreen&&<ScreenShare aria-label="Sharing their screen"/>}{person.cameraOn&&<Video aria-label="Camera on"/>}{Quiet&&<Quiet className="quiet" aria-label={Quiet===HeadphoneOff?'Sound off':'Muted'}/>}</button></li>;
  })}</ul>}
  <div className="pvc-buttons" role="group" aria-label="Call controls">
   {button(muted?'Unmute microphone':'Mute microphone',muted?'Unmute':'Mute',muted?MicOff:Mic,'mooted-voice-mute',{off:muted,can:Boolean(media?.getUserMedia)})}
   {button(deafened?'Turn sound on':'Turn sound off','Sound',deafened?HeadphoneOff:Headphones,'mooted-voice-deafen',{off:deafened})}
   {button(cameraOn?'Turn camera off':'Turn camera on','Camera',cameraOn?Video:VideoOff,'mooted-voice-camera',{on:cameraOn,can:Boolean(media?.getUserMedia)})}
   {cameraOn&&button('Switch front and back camera','Flip',SwitchCamera,'mooted-voice-camera-flip')}
   {(sharingScreen||media?.getDisplayMedia)&&button(sharingScreen?'Stop sharing your screen':'Share your screen','Screen',sharingScreen?ScreenShareOff:ScreenShare,'mooted-voice-screen',{on:sharingScreen})}
   <button type="button" className="pvc-button" aria-label="Voice settings" onClick={onSettings}><i aria-hidden="true"><Settings/></i><span>Settings</span></button>
  </div>
  <button type="button" className="pvc-leave" onClick={onLeave}><PhoneOff/>Leave call</button>
 </div>;
}
