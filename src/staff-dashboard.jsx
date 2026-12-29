import React from 'react';
import {Users,Building2,Flag,House,Search,ArrowLeft,RefreshCw,Gift,Megaphone,Compass,ScrollText,Monitor,Activity,Bot,Menu,Moon,Sun,ChevronRight,Download,X,LifeBuoy,Bug,ExternalLink,ChartColumn,ScanEye,UsersRound,DatabaseBackup,ShieldCheck} from 'lucide-react';
import {api,StaffContext,useStaff,StaffAvatar,StaffToast,StaffDialog,Time,plural,describeAction,Empty,Filters} from './staff-shared.jsx';
import {StaffAccounts} from './staff-accounts.jsx';
import {StaffCommunities} from './staff-communities.jsx';
import {StaffReportQueue} from './staff-reports.jsx';
import {StaffBugs,StaffSupport} from './staff-cases.jsx';
import {StaffModerators} from './staff-moderators.jsx';
import {StaffStatistics,StaffUnusual,StaffTeam} from './staff-statistics.jsx';
import {TrendChart,Change,shortDay as day} from './staff-charts.jsx';
import {localDate} from './local-date.js';
import {StaffBackup} from './staff-backup.jsx';
import './staff-dashboard.css';

const groups=[
 ['',[['overview','Overview',House,'What needs attention, and how Mooted is doing.'],['statistics','Statistics',ChartColumn,'How Mooted grows and what people do on it.']]],
 ['Safety',[['reports','Reports',Flag,'Messages, people and servers that members reported.'],['users','Accounts',Users,'Find an account, help its owner, or act on it.'],['unusual','Unusual activity',ScanEye,'Things worth a look. None of them proves anyone did something wrong.'],['audit','Action log',ScrollText,'Everything staff changed, and who changed it.'],['team','Staff team',UsersRound,'Who is on the team and what they have been working on.']]],
 ['Help',[['support','Support requests',LifeBuoy,'Answer people who asked Mooted for help.'],['bugs','Bug reports',Bug,'Sort the reports on the public bug board.']]],
 ['Communities',[['servers','Communities',Building2,'Verify servers and control who appears in Discovery.'],['discovery','Discovery reviews',Compass,'Servers asking to appear in Discovery.'],['bots','Bot verification',Bot,'Bots asking for a verified tag.'],['moderators','Moderators',ShieldCheck,'People who want the Verified Moderator badge.']]],
 ['Mooted',[['updates','Announcements',Megaphone,'Send an update to every server that asked for them.'],['gifts','Plus gifts',Gift,'Create gift links for Mooted Plus.'],['status','Service status',Activity,'Tell people about problems and maintenance.'],['desktop','Desktop app',Monitor,'Publish new versions of the Windows and Linux apps.'],['backup','Backup',DatabaseBackup,'Download everything Mooted has stored, to keep a copy.']]],
];
const sections=groups.flatMap(([,items])=>items),known=id=>sections.some(([section])=>section===id)?id:'overview';
const readPlace=()=>{const query=new URLSearchParams(location.search);return {section:known(query.get('section')),id:Number(query.get('id'))||null}};
const readTheme=()=>{try{return localStorage.getItem('mooted-staff-theme')==='light'?'light':'dark'}catch{return 'dark'}};

