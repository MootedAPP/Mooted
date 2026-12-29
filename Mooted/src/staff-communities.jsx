import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Search,X,ArrowRight,Copy} from 'lucide-react';
import {api,toast,useStaff,StaffConfirm,Time,plural,Empty,Filters} from './staff-shared.jsx';
import {ServerActivity} from './staff-statistics.jsx';
import {localDate} from './local-date.js';

const filters={all:['All',()=>true],verified:['Verified',server=>server.verified],discoverable:['In Discovery',server=>server.discoverable],neither:['Neither',server=>!server.verified&&!server.discoverable]};
const ServerIcon=({server})=><span className="staff-server-mark" aria-hidden="true">{server.iconUrl?<img src={server.iconUrl} alt=""/>:server.name.slice(0,2).toUpperCase()}</span>;

export function StaffCommunities({initialId}){
 const {track}=useStaff(),[servers,setServers]=React.useState(null),[query,setQuery]=React.useState(''),[filter,setFilter]=React.useState('all'),[sort,setSort]=React.useState('members'),[shown,setShown]=React.useState(50),[selected,setSelected]=React.useState(initialId||null),[error,setError]=React.useState('');
 const load=React.useCallback(()=>api('/api/staff/communities').then(data=>{setServers(data.communities);setError('')}).catch(failure=>setError(failure.message)),[]);
 React.useEffect(()=>{void load()},[load]);
 const choose=id=>{setSelected(id);track(id)},text=query.trim().toLowerCase().replace(/^@/,'');
 const visible=(servers||[]).filter(server=>filters[filter][1](server)&&(!text||[server.name,server.publicId,server.ownerName,server.ownerUsername].some(value=>String(value).toLowerCase().includes(text)))).sort((a,b)=>sort==='members'?b.memberCount-a.memberCount:sort==='new'?b.id-a.id:a.name.localeCompare(b.name));
 const current=servers?.find(server=>server.id===selected);
 return <div className={`staff-split${selected?' has-selection':''}`}>
  <section className="staff-list-side" aria-label="Communities">
   <label className="staff-field"><Search aria-hidden="true"/><input type="search" aria-label="Search communities" placeholder="Server, owner or ID" value={query} onChange={event=>{setQuery(event.target.value);setShown(50)}}/></label>
   <Filters label="Filter communities" value={filter} onChange={value=>{setFilter(value);setShown(50)}} options={Object.entries(filters).map(([id,[label,test]])=>[id,label,(servers||[]).filter(test).length])}/>
   {error&&<p className="staff-error" role="alert">{error}</p>}
   <div className="staff-list-head"><span role="status">{servers?plural(visible.length,'server'):'Loading…'}</span><label>Sort <MootedSelect value={sort} onChange={event=>setSort(event.target.value)}><option value="members">Most members</option><option value="new">Newest</option><option value="name">Name</option></MootedSelect></label></div>
   <div className="staff-rows">{visible.slice(0,shown).map(server=><button type="button" key={server.id} aria-pressed={selected===server.id} onClick={()=>choose(server.id)}><ServerIcon server={server}/><span><b>{server.name}</b><small>{plural(server.memberCount,'member')}</small></span>{server.verified?<em className="staff-pill plus">Verified</em>:server.discoverable?<em className="staff-pill">Discovery</em>:null}</button>)}</div>
   {servers&&!visible.length&&<Empty title="No servers found">Try another name or filter.</Empty>}
   {visible.length>shown&&<button type="button" className="staff-more" onClick={()=>setShown(count=>count+50)}>Show more</button>}
  </section>
  {selected?current?<ServerDetail key={selected} server={current} onClose={()=>choose(null)} onChanged={load}/>:<div className="staff-detail empty"><Empty title={servers?'That server no longer exists':'Loading…'}/></div>:<div className="staff-detail empty"><Empty title="Choose a server">Its size, owner, reports and access show here.</Empty></div>}
 </div>;
}

