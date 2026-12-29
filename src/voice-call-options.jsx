import {MootedSelect} from './mooted-select.jsx';
import {MobileAppSheet} from './mobile-app-sheet.jsx';
import React from 'react'
import {Settings,Volume2,Mic,Monitor} from 'lucide-react'

export function VoiceCallOptions({state,onOpenSettings,onClose,portalTarget}){
  const [devices,setDevices]=React.useState([]),[error,setError]=React.useState('')
  const settings=state.callSettings||{}
  React.useEffect(()=>{
    let active=true
    const load=()=>{if(!navigator.mediaDevices?.enumerateDevices){setError('Audio device selection is unavailable on this device.');return}return navigator.mediaDevices.enumerateDevices().then(list=>{if(active)setDevices(list)}).catch(()=>{if(active)setError('Could not list audio devices.')})}
    load();navigator.mediaDevices?.addEventListener('devicechange',load)
    return()=>{active=false;navigator.mediaDevices?.removeEventListener('devicechange',load)}
  },[])
  const update=patch=>window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:patch}))
  const deviceSelect=(kind,label,key,Icon)=><label><span><Icon/>{label}</span><MootedSelect aria-label={label} value={settings[key]||'Default'} disabled={key==='outputDevice'&&!('setSinkId' in HTMLMediaElement.prototype)} onChange={event=>update({[key]:event.target.value})}><option value="Default">System default</option>{devices.filter(device=>device.kind===kind&&device.deviceId!=='default'&&device.deviceId!=='communications').map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`${label} ${index+1}`}</option>)}</MootedSelect></label>
  return <MobileAppSheet title="Call settings" kind="voice" onClose={onClose} portalTarget={portalTarget}><div className="voice-options-menu voice-call-settings">
    <header><b>Call settings</b><span>Changes apply to this call</span></header>
    {deviceSelect('audioinput','Microphone','inputDevice',Mic)}
    {deviceSelect('audiooutput','Audio output','outputDevice',Volume2)}
    <label><span><Volume2/>Listening volume <b>{settings.outputVolume??100}%</b></span><input aria-label="Listening volume" type="range" min="0" max="100" value={settings.outputVolume??100} onChange={event=>update({outputVolume:Number(event.target.value)})}/></label>
    {[['noiseCancellation','Noise suppression'],['echoCancellation','Echo cancellation'],['autoGainControl','Automatic mic level']].map(([key,label])=><label className="voice-setting-switch" key={key}><span>{label}</span><input type="checkbox" checked={settings[key]!==false} onChange={event=>update({[key]:event.target.checked})}/></label>)}
    <label><span><Monitor/>Screen share resolution</span><MootedSelect aria-label="Screen share resolution" value={state.quality||'1080'} onChange={event=>window.dispatchEvent(new CustomEvent('mooted-voice-quality',{detail:event.target.value}))}><option value="720">720p</option><option value="1080">1080p</option><option value="1440">1440p</option><option value="2160">4K</option></MootedSelect></label>
    <label><span><Monitor/>Screen share frame rate</span><MootedSelect aria-label="Screen share frame rate" value={String(state.shareFps||30)} onChange={event=>window.dispatchEvent(new CustomEvent('mooted-voice-framerate',{detail:event.target.value}))}><option value="30">30 fps</option><option value="60">60 fps</option><option value="120">120 fps</option></MootedSelect></label>
    <small>Changes apply immediately, even while you are sharing. Higher settings need a faster connection and a screen that supports them.</small>
    {error&&<p role="alert">{error}</p>}
    <button type="button" onClick={()=>{onClose();onOpenSettings()}}><Settings/>All voice &amp; video settings</button>
  </div></MobileAppSheet>
}
