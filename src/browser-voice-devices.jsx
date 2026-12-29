import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import './browser-voice-devices.css';

export function BrowserVoiceDevices({settings,onChange}){
 const [devices,setDevices]=React.useState([]),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const mounted=React.useRef(false),media=navigator.mediaDevices;
 const refresh=React.useCallback(async()=>{try{const list=await media?.enumerateDevices();if(mounted.current)setDevices(list||[])}catch{if(mounted.current)setError('Could not list audio devices.')}},[media]);
 React.useEffect(()=>{mounted.current=true;refresh();media?.addEventListener('devicechange',refresh);return()=>{mounted.current=false;media?.removeEventListener('devicechange',refresh)}},[media,refresh]);
 const allow=async()=>{
  setBusy(true);setError('');
  try{const stream=await media.getUserMedia({audio:true,video:false});stream.getTracks().forEach(track=>track.stop());await refresh()}
  catch(reason){if(mounted.current)setError(reason.name==='NotAllowedError'?(window.mootedDesktop?.platform==='linux'?'Microphone access is blocked. Check your computer’s sound and privacy settings, then try again.':window.mootedDesktop?'Microphone access is blocked. Allow Mooted to use your microphone in Windows Settings › Privacy & security › Microphone, then try again.':'Microphone access was denied. Allow it in your browser’s site permissions, then try again.'):reason.name==='NotFoundError'?'No microphone was found. Connect a microphone and try again.':'Could not access your microphone. Check that it is connected and available.')}
  finally{if(mounted.current)setBusy(false)}
 };
 const inputs=devices.filter(device=>device.kind==='audioinput'),outputs=devices.filter(device=>device.kind==='audiooutput');
 const ready=inputs.some(device=>device.label),canOutput=typeof HTMLMediaElement!=='undefined'&&'setSinkId' in HTMLMediaElement.prototype;
 const field=(label,key,list,disabled=false)=><label className="setting-select browser-voice-device"><span><b>{label}</b>{disabled&&<small>Voice uses your system output device in this browser. Change it in your system settings.</small>}</span><MootedSelect aria-label={label} value={disabled?'Default':settings[key]||'Default'} disabled={disabled} onChange={event=>onChange({[key]:event.target.value})}><option value="Default">Default</option>{list.filter(device=>device.deviceId&&device.deviceId!=='default').map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`${label} ${index+1}`}</option>)}</MootedSelect></label>;
 return <>
  {!ready&&<div className="setting-action microphone-access-notice"><span><b>No microphone found</b><small>Mooted needs microphone access to list your devices.</small></span><button type="button" disabled={busy||!media?.getUserMedia} onClick={allow}>{busy?'Requesting…':'Allow microphone'}</button></div>}
  {!media?.getUserMedia&&<p role="status">Microphone access requires HTTPS and a supported browser.</p>}
  {error&&<p role="alert" className="microphone-access-error">{error}</p>}
  <div className="voice-device-fields">{field('Input device','inputDevice',inputs)}{field('Output device','outputDevice',outputs,!canOutput)}</div>
 </>;
}
