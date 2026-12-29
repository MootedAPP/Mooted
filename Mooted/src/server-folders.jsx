import React from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,Check,Code,Coffee,Folder,FolderInput,FolderMinus,FolderOutput,FolderPlus,Gamepad2,Heart,MailOpen,Music,Settings,Star,Volume2,X} from 'lucide-react';
import {allFolders,canWrap,changeFolder,dissolveFolder,fitsInside,folderOf,moveItem,normaliseFolders,parentOf,removeFromFolder,takeOut,wrapInFolder,wrapItem} from './server-folders.js';
import {prefersReducedMotion} from './motion-preference.js';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import {installRailTouch} from './rail-touch.js';
import {Switch} from './channel-permissions.jsx';
import './channel-settings.css';
import './server-folders.css';

const ICONS={folder:Folder,star:Star,heart:Heart,gamepad:Gamepad2,music:Music,book:BookOpen,code:Code,coffee:Coffee};
const COLOURS=['','#6c63ff','#3b82f6','#14b8a6','#22a55b','#eab308','#f97316','#ef4444','#ec4899'];

// Folder state: what the server sent, plus the change that is on its way there.
export function useServerFolders(communities,saved,reload){
 const [pending,setPending]=React.useState(null),queue=React.useRef(Promise.resolve()),turn=React.useRef(0);
 const layout=React.useMemo(()=>normaliseFolders(pending||saved,communities.map(item=>item.id)),[pending,saved,communities]);
 const latest=React.useRef(layout);latest.current=layout;
 const save=React.useCallback(change=>{
  const next=typeof change==='function'?change(latest.current):change;if(next===latest.current)return;
  latest.current=next;setPending(next);const mine=++turn.current;
  queue.current=queue.current.then(async()=>{
   try{const response=await fetch('/api/me/server-folders',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({layout:next})});if(!response.ok)throw 0}
   catch{window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not save your folders',message:'Check your connection and try again.',tone:'warning'}}))}
   await reload();if(mine===turn.current)setPending(null);
  }).catch(()=>{if(mine===turn.current)setPending(null)});
 },[reload]);
 return [layout,save];
}

export const folderName=(folder,byId)=>folder.name||folder.serverIds.map(id=>byId.get(id)?.name).filter(Boolean).join(', ');
// "Games › Chess" for a folder inside another one.
const pathName=({folder,path},byId)=>[...path,folder].map(one=>folderName(one,byId)).join(' › ');
const mapOf=communities=>new Map(communities.map(item=>[String(item.id),item]));

const same=(a,b)=>a===b||Boolean(a&&b)&&a.mode===b.mode&&a.target.type===b.target.type&&a.target.id===b.target.id&&a.line?.top===b.line?.top;
// Works out where a drop at this height would land, and where to draw the line for it. Looks at one list of rows at a
// time: the server list, then the open folder under the pointer, and so on inwards.
function dropSpot(rail,y,from,layout){
 const box=node=>node.getBoundingClientRect(),nodes=[...rail.querySelectorAll('[data-rail-folder],[data-rail-server]')],holder=node=>node.parentElement.closest('[data-rail-folder]');
 const spot=(target,mode,line)=>target.type===from.type&&target.id===from.id?null:{target,mode,line:mode==='inside'?null:line};
 const at=(area,top)=>({left:area.left,width:area.width,top});
 const look=container=>{
  const rows=nodes.filter(node=>holder(node)===container);if(!rows.length)return null;
  const row=rows.reduce((best,node)=>{const b=box(node),gap=y<b.top?b.top-y:y>b.bottom?y-b.bottom:0;return !best||gap<best.gap?{node,gap}:best},null).node,area=box(row),last=container&&row===rows.at(-1);
  const folderId=row.dataset.railFolder,target=folderId?{type:'folder',id:folderId}:{type:'server',id:row.dataset.railServer};
  const before=()=>spot(target,'before',at(area,area.top-7)),after=()=>spot(target,'after',at(area,area.bottom+(last?-1:3)));
  // The lowest part of the last row leads out of the folder.
  const leave=()=>spot({type:'folder',id:container.dataset.railFolder},'after',at(box(container),box(container).bottom+3));
  if(folderId===from.id&&from.type==='folder')return null;
  const fits=fitsInside(layout,from,target);
  if(!folderId){
   const part=(y-area.top)/area.height;
   if(last&&part>.88)return leave();
   if(fits&&part>=.25&&part<=(last?.68:.75))return spot(target,'inside');
   return part<.5?before():after();
  }
  if(y<area.top)return before();
  if(y>area.bottom)return after();
  if(!fits)return (y-area.top)/area.height<.5?before():after();
  const button=box(row.querySelector('.rail-folder-button')),part=(y-button.top)/button.height;
  if(part<.25)return before();
  if(!row.classList.contains('open'))return part>.75?after():spot(target,'inside');
  if(part<=.75)return spot(target,'inside');
  if(part<=1)return spot(target,'first',at(area,button.bottom+3));
  return look(row);
 };
 return look(null);
}

