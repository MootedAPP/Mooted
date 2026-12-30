import React from 'react';
import {createPortal} from 'react-dom';
import {MoreVertical,Search} from 'lucide-react';
import {SHORTCUTS,allowedCombo,shortcutCombo,shortcutsClash} from './shortcuts.js';

const APPLE=typeof navigator!=='undefined'&&/Mac|iPhone|iPad|iPod/.test(navigator.platform||'');
const KEY_LABELS={Mod:APPLE?'⌘':'Ctrl',Alt:APPLE?'⌥':'Alt',Shift:APPLE?'⇧':'Shift',ArrowUp:'▲',ArrowDown:'▼',ArrowLeft:'◀',ArrowRight:'▶',Backspace:'⌫',Delete:'Del',Escape:'Esc',Enter:'Enter',Backquote:'`',Space:'Space',' ':'Space'};
// "Mod+Shift+K" -> ["Mod","Shift","K"]; a trailing "+" is the plus key itself ("Mod++").
const comboKeys=combo=>String(combo||'').split(/\+(?!$)/).filter(Boolean);
const keyLabel=key=>KEY_LABELS[key]||(key.length===1?key.toUpperCase():key);
const keyWords=combo=>comboKeys(combo).map(key=>[key,keyLabel(key),key==='Mod'?'ctrl cmd command':''].join(' ')).join(' ');

function KeyChips({combo}){
 if(!combo)return <span className="keybind-disabled">Disabled</span>;
 return <span className="keybind-combo">{comboKeys(combo).map((key,index)=><kbd key={index} className="keybind-chip">{keyLabel(key)}</kbd>)}</span>;
}