export function StaffDashboard({accountId,renderPanel,Avatar}){
 const [data,setData]=React.useState(null),[insights,setInsights]=React.useState(null),[denied,setDenied]=React.useState(false),[error,setError]=React.useState('');
 const [place,setPlace]=React.useState(readPlace),[visit,setVisit]=React.useState(0),[menu,setMenu]=React.useState(false),[searching,setSearching]=React.useState(false),[theme,setTheme]=React.useState(readTheme),[loading,setLoading]=React.useState(false);
 const refresh=React.useCallback(async()=>{
  setLoading(true);
  try{
   const [next,extra]=await Promise.all([api('/api/staff/dashboard/'+accountId),api('/api/staff/insights')]);setData(next);setInsights(extra);setError('');setDenied(false);
   if(accountId==='account')history.replaceState(null,'','/mootedstaff/dashboard/'+next.staff.publicId+location.search);
  }catch(failure){if([401,403,404].includes(failure.status))setDenied(true);else setError('Mooted could not be reached. Trying again shortly.')}
  finally{setLoading(false)}
 },[accountId]);
 React.useEffect(()=>{void refresh();const timer=setInterval(refresh,30000);return()=>clearInterval(timer)},[refresh]);
 React.useEffect(()=>{document.documentElement.dataset.staffTheme=theme;try{localStorage.setItem('mooted-staff-theme',theme)}catch{}return()=>{delete document.documentElement.dataset.staffTheme}},[theme]);
 React.useEffect(()=>{
  const back=()=>setPlace(readPlace()),keys=event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearching(true)}else if(event.key==='Escape')setMenu(false)};
  window.addEventListener('popstate',back);window.addEventListener('keydown',keys);return()=>{window.removeEventListener('popstate',back);window.removeEventListener('keydown',keys)};
 },[]);
 const open=React.useCallback((section,id=null)=>{
  const query=new URLSearchParams({section});if(id)query.set('id',id);const next='?'+query;if(location.search!==next)history.pushState(null,'',location.pathname+next);
  setPlace({section,id});setVisit(count=>count+1);setMenu(false);window.scrollTo(0,0);
 },[]);
 // Keep the address in step when a page opens or closes something itself.
 const track=React.useCallback(id=>{const query=new URLSearchParams(location.search);if(id)query.set('id',id);else query.delete('id');history.replaceState(null,'',location.pathname+'?'+query)},[]);
 if(denied)return <main className="staff-unavailable">Not found</main>;
 if(!data)return <main className="staff-unavailable">{error?<div><p role="alert">{error}</p><button type="button" onClick={refresh}>Try again</button></div>:'Checking access…'}</main>;
 // Backups belong to one account; for everyone else the page does not exist.
 const section=place.section==='backup'&&!data.staff.backups?'overview':place.section;
 const [,name,,about]=sections.find(([id])=>id===section),waiting={reports:insights.queue.reports,support:insights.queue.support,bugs:insights.queue.bugs+insights.queue.bugFlags,discovery:insights.queue.discovery,bots:insights.queue.bots,moderators:insights.queue.moderators};
 return <StaffContext.Provider value={{open,track,staff:data.staff,Avatar,refresh}}><div className="staff-theme staff-console">
  <StaffToast/>
  <a className="staff-skip" href="#staff-main">Skip to content</a>
  <aside className={menu?'open':''}>
   <a href="/channels/@me" className="staff-brand"><img src="/staff-mooted-icon.png" alt=""/><span>Mooted <b>Staff</b></span></a>
   <nav aria-label="Staff dashboard">{groups.map(([group,items])=><div key={group||'home'}>{group&&<h2>{group}</h2>}{items.filter(([id])=>id!=='backup'||data.staff.backups).map(([id,label,Icon])=><button type="button" key={id} aria-current={section===id?'page':undefined} onClick={()=>open(id)}><Icon aria-hidden="true"/><span>{label}</span>{waiting[id]>0&&<em aria-label={`${waiting[id]} waiting`}>{waiting[id]>99?'99+':waiting[id]}</em>}</button>)}</div>)}</nav>
   <footer><StaffAvatar user={data.staff}/><span><b>{data.staff.displayName}</b><small>{data.staff.admin?'Administrator':'Staff'}</small></span><a href="/channels/@me" title="Back to Mooted" aria-label="Back to Mooted"><ArrowLeft/></a></footer>
  </aside>
  {menu&&<button type="button" className="staff-menu-shade" aria-label="Close menu" onClick={()=>setMenu(false)}/>}
  <div className="staff-page">
   <div className="staff-topbar">
    <button type="button" className="staff-icon staff-menu-button" aria-label="Open menu" aria-expanded={menu} onClick={()=>setMenu(true)}><Menu/></button>
    <button type="button" className="staff-find" onClick={()=>setSearching(true)}><Search aria-hidden="true"/><span>Search accounts, servers and pages</span><kbd>Ctrl K</kbd></button>
    <button type="button" className="staff-icon" aria-label={theme==='dark'?'Use light colours':'Use dark colours'} title={theme==='dark'?'Use light colours':'Use dark colours'} onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun/>:<Moon/>}</button>
    <button type="button" className="staff-icon" aria-label="Refresh" title="Refresh" disabled={loading} onClick={()=>{void refresh();setVisit(count=>count+1)}}><RefreshCw/></button>
   </div>
   <main id="staff-main">
    <header className="staff-heading"><h1>{name}</h1><p>{about}</p></header>
    {error&&<p className="staff-error" role="alert">{error}</p>}
    <div key={section+visit} className={`staff-section section-${section}`}>
     {section==='backup'?<div className="staff-panel"><StaffBackup/></div>:section==='overview'?<Overview data={data} insights={insights}/>:section==='users'?<StaffAccounts initialId={place.id}/>:section==='servers'?<StaffCommunities initialId={place.id}/>:section==='reports'?<StaffReportQueue initialId={place.id}/>:section==='support'?<StaffSupport initialId={place.id}/>:section==='bugs'?<StaffBugs/>:section==='moderators'?<StaffModerators initialId={place.id}/>:section==='audit'?<StaffLog/>:section==='statistics'?<StaffStatistics/>:section==='unusual'?<StaffUnusual/>:section==='team'?<StaffTeam/>:<div className="staff-panel">{renderPanel(section,data.staff)}</div>}
    </div>
   </main>
  </div>
  {searching&&<StaffSearch onClose={()=>setSearching(false)}/>}
 </div></StaffContext.Provider>;
}

