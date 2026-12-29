import React from 'react';
import {Check,Compass,Pencil,Plus,RefreshCw,Share2,Trash2,Lock} from 'lucide-react';
import {confirmAction} from './channel-delete-confirm.jsx';
import {ThemePreview,loadPublished,publishTheme,savedThemesOf,themeChanged,themeModeName,themeToast,unpublishTheme} from './theme-card.jsx';
import './theme-library.css';

const openEditor=value=>window.dispatchEvent(new CustomEvent('mooted-open-colour-editor',{detail:{value}}));
/** Settings → Appearance: the member's own themes as small previews of the app. */
export function ThemeLibrary({user,onSave,onOpenPlus,onExplore}){
 const themes=savedThemesOf(user),active=user.settings?.colourTheme?.id,plus=Boolean(user.entitlements?.active);
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[link,setLink]=React.useState(null),[renaming,setRenaming]=React.useState(null),[name,setName]=React.useState(''),[published,setPublished]=React.useState([]);
 const refresh=React.useCallback(signal=>loadPublished(signal).then(setPublished).catch(()=>{}),[]);
 React.useEffect(()=>{const abort=new AbortController();refresh(abort.signal);return()=>abort.abort()},[refresh]);
 const run=async work=>{setBusy(true);setError('');try{await work();return true}catch(reason){setError(reason.message||'Something went wrong. Please try again.');return false}finally{setBusy(false)}};
 const apply=theme=>plus?run(()=>onSave({colourTheme:theme})):onOpenPlus?.();
 const rename=async theme=>{
  const value=name.trim();if(!value||value===theme.name)return setRenaming(null);
  const next={...theme,name:value};
  if(await run(()=>onSave({customColourThemes:themes.map(item=>item.id===theme.id?next:item),...(active===theme.id?{colourTheme:next}:{})})))setRenaming(null);
 };
 const share=theme=>run(async()=>{
  const response=await fetch('/api/themes/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme})});if(!response.ok)throw Error('Could not create a theme link. Please try again.');
  const url=location.origin+'/theme/'+(await response.json()).code;let copied=true;try{await navigator.clipboard.writeText(url)}catch{copied=false}
  setLink({url,name:theme.name,copied});
 });
 const publish=async(theme,copy)=>{
  if(!plus)return onOpenPlus?.();
  if(!copy&&!await confirmAction({title:'Publish to Explore',text:<>Everyone on Mooted will be able to see and use <b>“{theme.name}”</b>. It shows your name and picture.</>,action:'Publish'}))return;
  await run(async()=>{await publishTheme(theme.id);await refresh();themeToast(copy?'Theme updated':'Theme published',`${theme.name} is in Explore for everyone.`)});
 };
 const unpublish=async(theme,copy)=>{
  if(!await confirmAction({title:'Remove from Explore',text:<>Remove <b>“{theme.name}”</b> from Explore? People who already use it keep their copy.</>,action:'Remove'}))return;
  await run(async()=>{await unpublishTheme(copy.id);await refresh()});
 };
 const remove=async theme=>{
  const copy=published.find(item=>item.sourceId===theme.id);
  if(!await confirmAction({title:'Delete theme',text:<>Delete <b>“{theme.name}”</b> from your themes?{copy&&' It stays in Explore until you remove it there.'}</>,action:'Delete'}))return;
  await run(()=>onSave({customColourThemes:themes.filter(item=>item.id!==theme.id),...(active===theme.id?{colourTheme:null}:{})}));
 };
 return <section className="theme-library" aria-labelledby="theme-library-title">
  <header><div><h3 id="theme-library-title">Your themes</h3><p>{themes.length?`${themes.length} of 20 saved`:'Themes you make or pick up in Explore are saved here.'}</p></div><button type="button" onClick={onExplore}><Compass aria-hidden="true"/>Browse themes</button></header>
  <ul>
   {themes.map(theme=>{
    const on=active===theme.id&&plus,fromExplore=theme.id.startsWith('explore-'),copy=published.find(item=>item.sourceId===theme.id),changed=copy&&themeChanged(theme,copy.theme);
    return <li key={theme.id} className={on?'on':undefined}>
     <button type="button" className="theme-library-preview" disabled={busy} aria-pressed={on} aria-label={`Use ${theme.name}`} onClick={()=>apply(theme)}><ThemePreview theme={theme}/>{on&&<span className="theme-library-check"><Check/></span>}{copy&&<span className="theme-library-badge">In Explore</span>}</button>
     <div className="theme-library-name">{renaming===theme.id?<input autoFocus aria-label="Theme name" maxLength={40} value={name} disabled={busy} onFocus={event=>event.target.select()} onChange={event=>setName(event.target.value)} onBlur={()=>{if(!busy)rename(theme)}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur()}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setRenaming(null)}}}/>
      :<button type="button" disabled={busy} title="Rename" onClick={()=>{if(!plus)return onOpenPlus?.();setName(theme.name);setRenaming(theme.id)}}>{theme.name}</button>}<small>{themeModeName(theme)}</small></div>
     <div className="theme-library-actions">
      <button type="button" disabled={busy} title="Edit" aria-label={`Edit ${theme.name}`} onClick={()=>plus?openEditor(theme):onOpenPlus?.()}><Pencil/></button>
      <button type="button" disabled={busy} title="Copy link" aria-label={`Copy a link to ${theme.name}`} onClick={()=>share(theme)}><Share2/></button>
      {!fromExplore&&(changed?<button type="button" disabled={busy} title="Update in Explore" aria-label={`Update ${theme.name} in Explore`} onClick={()=>publish(theme,copy)}><RefreshCw/></button>
       :copy?<button type="button" className="published" disabled={busy} title="Remove from Explore" aria-label={`Remove ${theme.name} from Explore`} onClick={()=>unpublish(theme,copy)}><Compass/></button>
       :<button type="button" disabled={busy} title="Publish to Explore" aria-label={`Publish ${theme.name} to Explore`} onClick={()=>publish(theme)}><Compass/></button>)}
      <button type="button" className="danger" disabled={busy} title="Delete" aria-label={`Delete ${theme.name}`} onClick={()=>remove(theme)}><Trash2/></button>
     </div>
    </li>})}
   <li className="theme-library-new"><button type="button" disabled={busy} onClick={()=>plus?openEditor(null):onOpenPlus?.()}>{plus?<Plus aria-hidden="true"/>:<Lock aria-hidden="true"/>}<b>Create a theme</b>{!plus&&<small>Mooted Plus</small>}</button></li>
  </ul>
  {link&&<label className="theme-library-link"><span>{link.copied?`Link to “${link.name}” copied`:`Link to “${link.name}”`}</span><input readOnly value={link.url} onFocus={event=>event.target.select()}/><small>People need Mooted Plus to use it.</small></label>}
  {error&&<p className="theme-library-error" role="alert">{error}</p>}
 </section>;
}