export function ShortcutSettings({bindings={},onSave}){
 const [previousBindings,setPreviousBindings]=React.useState(()=>({}));
 const [recording,setRecording]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
 const [query,setQuery]=React.useState(''),[menu,setMenu]=React.useState(null);
 const rootRef=React.useRef(null),menuRef=React.useRef(null);
 const current=item=>Object.hasOwn(bindings,item.id)?bindings[item.id]:item.binding;

 async function toggle(item){
  if(bindings[item.id]===''){
   const combo=bindings[item.id+'Previous']||previousBindings[item.id]||item.binding;
   const duplicate=SHORTCUTS.find(other=>shortcutsClash(other.id,item.id)&&current(other)===combo);
   if(duplicate){setError('That combination is now used by '+duplicate.label+'. Set a new combination to enable this shortcut.');return}
   const next={...bindings,[item.id]:combo};delete next[item.id+'Previous'];await save(next);
  }else{const combo=current(item);setPreviousBindings(previous=>({...previous,[item.id]:combo}));await save({...bindings,[item.id]:'',[item.id+'Previous']:combo})}
 }
 async function save(next){setBusy(true);setError('');try{await onSave({shortcuts:next});setRecording(null)}catch(reason){setError(reason.message||'Could not save shortcuts.')}finally{setBusy(false)}}
 function record(event,id){event.preventDefault();event.stopPropagation();if(event.key==='Escape'){setRecording(null);return}const combo=shortcutCombo(event);if(!combo)return;if(!allowedCombo(id,combo)){setError(id==='moveIntoMessages'?'Use Tab, F2, or Ctrl, Command or Alt with a key.':['editLast','editNext'].includes(id)?'Use Ctrl, Command or Alt with a key, or an arrow key, Page Up, Page Down or F2.':'Include Ctrl, Command, or Alt to avoid interfering with typing.');return}if(['Mod+W','Mod+T','Mod+N','Mod+R','Mod+L','Alt+F4'].includes(combo)){setError('That shortcut is reserved by your browser or operating system.');return}const duplicate=SHORTCUTS.find(item=>shortcutsClash(item.id,id)&&current(item)===combo);if(duplicate){setError('Already used by '+duplicate.label+'. Choose another combination.');return}save({...bindings,[id]:combo})}
 function startRecording(id){setMenu(null);setError('');setRecording(id);requestAnimationFrame(()=>rootRef.current?.querySelector(`[data-keybind="${id}"]`)?.focus());setTimeout(()=>rootRef.current?.querySelector(`[data-keybind="${id}"]`)?.focus(),0)}
 function reset(item){setMenu(null);const next={...bindings};delete next[item.id];delete next[item.id+'Previous'];save(next)}

 React.useEffect(()=>{
  if(!menu)return;
  const close=event=>{if(!menuRef.current?.contains(event.target)&&!event.target.closest?.('.keybind-more'))setMenu(null)};
  const key=event=>{if(event.key==='Escape'){event.stopPropagation();setMenu(null)}};
  const dismiss=()=>setMenu(null);
  document.addEventListener('mousedown',close);document.addEventListener('keydown',key,true);window.addEventListener('resize',dismiss);window.addEventListener('scroll',dismiss,true);
  return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',dismiss);window.removeEventListener('scroll',dismiss,true)};
 },[menu]);
 React.useEffect(()=>{if(menu)menuRef.current?.querySelector('button:not(:disabled)')?.focus({preventScroll:true})},[menu?.id]);

 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const visible=SHORTCUTS.filter(item=>{const haystack=`${item.label} ${item.group} ${keyWords(current(item))}`.toLowerCase();return words.every(word=>haystack.includes(word))});
 const groups=[...new Set(SHORTCUTS.map(item=>item.group))].map(group=>[group,visible.filter(item=>item.group===group)]).filter(([,items])=>items.length);
 const menuItem=menu&&SHORTCUTS.find(item=>item.id===menu.id);
 const openMenu=(event,item)=>{const rect=event.currentTarget.getBoundingClientRect();setMenu(open=>open?.id===item.id?null:{id:item.id,top:Math.min(rect.bottom+4,window.innerHeight-150),left:Math.max(8,rect.right-200)})};

 return <div className="shortcut-settings keybind-settings" ref={rootRef}>
  <label className="keybind-search"><Search aria-hidden="true"/><input type="search" placeholder="Search keybinds..." aria-label="Search keybinds" value={query} onChange={event=>setQuery(event.target.value)} autoComplete="off" spellCheck="false"/></label>
  <p className="keybind-intro">Click a shortcut, then press your key combination. Changes save to your account. Shortcuts work while Mooted is focused.</p>
  {error&&<p className="username-error" role="alert">{error}</p>}
  {groups.map(([group,items])=><section className="keybind-group" key={group}>
   <h2>{group}</h2>
   {group==='Selected message'&&<p className="keybind-intro">Press the first key to go to the message box, then move up into the messages. The rest work on the message you have selected.</p>}
   <div className="keybind-card">{items.map(item=>{const combo=current(item),isRecording=recording===item.id;return <div className={`keybind-row${isRecording?' recording':''}`} key={item.id}>
    <span className="keybind-label">{item.label}</span>
    <button type="button" data-keybind={item.id} disabled={busy} className={`keybind-keys${isRecording?' recording':''}`} aria-label={'Change shortcut for '+item.label} title="Click to change" onClick={()=>{setRecording(item.id);setError('')}} onBlur={()=>{if(isRecording)setRecording(null)}} onKeyDown={event=>{if(isRecording)record(event,item.id)}}>{isRecording?<span className="keybind-recording">Press keys…</span>:<KeyChips combo={combo}/>}</button>
    <button type="button" className="keybind-more" disabled={busy} aria-label={'More options for '+item.label} aria-haspopup="menu" aria-expanded={menu?.id===item.id} onClick={event=>openMenu(event,item)}><MoreVertical aria-hidden="true"/></button>
   </div>})}</div>
  </section>)}
  {!groups.length&&<p className="keybind-empty">No keybinds match your search.</p>}
  <footer className="keybind-footer"><button type="button" disabled={busy||!Object.keys(bindings).length} onClick={()=>save({})}>Reset all shortcuts</button><small>Escape closes menus and popouts. Browser and operating-system shortcuts may take priority.</small></footer>
  {menuItem&&createPortal(<div ref={menuRef} className="server-context-menu keybind-row-menu" role="menu" style={{position:'fixed',top:menu.top,left:menu.left,zIndex:1000010}}>
   <button type="button" role="menuitem" onClick={()=>startRecording(menuItem.id)}><span>Change shortcut</span></button>
   <button type="button" role="menuitem" onClick={()=>{setMenu(null);toggle(menuItem)}}><span>{bindings[menuItem.id]===''?'Enable shortcut':'Disable shortcut'}</span></button>
   <button type="button" role="menuitem" disabled={!Object.hasOwn(bindings,menuItem.id)} onClick={()=>reset(menuItem)}><span>Reset to default</span></button>
  </div>,document.body)}
 </div>;
}
