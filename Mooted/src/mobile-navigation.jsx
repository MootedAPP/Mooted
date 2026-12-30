import './mobile-notifications.css';
import {safeHex} from './safe-colour.js';
import {profileThemeStyle} from './colour-themes.js';
import {localDate} from './local-date.js';
import {createPortal,flushSync} from 'react-dom';
import {installMobileViewport} from './mobile-viewport.js';
import {installHorizontalSwipe} from './mobile-swipe.js';
import {createMobileHistory,browserSwipe} from './mobile-history.js';
import {createDrawerMotion,fadeInView} from './mobile-drawer-motion.js';
import MessageMarkdown from "./message-markdown.jsx";
import {MobileCustomStatus} from './mobile-custom-status.jsx';
import {StatusText} from './status-text.jsx';
import {ownMobileBadgeClass} from './mobile-presence.js';
import {dmPreview,shortAge} from './dm-preview.js';
import {EmojiText} from './emoji-text.jsx';
import {NameText} from './name-style.jsx';
import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';
import {Settings,ArrowLeft,Check,MessageCircle,ChevronRight,AtSign} from 'lucide-react';

export function MobileNavigation({serverId=null,onFriends,onMessages,onSettings,selection,onUser,user,renderBadges,decorationParts,communities=[],conversations=[],onCommunity,onConversation,isChat}){
 const [statusOpen,setStatusOpen]=React.useState(false),[statusBusy,setStatusBusy]=React.useState(false),[statusError,setStatusError]=React.useState('');
 const backSteps=React.useRef(null);
 const [page,setPage]=React.useState('home');
 const [notificationFilter,setNotificationFilter]=React.useState('all');
 const [drawer,setDrawer]=React.useState(true),[mobile,setMobile]=React.useState(false);
 const openChat=React.useCallback(()=>{setPage('home');setDrawer(false)},[]);
 React.useEffect(()=>{const query=matchMedia('(max-width: 767px), (max-width: 1023px) and (pointer: coarse)'),update=()=>setMobile(query.matches);update();query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);
 // Drawer/content motion (mobile batch 22 Nov): `live` gives the swipe and motion code the latest state without re-installing listeners.
 const live=React.useRef({});live.current={mobile,drawer,page,isChat};
 const motion=React.useMemo(()=>createDrawerMotion(document,{drawerWanted:()=>live.current.mobile&&live.current.drawer}),[]);
 const gestureCommit=React.useRef(false),shown=React.useRef(null);
 React.useEffect(()=>()=>motion.destroy(),[motion]);
 React.useLayoutEffect(()=>{document.body.classList.toggle('mobile-drawer-open',mobile&&drawer);return()=>{document.body.classList.remove('mobile-drawer-open')}},[mobile,drawer]);
 // Animate view changes that were not made by a swipe: bottom-nav tabs fade in, opening a channel/DM slides it over the drawer, going back slides it away.
 React.useLayoutEffect(()=>{
  const previous=shown.current;shown.current={page,drawer};
  if(!mobile||!previous)return;
  if(gestureCommit.current){gestureCommit.current=false;return}
  if(previous.page===page&&previous.drawer===drawer)return;
  motion.cleanup();
  if(previous.page!==page){const app=document.querySelector('.mooted-app');fadeInView(app?app.querySelectorAll(':scope>'+(page==='you'?'.mobile-you-page':page==='notifications'?'.mobile-notifications-page':drawer?':is(.server-rail,.dm-panel)':':is(.friends-view,.community-view,.dm-view,.notes-view,.discover-view,.mooted-forum,.voice-channel-view)')):[]);return}
  if(motion.start(drawer?1:0))motion.settle(drawer?0:1);
 },[mobile,page,drawer,motion]);

 // Another server: its channel list fades in instead of swapping in one frame.
 const shownServer=React.useRef(serverId);
 React.useLayoutEffect(()=>{if(shownServer.current===serverId)return;shownServer.current=serverId;if(mobile&&drawer&&page==='home'&&!motion.active)fadeInView(document.querySelectorAll('.mooted-app>.dm-panel>*'))},[serverId,mobile,drawer,page,motion]);
 // Tapping the tab you are already on goes back to the top of it.
 const toTop=()=>{for(const element of document.querySelectorAll('.mobile-you-page,.mobile-notifications-page,.mobile-inbox-list,.friends-view,.friends-view *,.dm-conversation-list'))if(element.scrollTop>0&&element.offsetWidth)element.scrollTo({top:0,behavior:prefersReducedMotion()?'auto':'smooth'})};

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
 React.useEffect(()=>{document.body.classList.toggle('mobile-chat-mode',mobile&&!drawer&&page==='home'&&isChat);document.body.classList.toggle('mobile-profile-page',mobile&&(page==='you'||page==='notifications'));return()=>{document.body.classList.remove('mobile-chat-mode','mobile-profile-page')}},[mobile,drawer,page,isChat]);
 React.useEffect(()=>{
  if(!mobile)return;
  // An open sheet/popup (marked by mobile-sheet-motion.js) handles Escape itself, including the synthetic one a swipe-down sends; don't also navigate behind it.
  const key=event=>{if(event.key==='Escape'){if(statusOpen)setStatusOpen(false);else if([...document.querySelectorAll('[data-m3-open]')].some(element=>!element.closest('[data-m3-ghost]')))return;else if(page!=='home')setPage('home');else if(!drawer)setDrawer(true)}};
  const click=event=>{const channel=event.target.closest('.dm-panel .community-channel-list button');if((channel?.querySelector('.community-channel-icon')||channel?.closest('.community-channel-row'))||event.target.closest('.dm-conversation-list button,[data-mobile-open-content]'))openChat();else if(event.target.closest('.dm-panel .dm-nav button,.members-shortcut:not(.events-shortcut)')){setDrawer(false);setPage('home')}};
  window.addEventListener('mooted-mobile-open-chat',openChat);
  document.addEventListener('keydown',key);document.addEventListener('click',click);
  return()=>{window.removeEventListener('mooted-mobile-open-chat',openChat);document.removeEventListener('keydown',key);document.removeEventListener('click',click);};
 },[mobile,statusOpen,page,drawer]);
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
 // Swipe left on a community's channel list to open the chat, swipe right anywhere else to go back to the drawer.
 // The drawer and the view follow the finger, then settle (src/mobile-drawer-motion.js).
 React.useEffect(()=>mobile?installHorizontalSwipe(document,{
  canStart:(target,x)=>{motion.finish();return !browserSwipe(window,x)&&(!live.current.drawer||Boolean(target.closest?.('.dm-panel,.server-rail')))},
  begin:direction=>{
   const state=live.current;
   // On Home (DM list next to the server rail) a left swipe does nothing; it only opens a community's channel.
   const open=state.drawer&&direction<0&&state.isChat&&Boolean(document.querySelector('.mooted-app.community-mode')),close=!state.drawer&&direction>0;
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
 return <>
  {page==='home'&&!drawer&&<button className="mobile-navigation-toggle" aria-label="Back to channels" onClick={()=>setDrawer(true)}><ArrowLeft/></button>}
  {page==='you'&&<section className={'mobile-you-page'+(decorationParts?.frameClass(user)||'')} style={profileThemeStyle(user.settings?.profileTheme)}>{decorationParts&&<decorationParts.ProfileFrame id={user.decorations?.frame}/>}<div className="mobile-you-banner" style={{background:user.bannerUrl?'url('+user.bannerUrl+') center/cover':safeHex(user.settings?.accentColor,'#6757ff')}}/><div className="mobile-you-identity"><div className={'mobile-you-avatar'+(decorationParts?.avatarDecorationClass(user)||'')}>{user.avatarUrl?<img src={user.avatarUrl} alt=""/>:user.displayName?.slice(0,1)}{decorationParts&&user.decorations?.avatar&&<decorationParts.AvatarDecoration id={user.decorations.avatar} live/>}<i className={'presence-'+(user.status||'online')+ownMobileBadgeClass(user.status||'online')}/></div><button className="mobile-you-settings" aria-label="User settings" onClick={()=>onSettings('profile')}><Settings/></button><h1><NameText user={user}/></h1><p>{user.username}{renderBadges?.(user)}</p>{user.customStatus&&<p className="mobile-you-custom-status"><StatusText text={user.customStatus}/></p>}<button className="mobile-you-status" onClick={()=>{setStatusError('');setStatusOpen(true)}}>{({online:'Online',idle:'Idle',dnd:'Do not disturb',invisible:'Offline'})[user.status]||'Online'} · Change status</button><button className="mobile-edit-profile" onClick={()=>onSettings('profile',true)}>Edit profile</button><article><h2>About me</h2><MessageMarkdown text={user.settings?.aboutMe||'No bio yet.'}/><h2>Mooted member since</h2><p>{localDate(user.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</p></article></div></section>}
  {page==='notifications'&&<section className="mobile-notifications-page">
   <header className="mobile-inbox-header"><div><h1>Notifications</h1></div><span className="mobile-inbox-total" aria-label={`${notifications.length} unread conversations`}>{notifications.length}</span></header>
   <p className="mobile-notifications-caption">Keep up with your conversations and mentions.</p>
   <nav className="mobile-inbox-filters" aria-label="Notification filters">{[['all','All'],['dm','Messages'],['mention','Mentions']].map(([key,label])=><button key={key} aria-pressed={notificationFilter===key} onClick={()=>setNotificationFilter(key)}>{label}<span>{notifications.filter(item=>key==='all'||item.kind===key).length}</span></button>)}</nav>
   <div className="mobile-inbox-list">{notifications.filter(item=>notificationFilter==='all'||item.kind===notificationFilter).map(item=><button className="mobile-inbox-item" key={item.key} onClick={()=>{setPage('home');setDrawer(item.kind==='mention');item.open()}}>
    <span className={'mobile-inbox-avatar '+item.kind}>{item.avatar?<img src={item.avatar} alt=""/>:item.kind==='mention'?<AtSign/>:<MessageCircle/>}<i/></span>
    <span className="mobile-inbox-copy"><small>{item.kind==='dm'?'Direct message':'Community mention'}</small><b>{item.name}</b><span>{item.preview?<EmojiText text={item.preview}/>:<>{item.count} unread {item.kind==='dm'?(item.count===1?'message':'messages'):(item.count===1?'mention':'mentions')}</>}</span></span>{item.at&&<time dateTime={item.at}>{shortAge(item.at)}</time>}
    <span className="mobile-inbox-count">{item.count>99?'99+':item.count}</span><ChevronRight className="mobile-inbox-arrow"/>
   </button>)}</div>
   {!notifications.some(item=>notificationFilter==='all'||item.kind===notificationFilter)&&<div className="mobile-notifications-empty"><h2>{notifications.length?'Nothing here yet':'You’re all caught up'}</h2><p>{notificationFilter==='dm'?'Your unread direct messages will appear here.':notificationFilter==='mention'?'You’ll see community mentions here.':'New messages and mentions will appear here.'}</p></div>}
  </section>}
  {statusOpen&&<div className="mobile-status-shade" onClick={event=>{if(event.target===event.currentTarget)setStatusOpen(false)}}><section className="mobile-status-sheet" role="dialog" aria-modal="true" aria-label="Change status"><header><b>Set your status</b><button onClick={()=>setStatusOpen(false)}>Close</button></header><MobileCustomStatus user={user} onUser={onUser} onDone={()=>setStatusOpen(false)}/>{[['online','Online'],['idle','Idle'],['dnd','Do not disturb'],['invisible','Offline']].map(([status,label])=><button disabled={statusBusy} key={status} aria-pressed={(user.status||'online')===status} onClick={()=>updateStatus(status)}><i className={'presence-'+status+ownMobileBadgeClass(status)}/>{label}{user.status===status&&<Check/>}</button>)}{statusError&&<p role="alert">{statusError}</p>}</section></div>}
  {!statusOpen&&createPortal(<nav className="mobile-bottom-navigation" aria-label="Main navigation">
   <button aria-current={page==='home'?'page':undefined} onClick={()=>{if(page==='home'&&drawer)toTop();setPage('home');setDrawer(true)}}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M13.3 2.9a2 2 0 0 0-2.6 0l-7.5 6.5A2 2 0 0 0 2.5 11v8A2.5 2.5 0 0 0 5 21.5h3.5a1 1 0 0 0 1-1V16a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v4.5a1 1 0 0 0 1 1H19a2.5 2.5 0 0 0 2.5-2.5v-8a2 2 0 0 0-.7-1.6Z"/></svg><span>Home</span></button>
   <button aria-current={page==='friends'?'page':undefined} onClick={()=>{if(page==='friends'){toTop();return}setPage('friends');setDrawer(false);onFriends('online')}}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="7.5" r="4.25"/><path d="M1.5 19.2c0-3.6 3.4-5.7 7.5-5.7s7.5 2.1 7.5 5.7c0 .7-.6 1.3-1.3 1.3H2.8c-.7 0-1.3-.6-1.3-1.3ZM15.3 11.5a4.2 4.2 0 0 0 0-8 6.2 6.2 0 0 1 0 8ZM18.4 20.5h2.8c.7 0 1.3-.6 1.3-1.3 0-2.9-2.2-4.9-5.2-5.5a7 7 0 0 1 1.1 6.8Z"/></svg><span>Friends</span></button>
   <button className="mobile-notifications-tab" aria-current={page==='notifications'?'page':undefined} onClick={()=>{if(page==='notifications')toTop();setPage('notifications');setDrawer(false)}}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7v3.6l-1.7 3.1a1.2 1.2 0 0 0 1.1 1.8h15.2a1.2 1.2 0 0 0 1.1-1.8L19 12.6V9a7 7 0 0 0-7-7ZM9.2 19a2.9 2.9 0 0 0 5.6 0Z"/></svg><span>Notifications</span>{notifications.length>0&&<i className="mobile-notification-dot"/>}</button>
   <button aria-current={page==='you'?'page':undefined} onClick={()=>{if(page==='you')toTop();setPage('you');setDrawer(false)}}>{user.avatarUrl?<img className="mobile-nav-avatar" src={user.avatarUrl} alt=""/>:<span className="mobile-nav-avatar">{user.displayName?.slice(0,1)}</span>}<span>You</span></button>
  </nav>,document.body)}
 </>;
}
