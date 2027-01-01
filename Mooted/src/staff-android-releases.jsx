// Staff dashboard › Apps › Android: upload a signed APK and publish it on the /download page. Server side: src/android-releases-api.js.
import React from 'react';
import {Upload,Download,Smartphone} from 'lucide-react';

const API='/api/staff/desktop-releases/android';
const sizeLabel=bytes=>bytes>=1024*1024?(bytes/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(bytes/1024))+' KB';
async function request(options){
  const response=await fetch(API,options),data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||(response.status===413?'That file is too large.':'Something went wrong. Please try again.'));
  return data;
}

export function StaffAndroidReleases({onBusy}){
  const [live,setLive]=React.useState(null),[picked,setPicked]=React.useState(null),[busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState(''),[message,setMessage]=React.useState(''),[dragging,setDragging]=React.useState(false);
  React.useEffect(()=>{onBusy(busy);return()=>onBusy(false)},[busy,onBusy]);
  React.useEffect(()=>{request().then(setLive).catch(reason=>setError(reason.message))},[]);
  const choose=list=>{
    const file=[...list].find(item=>/\.apk$/i.test(item.name));
    setMessage('');setPicked(file||null);setError(file||!list.length?'':'Choose the .apk file.');
  };
  const publish=async()=>{
    setBusy(true);setError('');setMessage('');
    try{
      const result=await request({method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:picked});
      setLive(result);setPicked(null);setMessage(`Version ${result.published} is live on the download page.`);
    }catch(reason){setError(reason.message)}
    finally{setBusy(false)}
  };
  const current=live?.current;
  return <section className="staff-desktop-releases">
    <h2><Smartphone aria-hidden="true"/>Android app</h2>
    <p>Publish a new APK on <a href="/download" target="_blank" rel="noreferrer">mooted.app/download</a>. Changes to Mooted itself reach the app on their own, so this is only for changes to the app, such as its icon or name. People who already have the app need to download the new version themselves.</p>
    <div className="desktop-release-live">
      <div>
        <small>Live version</small>
        <b>{current?current.version:live?'None published yet':error?'Unavailable':'Loading…'}</b>
        {current&&<span>Published {new Date(current.releaseDate).toLocaleString()}</span>}
      </div>
      {current&&<div className="desktop-release-links"><a href="/desktop/download?platform=android"><Download aria-hidden="true"/>APK</a></div>}
    </div>
    <label className={'desktop-release-drop'+(dragging?' dragging':'')+(busy?' disabled':'')}
      onDragOver={event=>{event.preventDefault();if(!busy)setDragging(true)}}
      onDragLeave={()=>setDragging(false)}
      onDrop={event=>{event.preventDefault();setDragging(false);if(!busy)choose(event.dataTransfer.files)}}>
      <Upload aria-hidden="true"/>
      <b>Drop the APK here, or click to choose it</b>
      <span>From the Android app’s release folder. It must be signed with Mooted’s key.</span>
      <input type="file" accept=".apk" disabled={busy} onChange={event=>{choose(event.target.files);event.target.value=''}}/>
    </label>
    {picked&&<div className="desktop-release-picked">
      <h3>{picked.name}</h3>
      <small>{sizeLabel(picked.size)}</small>
      <button type="button" className="desktop-release-publish" disabled={busy} onClick={publish}>{busy?'Checking and publishing…':'Check and publish'}</button>
    </div>}
    {message&&<p className="desktop-release-message" role="status">{message}</p>}
    {error&&<p role="alert">{error}</p>}
  </section>;
}
