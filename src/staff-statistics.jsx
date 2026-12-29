import React from 'react';
import {Download,ChevronRight,Eye,EyeOff} from 'lucide-react';
import {api,toast,useStaff,StaffAvatar,StaffDialog,Time,plural,Empty,Filters} from './staff-shared.jsx';
import {TrendChart,BarList,WeekMap,Change,shortDay} from './staff-charts.jsx';
import {localDate} from './local-date.js';

const periods=[[7,'7 days'],[30,'30 days'],[91,'3 months'],[364,'12 months']];
const charts=[['accounts','New accounts'],['people','People who talked'],['messages','Messages'],['communities','New servers'],['joins','Server joins'],['friendships','New friendships'],['reports','Reports'],['support','Support requests'],['bugs','Bug reports']];
const length=hours=>hours===null?'–':hours<1?`${Math.max(1,Math.round(hours*60))} min`:hours<48?`${Math.round(hours*10)/10} h`:`${Math.round(hours/24*10)/10} days`;
const share=(part,whole)=>whole?Math.round(part/whole*100)+'%':'–';
const useLoad=(url,every)=>{
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),serial=React.useRef(0);
 const load=React.useCallback(()=>{const id=++serial.current;return api(url).then(next=>{if(id===serial.current){setData(next);setError('')}}).catch(failure=>{if(id===serial.current)setError(failure.message)})},[url]);
 React.useEffect(()=>{void load();const timer=every&&setInterval(load,every);return()=>{serial.current++;clearInterval(timer)}},[load,every]);
 return [data,error,load];
};
const ServerMark=({server})=><span className="staff-server-mark" aria-hidden="true">{server.iconUrl?<img src={server.iconUrl} alt=""/>:server.name.slice(0,2).toUpperCase()}</span>;

