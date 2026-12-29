import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';

// Floating "unsaved changes" popout for portal pages, modelled on the in-app settings save bar.
// Render it only while there are unsaved changes. Bump `attention` (a counter) to shake it, e.g.
// when the user tries to leave the page without saving.
export function DevUnsavedBar({attention=0,busy=false,saveDisabled=false,onReset,onSave,saveLabel='Save changes'}){
 const bar=React.useRef(null),[alerting,setAlerting]=React.useState(false);
 React.useEffect(()=>{
  if(!attention)return;
  setAlerting(true);
  if(!prefersReducedMotion())bar.current?.animate?.([{transform:'translateX(0)'},{transform:'translateX(-10px)'},{transform:'translateX(9px)'},{transform:'translateX(-7px)'},{transform:'translateX(5px)'},{transform:'translateX(-2px)'},{transform:'translateX(0)'}],{duration:460,easing:'ease-in-out'});
  const timer=setTimeout(()=>setAlerting(false),1400);
  return()=>clearTimeout(timer);
 },[attention]);
 // Without onSave the save button submits the surrounding form.
 return <div ref={bar} className={'dev-unsaved-bar'+(alerting?' dev-unsaved-alert':'')} role="status"><span>You have unsaved changes.</span><button type="button" className="dev-unsaved-reset" disabled={busy} onClick={onReset}>Undo</button><button type={onSave?'button':'submit'} className="dev-unsaved-save" disabled={busy||saveDisabled} onClick={onSave}>{busy?'Saving…':saveLabel}</button></div>;
}
