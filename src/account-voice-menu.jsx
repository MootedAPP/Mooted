// The small arrows beside the microphone and speaker in the account bar, and the menus they open.
import React from 'react';
import {createPortal} from 'react-dom';
import {Check,ChevronRight,ChevronDown,Settings} from 'lucide-react';
import './account-voice-menu.css';

const PROFILES=[
 {id:'clear',label:'Clear voice',help:'Reduces noise and echo, and evens out your volume',set:{noiseCancellation:true,echoCancellation:true,autoGainControl:true}},
 {id:'studio',label:'Studio',help:'Sends your microphone as it is',set:{noiseCancellation:false,echoCancellation:false,autoGainControl:false}},
];
const profileOf=settings=>PROFILES.find(profile=>Object.entries(profile.set).every(([key,value])=>(settings[key]!==false)===value));
const canPickOutput=typeof HTMLMediaElement!=='undefined'&&'setSinkId' in HTMLMediaElement.prototype;

export function AccountVoiceMenu({kind,active,settings,onSave,onOpenSettings}){
 const input=kind==='input',[open,setOpen]=React.useState(false),trigger=React.useRef(null),name=input?'Microphone options':'Speaker options';
 return <><button ref={trigger} type="button" className={`account-voice-more${active?' voice-control-active':''}${open?' open':''}`} aria-label={name} title={open?undefined:name} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><ChevronDown/></button>
  {open&&<Menu input={input} name={name} trigger={trigger} settings={settings} onSave={onSave} onClose={()=>setOpen(false)} onOpenSettings={onOpenSettings}/>}</>;
}

