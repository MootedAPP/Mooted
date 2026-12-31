import './mobile-notifications.css';
import {safeHex} from './safe-colour.js';
import {Nameplate,nameplateClass} from './decorations.jsx';
import {localDate} from './local-date.js';
import {createPortal,flushSync} from 'react-dom';
import {installMobileViewport} from './mobile-viewport.js';
import {installHorizontalSwipe} from './mobile-swipe.js';
import {MobileProfileSheet} from './mobile-profile-sheet.jsx';
import {MobileProfilePage} from './mobile-profile-page.jsx';
import {createMobileHistory,browserSwipe} from './mobile-history.js';
import {createDrawerMotion,fadeInView} from './mobile-drawer-motion.js';
import MessageMarkdown from "./message-markdown.jsx";
import {MobileCustomStatus} from './mobile-custom-status.jsx';
import {useProfileWidgets,ProfileWidgets} from './profile-widgets.jsx';
import {ProfileBlog} from './profile-blog.jsx';
import {RecentGames} from './recent-games.jsx';
import {ActivityCard} from './rich-presence.jsx';
import {UserAvatar} from './app/user-avatar.jsx';
import {normaliseProfileTabs} from './profile-tabs.js';
import {canShowStatus} from './status-value.js';
import {useSheetDrag} from './use-sheet-drag.js';
import {StatusText} from './status-text.jsx';
import {ownMobileBadgeClass} from './mobile-presence.js';
import {dmPreview,shortAge} from './dm-preview.js';
import {EmojiText} from './emoji-text.jsx';
import {NameText} from './name-style.jsx';
import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';
import {Settings,ArrowLeft,Check,MessageCircle,AtSign,Bell,ChevronDown} from 'lucide-react';

const STATUS_LABELS={online:'Online',idle:'Idle',dnd:'Do not disturb',invisible:'Offline'};
const YOU_TAB_NAMES={overview:'Board',activity:'Activity',blog:'Blog'};