function Overview({data,insights}){
 const {open}=useStaff(),{counts}=data,{queue}=insights,oldest=queue.oldestReportAt;
 const tasks=[['reports',Flag,queue.reports,'Open reports',queue.reports?<>Oldest came in <Time value={oldest}/>{queue.unassigned>0&&` · ${queue.unassigned} with nobody on them`}</>:'Nothing to review'],['support',LifeBuoy,queue.support,'Support requests',queue.support?<>Longest wait began <Time value={queue.oldestSupportAt}/>{queue.supportUnassigned>0&&` · ${queue.supportUnassigned} with nobody on them`}</>:'Nobody is waiting'],['bugs',Bug,queue.bugs+queue.bugFlags,'Bug reports',queue.bugs||queue.bugFlags?[queue.bugs>0&&`${queue.bugs} to sort`,queue.bugFlags>0&&`${queue.bugFlags} flagged by people`].filter(Boolean).join(' · '):'Nothing to sort'],['discovery',Compass,queue.discovery,'Discovery reviews',queue.discovery?'Servers waiting for an answer':'Nothing to review'],['bots',Bot,queue.bots,'Bot verifications',queue.bots?'Bots waiting for an answer':'Nothing to review'],['moderators',ShieldCheck,queue.moderators,'Moderator applications',queue.moderators?'People waiting for an answer':'Nothing to review']];
 const tiles=[['People online',counts.onlineUsers,`of ${plural(counts.humanUsers,'account')}`],['New accounts',counts.newUsersToday,'in the last 24 hours',insights.before.accounts],['Messages',counts.messagesToday,'in the last 24 hours',insights.before.messages],['Communities',counts.communities,plural(counts.channels,'channel')],['Mooted Plus',counts.activePlus,'active members'],['Bots connected',counts.onlineBots,`of ${plural(counts.bots,'bot')}`],['Suspended',counts.suspendedUsers,`and ${counts.bannedUsers.toLocaleString('en-GB')} banned`],['Signed-in devices',counts.activeSessions,'across all accounts']];
 return <>
  <section aria-label="Needs attention" className="staff-tasks">{tasks.map(([id,Icon,count,label,text])=><button type="button" key={id} className={count?'waiting':''} onClick={()=>open(id)}><span><Icon aria-hidden="true"/></span><div><b>{count.toLocaleString('en-GB')} <small>{label}</small></b><p>{text}</p></div><ChevronRight aria-hidden="true"/></button>)}</section>
  <section className="staff-block"><h2>Right now</h2><div className="staff-tiles">{tiles.map(([label,value,note,before])=><div key={label}><span>{label}</span><b>{Number(value||0).toLocaleString('en-GB')}{before!==undefined&&<Change now={value} before={before}/>}</b><small>{note}</small></div>)}</div></section>
  <Trends days={insights.days} onMore={()=>open('statistics')}/>
  <section className="staff-block"><header><h2>Latest staff actions</h2><button type="button" className="staff-link" onClick={()=>open('audit')}>Open the action log</button></header>
   {insights.actions.length?<ul className="staff-timeline">{insights.actions.map(action=><li key={action.id}><p><b>{action.actorName||'Someone'}</b> {describeAction(action)}</p><Time value={action.createdAt}/></li>)}</ul>:<Empty title="No staff actions yet"/>}</section>
 </>;
}

