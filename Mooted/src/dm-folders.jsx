import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowDown,ArrowUp,Check,ChevronDown,FolderInput,FolderMinus,FolderPlus,MoreHorizontal,Pencil,Search,Trash2,Users,X} from 'lucide-react';
import {DM_FOLDER_NAME,MAX_DM_FOLDERS,dmFolderOf,moveChat,moveDmFolder,normaliseDmFolders,saveDmFolder} from './dm-folders.js';
import {dmDropSpot,installDmDrag} from './dm-folder-drag.js';
import {FolderMenu} from './server-folders.jsx';
import {prefersReducedMotion} from './motion-preference.js';
import {safeHex} from './safe-colour.js';
import './channel-settings.css';
import './dm-folders.css';

const OTHER='',NONE=[];
const closedKey=userId=>`mooted:dm-folders-closed:${userId}`;
const readClosed=userId=>{try{const list=JSON.parse(localStorage.getItem(closedKey(userId))||'[]');return new Set(Array.isArray(list)?list:[])}catch{return new Set()}};

// What the server sent, plus the change that is on its way there.
function useSavedFolders(saved,reload){
 const [pending,setPending]=React.useState(null),queue=React.useRef(Promise.resolve()),turn=React.useRef(0);
 const folders=React.useMemo(()=>normaliseDmFolders(pending||saved),[pending,saved]),latest=React.useRef(folders);latest.current=folders;
 const save=React.useCallback(change=>{
  const next=change(latest.current);if(next===latest.current)return;
  latest.current=next;setPending(next);const mine=++turn.current;
  queue.current=queue.current.then(async()=>{
   try{const response=await fetch('/api/me/dm-folders',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({folders:next})});if(!response.ok)throw 0}
   catch{window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not save your folders',message:'Check your connection and try again.',tone:'warning'}}))}
   await reload?.();
  }).catch(()=>{}).then(()=>{if(mine===turn.current)setPending(null)});
 },[reload]);
 return [folders,save];
}

