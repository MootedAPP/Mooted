import React from 'react';
import './voice-volume-settings.css';

function VolumeSlider({label,setting,value=100,onSave}){
 const [level,setLevel]=React.useState(value),pending=React.useRef(null),id=React.useId();
 React.useEffect(()=>{setLevel(value)},[value]);
 const commit=()=>{if(pending.current==null)return;const next=pending.current;pending.current=null;onSave({[setting]:next})};
 return <div className="voice-volume-slider" style={{'--volume-level':`${level}%`}}>
  <label htmlFor={id}>{label}<output htmlFor={id}>{level}%</output></label>
  <div className="voice-volume-ticks" aria-hidden="true">{[0,25,50,75,100].map(tick=><span key={tick}>{tick}%</span>)}</div>
  <input id={id} type="range" min="0" max="100" step="1" value={level} aria-valuetext={`${level} percent`} onChange={event=>{const next=event.target.valueAsNumber;setLevel(next);pending.current=next;window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:{[setting]:next}}))}} onPointerUp={commit} onPointerCancel={commit} onKeyUp={commit} onBlur={commit}/>
 </div>;
}
export function VoiceVolumeSettings({settings,onSave}){
 return <div className="voice-volume-settings"><VolumeSlider label="Input volume" setting="inputVolume" value={settings.inputVolume??100} onSave={onSave}/><VolumeSlider label="Output volume" setting="outputVolume" value={settings.outputVolume??100} onSave={onSave}/></div>;
}
