import {PROFILE_THEMES_ENABLED} from './features.js';
export const colourPresets=[
 ['mint','Mint sky',['#80c9b7','#b6cda5']],['peach','Peach glow',['#f3c77d','#df9cba']],['cloud','Cloud',['#aaa8df','#75b9bf']],['garden','Garden',['#c3d591','#85c7b8']],['rose','Rose quartz',['#dba3c1','#ad93d8']],['lavender','Lavender',['#b6adf0','#d4b2df']],['ocean','Ocean',['#197a90','#34509c']],['forest','Forest',['#25705e','#8b8b41']],['ember','Ember',['#8f2440','#c17b39']],['midnight','Cosmic',['#221345','#5653bc']],['cocoa','Cocoa',['#74534c','#a27a5b']],['slate','Slate',['#546c82','#9180a2']],['aurora','Aurora',['#277859','#5735a4','#bc682c']],['sunset','Sunset',['#983c8e','#e49c32']],['lagoon','Lagoon',['#153b91','#269e86']],['electric','Electric',['#1734be','#b035a5','#2880a7']]
].map(([id,name,colours])=>({id,name,colours,angle:135,intensity:70,appearance:['mint','peach','cloud','garden','rose','lavender'].includes(id)?'light':'dark'}));
export function validColourTheme(value){return value===null||(!!value&&typeof value==='object'&&!Array.isArray(value)&&typeof value.id==='string'&&/^[\w-]{1,64}$/.test(value.id)&&typeof value.name==='string'&&value.name.trim().length>0&&value.name.length<=40&&Array.isArray(value.colours)&&value.colours.length>=2&&value.colours.length<=5&&value.colours.every(c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c))&&(value.appearance===undefined||['light','dark'].includes(value.appearance))&&Number.isFinite(value.angle)&&value.angle>=0&&value.angle<=360&&Number.isFinite(value.intensity)&&value.intensity>=0&&value.intensity<=100)}
export function cleanColourTheme(value){return value===null?null:{id:value.id,name:value.name.trim(),colours:[...value.colours],angle:value.angle,intensity:value.intensity,...(value.appearance?{appearance:value.appearance}:{})}}
export const themeGradient=value=>`linear-gradient(${value.angle}deg,${value.colours.join(',')})`;
export function themeVariables(value,base='dark'){
 if(!value||!validColourTheme(value))return null;
 const light=base==='light',neutral=light?[255,253,255]:[10,13,21],strength=value.intensity/100*(light?.72:.64);
 const colours=value.colours.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
 const blend=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
 const css=(rgb,alpha)=>'rgb('+rgb.map(v=>Math.round(Math.max(0,Math.min(255,v)))).join(' ')+(alpha===undefined?'':' / '+Math.round(alpha*100)+'%')+')';
 const mix=(rgb,amount)=>css(blend(neutral,rgb,amount));
 // Every theme colour contributes: the first and last stops tint the navigation and raised surfaces, the
 // average of all stops tints the main panel, and the most saturated stop becomes the accent.
 const average=[0,1,2].map(i=>colours.reduce((sum,c)=>sum+c[i],0)/colours.length);
 const first=blend(colours[0],average,.25),last=blend(colours[colours.length-1],average,.25);
 const saturation=c=>{const max=Math.max(...c),min=Math.min(...c);return max?(max-min)/max:0};
 const vivid=colours.reduce((best,c)=>saturation(c)>saturation(best)?c:best,colours[0]);
 const accent=(()=>{
  const [r,g,b]=vivid.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0;if(d)h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  const l=Math.min(light?.5:.62,Math.max(light?.36:.5,(max+min)/2)),s=Math.max(.5,d?d/(1-Math.abs(max+min-1)):0);
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;
  const [rr,gg,bb]=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(h)%6];
  return [rr,gg,bb].map(v=>(v+m)*255);
 })();
 const tint=light?accent:blend(accent,[255,255,255],.35);
 const stops=colours.map(c=>mix(c,strength));
 const solidStops=colours.map(c=>mix(c,strength*.65));
 return {
  '--ct-gradient':'linear-gradient('+value.angle+'deg,'+stops.join(',')+')',
  '--ct-solid':'linear-gradient('+value.angle+'deg,'+solidStops.join(',')+')',
  // Opaque surfaces for content rendered outside the workspace gradient (menus, dialogs, settings).
  // Intensity controls colour mixing, never transparency.
  '--ct-sidebar':mix(first,strength*.55),'--ct-panel':mix(average,strength*.65),'--ct-raised':mix(last,strength*.82),
  // Translucent layers for the workspace itself so the full gradient shows behind every region.
  '--ct-layer-rail':css(neutral,light?.46:.34),'--ct-layer-sidebar':css(neutral,light?.34:.24),'--ct-layer-main':css(neutral,light?.18:.1),'--ct-layer-header':css(neutral,light?.3:.18),
  '--ct-hover':css(tint,light?.13:.12),'--ct-selected':css(tint,light?.24:.2),'--ct-selection-edge':css(tint,light?.34:.24),
  '--ct-border':css(blend(average,light?[40,30,60]:[255,255,255],.35),light?.3:.22),
  '--ct-accent':css(accent),
  '--ct-text':css(blend(light?[34,41,56]:[237,242,250],average,.05)),'--ct-muted':css(blend(light?[88,101,121]:[173,186,207],average,.18))
 };
}

