import {PROFILE_BANNERS_ENABLED} from './features.js';
import React from 'react';
import './plus.css';
import {LIVE_UPDATE_EVENT} from './live-updates.js';
const refresh=()=>window.dispatchEvent(new Event(LIVE_UPDATE_EVENT));
async function request(url,options){const response=await fetch(url,options);const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Could not save changes.');refresh();return data;}
export function PlusBannerEditor(props){return PROFILE_BANNERS_ENABLED?<PlusBannerEditorPanel {...props}/>:null}
function PlusBannerEditorPanel({user}){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[banner,setBanner]=React.useState(user.bannerUrl||'');React.useEffect(()=>setBanner(user.bannerUrl||''),[user.bannerUrl]);
 const save=async(file)=>{setBusy(true);setError('');try{if(file){const form=new FormData();form.append('banner',file);const data=await request('/api/me/banner',{method:'POST',body:form});setBanner(data.user.bannerUrl)}else{await request('/api/me/banner',{method:'DELETE'});setBanner('')}}catch(e){setError(e.message)}finally{setBusy(false)}};
 const input=React.useRef(null);
 return <div className="plus-banner-editor profile-media-editor"><b>Banner</b><div className="profile-media-buttons"><button type="button" className="profile-media-change" disabled={busy} onClick={()=>input.current?.click()}>Change banner</button><button type="button" className="profile-media-remove" disabled={busy||!banner} onClick={()=>save(null)}>Remove banner</button></div><input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={e=>{if(e.target.files[0])save(e.target.files[0]);e.target.value=''}}/>{busy&&<small>Saving…</small>}{error&&<small role="alert">{error}</small>}</div>
}