const EASE='cubic-bezier(.22,.9,.3,1)';
// The folder's box. It grows as its servers drop in one after another, and folds back up when it closes.
// Script animations, because the app switches CSS ones off; they skip themselves for reduced motion.
function FolderTrack({id,open,color,servers,level,children}){
 const node=React.useRef(null),before=React.useRef(null),was=React.useRef(open),[shown,setShown]=React.useState(open);
 if(open&&!shown)setShown(true);
 React.useLayoutEffect(()=>{
  if(was.current===open)return;was.current=open;
  const box=node.current;if(prefersReducedMotion()){if(!open)setShown(false);return}
  const button=box.firstElementChild,rows=[...box.children].slice(1),full=box.offsetHeight,style=getComputedStyle(box),pad=parseFloat(style.paddingTop)||0,closed={height:button.offsetHeight+'px',paddingTop:'0px',paddingBottom:'0px',backgroundColor:'transparent'},opened={height:full+'px',paddingTop:pad+'px',paddingBottom:style.paddingBottom,backgroundColor:style.backgroundColor};
  const from=before.current?{...(open?closed:opened),height:before.current+'px'}:open?closed:opened;before.current=null;
  const time=open?260:200,running=[box.animate([from,open?opened:closed],{duration:time,easing:EASE,fill:'forwards'})];
  rows.forEach((row,index)=>{const small={opacity:0,transform:'translateY(-14px) scale(.7)'},rest={opacity:1,transform:'none'};running.push(row.animate(open?[small,rest]:[rest,small],{duration:open?240:130,delay:open?Math.min(index,6)*35:0,easing:EASE,fill:'both'}))});
  const picture=button.firstElementChild;if(picture)running.push(picture.animate([{transform:'scale(.65)',opacity:.3},{transform:'scale(1.08)',opacity:1,offset:.65},{transform:'none'}],{duration:260,easing:'ease-out'}));
  box.classList.add('moving');
  let over=false;const stop=()=>{if(over)return;over=true;box.classList.remove('moving');for(const one of running)one.cancel()};
  Promise.all(running.map(one=>one.finished)).then(()=>{if(over)return;if(open)stop();else{setShown(false)}}).catch(()=>{});
  return()=>{if(!over)before.current=box.offsetHeight;stop()};
 },[open]);
 // Once a closing folder has let go of its servers, drop the held end state with them.
 React.useLayoutEffect(()=>{if(!shown){before.current=null;node.current.classList.remove('moving');for(const one of node.current.getAnimations())one.cancel()}},[shown]);
 return <div ref={node} data-rail-folder={id} data-level={level} className={`rail-folder${shown?' open':''}`} style={color?{'--folder':color}:undefined}>{children}{shown&&servers()}</div>;
}

