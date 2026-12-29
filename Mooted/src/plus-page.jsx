import React from 'react';
import {ArrowRight,Check,ExternalLink,Gift,Heart,Info,ShoppingBag} from 'lucide-react';
import './plus-page.css';
import {THEMES_ENABLED,PROFILE_BANNERS_ENABLED} from './features.js';
import {PLUS_LIMITS,BILLING_GIFT_DAYS} from './plus-perks.js';
import {useLiveEffect} from './live-updates.js';
import {LandingDecor} from './landing-header.jsx';

const number=value=>value.toLocaleString('en-GB');
const VIDEO_DAYS={free:3,plus:5};
const SCENES=[['blue','Mooted blue'],['lagoon','Lagoon'],['forest','Forest'],['ember','Ember'],['berry','Berry']];
const FREE_FOR_ALL=[
 'Voice and video calls','Screen sharing','Voice messages',PROFILE_BANNERS_ENABLED?'Animated pictures and banners':'Animated profile pictures',
 'Polls and events','Forum, stage and media channels','Roles and permissions','Bots and webhooks','75 custom emojis in every server',
];
// A row of marks: the first `on` are lit, so the difference between the plans can be seen, not just read.
const Marks=({total,on,kind})=><div className={`pl-marks ${kind}`} aria-hidden="true">{Array.from({length:total},(_,i)=><i key={i} className={i<on?'on':''} style={{transitionDelay:`${Math.min(i*12,240)}ms`}}/>)}</div>;
const Meter=({value})=><div className="pl-meter" aria-hidden="true"><i style={{width:`${value*100}%`}}/></div>;

