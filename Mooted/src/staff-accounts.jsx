import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Search,X,LogOut,KeyRound,Trash2,MessageSquareOff,Building2,Clock,Ban,RotateCcw,Copy,Monitor} from 'lucide-react';
import {api,toast,useStaff,StaffAvatar,StaffConfirm,Time,plural,describeAction,moderationNames,Empty,Standing,Filters} from './staff-shared.jsx';
import {AccountActivity} from './staff-statistics.jsx';
import {moderationReasons} from './staff-reasons.js';
import {localDate} from './local-date.js';

const day=864e5,filters={
 all:['Everyone',()=>true],flagged:['Restricted or banned',user=>user.standing!=='active'],plus:['Plus',user=>user.entitlements?.active],staff:['Staff',user=>user.staff],
 recent:['Joined this week',user=>Date.now()-localDate(user.createdAt)<7*day],bots:['Bots',user=>user.bot],
};
const badgeChoices=[['staff','Staff badge','/staff-badge.svg'],['moderator','Moderator','/moderator-badge.svg'],['bug-hunter-green','Bug Hunter','/bug-hunter-green.png'],['bot-developer','Verified Bot Developer','/bot-developer-badge.svg']];

export function StaffAccounts({initialId}){
 const {track}=useStaff(),[users,setUsers]=React.useState(null),[query,setQuery]=React.useState(''),[filter,setFilter]=React.useState('all'),[sort,setSort]=React.useState('name'),[shown,setShown]=React.useState(50),[selected,setSelected]=React.useState(initialId||null),[error,setError]=React.useState('');
 const load=React.useCallback(()=>api('/api/staff/users').then(data=>{setUsers(data.users);setError('')}).catch(failure=>setError(failure.message)),[]);
 React.useEffect(()=>{void load()},[load]);
 const choose=id=>{setSelected(id);track(id)};
 const text=query.trim().toLowerCase().replace(/^@/,''),visible=(users||[]).filter(user=>filters[filter][1](user)&&(!text||[user.displayName,user.username,user.publicId].some(value=>String(value).toLowerCase().includes(text))));
 if(sort!=='name')visible.sort((a,b)=>sort==='new'?b.id-a.id:a.id-b.id);
 return <div className={`staff-split${selected?' has-selection':''}`}>
  <section className="staff-list-side" aria-label="Accounts">
   <label className="staff-field"><Search aria-hidden="true"/><input type="search" aria-label="Search accounts" placeholder="Name, @username or ID" value={query} onChange={event=>{setQuery(event.target.value);setShown(50)}}/></label>
   <Filters label="Filter accounts" value={filter} onChange={value=>{setFilter(value);setShown(50)}} options={Object.entries(filters).map(([id,[label,test]])=>[id,label,(users||[]).filter(test).length])}/>
   {error&&<p className="staff-error" role="alert">{error}</p>}
   <div className="staff-list-head"><span role="status">{users?plural(visible.length,'account'):'Loading…'}</span><label>Sort <MootedSelect value={sort} onChange={event=>setSort(event.target.value)}><option value="name">Name</option><option value="new">Newest</option><option value="old">Oldest</option></MootedSelect></label></div>
   <div className="staff-rows">{visible.slice(0,shown).map(user=><button type="button" key={user.id} aria-pressed={selected===user.id} onClick={()=>choose(user.id)}><StaffAvatar user={user}/><span><b>{user.displayName}</b><small>@{user.username}</small></span>{user.standing!=='active'?<Standing value={user.standing}/>:user.staff?<em className="staff-pill">Staff</em>:user.bot?<em className="staff-pill">Bot</em>:user.entitlements?.active?<em className="staff-pill plus">Plus</em>:null}</button>)}</div>
   {users&&!visible.length&&<Empty title="No accounts found">Try another name or filter.</Empty>}
   {visible.length>shown&&<button type="button" className="staff-more" onClick={()=>setShown(count=>count+50)}>Show more</button>}
  </section>
  {selected?<AccountDetail key={selected} id={selected} listed={users?.find(user=>user.id===selected)} onClose={()=>choose(null)} onChanged={load}/>:<div className="staff-detail empty"><Empty title="Choose an account">Its standing, membership, history and devices show here.</Empty></div>}
 </div>;
}

