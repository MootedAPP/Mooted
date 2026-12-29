import React from 'react';
import {clientDetails,formatBuildDate,refinedSystem,isMootedDesktop,desktopAppName} from './client-info.js';

export function SettingsVersionInfo(){
  const [details,setDetails]=React.useState(clientDetails),[state,setState]=React.useState('idle'),[tip,setTip]=React.useState(false);
  React.useEffect(()=>{let active=true;refinedSystem(details).then(system=>{if(active&&system!==details.system)setDetails(value=>({...value,system}))});return()=>{active=false}},[]);// eslint-disable-line react-hooks/exhaustive-deps
  const desktop=isMootedDesktop();
  const [desktopVersion,setDesktopVersion]=React.useState('');
  React.useEffect(()=>{
    if(!desktop)return;
    let active=true;
    const updates=window.mootedDesktop?.updates;
    if(typeof updates?.state==='function'){
      Promise.resolve().then(()=>updates.state()).then(result=>{
        if(active&&typeof result?.current==='string')setDesktopVersion(result.current);
      }).catch(()=>{});
    }
    return ()=>{active=false};
  },[desktop]);
  const date=formatBuildDate();
  const release=desktop?(desktopVersion||date):date;
  const label=desktop?'Stable '+desktopAppName():'Stable Webapp';
  const lines=[release?label+' '+release:label,desktop?'':details.browser,details.system].filter(Boolean);
  const copy=async()=>{try{await navigator.clipboard.writeText(lines.join('\n'));setState('copied')}catch{setState('failed')}setTimeout(()=>setState('idle'),1600)};
  return <button type="button" className="settings-version-info" onClick={copy} onMouseEnter={()=>setTip(true)} onMouseLeave={()=>setTip(false)} onFocus={()=>setTip(true)} onBlur={()=>setTip(false)} aria-label={`${lines.join(', ')}. Click to copy`}>
    {(tip||state!=='idle')&&<span className="settings-version-tip" role="status">{state==='copied'?'Copied!':state==='failed'?'Could not copy':'Click to copy'}</span>}
    {lines.map(line=><span key={line}>{line}</span>)}
  </button>;
}
