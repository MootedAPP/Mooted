import {clientId} from './client-id.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {ThemeLibrary} from './theme-library.jsx';
import {Palette,Plus,Check,Trash2,X,Moon,Sun,Shuffle} from 'lucide-react';
import {colourPresets,validColourTheme,themeGradient,themeVariables,encodeSharedTheme,decodeSharedTheme} from './colour-themes.js';
const resetPreview=()=>window.dispatchEvent(new CustomEvent('mooted-colour-theme-preview',{detail:{reset:true}}));
const openEditor=value=>window.dispatchEvent(new CustomEvent('mooted-open-colour-editor',{detail:{value}}));
export function ColourThemeSettings({user,onSave,onOpenPlus,onExplore}){
 const saved=user.settings?.colourTheme||null,[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const choose=async theme=>{setBusy(true);setError('');try{await onSave({colourTheme:theme})}catch(e){setError(e.message||'Could not save theme.')}finally{setBusy(false)}};
 return <><section className="colour-theme-settings"><header><span><Palette/><h2>Colour themes</h2></span></header><p>Pastel themes use Light. Richer colours use Dark.</p><div className="colour-theme-swatches" aria-label="Preset colour themes"><button type="button" className={!saved?'selected':''} disabled={busy} aria-label="Default colours" aria-pressed={!saved} onClick={()=>choose(null)}><Palette/>{!saved&&<Check/>}<span>Default</span></button>{colourPresets.map(theme=><button type="button" key={theme.id} disabled={busy} style={{background:themeGradient(theme)}} className={saved?.id===theme.id?'selected':''} title={theme.name} aria-label={theme.name} aria-pressed={saved?.id===theme.id} onClick={()=>choose(theme)}>{saved?.id===theme.id&&<Check/>}<span>{theme.name}</span></button>)}</div>{error&&<p className="colour-theme-error" role="alert">{error}</p>}</section>
 <ThemeLibrary user={user} onSave={onSave} onOpenPlus={onOpenPlus} onExplore={onExplore}/></>;
}

function hexHsv(hex){let [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b),h=!d?0:v===r?((g-b)/d+6)%6:v===g?(b-r)/d+2:(r-g)/d+4;return [h*60,v?d/v:0,v]}
function hsvHex(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return '#'+f(5)+f(3)+f(1)}
function ThemeColourPicker({colour,onChange,disabled}){
 const [hsv,setHsv]=React.useState(()=>hexHsv(colour));const latest=React.useRef(hsv);
 React.useEffect(()=>{if(hsvHex(...latest.current).toLowerCase()!==colour.toLowerCase()){const next=hexHsv(colour);latest.current=next;setHsv(next)}},[colour]);
 const change=next=>{latest.current=next;setHsv(next);onChange(hsvHex(...next))};
 const point=e=>{const r=e.currentTarget.getBoundingClientRect();change([latest.current[0],Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))])};
 return <><div className="theme-saturation" role="group" aria-label="Colour saturation and brightness" style={{backgroundColor:hsvHex(hsv[0],1,1)}} onPointerDown={e=>{if(disabled)return;e.currentTarget.setPointerCapture(e.pointerId);point(e)}} onPointerMove={e=>{if(!disabled&&e.currentTarget.hasPointerCapture(e.pointerId))point(e)}}><i style={{left:hsv[1]*100+'%',top:(1-hsv[2])*100+'%'}}/></div><input className="theme-hue" type="range" aria-label="Colour hue" min="0" max="359" value={hsv[0]} disabled={disabled} onChange={e=>change([+e.target.value,hsv[1],hsv[2]])}/><div className="theme-colour-fine"><label>Saturation<input type="range" min="0" max="100" value={hsv[1]*100} disabled={disabled} onChange={e=>change([hsv[0],+e.target.value/100,hsv[2]])}/></label><label>Brightness<input type="range" min="0" max="100" value={hsv[2]*100} disabled={disabled} onChange={e=>change([hsv[0],hsv[1],+e.target.value/100])}/></label></div></>
}
export function ColourThemeSidebar({user,onUser,onRevealApp,onBack,onOpenPlus}){
 const [selected,setSelected]=React.useState(0);
 const [incoming,setIncoming]=React.useState(()=>decodeSharedTheme(sessionStorage.getItem('mooted:pending-theme')));
 React.useEffect(()=>{const code=sessionStorage.getItem('mooted:pending-theme');if(!/^[a-f0-9]{12}$/.test(code||''))return;let active=true;fetch('/api/themes/shared/'+code).then(r=>r.ok?r.json():null).then(d=>{if(active&&validColourTheme(d?.theme)&&d?.theme)setIncoming(d.theme)}).catch(()=>{});return()=>{active=false}},[]);
 const [draft,setDraft]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const plus=!!user.entitlements?.active,custom=(Array.isArray(user.settings?.customColourThemes)?user.settings.customColourThemes:[]).filter(value=>value&&validColourTheme(value));
 const close=()=>{setDraft(null);resetPreview()};
 const preview=value=>window.dispatchEvent(new CustomEvent('mooted-colour-theme-preview',{detail:{value,appearance:value.appearance}}));
 React.useEffect(()=>{const open=event=>{if(!plus){onOpenPlus?.();return}const value=event.detail?.value,next=value?{...value,colours:[...value.colours],appearance:value.appearance||(user.theme==='light'?'light':'dark')}:{id:'custom-'+clientId(),name:'My theme',colours:['#3e906c','#7046bc','#bc7939'],angle:135,intensity:70,appearance:user.theme==='light'?'light':'dark'};setSelected(0);setDraft(next);setError('');onRevealApp();preview(next)};window.addEventListener('mooted-open-colour-editor',open);return()=>window.removeEventListener('mooted-open-colour-editor',open)},[plus,user.theme,onRevealApp,onOpenPlus]);
 React.useEffect(()=>{document.body.classList.toggle('colour-theme-editor-open',!!draft);const key=event=>{if(event.key==='Escape'&&!busy)close()};if(draft)window.addEventListener('keydown',key);return()=>{document.body.classList.remove('colour-theme-editor-open');window.removeEventListener('keydown',key)}},[!!draft,busy]);
 React.useEffect(()=>()=>resetPreview(),[]);
 React.useEffect(()=>{if(!plus&&draft)close()},[plus]);
 const update=changes=>{const next={...draft,...changes};setDraft(next);preview(next)};
 const persist=async changes=>{setBusy(true);setError('');try{const response=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)}),data=await response.json();if(!response.ok)throw new Error(data.error||'Could not save theme.');onUser(data.user);close();onBack()}catch(e){setError(e.message)}finally{setBusy(false)}};
 const save=(enable=true)=>{const next={...draft,name:draft.name.trim()};if(!validColourTheme(next))return;const themes=[...custom.filter(t=>t.id!==next.id),next];if(themes.length>20){setError('You can save up to 20 custom themes. Remove one first.');return}persist({... (enable?{colourTheme:next}:{}),customColourThemes:themes})};

 const dismissIncoming=()=>{setIncoming(null);sessionStorage.removeItem('mooted:pending-theme');const url=new URL(location.href);url.searchParams.delete('theme');history.replaceState(null,'',url.pathname+url.search+url.hash)};
 React.useEffect(()=>{if(!incoming)return;const next={...incoming,id:'custom-'+clientId()};setIncoming(null);sessionStorage.removeItem('mooted:pending-theme');const url=new URL(location.href);url.searchParams.delete('theme');history.replaceState(null,'',url.pathname+url.search+url.hash);openEditor(next)},[incoming]);
 if(!draft)return null;

 const index=Math.min(selected,draft.colours.length-1),colour=draft.colours[index];
 const setColour=colour=>update({colours:draft.colours.map((c,i)=>i===index?colour:c)});
 return createPortal(<aside className="colour-theme-sidebar colour-theme-settings theme-studio" aria-label="Custom colour theme editor">
 <header><b>Customise your theme <Palette/></b><button aria-label="Close theme editor" disabled={busy} onClick={close}><X/></button></header>
 <div className="theme-studio-scroll">
 <h3>Appearance</h3><div className="colour-theme-appearance" aria-label="Theme appearance">{['dark','light'].map(mode=><button key={mode} aria-label={mode==='dark'?'Dark':'Light'} aria-pressed={draft.appearance===mode} disabled={busy} onClick={()=>update({appearance:mode})}>{mode==='dark'?<Moon/>:<Sun/>}</button>)}</div>
 <h3>Colours</h3><div className="theme-stop-strip" style={{background:themeGradient({...draft,angle:90})}}>{draft.colours.map((c,i)=><button key={i} aria-label={'Select colour '+(i+1)} aria-pressed={index===i} style={{background:c}} onClick={()=>setSelected(i)}/>)}</div>
 <ThemeColourPicker colour={colour} onChange={setColour} disabled={busy}/>
 <div className="theme-hex-row"><input type="color" aria-label="Selected colour" value={colour} disabled={busy} onChange={e=>setColour(e.target.value)}/><input aria-label="Hex colour" key={colour} defaultValue={colour.toUpperCase()} maxLength={7} disabled={busy} onBlur={e=>{if(/^#[a-f0-9]{6}$/i.test(e.target.value))setColour(e.target.value)}} onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}}/><button aria-label="Remove selected colour" disabled={busy||draft.colours.length<=2} onClick={()=>{update({colours:draft.colours.filter((_,i)=>i!==index)});setSelected(Math.max(0,index-1))}}><Trash2/></button></div><small className="theme-remove-hint">Select a colour above, then use the bin to remove it. Keep at least two colours.</small>
 <button className="colour-theme-add" disabled={busy||draft.colours.length>=5} onClick={()=>{setSelected(draft.colours.length);update({colours:[...draft.colours,'#9374c2']})}}><Plus/>Add Colour</button>
 <h3>Controls</h3><label className="theme-slider-label">Gradient Direction<output>{draft.angle}°</output><input type="range" aria-label="Gradient direction" min="0" max="360" value={draft.angle} disabled={busy} onChange={e=>update({angle:+e.target.value})}/></label>
 <label className="theme-slider-label">Colour Intensity<output>{draft.intensity}%</output><input type="range" aria-label="Colour intensity" min="0" max="100" value={draft.intensity} disabled={busy} onChange={e=>update({intensity:+e.target.value})}/></label>
 <button className="theme-surprise" disabled={busy} onClick={()=>{const hue=Math.random()*360;update({colours:[hsvHex(hue,.75,.85),hsvHex((hue+110)%360,.8,.85),hsvHex((hue+220)%360,.7,.9)],angle:Math.round(Math.random()*360)});setSelected(0)}}><Shuffle/>Surprise Me!</button>
 <label className="theme-name-label">Theme name<input aria-label="Theme name" maxLength={40} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
 {error&&<p className="colour-theme-error" role="alert">{error}</p>}
 </div><footer className="theme-studio-footer"><button className="theme-save" disabled={busy||!draft.name.trim()} onClick={()=>save(false)}>{busy?'Saving…':'Save theme'}</button><button disabled={busy||!draft.name.trim()} onClick={()=>save(true)}>Save &amp; enable</button><button disabled={busy} onClick={()=>{close();onBack()}}>Back to Settings</button></footer>
 </aside>,document.body);
}

