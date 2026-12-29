import React from 'react';
import {X} from 'lucide-react';
import './data-request.css';
import './account-verification-dialog.css';

const options = [
  ['account', 'Account', 'Your username, profile, email address, and account dates.'],
  ['settings', 'Settings', 'Your saved app and privacy preferences.'],
  ['messages', 'Messages', 'Messages you wrote and their available attachments.'],
];

export function DataRequest({onClose,twoFactor=false}){
  const dialog = React.useRef(null);
  const [selected,setSelected] = React.useState(['account','settings']);
  const [busy,setBusy] = React.useState(false);
  const [error,setError] = React.useState('');

  React.useEffect(()=>{
    // showModal() focuses the dialog, which scrolls the settings page it sits in; keep that page where it was.
    const page=dialog.current.closest('.community-sidebar-scroll'),top=page?.scrollTop;
    dialog.current.showModal();
    if(page)page.scrollTop=top;
  },[]);

  // The export needs the password again (and a second factor when enabled), so it is requested with POST and the
  // PDF is saved from memory instead of through a plain download link.
  async function download(event){
    event.preventDefault();
    if (!selected.length || busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/me/data.pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({include:selected.join(','),password:values.password,code:values.code})});
      if (!response.ok) throw Error((await response.json().catch(()=>({}))).error || 'Could not complete the request.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'mooted-account-data.pdf';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      onClose();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="data-request-dialog account-verification-dialog" aria-labelledby="data-request-title" onCancel={event=>{event.preventDefault();onClose()}} onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation()}} onClick={event=>{if(event.target===event.currentTarget)onClose()}}>
    <form onSubmit={download}>
      <header>
        <h2 id="data-request-title">Submit Data Request</h2>
        <button type="button" className="data-request-close" onClick={onClose} aria-label="Close"><X size={22}/></button>
      </header>
      <p>Choose what to include in your PDF. Your download starts once you submit the request.</p>
      <fieldset aria-label="Data categories">
        {options.map(([id,label,description])=><label key={id}>
          <input type="checkbox" checked={selected.includes(id)} onChange={event=>setSelected(event.target.checked?[...selected,id]:selected.filter(item=>item!==id))}/>
          <span><b>{label}</b><small>{description}</small></span>
        </label>)}
      </fieldset>
      <label className="account-verification-field">Current password
        <input name="password" type="password" autoComplete="current-password" required/>
      </label>
      {twoFactor&&<label className="account-verification-field">Authentication or backup code
        <input name="code" autoComplete="one-time-code" maxLength={12} required/>
      </label>}
      {error&&<p className="account-verification-error" role="alert">{error}</p>}
      <footer>
        <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" disabled={!selected.length||busy}>{busy?'Working…':'Download PDF'}</button>
      </footer>
    </form>
  </dialog>;
}
