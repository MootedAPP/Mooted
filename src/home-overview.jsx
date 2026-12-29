import React from 'react';
import {Check,Pencil,Users,LogIn,RefreshCw} from 'lucide-react';
import './home-overview.css';

export function HomeOverview({user,onEditProfile,onOpenServer,onOpenInvite}){
 const [server,setServer]=React.useState(null),[error,setError]=React.useState(''),[revision,setRevision]=React.useState(0);
 React.useEffect(()=>{const controller=new AbortController();setError('');fetch('/api/invites/mooted/preview',{signal:controller.signal}).then(async response=>{if(!response.ok)throw Error('The official server is unavailable right now.');return response.json()}).then(data=>setServer(data.community)).catch(reason=>{if(reason.name!=='AbortError')setError(reason.message)});return()=>controller.abort()},[revision]);
 const tasks=[['Set a display name',Boolean(user.displayName?.trim()&&user.displayName!==user.username)],['Add an avatar',Boolean(user.avatarUrl&&!/default|mooted-profile-logo/.test(user.avatarUrl))],['Add a banner',Boolean(user.bannerUrl)]];
 const count=value=>Number(value||0).toLocaleString('en-GB');
 return <main className="home-overview">
  <header><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.7 2.5a2 2 0 0 1 2.6 0l9.2 8a1.25 1.25 0 0 1-.8 2.2H20v7.8a1.5 1.5 0 0 1-1.5 1.5H15v-7h-6v7H5.5A1.5 1.5 0 0 1 4 20.5v-7.8H2.3a1.25 1.25 0 0 1-.8-2.2l9.2-8Z"/></svg><h1>Home</h1></header>
  <div className="home-welcome-layout">
   <section className="home-welcome-hero"><div><h2>Welcome to Mooted, {user.displayName || user.username}</h2></div></section>
   <div className="home-welcome-main">
    <section className="home-profile-setup" aria-label="Set up your profile"><div className="home-setup-heading"><h3>Make it yours</h3><span>{tasks.filter(([,done])=>done).length} of {tasks.length} complete</span></div><p className="home-setup-description">A few little details that make your profile feel like you.</p><ul>{tasks.map(([label,done])=><li key={label}><span className={done?'complete':''} role="img" aria-label={done?'Complete':'Not complete'}>{done&&<Check/>}</span>{label}</li>)}</ul><button className="home-edit-profile" onClick={onEditProfile}><Pencil/>Edit profile</button></section>
    <div className="home-help-links">
     <section><div><h3>Need help?</h3><p><a href="/support" target="_blank" rel="noopener noreferrer">Visit Mooted Support</a> for guides or to ask us directly.</p></div></section>
     <section><div><h3>Got feedback or found a bug?</h3><p><a href="/bugs" target="_blank" rel="noopener noreferrer">Report a bug</a>, or share your ideas in the official server.</p></div></section>
     <section><div><h3>See something bad?</h3><p>Right-click or long-press the message or user and choose Report.</p></div></section>
    </div>
   </div>
   <aside className="home-official-server"><span className="home-community-eyebrow">THE MOOTED COMMUNITY</span><h2>Official server</h2>
    {server?<><div className="home-official-card"><div className={`home-official-banner${server.bannerUrl?' has-banner':''}`} style={server.bannerUrl?{backgroundImage:`url(${JSON.stringify(server.bannerUrl)})`}:undefined}/><div className="home-official-info"><span className="home-official-icon">{server.iconUrl?<img src={server.iconUrl} alt=""/>:<img src="/mooted-profile-logo.png" alt=""/>}</span><div><h3>{server.verified&&<img src="/verified-community-badge.png" alt="Verified server"/>}{server.name}</h3><p className="home-official-online"><span aria-hidden="true">●</span>{count(server.onlineCount)} Online</p><p><Users/>{count(server.memberCount)} Members</p></div></div></div><button className="home-open-server" onClick={()=>server.joined?onOpenServer(server.id):onOpenInvite()}><LogIn/>{server.joined?'Open':'Join server'}</button></>:error?<div className="home-official-unavailable"><p role="status">{error}</p><button onClick={()=>setRevision(value=>value+1)}><RefreshCw/>Try again</button></div>:<p role="status">Loading official server…</p>}
   </aside>
  </div>
 </main>;
}
