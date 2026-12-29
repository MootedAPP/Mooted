// Settings > Account: the reports you sent and the people you blocked.
import React from 'react';
import {Flag} from 'lucide-react';
import {REPORT_OUTCOMES} from './report-reasons.js';
import {localDate} from './local-date.js';
import {formatDateTime} from './date-format.js';

const useList=(url,key)=>{
 const [state,setState]=React.useState({items:null,error:false});
 const load=React.useCallback(()=>fetch(url).then(response=>response.ok?response.json():Promise.reject()).then(data=>setState({items:data[key],error:false})).catch(()=>setState(current=>({...current,error:true}))),[url,key]);
 React.useEffect(()=>{void load()},[load]);
 return [state,load];
};
const Waiting=({error,retry})=>error?<p className="safety-list-note" role="alert">This list could not be loaded. <button type="button" onClick={retry}>Try again</button></p>:<p className="safety-list-note" role="status">Loading…</p>;
const what=report=>({message:`Message from ${report.person||'a deleted account'}`,event:`Event in ${report.server||'a deleted server'}`,theme:`Theme by ${report.person||'a deleted account'}`,other:'Sent through support','blog-post':`Post by ${report.person||'a deleted account'}`,server:report.server||'Deleted server'})[report.kind]||report.person||'Deleted account';

export function YourReports(){
 const [{items,error},load]=useList('/api/reports','reports'),[all,setAll]=React.useState(false);
 if(!items)return <Waiting error={error} retry={load}/>;
 if(!items.length)return <p className="safety-list-note">You haven’t reported anything. When you do, you can follow it here.</p>;
 return <><ul className="safety-list">{(all?items:items.slice(0,5)).map(report=><li key={report.id}><Flag aria-hidden="true"/><div><b>{what(report)}</b><small>{report.reason} · <time dateTime={localDate(report.createdAt).toISOString()} title={formatDateTime(report.createdAt)}>{localDate(report.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</time></small></div><span className="safety-outcome" data-status={report.status}>{REPORT_OUTCOMES[report.status]}</span></li>)}</ul>
  {items.length>5&&!all&&<p className="safety-list-note"><button type="button" onClick={()=>setAll(true)}>Show all {items.length}</button></p>}</>;
}

export function BlockedUsers(){
 const [{items,error},load]=useList('/api/users/blocked','users'),[busy,setBusy]=React.useState(0),[problem,setProblem]=React.useState('');
 React.useEffect(()=>{window.addEventListener('mooted-block-changed',load);return()=>window.removeEventListener('mooted-block-changed',load)},[load]);
 const unblock=async user=>{setBusy(user.id);setProblem('');const response=await fetch(`/api/users/${user.id}/block`,{method:'DELETE'}).catch(()=>null);if(response?.ok)await load();else setProblem(`${user.displayName} could not be unblocked. Try again.`);setBusy(0)};
 if(!items)return <Waiting error={error} retry={load}/>;
 if(!items.length)return <p className="safety-list-note">You haven’t blocked anyone.</p>;
 return <>{problem&&<p className="safety-list-note" role="alert">{problem}</p>}<ul className="safety-list">{items.map(user=><li key={user.id}>{user.avatarUrl?<img src={user.avatarUrl} alt=""/>:<span className="safety-list-letter" aria-hidden="true">{user.displayName[0]}</span>}<div><b>{user.displayName}</b><small>@{user.username}</small></div><button type="button" disabled={busy===user.id} onClick={()=>unblock(user)}>Unblock</button></li>)}</ul></>;
}
