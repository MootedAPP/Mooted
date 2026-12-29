import {dismissMobileSheet} from './mobile-sheet-dismiss.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,Shield,ChevronRight,Clock3} from 'lucide-react';
import './moderator-actions.css';
import {TimeoutMember,isTimedOut} from './timeout-member.jsx';

export function ModeratorActions({member,community,onClose,onUpdated}){
 const [data,setData]=React.useState(null),[nickname,setNickname]=React.useState(''),[roleIds,setRoleIds]=React.useState([]),[rolesOpen,setRolesOpen]=React.useState(false),[timingOut,setTimingOut]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const base=`/api/communities/${community.id}/members/${member.id}`;
 React.useEffect(()=>{const controller=new AbortController();fetch(base+'/edit-options',{signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Could not load member settings.');setData(d);setNickname(d.nickname);setRoleIds(d.roleIds)}).catch(e=>{if(e.name!=='AbortError')setError(e.message)});return()=>controller.abort()},[base]);
 React.useEffect(()=>{const escape=e=>{if(e.key==='Escape'&&!timingOut){e.stopPropagation();onClose()}};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true)},[onClose,timingOut]);
 const nicknameChanged=data&&nickname!==data.nickname,rolesChanged=data&&JSON.stringify([...roleIds].sort())!==JSON.stringify([...data.roleIds].sort()),changed=nicknameChanged||rolesChanged;
 const save=async()=>{if(busy||!changed)return;setBusy(true);setError('');try{
  const patch=async(url,body)=>{const response=await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not save changes.')};
  // Keep successful changes reflected if a later request is rejected.
  if(nicknameChanged){await patch(base+'/nickname',{nickname});setData(d=>({...d,nickname}))}
  if(rolesChanged){await patch(base,{roleIds});setData(d=>({...d,roleIds:[...roleIds]}))}
  await onUpdated?.();onClose();
 }catch(e){setError(e.message)}finally{setBusy(false)}};
 if(timingOut)return <TimeoutMember target={{communityId:community.id,userId:member.id,displayName:member.displayName||member.username}} onClose={onClose}/>;
 return createPortal(<div className="moderator-actions-shade" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget&&!busy)dismissMobileSheet(event.currentTarget.querySelector('.moderator-actions-page'),onClose)}} onClick={event=>event.stopPropagation()}><section className="moderator-actions-page" role="dialog" aria-modal="true" aria-label="Moderator actions"><header><button disabled={busy} onClick={onClose} aria-label="Close moderator actions"><ArrowLeft/></button><h2>Edit {member.displayName||member.username}</h2><button disabled={busy||!changed} onClick={save}>{busy?'Saving…':'Save'}</button></header><main><div className="moderator-member-identity">{member.avatarUrl?<img src={member.avatarUrl} alt=""/>:<span><Shield/></span>}<div><b>{member.displayName||member.username}</b><small>{member.username}</small></div></div>{!data&&!error&&<p>Loading member settings…</p>}{error&&<p role="alert" className="moderator-actions-error">{error}</p>}{data&&<>
  {data.mayNickname&&<label className="moderator-nickname">Nickname<input maxLength={32} disabled={busy} placeholder="Tap to add a nickname" value={nickname} onChange={e=>setNickname(e.target.value)}/><small>Only changes their name in this community.</small></label>}
  <section className="moderator-role-section"><h3>Roles</h3>{data.mayRoles?(!rolesOpen?<button type="button" className="moderator-edit-roles" onClick={()=>setRolesOpen(true)}>Edit roles<ChevronRight/></button>:<div className="moderator-role-list">{data.roles.length?data.roles.map(role=><label key={role.id}><i style={{background:role.color||'#97919f'}}/><span>{role.name}</span><input type="checkbox" disabled={busy} checked={roleIds.includes(role.id)} onChange={e=>setRoleIds(ids=>e.target.checked?[...ids,role.id]:ids.filter(id=>id!==role.id))}/></label>):<p>No roles you can manage.</p>}</div>):<p className="moderator-role-restricted">Your permissions or role hierarchy do not allow changing this member’s roles.</p>}</section>
  {data.mayTimeout&&<section className="moderator-role-section"><h3>Timeout</h3><button type="button" className="moderator-edit-roles" onClick={()=>setTimingOut(true)}><span style={{display:'inline-flex',alignItems:'center',gap:10}}><Clock3/>{isTimedOut(data)?'Change or remove timeout':`Timeout ${member.displayName||member.username}`}</span><ChevronRight/></button></section>}
 </>}</main></section></div>,document.body);
}