// Two weeks at a glance: one small column chart each, with the exact numbers on hover, focus or as a table.
function Trends({days,onMore}){
 const [table,setTable]=React.useState(false),charts=[['accounts','New accounts'],['messages','Messages'],['reports','Reports']];
 return <section className="staff-block"><header><h2>Last 14 days</h2><button type="button" className="staff-link" onClick={onMore}>All statistics</button><button type="button" className="staff-link" aria-pressed={table} onClick={()=>setTable(value=>!value)}>{table?'Show charts':'Show as a table'}</button></header>
  {table?<div className="staff-table"><table><thead><tr><th>Day</th>{charts.map(([key,label])=><th key={key} className="number">{label}</th>)}</tr></thead><tbody>{[...days].reverse().map(item=><tr key={item.date}><td>{day(item.date)}</td>{charts.map(([key])=><td key={key} className="number">{item[key].toLocaleString('en-GB')}</td>)}</tr>)}</tbody></table></div>
   :<div className="staff-charts">{charts.map(([key,label])=><TrendChart key={key} label={label} values={days.map(item=>({date:day(item.date),value:item[key]}))}/>)}</div>}
 </section>;
}

// Jump anywhere: pages straight away, people and servers once their lists have loaded.
function StaffSearch({onClose}){
 const {open,staff}=useStaff(),[query,setQuery]=React.useState(''),[lists,setLists]=React.useState(null),[at,setAt]=React.useState(0),list=React.useRef(null);
 React.useEffect(()=>{let live=true;Promise.all([api('/api/staff/users'),api('/api/staff/communities')]).then(([users,servers])=>live&&setLists({users:users.users,servers:servers.communities})).catch(()=>live&&setLists({users:[],servers:[]}));return()=>{live=false}},[]);
 const text=query.trim().toLowerCase().replace(/^@/,''),has=(...values)=>values.some(value=>String(value||'').toLowerCase().includes(text));
 const results=[
  ...sections.filter(([id,label])=>(id!=='backup'||staff?.backups)&&(!text||has(label))).slice(0,text?4:sections.length).map(([id,label,Icon])=>({key:'page-'+id,label,note:'Page',icon:<Icon/>,go:()=>open(id)})),
  ...(text&&lists?lists.users.filter(user=>has(user.displayName,user.username,user.publicId)).slice(0,7).map(user=>({key:'user-'+user.id,label:user.displayName,note:'@'+user.username,icon:<StaffAvatar user={user} size={28}/>,go:()=>open('users',user.id)})):[]),
  ...(text&&lists?lists.servers.filter(server=>has(server.name,server.publicId)).slice(0,5).map(server=>({key:'server-'+server.id,label:server.name,note:plural(server.memberCount,'member'),icon:server.iconUrl?<img src={server.iconUrl} alt=""/>:<Building2/>,go:()=>open('servers',server.id)})):[]),
 ];
 const current=Math.min(at,results.length-1),choose=result=>{if(result){onClose();result.go()}};
 React.useEffect(()=>{list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})},[current]);
 const keys=event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setAt((current+(event.key==='ArrowDown'?1:-1)+results.length)%Math.max(1,results.length))}else if(event.key==='Enter'){event.preventDefault();choose(results[current])}};
 return <StaffDialog onClose={onClose} className="staff-search-dialog">
  <label className="staff-field"><Search aria-hidden="true"/><input role="combobox" aria-expanded="true" aria-controls="staff-results" aria-activedescendant={results[current]?'staff-result-'+results[current].key:undefined} aria-label="Search accounts, servers and pages" autoComplete="off" value={query} placeholder="Name, @username or ID" onChange={event=>{setQuery(event.target.value);setAt(0)}} onKeyDown={keys}/><button type="button" aria-label="Close" onClick={onClose}><X/></button></label>
  <div id="staff-results" role="listbox" aria-label="Results" ref={list}>{results.map((result,index)=><div role="option" id={'staff-result-'+result.key} key={result.key} aria-selected={index===current} onMouseMove={()=>index!==current&&setAt(index)} onClick={()=>choose(result)}><i aria-hidden="true">{result.icon}</i><b>{result.label}</b><small>{result.note}</small></div>)}{text&&!lists&&<p>Loading people and servers…</p>}{text&&lists&&!results.length&&<Empty title="Nothing found">Try a username or an ID.</Empty>}</div>
 </StaffDialog>;
}

