import React from 'react';
import {themeVariables,validColourTheme} from './colour-themes.js';
import './theme-card.css';

export const themeModeName=theme=>theme.appearance==='light'?'Light':'Dark';
export const exploreThemeId=id=>'explore-'+id;
const same=(a,b)=>JSON.stringify([a.name.trim(),a.colours,a.angle,a.intensity,a.appearance||'dark'])===JSON.stringify([b.name.trim(),b.colours,b.angle,b.intensity,b.appearance||'dark']);
export const themeChanged=(saved,published)=>!same(saved,published);
export const savedThemesOf=user=>(Array.isArray(user?.settings?.customColourThemes)?user.settings.customColourThemes:[]).filter(theme=>theme&&validColourTheme(theme));

/** Mooted in miniature, wearing the theme: server rail, channel list, and a short chat. */
export function ThemePreview({theme}){
 const style=React.useMemo(()=>themeVariables(theme,theme.appearance==='light'?'light':'dark')||{},[theme]);
 return <span className="theme-mini" style={style} aria-hidden="true">
  <span className="theme-mini-rail"><i className="on"/><i/><i/><i/></span>
  <span className="theme-mini-side"><i/><i className="on"/><i/><i/></span>
  <span className="theme-mini-main">
   <span><b/><em><i/><i/></em></span>
   <span><b/><em><i/><i/></em></span>
   <u/>
  </span>
 </span>;
}
const call=async(url,options,problem)=>{const response=await fetch(url,options);if(response.ok)return response.status===204?null:response.json();throw Error((await response.json().catch(()=>({}))).error||problem)};
const json=(method,body)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
export const loadGallery=(params,signal)=>call('/api/theme-gallery?'+new URLSearchParams(params),{signal},'Could not load themes.');
export const loadPublished=signal=>call('/api/theme-gallery/mine',{signal},'Could not load your published themes.').then(data=>data.published);
export const publishTheme=themeId=>call('/api/theme-gallery',json('POST',{themeId}),'Could not publish this theme.');
export const unpublishTheme=(id,staff)=>call((staff?'/api/staff/themes/':'/api/theme-gallery/')+id,{method:'DELETE'},'Could not remove this theme.');
/** Saves a theme from Explore to the member's own themes and switches to it. */
export async function saveExploreTheme(item,user){
 const id=exploreThemeId(item.id),saved=savedThemesOf(user),next={...item.theme,id},themes=[...saved.filter(theme=>theme.id!==id),next];
 if(themes.length>20)throw Error('You can save up to 20 custom themes. Remove one first.');
 const data=await call('/api/settings',json('PATCH',{colourTheme:next,customColourThemes:themes}),'Could not use this theme.');
 await call('/api/theme-gallery/'+item.id+'/use',{method:'POST'}).catch(()=>{});
 return data.user;
}
export const themeToast=(title,message)=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title,message,tone:'success'}}));
