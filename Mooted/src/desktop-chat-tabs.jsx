import React from 'react';
import {createPortal} from 'react-dom';
import {Inbox,ArrowLeft,ArrowRight,CircleHelp,Compass,Download,Layers,MoreHorizontal,Pin,PinOff,Plus,Search,Sparkles,Users,X} from 'lucide-react';
import './desktop-chat-tabs.css';
import './desktop-tabs.css';
import {ChannelIcon} from './channel-icon.jsx';
import {StreamerModeButton} from './streamer-mode-view.jsx';
import {InboxButton} from './notification-inbox.jsx';
// The desktop updater continues checking in the background. The toolbar only shows an update in progress or ready.
function DesktopUpdateButton(){
 const bridge=typeof window==='undefined'?null:window.mootedDesktop?.updates;
 const [state,setState]=React.useState(null);
 React.useEffect(()=>{
  if(!bridge)return;
  let live=true,receivedUpdate=false;
  const unsubscribe=bridge.onState(next=>{receivedUpdate=true;if(live)setState(next)});
  bridge.state().then(next=>{if(live&&!receivedUpdate)setState(next)}).catch(()=>{});
  return()=>{live=false;unsubscribe?.()};
 },[bridge]);
 if(!bridge||!state?.enabled||!['downloading','ready'].includes(state.status))return null;
 const ready=state.status==='ready';
 const label=ready
  ? state.version?'Restart to update to version '+state.version:'Restart to update Mooted'
  : 'Downloading update'+(state.version?' '+state.version:'')+'…';
 return <button type="button" className="desktop-chat-help desktop-update-button" data-update={state.status} aria-label={label} title={label} aria-disabled={!ready||undefined} onClick={()=>{if(ready)bridge.run()}}><Download aria-hidden="true"/></button>;
}
const mobileQuery='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const MAX_TABS=20,read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}},write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const goodEntry=entry=>entry&&typeof entry.key==='string'&&['community','dm','page'].includes(entry.kind);
const startTabs=userId=>{const saved=read(`mooted:tabs:${userId}`,{}),tabs=(Array.isArray(saved.tabs)?saved.tabs:[]).filter(tab=>tab?.id&&goodEntry(tab.entry)).slice(0,MAX_TABS);return {tabs,active:tabs.some(tab=>tab.id===saved.active)?saved.active:tabs[0]?.id}};
const newTab=(entry,pinned=false)=>({id:Math.random().toString(36).slice(2,10),pinned,entry});
export const dmTitle=(conversation,userId)=>conversation?.name||conversation?.members?.filter(member=>String(member.id)!==String(userId)).map(member=>member.displayName).join(', ')||'Conversation';
const dmEntry=(conversation,userId)=>({kind:'dm',key:`dm:${conversation.id}`,dmId:conversation.id,label:dmTitle(conversation,userId),icon:conversation.avatarUrl||(!conversation.group&&conversation.members?.find(member=>String(member.id)!==String(userId))?.avatarUrl)||''});
const channelEntry=(community,channel)=>({kind:'community',key:`channel:${community.id}:${channel.id}`,communityId:community.id,channelId:channel.id,channel:{id:channel.id,kind:channel.kind,media:channel.media,stage:channel.stage,announcement:channel.announcement,name:channel.name},label:channel.name,subtitle:community.name,icon:community.iconUrl});

