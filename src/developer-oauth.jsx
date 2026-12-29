import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {DevUnsavedBar} from './developer-unsaved-bar.jsx';
import {Copy,Plus,Trash2,ExternalLink,Download,Search,ChevronRight,Gamepad2} from 'lucide-react';
import './authorised-apps.css';

async function call(url,method='GET',body){const response=await fetch(url,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});const data=response.status===204?null:await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'Request failed'),{status:response.status});return data}
export function DeveloperOAuthPanel({application,onDirty,attention}){
 const base='/api/developer/applications/'+application.id+'/oauth2', [data,setData]=React.useState(null),[error,setError]=React.useState(''),[notice,setNotice]=React.useState(''),[busy,setBusy]=React.useState(false),[secret,setSecret]=React.useState(''),[confirm,setConfirm]=React.useState(false),[scopes,setScopes]=React.useState([]),[redirect,setRedirect]=React.useState(''),[challenge,setChallenge]=React.useState(''),[state,setState]=React.useState(''),[saved,setSaved]=React.useState('');
 const editable=value=>JSON.stringify([value.public,value.redirects]),dirty=Boolean(data)&&editable(data)!==saved;
 React.useEffect(()=>{onDirty(dirty)},[dirty,onDirty]);
 React.useEffect(()=>()=>onDirty(false),[onDirty]);
 React.useEffect(()=>{setData(null);setSecret('');call(base).then(value=>{setSaved(editable(value));setData(value)}).catch(error=>setError(error.message))},[base]);
 const action=async fn=>{setBusy(true);setError('');setNotice('');try{await fn()}catch(error){setError(error.message)}finally{setBusy(false)}};
 const copy=value=>action(async()=>{await navigator.clipboard.writeText(value);setNotice('Copied to clipboard.')});
 const params=new URLSearchParams({client_id:application.id,response_type:'code',redirect_uri:redirect,scope:scopes.join(' '),code_challenge:challenge,code_challenge_method:'S256',state});
 const ready=scopes.length&&redirect&&/^[-_a-zA-Z0-9]{43}$/.test(challenge)&&state,generated=ready?location.origin+'/developers/oauth2/authorize?'+params:'';
 if(!data)return <p role="status">{error||'Loading OAuth2 settings…'}</p>;
 return <>{error&&<p className="dev-error" role="alert">{error}</p>}{notice&&<p className="dev-notice" role="status">{notice}</p>}
 <section className="dev-oauth-card"><h2>Client information</h2><div className="dev-oauth-client"><label>Client ID<div className="dev-oauth-copy"><input readOnly value={application.id}/><button aria-label="Copy client ID" onClick={()=>copy(application.id)}><Copy/></button></div></label><label>Client Secret<div className="dev-oauth-copy"><input aria-label="Client secret" type="password" readOnly value={secret||''} placeholder={data.hasSecret?'Hidden for security':'Generate a secret'}/><button aria-label="Copy client secret" disabled={!secret} onClick={()=>copy(secret)}><Copy/></button></div><button className="dev-secondary" onClick={()=>setConfirm(true)}>{data.hasSecret?'Reset Secret':'Generate Secret'}</button></label></div>{secret&&<p className="dev-notice">Copy this secret now. It will only be shown once. <button onClick={()=>setSecret('')}>Hide</button></p>}{confirm&&<div className="dev-bot-confirm"><p>Resetting revokes existing OAuth authorizations and invalidates the previous secret.</p><button className="dev-primary" disabled={busy} onClick={()=>action(async()=>{const value=await call(base+'/secret','POST',{});setSecret(value.secret);setData({...data,hasSecret:true});setConfirm(false)})}>Confirm Reset</button><button onClick={()=>setConfirm(false)}>Cancel</button></div>}<label className="dev-bot-toggle"><span><b>Public Client</b><small>Desktop and mobile apps cannot keep a client secret. All clients must use S256 PKCE.</small></span><input role="switch" type="checkbox" checked={data.public} onChange={event=>setData({...data,public:event.target.checked})}/></label></section>
 <section className="dev-oauth-card"><h2>Redirects</h2><p>Redirect URIs must match exactly. Use HTTPS, or HTTP for local development.</p>{data.redirects.map((uri,index)=><div className="dev-oauth-redirect" key={index}><input aria-label={'Redirect URI '+(index+1)} type="url" value={uri} placeholder="https://your-app.example/callback" onChange={event=>setData({...data,redirects:data.redirects.map((value,i)=>i===index?event.target.value:value)})}/><button aria-label={'Remove redirect '+(index+1)} onClick={()=>setData({...data,redirects:data.redirects.filter((_,i)=>i!==index)})}><Trash2/></button></div>)}<div className="dev-bot-actions"><button className="dev-secondary" disabled={data.redirects.length>=10} onClick={()=>setData({...data,redirects:[...data.redirects,'']})}><Plus/>Add redirect</button></div></section>
 <section className="dev-oauth-card"><h2>OAuth2 URL Generator</h2><p>Build a sign-in link for your users. To add your bot to a community, use the Installation page instead.</p><h3>Scopes</h3><div className="dev-oauth-scopes">{Object.entries(data.scopes).map(([key,label])=><label key={key}><input type="checkbox" checked={scopes.includes(key)} onChange={event=>setScopes(current=>event.target.checked?[...current,key]:current.filter(value=>value!==key))}/><span>{key}<small>{label}</small></span></label>)}</div><div className="dev-oauth-generator"><label>Redirect URI<MootedSelect value={redirect} onChange={event=>setRedirect(event.target.value)}><option value="">Choose a saved redirect</option>{(JSON.parse(saved)[1]||[]).filter(Boolean).map(uri=><option key={uri}>{uri}</option>)}</MootedSelect></label><label>PKCE S256 challenge<input value={challenge} onChange={event=>setChallenge(event.target.value)} placeholder="Generate from your client’s unique code verifier"/></label><label>State<input value={state} maxLength={512} onChange={event=>setState(event.target.value)} placeholder="A random value your client will verify"/></label></div><label className="dev-oauth-url">Generated URL<div className="dev-oauth-copy"><input aria-label="Generated URL" readOnly value={generated} placeholder="Select scopes and complete the fields above"/><button disabled={!generated} aria-label="Copy generated URL" onClick={()=>copy(generated)}><Copy/></button></div></label><p>Generate a fresh verifier and state for every authorization. Save settings before using a new redirect.</p></section>
 <section className="dev-oauth-card"><h2>Connect your application</h2><a className="dev-primary" href="/developers/example-oauth.mjs" download><Download size={16}/>Download JavaScript Example</a><p>Exchange the one-use code at <code>/api/oauth2/token</code> with grant_type=authorization_code, client_id, redirect_uri, code and code_verifier. Confidential clients also send client_secret. Form-encoded and JSON requests are accepted.</p><p>Use the Bearer access token at <code>/api/oauth2/users/@me</code> (identify, optional email) and <code>/api/oauth2/users/@me/communities</code> (communities). Tokens expire after one hour. Refresh tokens rotate on every use; replay revokes their family.</p><p>Additional scoped resources: <code>/api/oauth2/users/@me/presence</code> (presence.read), <code>/api/oauth2/users/@me/relationships</code> (relationships.read), and <code>/api/oauth2/users/@me/communities/:id/member</code> or <code>/channels</code> (communities.members.read or communities.channels.read). Community access is checked on every request.</p><p>Refresh with grant_type=refresh_token and refresh_token. Revoke with POST <code>/api/oauth2/token/revoke</code>. This supports authorization-code OAuth2, not OpenID Connect.</p><a href="https://www.rfc-editor.org/rfc/rfc7636.html" target="_blank" rel="noreferrer">PKCE specification <ExternalLink size={14}/></a></section>{dirty&&<DevUnsavedBar attention={attention} busy={busy} onReset={()=>{const [open,redirects]=JSON.parse(saved);setData({...data,public:open,redirects});setError('')}} onSave={()=>action(async()=>{await call(base,'PUT',{public:data.public,redirects:data.redirects});setSaved(editable(data));setNotice('Saved. Anyone already signed in with your app will need to sign in again.');if(!data.redirects.includes(redirect))setRedirect('')})}/>}</>;
}
export function OAuthConsentPage(){
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),[auth,setAuth]=React.useState(false),[busy,setBusy]=React.useState(false);
 React.useEffect(()=>{call('/api/oauth2/authorize'+location.search).then(setData).catch(error=>{setError(error.message);setAuth(error.status===401)})},[]);
 const decide=async approve=>{setBusy(true);try{const result=await call('/api/oauth2/authorize','POST',{ticket:data.ticket,approve});location.assign(result.redirect)}catch(error){setError(error.message);setBusy(false)}};
 return <div className="developer-portal dev-install-page"><main className="dev-install-card"><span className="dev-logo-mark dev-install-logo"><img src="/mooted-logo-original.png" alt="Mooted"/></span><h1>{data?data.application.name+' wants to connect':'Connect to Mooted'}</h1>{error&&<p role="alert" className="dev-error">{error}</p>}{auth?<a className="dev-primary" href={'/login?next='+encodeURIComponent(location.pathname+location.search)}>Sign in to Mooted</a>:data&&<><p>This application is requesting permission to:</p><ul>{data.scopes.map(scope=><li key={scope.key}>{scope.label}</li>)}</ul><p>You will return to <b>{new URL(data.redirectUri).host}</b>. Only authorize applications you trust.</p><div className="dev-bot-actions"><button disabled={busy} onClick={()=>decide(false)}>Cancel</button><button className="dev-primary" disabled={busy} onClick={()=>decide(true)}>Authorize</button></div></>}</main></div>;
}
export function OAuthConnections(){
 const [data,setData]=React.useState(null),[error,setError]=React.useState('');
 const [query,setQuery]=React.useState(''),[confirm,setConfirm]=React.useState(null),[busy,setBusy]=React.useState(false);
 React.useEffect(()=>{
  let active=true;
  call('/api/oauth2/grants').then(result=>{if(active)setData(result)}).catch(error=>{if(active)setError(error.message)});
  return()=>{active=false};
 },[]);
 const apps=new Map();
 for(const grant of data?.applications||[]){
  if(!apps.has(grant.id))apps.set(grant.id,{...grant,scopes:new Set()});
  for(const scope of grant.scope.split(' ').filter(Boolean))apps.get(grant.id).scopes.add(scope);
 }
 const visible=[...apps.values()].filter(app=>app.name.toLowerCase().includes(query.trim().toLowerCase()));
 const revoke=async id=>{
  setBusy(true);setError('');
  try{
   await call('/api/oauth2/grants/'+encodeURIComponent(id),'DELETE');
   setData(current=>({...current,applications:current.applications.filter(app=>app.id!==id)}));
   window.dispatchEvent(new Event('mooted-user-apps-updated'));
   setConfirm(null);
  }catch(error){setError(error.message)}
  finally{setBusy(false)}
 };
 return <section className="authorised-apps">
  <p>Review the third-party bots you’ve given access to your Mooted account. You can check their permissions and remove access at any time.</p>
  <label className="authorised-app-search"><Search aria-hidden="true"/><input type="search" aria-label="Search authorised bots" placeholder="Search authorised bots" value={query} onChange={event=>setQuery(event.target.value)}/></label>
  {error&&<p role="alert">{error}</p>}
  {!data&&!error&&<p role="status">Loading authorised bots…</p>}
  {data&&!visible.length&&<p role="status">{apps.size?'No bots match your search.':'You haven’t authorised any bots yet.'}</p>}
  {visible.map(app=><article className="authorised-app-card" key={app.id}>
   <header>
    <span className="authorised-app-icon">{app.iconUrl?<img src={app.iconUrl} alt=""/>:<Gamepad2 aria-hidden="true"/>}</span>
    <div><h2>{app.name}</h2><small>{app.authorisedAt?'Authorised on '+new Intl.DateTimeFormat('en-GB',{dateStyle:'medium'}).format(app.authorisedAt):'Connected to your account'}</small></div>
   </header>
   <div className="authorised-app-details">
    <details><summary><span>About and policies</span><ChevronRight aria-hidden="true"/></summary>
     <p>{app.description||'This bot hasn’t provided a description.'}</p>
     <p>Policy links haven’t been provided.</p>
    </details>
    <details><summary><span>Permissions<small>{app.scopes.size} {app.scopes.size===1?'permission':'permissions'} enabled</small></span><ChevronRight aria-hidden="true"/></summary>
     <ul>{[...app.scopes].map(scope=><li key={scope}>{data.scopeLabels?.[scope]||scope}</li>)}</ul>
    </details>
    <footer>{confirm===app.id&&<span>Remove {app.name}’s access to your account?</span>}
     {confirm===app.id&&<button type="button" disabled={busy} onClick={()=>setConfirm(null)}>Cancel</button>}
     <button type="button" className="authorised-app-revoke" disabled={busy} onClick={()=>confirm===app.id?revoke(app.id):setConfirm(app.id)}>{confirm===app.id?(busy?'Removing access…':'Confirm deauthorise'):'Deauthorise'}</button>
    </footer>
   </div>
  </article>)}
 </section>;
}
