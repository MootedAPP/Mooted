import React from 'react';
import {createPortal} from 'react-dom';
import {Search,X} from 'lucide-react';
import {useSheetDrag} from './use-sheet-drag.js';
import './mobile-app-sheet.css';

const mobileQuery = '(max-width:767px), (max-width:1023px) and (pointer:coarse)';

// One listener for the whole app: every message uses this, and hundreds of separate listeners would each redraw on their own.
const query=globalThis.matchMedia?.(mobileQuery),listeners=new Set();
query?.addEventListener?.('change',()=>{for(const notify of [...listeners])notify()});
const subscribe=notify=>{listeners.add(notify);return()=>listeners.delete(notify)};
const isMobile=()=>query?.matches??false;
export function useMobileAppSheet(){
  return React.useSyncExternalStore(subscribe,isMobile,()=>false);
}

// `onEscape` (optional) handles Escape instead of `onClose`, e.g. to go back one page first.
export function MobileAppSheet({children,title,onClose,onEscape,kind='',header=true,portalTarget}){
  const mobile = useMobileAppSheet();
  const backdrop = React.useRef(null);
  const panel = React.useRef(null);
  const close = React.useRef(onClose);
  close.current = onClose;
  const escape = React.useRef(onEscape);
  escape.current = onEscape;
  const drag = useSheetDrag('.mobile-app-sheet',()=>close.current());

  React.useLayoutEffect(()=>{
    if (!mobile || !backdrop.current) return;
    const previous = document.activeElement;
    const element = backdrop.current;
    const viewport = window.visualViewport;
    const update = ()=>{
      element.style.top = (viewport?.offsetTop||0)+'px';
      const height = (viewport?.height||window.innerHeight)+'px';
      element.style.height = height;
      element.style.setProperty('--sheet-visible-height',height);
      element.toggleAttribute('data-keyboard',window.innerHeight-(viewport?.height||window.innerHeight)>120);
    };
    const key = event=>{
      if ([...document.querySelectorAll('.mobile-app-sheet-backdrop')].at(-1)!==element) return;
      if (event.key==='Escape') {
        event.preventDefault();
        event.stopPropagation();
        (escape.current||close.current)();
      }
      if (event.key==='Tab') {
        const items = [...panel.current.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(node=>node.getClientRects().length);
        if (event.shiftKey && (document.activeElement===items[0]||document.activeElement===panel.current)) {
          event.preventDefault();
          items.at(-1)?.focus();
        } else if (!event.shiftKey && document.activeElement===items.at(-1)) {
          event.preventDefault();
          items[0]?.focus();
        }
      }
    };
    update();
    // A field React already focused (autoFocus runs before this effect) keeps focus. A [data-autofocus]
    // element gets it too, except text fields on touch screens, where that would pop up the keyboard.
    const active = document.activeElement;
    if (!(active && active!==panel.current && panel.current.contains(active))) {
      const wanted = panel.current.querySelector('[data-autofocus]');
      const typing = wanted?.matches('textarea,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=range])');
      if (wanted && !(typing && globalThis.matchMedia?.('(pointer:coarse)').matches)) wanted.focus({preventScroll:true});
      else panel.current.focus({preventScroll:true});
    }
    viewport?.addEventListener('resize',update);
    viewport?.addEventListener('scroll',update);
    window.addEventListener('resize',update);
    window.addEventListener('keydown',key,true);
    return ()=>{
      viewport?.removeEventListener('resize',update);
      viewport?.removeEventListener('scroll',update);
      window.removeEventListener('resize',update);
      window.removeEventListener('keydown',key,true);
      if (previous?.isConnected && !previous.matches('input,textarea,[contenteditable=true]')) previous.focus({preventScroll:true});
    };
  },[mobile]);

  if (!mobile || !onClose) return children;
  return createPortal(
    <div ref={backdrop} className="mobile-app-sheet-backdrop" onPointerDown={event=>event.stopPropagation()} onMouseDown={event=>{
      event.stopPropagation();
      if (event.target===event.currentTarget) onClose();
    }} onClick={event=>event.stopPropagation()}>
      <section ref={panel} className={`mobile-app-sheet mobile-app-sheet-${kind}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="mobile-app-sheet-grip" {...drag}><span/></div>
        {header&&<header className="mobile-app-sheet-heading"><b>{title}</b><button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button></header>}
        <div className="mobile-app-sheet-content">{children}</div>
      </section>
    </div>,portalTarget || document.body,
  );
}

export function MobileSearchSheet({open,onOpen,onClose,children}){
  const mobile = useMobileAppSheet();
  if (!mobile) return children;
  return <>
    <button type="button" className="mobile-search-launch" aria-label="Search messages" onClick={onOpen}><Search size={20}/></button>
    {open&&<MobileAppSheet title="Search messages" kind="search" onClose={onClose}>{children}</MobileAppSheet>}
  </>;
}
