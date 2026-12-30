// Developer mode (Settings › Advanced) exposes IDs and other diagnostic actions in menus.
// app/mooted-app.jsx mirrors the signed-in user's setting here so menus elsewhere can read it
// when they render. Menus render on open, so a plain read is enough; no subscription needed.
let enabled=false;

export function setDeveloperMode(value){
  enabled=Boolean(value);
  if(typeof document!=='undefined')document.documentElement.dataset.developerMode=enabled?'on':'off';
}

export const developerMode=()=>enabled;
