import React from 'react';
import {useLiveEffect} from './live-updates.js';
import './billing-settings.css';

export function SubscriptionSettings({onUser,onOpenGifts,onOpenPlus}) {
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),[confirm,setConfirm]=React.useState(false),[busy,setBusy]=React.useState(false);
 const load=React.useCallback(async()=>{const response=await fetch('/api/me/subscription');const result=await response.json();if(!response.ok)throw Error(result.error||'Could not load subscriptions.');setData(result)},[]);
 useLiveEffect(()=>{let active=true;load().catch(reason=>{if(active)setError(reason.message)});return()=>{active=false}},[]);
 async function cancel(resume=false){if(busy)return;setBusy(true);setError('');try{const response=await fetch('/api/me/subscription/'+(resume?'resume':'cancel'),{method:'POST'});const result=await response.json();if(!response.ok)throw Error(result.error||'Could not cancel.');onUser(result.user);setConfirm(false);await load()}catch(reason){setError(reason.message)}finally{setBusy(false)}}
 async function activateCredit(){if(busy)return;setBusy(true);setError('');try{const r=await fetch('/api/me/subscription/activate-credit',{method:'POST'}),result=await r.json();if(!r.ok)throw Error(result.error||'Could not activate gift credit.');onUser(result.user);await load();window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Plus activated',message:'Your gift credit is now active. No payment required.',tone:'success'}}))}catch(e){setError(e.message)}finally{setBusy(false)}}
 const subscription=data?.subscription,active=data?.entitlements.active;
 const credits=data?.credits||[];
 const creditDays=credits.reduce((total,credit)=>total+(/^\d+d$/.test(credit.period)?parseInt(credit.period,10):0),0);
 const creditMonths=credits.reduce((total,credit)=>total+(credit.period==='year'?12:credit.period==='month'?1:0),0);
 const creditLabel=[creditMonths?creditMonths+' '+(creditMonths===1?'month':'months'):'',creditDays?creditDays+' '+(creditDays===1?'day':'days'):''].filter(Boolean).join(' and ');
 const creditStart=credits.length?credits.reduce((first,credit)=>new Date(credit.startsAt)<new Date(first)?credit.startsAt:first,credits[0].startsAt):null;
 const creditEnd=credits.length?credits.reduce((last,credit)=>new Date(credit.endsAt)>new Date(last)?credit.endsAt:last,credits[0].endsAt):null;
 const date=value=>new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'});
 const buy=(label,className)=>data.storeUrl&&<button className={className} onClick={()=>window.open(data.storeUrl,'_blank','noopener,noreferrer')}>{label}</button>;
 const ends=subscription?.endsAt,days=ends?Math.max(0,Math.ceil((new Date(ends)-Date.now())/864e5)):0,cancelled=!!subscription?.cancelAtEnd;
 return <div className="billing-page">
  {error&&<p role="alert" className="billing-message error">{error}<button onClick={()=>{setError('');load().catch(reason=>setError(reason.message))}}>Try again</button></p>}
  {!data?<><h2>Your membership</h2><p role="status">Loading your membership…</p></>:<>
   <section className={'billing-hero membership'+(active?'':' free')}>
    <span className="billing-hero-art"><img src="/plus-badge.png" alt=""/></span>
    <div><h2>Your membership</h2><strong>{active?'Mooted Plus':'Free'}</strong>
     <p>{!active?(creditLabel?'You have '+creditLabel+' of Plus waiting. It costs nothing to start.':'Buy a month on Ko-fi, or redeem a gift.'):!ends?'Yours for good. It never runs out.':(cancelled?'Cancelled. You keep Plus until ':'Active until ')+date(ends)+(days?`, ${days} ${days===1?'day':'days'} left.`:'.')}</p></div>
    <span className="billing-actions">{active?<>{ends&&(cancelled?<button className="main" disabled={busy} onClick={()=>cancel(true)}>{busy?'Restoring…':'Undo cancellation'}</button>:!confirm&&<button onClick={()=>setConfirm(true)}>Cancel</button>)}</>:creditLabel?<button className="main" disabled={busy} onClick={activateCredit}>{busy?'Starting…':'Start Plus now'}</button>:<>{buy('Get Plus','main')}<button onClick={onOpenGifts}>Redeem a gift</button></>}{onOpenPlus&&<button className={active&&!cancelled?'main':''} onClick={onOpenPlus}>See what’s in Plus</button>}</span>
   </section>
   {confirm&&<section className="billing-confirm" role="group" aria-label="Confirm cancellation"><div><b>Cancel Mooted Plus?</b><p>You keep it until {date(ends)}. Nothing else is charged either way.</p></div><span className="billing-actions"><button disabled={busy} onClick={()=>setConfirm(false)}>Keep Plus</button><button className="danger" disabled={busy} onClick={()=>cancel()}>{busy?'Cancelling…':'Cancel Plus'}</button></span></section>}
   <ul className="billing-list plain">
    <li><div><b>Gift credit</b><small>{creditLabel?creditLabel+' saved up'+(active?', '+date(creditStart)+' to '+date(creditEnd)+'. It starts by itself.':'.'):'None saved up. Gifts you redeem while you have Plus add more time.'}</small></div><span className="billing-actions"><button onClick={onOpenGifts}>Open Gifts</button></span></li>
    <li><div><b>Payments</b><small>You pay once on Ko-fi and nothing renews. We email you a link to claim your Plus.</small></div>{active&&ends&&<span className="billing-actions">{buy('Add another month')}</span>}</li>
   </ul>
  </>}
 </div>
}
