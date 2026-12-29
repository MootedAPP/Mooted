// One shared, cached list of the viewer's favourite GIFs. Every embedded GIF used to fetch
// /api/gifs/favourites on its own, which burned through the upload rate limit in GIF-heavy channels.
let cache=null,pending=null,loadedAt=0;
const listeners=new Set();
const TTL=60_000;
const notify=()=>listeners.forEach(listener=>listener(cache||[]));

export function loadGifFavourites({force=false}={}){
  if(!force&&cache&&Date.now()-loadedAt<TTL)return Promise.resolve(cache);
  if(pending)return pending;
  pending=fetch('/api/gifs/favourites').then(response=>response.ok?response.json():{gifs:cache||[]}).then(data=>{
    cache=Array.isArray(data.gifs)?data.gifs:[];loadedAt=Date.now();notify();return cache;
  }).catch(()=>cache||[]).finally(()=>{pending=null});
  return pending;
}

export function subscribeGifFavourites(listener){listeners.add(listener);return()=>listeners.delete(listener)}

export function setGifFavouriteLocally(gif,favourite){
  const list=cache||[];
  cache=favourite?[gif,...list.filter(item=>item.url!==gif.url&&item.id!==gif.id)]:list.filter(item=>item.url!==gif.url&&(gif.id==null||item.id!==gif.id));
  notify();
}

export function isGifFavourite(list,src){return(list||[]).some(item=>item.url===src)}

if(typeof window!=='undefined'){
 const refresh=()=>{if(listeners.size&&!document.hidden)void loadGifFavourites({force:true})};
 window.addEventListener('mooted-gif-favourites-sync',refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
}
