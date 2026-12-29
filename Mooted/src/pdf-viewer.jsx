import React from 'react';
import {createPortal} from 'react-dom';
import {Download,ExternalLink,FileText,X} from 'lucide-react';
import './pdf-viewer.css';

export function PdfViewer({src,name='PDF document',onClose}){
  const closeRef=React.useRef(null),[loaded,setLoaded]=React.useState(false);
  React.useEffect(()=>{
    const previous=document.activeElement;closeRef.current?.focus();
    const escape=event=>{if(event.key==='Escape'){event.preventDefault();onClose()}};
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('keydown',escape);if(previous?.isConnected)previous.focus?.()};
  },[onClose]);
  return createPortal(<div className="pdf-viewer-shade" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}} onClick={event=>event.stopPropagation()}>
    <section className="pdf-viewer" role="dialog" aria-modal="true" aria-label={`PDF viewer: ${name}`}>
      <header><FileText aria-hidden="true"/><div><b title={name}>{name}</b><small>PDF viewer</small></div><nav aria-label="PDF actions"><a href={src} download={name} title="Download PDF" aria-label="Download PDF"><Download/></a><a href={src} target="_blank" rel="noopener noreferrer" title="Open in browser" aria-label="Open PDF in browser"><ExternalLink/></a><button ref={closeRef} type="button" title="Close viewer" aria-label="Close PDF viewer" onClick={onClose}><X/></button></nav></header>
      <main>{!loaded&&<span className="pdf-viewer-loading" role="status">Opening PDF…</span>}<iframe src={src} title={name} onLoad={()=>setLoaded(true)}/></main>
      <footer><span>Use the document controls to change pages or zoom.</span><a href={src} target="_blank" rel="noopener noreferrer">Having trouble? Open in browser <ExternalLink/></a></footer>
    </section>
  </div>,document.body);
}