// Splits the chat list into its folders. `items` is one flat list of headings and conversations, in the order to show them.
export function useDmFolders({conversations,saved=NONE,userId,selectedId,reload,phone,nameOf}){
 const [folders,save]=useSavedFolders(saved,reload),[closed,setClosed]=React.useState(()=>readClosed(userId)),[editing,setEditing]=React.useState(null),[menu,setMenu]=React.useState(null),[spot,setSpot]=React.useState(null);
 const list=React.useRef(null),opened=React.useRef(null),many=folders.length>0;
 const toggle=id=>setClosed(old=>{const next=new Set(old);if(next.delete(id))opened.current=id;else next.add(id);try{localStorage.setItem(closedKey(userId),JSON.stringify([...next]))}catch{}return next});
 React.useLayoutEffect(()=>{
  const id=opened.current;opened.current=null;if(id===null||prefersReducedMotion())return;
  [...list.current?.querySelectorAll(':scope>button[data-dm-folder]')||[]].filter(row=>row.dataset.dmFolder===id).slice(0,12).forEach((row,index)=>row.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:170,delay:index*18,easing:'ease-out',fill:'backwards'}));
 },[closed]);
 const items=React.useMemo(()=>{
  if(!many)return conversations;
  const where=new Map(folders.flatMap(folder=>folder.chats.map(chat=>[chat,folder.id]))),groups=new Map([...folders.map(folder=>[folder.id,[]]),[OTHER,[]]]);
  for(const conversation of conversations)groups.get(where.get(conversation.id)||OTHER).push(conversation);
  return [...groups].flatMap(([id,chats])=>[{heading:id,chats},...closed.has(id)?chats.filter(chat=>String(chat.id)===String(selectedId)):chats]);
 },[conversations,folders,closed,selectedId,many]);
 const folderIdOf=conversation=>dmFolderOf(folders,conversation.id)?.id||OTHER;

 // Dragging: a chat goes into the folder it is dropped on, and a folder moves to the line.
 const now=React.useRef(null);now.current={folders,save};
 React.useEffect(()=>{
  if(!many||!list.current)return;const spotAt=(from,y)=>dmDropSpot(list.current,from,y,now.current.folders);
  return installDmDrag(list.current,{
   move:(from,y)=>{const spot=spotAt(from,y);setSpot(old=>JSON.stringify(old)===JSON.stringify(spot)?old:spot)},
   drop:(from,y)=>{const spot=spotAt(from,y);setSpot(null);if(spot)now.current.save(rows=>from.type==='chat'?moveChat(rows,from.id,spot.folder):moveDmFolder(rows,from.id,spot.index))},
   stop:()=>setSpot(null),
  });
 },[many]);
 const rowProps=conversation=>many?{'data-dm-folder':folderIdOf(conversation),'data-dm-chat':conversation.id}:{};
 const create=(chat)=>{if(folders.length>=MAX_DM_FOLDERS){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'You have the most folders you can have',message:`You can have up to ${MAX_DM_FOLDERS}.`,tone:'warning'}}));return}setEditing({id:crypto.randomUUID?.()||`f${Date.now()}`,name:'',chats:chat?[chat.id]:[],fresh:true})};
 const heading=({heading:id,chats})=>{
  const folder=folders.find(one=>one.id===id),name=folder?.name||'Other chats',shut=closed.has(id),unread=shut?chats.reduce((sum,chat)=>sum+(chat.muted?0:chat.unreadCount||0),0):0;
  const openMenu=event=>{event.preventDefault();event.stopPropagation();const box=event.currentTarget.getBoundingClientRect();setMenu({id,left:event.clientX||box.left,top:event.clientY||box.bottom})};
  return <React.Fragment key={'folder:'+id}>
   <div className={`dm-folder-head${shut?' is-closed':''}`} data-dm-folder={id} onContextMenu={folder?openMenu:undefined}>
    <button type="button" className="dm-folder-toggle" aria-expanded={!shut} onClick={()=>toggle(id)}>
     <ChevronDown aria-hidden="true"/><span title={name}>{name}</span>{unread>0&&<em aria-label={`${unread} unread messages`}>{unread>99?'99+':unread}</em>}
    </button>
    {folder?<button type="button" className="dm-folder-more" aria-label={`Options for ${name}`} title="Folder options" onClick={openMenu}><MoreHorizontal/></button>:phone&&<button type="button" className="dm-folder-more" aria-label="New folder" onClick={()=>create()}><FolderPlus/></button>}
   </div>
   {folder&&!shut&&!chats.length&&<p className="dm-folder-empty" data-dm-folder={id}>{phone?'Hold a chat, then drag it here.':'Drag chats here.'}</p>}
  </React.Fragment>;
 };
 const chosen=menu&&folders.find(folder=>folder.id===menu.id),place=chosen?folders.indexOf(chosen):-1,act=change=>()=>{setMenu(null);change()};
 const layers=<>
  {spot&&createPortal(<i className={spot.box?'dm-drop-area':'dm-drop-line'} aria-hidden="true" style={spot.box||spot.line}/>,document.body)}
  {chosen&&<FolderMenu at={menu} label={chosen.name} onClose={()=>setMenu(null)}>
   <button type="button" role="menuitem" onClick={act(()=>setEditing(chosen))}><Pencil/>Edit folder</button>
   {place>0&&<button type="button" role="menuitem" onClick={act(()=>save(now=>moveDmFolder(now,chosen.id,place-1)))}><ArrowUp/>Move up</button>}
   {place<folders.length-1&&<button type="button" role="menuitem" onClick={act(()=>save(now=>moveDmFolder(now,chosen.id,place+1)))}><ArrowDown/>Move down</button>}
   <hr/>
   <button type="button" role="menuitem" title="The chats stay in your list" onClick={act(()=>save(now=>now.filter(folder=>folder.id!==chosen.id)))}><Trash2/>Remove folder</button>
  </FolderMenu>}
  {editing&&<DmFolderEditor folder={editing} folders={folders} conversations={conversations} nameOf={nameOf} userId={userId} phone={phone} onClose={()=>setEditing(null)} onSave={change=>{save(now=>saveDmFolder(now,{id:editing.id,...change}));setEditing(null)}}/>}
 </>;
 const choices=(conversation,done)=>{
  const own=dmFolderOf(folders,conversation.id),run=change=>()=>{done();change()};
  return <>{folders.filter(folder=>folder!==own).slice(0,8).map(folder=><button key={folder.id} onClick={run(()=>save(now=>moveChat(now,conversation.id,folder.id)))}><FolderInput/><span className="dm-folder-choice">Move to {folder.name}</span></button>)}
   {own&&<button onClick={run(()=>save(now=>moveChat(now,conversation.id,OTHER)))}><FolderMinus/>Take out of folder</button>}
   <button onClick={run(()=>create(conversation))}><FolderPlus/>New folder</button></>;
 };
 return {items,heading,rowProps,list,layers,choices,create,many};
}