// The tab bar: one tab follows you around as you open chats, pinned tabs stay put. The list is kept on this device.
export function DesktopChatTabs({user,userId,current,communities,conversations,onOpen,onSearch,hidden=false}){
 const [target,setTarget]=React.useState(null),[mobile,setMobile]=React.useState(()=>matchMedia(mobileQuery).matches);
 const [state,setState]=React.useState(()=>startTabs(userId)),[trail,setTrail]=React.useState({list:[],at:-1}),[recent,setRecent]=React.useState(()=>{const saved=read(`mooted:tab-recents:${userId}`,[]);return Array.isArray(saved)?saved.filter(goodEntry):[]});
 const [picker,setPicker]=React.useState(null),[menu,setMenu]=React.useState(null),[drop,setDrop]=React.useState(null),dragging=React.useRef(null),list=React.useRef(null);
 React.useEffect(()=>{const media=matchMedia(mobileQuery),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 React.useLayoutEffect(()=>{setTarget(document.querySelector('.mooted-app'))},[]);
 React.useEffect(()=>write(`mooted:tabs:${userId}`,state),[state,userId]);
 React.useEffect(()=>write(`mooted:tab-recents:${userId}`,recent),[recent,userId]);
 // Whatever is on screen belongs to the active tab, or to the tab that already holds it.
 const {key,label,icon,subtitle}=current||{};
 React.useEffect(()=>{
  if(!key)return;
  setState(({tabs,active})=>{
   const now=tabs.find(tab=>tab.id===active),same=now?.entry.key===key?now:tabs.find(tab=>tab.entry.key===key);
   if(same)return {active:same.id,tabs:tabs.map(tab=>tab===same?{...tab,entry:current}:tab)};
   if(now&&!now.pinned)return {active,tabs:tabs.map(tab=>tab===now?{...tab,entry:current}:tab)};
   const made=newTab(current),room=tabs.length<MAX_TABS?tabs:tabs.filter(tab=>tab!==tabs.find(item=>!item.pinned));
   return {active:made.id,tabs:[...room,made]};
  });
  setTrail(({list,at})=>list[at]?.key===key?{list,at}:{list:[...list.slice(0,at+1),current].slice(-50),at:Math.min(at+1,49)});
  if(current.kind!=='page')setRecent(items=>[current,...items.filter(item=>item.key!==key)].slice(0,12));
 },[key,label,icon,subtitle]);
 React.useLayoutEffect(()=>{list.current?.querySelector('.ctab.on')?.scrollIntoView({block:'nearest',inline:'nearest'})},[state.active,target,mobile]);
 const open=tab=>{setState(value=>({...value,active:tab.id}));if(tab.entry.key!==key)onOpen(tab.entry)};
 const step=by=>{const at=trail.at+by,entry=trail.list[at];if(!entry)return;setTrail({list:trail.list,at});onOpen(entry)};
 const close=tab=>{
  if(state.tabs.length<2)return;const index=state.tabs.indexOf(tab),rest=state.tabs.filter(item=>item!==tab),next=rest[Math.min(index,rest.length-1)];
  setState({tabs:rest,active:tab.id===state.active?next.id:state.active});if(tab.id===state.active)onOpen(next.entry);
 };
 const pin=tab=>setState(value=>{const rest=value.tabs.filter(item=>item.id!==tab.id),pins=rest.filter(item=>item.pinned),others=rest.filter(item=>!item.pinned);return {...value,tabs:[...pins,{...tab,pinned:!tab.pinned},...others]}});
 const closeOthers=tab=>{const rest=state.tabs.filter(item=>item.pinned||item.id===tab.id);setState({tabs:rest,active:rest.some(item=>item.id===state.active)?state.active:tab.id});if(!rest.some(item=>item.id===state.active))onOpen(tab.entry)};
 const choose=entry=>{setPicker(null);const has=state.tabs.find(tab=>tab.entry.key===entry.key);if(has)return open(has);if(state.tabs.length>=MAX_TABS)return window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Too many tabs',message:`You can have ${MAX_TABS} tabs open. Close one first.`,tone:'warning'}}));const made=newTab(entry);setState(value=>({tabs:[...value.tabs,made],active:made.id}));onOpen(entry)};
 const place=(event,tab)=>{const from=state.tabs.find(item=>item.id===dragging.current);if(!from||from===tab||from.pinned!==tab.pinned)return null;const box=event.currentTarget.getBoundingClientRect();return {id:tab.id,after:event.clientX>box.left+box.width/2}};
 const move=spot=>setState(value=>{const from=value.tabs.find(item=>item.id===dragging.current),rest=value.tabs.filter(item=>item!==from),index=rest.findIndex(item=>item.id===spot.id);if(!from||index<0)return value;rest.splice(index+(spot.after?1:0),0,from);return {...value,tabs:rest}});
 if(mobile||!target||hidden)return null; // hidden: Appearance > "Show tab bar" is off
 const community=entry=>communities.find(item=>String(item.id)===String(entry.communityId)),conversation=entry=>conversations.find(item=>String(item.id)===String(entry.dmId));
 const unread=entry=>entry.kind==='community'?Boolean(community(entry)?.unreadChannelIds?.some(id=>String(id)===String(entry.channelId))):entry.kind==='dm'&&conversation(entry)?.unreadCount>0;
 const face=entry=><EntryFace entry={entry} community={community(entry)}/>;
 const known=entry=>entry.kind==='page'||(entry.kind==='dm'?conversation(entry):community(entry));
 return createPortal(<nav className="desktop-chat-tabs ctabs" aria-label="Tabs">
  <button type="button" className="ctabs-tool" aria-label="Back" title="Back" disabled={trail.at<1} onClick={()=>step(-1)}><ArrowLeft/></button>
  <button type="button" className="ctabs-tool" aria-label="Forward" title="Forward" disabled={trail.at>=trail.list.length-1} onClick={()=>step(1)}><ArrowRight/></button>
  <button type="button" className="ctabs-tool ctabs-search" aria-label="Find a chat" title="Find a chat" onClick={onSearch}><Search/></button>
  <div className="ctabs-list" ref={list}>{state.tabs.map(tab=>{const {entry}=tab,on=tab.id===state.active,name=entry.subtitle?`${entry.label}, ${entry.subtitle}`:entry.label;return <div key={tab.id} className={`ctab${on?' on':''}${tab.pinned?' pinned':''}${drop?.id===tab.id?drop.after?' drop-after':' drop-before':''}`} draggable title={name}
    onDragStart={event=>{dragging.current=tab.id;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',entry.label)}} onDragEnd={()=>{dragging.current=null;setDrop(null)}} onDragOver={event=>{const spot=place(event,tab);if(spot){event.preventDefault();setDrop(spot)}}} onDragLeave={()=>setDrop(null)} onDrop={event=>{const spot=place(event,tab);if(spot){event.preventDefault();move(spot)}setDrop(null)}}
    onMouseDown={event=>{if(event.button===1)event.preventDefault()}} onAuxClick={event=>{if(event.button===1&&!tab.pinned)close(tab)}} onContextMenu={event=>{event.preventDefault();event.stopPropagation();setMenu({tab,left:event.clientX,top:event.clientY})}}>
    <button type="button" className="ctab-open" aria-current={on?'page':undefined} aria-label={`${name}${tab.pinned?', pinned':''}${unread(entry)&&!on?', unread':''}`} onClick={()=>open(tab)}>{tab.pinned?<Pin className="ctab-pin" fill="currentColor"/>:face(entry)}<span>{entry.channel&&<ChannelIcon channel={entry.channel}/>}<b>{entry.label}</b></span></button>
    {unread(entry)&&!on&&<i className="ctab-dot" aria-hidden="true"/>}
    {tab.pinned?<button type="button" className="ctab-side" aria-label={`Options for ${entry.label}`} onClick={event=>{const box=event.currentTarget.getBoundingClientRect();setMenu({tab,left:box.left,top:box.bottom+6})}}><MoreHorizontal/></button>:state.tabs.length>1&&<button type="button" className="ctab-side" aria-label={`Close ${entry.label}`} onClick={()=>close(tab)}><X/></button>}
   </div>})}</div>
  <button type="button" className="ctabs-tool ctabs-add" aria-label="New tab" title="New tab" aria-expanded={Boolean(picker)} onClick={event=>{const box=event.currentTarget.getBoundingClientRect();setPicker(value=>value?null:{left:box.left,top:box.bottom+6})}}><Plus/></button>
  <div className="desktop-chat-utilities"><DesktopUpdateButton/><StreamerModeButton user={user}/><InboxButton/><a className="desktop-chat-help" href="/help" target="_blank" rel="noopener noreferrer" aria-label="Help" title="Help"><CircleHelp aria-hidden="true"/></a></div>
  {picker&&<TabPicker at={picker} userId={userId} communities={communities} conversations={conversations} recent={recent.filter(known)} openKeys={state.tabs.map(tab=>tab.entry.key)} face={face} onChoose={choose} onClose={()=>setPicker(null)}/>}
  {menu&&<TabMenu at={menu} onClose={()=>setMenu(null)}>
   <button type="button" role="menuitem" onClick={()=>{pin(menu.tab);setMenu(null)}}>{menu.tab.pinned?<PinOff/>:<Pin/>}{menu.tab.pinned?'Unpin tab':'Pin tab'}</button>
   {state.tabs.length>1&&<><button type="button" role="menuitem" onClick={()=>{close(menu.tab);setMenu(null)}}><X/>Close tab</button><button type="button" role="menuitem" onClick={()=>{closeOthers(menu.tab);setMenu(null)}}><Layers/>Close other tabs</button></>}
  </TabMenu>}
 </nav>,target);
}

function EntryFace({entry,community}){
 const image=entry.kind==='community'?community?community.iconUrl:entry.icon:entry.icon;
 if(image)return <img className="ctab-face" src={image} alt="" draggable={false}/>;
 if(entry.kind==='page')return <span className="ctab-face plain" aria-hidden="true">{entry.page==='discover'?<Compass/>:entry.page==='plus'?<Sparkles/>:entry.page==='requests'?<Inbox/>:<Users/>}</span>;
 return <span className="ctab-face" aria-hidden="true">{(community?.name||entry.subtitle||entry.label||'?').slice(0,entry.kind==='dm'?1:2).toUpperCase()}</span>;
}

function useDismiss(root,onClose){
 React.useEffect(()=>{const away=event=>{if(!root.current?.contains(event.target)&&!event.target.closest?.('.ctabs-add'))onClose()},key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose()}};document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',key,true);window.addEventListener('resize',onClose);return()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',onClose)}});
}
function TabMenu({at,onClose,children}){
 const root=React.useRef(null);useDismiss(root,onClose);React.useEffect(()=>{root.current.querySelector('button')?.focus({preventScroll:true})},[]);
 return createPortal(<div ref={root} className="ctab-pop ctab-menu" role="menu" style={{left:Math.min(at.left,innerWidth-208),top:at.top}}>{children}</div>,document.body);
}

function TabPicker({at,userId,communities,conversations,recent,openKeys,face,onChoose,onClose}){
 const root=React.useRef(null),[query,setQuery]=React.useState(''),[active,setActive]=React.useState(0),[channels,setChannels]=React.useState([]),asked=React.useRef(false);useDismiss(root,onClose);
 const words=query.trim().toLowerCase();
 // Channel names of every server are only fetched once someone starts searching.
 React.useEffect(()=>{if(!words||asked.current)return;asked.current=true;for(const community of communities.slice(0,40))fetch(`/api/communities/${community.id}`).then(response=>response.ok?response.json():null).then(data=>{if(data)setChannels(rows=>[...rows,...data.channels.filter(channel=>channel.kind!=='voice').map(channel=>channelEntry(data.community,channel))])}).catch(()=>{})},[words,communities]);
 const everything=[...recent,...conversations.map(item=>dmEntry(item,userId)),...channels,{kind:'page',key:'page:online',page:'online',label:'Friends'},{kind:'page',key:'page:discover',page:'discover',label:'Explore'}];
 const rows=(words?everything.filter(entry=>`${entry.label} ${entry.subtitle||''}`.toLowerCase().includes(words)).sort((a,b)=>b.label.toLowerCase().startsWith(words)-a.label.toLowerCase().startsWith(words)):[...recent.filter(entry=>!openKeys.includes(entry.key)),...(recent.some(entry=>!openKeys.includes(entry.key))?[]:conversations.slice(0,6).map(item=>dmEntry(item,userId)).filter(entry=>!openKeys.includes(entry.key)))]).filter((entry,index,all)=>all.findIndex(item=>item.key===entry.key)===index).slice(0,words?20:8);
 React.useEffect(()=>setActive(0),[query]);
 const at2=Math.min(active,Math.max(0,rows.length-1));
 const keys=event=>{const step={ArrowDown:1,ArrowUp:-1}[event.key];if(step&&rows.length){event.preventDefault();const next=(at2+step+rows.length)%rows.length;setActive(next);root.current.querySelectorAll('[role=option]')[next]?.scrollIntoView({block:'nearest'})}else if(event.key==='Enter'&&rows[at2]){event.preventDefault();onChoose(rows[at2])}};
 return createPortal(<div ref={root} className="ctab-pop ctab-picker" role="dialog" aria-label="Open in a new tab" style={{left:Math.max(8,Math.min(at.left,innerWidth-368)),top:at.top}}>
  <label className="ctab-query"><Search/><input autoFocus value={query} placeholder="Open in a new tab…" aria-label="Open in a new tab" onChange={event=>setQuery(event.target.value)} onKeyDown={keys}/></label>
  <h4>{words?'Results':'Previous chats'}</h4>
  <div role="listbox" aria-label={words?'Results':'Previous chats'}>{rows.map((entry,index)=><button type="button" role="option" tabIndex={-1} aria-selected={index===at2} key={entry.key} onMouseEnter={()=>setActive(index)} onClick={()=>onChoose(entry)}>{face(entry)}<span><b>{entry.channel&&<ChannelIcon channel={entry.channel}/>}<span>{entry.label}</span></b><small>{entry.subtitle||(entry.kind==='dm'?'Direct message':'Page')}</small></span></button>)}{!rows.length&&<p>{words?'Nothing matches that.':'Chats you open will show up here.'}</p>}</div>
 </div>,document.body);
}
