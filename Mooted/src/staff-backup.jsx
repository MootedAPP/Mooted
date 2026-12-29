import React from 'react';
import {DatabaseBackup,Lock} from 'lucide-react';
import {api,Time,plural} from './staff-shared.jsx';

const size=bytes=>{const units=['B','KB','MB','GB','TB'];let value=bytes,unit=0;while(value>=1000&&unit<4){value/=1000;unit++}return `${value.toLocaleString('en-GB',{maximumFractionDigits:value<10&&unit?1:0})} ${units[unit]}`};

// Only the account that owns backups gets this page; the server checks it again (src/data-backup.js).
export function StaffBackup(){
 const [info,setInfo]=React.useState(null),[password,setPassword]=React.useState(''),[code,setCode]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[started,setStarted]=React.useState(false);
 React.useEffect(()=>{let active=true;api('/api/staff/backup').then(data=>active&&setInfo(data)).catch(failure=>active&&setError(failure.message));return()=>{active=false}},[]);
 const submit=async event=>{
  event.preventDefault();if(busy)return;setBusy(true);setError('');setStarted(false);
  try{
   const {url}=await api('/api/staff/backup','POST',{password,code:code.trim()}),link=document.createElement('a');
   link.href=url;link.download='';document.body.append(link);link.click();link.remove();setPassword('');setStarted(true);
  }catch(failure){setError(failure.message)}finally{setCode('');setBusy(false)}
 };
 if(!info)return error?<p className="staff-error" role="alert">{error}</p>:<p role="status">Checking the data folder…</p>;
 return <>
  <article><h2>What you get</h2><p>One file with the whole data folder: the database and everything people have uploaded.</p>
   <dl className="staff-backup-facts"><div><dt>Database</dt><dd>{size(info.database)}</dd></div><div><dt>Other files</dt><dd>{size(info.bytes)} <small>({plural(info.files,'file')})</small></dd></div><div><dt>Last backup</dt><dd>{info.lastAt?<Time value={info.lastAt}/>:'Never'}</dd></div></dl></article>
  <article><h2>Download a backup</h2><form onSubmit={submit}>
   <label>Your password<input type="password" autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)}/></label>
   {info.twoFactor&&<label>Two-factor code<input inputMode="numeric" autoComplete="one-time-code" required maxLength={20} value={code} onChange={event=>setCode(event.target.value)}/></label>}
   {error&&<p className="staff-error" role="alert">{error}</p>}
   {started&&<p className="staff-backup-started" role="status">Your download has started. Keep your browser open until it finishes.</p>}
   <button className="primary" disabled={busy||!password||info.twoFactor&&!code.trim()}><DatabaseBackup aria-hidden="true"/>{busy?'Preparing the backup…':'Download backup'}</button>
  </form></article>
  <article className="staff-backup-care"><h2><Lock aria-hidden="true"/>Keep it safe</h2><ul>
   <li>The file has everyone’s messages, email addresses and scrambled passwords. Never share it or put it on GitHub.</li>
   <li>The server’s own settings are not inside.{info.sealsTwoFactor?' Keep a separate copy of MOOTED_TOTP_KEY: without it, nobody’s two-factor codes work after a restore.':' Keep a separate copy of those too.'}</li>
   {!info.twoFactor&&<li><b>Turn on two-factor authentication for your account.</b> Without it, your password is all that protects this page.</li>}
  </ul></article>
 </>;
}
