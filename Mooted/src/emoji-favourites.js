import React from 'react';
import {normaliseEmojiFavourites,toggleEmojiFavourite} from './emoji-favourite-values.js';
export {normaliseEmojiFavourites,toggleEmojiFavourite} from './emoji-favourite-values.js';
const legacyKey='mooted:emoji-favourites',eventName='mooted-emoji-favourites-changed';
let cache=[],pending=null,revision=0,queue=Promise.resolve();
const notify=()=>window.dispatchEvent(new Event(eventName));
async function request(url,options){const response=await fetch(url,options);const data=await response.json();if(!response.ok)throw Error(data.error||'Could not sync favourite emojis.');return data}
async function load(){
 if(pending)return pending;
 const version=revision;
 pending=(async()=>{
  let data=await request('/api/emoji-favourites');
  let legacy=[];try{legacy=normaliseEmojiFavourites(JSON.parse(localStorage.getItem(legacyKey)||'[]'))}catch{}
  if(legacy.length){data=await request('/api/emoji-favourites/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({favourites:legacy})});try{localStorage.removeItem(legacyKey)}catch{}}
  if(version===revision){cache=normaliseEmojiFavourites(data.favourites);notify()}
  return cache;
 })().finally(()=>{pending=null});return pending;
}
export function useEmojiFavourites(){
 const [favourites,setFavourites]=React.useState([]);
 React.useEffect(()=>{
  const update=()=>setFavourites(cache),refresh=()=>{if(!document.hidden)void load().catch(()=>{})};
  window.addEventListener(eventName,update);window.addEventListener('mooted-emoji-favourites-sync',refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);refresh();
  return()=>{window.removeEventListener(eventName,update);window.removeEventListener('mooted-emoji-favourites-sync',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)};
 },[]);
 const toggle=(event,item)=>{
  event.preventDefault();event.stopPropagation();
  queue=queue.catch(()=>{}).then(async()=>{
   await load();const active=cache.some(entry=>entry.key===item.key);revision++;cache=toggleEmojiFavourite(cache,item);notify();
   try{const data=await request('/api/emoji-favourites/'+encodeURIComponent(item.key),{method:active?'DELETE':'PUT',headers:{'Content-Type':'application/json'},...(active?{}:{body:JSON.stringify({item})})});revision++;cache=normaliseEmojiFavourites(data.favourites);notify()}
   catch(error){revision++;await load().catch(()=>{});window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not save favourite',message:error.message,tone:'warning'}}))}
  }).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not sync favourites',message:error.message,tone:'warning'}})));
 };
 return [favourites,toggle];
}
