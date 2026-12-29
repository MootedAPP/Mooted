import React from 'react';
import {RoleIcon} from './role-icon.jsx';
import {X} from 'lucide-react';
import './profile-role-chips.css';
import './profile-roles.css';
export function ProfileRoleChips({member,roles,communityId,canManage,reload}){
 const [options,setOptions]=React.useState(null),[saving,setSaving]=React.useState(false),[error,setError]=React.useState('');
 React.useEffect(()=>{setOptions(null);if(!canManage)return;const controller=new AbortController();fetch(`/api/communities/${communityId}/members/${member.id}/edit-options`,{signal:controller.signal}).then(r=>r.ok?r.json():null).then(setOptions).catch(()=>{});return()=>controller.abort()},[communityId,member.id,canManage,member.roleIds]);
 const remove=async role=>{if(saving)return;setSaving(true);setError('');try{
  const response=await fetch(`/api/communities/${communityId}/members/${member.id}/edit-options`);if(!response.ok)throw Error('You cannot edit these roles.');const latest=await response.json();if(!latest.mayRoles||!latest.roles?.some(item=>String(item.id)===String(role.id)))throw Error('You cannot remove this role.');
  const roleIds=latest.roleIds.filter(id=>String(id)!==String(role.id));const result=await fetch(`/api/communities/${communityId}/members/${member.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({roleIds})});if(!result.ok)throw Error((await result.json()).error||'Could not remove role.');
  window.dispatchEvent(new CustomEvent('mooted-profile-updated',{detail:{id:member.id,roleIds}}));await reload?.();
 }catch(reason){setError(reason.message)}finally{setSaving(false)}};
 return <><div className="community-profile-roles">{roles.length?roles.map(role=><span className="profile-role-chip" key={role.id} data-role-id={role.id} data-role-name={role.name}>{canManage&&options?.mayRoles&&options.roles?.some(item=>String(item.id)===String(role.id))?<><button type="button" className="profile-role-remove" aria-label={`Remove ${role.name} role`} title={`Remove ${role.name}`} disabled={saving} onClick={event=>{event.stopPropagation();remove(role)}}><i style={{background:role.color||'#99aab5'}}/><X aria-hidden="true"/></button></>:<i style={{background:role.color||'#99aab5'}}/>}{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>{error&&<small className="profile-role-error" role="alert">{error}</small>}</>;
}