function AccountDetail({id,listed,onClose,onChanged}){
 const {staff,open,refresh}=useStaff(),[account,setAccount]=React.useState(null),[history,setHistory]=React.useState(null),[tab,setTab]=React.useState('summary'),[action,setAction]=React.useState(null),[error,setError]=React.useState(''),[name,setName]=React.useState(''),[note,setNote]=React.useState(''),[password,setPassword]=React.useState(''),[repeat,setRepeat]=React.useState(''),[busy,setBusy]=React.useState(false);
 const load=React.useCallback(async()=>{try{const [detail,past]=await Promise.all([api(`/api/staff/users/${id}/account`),api(`/api/staff/users/${id}/history`)]);setAccount(detail);setHistory(past);setName(detail.user.displayName);setError('')}catch(failure){setError(failure.message)}},[id]);
 React.useEffect(()=>{void load()},[load]);
 const changed=async()=>{await Promise.all([load(),onChanged()]);void refresh()};
 const close=<button type="button" className="staff-icon" aria-label="Close account" title="Close" onClick={onClose}><X/></button>;
 if(!account)return <section className="staff-detail"><header className="staff-detail-head"><span/>{close}</header>{error?<p className="staff-error" role="alert">{error}</p>:<p className="staff-loading">Loading account…</p>}</section>;
 const {user,moderation,subscription,sessions}=account,url='/api/staff/users/'+user.id,own=user.id===staff.id,restrictions=moderation?.restrictions||{},standing=listed?.standing||(['banned','suspended'].includes(moderation?.status)?moderation.status:Object.values(restrictions).some(Boolean)?'restricted':'active'),plusActive=subscription?.status==='active',protectedAccount=listed?.staff;
 const moderate=(name,text,extra={})=>setAction({title:`${moderationNames[name]}: ${user.displayName}`,text,url:url+'/moderation',method:'POST',askReason:true,reasons:moderationReasons(name),button:moderationNames[name],done:'Account standing changed',
  body:({reason,hours})=>({action:name,reason,...(name==='suspend'?{hours}:{}),...(name.startsWith('restrict')?{durationSeconds:hours?hours*3600:null}:{})}),...extra});
 const plus=(value,label,text)=><button type="button" onClick={()=>setAction({title:`${label}: ${user.displayName}`,text,url:url+'/plus',method:'POST',askReason:'optional',reasons:{cancel:'plusEnd',remove:'plusEnd',resume:'plusBack'}[value]||'gift',button:label,done:'Plus updated',danger:value==='remove',body:({reason})=>({action:value,reason})})}>{label}</button>;
 const gift=(period,quantity,label)=><button type="button" onClick={()=>setAction({title:label,text:`${user.displayName} can keep these gifts or send them to other people.`,url:url+'/gifts',method:'POST',askReason:'optional',reasons:'gift',button:'Add',done:'Gifts added',body:({reason})=>({period,quantity,reason})})}>{label}</button>;
 const direct=async(run,message)=>{setBusy(true);setError('');try{await run();toast(message);await changed()}catch(failure){setError(failure.message)}finally{setBusy(false)}};
 const badge=(key,label)=>{const badges=(listed?.badges||[]).filter(item=>badgeChoices.some(([id])=>id===item)),has=badges.includes(key),next=has?badges.filter(item=>item!==key):[...badges,key];
  void direct(()=>api(url+'/badges','PATCH',{badges:next}),`${label}${key==='staff'?'':' badge'} ${has?'removed':'added'}`)};
 const openReports=history.reportsAbout.filter(report=>report.status==='open').length;
 return <section className="staff-detail" aria-label={user.displayName}>
  <header className="staff-detail-head"><StaffAvatar user={listed||user} size={56}/><div><h2>{user.displayName}</h2><p>@{user.username} <button type="button" className="staff-copy" title="Copy account ID" onClick={()=>navigator.clipboard.writeText(user.publicId).then(()=>toast('Account ID copied'),()=>toast('Could not copy','warning'))}>{user.publicId}<Copy aria-hidden="true"/></button></p></div>{close}</header>
  <div className="staff-tags"><Standing value={standing}/>{listed?.staff&&<em className="staff-pill">Staff</em>}{listed?.bot&&<em className="staff-pill">Bot</em>}{plusActive&&<em className="staff-pill plus">Plus</em>}{openReports>0&&<button type="button" className="staff-pill standing-restricted" onClick={()=>setTab('history')}>{plural(openReports,'open report')}</button>}</div>
  <div className="staff-tabs" role="tablist" aria-label="Account sections" onKeyDown={event=>{const all=[...event.currentTarget.children],to=all[all.indexOf(document.activeElement)+({ArrowRight:1,ArrowLeft:-1}[event.key]||NaN)];if(to){event.preventDefault();to.focus();to.click()}}}>{[['summary','Summary'],['activity','Activity'],['safety','Safety'],['plus','Plus & gifts'],['access','Sign-in'],['history','History']].map(([key,label])=><button type="button" role="tab" key={key} aria-selected={tab===key} tabIndex={tab===key?0:-1} onClick={()=>setTab(key)}>{label}</button>)}</div>
  {error&&<p className="staff-error" role="alert">{error}</p>}
  <div role="tabpanel">
  {tab==='summary'&&<>
   <dl className="staff-facts"><div><dt>Joined</dt><dd>{localDate(user.createdAt).toLocaleDateString()}</dd></div><div><dt>Servers</dt><dd>{plural(history.joined,'server')}, owns {history.servers.length}</dd></div><div><dt>Reported</dt><dd>{plural(history.reportsAbout.length,'time')}</dd></div><div><dt>Has reported</dt><dd>{plural(history.reportsMade,'time')}</dd></div></dl>
   <Notes notes={history.notes} staff={staff} text={note} setText={setNote} busy={busy} onAdd={()=>direct(async()=>{await api(url+'/notes','POST',{text:note.trim()});setNote('')},'Note added')} onDelete={noteId=>direct(()=>api('/api/staff/notes/'+noteId,'DELETE'),'Note deleted')}/>
   {history.servers.length>0&&<><h3>Servers they own</h3><div className="staff-rows small">{history.servers.map(server=><button type="button" key={server.id} onClick={()=>open('servers',server.id)}><Building2 aria-hidden="true"/><span><b>{server.name}</b></span><small>{plural(server.memberCount,'member')}</small></button>)}</div></>}
   <h3>Badges</h3><div className="staff-actions">{badgeChoices.map(([key,label,icon])=>{const has=listed?.badges?.includes(key);if(key==='staff'&&(!staff.admin||listed?.staff))return null;return <button type="button" key={key} title={key==='staff'?'Just for show. It does not open the staff dashboard.':undefined} aria-pressed={Boolean(has)} disabled={busy||own&&!staff.admin} onClick={()=>badge(key,label)}><img src={icon} alt=""/>{has?`Remove ${label}`:`Add ${label}`}</button>})}</div>
   {staff.admin&&!listed?.staff&&<small className="staff-badge-note">The staff badge is just for show. It doesn’t open this dashboard.</small>}
   <h3>Profile</h3><form className="staff-inline" onSubmit={event=>{event.preventDefault();setAction({title:'Change display name',text:<>The new name is <b>{name.trim()}</b>.</>,url:url+'/profile',method:'PATCH',askReason:'optional',reasons:'profile',button:'Change name',done:'Name changed',body:({reason})=>({displayName:name.trim(),reason})})}}><label>Display name<input maxLength={32} required value={name} onChange={event=>setName(event.target.value)}/></label><button disabled={!name.trim()||name.trim()===user.displayName}>Change</button></form>
   <div className="staff-actions"><button type="button" onClick={()=>setAction({title:'Clear bio, status and widgets',text:`Removes the About Me text, custom status and profile widgets from ${user.displayName}’s profile.`,url:url+'/profile',method:'PATCH',askReason:'optional',reasons:'profile',button:'Clear',done:'Profile cleared',body:({reason})=>({clearBio:true,clearStatus:true,reason})})}>Clear bio, status and widgets</button></div>
  </>}
  {tab==='activity'&&<AccountActivity userId={user.id} name={user.displayName}/>}
  {tab==='safety'&&<>
   {standing!=='active'&&<div className="staff-notice"><Standing value={standing}/><p>{moderation.reason||'No reason was given.'}</p><ul>{['suspended','banned'].includes(moderation.status)&&<li>{moderation.status==='banned'?'Banned until staff restore the account.':`Suspended until ${moderation.expires_at?localDate(moderation.expires_at).toLocaleString():'staff restore the account'}.`}</li>}{[['messaging','Cannot send messages'],['communities','Cannot create servers']].map(([key,label])=>restrictions[key]&&<li key={key}>{label}{moderation.restrictionExpiries?.[key]?` until ${localDate(moderation.restrictionExpiries[key]).toLocaleString('en-GB')}`:' until staff remove it'}.</li>)}</ul></div>}
   {protectedAccount?<Empty title="Staff accounts are protected">Remove their staff access before changing their standing.</Empty>:<div className="staff-choices">
    {restrictions.messaging?<button type="button" onClick={()=>moderate('unrestrictMessaging','They can send messages again.')}><RotateCcw/><span><b>Allow messaging</b><small>Lets them send messages again</small></span></button>:<button type="button" onClick={()=>moderate('restrictMessaging','They stay signed in and can read, but cannot send messages.',{length:'restrict'})}><MessageSquareOff/><span><b>Stop messaging</b><small>They can read but not send</small></span></button>}
    {restrictions.communities?<button type="button" onClick={()=>moderate('unrestrictCommunities','They can create servers again.')}><RotateCcw/><span><b>Allow creating servers</b><small>Lets them make servers again</small></span></button>:<button type="button" onClick={()=>moderate('restrictCommunities','They keep the servers they have, but cannot create more.',{length:'restrict'})}><Building2/><span><b>Stop creating servers</b><small>They keep the ones they have</small></span></button>}
    <button type="button" onClick={()=>moderate('suspend','They are signed out and cannot sign in until the time is up.',{length:'suspend',danger:true})}><Clock/><span><b>Suspend</b><small>Signs them out for a set time</small></span></button>
    <button type="button" className="danger" onClick={()=>moderate('ban','They are signed out and cannot sign in again unless staff restore the account.',{danger:true})}><Ban/><span><b>Ban</b><small>Signs them out for good</small></span></button>
    {standing!=='active'&&<button type="button" className="good" onClick={()=>moderate('clear','Removes the suspension, ban and every restriction.')}><RotateCcw/><span><b>Restore account</b><small>Clears every restriction</small></span></button>}
   </div>}
   <h3>Past decisions</h3>{history.violations.length?<ul className="staff-timeline">{history.violations.map(item=><li key={item.id}><p><b>{moderationNames[item.action]||item.action}</b><span className="staff-note-text">{item.reason}</span><small>{item.clearedAt?'Cleared':item.expiresAt?`${localDate(item.expiresAt)>new Date()?'Ends':'Ended'} ${localDate(item.expiresAt).toLocaleString()}`:'No end date'}</small></p><Time value={item.createdAt}/></li>)}</ul>:<Empty title="No decisions against this account"/>}
  </>}
  {tab==='plus'&&<>
   <div className="staff-notice plain"><b>{plusActive?'Mooted Plus is active':'No active Plus'}</b><p>{plusActive?subscription.endsAt?`${subscription.cancelAtEnd?'Cancelled. Benefits last until':'Runs until'} ${localDate(subscription.endsAt).toLocaleString()}.`:'Permanent. It does not run out.':'Add time below. Nothing is charged.'}</p></div>
   <div className="staff-actions">{plus('month','Add a month','Adds one month, on top of any time left. Nothing is charged.')}{plus('year','Add a year','Adds one year, on top of any time left. Nothing is charged.')}
    {!(plusActive&&!subscription.endsAt)&&<button type="button" onClick={()=>setAction({title:`Give permanent Plus: ${user.displayName}`,text:'Plus stays on until staff remove it. This replaces any time left.',url:url+'/subscription',method:'PATCH',button:'Give permanent Plus',done:'Plus updated',body:{active:true}})}>Give permanent Plus</button>}
    {plusActive&&subscription.endsAt&&(subscription.cancelAtEnd?plus('resume','Undo cancellation','Plus is no longer marked as cancelled.'):plus('cancel','Cancel at expiry','Benefits last until the end date.'))}{plusActive&&plus('remove','Remove Plus now','All Plus benefits end straight away.')}</div>
   <h3>Gifts to send</h3><p className="staff-help">{account.giftInventory.map(item=>`${item.quantity} ${item.period} ${item.quantity===1?'gift':'gifts'}`).join(', ')||'No gifts in their inventory.'}</p><div className="staff-actions">{gift('month',1,'Add a 1 month gift')}{gift('month',5,'Add five 1 month gifts')}{gift('year',1,'Add a 1 year gift')}</div>
  </>}
  {tab==='access'&&<>
   <h3>Signed-in devices</h3>{sessions.length?<ul className="staff-timeline">{sessions.map(session=><li key={session.id}><p><Monitor aria-hidden="true"/> {deviceName(session.userAgent)}<small title={session.userAgent}>Signed in {localDate(session.createdAt).toLocaleString()}</small></p></li>)}</ul>:<Empty title="Not signed in anywhere"/>}
   <div className="staff-actions"><button type="button" disabled={!sessions.length} onClick={()=>setAction({title:`Sign out everywhere: ${user.displayName}`,text:'Every device is signed out. They can sign in again with their password.',url:url+'/sessions',method:'DELETE',button:'Sign out everywhere',done:'Signed out everywhere'})}><LogOut/>Sign out everywhere</button></div>
   <h3>Password</h3><p className="staff-help">A forced reset signs them out and emails a link for choosing a new password. Two-factor sign-in stays on.</p>
   <div className="staff-actions"><button type="button" disabled={own} onClick={()=>setAction({title:`Force a password reset: ${user.displayName}`,text:'Their password stops working now. They choose a new one from the email.',url:url+'/password',method:'POST',danger:true,button:'Force reset',done:'Password reset sent',body:{forceReset:true}})}><KeyRound/>Force a password reset</button></div>
   {staff.admin&&!own&&<form className="staff-password" onSubmit={event=>{event.preventDefault();setAction({title:`Set a password: ${user.displayName}`,text:'They are signed out on every device and must use this password.',url:url+'/password',method:'POST',danger:true,button:'Set password',done:'Password set',body:{newPassword:password}})}}><b>Set a password yourself</b><label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event=>setPassword(event.target.value)}/></label><label>Type it again<input type="password" autoComplete="new-password" required value={repeat} onChange={event=>setRepeat(event.target.value)}/></label>{repeat&&repeat!==password&&<p className="staff-error">The passwords do not match.</p>}<button disabled={password.length<8||password!==repeat}>Set password</button></form>}
   <h3>Delete account</h3><p className="staff-help">Deletes the account, its messages and every server it owns. No email is sent. {protectedAccount&&'Staff accounts cannot be deleted here.'}</p>
   <div className="staff-actions"><button type="button" className="danger" disabled={protectedAccount||own} onClick={()=>setAction({title:`Delete @${user.username}`,text:'This cannot be undone. The account, its messages and every server it owns are deleted.',url:url+'/account',method:'DELETE',danger:true,askReason:'optional',reasons:'remove',typeName:user.username,button:'Delete account',done:'Account deleted',removes:true,body:({reason})=>({reason,confirmUsername:user.username})})}><Trash2/>Delete account</button></div>
  </>}
  {tab==='history'&&<>
   <h3>Reports about them</h3>{history.reportsAbout.length?<div className="staff-rows small">{history.reportsAbout.map(report=><button type="button" key={report.id} onClick={()=>open('reports',report.id)}><span><b>{report.reason}</b><small>Report #{report.id}</small></span><em className={`staff-pill${report.status==='open'?' standing-restricted':''}`}>{report.status[0].toUpperCase()+report.status.slice(1)}</em><Time value={report.createdAt}/></button>)}</div>:<Empty title="Nobody has reported this account"/>}
   <h3>Staff actions</h3>{history.actions.length?<ul className="staff-timeline">{history.actions.map(item=><li key={item.id}><p><b>{item.actorName||'Someone'}</b> {describeAction({...item,targetName:user.displayName})}{item.details.reason&&<small>{item.details.reason}</small>}</p><Time value={item.createdAt}/></li>)}</ul>:<Empty title="No staff actions yet"/>}
  </>}
  </div>
  {action&&<StaffConfirm action={action} onClose={()=>setAction(null)} onDone={async()=>{setPassword('');setRepeat('');if(action.removes){onClose();await onChanged();void refresh()}else await changed()}}/>}
 </section>;
}

function deviceName(agent=''){
 const system=[[/Windows/,'Windows'],[/iPhone|iPad/,'iOS'],[/Android/,'Android'],[/Mac OS/,'Mac'],[/Linux/,'Linux']].find(([test])=>test.test(agent||''))?.[1],program=[[/Electron|Mooted\//,'Mooted app'],[/Edg\//,'Edge'],[/Firefox\//,'Firefox'],[/Chrome\//,'Chrome'],[/Safari\//,'Safari']].find(([test])=>test.test(agent||''))?.[1];
 return [program,system].filter(Boolean).join(' on ')||'Unknown device';
}
function Notes({notes,staff,text,setText,busy,onAdd,onDelete}){
 return <><h3>Staff notes</h3><form className="staff-note-form" onSubmit={event=>{event.preventDefault();if(text.trim())onAdd()}}><textarea rows={2} maxLength={1000} aria-label="New staff note" placeholder="Leave a note for other staff. The account owner cannot see it." value={text} onChange={event=>setText(event.target.value)}/><button disabled={busy||!text.trim()}>Add note</button></form>
  {notes.length>0&&<ul className="staff-timeline">{notes.map(note=><li key={note.id}><p><b>{note.authorName||'Former staff'}</b> <span className="staff-note-text">{note.content}</span></p><Time value={note.createdAt}/>{(note.authorId===staff.id||staff.admin)&&<button type="button" className="staff-icon small" aria-label="Delete note" title="Delete note" disabled={busy} onClick={()=>onDelete(note.id)}><Trash2/></button>}</li>)}</ul>}</>;
}