function StaffLog(){
 const {open}=useStaff(),[view,setView]=React.useState('staff'),[query,setQuery]=React.useState(''),[entries,setEntries]=React.useState(null),[before,setBefore]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),serial=React.useRef(0);
 const load=React.useCallback(async(cursor=0)=>{
  const id=++serial.current;setBusy(true);
  try{const data=await api('/api/staff/audit?'+new URLSearchParams({before:cursor,q:query.trim(),staff:view==='staff',errors:view==='failed'}));if(id!==serial.current)return;setEntries(current=>cursor?[...(current||[]),...data.entries]:data.entries);setBefore(data.nextBefore);setError('')}
  catch(failure){if(id===serial.current)setError(failure.message)}finally{if(id===serial.current)setBusy(false)}
 },[view,query]);
 React.useEffect(()=>{const timer=setTimeout(load,query?250:0);return()=>clearTimeout(timer)},[load]);
 // A leading =, +, - or @ would run as a formula in a spreadsheet.
 const save=()=>{const cell=value=>{const text=String(value??''),safe=/^[=+\-@\t\r]/.test(text)?"'"+text:text;return `"${safe.replaceAll('"','""')}"`};const rows=[['Time (UTC)','Who','Action','Request','Result','Details'],...entries.map(entry=>[entry.created_at,entry.displayName||'Visitor without an account',describeAction(entry),entry.method+' '+entry.route,entry.status,JSON.stringify(entry.details)])];
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));link.download='mooted-staff-log.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)};
 return <>
  <div className="staff-toolbar"><label className="staff-field"><Search aria-hidden="true"/><input type="search" aria-label="Search by the person who did it" placeholder="Who did it" value={query} onChange={event=>setQuery(event.target.value)}/></label><button type="button" disabled={!entries?.length} onClick={save}><Download aria-hidden="true"/>Save as CSV</button></div>
  <Filters label="Show" value={view} onChange={setView} options={[['staff','Staff actions'],['all','All requests'],['failed','Failed requests']]}/>
  {error&&<p className="staff-error" role="alert">{error}</p>}
  {!entries?<p className="staff-loading">Loading…</p>:!entries.length?<Empty title="Nothing here">No entries match this search.</Empty>:<ul className="staff-log" aria-busy={busy}>{entries.map(entry=><li key={entry.id}><details><summary><ChevronRight aria-hidden="true"/><p><b>{entry.displayName||'Visitor without an account'}</b> {describeAction(entry)}</p>{entry.status>=400&&<span className="staff-pill standing-banned">Failed</span>}<Time value={entry.created_at}/></summary>
   <dl><dt>When</dt><dd>{localDate(entry.created_at).toLocaleString()}</dd><dt>Request</dt><dd><code>{entry.method} {entry.route}</code></dd><dt>Result</dt><dd>{entry.status}</dd>{Object.entries(entry.details).filter(([,value])=>value!==null).map(([key,value])=><React.Fragment key={key}><dt>{key[0].toUpperCase()+key.slice(1)}</dt><dd>{typeof value==='object'?JSON.stringify(value):String(value)}</dd></React.Fragment>)}</dl>
   {entry.route.startsWith('/api/staff/support/tickets/')&&entry.details.target&&<button type="button" className="staff-link" onClick={()=>open('support',Number(entry.details.target))}>Open request #{entry.details.target}</button>}
   {entry.route==='/api/staff/bugs/:id'&&entry.details.target&&<a className="staff-link" href={'/bugs/'+entry.details.target} target="_blank" rel="noopener">Open bug #{entry.details.target}<ExternalLink aria-hidden="true"/></a>}
   {entry.targetName&&<button type="button" className="staff-link" onClick={()=>open(entry.route.startsWith('/api/staff/users/')?'users':'servers',Number(entry.details.target))}>Open {entry.targetName}</button>}
  </details></li>)}</ul>}
  {before&&<button type="button" className="staff-more" disabled={busy} onClick={()=>load(before)}>{busy?'Loading…':'Show older entries'}</button>}
 </>;
}