export function ServerFolderList({communities,layout,save,renderServer,selected,onMarkRead}){
 const byId=mapOf(communities),anchor=React.useRef(null),source=React.useRef(null),[drop,setDrop]=React.useState(null),[menu,setMenu]=React.useState(null),[editing,setEditing]=React.useState(null),[tip,setTip]=React.useState(null);
 const phone=useMobileAppSheet(),current=React.useRef(null);current.current={layout,save};
 // A server that changes folder gets a new button, and the old one never hears its dragend. So the drop ends the drag itself.
 const end=()=>{const from=source.current;source.current=null;setDrop(null);from?.done?.()};
 // The whole server bar takes drops: gaps count as the nearest row, and below the last row means the end of the list.
 React.useEffect(()=>{
  const rail=anchor.current.closest('.server-rail');if(!rail)return;
  const over=event=>{if(!source.current)return;event.preventDefault();event.dataTransfer.dropEffect='move';const spot=dropSpot(rail,event.clientY,source.current,current.current.layout);setDrop(old=>same(old,spot)?old:spot)};
  const leave=event=>{if(!rail.contains(event.relatedTarget))setDrop(null)};
  const dropped=event=>{const from=source.current;if(!from)return;event.preventDefault();event.stopPropagation();const spot=dropSpot(rail,event.clientY,from,current.current.layout);if(spot)current.current.save(rows=>moveItem(rows,{type:from.type,id:from.id},spot.target,spot.mode));end()};
  const stop=()=>{if(source.current)end()};
  rail.addEventListener('dragenter',over);rail.addEventListener('dragover',over);rail.addEventListener('dragleave',leave);rail.addEventListener('drop',dropped);window.addEventListener('dragend',stop);
  return()=>{rail.removeEventListener('dragenter',over);rail.removeEventListener('dragover',over);rail.removeEventListener('dragleave',leave);rail.removeEventListener('drop',dropped);window.removeEventListener('dragend',stop)};
 },[]);
 // Phones: hold a server or folder, then lift for its menu or slide to move it.
 React.useEffect(()=>{
  const rail=anchor.current.closest('.server-rail');if(!rail||!phone)return;
  const spotAt=(from,y)=>dropSpot(rail,y,from,current.current.layout);
  return installRailTouch(rail,{
   move:(from,y)=>{const spot=spotAt(from,y);setDrop(old=>same(old,spot)?old:spot)},
   drop:(from,y)=>{const spot=spotAt(from,y);setDrop(null);if(spot)current.current.save(rows=>moveItem(rows,from,spot.target,spot.mode))},
   stop:()=>setDrop(null),
  });
 },[phone]);
 const mark=(type,id)=>drop?.mode==='inside'&&drop.target.type===type&&drop.target.id===id?' rail-drop-inside':'';
 const server=id=>{
  const community=byId.get(id);if(!community)return null;
  const button=renderServer(community),own=button.props;
  return React.cloneElement(button,{'data-rail-server':id,draggable:!phone,className:own.className+mark('server',id),onDragStart:event=>{own.onDragStart(event);source.current={type:'server',id,done:()=>own.onDragEnd()}},onDragEnd:end});
 };
 const showTip=(event,name)=>{if(source.current)return;const box=event.currentTarget.getBoundingClientRect();setTip({name,left:box.right+14,top:box.top+box.height/2})};
 const folder=(item,level=1)=>{
  const members=item.serverIds.map(id=>byId.get(id)).filter(Boolean),name=folderName(item,byId),Icon=ICONS[item.icon],mentions=members.reduce((sum,one)=>sum+(one.mentionCount||0),0),inside=members.some(one=>String(one.id)===String(selected)),pictures=item.collapsed&&!item.showIcon;
  return <FolderTrack key={item.id} id={item.id} open={!item.collapsed} color={item.color} servers={()=>item.items.map(one=>one.type==='folder'?folder(one,level+1):server(one.id))} level={level}>
   <button type="button" draggable={!phone} className={`server-button rail-folder-button${item.collapsed&&inside?' holds-current':''}${mark('folder',item.id)}`} aria-label={`${name}, folder with ${members.length} ${members.length===1?'server':'servers'}`} aria-expanded={!item.collapsed}
    onDragStart={event=>{event.stopPropagation();setTip(null);source.current={type:'folder',id:item.id};event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',name)}} onDragEnd={end}
    onMouseEnter={event=>showTip(event,name)} onMouseLeave={()=>setTip(null)} onClick={()=>{setTip(null);save(current=>changeFolder(current,item.id,row=>({collapsed:!row.collapsed})))}}
    onContextMenu={event=>{event.preventDefault();event.stopPropagation();setTip(null);const box=event.currentTarget.getBoundingClientRect();setMenu({id:item.id,left:event.clientX||box.right,top:event.clientY||box.top})}}>
    {pictures?<span className="rail-folder-pictures" aria-hidden="true">{members.slice(0,4).map(one=><span key={one.id}>{one.iconUrl?<img src={one.iconUrl} alt="" draggable={false}/>:one.name.slice(0,1).toUpperCase()}</span>)}</span>:<Icon className="rail-folder-icon" fill={item.icon==='folder'||item.icon==='star'||item.icon==='heart'?'currentColor':'none'} aria-hidden="true"/>}
    <span className="server-rail-row-copy"><b>{name}</b><small>{members.length} {members.length===1?'server':'servers'}</small></span>
    {item.collapsed&&members.some(one=>one.voiceMembers?.length>0)&&<span className="server-voice-badge" role="img" aria-label="Voice channel active"><Volume2/></span>}
    {item.collapsed&&members.some(one=>one.unreadCount>0)&&<i className="server-unread-dot" aria-hidden="true"/>}
    {item.collapsed&&mentions>0&&<em className="server-mention-badge">{mentions>99?'99+':mentions}</em>}
   </button>
  </FolderTrack>;
 };
 const opened=menu&&allFolders(layout).find(({folder})=>folder.id===menu.id)?.folder,self=opened&&{type:'folder',id:opened.id},outer=self&&parentOf(layout,self);
 const homes=self?allFolders(layout).filter(({folder})=>folder!==outer&&fitsInside(layout,self,{type:'folder',id:folder.id})).slice(0,6):[],act=change=>()=>{setMenu(null);save(change)};
 return <>
  <span ref={anchor} hidden/>
  {layout.map(item=>item.type==='folder'?folder(item):server(item.id))}
  {drop?.line&&createPortal(<i className="rail-drop-line" aria-hidden="true" style={drop.line}/>,document.body)}
  {tip&&createPortal(<div className="rail-folder-tip" role="tooltip" style={{left:tip.left,top:tip.top}}>{tip.name}</div>,document.body)}
  {opened&&<FolderMenu at={menu} onClose={()=>setMenu(null)}>
   <button type="button" role="menuitem" disabled={!opened.serverIds.some(id=>byId.get(id)?.unreadCount)} onClick={()=>{setMenu(null);onMarkRead(opened.serverIds)}}><MailOpen/>Mark folder as read</button>
   <hr/>
   {outer&&<button type="button" role="menuitem" onClick={act(current=>takeOut(current,self))}><FolderOutput/>Take out of folder</button>}
   {homes.map(home=><button type="button" role="menuitem" key={home.folder.id} title={pathName(home,byId)} onClick={act(current=>moveItem(current,self,{type:'folder',id:home.folder.id},'inside'))}><FolderInput/><span className="rail-folder-choice">Move into {pathName(home,byId)}</span></button>)}
   {canWrap(layout,self)&&<button type="button" role="menuitem" onClick={act(current=>wrapItem(current,self))}><FolderPlus/>Put in a new folder</button>}
   {(outer||homes.length>0||canWrap(layout,self))&&<hr/>}
   <button type="button" role="menuitem" onClick={()=>{setMenu(null);setEditing(opened)}}><Settings/>Folder settings</button>
   <button type="button" role="menuitem" onClick={act(current=>dissolveFolder(current,opened.id))}><FolderMinus/>Remove folder</button>
  </FolderMenu>}
  {editing&&<FolderSettings folder={editing} hint={folderName({...editing,name:''},byId)} onClose={()=>setEditing(null)} onDelete={()=>{save(current=>dissolveFolder(current,editing.id));setEditing(null)}} onSave={change=>{save(current=>changeFolder(current,editing.id,()=>change));setEditing(null)}}/>}
 </>;
}

export function FolderMenu({at,onClose,label='Folder',children}){
 const node=React.useRef(null),[spot,setSpot]=React.useState(at);
 React.useLayoutEffect(()=>{const box=node.current.getBoundingClientRect();setSpot({left:Math.max(8,Math.min(at.left,innerWidth-box.width-8)),top:Math.max(8,Math.min(at.top,innerHeight-box.height-8))});node.current.querySelector('button:not(:disabled)')?.focus({preventScroll:true})},[at]);
 React.useEffect(()=>{
  const away=event=>{if(!node.current?.contains(event.target))onClose()},key=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();return}
   const step={ArrowDown:1,ArrowUp:-1}[event.key];if(!step)return;event.preventDefault();
   const items=[...node.current.querySelectorAll('button:not(:disabled)')];items[(items.indexOf(document.activeElement)+step+items.length)%items.length]?.focus();
  };
  document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',key,true);window.addEventListener('resize',onClose);
  return()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',onClose)};
 });
 return createPortal(<div ref={node} className="chset rail-folder-menu" role="menu" aria-label={label} style={{left:spot.left,top:spot.top}}>{children}</div>,document.body);
}

