import React from 'react';
import {RoleMark} from './role-icon.jsx';
import {createPortal} from 'react-dom';
import {Check,ChevronDown,CirclePlus,LockKeyhole,Minus,Plus,RefreshCw,Search,Trash2,TriangleAlert,Users,X} from 'lucide-react';

// Everything a channel or category can change for a role or a person: [name, label, what it does].
const ACCESS=[['viewChannel','View channel','See this channel. Turning it off for @everyone makes the channel private.']];
const MANAGE=[
 ['createInvites','Create invite links','Invite new people with a link to this channel.'],
 ['manageChannels','Manage channel','Change the name and settings, or delete the channel.'],
 ['manageRoles','Manage permissions','Change what roles and people can do here.'],
];
const POSTING=[
 ['readHistory','Read message history','Read what was posted earlier. Without it, people only see new messages.'],
 ['addReactions','Add reactions','React to messages with a new emoji.'],
 ['embedLinks','Embed links','Show previews for the links they send.'],
 ['attachFiles','Attach files','Upload images, videos and other files.'],
 ['useExternalEmoji','Use external emoji and stickers','Use emoji and stickers from other servers.'],
 ['bypassSlowmode','Bypass slowmode','Post without waiting for slowmode.'],
];
const MESSAGES=[
 ['sendMessages','Send messages','Write messages in this channel.'],
 ...POSTING,
 ['forwardMessages','Forward messages','Send messages from here on to other chats.'],
 ['createPolls','Create polls','Post polls in this channel.'],
 ['mentionEveryone','Mention @everyone and @here','Notify everyone who can see this channel.'],
 ['mentionRoles','Mention any role','Notify roles that are not open to mentions.'],
 ['pinMessages','Pin messages','Pin and unpin any message.'],
 ['manageMessages','Manage messages','Delete messages from other people.'],
];
const FORUM=[
 ['createForumPosts','Create posts','Start a new post.'],
 ['sendForumMessages','Reply to posts','Write messages inside posts.'],
 ['manageForumPosts','Manage posts','Pin, close, edit or delete posts from other people.'],
];
const VOICE=[
 ['connect','Connect','Join and hear others.'],
 ['speak','Speak','Talk to others.'],
 ['stream','Share video','Turn on a camera or share a screen.'],
 ['useVoiceActivity','Use voice activity','Talk without holding a push-to-talk key.'],
 ['prioritySpeaker','Priority speaker','Be heard more clearly while others talk.'],
];
const VOICE_MODERATION=[
 ['muteMembers','Mute members','Turn off someone else\'s microphone for everyone.'],
 ['deafenMembers','Deafen members','Stop someone else from hearing others.'],
 ['moveMembers','Move members','Move people to another channel or disconnect them.'],
];
export function permissionGroups(kind){
 const base=[['Access',ACCESS],['Management',MANAGE]];
 if(kind==='link')return [['Access',ACCESS],['Management',MANAGE.slice(1)]];
 if(kind==='voice')return [...base,['Voice',VOICE],['Voice moderation',VOICE_MODERATION]];
 if(kind==='forum')return [...base,['Posts',FORUM],['Messages and media',POSTING]];
 if(kind==='category')return [...base,['Messages and media',MESSAGES],['Forums',FORUM],['Voice',VOICE],['Voice moderation',VOICE_MODERATION]].map(([title,items])=>[title,items.map(([key,label,help])=>[key,label,help.replace('this channel','these channels').replace('the channel','them')])]);
 return [...base,['Messages and media',MESSAGES]];
}

const flags=map=>Object.keys(map||{}).filter(key=>map[key]).sort();
const signature=entry=>`${flags(entry?.allow)}|${flags(entry?.deny)}`;
const EMPTY={allow:{},deny:{}};
export const roleKey=id=>`role:${id}`,memberKey=id=>`member:${id}`;
const readError=async(response,fallback)=>(await response.json().catch(()=>({}))).error||fallback;

