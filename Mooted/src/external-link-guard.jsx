import {chatPrefs} from './chat-prefs.js';
import {isMootedUrl} from './mooted-links.js';
import './link-feedback.css';
import React from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,TriangleAlert,X} from 'lucide-react'

const trustedKey='mooted:trusted-external-domains'
const trustedDomains=()=>{try{return new Set(JSON.parse(localStorage.getItem(trustedKey)||'[]'))}catch{return new Set()}}

// Opens a URL that is not an <a href> (e.g. a link channel) through the same warning as clicked links,
// always without window.opener.
export const openExternalLink=url=>window.dispatchEvent(new CustomEvent('mooted-open-external-link',{detail:url}))

export default function ExternalLinkGuard(){
  const [destination,setDestination]=React.useState(''),[alwaysTrust,setAlwaysTrust]=React.useState(false)
  React.useEffect(()=>{const intercept=event=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const anchor=event.target.closest('a[href]');if(!anchor)return;let url;try{url=new URL(anchor.href,location.href)}catch{return}/* Mooted's own shop and donation buttons. Links in messages never have this attribute. */if(anchor.hasAttribute('data-mooted-shop')&&url.origin==='https://ko-fi.com')return;const githubProfile=anchor.hasAttribute('data-github-connection')&&url.origin==='https://github.com'&&!url.username&&!url.password&&!url.search&&!url.hash&&/^\/[a-z\d][a-z\d-]{0,38}$/i.test(url.pathname);if(githubProfile||!['http:','https:'].includes(url.protocol)||isMootedUrl(url,location.origin)||chatPrefs().trustLinks||trustedDomains().has(url.hostname))return;event.preventDefault();event.stopPropagation();setAlwaysTrust(false);setDestination(url.href)};document.addEventListener('click',intercept,true);return()=>document.removeEventListener('click',intercept,true)},[])
  React.useEffect(()=>{const open=event=>{let url;try{url=new URL(String(event.detail||''),location.href)}catch{return}if(!['http:','https:'].includes(url.protocol))return;if(isMootedUrl(url,location.origin)||chatPrefs().trustLinks||trustedDomains().has(url.hostname)){window.open(url.href,'_blank','noopener,noreferrer');return}setAlwaysTrust(false);setDestination(url.href)};window.addEventListener('mooted-open-external-link',open);return()=>window.removeEventListener('mooted-open-external-link',open)},[])
  React.useEffect(()=>{if(!destination)return;/* Escape closes only this warning, not the profile under it. */const close=event=>{if(event.key!=='Escape')return;event.stopPropagation();setDestination('')};window.addEventListener('keydown',close,true);return()=>window.removeEventListener('keydown',close,true)},[destination])
  if(!destination)return null
  const hostname=new URL(destination).hostname
  const visit=()=>{if(alwaysTrust){const domains=trustedDomains();domains.add(hostname);localStorage.setItem(trustedKey,JSON.stringify([...domains]))}window.open(destination,'_blank','noopener,noreferrer');setDestination('')}
  return createPortal(<div className="external-link-shade" onMouseDown={event=>event.target===event.currentTarget&&setDestination('')}><section className="external-link-modal" role="dialog" aria-modal="true" aria-labelledby="external-link-title"><header><h2 id="external-link-title">External link warning</h2><button onClick={()=>setDestination('')} aria-label="Close"><X/></button></header><div className="external-link-warning-icon"><TriangleAlert/></div><h3>You are about to leave Mooted</h3><p>External links can be dangerous. Be careful.</p><label className="external-link-destination"><b>Destination URL:</b><span>{destination}</span></label><label className="external-link-trust"><input type="checkbox" checked={alwaysTrust} onChange={event=>setAlwaysTrust(event.target.checked)}/><i/><span>Always trust <b>{hostname}</b> and skip this warning next time</span></label><footer><button onClick={()=>setDestination('')}>Cancel</button><button autoFocus onClick={visit}>Visit site <ArrowRight/></button></footer></section></div>,document.body)
}