function FolderSettings({folder,hint,onClose,onDelete,onSave}){
 const phone=useMobileAppSheet(),[name,setName]=React.useState(folder.name),[color,setColor]=React.useState(folder.color),[icon,setIcon]=React.useState(folder.icon),[showIcon,setShowIcon]=React.useState(folder.showIcon),title=React.useId();
 React.useEffect(()=>{const back=document.activeElement,key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose()}};document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);if(back?.isConnected)back.focus?.({preventScroll:true})}},[]);
 return createPortal(<div className="chset chset-picker-shade" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <form className="chset-picker rail-folder-settings" role="dialog" aria-modal="true" aria-labelledby={title} onSubmit={event=>{event.preventDefault();onSave({name:name.trim(),color,icon,showIcon})}}>
   <header><h2 id={title}>Folder settings</h2><button type="button" className="chset-icon-button" aria-label="Close" onClick={onClose}><X/></button></header>
   <label className="rail-folder-field"><b>Folder name</b><input autoFocus={!phone} className="chset-input" value={name} maxLength={60} placeholder={hint} onChange={event=>setName(event.target.value)}/></label>
   <div className="rail-folder-field"><b>Colour</b><div className="rail-folder-colours" role="radiogroup" aria-label="Folder colour">{COLOURS.map(value=><button type="button" key={value||'none'} role="radio" aria-checked={color===value} aria-label={value||'No colour'} title={value?undefined:'No colour'} className={value?'':'none'} style={value?{background:value}:undefined} onClick={()=>setColor(value)}>{color===value&&<Check/>}</button>)}
    <label className={color&&!COLOURS.includes(color)?'custom on':'custom'} style={color&&!COLOURS.includes(color)?{background:color}:undefined} title="Choose any colour"><input type="color" aria-label="Choose any colour" value={color||'#6c63ff'} onChange={event=>setColor(event.target.value)}/></label></div></div>
   <div className="rail-folder-field"><b>Icon</b><div className="chset-reactions" role="radiogroup" aria-label="Folder icon">{Object.entries(ICONS).map(([id,Icon])=><button type="button" key={id} role="radio" aria-checked={icon===id} aria-label={id} className={icon===id?'on':''} onClick={()=>setIcon(id)}><Icon/></button>)}</div></div>
   <div className="chset-row"><div><b>Show the icon when closed</b><p>Otherwise a closed folder shows the servers in it.</p></div><Switch label="Show the icon when closed" checked={showIcon} onChange={setShowIcon}/></div>
   <footer><button type="button" className="chset-button danger" title="The servers stay in your list" onClick={onDelete}>Remove folder</button><span/><button type="button" className="chset-button" onClick={onClose}>Cancel</button><button type="submit" className="chset-button primary">Save</button></footer>
  </form>
 </div>,document.body);
}

// The folder choices in a server's own menu, for touch screens and for anyone not dragging.
export function ServerFolderChoices({community,communities,layout,save,onDone}){
 const id=String(community.id),own=folderOf(layout,id),byId=mapOf(communities),others=allFolders(layout).filter(({folder})=>folder!==own).slice(0,8),run=change=>()=>{save(change);onDone()};
 return <>
  {own&&<button type="button" onClick={run(current=>removeFromFolder(current,id))}><FolderMinus/>Take out of folder</button>}
  {others.map(other=><button type="button" key={other.folder.id} title={pathName(other,byId)} onClick={run(current=>moveItem(current,{type:'server',id},{type:'folder',id:other.folder.id},'inside'))}><Folder/><span className="rail-folder-choice">Move to {pathName(other,byId)}</span></button>)}
  {canWrap(layout,{type:'server',id})&&<button type="button" onClick={run(current=>wrapInFolder(current,id))}><FolderPlus/>{own?'New sub folder':'New folder'}</button>}
  <hr/>
 </>;
}
