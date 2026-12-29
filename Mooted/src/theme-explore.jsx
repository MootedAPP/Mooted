import React from 'react';
import {createPortal} from 'react-dom';
import {Check,Flag,Palette,Plus,Search,Trash2,Users,X} from 'lucide-react';
import {DiscoveryPhoneHead} from './app-discovery.jsx';
import {confirmAction} from './channel-delete-confirm.jsx';
import {clientId} from './client-id.js';
import {ThemePreview,exploreThemeId,loadGallery,loadPublished,publishTheme,savedThemesOf,themeChanged,themeModeName,themeToast,unpublishTheme,saveExploreTheme} from './theme-card.jsx';
import './theme-explore.css';

const views=[['popular','Popular'],['new','New'],['dark','Dark'],['light','Light'],['mine','Yours']];
/** Explore → Themes: colour themes that members published for everyone. */
export function ThemeGallery({user,onUser,onOpenPlus}){
 const [show,setShow]=React.useState('popular'),[query,setQuery]=React.useState(''),[search,setSearch]=React.useState(''),[version,setVersion]=React.useState(0);
 const [list,setList]=React.useState({themes:[],hasMore:false,staff:false}),[loading,setLoading]=React.useState(true),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(null),[publishing,setPublishing]=React.useState(false);
 const plus=Boolean(user.entitlements?.active),current=user.settings?.colourTheme?.id,latest=React.useRef(0);
 React.useEffect(()=>{const timer=setTimeout(()=>setSearch(query.trim()),250);return()=>clearTimeout(timer)},[query]);
 React.useEffect(()=>{
  const abort=new AbortController();latest.current++;setLoading(true);setError('');
  loadGallery({show,q:search},abort.signal).then(setList).catch(reason=>{if(reason.name!=='AbortError')setError(reason.message)}).finally(()=>{if(!abort.signal.aborted)setLoading(false)});
  return()=>abort.abort();
 },[show,search,version]);
 const fail=reason=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:reason.message,tone:'warning'}}));
 const more=async()=>{
  const request=latest.current;setBusy('more');
  try{const next=await loadGallery({show,q:search,offset:list.themes.length});if(request===latest.current)setList(now=>({...next,themes:[...now.themes,...next.themes.filter(item=>!now.themes.some(old=>old.id===item.id))]}))}catch(reason){fail(reason)}finally{setBusy(null)}
 };
 const use=async item=>{
  if(!plus)return onOpenPlus?.();
  setBusy(item.id);
  try{onUser(await saveExploreTheme(item,user));setList(now=>({...now,themes:now.themes.map(old=>old.id===item.id&&!item.mine&&!savedThemesOf(user).some(theme=>theme.id===exploreThemeId(item.id))?{...old,uses:old.uses+1}:old)}));themeToast('Theme on',`${item.theme.name} is saved with your themes.`)}
  catch(reason){fail(reason)}finally{setBusy(null)}
 };
 const remove=async item=>{
  if(!await confirmAction({title:'Remove from Explore',text:<>Remove <b>“{item.theme.name}”</b> from Explore? People who already use it keep their copy.</>,action:'Remove'}))return;
  setBusy(item.id);
  try{await unpublishTheme(item.id,!item.mine);setList(now=>({...now,themes:now.themes.filter(old=>old.id!==item.id)}))}catch(reason){fail(reason)}finally{setBusy(null)}
 };
 const report=item=>window.dispatchEvent(new CustomEvent('mooted-report-target',{detail:{title:'Report theme',targetName:item.author.displayName,targetContent:item.theme.name,reportedUserId:item.author.id,themeId:item.id}}));
 const publish=()=>plus?setPublishing(true):onOpenPlus?.();
 return <section className="discover-view theme-gallery" aria-label="Themes">
  <header className="discover-header">
   <DiscoveryPhoneHead surface="themes"/>
   <div className="discover-tabs" role="tablist" aria-label="Which themes to show">{views.map(([value,label])=><button key={value} type="button" role="tab" aria-selected={show===value} className={show===value?'active':''} onClick={()=>setShow(value)}>{label}</button>)}</div>
   <div className="discover-tools"><label><Search/><input aria-label="Search themes" placeholder="Search themes" value={query} maxLength={40} onChange={event=>setQuery(event.target.value)}/></label><button type="button" className="theme-gallery-publish" onClick={publish}><Plus aria-hidden="true"/><span>Publish</span></button></div>
  </header>
  <div className="discover-results">
   {error?<div className="discover-empty"><h2>{error}</h2><button type="button" className="theme-gallery-more" onClick={()=>setVersion(value=>value+1)}>Try again</button></div>
   :loading&&!list.themes.length?<p role="status">Loading themes…</p>
   :!list.themes.length?<div className="discover-empty"><h2>{search?'No themes found':show==='mine'?'You haven’t published a theme yet':'No themes here yet'}</h2><p>{search?'Try a different search.':'Publish one of your own themes and everyone on Mooted can use it.'}</p>{!search&&<button type="button" className="theme-gallery-more" onClick={publish}>Publish a theme</button>}</div>
   :<><ul className="theme-gallery-grid">{list.themes.map(item=>{
     const on=current===exploreThemeId(item.id);
     return <li key={item.id} className="theme-gallery-card">
      <ThemePreview theme={item.theme}/>
      <div className="theme-gallery-info">
       <h3 title={item.theme.name}>{item.theme.name}</h3>
       <p><span className="theme-gallery-author">{item.author.avatarUrl?<img src={item.author.avatarUrl} alt="" loading="lazy"/>:<i>{item.author.displayName.slice(0,1).toUpperCase()}</i>}<span>{item.mine?'You':item.author.displayName}</span></span><span>{themeModeName(item.theme)}</span><span title={item.uses===1?'Used by 1 person':`Used by ${item.uses} people`}><Users aria-hidden="true"/>{item.uses.toLocaleString('en-GB')}</span></p>
      </div>
      <footer>
       <button type="button" className="theme-gallery-use" disabled={on||busy===item.id} onClick={()=>use(item)}>{on?<><Check aria-hidden="true"/>In use</>:'Use theme'}</button>
       {(item.mine||list.staff)&&<button type="button" className="theme-gallery-icon" disabled={busy===item.id} title="Remove from Explore" aria-label={`Remove ${item.theme.name} from Explore`} onClick={()=>remove(item)}><Trash2/></button>}
       {!item.mine&&<button type="button" className="theme-gallery-icon" title="Report" aria-label={`Report ${item.theme.name}`} onClick={()=>report(item)}><Flag/></button>}
      </footer>
     </li>})}</ul>
     {list.hasMore&&<button type="button" className="theme-gallery-more" disabled={busy==='more'} onClick={more}>{busy==='more'?'Loading…':'Show more'}</button>}</>}
  </div>
  {publishing&&<PublishTheme user={user} onClose={()=>setPublishing(false)} onDone={()=>{setPublishing(false);setQuery('');setSearch('');setShow('mine');setVersion(value=>value+1)}}/>}
 </section>;
}

