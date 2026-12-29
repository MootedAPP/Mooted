// Security settings rows for passkeys and 2FA backup codes, plus the one-time backup code dialog.
import React from 'react';
import {createPortal} from 'react-dom';
import {X, Copy, Download, KeyRound, Pencil, Trash2} from 'lucide-react';
import {createPasskey, passkeysSupported, removePasskey, renamePasskey} from './passkey-client.js';
import './account-security.css';

const toast = (title, message, tone = 'success') => window.dispatchEvent(new CustomEvent('mooted-toast', {detail: {title, message, tone}}));

// Escape closes only the dialog, not the whole settings overlay behind it.
function useDialogEscape(onClose) {
  React.useEffect(() => {
    const key = event => { if (event.key !== 'Escape') return; event.stopPropagation(); onClose(); };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);
}

function SecurityDialog({title, description, onClose, onSubmit, children, footer}) {
  useDialogEscape(onClose);
  const Body = onSubmit ? 'form' : 'div';
  return createPortal(<div className="settings-popout-layer"><div className="username-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <Body className="security-modal backup-codes-modal" role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit}>
      <header><div><h2>{title}</h2><p>{description}</p></div><button type="button" aria-label="Close" onClick={onClose}><X/></button></header>
      {children}
      <footer>{footer}</footer>
    </Body>
  </div></div>, document.body);
}

export function BackupCodesDialog({codes, onClose}) {
  const text = codes.join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast('Backup codes copied'); }
    catch { toast('Could not copy backup codes', 'Select the codes and copy them manually.', 'warning'); }
  };
  const download = () => {
    const blob = new Blob([`Mooted two-factor backup codes\nEach code can be used once.\n\n${text}\n`], {type: 'text/plain'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'mooted-backup-codes.txt'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <SecurityDialog title="Save your backup codes" description="Use a backup code to sign in if you lose access to your authenticator app. Each code works once. These codes will not be shown again." onClose={onClose}
    footer={<><button type="button" onClick={copy}><Copy/>Copy</button><button type="button" onClick={download}><Download/>Download</button><button type="button" onClick={onClose}>I saved my codes</button></>}>
    <ol className="backup-code-list">{codes.map(code => <li key={code}><code>{code}</code></li>)}</ol>
  </SecurityDialog>;
}

function RegenerateDialog({onClose, onCodes}) {
  const [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false);
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (!values.password && !values.code) return setError('Enter your current password or an authentication code.');
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/account/2fa/backup-codes', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(values.password ? {password: values.password} : {code: values.code})});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(data.error || 'Could not generate new backup codes.');
      onCodes(data.backupCodes);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return <SecurityDialog title="Generate new backup codes" description="Your old backup codes will stop working. Confirm with your current password or a code from your authenticator app." onClose={onClose} onSubmit={submit}
    footer={<><button type="button" onClick={onClose}>Cancel</button><button disabled={busy}>{busy ? 'Generating…' : 'Generate new codes'}</button></>}>
    <label>Current password<input name="password" type="password" autoComplete="current-password" autoFocus/></label>
    <label>Or authentication code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" placeholder="000000" autoComplete="one-time-code"/></label>
    {error && <div className="username-error" role="alert">{error}</div>}
  </SecurityDialog>;
}

// Always mounted in the Security section so it can show codes returned when 2FA is first enabled.
export function BackupCodesSetting({user}) {
  const [status, setStatus] = React.useState(null), [codes, setCodes] = React.useState(null), [regenerate, setRegenerate] = React.useState(false);
  const load = React.useCallback(async () => {
    const response = await fetch('/api/account/2fa/backup-codes').catch(() => null);
    if (response?.ok) setStatus(await response.json());
  }, []);
  React.useEffect(() => { if (user.twoFactorEnabled) load(); else setStatus(null); }, [user.twoFactorEnabled, load]);
  React.useEffect(() => {
    const show = event => { if (Array.isArray(event.detail?.codes)) { setCodes(event.detail.codes); load(); } };
    window.addEventListener('mooted-backup-codes', show);
    return () => window.removeEventListener('mooted-backup-codes', show);
  }, [load]);
  const closeCodes = React.useCallback(() => setCodes(null), []), closeRegenerate = React.useCallback(() => setRegenerate(false), []);
  const remaining = status?.remaining ?? null, total = status?.total ?? 10;
  return <>
    {user.twoFactorEnabled && <div className="setting-action setting-backup-codes">
      <span><b>Backup codes</b><small>{remaining === null ? 'Single-use codes for signing in without your authenticator app.' : remaining === 0 ? 'You have no backup codes left. Generate a new set now.' : `${remaining} of ${total} single-use codes remaining.`}</small></span>
      <button type="button" onClick={() => setRegenerate(true)}>{remaining === 0 ? 'Generate codes' : 'Regenerate'}</button>
    </div>}
    {regenerate && <RegenerateDialog onClose={closeRegenerate} onCodes={next => { setRegenerate(false); setCodes(next); load(); }}/>}
    {codes && <BackupCodesDialog codes={codes} onClose={closeCodes}/>}
  </>;
}

const dialogs = {
  add: {title: 'Add a passkey', text: 'Confirm it’s you first. Your device will then ask for your fingerprint, face or PIN to save the passkey.', action: 'Continue', busy: 'Waiting for your device…'},
  rename: {title: 'Rename passkey', text: 'Pick a name that helps you recognise the device.', action: 'Save', busy: 'Saving…'},
  remove: {title: 'Remove passkey?', text: 'You won’t be able to sign in with it any more. Remember to delete it from your device as well.', action: 'Remove', busy: 'Removing…'},
};
function PasskeyDialog({kind, passkey, onClose, onDone}) {
  const [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false), copy = dialogs[kind];
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try { onDone(kind, await (kind === 'add' ? createPasskey(values) : kind === 'rename' ? renamePasskey(passkey.id, values.name) : removePasskey(passkey.id, values.password))); }
    catch (reason) { setError(reason.message); setBusy(false); }
  };
  return <SecurityDialog title={copy.title} description={copy.text} onClose={onClose} onSubmit={submit}
    footer={<><button type="button" onClick={onClose}>Cancel</button><button className={kind === 'remove' ? 'danger-button' : undefined} disabled={busy}>{busy ? copy.busy : copy.action}</button></>}>
    {kind === 'rename'
      ? <label>Name<input name="name" defaultValue={passkey.name} maxLength="40" required autoFocus autoComplete="off"/></label>
      : <label>Current password<input name="password" type="password" autoComplete="current-password" required autoFocus/></label>}
    {kind === 'add' && <label>Authentication or backup code<input name="code" maxLength="12" placeholder="000000 or xxxxx-xxxxx" autoComplete="one-time-code" required/></label>}
    {error && <div className="username-error" role="alert">{error}</div>}
  </SecurityDialog>;
}

const passkeyDate = value => new Date(value).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'});
// Adding a passkey needs two-factor authentication; ones already saved can always be renamed or removed.
export function PasskeySetting({user}) {
  const [saved, setSaved] = React.useState({passkeys: [], limit: 10}), [dialog, setDialog] = React.useState(null);
  const locked = !user.twoFactorEnabled, supported = passkeysSupported(), full = saved.passkeys.length >= saved.limit;
  React.useEffect(() => { fetch('/api/account/passkeys').then(async response => { if (response.ok) setSaved(await response.json()); }).catch(() => {}); }, [user.id]);
  const close = React.useCallback(() => setDialog(null), []);
  const done = (kind, next) => { setSaved(next); setDialog(null); toast(kind === 'add' ? 'Passkey added' : kind === 'rename' ? 'Passkey renamed' : 'Passkey removed'); };
  return <>
    <div className={`setting-action setting-passkeys${locked ? ' is-locked' : ''}`}>
      <span><b>Passkeys</b><small>{locked ? 'Turn on two-factor authentication first to add a passkey.' : !supported ? 'This browser doesn’t support passkeys.' : full ? `You’ve reached the limit of ${saved.limit} passkeys.` : 'Sign in with your fingerprint, face or device PIN instead of your password.'}</small></span>
      <button type="button" disabled={locked || !supported || full} title={locked ? 'Turn on two-factor authentication first' : undefined} onClick={() => setDialog({kind: 'add'})}>Add passkey</button>
    </div>
    {saved.passkeys.map(passkey => <div className="setting-action passkey-item" key={passkey.id}>
      <KeyRound aria-hidden="true"/>
      <span><b>{passkey.name}</b><small>Added {passkeyDate(passkey.createdAt)} · {passkey.lastUsedAt ? `Last used ${passkeyDate(passkey.lastUsedAt)}` : 'Not used yet'}</small></span>
      <button type="button" aria-label={`Rename ${passkey.name}`} title="Rename" onClick={() => setDialog({kind: 'rename', passkey})}><Pencil/></button>
      <button type="button" className="passkey-remove" aria-label={`Remove ${passkey.name}`} title="Remove" onClick={() => setDialog({kind: 'remove', passkey})}><Trash2/></button>
    </div>)}
    {dialog && <PasskeyDialog {...dialog} onClose={close} onDone={done}/>}
  </>;
}
