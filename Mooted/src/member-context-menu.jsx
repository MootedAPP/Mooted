import React from 'react';
import {createPortal} from 'react-dom';
import {UserRound,MessageCircle,AtSign,Search,Copy,Hash,UserPlus,UserMinus,Flag,ShieldCheck,Clock3,LogOut,Gavel,Pencil,Maximize2} from 'lucide-react';
import {ProfileBlock,ProfileConfirmation} from './profile-block.jsx';
import {mayOpenModView,mayModerateTarget} from './mod-permissions.js';
import './member-context-menu.css';
import {developerMode} from './developer-mode.js';
import {isTimedOut,sendTimeout} from './timeout-member.jsx';

export function MemberContextMenu({context,detail,user,onClose,onProfile,onMention}){
  const {member}=context,self=String(member.id)===String(user.id),menu=React.useRef(null),[box,setBox]=React.useState({left:context.left,top:context.top}),[friends,setFriends]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[confirm,setConfirm]=React.useState(false);
  const perms=detail.permissions||{},owner=detail.community.owner,actor=detail.members.find(item=>String(item.id)===String(user.id)),roles=detail.roles||[];
  const rank=person=>Math.max(0,...roles.filter(role=>role.name!=='@everyone'&&person?.roleIds?.includes(role.id)).map(role=>Number(role.position)||0));
  const hierarchy=mayModerateTarget({actorId:Number(user.id),targetId:Number(member.id),ownerId:Number(detail.community.ownerId||detail.members.find(person=>person.role==='owner')?.id),actorRank:rank(actor),targetRank:rank(member)}),allowed=permission=>Boolean(owner||perms[permission]),targetAdmin=roles.some(role=>member.roleIds?.includes(role.id)&&role.permissions?.administrator);
  React.useLayoutEffect(()=>{const position=()=>{const bounds=menu.current?.getBoundingClientRect();if(!bounds)return;setBox({left:Math.max(8,Math.min(context.left,innerWidth-bounds.width-8)),top:Math.max(8,Math.min(context.top,innerHeight-bounds.height-8))})};position();menu.current?.querySelector('button')?.focus();window.addEventListener('resize',position);return()=>window.removeEventListener('resize',position)},[context.left,context.top,friends,error]);
  React.useEffect(()=>{const close=event=>{if(event.key==='Escape'){event.stopPropagation();onClose()}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[onClose]);
  React.useEffect(()=>{if(self)return;const controller=new AbortController();fetch('/api/friends',{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{if(data)setFriends((data.friends||[]).some(friend=>String(friend.id)===String(member.id)))}).catch(()=>{});return()=>controller.abort()},[self,member.id]);
  const done=callback=>()=>{callback();onClose()},emit=(type,extra={})=>window.dispatchEvent(new CustomEvent(type,{detail:extra}));
  const mod=mode=>done(()=>emit('mooted-open-mod-view',{communityId:detail.community.id,userId:member.id,displayName:member.displayName,mode}));
  const endTimeout=async()=>{setBusy(true);setError('');try{await sendTimeout({communityId:detail.community.id,userId:member.id,displayName:member.displayName},0);onClose()}catch(error){setError(error.message);setBusy(false)}};
  const copy=async value=>{try{await navigator.clipboard.writeText(value);emit('mooted-toast',{title:'Copied to clipboard',tone:'success'});onClose()}catch{setError('Could not copy. Try again.')}};
  const friendship=async remove=>{setBusy(true);setError('');try{const response=await fetch(remove?`/api/friends/${member.id}`:'/api/friends/request',{method:remove?'DELETE':'POST',...(remove?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify({username:member.username})})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Could not update friendship.');window.dispatchEvent(new Event('mooted-friends-updated'));emit('mooted-toast',{title:remove?'Friend removed':data.accepted?'Friend added':'Friend request sent',tone:'success'});onClose()}catch(error){setError(error.message)}finally{setBusy(false)}};
  const item=(title,Icon,onClick,danger=false,disabled=false)=><button type="button" role="menuitem" disabled={disabled} className={danger?'danger':''} onClick={onClick}><Icon/><span>{title}</span></button>;
  return createPortal(<><div ref={menu} className="server-context-menu member-context-menu member-context-menu-expanded" role="menu" aria-label={`Options for ${member.displayName}`} style={box} onMouseDown={event=>event.stopPropagation()} onKeyDown={event=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...menu.current.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()}}>
    <header><b>{member.displayName}{self?' (you)':''}</b><small>@{member.username}</small></header>
    {item('View profile',UserRound,done(onProfile))}
    {item('Open full profile',Maximize2,done(()=>emit('mooted-open-full-profile',{member:{...member,self},community:detail.community,roles:roles.filter(role=>member.roleIds?.includes(role.id))})))}
    {!self&&!member.deleted&&item('Message',MessageCircle,done(()=>window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}))))}
    <hr/>
    {self&&item('Edit profile',Pencil,done(()=>document.querySelector('.account-strip [aria-label="User settings"]')?.click()))}
    {(self?perms.changeNickname!==false:hierarchy&&allowed('manageNicknames'))&&item(self?'Change my nickname':'Change nickname',Pencil,done(()=>emit('member-action',{type:'nickname',member,community:detail.community})))}
    {!self&&!member.bot&&item(friends?'Remove friend':'Add friend',friends?UserMinus:UserPlus,()=>friends?setConfirm(true):friendship(false),Boolean(friends),friends===null||busy)}
    {!self&&<ProfileBlock member={member} onChanged={onClose}/>}
    {!self&&item('Report profile',Flag,done(()=>emit('mooted-report-target',{reportedUserId:member.id,targetName:member.displayName,title:'Report profile'})),true)}
    {mayOpenModView(perms,owner)&&<><hr/>{item('Open Mod View',ShieldCheck,mod())}</>}
    {hierarchy&&!targetAdmin&&allowed('moderateMembers')&&(isTimedOut(member)?item('Remove timeout',Clock3,endTimeout,false,busy):item(`Timeout ${member.displayName}`,Clock3,mod('timeout'),true))}
    {hierarchy&&allowed('kickMembers')&&item('Kick member',LogOut,mod('kick'),true)}
    {hierarchy&&allowed('banMembers')&&item('Ban member',Gavel,mod('ban'),true)}
    {developerMode()&&<><hr/>
    {item('Copy user ID',Hash,()=>copy(String(member.publicId||member.id)))}</>}
    {error&&<p role="alert">{error}</p>}
  </div>{confirm&&<ProfileConfirmation title={`Remove ${member.displayName} as a friend?`} description="You can send them a friend request again later." confirmLabel="Remove friend" busy={busy} error={error} onCancel={()=>setConfirm(false)} onConfirm={()=>friendship(true)}/>}</>,document.body);
}
