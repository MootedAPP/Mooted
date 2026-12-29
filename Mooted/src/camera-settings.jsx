import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import './camera-settings.css';

export function CameraSettings({settings,onSave}){
 const [devices,setDevices]=React.useState([]),[busy,setBusy]=React.useState(false),[testing,setTesting]=React.useState(false),[error,setError]=React.useState('');
 const stream=React.useRef(null),video=React.useRef(null),generation=React.useRef(0),mounted=React.useRef(false),media=navigator.mediaDevices;
 const stop=()=>{generation.current++;stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;if(video.current)video.current.srcObject=null;setTesting(false);setBusy(false)};
 const refresh=React.useCallback(async()=>{try{const list=await media?.enumerateDevices();if(mounted.current)setDevices((list||[]).filter(device=>device.kind==='videoinput'))}catch{}},[media]);
 React.useEffect(()=>{mounted.current=true;refresh();media?.addEventListener('devicechange',refresh);return()=>{mounted.current=false;generation.current++;stream.current?.getTracks().forEach(track=>track.stop());media?.removeEventListener('devicechange',refresh)}},[media,refresh]);
 React.useEffect(()=>{if(video.current)video.current.srcObject=testing?stream.current:null},[testing]);
 const capture=async preview=>{
  stop();const request=++generation.current;setBusy(true);setError('');
  try{
   const height=parseInt(settings.cameraQuality)||1080;
   const captured=await media.getUserMedia({audio:false,video:{height:{ideal:height},width:{ideal:Math.round(height*16/9)},...(settings.cameraDevice&&settings.cameraDevice!=='Default'?{deviceId:{exact:settings.cameraDevice}}:{})}});
   if(!mounted.current||request!==generation.current){captured.getTracks().forEach(track=>track.stop());return}
   if(preview){stream.current=captured;setTesting(true)}else captured.getTracks().forEach(track=>track.stop());
   await refresh();
  }catch(reason){if(mounted.current&&request===generation.current)setError(reason.name==='NotAllowedError'?'Camera access was denied. Allow it in your browser or system privacy settings, then try again.':reason.name==='NotFoundError'?'No camera found. Connect a camera and try again.':'Could not start this camera. Check that it is connected and not in use.')}
  finally{if(mounted.current&&request===generation.current)setBusy(false)}
 };
 const available=Boolean(media?.getUserMedia);
 return <div className="camera-settings">
  {!window.mootedDesktop&&!devices.some(device=>device.label)&&<div className="setting-action"><span><b>No camera found</b><small>Mooted needs camera access to list your devices.</small></span><button type="button" disabled={busy||!available} onClick={()=>capture(false)}>{busy?'Requesting…':'Allow camera'}</button></div>}
  {!available&&<p role="status">Camera access requires HTTPS and a supported browser.</p>}
  <label className="setting-select browser-voice-device"><span><b>Camera</b></span><MootedSelect aria-label="Camera" value={settings.cameraDevice||'Default'} onChange={event=>{stop();onSave({cameraDevice:event.target.value})}}><option value="Default">Default</option>{devices.filter(device=>device.deviceId).map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`Camera ${index+1}`}</option>)}</MootedSelect></label>
  <div className="camera-test-controls"><label><span>Mirror camera</span><input type="checkbox" checked={settings.mirrorCamera!==false} onChange={event=>onSave({mirrorCamera:event.target.checked})}/></label><button type="button" disabled={busy||!available} onClick={()=>testing?stop():capture(true)}>{busy?'Starting…':testing?'Stop camera test':'Start camera test'}</button></div>
  {testing&&<video ref={video} className="camera-settings-preview" autoPlay playsInline muted style={{transform:settings.mirrorCamera!==false?'scaleX(-1)':undefined}}/>}
  {error&&<p role="alert" className="microphone-access-error">{error}</p>}
 </div>;
}
