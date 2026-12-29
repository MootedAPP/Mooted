import React from 'react';
import {createPortal} from 'react-dom';
import {Check,ChevronDown,FolderPlus,Lock,X} from 'lucide-react';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import {categoryTree} from './category-tree.js';
import './channel-create-dialog.css';
import './category-create-dialog.css';

const IDEAS=['Welcome','Community','Gaming','Media','Voice','Staff'];
// Matches the Create channel window. A private category can be opened to roles straight away.
export function CategoryCreateDialog({Select,parentId,setParentId,name,setName,isPrivate,setPrivate,roleIds,setRoleIds,detail,error,onClose,onSubmit}){
 const [busy,setBusy]=React.useState(false),[failed,setFailed]=React.useState(''),mobile=useMobileAppSheet(),input=React.useRef(null),close=()=>{if(!busy)onClose()};
 React.useEffect(()=>{if(mobile)return;const key=event=>{if(event.key==='Escape'&&!busy)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[busy,onClose,mobile]);
 const owner=Boolean(detail.community.owner),power=detail.permissions||{},roles=owner||power.administrator||power.manageRoles?detail.roles.filter(role=>role.name!=='@everyone'&&(owner||role.position<(detail.viewerRank??0))):[];
 const used=new Set((detail.categories||[]).map(category=>category.name.toLowerCase())),ideas=IDEAS.filter(idea=>!used.has(idea.toLowerCase())).slice(0,5);
 const tops=categoryTree(detail.categories||[]),parent=tops.find(category=>category.id===parentId);
 const submit=async event=>{if(busy){event.preventDefault();return}setBusy(true);setFailed('');try{await onSubmit(event)}catch{setFailed('Could not create this category. Please try again.')}finally{setBusy(false)}};
 const form=<form className="channel-create-dialog ccd-v2 category-create" role={mobile?undefined:'dialog'} aria-modal={mobile?undefined:'true'} aria-labelledby="category-create-title" onSubmit={submit}>
  <header><h2 id="category-create-title">Create category</h2><button type="button" className="ccd-close" aria-label="Close" disabled={busy} onClick={close}><X size={22}/></button></header>
  <main>
   <p className="cat-lead">Group channels under one heading, so they are easier to find.</p>
   <div className={`cat-preview${parent?' inside':''}`} aria-hidden="true">{parent&&<div className="cat-parent"><span>{parent.name}</span><ChevronDown/></div>}<div><span>{name.trim()||'New category'}</span>{isPrivate&&<Lock/>}<ChevronDown/></div><i/><i/></div>
   <label className="ccd-label" htmlFor="category-create-name">Category name</label>
   <div className="ccd-name"><FolderPlus aria-hidden="true"/><input ref={input} id="category-create-name" autoFocus required maxLength={100} value={name} onChange={event=>setName(event.target.value)} placeholder="New category" disabled={busy} autoComplete="off"/></div>
   {ideas.length>0&&<div className="cat-ideas" role="group" aria-label="Name ideas">{ideas.map(idea=><button type="button" key={idea} disabled={busy} className={name===idea?'on':''} onClick={()=>{setName(idea);input.current?.focus()}}>{idea}</button>)}</div>}
   {tops.length>0&&<><label className="ccd-label">Put it inside</label><Select className="cat-inside" ariaLabel="Put it inside" disabled={busy} value={parentId||''} onChange={event=>setParentId(Number(event.target.value)||null)}><option value="">Not inside another category</option>{tops.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</Select></>}
   <div className="ccd-private"><div><b><Lock aria-hidden="true"/>Private category</b><p>Only you, administrators and the roles you choose can see it. New channels inside start private too.{parent&&!isPrivate?` Off, it starts with the same permissions as ${parent.name}.`:''}</p></div>
    <button type="button" role="switch" aria-checked={isPrivate} aria-label="Private category" className={`ccd-switch${isPrivate?' on':''}`} disabled={busy} onClick={()=>setPrivate(!isPrivate)}><span>{isPrivate?<Check/>:<X/>}</span></button></div>
   {isPrivate&&roles.length>0&&<><h3 className="ccd-label">Roles that can see it</h3><div className="cat-ideas cat-roles">{roles.map(role=>{const on=roleIds.includes(role.id);return <button type="button" key={role.id} aria-pressed={on} className={on?'on':''} disabled={busy} onClick={()=>setRoleIds(on?roleIds.filter(id=>id!==role.id):[...roleIds,role.id])}>{on?<Check/>:<i style={{background:role.color||'#99aab5'}}/>}{role.name}</button>})}</div></>}
   {isPrivate&&!roles.length&&<p className="cat-lead">You can add roles and people later in the category settings.</p>}
   {(error||failed)&&<p className="channel-create-error" role="alert">{error||failed}</p>}
  </main>
  <footer><button type="button" className="ccd-cancel" disabled={busy} onClick={close}>Cancel</button><button className="ccd-submit" disabled={busy||!name.trim()}>{busy?'Creating…':'Create category'}</button></footer>
 </form>;
 if(mobile)return <MobileAppSheet title="Create category" kind="create-channel" header={false} onClose={close}>{form}</MobileAppSheet>;
 return createPortal(<div className="channel-create-shade" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}>{form}</div>,document.body);
}
