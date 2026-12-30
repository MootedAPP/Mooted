import React from 'react';
import {Bell,BellOff,Check,ChevronRight,Copy,EllipsisVertical,Flag,LogOut,MessageCircle,Pencil,Pin,Search,UserPlus,UserRound,Users,X} from 'lucide-react';
import {MobileAppSheet} from './mobile-app-sheet.jsx';
import {DmPinsList} from './dm-pins.jsx';
import {ProfileBlock} from './profile-block.jsx';
import {developerMode} from './developer-mode.js';

const isOnline=member=>Boolean(member?.online)&&member.status!=='invisible';
const openProfile=member=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member}}));

// Mobile: the sheet that opens from the DM header name, laid out like the community sheet.
export function DmDetailsSheet({conversation,user,title,Avatar,GroupAvatar,refreshKey,onClose,onSearch,onJumpToPin,onEditGroup,onInvite,onLeaveGroup,onCloseDm,reloadConversations}){
  const [tab,setTab]=React.useState(conversation.notes?'pins':'members'),[more,setMore]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  const group=Boolean(conversation.group),notes=Boolean(conversation.notes),others=conversation.members.filter(member=>String(member.id)!==String(user.id)),peer=group?null:others[0];
  const patch=async(body,failure)=>{if(busy)return false;setBusy(true);setError('');try{const response=await fetch(`/api/dms/${conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||failure);await reloadConversations?.();return true}catch(reason){setError(reason.message);return false}finally{setBusy(false)}};
  const toggleMute=()=>patch({muted:!conversation.muted},'Could not update notifications for this conversation.');
  const markRead=async()=>{if(await patch({read:true},'Could not mark this conversation as read.')){setMore(false);onClose()}};
  const copy=value=>{navigator.clipboard?.writeText(String(value));setMore(false)};
  const later=action=>{setMore(false);onClose();setTimeout(action,0)};
  const members=[...conversation.members].sort((a,b)=>String(a.id)===String(user.id)?-1:String(b.id)===String(user.id)?1:String(a.displayName||a.username).localeCompare(String(b.displayName||b.username)));
  const listed=members.filter(member=>member.botVerified!==2),online=listed.filter(isOnline),offline=listed.filter(member=>!isOnline(member));
  const memberCard=member=>{const self=String(member.id)===String(user.id);return <button type="button" key={member.id} className="dm-details-member" onClick={()=>later(()=>openProfile(member))}><Avatar user={member}/><b>{member.displayName||member.username}</b>{self&&<small>(you)</small>}</button>};
  const section=(label,items)=>items.length?<section className="dm-details-member-group"><h3>{label}—{items.length}</h3>{items.map(memberCard)}</section>:null;
  return <MobileAppSheet title={title} kind="dm-details" header={false} onClose={onClose}>
    <div className="dm-details-sheet">
      <header className="dm-details-identity">
        <button type="button" className="dm-details-avatar" aria-label={notes?title:group?(conversation.ownerId===user.id?'Edit group':title):`View ${title} profile`} onClick={()=>group?(conversation.ownerId===user.id&&later(onEditGroup)):peer&&later(()=>openProfile(peer))}>{group||notes?<GroupAvatar conversation={conversation}/>:<Avatar user={peer||user}/>}</button>
        <div><h2>{title}</h2>{group?<span>{conversation.members.length} {conversation.members.length===1?'member':'members'}</span>:notes?<span>Only you can see these</span>:peer?.username&&<span>{peer.username}</span>}</div>
        <button type="button" className="dm-details-close" aria-label="Close" onClick={onClose}><X/></button>
      </header>
      <div className="dm-details-tiles">
        {!notes&&<button type="button" disabled={busy} aria-pressed={Boolean(conversation.muted)} onClick={toggleMute}>{conversation.muted?<Bell/>:<BellOff/>}<span>{conversation.muted?'Unmute':'Mute'}</span></button>}
        <button type="button" onClick={()=>later(onSearch)}><Search/><span>Search</span></button>
        {!notes&&<button type="button" onClick={()=>setMore(true)}><EllipsisVertical/><span>More</span></button>}
      </div>
      {error&&<p className="dm-details-error" role="alert">{error}</p>}
      <div className="dm-details-tabs" role="tablist">
        {!notes&&<button type="button" role="tab" aria-selected={tab==='members'} className={tab==='members'?'active':''} onClick={()=>setTab('members')}><Users/>Members</button>}
        <button type="button" role="tab" aria-selected={tab==='pins'} className={tab==='pins'?'active':''} onClick={()=>setTab('pins')}><Pin/>Pins</button>
      </div>
      {tab==='members'?<div className="dm-details-members" role="tabpanel">
        {group?<button type="button" className="dm-details-new-group" onClick={()=>later(onInvite)}><i><UserPlus/></i><span><b>Add people</b><small>Invite friends to {title}</small></span><ChevronRight/></button>
          :peer&&!peer.bot&&!peer.deleted&&<button type="button" className="dm-details-new-group" onClick={()=>later(()=>window.dispatchEvent(new CustomEvent('mooted-new-group',{detail:{userIds:[peer.id]}})))}><i><MessageCircle/></i><span><b>New group</b><small>Create a new group with {peer.displayName||peer.username}</small></span><ChevronRight/></button>}
        {section('Online',online)}{section('Offline',offline)}
      </div>:<div className="dm-details-pins" role="tabpanel"><DmPinsList account={user.id} conversationId={conversation.id} refreshKey={refreshKey} onJump={message=>later(()=>onJumpToPin(message))}/></div>}
    </div>
    {more&&<MobileAppSheet title={title} kind="dm-more" onClose={()=>setMore(false)}>
      <div className="dm-details-more">{group?<>
        <div className="dm-details-action-group"><button type="button" disabled={busy} onClick={markRead}><Check/>Mark as read</button>{conversation.ownerId===user.id&&<button type="button" onClick={()=>later(onEditGroup)}><Pencil/>Edit group</button>}<button type="button" onClick={()=>later(onInvite)}><UserPlus/>Add people</button></div>
        {developerMode()&&<div className="dm-details-action-group"><button type="button" onClick={()=>copy(conversation.id)}><Copy/>Copy group ID</button></div>}
        <div className="dm-details-action-group"><button type="button" className="danger" onClick={()=>later(onLeaveGroup)}><LogOut/>Leave group</button></div>
      </>:<>
        <div className="dm-details-action-group">{peer&&<button type="button" onClick={()=>later(()=>openProfile(peer))}><UserRound/>View profile</button>}<button type="button" disabled={busy} onClick={markRead}><Check/>Mark as read</button></div>
        {developerMode()&&peer&&<div className="dm-details-action-group"><button type="button" onClick={()=>copy(peer.publicId||peer.id)}><Copy/>Copy user ID</button></div>}
        <div className="dm-details-action-group">{peer&&!peer.deleted&&peer.botVerified!==2&&<button type="button" className="danger" onClick={()=>later(()=>window.dispatchEvent(new CustomEvent('mooted-report-target',{detail:{reportedUserId:peer.id,targetName:peer.displayName,title:'Report profile'}})))}><Flag/>Report profile</button>}{peer&&!peer.deleted&&<ProfileBlock key={peer.id} member={peer} onChanged={()=>setMore(false)}/>}<button type="button" className="danger" onClick={()=>later(onCloseDm)}><X/>Close DM</button></div>
      </>}</div>
    </MobileAppSheet>}
  </MobileAppSheet>;
}