function PublishTheme({user,onClose,onDone}){
 const saved=savedThemesOf(user).filter(theme=>!theme.id.startsWith('explore-'));
 const [published,setPublished]=React.useState(null),[picked,setPicked]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const panel=React.useRef(null),close=React.useRef(onClose);close.current=onClose;
 React.useEffect(()=>{const abort=new AbortController();loadPublished(abort.signal).then(setPublished).catch(reason=>{if(reason.name!=='AbortError'){setPublished([]);setError(reason.message)}});return()=>abort.abort()},[]);
 React.useEffect(()=>{
  const before=document.activeElement;panel.current?.focus();
  const key=event=>{
   if(event.key==='Escape'){event.stopPropagation();close.current()}
   if(event.key==='Tab'){const items=[...panel.current.querySelectorAll('button:not(:disabled)')],first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}
  };
  document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);before?.focus?.()};
 },[]);
 const stateOf=theme=>{const copy=published?.find(item=>item.sourceId===theme.id);return !copy?'':themeChanged(theme,copy.theme)?'changed':'published'};
 const choice=saved.find(theme=>theme.id===picked),update=choice&&stateOf(choice)==='changed';
 const submit=async()=>{setBusy(true);setError('');try{await publishTheme(picked);themeToast(update?'Theme updated':'Theme published',`${choice.name} is in Explore for everyone.`);onDone()}catch(reason){setError(reason.message);setBusy(false)}};
 const create=()=>{onClose();window.dispatchEvent(new CustomEvent('mooted-open-colour-editor',{detail:{value:{id:'custom-'+clientId(),name:'My theme',colours:['#3e906c','#7046bc','#bc7939'],angle:135,intensity:70,appearance:user.theme==='light'?'light':'dark'}}}))};
 return createPortal(<div className="theme-publish-shade" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose()}}>
  <section ref={panel} tabIndex={-1} className="theme-publish" role="dialog" aria-modal="true" aria-labelledby="theme-publish-title">
   <header><h2 id="theme-publish-title">Publish a theme</h2><button type="button" aria-label="Close" disabled={busy} onClick={onClose}><X/></button></header>
   <p>{saved.length?'Pick one of your themes. Everyone on Mooted will see it with your name and picture.':'You don’t have any themes of your own yet. Make one first, then publish it here.'}</p>
   {saved.length>0&&<div className="theme-publish-list" role="radiogroup" aria-label="Your themes">{saved.map(theme=>{const state=stateOf(theme);return <button type="button" key={theme.id} role="radio" aria-checked={picked===theme.id} disabled={busy||!published||state==='published'} onClick={()=>setPicked(theme.id)}><ThemePreview theme={theme}/><b>{theme.name}</b>{state&&<small>{state==='published'?'In Explore':'Changed since published'}</small>}</button>})}</div>}
   {error&&<p className="theme-publish-error" role="alert">{error}</p>}
   <footer><button type="button" className="theme-publish-action" disabled={busy} onClick={onClose}>Cancel</button>{saved.length?<button type="button" className="primary theme-publish-action" disabled={busy||!choice} onClick={submit}>{busy?'Publishing…':update?'Update':'Publish'}</button>:<button type="button" className="primary theme-publish-action" onClick={create}><Palette aria-hidden="true"/>Create a theme</button>}</footer>
  </section>
 </div>,document.body);
}
