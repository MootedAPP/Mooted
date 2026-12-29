import React from 'react';
import {X} from 'lucide-react';
import './data-request.css';
import './account-verification-dialog.css';

const titles={recovery:'Reset password',email:'Change email',deletion:'Delete account'};
const deletionMethods=[
  ['code','Email code','Verify your email. Deletion in 7 days.'],
  ['password','Password','Confirm your password. Deletion in 7 days.'],
  ['delayed','Delayed delete','Confirm your password. Deletion in 30 days.'],
];

// twoFactor: the account has two-factor authentication on, so password-confirmed deletion also asks for a code.
export function AccountVerificationDialog({flow,email,onClose,onUser,twoFactor=false}){
  const dialog=React.useRef(null);
  const [step,setStep]=React.useState(flow==='deletion'?'loading':'start');
  const [method,setMethod]=React.useState('code');
  const [token,setToken]=React.useState('');
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [schedule,setSchedule]=React.useState(null);

  React.useEffect(()=>{
    // showModal() focuses the dialog, which scrolls the settings page it sits in; keep that page where it was.
    const page=dialog.current.closest('.community-sidebar-scroll'),top=page?.scrollTop;
    dialog.current.showModal();
    if(page)page.scrollTop=top;
    if(flow!=='deletion')return;
    const controller=new AbortController();
    fetch('/api/account/deletion',{signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error('Could not load deletion status.');
        const data=await response.json();
        setSchedule(data);
        setStep(data.dueAt?'scheduled':data.ownedServers?.length?'ownership-blocked':'start');
      })
      .catch(error=>{if(error.name!=='AbortError'){setError(error.message);setStep('unavailable')}});
    return ()=>controller.abort();
  },[flow]);

  React.useEffect(()=>{
    dialog.current?.querySelector('.account-verification-field input')?.focus({preventScroll:true});
  },[step]);

  async function request(path,body,verb='POST'){
    const response=await fetch('/api/account/'+path,{
      method:verb,
      headers:body?{'Content-Type':'application/json'}:undefined,
      body:body?JSON.stringify(body):undefined,
    });
    const data=response.status===204?{}:await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'Could not complete the request.');
    return data;
  }

  async function submit(event){
    event.preventDefault();
    if(busy)return;
    const values=Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try{
      if(flow==='recovery'){
        if(step==='start'){
          setToken((await request('recovery/start',{email:values.email})).token);
          setStep('code');
        }else if(step==='code'){
          setToken((await request('recovery/verify',{token,code:values.code})).token);
          setStep('password');
        }else{
          if(values.password!==values.confirmPassword)throw Error('Passwords do not match.');
          await request('recovery/finish',{token,password:values.password});
          setStep('done');
        }
      }else if(flow==='email'){
        if(step==='start'){
          setToken((await request('email/start',{})).token);
          setStep('code');
        }else if(step==='code'){
          setToken((await request('email/verify-old',{token,code:values.code})).token);
          setStep('new-email');
        }else if(step==='new-email'){
          setToken((await request('email/send-new',{token,email:values.email})).token);
          setStep('new-code');
        }else{
          const data=await request('email/finish',{token,code:values.code});
          onUser(data.user);
          setStep('done');
        }
      }else if(step==='scheduled'){
        await request('deletion',undefined,'DELETE');
        setSchedule(null);
        setStep('start');
      }else if(step==='start'&&method==='code'){
        setToken((await request('deletion/code',{})).token);
        setStep('code');
      }else{
        const data=await request('deletion',{method,token,code:method==='code'?values.code:values.secondFactor,password:values.password});
        setSchedule(data);
        setStep('scheduled');
      }
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }

  const isCode=step==='code'||step==='new-code';
  const hasPassword=step==='password'||flow==='deletion'&&step==='start'&&method!=='code';
  const hasEmail=step==='new-email'||flow==='recovery'&&step==='start';
  const action=step==='scheduled'?'Cancel deletion':flow==='deletion'
    ? step==='start'&&method==='code'?'Send code':'Schedule deletion'
    : step==='password'?'Reset password':step==='new-code'?'Change email':isCode?'Verify code':'Send code';

  return <dialog ref={dialog} className="data-request-dialog account-verification-dialog" aria-labelledby="account-verification-title"
    onCancel={event=>{event.preventDefault();if(!busy)onClose()}}
    onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation()}}>
    <form onSubmit={submit}>
      <header>
        <h2 id="account-verification-title">{step==='ownership-blocked'?'Cannot delete account':titles[flow]}</h2>
        <button type="button" className="data-request-close" onClick={onClose} disabled={busy} aria-label="Close"><X size={22}/></button>
      </header>
      {step==='loading'&&<p>Checking deletion status…</p>}
      {step==='ownership-blocked'&&<>
        <p>You cannot delete your account while you own servers. Transfer ownership of the following servers first:</p>
        <ul className="deletion-owned-servers">{schedule.ownedServers.map(server=><li key={server.id}><span className="deletion-server-icon">{server.iconUrl?<img src={server.iconUrl} alt=""/>:server.name.slice(0,2).toUpperCase()}</span><b>{server.name}</b></li>)}</ul>
        <p>To transfer ownership, open Server settings → Overview and use the transfer ownership option.</p>
      </>}
      {step==='done'&&<p role="status">{flow==='email'?'Your email address has been updated.':'Your password has been reset. You can sign in with your new password.'}</p>}
      {step==='scheduled'&&<p role="status">Your account is scheduled for deletion on <b>{new Date(schedule.dueAt).toLocaleString()}</b>. {schedule.blocked||'You can cancel the request before it completes.'}</p>}
      {flow==='deletion'&&step==='start'&&<>
        <p>Choose how to schedule permanent account deletion. Shared messages may remain under Deleted User.</p>
        <fieldset aria-label="Deletion method">
          {deletionMethods.map(([id,label,description])=><label key={id}>
            <input type="radio" name="method" checked={method===id} onChange={()=>setMethod(id)} disabled={busy}/>
            <span><b>{label}</b><small>{description}</small></span>
          </label>)}
        </fieldset>
      </>}
      {flow==='email'&&step==='start'&&<p>First verify your current email address, <b>{email}</b>. Then you’ll verify the new address.</p>}
      {hasEmail&&<label className="account-verification-field" key={step}>{step==='new-email'?'New email address':'Email address'}
        <input name="email" type="email" autoComplete="email" maxLength={254} required/>
      </label>}
      {isCode&&<label className="account-verification-field" key={step}>
        {flow==='recovery'?'If the address has an account, we sent a code.':step==='new-code'?'Enter the code sent to your new email address.':'Enter the code sent to your current email address.'}
        {/* Password-reset codes are eight letters and digits (XXXX-XXXX); the signed-in flows keep six digits. */}
        {flow==='recovery'
          ?<input name="code" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} pattern="[A-Za-z0-9 \-]{8,12}" maxLength={12} required/>
          :<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/>}
      </label>}
      {hasPassword&&<label className="account-verification-field" key={step}>{step==='password'?'New password':'Current password'}
        <input name="password" type="password" autoComplete={step==='password'?'new-password':'current-password'} minLength={step==='password'?8:undefined} required/>
      </label>}
      {twoFactor&&flow==='deletion'&&step==='start'&&method!=='code'&&<label className="account-verification-field">Authentication or backup code
        <input name="secondFactor" autoComplete="one-time-code" maxLength={12} required/>
      </label>}
      {step==='password'&&<label className="account-verification-field">Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required/>
      </label>}
      {error&&<p className="account-verification-error" role="alert">{error}</p>}
      <footer>
        <button type="button" onClick={onClose} disabled={busy}>{['done','scheduled','ownership-blocked'].includes(step)?'Close':'Cancel'}</button>
        {(isCode||step==='new-email'||step==='password')&&<button type="button" disabled={busy} onClick={()=>{setToken('');setError('');setStep('start')}}>Start again</button>}
        {!['loading','unavailable','done','ownership-blocked'].includes(step)&&<button type="submit" disabled={busy}>{busy?'Working…':action}</button>}
      </footer>
    </form>
  </dialog>;
}