export function matchingColourPreset(value){return colourPresets.find(p=>value&&p.id===value.id&&p.name===value.name&&p.angle===value.angle&&(p.intensity===value.intensity||value.intensity===55)&&JSON.stringify(p.colours)===JSON.stringify(value.colours))||null}


export function encodeSharedTheme(theme){if(!theme||!validColourTheme(theme))throw new Error('Invalid theme');return encodeURIComponent(JSON.stringify(cleanColourTheme(theme)))}
export function decodeSharedTheme(encoded){try{if(typeof encoded!=='string'||encoded.length>3000)return null;const value=JSON.parse(encoded);return value&&validColourTheme(value)?cleanColourTheme(value):null}catch{return null}}



export const defaultProfileTheme={enabled:false,primary:'#7168f5',secondary:'#30214f'};
export function validProfileTheme(t){return !!t&&typeof t==='object'&&!Array.isArray(t)&&typeof t.enabled==='boolean'&&[t.primary,t.secondary].every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))}
export function normaliseProfileTheme(t){return validProfileTheme(t)?{enabled:t.enabled,primary:t.primary,secondary:t.secondary}:{...defaultProfileTheme}}
export function profileThemeStyle(value){
  if(!PROFILE_THEMES_ENABLED)return {};
 const t=normaliseProfileTheme(value);if(!t.enabled)return {};
 // Pale colours are deepened first; only darkening them would turn a pastel theme grey.
 const shade=(hex,amount)=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),max=Math.max(...rgb),depth=max?(max-Math.min(...rgb))/max:0,more=depth&&depth<.62?Math.min(.62,depth*1.8)/depth:1;return 'rgb('+rgb.map(c=>Math.round((max-(max-c)*more)*amount)).join(' ')+')'};
 return {'--profile-theme-bg':'linear-gradient(180deg,'+shade(t.primary,.32)+' 0%,'+shade(t.primary,.32)+' 25%,'+shade(t.secondary,.42)+' 100%)','--profile-theme-top':shade(t.primary,.32),'--profile-theme-border':'linear-gradient(180deg,'+t.primary+' 0%,'+t.secondary+' 100%)','--profile-theme-bg-end':shade(t.secondary,.42),'--profile-theme-panel':'rgb(0 0 0 / 24%)','--profile-accent':t.primary,'--profile-theme-text':'#fff','--profile-theme-muted':'#c5c9d3'}
}
// Goes on every element that gets profileThemeStyle. Style rules look for this class: looking for the inline style
// instead makes the browser restyle a whole view each time any inline style on it changes.
export const profileThemeClass=value=>PROFILE_THEMES_ENABLED&&normaliseProfileTheme(value).enabled?' profile-themed':'';
