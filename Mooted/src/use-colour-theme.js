import {THEMES_ENABLED} from './features.js';
import React from 'react';
import {themeVariables,matchingColourPreset} from './colour-themes.js';
export function useColourTheme(user){
 const saved=user?.settings?.colourTheme,plus=!!user?.entitlements?.active;
 const value=THEMES_ENABLED&&(plus||matchingColourPreset(saved))?saved:null,base=THEMES_ENABLED?(user?.theme||'dark'):'dark';
 React.useLayoutEffect(()=>{
  const root=document.documentElement;let frame=0,keys=[];
  const apply=(theme,appearance)=>{
   const vars=themeVariables(theme,appearance);
   for(const key of keys)root.style.removeProperty(key);
   keys=Object.keys(vars||{});
   if(vars){root.dataset.colourTheme='true';for(const [key,val] of Object.entries(vars))root.style.setProperty(key,val)}else delete root.dataset.colourTheme;
   root.dataset.theme=appearance;root.style.colorScheme=appearance==='light'?'light':'dark';
  };
  apply(value,base);
  const change=event=>{
   if(!THEMES_ENABLED)return;
   cancelAnimationFrame(frame);
   const detail=event.detail;
   frame=requestAnimationFrame(()=>detail?.reset?apply(value,base):plus&&apply(detail?.value,detail?.appearance||base));
  };
  window.addEventListener('mooted-colour-theme-preview',change);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('mooted-colour-theme-preview',change);for(const key of keys)root.style.removeProperty(key);delete root.dataset.colourTheme};
 },[value,base,plus]);
}