function Menu({input,name,trigger,settings,onSave,onClose,onOpenSettings}){
 const root=React.useRef(null),[spot,setSpot]=React.useState(null),[page,setPage]=React.useState(''),[devices,setDevices]=React.useState([]),[error,setError]=React.useState('');
 const volumeKey=input?'inputVolume':'outputVolume',deviceKey=input?'inputDevice':'outputDevice',[level,setLevel]=React.useState(settings[volumeKey]??100),unsaved=React.useRef(null);
 const media=globalThis.navigator?.mediaDevices,list=devices.filter(device=>device.kind===(input?'audioinput':'audiooutput')&&device.deviceId&&!['default','communications'].includes(device.deviceId));
 const save=patch=>Promise.resolve(onSave(patch)).then(()=>setError(''),()=>setError('Could not save this. Try again.'));
 const apply=patch=>{window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:patch}));save(patch)};
 const load=React.useCallback(()=>media?.enumerateDevices?.().then(setDevices).catch(()=>{}),[media]);
 React.useEffect(()=>{load();media?.addEventListener?.('devicechange',load);return()=>media?.removeEventListener?.('devicechange',load)},[load,media]);
 const commit=()=>{if(unsaved.current===null)return;const value=unsaved.current;unsaved.current=null;save({[volumeKey]:value})};
 const latest=React.useRef(commit);latest.current=commit;React.useEffect(()=>()=>latest.current(),[]);
 React.useLayoutEffect(()=>{const put=()=>{const at=trigger.current?.getBoundingClientRect(),box=root.current?.getBoundingClientRect();if(at&&box)setSpot({left:Math.max(8,Math.min(at.left+at.width/2-box.width/2,innerWidth-box.width-8)),bottom:innerHeight-at.top+10})};put();window.addEventListener('resize',put);return()=>window.removeEventListener('resize',put)},[]);
 React.useEffect(()=>{root.current?.querySelector('button')?.focus({preventScroll:true})},[]);
 React.useEffect(()=>{
  const away=event=>{if(!root.current?.contains(event.target)&&!trigger.current?.contains(event.target))onClose()};
  const key=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(page)setPage('');else{onClose();trigger.current?.focus()}return}
   if(event.target.type==='range')return;
   if(event.key==='ArrowLeft'&&page){event.preventDefault();setPage('');return}
   if(event.key==='ArrowRight'&&event.target.dataset?.page){event.preventDefault();setPage(event.target.dataset.page);return}
   const step={ArrowDown:1,ArrowUp:-1}[event.key];if(!step||!root.current?.contains(event.target))return;event.preventDefault();
   const group=event.target.closest('.voice-pop-list')||root.current.querySelector('.voice-pop-main'),items=[...group.querySelectorAll('button,input')];items[(items.indexOf(event.target)+step+items.length)%items.length]?.focus();
  };
  document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',key,true)};
 });
 const chosen=settings[deviceKey]||'Default',deviceLabel=chosen==='Default'?'System default':list.find(device=>device.deviceId===chosen)?.label||'A device that is not connected',profile=profileOf(settings);
 const row=(id,title,detail)=><button type="button" role="menuitem" data-page={id} aria-haspopup="menu" aria-expanded={page===id} className={page===id?'on':''} onMouseEnter={()=>setPage(id)} onClick={()=>setPage(id)}><span><b>{title}</b><small>{detail}</small></span><ChevronRight/></button>;
 const choice=(key,label,on,pick,help)=><button type="button" role="menuitemradio" aria-checked={on} key={key} onClick={pick}><span><b>{label}</b>{help&&<small>{help}</small>}</span>{on&&<Check/>}</button>;
 const locked=list.length>0&&!list.some(device=>device.label)||!list.length;
 const allow=async()=>{try{const stream=await media.getUserMedia({audio:true});stream.getTracks().forEach(track=>track.stop());await load()}catch{setError('Microphone access is blocked. Allow it in your browser or system settings.')}};
 return createPortal(<div ref={root} className="voice-pop" role="menu" aria-label={name} style={spot||{visibility:'hidden',left:0,bottom:0}}>
  <div className="voice-pop-main">
   {row('device',input?'Input device':'Output device',deviceLabel)}
   {input&&row('profile','Input profile',profile?.label||'Custom')}
   <hr/>
   <label className="voice-pop-volume" onMouseEnter={()=>setPage('')}><span><b>{input?'Input volume':'Output volume'}</b><output>{level}%</output></span><input type="range" min="0" max="100" value={level} style={{'--at':`${level}%`}} aria-valuetext={`${level} percent`} onChange={event=>{const next=event.target.valueAsNumber;setLevel(next);unsaved.current=next;window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:{[volumeKey]:next}}))}} onPointerUp={commit} onKeyUp={commit} onBlur={commit}/></label>
   <hr/>
   <button type="button" role="menuitem" className="voice-pop-settings" onMouseEnter={()=>setPage('')} onClick={()=>{onClose();onOpenSettings()}}><Settings/><b>Voice settings</b></button>
   {error&&<p role="alert">{error}</p>}
  </div>
  {page&&<div className={`voice-pop-list ${page}`} role="menu" aria-label={page==='profile'?'Input profile':input?'Input device':'Output device'}>
   {page==='profile'?<>{PROFILES.map(item=>choice(item.id,item.label,profile?.id===item.id,()=>apply(item.set),item.help))}{choice('custom','Custom',!profile,()=>{onClose();onOpenSettings()},'Choose each option in Voice settings')}</>
    :<>{choice('Default','System default',chosen==='Default',()=>apply({[deviceKey]:'Default'}))}
     {(input||canPickOutput)&&list.filter(device=>device.label).map(device=>choice(device.deviceId,device.label,chosen===device.deviceId,()=>apply({[deviceKey]:device.deviceId})))}
     {!input&&!canPickOutput?<p>Change your speakers in your system settings. This browser does not let apps choose them.</p>:locked&&(media?.getUserMedia?<button type="button" role="menuitem" onClick={allow}><span><b>Show my devices</b><small>Needs access to your microphone</small></span></button>:<p>Devices cannot be listed here.</p>)}</>}
  </div>}
 </div>,document.body);
}
