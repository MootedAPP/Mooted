// Browser translation (Chrome's "Translate page") replaces the page's text with its own elements. React then fails to
// remove or place text that is no longer where it left it, and that one error used to blank the whole app.
import React from 'react';

export function installTranslationGuard(NodeClass=globalThis.Node){
 if(!NodeClass||NodeClass.prototype.__mootedGuard)return;
 const proto=NodeClass.prototype,{removeChild,insertBefore}=proto;
 Object.defineProperty(proto,'__mootedGuard',{value:true});
 proto.removeChild=function(child){
  if(child&&child.parentNode!==this)return child; // already taken away by the browser
  return removeChild.call(this,child);
 };
 proto.insertBefore=function(child,before){
  if(before&&before.parentNode!==this)return insertBefore.call(this,child,null); // its neighbour is gone: put it last
  return insertBefore.call(this,child,before);
 };
}

export const pageTranslated=()=>/\btranslated-(?:ltr|rtl)\b/.test(globalThis.document?.documentElement.className||'');

// Menus, names and counters change all the time, so while the app is open only messages may be translated.
export function useAppNotTranslated(){
 React.useLayoutEffect(()=>{const {body}=document;body.setAttribute('translate','no');return()=>body.removeAttribute('translate')},[]);
}

// The last safety net: any other error opens the app again by itself. If that fails too, say so instead of going blank.
const QUIET_MS=30000;
export class AppBoundary extends React.Component{
 state={failed:false,round:0};
 last=0;
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(error){
  console.error('Mooted stopped working:',error);
  const again=Date.now()-this.last<QUIET_MS;this.last=Date.now();
  if(!again)this.setState(state=>({failed:false,round:state.round+1}));
 }
 render(){
  if(!this.state.failed)return <React.Fragment key={this.state.round}>{this.props.children}</React.Fragment>;
  const box={position:'fixed',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:24,textAlign:'center',background:'#131218',color:'#f2f0f7',font:'15px/1.5 "DM Sans",system-ui,sans-serif'};
  return <div data-app-crash="" role="alert" style={box}>
   <b style={{fontSize:21}}>Something went wrong</b>
   <span style={{maxWidth:360,color:'#b5b0c2'}}>Mooted ran into a problem and had to stop. Reload to carry on where you left off.</span>
   <button type="button" onClick={()=>location.reload()} style={{marginTop:6,padding:'11px 22px',border:0,borderRadius:8,background:'#625bea',color:'#fff',font:'600 14px "DM Sans",system-ui,sans-serif',cursor:'pointer'}}>Reload Mooted</button>
  </div>;
 }
}