// The "you bar": the phone's main navigation. It replaces the old bottom tab bar.
// Avatar, name, presence and custom status on the person's nameplate (or their accent colour), with Home, Friends and Notifications on the right.
function MobileYouBar({user,decorationParts,unread,page,onOpenYou,onOpenHome,onOpenFriends,onOpenNotifications,onOpenStatus}){
 const status=user.status||'online',label=STATUS_LABELS[status]||'Online';
 const plate=nameplateClass(user);
 // Holding the You part of the bar opens the status sheet instead of your profile.
 const identity=React.useRef(null),hold=React.useRef(null),suppressClick=React.useRef(false),suppressTimer=React.useRef(0),openStatus=React.useRef(onOpenStatus);
 openStatus.current=onOpenStatus;
 React.useEffect(()=>{
  const node=identity.current;if(!node)return;
  const stop=()=>{if(!hold.current)return;clearTimeout(hold.current.timer);hold.current=null};
  const start=(x,y)=>{
   if(!openStatus.current)return;
   stop();suppressClick.current=false;clearTimeout(suppressTimer.current);
   const state={x,y,timer:0,held:false};
   state.timer=setTimeout(()=>{
    if(hold.current!==state)return;
    state.held=true;suppressClick.current=true;
    try{navigator.vibrate?.(10)}catch{}
    openStatus.current?.();
   },420);
   hold.current=state;
  };
  const move=(x,y)=>{const state=hold.current;if(state&&!state.held&&Math.hypot(x-state.x,y-state.y)>10)stop()};
  const finish=(event,aborted=false)=>{
   const state=hold.current;if(!state)return;
   const held=state.held;stop();
   if(aborted){suppressClick.current=false;clearTimeout(suppressTimer.current);return}
   if(held){
    if(event?.type==='pointerup'&&event.cancelable)event.preventDefault();
    clearTimeout(suppressTimer.current);suppressTimer.current=setTimeout(()=>{suppressClick.current=false},300);
   }
  };
  const drop=event=>finish(event,true);
  const touchStart=event=>{if(event.touches.length!==1){stop();return}const touch=event.touches[0];start(touch.clientX,touch.clientY)};
  const touchMove=event=>{const touch=event.touches[0];if(touch)move(touch.clientX,touch.clientY)};
  const touchEnd=event=>finish(event);
  const pointerStart=event=>{if(event.pointerType==='touch'||!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0))return;start(event.clientX,event.clientY)};
  const pointerMove=event=>{if(event.pointerType!=='touch')move(event.clientX,event.clientY)};
  const pointerEnd=event=>{if(event.pointerType!=='touch')finish(event)};
  const preventMenu=event=>event.preventDefault();
  node.addEventListener('touchstart',touchStart);node.addEventListener('touchmove',touchMove);
  node.addEventListener('touchend',touchEnd);node.addEventListener('touchcancel',drop);
  node.addEventListener('pointerdown',pointerStart);node.addEventListener('pointermove',pointerMove);
  node.addEventListener('pointerup',pointerEnd);node.addEventListener('pointercancel',drop);node.addEventListener('contextmenu',preventMenu);
  const swallow=event=>{if(!suppressClick.current)return;suppressClick.current=false;clearTimeout(suppressTimer.current);event.preventDefault();event.stopPropagation();event.stopImmediatePropagation()};
  window.addEventListener('click',swallow,true);
  return()=>{stop();suppressClick.current=false;clearTimeout(suppressTimer.current);window.removeEventListener('click',swallow,true);node.removeEventListener('touchstart',touchStart);node.removeEventListener('touchmove',touchMove);node.removeEventListener('touchend',touchEnd);node.removeEventListener('touchcancel',drop);node.removeEventListener('pointerdown',pointerStart);node.removeEventListener('pointermove',pointerMove);node.removeEventListener('pointerup',pointerEnd);node.removeEventListener('pointercancel',drop);node.removeEventListener('contextmenu',preventMenu)};
 },[]);
 return <nav className={'mobile-you-bar'+(plate?' has-account-nameplate':'')} aria-label="Main navigation" style={{'--yp-accent':safeHex(user.settings?.accentColor,'#6757ff')}}>
  {plate&&<span className="account-nameplate has-mdec-np" aria-hidden="true"><Nameplate id={user.decorations?.nameplate}/></span>}
  <button ref={identity} type="button" className="mobile-you-bar-identity" aria-current={page==='you'?'page':undefined} onClick={onOpenYou} aria-label={`Open your profile, ${user.displayName}. Hold to change your status.`}>
   <span className={'mobile-you-bar-avatar'+(decorationParts?.avatarDecorationClass(user)||'')}>
    {user.avatarUrl?<img src={user.avatarUrl} alt=""/>:user.displayName?.slice(0,1)}
    {decorationParts&&user.decorations?.avatar&&<decorationParts.AvatarDecoration id={user.decorations.avatar} live/>}
    <i className={'presence-'+status+ownMobileBadgeClass(status)} aria-hidden="true"/>
   </span>
   <span className="mobile-you-bar-copy">
    <b>{user.displayName}<ChevronDown aria-hidden="true"/></b>
    <small>{user.customStatus?<StatusText text={user.customStatus}/>:label}</small>
   </span>
  </button>
  <span className="mobile-you-bar-actions">
   <button type="button" className="mobile-you-bar-action" aria-current={page==='home'?'page':undefined} onClick={onOpenHome} aria-label="Home" title="Home"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M13.3 2.9a2 2 0 0 0-2.6 0l-7.5 6.5A2 2 0 0 0 2.5 11v8A2.5 2.5 0 0 0 5 21.5h3.5a1 1 0 0 0 1-1V16a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v4.5a1 1 0 0 0 1 1H19a2.5 2.5 0 0 0 2.5-2.5v-8a2 2 0 0 0-.7-1.6Z"/></svg></button>
   <button type="button" className="mobile-you-bar-action" aria-current={page==='friends'?'page':undefined} onClick={onOpenFriends} aria-label="Friends" title="Friends"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="7.5" r="4.25"/><path d="M1.5 19.2c0-3.6 3.4-5.7 7.5-5.7s7.5 2.1 7.5 5.7c0 .7-.6 1.3-1.3 1.3H2.8c-.7 0-1.3-.6-1.3-1.3ZM15.3 11.5a4.2 4.2 0 0 0 0-8 6.2 6.2 0 0 1 0 8ZM18.4 20.5h2.8c.7 0 1.3-.6 1.3-1.3 0-2.9-2.2-4.9-5.2-5.5a7 7 0 0 1 1.1 6.8Z"/></svg></button>
   <button type="button" className={'mobile-you-bar-bell'+(unread?' has-unread':'')} aria-current={page==='notifications'?'page':undefined} onClick={onOpenNotifications} aria-label={unread?`Notifications, ${unread} unread`:'Notifications'} title="Notifications">
    <Bell aria-hidden="true"/>{unread>0&&<span aria-hidden="true">{unread>99?'99+':unread}</span>}
   </button>
  </span>
 </nav>;
}

