// User Settings › Game overlay. Only in versions of the Windows app that have the overlay.
import React from 'react';
import {MicOff} from 'lucide-react';
import {Section,Toggle,useDesktopSettings} from './desktop-settings.jsx';
import {MootedSelect} from './mooted-select.jsx';
import './desktop-overlay-settings.css';

export const hasGameOverlay=()=>typeof window!=='undefined'&&Boolean(window.mootedDesktop?.overlay&&window.mootedDesktop?.settings);
const CORNERS=[['top-left','Top left'],['top-right','Top right'],['bottom-left','Bottom left'],['bottom-right','Bottom right']];

// The shortcut for a key press; '' while only Ctrl, Alt or Shift is down, null for one that can't be used. The app has
// the same rule: F keys, or letters and numbers with Ctrl or Alt.
export function overlayShortcut(event){
  if(['Control','Shift','Alt','Meta'].includes(event.key))return '';
  const key=/^F(?:[1-9]|1\d|2[0-4])$/.test(event.code)?event.code:/^Key[A-Z]$/.test(event.code)?event.code.slice(3):/^Digit\d$/.test(event.code)?event.code.slice(5):null;
  if(!key||event.metaKey||(!/^F\d/.test(key)&&!event.ctrlKey&&!event.altKey))return null;
  return [event.ctrlKey&&'Ctrl',event.altKey&&'Alt',event.shiftKey&&'Shift',key].filter(Boolean).join('+');
}

function ShortcutButton({value,onChange}){
  const [listening,setListening]=React.useState(false),[bad,setBad]=React.useState(false);
  return <div className="overlay-shortcut">
    <button type="button" className={listening?'listening':''} aria-label={`Shortcut: ${value}. Change it`} onClick={()=>{setListening(!listening);setBad(false)}} onBlur={()=>setListening(false)} onKeyDown={event=>{
      if(!listening||event.key==='Tab')return;
      event.preventDefault();event.stopPropagation();
      if(event.key==='Escape'){setListening(false);return}
      const next=overlayShortcut(event);
      if(next===''||event.repeat)return;
      if(next===null){setBad(true);return}
      setBad(false);setListening(false);onChange(next);
    }}>{listening?'Press the keys…':value.replaceAll('+',' + ')}</button>
    {bad&&<small role="alert">Use an F key, or a letter or number with Ctrl or Alt.</small>}
  </div>;
}

const PEOPLE=[['Robin',true],['Ari',false],['Miles',false]];
function Preview({state}){
  const [across,down]=state.overlayCorner.split('-').reverse();
  return <div className="overlay-preview" aria-hidden="true">
    {state.overlayVoice&&<ul style={{opacity:state.overlayOpacity/100}}>{PEOPLE.filter(([,talking])=>talking||!state.overlaySpeakingOnly).map(([name,talking],index)=><li key={name} className={talking?'talking':''}><i>{name[0]}</i><span>{name}{index===2&&<MicOff/>}</span></li>)}</ul>}
    {state.overlayMessages&&<p className={`${down} ${across}`} style={{opacity:state.overlayOpacity/100}}><i>S</i><span><b>Sasha</b>One more round?</span></p>}
  </div>;
}

export function GameOverlaySettings(){
  const {state,error,change}=useDesktopSettings(),[opacity,setOpacity]=React.useState(null);
  if(!state)return <p className="desktop-settings-loading">Loading…</p>;
  const off=!state.overlay||!state.overlayAvailable,shown=opacity??state.overlayOpacity,save=()=>{if(opacity!==null){change({overlayOpacity:opacity});setOpacity(null)}};
  return <div className="account-sections desktop-settings overlay-settings">
    <Section id="overlay-main" title="Game overlay">
      <Toggle title="Turn on the game overlay" description="See who's talking and your new messages on top of the game you're playing." value={state.overlay} disabled={!state.overlayAvailable} onChange={value=>change({overlay:value})}/>
      <Preview state={{...state,overlayOpacity:shown}}/>
      <p className="overlay-note">Set your game to borderless or windowed. A game in exclusive full screen covers the overlay. Mooted doesn't change or add anything to your games.</p>
    </Section>
    <Section id="overlay-shortcut" title="Shortcut">
      <div className={'overlay-row'+(off?' is-disabled':'')}><span><b>Use the overlay</b><small>Press it in a game to mute, leave the call, reply or move things. Press it again to go back to your game.</small></span><ShortcutButton value={state.overlayKey} onChange={overlayKey=>change({overlayKey})}/></div>
      {state.overlay&&state.overlayKeyTaken&&<p className="overlay-note bad" role="alert">Another program is using {state.overlayKey.replaceAll('+',' + ')}. Choose a different one.</p>}
    </Section>
    <Section id="overlay-voice" title="Voice">
      <Toggle title="Show people in your call" description="To move the list, use the shortcut in a game and drag it." value={state.overlayVoice} disabled={off} onChange={value=>change({overlayVoice:value})}/>
      <Toggle title="Only show who's talking" description="People appear while they speak." value={state.overlaySpeakingOnly} disabled={off||!state.overlayVoice} onChange={value=>change({overlaySpeakingOnly:value})}/>
    </Section>
    <Section id="overlay-messages" title="Messages">
      <Toggle title="Show new messages" description="Direct messages and mentions show in the overlay instead of as Windows notifications. Do Not Disturb and muted chats stay quiet." value={state.overlayMessages} disabled={off} onChange={value=>change({overlayMessages:value})}/>
      <div className={'overlay-row'+(off||!state.overlayMessages?' is-disabled':'')}><span><b>Where they show</b></span><MootedSelect aria-label="Where messages show" value={state.overlayCorner} disabled={off||!state.overlayMessages} onChange={event=>change({overlayCorner:event.target.value})}>{CORNERS.map(([value,name])=><option key={value} value={value}>{name}</option>)}</MootedSelect></div>
    </Section>
    <Section id="overlay-look" title="Appearance">
      <label className={'overlay-row'+(off?' is-disabled':'')}><span><b>Visibility</b><small>Lower lets more of the game through.</small></span><span className="overlay-range"><input type="range" min="20" max="100" step="5" value={shown} disabled={off} onChange={event=>setOpacity(Number(event.target.value))} onPointerUp={save} onKeyUp={save} onBlur={save}/><output>{shown}%</output></span></label>
    </Section>
    <Section id="overlay-games" title="Games">
      {state.overlayGames?.length?state.overlayGames.map(game=><Toggle key={game.name} title={game.name} description={game.on?'Overlay on':'Overlay off'} value={game.on} disabled={off} onChange={on=>change({overlayGame:{name:game.name,on}})}/>):<p className="overlay-note">Games show here once you've played them with the overlay on, so you can turn it off for some.</p>}
    </Section>
    {error&&<p role="alert">{error}</p>}
  </div>;
}