function ServerDetail({server,onClose,onChanged}){
 const {open}=useStaff(),[data,setData]=React.useState(null),[activity,setActivity]=React.useState(null),[error,setError]=React.useState(''),[action,setAction]=React.useState(null);
 const load=React.useCallback(()=>Promise.all([api('/api/staff/communities/'+server.id),api(`/api/staff/communities/${server.id}/activity`)]).then(([next,more])=>{setData(next);setActivity(more);setError('')}).catch(failure=>setError(failure.message)),[server.id]);
 React.useEffect(()=>{void load()},[load]);
 const access=(key,on,title,text,button)=>setAction({title:`${title}: ${server.name}`,text,url:'/api/staff/communities/'+server.id,method:'PATCH',button,danger:!on,done:'Access updated',body:{[key]:on}});
 return <section className="staff-detail" aria-label={server.name}>
  <header className="staff-detail-head"><ServerIcon server={server}/><div><h2>{server.name}</h2><p><button type="button" className="staff-copy" title="Copy server ID" onClick={()=>navigator.clipboard.writeText(server.publicId).then(()=>toast('Server ID copied'),()=>toast('Could not copy','warning'))}>{server.publicId}<Copy aria-hidden="true"/></button></p></div><button type="button" className="staff-icon" aria-label="Close server" title="Close" onClick={onClose}><X/></button></header>
  <div className="staff-tags">{server.verified&&<em className="staff-pill plus">Verified</em>}{server.discoverable&&<em className="staff-pill">In Discovery</em>}{!server.verified&&!server.discoverable&&<em className="staff-pill">Standard server</em>}</div>
  {error&&<p className="staff-error" role="alert">{error}</p>}
  {!data?!error&&<p className="staff-loading">Loading server…</p>:<>
   {data.community.description&&<p className="staff-help">{data.community.description}</p>}
   <dl className="staff-facts"><div><dt>Members</dt><dd>{data.community.memberCount.toLocaleString('en-GB')}</dd></div><div><dt>Channels</dt><dd>{data.community.channelCount.toLocaleString('en-GB')}</dd></div><div><dt>Messages this week</dt><dd>{data.community.messagesThisWeek.toLocaleString('en-GB')}</dd></div><div><dt>Created</dt><dd>{localDate(data.community.createdAt).toLocaleDateString()}</dd></div></dl>
   <ServerActivity data={activity}/>
   <h3>Owner</h3><div className="staff-rows small"><button type="button" onClick={()=>open('users',data.community.ownerId)}><span><b>{server.ownerName}</b><small>@{server.ownerUsername}</small></span><ArrowRight aria-hidden="true"/></button></div>
   <h3>Access</h3><div className="staff-access">
    <div><span><b>Verified</b><small>Shows the verified badge beside the name.</small></span><button type="button" onClick={()=>server.verified?access('verified',false,'Remove verification','The verified badge disappears straight away.','Remove'):access('verified',true,'Verify','The verified badge shows beside the server’s name.','Verify server')}>{server.verified?'Remove':'Verify'}</button></div>
    <div><span><b>Discovery</b><small>{data.application?`Latest application: ${data.application.status}.`:'This server has not applied.'}</small></span><button type="button" onClick={()=>server.discoverable?access('discoverable',false,'Remove from Discovery','People can no longer find this server in Discovery. Its latest application is marked as denied.','Remove'):access('discoverable',true,'Add to Discovery','People can find and join this server from Discovery.','Add to Discovery')}>{server.discoverable?'Remove':'Add'}</button></div>
    <div><span><b>Invites</b><small>{activity.invitesPaused?'Paused. Nobody new can join.':'Open. People can join as usual.'}</small></span><button type="button" onClick={()=>activity.invitesPaused?access('invitesPaused',false,'Allow invites','People can join this server again.','Allow invites'):access('invitesPaused',true,'Pause invites','Nobody new can join until invites are allowed again. The server’s managers can allow them again too, and see this in their audit log.','Pause invites')}>{activity.invitesPaused?'Allow':'Pause'}</button></div></div>
   <h3>Reports</h3>{data.reports.length?<div className="staff-rows small">{data.reports.map(report=><button type="button" key={report.id} onClick={()=>open('reports',report.id)}><span><b>{report.reason}</b><small>Report #{report.id}</small></span><em className={`staff-pill${report.status==='open'?' standing-restricted':''}`}>{report.status[0].toUpperCase()+report.status.slice(1)}</em><Time value={report.createdAt}/></button>)}</div>:<Empty title="No reports from this server"/>}
  </>}
  {action&&<StaffConfirm action={action} onClose={()=>setAction(null)} onDone={()=>Promise.all([load(),onChanged()])}/>}
 </section>;
}