export function StaffStatistics(){
 const {open}=useStaff(),[days,setDays]=React.useState(30),[table,setTable]=React.useState(false),[data,error]=useLoad('/api/staff/statistics?days='+days);
 const ready=data?.days===days,name=periods.find(([id])=>id===days)[1];
 const values=key=>data.series[key].values.map((value,index)=>({date:(data.columnDays>1?'Week of ':'')+shortDay(data.dates[index]),value}));
 const save=()=>{
  const rows=[['Starting',...charts.map(([,label])=>label)],...data.dates.map((date,index)=>[date,...charts.map(([key])=>data.series[key].values[index])])],link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));link.download=`mooted-statistics-${days}-days.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 const servers=(title,rows,line)=><section className="staff-chart"><figcaption><span>{title}</span></figcaption>{rows.length?<div className="staff-rows small">{rows.map(server=><button type="button" key={server.id} onClick={()=>open('servers',server.id)}><ServerMark server={server}/><span><b>{server.name}</b><small>{line(server)}</small></span><ChevronRight aria-hidden="true"/></button>)}</div>:<Empty title="Nothing in this period"/>}</section>;
 return <>
  <div className="staff-toolbar staff-stats-bar"><Filters label="Period" value={days} onChange={setDays} options={periods}/><button type="button" aria-pressed={table} disabled={!ready} onClick={()=>setTable(value=>!value)}>{table?'Show charts':'Show as a table'}</button><button type="button" disabled={!ready} onClick={save}><Download aria-hidden="true"/>Save as CSV</button></div>
  {error&&<p className="staff-error" role="alert">{error}</p>}
  {!ready?!error&&<p className="staff-loading">Counting…</p>:<>
   <p className="staff-help">Compared with the {name} before. Days follow UTC{data.columnDays>1?', and each column is a week':''}.</p>
   {table?<div className="staff-table"><table><thead><tr><th>{data.columnDays>1?'Week of':'Day'}</th>{charts.map(([key,label])=><th key={key} className="number">{label}</th>)}</tr></thead><tbody>{data.dates.map((date,index)=><tr key={date}><td>{shortDay(date)}</td>{charts.map(([key])=><td key={key} className="number">{data.series[key].values[index].toLocaleString('en-GB')}</td>)}</tr>).reverse()}</tbody></table></div>
    :<div className="staff-charts">{charts.map(([key,label])=><TrendChart key={key+days} label={label} values={values(key)} total={data.series[key].total} before={data.series[key].before} note={key==='people'?'different people':'in total'}/>)}</div>}
   <section className="staff-block"><h2>New people</h2><div className="staff-tiles three">
    <div><span>Said something</span><b>{share(data.newcomers.spoke,data.newcomers.joined)}</b><small>{data.newcomers.spoke.toLocaleString('en-GB')} of {plural(data.newcomers.joined,'new account')}</small></div>
    <div><span>Still talking a week later</span><b>{share(data.newcomers.stayed,data.newcomers.settled)}</b><small>{data.newcomers.stayed.toLocaleString('en-GB')} of {data.newcomers.settled.toLocaleString('en-GB')} who joined over a week ago</small></div>
    <div><span>Messages per person</span><b>{data.series.people.total?Math.round((data.series.messages.total-data.places.find(item=>item.label.startsWith('Bots')).value)/data.series.people.total).toLocaleString('en-GB'):'–'}</b><small>from people who talked</small></div></div></section>
   <section className="staff-block"><h2>Activity</h2><div className="staff-charts two"><WeekMap week={data.week}/><BarList title="Where messages are sent" items={data.places}/>{servers('Busiest servers',data.busiest,server=>`${plural(server.messages,'message')} from ${server.people===1?'1 person':server.people.toLocaleString('en-GB')+' people'}`)}{servers('Fastest growing servers',data.growing,server=>`${server.joins.toLocaleString('en-GB')} joined, ${plural(server.memberCount,'member')} now`)}</div></section>
   <section className="staff-block"><h2>Accounts today</h2><div className="staff-charts two"><BarList title="What people use" note={`of ${plural(data.people,'account')}`} items={data.uses} of={data.people||1}/><BarList title="Signed-in devices" items={data.devices} empty="Nobody is signed in"/></div></section>
   <section className="staff-block"><h2>Safety and help</h2><div className="staff-tiles">
    <div><span>Reports closed</span><b>{data.help.reportsClosed.toLocaleString('en-GB')}</b><small>{length(data.help.reportHours)} to close, typically</small></div>
    <div><span>Requests answered</span><b>{data.help.supportAnswered.toLocaleString('en-GB')}</b><small>by staff in this period</small></div>
    <div><span>First answer</span><b>{length(data.help.replyHours)}</b><small>typical wait for support</small></div>
    <div><span>Support rating</span><b>{data.help.ratings.count?`${Math.round(data.help.ratings.average*10)/10} / 5`:'–'}</b><small>{plural(data.help.ratings.count,'rating')}</small></div></div>
    <div className="staff-charts two spaced"><BarList title="Why people report" items={data.reportReasons} empty="No reports in this period"/><BarList title="What people need help with" items={data.supportTopics} empty="No requests in this period"/></div></section>
  </>}
 </>;
}

export function WatchButton({userId,name,watch,onChanged}){
 const [asking,setAsking]=React.useState(false),[text,setText]=React.useState(''),[busy,setBusy]=React.useState(false);
 const change=async(watching)=>{setBusy(true);try{await api(`/api/staff/users/${userId}/watch`,'PUT',{watching,text:text.trim()});toast(watching?'Added to the watch list':'Removed from the watch list');setAsking(false);setText('');await onChanged()}catch(failure){toast(failure.message,'warning')}finally{setBusy(false)}};
 return <><button type="button" disabled={busy} onClick={()=>watch?change(false):setAsking(true)}>{watch?<EyeOff aria-hidden="true"/>:<Eye aria-hidden="true"/>}{watch?'Stop watching':'Watch this account'}</button>
  {asking&&<StaffDialog title={`Watch ${name}`} busy={busy} onClose={()=>setAsking(false)}><form onSubmit={event=>{event.preventDefault();void change(true)}}><p>All staff see this account under Unusual activity. Its owner is not told.</p><label>Why <small>optional</small><textarea rows={3} maxLength={300} data-autofocus value={text} onChange={event=>setText(event.target.value)}/></label><footer><button type="button" disabled={busy} onClick={()=>setAsking(false)}>Cancel</button><button className="primary" disabled={busy}>Watch</button></footer></form></StaffDialog>}</>;
}

export function StaffUnusual(){
 const {open}=useStaff(),[data,error,load]=useLoad('/api/staff/unusual',60000);
 if(!data)return error?<p className="staff-error" role="alert">{error}</p>:<p className="staff-loading">Loading…</p>;
 const people=(rows,line)=><div className="staff-rows small">{rows.map(user=><button type="button" key={user.id} onClick={()=>open('users',user.id)}><StaffAvatar user={user}/><span><b>{user.displayName}</b><small>{line(user)}</small></span><ChevronRight aria-hidden="true"/></button>)}</div>;
 const card=(title,about,filled,body,none)=><section className="staff-chart"><figcaption><span>{title}</span></figcaption><p className="staff-help">{about}</p>{filled?body:<Empty title={none}/>}</section>;
 return <>
  {error&&<p className="staff-error" role="alert">{error}</p>}
  <div className={`staff-notice${data.signUps.high?'':' plain'}`}><b>{data.signUps.high?'Far more sign-ups than usual':'No rush of sign-ups'}</b><p>{plural(data.signUps.today,'new account')} in the last 24 hours. Usually about {data.signUps.usual.toLocaleString('en-GB')} a day.</p></div>
  <div className="staff-charts two">
   {card('Watch list','Accounts staff want to keep an eye on.',data.watched.length,<ul className="staff-watched">{data.watched.map(user=><li key={user.id}><button type="button" className="staff-watched-person" onClick={()=>open('users',user.id)}><StaffAvatar user={user}/><span><b>{user.displayName}</b><small>{user.reason||'No reason given'}</small><small>Added by {user.addedBy||'former staff'}, <Time value={user.addedAt}/></small></span></button><div className="staff-actions"><WatchButton userId={user.id} name={user.displayName} watch={user} onChanged={load}/></div></li>)}</ul>,'Nobody is being watched')}
   {card('Reported by several people','Two or more different people in the last 7 days.',data.reported.length,people(data.reported,user=>`Reported by ${user.count.toLocaleString('en-GB')} people`),'Nobody right now')}
   {card('Very active new accounts','Under a week old, with 150 messages or 10 private chats in 24 hours.',data.busyNew.length,people(data.busyNew,user=>`${plural(user.messages,'message')}, ${plural(user.conversations,'private chat')} in 24 hours`),'Nobody right now')}
   {card('Servers filling up fast','At least 15 joins in 24 hours, and three times the usual. This can be a raid, or good news.',data.surges.length,<div className="staff-rows small">{data.surges.map(server=><button type="button" key={server.id} onClick={()=>open('servers',server.id)}><ServerMark server={server}/><span><b>{server.name}</b><small>{plural(server.today,'join')} today, usually about {server.usual}</small></span>{server.invitesPaused&&<em className="staff-pill">Invites paused</em>}<ChevronRight aria-hidden="true"/></button>)}</div>,'No servers right now')}
  </div>
 </>;
}

export function StaffTeam(){
 const {open}=useStaff(),[data,error]=useLoad('/api/staff/team'),columns=[['actions','Actions'],['reports','Reports closed'],['answers','Support answers'],['decisions','Account decisions'],['open','Working on']];
 if(!data)return error?<p className="staff-error" role="alert">{error}</p>:<p className="staff-loading">Loading…</p>;
 return <><p className="staff-help">The last 30 days. “Working on” is open reports and support requests they have taken.</p>
  <div className="staff-table staff-team"><table><thead><tr><th>Name</th>{columns.map(([key,label])=><th key={key} className="number">{label}</th>)}<th>Last action</th></tr></thead><tbody>{data.members.map(member=><tr key={member.id}><td><button type="button" onClick={()=>open('users',member.id)}><StaffAvatar user={member}/><span><b>{member.displayName}</b><small>{member.admin?'Administrator':'Staff'}</small></span></button></td>{columns.map(([key])=><td key={key} className="number">{(key==='open'?member.openReports+member.openSupport:member[key]).toLocaleString('en-GB')}</td>)}<td>{member.lastAt?<Time value={member.lastAt}/>:<small>None yet</small>}</td></tr>)}</tbody></table></div></>;
}

export function AccountActivity({userId,name}){
 const [data,error,load]=useLoad(`/api/staff/users/${userId}/activity`);
 if(!data)return error?<p className="staff-error" role="alert">{error}</p>:<p className="staff-loading">Counting…</p>;
 const facts=[['Last active',data.lastActiveAt?<Time value={data.lastActiveAt}/>:'Not signed in'],['Friends',data.friends],['Messages in servers',data.servers],['Private messages',data.direct],['Forum posts and replies',data.forums],['Blocked by',plural(data.blockedBy,'person').replace('persons','people')],['Banned from',plural(data.bannedFrom,'server')]];
 return <>{data.watch&&<div className="staff-notice"><b>On the watch list</b><p>{data.watch.reason||'No reason given.'} Added by {data.watch.addedBy||'former staff'} on {localDate(data.watch.addedAt).toLocaleDateString('en-GB')}.</p></div>}
  <TrendChart label="Messages, last 30 days" values={data.days.map(item=>({...item,date:shortDay(item.date)}))}/>
  <dl className="staff-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{typeof value==='number'?value.toLocaleString('en-GB'):value}</dd></div>)}</dl>
  <p className="staff-help">Only counts are shown here, never what was written.</p><div className="staff-actions"><WatchButton userId={userId} name={name} watch={data.watch} onChanged={load}/></div></>;
}
export function ServerActivity({data}){
 const values=rows=>rows.map(item=>({...item,date:shortDay(item.date)}));
 return <><h3>Last 30 days</h3><div className="staff-detail-charts"><TrendChart label="Messages" values={values(data.messages)}/><TrendChart label="Joins" values={values(data.joins)}/></div>
  <dl className="staff-facts"><div><dt>People who talked</dt><dd>{data.people.toLocaleString('en-GB')}</dd></div><div><dt>Bots</dt><dd>{data.bots.toLocaleString('en-GB')}</dd></div><div><dt>Roles</dt><dd>{data.roles.toLocaleString('en-GB')}</dd></div><div><dt>People banned</dt><dd>{data.bans.toLocaleString('en-GB')}</dd></div></dl></>;
}
