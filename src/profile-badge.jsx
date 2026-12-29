import {orderedBadges} from './badge-preferences.js';
import React from 'react';

// One tooltip shared by every badge. It stays in the page and only moves: adding and removing one each
// time made the browser restyle the whole page, which showed as a tear over animated profiles.
let tip=null,owner=null;
function hideTip(from){if(!tip||(from&&owner!==from))return;owner=null;tip.style.opacity='0';window.removeEventListener('resize',hideNow);window.removeEventListener('scroll',hideNow,true)}
const hideNow=()=>hideTip();
function readyTip(){
 if(!tip?.isConnected){tip=document.createElement('span');tip.id='mooted-badge-tooltip';tip.setAttribute('aria-hidden','true');tip.className='mooted-badge-tooltip';tip.style.cssText='left:0;top:0;width:max-content;opacity:0;will-change:transform,opacity';
  // The text is there from the start so its font is ready before the first popup.
  const picture=document.createElement('img'),name=document.createElement('b'),note=document.createElement('small');picture.alt='';name.textContent='Badge';tip.append(picture,name,note);document.body.append(tip)}
}
// Whole screen pixels, also when Windows or the browser is zoomed. Anything between them is drawn blurry.
const snap=value=>Math.round(value*devicePixelRatio)/devicePixelRatio;
function showTip(item,{src,label,note}){
 readyTip();hideTip();owner=item;
 const [picture,title,small]=tip.children;if(picture.getAttribute('src')!==src)picture.src=src;title.textContent=label;small.textContent=note;
 const anchor=item.getBoundingClientRect(),center=anchor.left+anchor.width/2,width=tip.offsetWidth,height=tip.offsetHeight,left=Math.max(8,Math.min(window.innerWidth-width-8,center-width/2)),below=anchor.top<height+20;
 if(tip.classList.contains('below')!==below)tip.classList.toggle('below',below);
 tip.style.setProperty('--badge-arrow',Math.max(18,Math.min(width-18,center-left))+'px');
 tip.style.transform=`translate(${snap(left)}px,${snap(below?anchor.bottom+12:anchor.top-height-12)}px)`;tip.style.opacity='1';
 window.addEventListener('resize',hideNow);window.addEventListener('scroll',hideNow,true);
}

export function ProfileBadge({src,label,note,onOpen}){
 const item=React.useRef(null),touch=React.useRef(false);
 const show=()=>{if(!touch.current)showTip(item.current,{src,label,note})},hide=()=>hideTip(item.current),open=event=>{event.preventDefault();event.stopPropagation();hide();onOpen()};
 React.useEffect(()=>{const node=item.current;readyTip();return()=>hideTip(node)},[]);
 return <span ref={item} className="profile-badge-item" tabIndex={0} role="button" aria-haspopup="dialog" aria-label={`${label}: ${note}`} onPointerDown={event=>{touch.current=event.pointerType==='touch'}} onMouseEnter={show} onMouseLeave={hide} onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))show()}} onBlur={hide} onKeyDown={event=>{if(event.key==='Escape')hide();else if(event.key==='Enter'||event.key===' ')open(event)}} onClick={open}><img src={src} alt=""/></span>;
}

// Profiles show this many badges; the rest are counted beside them and listed in the badges window.
// The badges someone shows, in their order: [id, picture, name, short line for its popup].
export const profileBadgeList = (user,includeHidden=false) => {
 if(!Array.isArray(user?.badges)||!user.badges.length)return [];
 const since=user.plusSince||user.subscription?.startedAt;const validDate=since&&!Number.isNaN(new Date(since).getTime());
 const plusNote=validDate?'Subscriber since '+new Date(since).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Subscriber';
 const badges=[['staff','/staff-badge.svg','Mooted Staff','Part of the Mooted team'],['plus','/plus-badge.png','Mooted Plus',plusNote],['moderator','/moderator-badge.svg','Verified Moderator','Helps keep Mooted servers safe'],['bug-hunter-green','/bug-hunter-green.png','Bug Hunter','Finds bugs so we can fix them'],['bot-developer','/bot-developer-badge.svg','Verified Bot Developer','Made a verified bot']];
 return orderedBadges(user.badges,user.settings?.badgePreferences,includeHidden).map(id=>badges.find(([badge])=>badge===id)).filter(Boolean);
};

export const ProfileBadges = ({user,className=''}) => {
 const badges=profileBadgeList(user);if(!badges.length)return null;
 // Clicking a badge opens the badges window (badge-window.jsx).
 const openBadge=selected=>window.dispatchEvent(new CustomEvent('mooted-open-badges',{detail:{user,selected}}));
 return <span className={`profile-badges ${className}`}>{badges.map(([badge,src,label,note])=><ProfileBadge key={badge} src={src} label={label} note={note} onOpen={()=>openBadge(badge)}/>)}</span>;
};
