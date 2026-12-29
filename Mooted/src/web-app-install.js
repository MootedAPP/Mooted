export function isInstalledWebApp(host){
 return Boolean(host?.navigator?.standalone||['standalone','minimal-ui','window-controls-overlay'].some(mode=>host?.matchMedia?.(`(display-mode: ${mode})`).matches));
}
export function createWebAppInstall(host){
 let deferred=null,snapshot={installed:isInstalledWebApp(host),available:false,busy:false,error:''};
 const listeners=new Set(),publish=patch=>{snapshot={...snapshot,...patch};listeners.forEach(fn=>fn())};
 const ready=event=>{event.preventDefault();deferred=event;publish({available:true,error:''})};
 const installed=()=>{deferred=null;publish({installed:true,available:false,busy:false})};
 const modes=['standalone','minimal-ui','window-controls-overlay'].map(mode=>host?.matchMedia?.(`(display-mode: ${mode})`)).filter(Boolean);
 const modeChanged=()=>publish({installed:isInstalledWebApp(host)});
 host?.addEventListener('beforeinstallprompt',ready);host?.addEventListener('appinstalled',installed);modes.forEach(mode=>mode.addEventListener?.('change',modeChanged));
 return {
  getSnapshot:()=>snapshot,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},
  async prompt(){
   if(snapshot.installed||snapshot.busy||!deferred)return false;
   const event=deferred;deferred=null;publish({available:false,busy:true,error:''});
   try{await event.prompt();const choice=await event.userChoice;if(choice?.outcome==='accepted')installed();return true}
   catch{publish({error:'The installation prompt could not open. Use your browser’s install menu or try again.'});return false}
   finally{publish({busy:false})}
  },
  dispose(){host?.removeEventListener('beforeinstallprompt',ready);host?.removeEventListener('appinstalled',installed);modes.forEach(mode=>mode.removeEventListener?.('change',modeChanged));listeners.clear()},
 };
}
export const webAppInstall=createWebAppInstall(typeof window==='undefined'?null:window);