function MobileStatusSheet({user,onUser,onClose,statusBusy,statusError,onUpdate}){
 const drag=useSheetDrag('.mobile-status-sheet',onClose,{expandable:true});
 return createPortal(<div className="mobile-status-shade" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)onClose()}}>
  <section className="mobile-status-sheet" role="dialog" aria-modal="true" aria-label="Change status" onMouseDown={event=>event.stopPropagation()}>
   <div className="mobile-status-grip" aria-label="Drag down to close" {...drag}><span/></div>
   <header><b>Set your status</b><button type="button" onClick={onClose}>Close</button></header>
   <MobileCustomStatus user={user} onUser={onUser} onDone={onClose}/>
   {[['online','Online'],['idle','Idle'],['dnd','Do not disturb'],['invisible','Offline']].map(([status,label])=><button type="button" disabled={statusBusy} key={status} aria-pressed={(user.status||'online')===status} onClick={()=>onUpdate(status)}><i className={'presence-'+status+ownMobileBadgeClass(status)}/>{label}{user.status===status&&<Check/>}</button>)}
   {statusError&&<p role="alert">{statusError}</p>}
  </section>
 </div>,document.body);
}

export function MobileNavigation({serverId=null,onFriends,onMessages,onSettings,selection,onUser,user,renderBadges,decorationParts,communities=[],conversations=[],onCommunity,onConversation,isChat,fullscreen}){
 const [statusOpen,setStatusOpen]=React.useState(false),[statusBusy,setStatusBusy]=React.useState(false),[statusError,setStatusError]=React.useState('');
 const [youTab,setYouTab]=React.useState(null);
 const backSteps=React.useRef(null);
 const [page,setPage]=React.useState('home');
 const [notificationFilter,setNotificationFilter]=React.useState('all');
 const [drawer,setDrawer]=React.useState(true),[mobile,setMobile]=React.useState(false);
 const youReturn=React.useRef(null);
 // What shows behind the profile sheet: the screen it was opened from.
 const shownPage=page==='you'?youReturn.current?.page||'home':page;
 const openChat=React.useCallback(()=>{setPage('home');setDrawer(false)},[]);
 React.useEffect(()=>{const query=matchMedia('(max-width: 767px), (max-width: 1023px) and (pointer: coarse)'),update=()=>setMobile(query.matches);update();query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);
 // The You profile slides up as a sheet over whatever was open; closing it returns to that screen.
 const openYou=React.useCallback(()=>{if(page==='you'){document.querySelector('.mobile-profile-sheet-you')?.scrollTo({top:0,behavior:prefersReducedMotion()?'auto':'smooth'});return}youReturn.current={page,drawer};setYouTab(null);setPage('you')},[page,drawer]);
 const closeYou=React.useCallback(()=>{const back=youReturn.current||{page:'home',drawer:true};youReturn.current=null;setYouTab(null);setPage(back.page);setDrawer(back.drawer)},[]);
 const youMember=React.useMemo(()=>({...user,self:true}),[user]);
 const youWidgets=useProfileWidgets(page==='you'?youMember:null);
 const youTabs=normaliseProfileTabs(user.settings?.profileTabs).filter(id=>id==='overview'||id==='activity'||id==='blog');
 const shownYouTab=youTab&&youTabs.includes(youTab)?youTab:youTabs[0]||'overview';
 // Drawer/content motion (mobile batch 22 Nov): `live` gives the swipe and motion code the latest state without re-installing listeners.
 const live=React.useRef({});live.current={mobile,drawer,page,isChat,fullscreen:fullscreen??isChat};
 const motion=React.useMemo(()=>createDrawerMotion(document,{drawerWanted:()=>live.current.mobile&&live.current.drawer,youBarHidden:()=>Boolean(live.current.fullscreen)&&live.current.page!=='notifications'&&live.current.page!=='you'}),[]);
 const gestureCommit=React.useRef(false),shown=React.useRef(null);
 React.useEffect(()=>()=>motion.destroy(),[motion]);
 React.useLayoutEffect(()=>{document.body.classList.toggle('mobile-drawer-open',mobile&&drawer);return()=>{document.body.classList.remove('mobile-drawer-open')}},[mobile,drawer]);
 // Chat mode is set before the slide effect runs below: a swipe preview adds the same class early (mobile-drawer-motion.js),
 // and the effect must toggle it off first on the way back so the motion can keep it on while the view slides away.
 React.useLayoutEffect(()=>{document.body.classList.toggle('mobile-chat-mode',mobile&&!drawer&&(fullscreen??isChat)&&shownPage!=='notifications'&&page!=='you');document.body.classList.toggle('mobile-profile-page',mobile&&shownPage==='notifications');return()=>{document.body.classList.remove('mobile-chat-mode','mobile-profile-page')}},[mobile,drawer,page,isChat,fullscreen]);
 // Tells read tracking (and the server's push check) that the phone's foreground view changed. Sent again on the next
 // frame so a drawer slide that finishes after this render is seen too.
 React.useEffect(()=>{if(!mobile)return;const notify=()=>window.dispatchEvent(new Event('mooted-mobile-view-change'));notify();const frame=requestAnimationFrame(notify);return()=>cancelAnimationFrame(frame)},[mobile,drawer,page,isChat,fullscreen]);
 // Animate view changes that were not made by a swipe: bottom-nav tabs fade in, opening a channel/DM slides it over the drawer, going back slides it away.
 React.useLayoutEffect(()=>{
  const previous=shown.current;shown.current={page,drawer};
  if(!mobile||!previous)return;
  if(gestureCommit.current){gestureCommit.current=false;return}
  if(previous.page===page&&previous.drawer===drawer)return;
  motion.cleanup();
  if(previous.page!==page){if(previous.page==='you'||page==='you')return;const app=document.querySelector('.mooted-app');fadeInView(app?app.querySelectorAll(':scope>'+(page==='notifications'?'.mobile-notifications-page':drawer?':is(.server-rail,.dm-panel)':':is(.friends-view,.community-view,.dm-view,.notes-view,.discover-view,.mooted-forum,.voice-channel-view)')):[]);return}
  if(motion.start(drawer?1:0))motion.settle(drawer?0:1);
 },[mobile,page,drawer,motion]);

 // Another server: its channel list fades in instead of swapping in one frame.
 const shownServer=React.useRef(serverId);
 React.useLayoutEffect(()=>{if(shownServer.current===serverId)return;shownServer.current=serverId;if(mobile&&drawer&&page==='home'&&!motion.active)fadeInView(document.querySelectorAll('.mooted-app>.dm-panel>*'))},[serverId,mobile,drawer,page,motion]);
 // Tapping the tab you are already on goes back to the top of it.
 const toTop=()=>{for(const element of document.querySelectorAll('.mobile-profile-sheet-you,.mobile-notifications-page,.mobile-inbox-list,.friends-view,.friends-view *,.dm-conversation-list'))if(element.scrollTop>0&&element.offsetWidth)element.scrollTo({top:0,behavior:prefersReducedMotion()?'auto':'smooth'})};

 // Keep the browser's Back button in step with the screen (src/mobile-history.js).
 React.useEffect(()=>{
  if(!mobile)return;
  const steps=createMobileHistory(window,{screen:()=>({page:live.current.page,drawer:live.current.drawer}),restore:(next,slid)=>{
   setStatusOpen(false);if(next.page==='friends')onFriends('online');
   if(next.page===live.current.page&&next.drawer===live.current.drawer)return;
   motion.finish();gestureCommit.current=slid; // the browser already slid the page across: do not slide it again
   setPage(next.page);setDrawer(next.drawer);
  }});
  backSteps.current=steps;return()=>{steps.stop();backSteps.current=null};
 },[mobile,motion]);
 React.useEffect(()=>{backSteps.current?.sync()},[mobile,page,drawer]);
 // A chat that goes away while it is on screen (DM closed, group left or deleted) slides back to the list, instead of leaving the friends view under Home.
 const lastChat=React.useRef({isChat,drawer,page});
 React.useEffect(()=>{const previous=lastChat.current;lastChat.current={isChat,drawer,page};if(mobile&&previous.isChat&&!isChat&&!previous.drawer&&!drawer&&previous.page==='home'&&page==='home')setDrawer(true)},[mobile,isChat,drawer,page]);
 React.useEffect(()=>{
  if(!mobile)return;
  // An open sheet/popup (marked by mobile-sheet-motion.js) handles Escape itself, including the synthetic one a swipe-down sends; don't also navigate behind it.
  const key=event=>{if(event.key==='Escape'){if(statusOpen)setStatusOpen(false);else if([...document.querySelectorAll('[data-m3-open]')].some(element=>!element.closest('[data-m3-ghost]')))return;else if(page==='you')closeYou();else if(page!=='home')setPage('home');else if(!drawer)setDrawer(true)}};
  const click=event=>{const channel=event.target.closest('.dm-panel .community-channel-list button'),chat=event.target.closest('.dm-panel .dm-conversation-list>button');if((channel?.querySelector('.community-channel-icon')||channel?.closest('.community-channel-row'))||(chat&&!chat.closest('.dm-folder-head')&&!chat.closest('.dm-folder-chats'))||event.target.closest('[data-mobile-open-content]'))openChat();else if(event.target.closest('.dm-panel .dm-nav button,.members-shortcut:not(.events-shortcut)')){setDrawer(false);setPage('home')}};
  window.addEventListener('mooted-mobile-open-chat',openChat);
  document.addEventListener('keydown',key);document.addEventListener('click',click);
  return()=>{window.removeEventListener('mooted-mobile-open-chat',openChat);document.removeEventListener('keydown',key);document.removeEventListener('click',click);};
 },[mobile,statusOpen,page,drawer,closeYou]);
 React.useEffect(()=>mobile?installMobileViewport(window,document):undefined,[mobile]);
 React.useEffect(()=>{if(!mobile)return;const meta=document.querySelector('meta[name="theme-color"]');const previous=meta?.content;meta?.setAttribute('content',user.theme==='light'?'#f5f2f8':'#19171f');return()=>{if(previous)meta?.setAttribute('content',previous)}},[mobile,user.theme]);
 React.useEffect(()=>{
  if(!mobile)return;let timer,start;
  const cancel=()=>{clearTimeout(timer);timer=null};
  const down=event=>{if(event.pointerType!=='touch'||event.target.closest('.community-message,.dm-message')||(!event.target.closest('.community-channel-list button')&&event.target.closest('button,a,input,textarea,[contenteditable=true]')))return;const target=event.target.closest('.community-messages article,.dm-messages article,.community-member,.community-channel-list button');if(!target)return;start={x:event.clientX,y:event.clientY};timer=setTimeout(()=>{target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:start.x,clientY:start.y}));timer=null},400)};
  const move=event=>{if(start&&(Math.abs(event.clientX-start.x)>10||Math.abs(event.clientY-start.y)>10))cancel()};
  document.addEventListener('pointerdown',down);document.addEventListener('pointermove',move);document.addEventListener('pointerup',cancel);document.addEventListener('pointercancel',cancel);
  return()=>{cancel();document.removeEventListener('pointerdown',down);document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',cancel);document.removeEventListener('pointercancel',cancel)};
 },[mobile]);
 // Swipe left on a community's channel list (or a DM list) to open the chat, swipe right anywhere else to go back to the drawer.
 // The drawer and the view follow the finger, then settle (src/mobile-drawer-motion.js).
 React.useEffect(()=>mobile?installHorizontalSwipe(document,{
  canStart:(target,x)=>{motion.finish();return !browserSwipe(window,x)&&(!live.current.drawer||Boolean(target.closest?.('.dm-panel,.server-rail')))},
  begin:direction=>{
   const state=live.current;
   // On Home the drawer's left swipe opens whatever chat is selected underneath it (community, DM or Explore).
   const open=state.drawer&&direction<0&&(state.fullscreen??state.isChat),close=!state.drawer&&direction>0;
   if((!open&&!close)||!motion.start(open?0:1))return null;
   const width=motion.width||window.innerWidth;
   const commit=()=>{gestureCommit.current=true;try{flushSync(()=>{if(open)openChat();else{setPage('home');setDrawer(true)}})}finally{gestureCommit.current=false}};
   return {
    move:dx=>motion.move(open?-dx/width:1-dx/width),
    end:(completed,velocity)=>motion.settle(completed===open?1:0,completed?commit:null,velocity),
    cancel:()=>motion.settle(open?0:1),
   };
  },
 }):undefined,[mobile,motion,openChat]);

 if(!mobile)return null;
 async function updateStatus(status){if(statusBusy)return;setStatusBusy(true);setStatusError('');try{const response=await fetch('/api/me',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Could not update status.');onUser(data.user);setStatusOpen(false)}catch(error){setStatusError(error.message)}finally{setStatusBusy(false)}}
 const notifications=[...conversations.filter(item=>item.unreadCount>0).map(item=>({kind:'dm',avatar:item.avatarUrl||item.members?.find(member=>member.id!==user.id)?.avatarUrl,key:'dm-'+item.id,name:item.name||item.members?.filter(member=>member.id!==user.id).map(member=>member.displayName).join(', ')||'Direct message',count:item.unreadCount,preview:dmPreview(item,user.id),at:item.lastMessage?.createdAt,open:()=>onConversation(item.id)})),...communities.filter(item=>item.mentionCount>0).map(item=>({kind:'mention',avatar:item.iconUrl,key:'community-'+item.id,name:item.name,count:item.mentionCount,open:()=>onCommunity(item.id)}))];
 const statusLabel=STATUS_LABELS[user.status]||'Online';
 const shownNotifications=notifications.filter(item=>notificationFilter==='all'||item.kind===notificationFilter);
 return <>
  {page==='home'&&<button className="mobile-navigation-toggle" aria-label="Back to channels" onClick={()=>setDrawer(true)}><ArrowLeft/></button>}
  {page==='you'&&<MobileProfileSheet onClose={closeYou} sheetClass="mobile-profile-sheet-you" label="Your profile">
   <MobileProfilePage member={youMember} self renderBadges={renderBadges} onStatusEdit={()=>{setStatusError('');setStatusOpen(true)}}
    bannerAction={<button className="mobile-you-settings" aria-label="User settings" onClick={()=>onSettings('profile')}><Settings/></button>}
    controls={<>
     <button className="mobile-you-status" onClick={()=>{setStatusError('');setStatusOpen(true)}}><i className={'presence-'+(user.status||'online')} aria-hidden="true"/><span>{statusLabel}</span><ChevronDown aria-hidden="true"/></button>
     <button className="mobile-edit-profile" onClick={()=>onSettings('profile',true)}>Edit profile</button>
    </>}
    tabs={<nav className="mobile-profile-tabs" aria-label="Profile">{youTabs.map(id=><button type="button" key={id} className={shownYouTab===id?'active':''} aria-current={shownYouTab===id?'page':undefined} onClick={()=>setYouTab(id)}>{YOU_TAB_NAMES[id]}</button>)}</nav>}>
    {shownYouTab==='overview'?<>
     <article><h2>About me</h2><MessageMarkdown text={user.settings?.aboutMe||'No bio yet.'}/></article>
     <ActivityCard userId={user.id} visible={canShowStatus(youMember)}/>
     <article><h2>Member since</h2><p>{localDate(user.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</p></article>
     <ProfileWidgets member={youMember} state={youWidgets}/>
    </>:shownYouTab==='activity'?<article className="mobile-profile-tab-content"><RecentGames member={youMember} visible={canShowStatus(youMember)}/></article>
    :<article className="mobile-profile-tab-content"><ProfileBlog member={youMember} Avatar={UserAvatar}/></article>}
   </MobileProfilePage>
  </MobileProfileSheet>}
  {shownPage==='notifications'&&<section className="mobile-notifications-page">
   <header className="mobile-inbox-header"><h1>Notifications</h1></header>
   <nav className="mobile-inbox-filters" aria-label="Notification filters">{[['all','All'],['dm','Messages'],['mention','Mentions']].map(([key,label])=><button key={key} aria-pressed={notificationFilter===key} onClick={()=>setNotificationFilter(key)}>{label}<em>{notifications.filter(item=>key==='all'||item.kind===key).length}</em></button>)}</nav>
   {shownNotifications.length>0&&<div className="mobile-inbox-list">
    <h3>{notificationFilter==='all'?'Unread':notificationFilter==='dm'?'Messages':'Mentions'} — {shownNotifications.length}</h3>
    {shownNotifications.map(item=><button className="mobile-inbox-item" key={item.key} aria-label={`${item.kind==='dm'?'Direct message':'Community mention'}, ${item.name}${item.preview?`: ${item.preview}`:''}${item.count?`, ${item.count} unread`:''}`} onClick={()=>{setPage('home');setDrawer(false);item.open()}}>
     <span className={'mobile-inbox-avatar '+item.kind}>{item.avatar?<img src={item.avatar} alt=""/>:item.kind==='mention'?<AtSign aria-hidden="true"/>:<MessageCircle aria-hidden="true"/>}<i aria-hidden="true"/></span>
     <span className="mobile-inbox-copy"><b>{item.name}</b><span>{item.preview?<EmojiText text={item.preview}/>:<>{item.count} unread {item.kind==='dm'?(item.count===1?'message':'messages'):(item.count===1?'mention':'mentions')}</>}</span></span>
     <span className="mobile-inbox-meta">{item.at&&<time dateTime={item.at}>{shortAge(item.at)}</time>}<span className="mobile-inbox-count">{item.count>99?'99+':item.count}</span></span>
    </button>)}
   </div>}
   {!shownNotifications.length&&<div className="mobile-notifications-empty"><span className="mobile-notifications-empty-icon"><Bell aria-hidden="true"/></span><h2>{notifications.length?'Nothing here yet':'You’re all caught up'}</h2><p>{notificationFilter==='dm'?'Your unread direct messages will appear here.':notificationFilter==='mention'?'You’ll see community mentions here.':'New messages and mentions will appear here.'}</p></div>}
  </section>}
  {statusOpen&&<MobileStatusSheet user={user} onUser={onUser} onClose={()=>setStatusOpen(false)} statusBusy={statusBusy} statusError={statusError} onUpdate={updateStatus}/>}
  {createPortal(<MobileYouBar user={user} decorationParts={decorationParts} unread={notifications.length} page={page} onOpenYou={openYou} onOpenStatus={()=>{setStatusError('');setStatusOpen(true)}} onOpenHome={()=>{if(page==='home'&&drawer)toTop();setPage('home');setDrawer(true)}} onOpenFriends={()=>{if(page==='friends'){toTop();return}setPage('friends');setDrawer(false);onFriends('online')}} onOpenNotifications={()=>{if(page==='notifications')toTop();setPage('notifications');setDrawer(false)}}/>,document.body)}
 </>;
}