function DmFolderEditor({folder,folders,conversations,nameOf,userId,phone,onClose,onSave}){
 const [name,setName]=React.useState(folder.name),[chats,setChats]=React.useState(()=>new Set(folder.chats)),[query,setQuery]=React.useState(''),title=React.useId();
 React.useEffect(()=>{const back=document.activeElement,key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose()}};document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);if(back?.isConnected)back.focus?.({preventScroll:true})}},[]);
 // The ones already picked come first; the order is set when the window opens so nothing jumps while choosing.
 const [order]=React.useState(()=>[...conversations].sort((a,b)=>Number(folder.chats.includes(b.id))-Number(folder.chats.includes(a.id))));
 const wanted=query.trim().toLowerCase(),shown=order.filter(chat=>!wanted||nameOf(chat).toLowerCase().includes(wanted)||chat.members.some(member=>member.username?.toLowerCase().includes(wanted)));
 const pick=id=>setChats(old=>{const next=new Set(old);if(!next.delete(id))next.add(id);return next});
 return createPortal(<div className="chset chset-picker-shade" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <form className="chset-picker dm-folder-editor" role="dialog" aria-modal="true" aria-labelledby={title} onSubmit={event=>{event.preventDefault();if(name.trim())onSave({name:name.replace(/\s+/g,' ').trim(),chats:[...chats]})}}>
   <header><h2 id={title}>{folder.fresh?'New folder':'Edit folder'}</h2><button type="button" className="chset-icon-button" aria-label="Close" onClick={onClose}><X/></button></header>
   <label className="dm-folder-field"><b>Folder name</b><input autoFocus={!phone} className="chset-input" value={name} maxLength={DM_FOLDER_NAME} placeholder="Close friends" onChange={event=>setName(event.target.value)}/></label>
   <div className="dm-folder-field dm-folder-pick"><b>Chats</b>
    {order.length>6&&<label className="dm-folder-search"><Search aria-hidden="true"/><input className="chset-input" type="search" value={query} aria-label="Search chats" placeholder="Search chats" onChange={event=>setQuery(event.target.value)}/></label>}
    <div className="dm-folder-chats">{shown.map(chat=>{const on=chats.has(chat.id),other=dmFolderOf(folders,chat.id),person=chat.members.find(member=>member.id!==userId),picture=chat.group?chat.avatarUrl:person?.avatarUrl;return <button type="button" key={chat.id} role="checkbox" aria-checked={on} className={on?'on':''} onClick={()=>pick(chat.id)}>
      <span className="dm-folder-face" style={picture?undefined:{background:safeHex(person?.accentColor,'#6c63ff')}} aria-hidden="true">{picture?<img src={picture} alt=""/>:chat.group?<Users/>:nameOf(chat)[0]?.toUpperCase()}</span>
      <span className="dm-folder-who"><b>{nameOf(chat)}</b>{other&&other.id!==folder.id&&<small>In {other.name}</small>}</span><i aria-hidden="true">{on&&<Check/>}</i></button>})}
     {!shown.length&&<p>{order.length?'No chats match that.':'You don’t have any chats yet.'}</p>}</div></div>
   <footer><button type="button" className="chset-button" onClick={onClose}>Cancel</button><button type="submit" className="chset-button primary" disabled={!name.trim()}>{folder.fresh?'Create folder':'Save'}</button></footer>
  </form>
 </div>,document.body);
}