// Loads the permissions of a channel or category, keeps the unsaved changes, and saves only what is different.
export function usePermissions(base,{detail,userId}){
 const [entries,setEntries]=React.useState(null),[saved,setSaved]=React.useState({}),[touched,setTouched]=React.useState(()=>new Set()),[error,setError]=React.useState('');
 const load=React.useCallback(async()=>{
  try{
   const [roles,members]=await Promise.all([fetch(`${base}/overrides`),fetch(`${base}/member-overrides`)]);
   if(!roles.ok||!members.ok)throw new Error(await readError(roles.ok?members:roles,'Could not load the permissions.'));
   const next={};
   for(const item of (await roles.json()).overrides||[])next[roleKey(item.roleId)]={allow:item.allow,deny:item.deny};
   for(const item of (await members.json()).overrides||[])next[memberKey(item.userId)]={allow:item.allow,deny:item.deny};
   setEntries(next);setSaved(next);setTouched(new Set());setError('');
  }catch(cause){setError(cause.message||'Could not load the permissions.')}
 },[base]);
 React.useEffect(()=>{load()},[load]);
 const everyone=detail.roles.find(role=>role.name==='@everyone'),owner=Boolean(detail.community.owner);
 const mayEdit=owner||Boolean(detail.permissions?.administrator||detail.permissions?.manageRoles),rank=detail.viewerRank??0;
 const position=new Map(detail.roles.map(role=>[role.id,role.position]));
 const mayEditRole=role=>mayEdit&&(owner||role.name==='@everyone'||role.position<rank);
 const mayEditMember=member=>mayEdit&&(owner||member.id===userId||member.role!=='owner'&&Math.max(0,...(member.roleIds||[]).map(id=>position.get(id)||0))<rank);
 const change=(key,update)=>setEntries(items=>{const current=items[key]||EMPTY,next={allow:{...current.allow},deny:{...current.deny}};update(next);return {...items,[key]:next}});
 const touch=(key,on=true)=>setTouched(current=>{const next=new Set(current);on?next.add(key):next.delete(key);return next});
 const set=(key,names,value)=>{touch(key);change(key,entry=>{for(const name of [].concat(names)){delete entry.allow[name];delete entry.deny[name];if(value!=='inherit')entry[value][name]=true}})};
 const valueOf=(key,name)=>{const entry=entries?.[key];return entry?.allow?.[name]?'allow':entry?.deny?.[name]?'deny':'inherit'};
 const changed=entries?Object.keys({...entries,...saved}).filter(key=>signature(entries[key])!==signature(saved[key])):[];
 const isPrivate=Boolean(everyone)&&valueOf(roleKey(everyone.id),'viewChannel')==='deny';
 return {
  entries,error,everyone,touched,load,set,valueOf,isPrivate,mayEditRole,mayEditMember,dirty:changed.length>0,
  clear:key=>{touch(key,false);change(key,entry=>{entry.allow={};entry.deny={}})},
  add:key=>{touch(key);setEntries(items=>({...items,[key]:items[key]||{allow:{},deny:{}}}))},
  reset:()=>{setEntries(saved);setTouched(new Set())},
  setPrivate:on=>{
   // Someone who is not the owner keeps their own way in, like the person who creates a private channel.
   if(on&&!owner&&userId)set(memberKey(userId),'viewChannel','allow');
   set(roleKey(everyone.id),'viewChannel',on?'deny':'inherit');
  },
  save:async()=>{
   // People first: making a channel private must not shut out the person who is saving before their own access is stored.
   for(const key of [...changed].sort()){
    const [type,id]=key.split(':'),entry=entries[key]||EMPTY;
    const response=await fetch(`${base}/${type==='role'?'overrides':'member-overrides'}/${id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({allow:entry.allow,deny:entry.deny})});
    if(!response.ok)throw new Error(await readError(response,'Could not save the permissions.'));
    setSaved(items=>({...items,[key]:entry}));
   }
  },
 };
}

export function RoleDot({role}){return role.name==='@everyone'?<Users className="chset-dot-icon" aria-hidden="true"/>:role.icon?<RoleMark role={role}/>:<i className="chset-dot" style={{background:role.color||'#99aab5'}} aria-hidden="true"/>}

// The roles and people with their own settings here, as {key,role|member,name}.
export function overrideTargets(permissions,detail){
 const entries=permissions.entries||{},used=key=>key in entries;
 const roles=detail.roles.filter(role=>role.name==='@everyone'||used(roleKey(role.id))).sort((a,b)=>(b.name==='@everyone')-(a.name==='@everyone')||b.position-a.position).map(role=>({key:roleKey(role.id),role,name:role.name}));
 const members=detail.members.filter(member=>used(memberKey(member.id))).map(member=>({key:memberKey(member.id),member,name:member.displayName}));
 return [...roles,...members].filter(target=>target.role?.name==='@everyone'||signature(entries[target.key])!=='|'||permissions.touched.has(target.key));
}

// Search for a role or a person. `chosen` shows ticks and keeps the window open; without it, the first pick closes it.
export function TargetPicker({title,help,detail,permissions,Avatar,chosen,exclude,onPick,onClose}){
 const [query,setQuery]=React.useState(''),close=React.useRef(onClose);close.current=onClose;
 React.useEffect(()=>{const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close.current()}};window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true)},[]);
 const text=query.trim().replace(/^@/,'').toLowerCase(),match=(...names)=>!text||names.some(name=>String(name||'').toLowerCase().includes(text));
 const roles=detail.roles.filter(role=>role.name!=='@everyone'&&!exclude?.has(roleKey(role.id))&&match(role.name)).sort((a,b)=>b.position-a.position);
 // The owner can do everything everywhere, so settings for them would have no effect.
 const people=detail.members.filter(member=>member.role!=='owner'&&!exclude?.has(memberKey(member.id))&&match(member.displayName,member.username)),shown=people.slice(0,50);
 const row=(key,name,note,mark,allowed)=>{const on=Boolean(chosen?.has(key));return <button type="button" key={key} disabled={!allowed} aria-pressed={chosen?on:undefined} title={allowed?undefined:'You cannot change this one, it is at or above your highest role.'} onClick={()=>onPick(key,!on)}>{mark}<b>{name}</b><small>{note}</small>{chosen&&<span className={`chset-tick${on?' on':''}`} aria-hidden="true">{on&&<Check/>}</span>}</button>};
 return createPortal(<div className="chset chset-picker-shade" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}><section className="chset-picker" role="dialog" aria-modal="true" aria-label={title}>
  <header><h2>{title}</h2><button type="button" className="chset-icon-button" aria-label="Close" onClick={onClose}><X/></button></header>
  {help&&<p>{help}</p>}
  <label className="chset-search"><Search aria-hidden="true"/><input autoFocus value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search roles and people"/></label>
  <div className="chset-picker-list">
   {roles.length>0&&<h3>Roles</h3>}
   {roles.map(role=>row(roleKey(role.id),role.name,'',<RoleDot role={role}/>,permissions.mayEditRole(role)))}
   {shown.length>0&&<h3>People</h3>}
   {shown.map(member=>row(memberKey(member.id),member.displayName,`@${member.username}`,<Avatar user={member} className="chset-face"/>,permissions.mayEditMember(member)))}
   {people.length>shown.length&&<p className="chset-empty">Search to see more people.</p>}
   {!roles.length&&!shown.length&&<p className="chset-empty">{text?`Nothing matches “${query.trim()}”.`:'Everyone is already on the list.'}</p>}
  </div>
  {chosen&&<footer><button type="button" className="chset-button primary" onClick={onClose}>Done</button></footer>}
 </section></div>,document.body);
}

// Who has their own settings: shown in the side column while Permissions is open.
export function OverrideList({permissions,detail,Avatar,selected,onSelect}){
 const [adding,setAdding]=React.useState(false),targets=overrideTargets(permissions,detail);
 return <>
  <h3 className="chset-side-label">Roles and people<button type="button" className="chset-icon-button" aria-label="Add role or person" title="Add role or person" disabled={!permissions.entries} onClick={()=>setAdding(true)}><CirclePlus/></button></h3>
  {targets.map(target=><button type="button" key={target.key} className={`chset-nav${target.key===selected?' active':''}`} aria-current={target.key===selected||undefined} onClick={()=>onSelect(target.key)}>{target.role?<RoleDot role={target.role}/>:<Avatar user={target.member} className="chset-face"/>}<span>{target.name}</span></button>)}
  {adding&&<TargetPicker title="Add a role or person" help="They start with their normal permissions. You then choose what is different here." detail={detail} permissions={permissions} Avatar={Avatar} exclude={new Set(targets.map(target=>target.key))} onClose={()=>setAdding(false)} onPick={key=>{permissions.add(key);onSelect(key,true);setAdding(false)}}/>}
 </>;
}

function Choice({label,value,disabled,onChange}){
 return <div className="chset-choice" role="radiogroup" aria-label={label}>{[['deny','Deny',X],['inherit','Use normal permissions',Minus],['allow','Allow',Check]].map(([id,title,Icon])=><button type="button" key={id} role="radio" aria-checked={value===id} aria-label={title} title={title} disabled={disabled} className={`${id}${value===id?' on':''}`} onClick={()=>onChange(id)}><Icon/></button>)}</div>;
}

export function Switch({checked,onChange,label,disabled}){
 return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={`chset-switch${checked?' on':''}`} onClick={()=>onChange(!checked)}><span aria-hidden="true"/></button>;
}

export function PermissionEditor({permissions,detail,Avatar,kind,noun='channel',selected,onSelect,sync}){
 const [query,setQuery]=React.useState(''),[choosing,setChoosing]=React.useState(false),[open,setOpen]=React.useState(true);
 const {everyone,isPrivate}=permissions,targets=overrideTargets(permissions,detail),target=targets.find(item=>item.key===selected)||targets[0];
 const groups=permissionGroups(kind),text=query.trim().toLowerCase();
 const shown=groups.map(([title,items])=>[title,items.filter(([,label,help])=>!text||`${label} ${help}`.toLowerCase().includes(text))]).filter(([,items])=>items.length);
 if(!permissions.entries)return permissions.error?<div className="chset-notice bad" role="alert"><TriangleAlert/><span>{permissions.error}</span><button type="button" className="chset-button" onClick={permissions.load}>Try again</button></div>:<p className="chset-empty">Loading permissions…</p>;
 const editable=target?.role?permissions.mayEditRole(target.role):target?permissions.mayEditMember(target.member):false;
 const withAccess=targets.filter(item=>item.role?.name!=='@everyone'&&permissions.valueOf(item.key,'viewChannel')==='allow');
 return <>
  {sync}
  <section className={`chset-private${isPrivate?' on':''}`}>
   <div className="chset-row"><div><b><LockKeyhole aria-hidden="true"/>Private {noun}</b><p>{noun==='category'?'Only the roles and people you choose can see this category. New channels in it start private too.':'Only the roles and people you choose can see this channel.'}</p></div><Switch label={`Private ${noun}`} checked={isPrivate} disabled={!everyone||!permissions.mayEditRole(everyone)} onChange={permissions.setPrivate}/></div>
   {isPrivate&&<div className="chset-access"><h3>Who can see it</h3><div className="chset-chips">
    {withAccess.map(item=><span key={item.key}>{item.role?<RoleDot role={item.role}/>:<Avatar user={item.member} className="chset-face"/>}{item.name}<button type="button" aria-label={`Remove ${item.name}`} disabled={!(item.role?permissions.mayEditRole(item.role):permissions.mayEditMember(item.member))} onClick={()=>permissions.set(item.key,'viewChannel','inherit')}><X/></button></span>)}
    <button type="button" className="chset-button" onClick={()=>setChoosing(true)}><Plus/>Add roles or people</button></div>
    <small>The server owner and administrators can always see it.</small></div>}
  </section>
  <button type="button" className="chset-advanced" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>Advanced permissions<ChevronDown aria-hidden="true"/></button>
  {open&&<div className="chset-split"><div className="chset-people"><OverrideList permissions={permissions} detail={detail} Avatar={Avatar} selected={target.key} onSelect={onSelect}/></div><div className="chset-rules">
  <div className="chset-target"><div><h2>{target.role?<RoleDot role={target.role}/>:<Avatar user={target.member} className="chset-face"/>}<span>{target.name}</span></h2><p>{target.role?.name==='@everyone'?`What everyone can do in this ${noun}. Settings for a role or person count over these.`:target.role?`What people with this role can do in this ${noun}.`:`What ${target.name} can do in this ${noun}. This counts over their roles.`}</p></div>
   {target.role?.name!=='@everyone'&&<button type="button" className="chset-button danger" disabled={!editable} onClick={()=>{permissions.clear(target.key);onSelect(roleKey(everyone.id))}}><Trash2/>Remove</button>}</div>
  {!editable&&<div className="chset-notice"><LockKeyhole/><span>You cannot change these. They belong to a role or person at or above your highest role, or you do not have Manage roles.</span></div>}
  <label className="chset-search"><Search aria-hidden="true"/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search permissions"/>{query&&<button type="button" className="chset-icon-button" aria-label="Clear search" onClick={()=>setQuery('')}><X/></button>}</label>
  {shown.map(([title,items])=><section className="chset-group" key={title}><h3>{title}</h3>{items.map(([key,label,help])=><div className="chset-row" key={key}><div><b>{label}</b><p>{help}</p></div><Choice label={label} disabled={!editable} value={permissions.valueOf(target.key,key)} onChange={value=>permissions.set(target.key,key,value)}/></div>)}</section>)}
  {!shown.length&&<p className="chset-empty">No permission matches “{query.trim()}”.</p>}
  </div></div>}
  {choosing&&<TargetPicker title="Who can see it" detail={detail} permissions={permissions} Avatar={Avatar} chosen={new Set(withAccess.map(item=>item.key))} onClose={()=>setChoosing(false)} onPick={(key,on)=>permissions.set(key,'viewChannel',on?'allow':'inherit')}/>}
 </>;
}

export function SyncNotice({state,busy,onSync}){
 if(!state?.category)return null;
 return <div className={`chset-notice${state.synced?' good':' warn'}`}>{state.synced?<RefreshCw/>:<TriangleAlert/>}<span>{state.synced?<>Synced with the category <b>{state.category.name}</b>.</>:<>Different from the category <b>{state.category.name}</b>. Syncing replaces the permissions below with the category's.</>}</span>{!state.synced&&<button type="button" className="chset-button" disabled={busy} onClick={onSync}>{busy?'Syncing…':'Sync now'}</button>}</div>;
}