export function PlusPage({user,onOpenGifts,onOpenMembership}){
 const [plan,setPlan]=React.useState({subscription:user.subscription,entitlements:user.entitlements}),[error,setError]=React.useState('');
 const [view,setView]=React.useState('plus'),[scene,setScene]=React.useState('blue');
 useLiveEffect(()=>{let live=true;fetch('/api/me/subscription').then(async r=>{if(!r.ok)throw new Error('Could not load your membership.');return r.json()}).then(data=>{if(live){setPlan(data);setError('')}}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[]);
 const active=Boolean(plan.entitlements?.active),endsAt=plan.subscription?.endsAt;
 // Plus that never ends can't be added to.
 const canBuy=Boolean(plan.storeUrl)&&(!active||Boolean(endsAt));
 const until=endsAt?new Date(endsAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
 const limits=PLUS_LIMITS[view],top=PLUS_LIMITS.plus,isPlus=view==='plus';
 const name=user.displayName||user.username;
 return <div className="plus-new-page plus-fx"><div className="pl" data-scene={scene} data-view={view}>
  <section className="pl-hero"><LandingDecor/>
   <div className="pl-hero-inner">
    <div className="pl-intro"><h1>Room for<br/>a bit more</h1><p>Mooted Plus stretches the limits on your own account. Everything you love about Mooted stays free.</p>
     <div className="pl-actions">{plan.storeUrl&&<a className="pl-button" href={plan.storeUrl} data-mooted-shop="" target="_blank" rel="noopener noreferrer"><ShoppingBag aria-hidden="true"/>{canBuy?active?'Add another month':'Get Plus':'Buy a gift'}</a>}<button type="button" className={'pl-button'+(plan.storeUrl?' outline':'')} onClick={onOpenGifts}><Gift aria-hidden="true"/>Redeem a gift</button><button type="button" className="pl-button outline" onClick={onOpenMembership}>Manage membership</button></div>
     <p className="pl-note">{error?<span role="alert">{error}</span>:active&&!until?'Your Plus doesn’t run out, but you can buy a month for someone else.':canBuy?'You pay on Ko-fi, then we email you a link to claim it. It’s one payment and doesn’t renew.':''}</p>
    </div>
    <div className={`pl-pass${active?' active':''}`} role="group" aria-label="Your membership">
     <header><img src="/mooted-white-wordmark.png" alt="Mooted"/><img src="/plus-badge.png" alt="Plus"/></header>
     <div className="pl-pass-who"><img src={user.avatarUrl||'/mooted-profile-logo.png'} alt=""/><div><strong>{name}</strong><span>@{user.username}</span></div></div>
     <dl><div><dt>Plan</dt><dd>{active?'Plus':'Free'}</dd></div><div><dt>{active&&until?'Until':'Ends'}</dt><dd>{active&&until?until:'Never'}</dd></div></dl>
    </div>
   </div>
  </section>

  <section className="pl-perks">
   <header><h2>Flip the switch</h2>
    <div className="pl-switch" role="group" aria-label="Compare plans"><button type="button" aria-pressed={!isPlus} onClick={()=>setView('free')}>Free</button><button type="button" aria-pressed={isPlus} onClick={()=>setView('plus')}>Plus</button></div>
   </header>
   <div className="pl-grid" aria-live="polite">
    <article className="w3"><h3>Upload size</h3><strong>{limits.mediaUploadMB} MB</strong><p>For each image or video you send.</p><Meter value={limits.mediaUploadMB/top.mediaUploadMB}/></article>
    <article className="w3"><h3>Servers</h3><strong>{limits.maxCommunities}</strong><p>Join or make this many, counting your own.</p><Marks kind="servers" total={top.maxCommunities} on={limits.maxCommunities}/></article>
    <article className="w2"><h3>Images stay for</h3><strong>{limits.imageRetentionDays} days</strong><Marks kind="days" total={top.imageRetentionDays} on={limits.imageRetentionDays}/></article>
    <article className="w2"><h3>Videos stay for</h3><strong>{VIDEO_DAYS[view]} days</strong><Marks kind="days big" total={VIDEO_DAYS.plus} on={VIDEO_DAYS[view]}/></article>
    <article className="w2"><h3>Message length</h3><strong>{number(limits.maxMessageLength)}</strong><p>characters</p><Meter value={limits.maxMessageLength/top.maxMessageLength}/></article>
    {THEMES_ENABLED&&<article className="w4 pl-paint"><div><h3>Themes</h3><strong>{isPlus?'Mix your own':'Ready-made'}</strong><p>{isPlus?'Blend two to five colours into a theme, then save and share it.':'Pick from the default themes.'}</p></div>
     <div className="pl-swatches" role="group" aria-label="Try a colour on this page">{SCENES.map(([id,label])=><button key={id} type="button" data-scene={id} aria-label={label} title={label} aria-pressed={scene===id} onClick={()=>setScene(id)}>{scene===id&&<Check aria-hidden="true"/>}</button>)}<small>Tap a colour to try it on this page</small></div></article>}
    <article className={THEMES_ENABLED?'w2':'w6'}><h3>About Me</h3><strong>{limits.maxBioLength}</strong><p>characters on your profile</p><Meter value={limits.maxBioLength/top.maxBioLength}/></article>
    <article className="w3 pl-person"><img src={user.avatarUrl||'/mooted-profile-logo.png'} alt=""/><div><b>{name}<img src="/plus-badge.png" alt="" className={isPlus?'':'off'}/></b><p>{isPlus?'The Plus badge sits on your profile.':'No Plus badge on Free.'}</p></div></article>
    <article className={`w3 pl-person${isPlus?'':' dim'}`}><span><Gift aria-hidden="true"/></span><div><b>{isPlus?`A ${BILLING_GIFT_DAYS}-day gift to share`:'No gift links'}</b><p>{isPlus?'Paying subscribers get a gift link every billing date.':'Gift links come with a paid Plus subscription.'}</p></div></article>
   </div>
   <p className="pl-hint">If Plus ends, you stay in every server you’ve joined. Free limits apply to new ones.</p>
  </section>

  <section className="pl-free"><h2>Always free, for everyone</h2><ul>{FREE_FOR_ALL.map(item=><li key={item}><Check aria-hidden="true"/>{item}</li>)}</ul></section>
  <nav className="pl-more" aria-label="More about Mooted">
   <a href="https://ko-fi.com/moot" data-mooted-shop="" target="_blank" rel="noopener noreferrer"><Heart aria-hidden="true"/><span><b>Donate</b><small>Helps run and improve Mooted</small></span><ExternalLink aria-hidden="true"/></a>
   <a href="/about"><Info aria-hidden="true"/><span><b>Why we built Mooted</b><small>The story so far</small></span><ArrowRight aria-hidden="true"/></a>
  </nav>
 </div></div>;
}
