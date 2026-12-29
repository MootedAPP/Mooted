import React from 'react';
import { Check, Copy, ExternalLink, Globe2, X } from 'lucide-react';
import {TwitchIcon} from './rich-presence.jsx';
import './github-connections.css';

const endpoint = '/api/connections/github';
const results = {
  linked: 'GitHub account connected.',
  stats: 'Your GitHub stats are ready. Open your profile to see them in a widget.',
  cancelled: 'GitHub authorisation was cancelled.',
  expired: 'This connection request expired. Please try again.',
  'in-use': 'This GitHub account is already linked to another Mooted account.',
  limit: 'You can connect up to two GitHub accounts.',
  failed: 'GitHub could not be connected. Please try again.',
  'twitch-linked': 'Twitch account connected.',
  'twitch-cancelled': 'Twitch authorisation was cancelled.',
  'twitch-expired': 'This connection request expired. Please try again.',
  'twitch-in-use': 'This Twitch account is already linked to another Mooted account.',
  'twitch-failed': 'Twitch could not be connected. Please try again.',
};

export function useGitHubConnectionResult() {
  const [result] = React.useState(() => {
    const value = new URLSearchParams(location.search).get('githubConnection');
    return Object.hasOwn(results, value) ? value : null;
  });
  React.useEffect(() => {
    if (!result) return;
    const url = new URL(location.href);
    url.searchParams.delete('githubConnection');
    history.replaceState(history.state, '', url);
  }, [result]);
  return result;
}

async function request(method = 'GET', body, signal, id) {
  const response = await fetch(endpoint + (method === 'POST' ? '/start' : id ? '/' + encodeURIComponent(id) : ''), {
    method, signal, headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'GitHub connection request failed.');
  return data;
}

export function GitHubIcon() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.63 0c2.15-1.46 3.1-1.15 3.1-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.77 1.03.77 2.08v3.11c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z" />
  </svg>;
}

const plural = (value, one, many) => `${value.toLocaleString('en-GB')} ${value === 1 ? one : many}`;

function GitHubProfileLink({ connection }) {
  const { stats } = connection;
  return <a className={`github-connection-link${stats ? ' has-stats' : ''}`} href={`https://github.com/${encodeURIComponent(connection.login)}`}
    target="_blank" rel="noopener noreferrer" data-github-connection>
    {stats ? <>
      <span className="connection-stats-icon"><GitHubIcon /></span>
      <span className="connection-stats-copy">
        <span className="connection-stats-name"><strong>{connection.login}</strong><ExternalLink className="github-connection-external" aria-hidden="true" /></span>
        <small>Member since {new Date(stats.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</small>
        <small className="connection-stats-counts"><span>{plural(stats.repos, 'Repository', 'Repositories')}</span><span>{plural(stats.followers, 'Follower', 'Followers')}</span></small>
      </span>
    </> : <>
      <GitHubIcon />
      <strong>{connection.login}</strong>
      <ExternalLink className="github-connection-external" aria-hidden="true" />
    </>}
  </a>;
}

function WebsiteLink({ domain }) {
  return <a className="github-connection-link" href={`https://${domain}/`} target="_blank" rel="noopener noreferrer">
    <Globe2 aria-hidden="true" /><strong>{domain}</strong>
    <ExternalLink className="github-connection-external" aria-hidden="true" />
  </a>;
}

export function ProfileGitHubConnection({ connection = [], website = [], twitch = null }) {
  if (!connection?.length && !website?.length && !twitch) return null;
  return <section className="profile-github-connection">
    <b>Connections</b>
    <div className="profile-connection-links">
      {connection?.map(item => <GitHubProfileLink key={item.login} connection={item} />)}
      {twitch && <a className="github-connection-link" href={`https://www.twitch.tv/${encodeURIComponent(twitch.login)}`} target="_blank" rel="noopener noreferrer">
        <TwitchIcon /><strong>{twitch.name}</strong><ExternalLink className="github-connection-external" aria-hidden="true" />
      </a>}
      {website?.map(item => <WebsiteLink key={item.domain} domain={item.domain} />)}
    </div>
  </section>;
}

function ConnectionProvider({ label, action, disabled, onClick, children }) {
  return <span className="connection-provider">
    <button type="button" className="github-provider-button" aria-label={action}
      disabled={disabled} onClick={onClick}>{children}</button>
    <span className="connection-provider-tooltip" aria-hidden="true">{label}</span>
  </span>;
}

function WebsiteProviderIcon() {
  return <svg className="website-provider-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path d="M12 3.3a8.7 8.7 0 0 0 0 17.4c-3.5-4.5-3.5-12.9 0-17.4Z" fill="var(--website-icon-cutout, #fff)" />
    <path d="M12 3.3c4.7 4.5 4.7 12.9 0 17.4M12 12h8.7" fill="none"
      stroke="var(--website-icon-cutout, #fff)" strokeWidth="1.45" />
    <path d="M3.3 12h8.7" stroke="currentColor" strokeWidth="1.45" />
  </svg>;
}

function DnsRecordField({ label, value }) {
  const id = React.useId();
  const input = React.useRef(null);
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      input.current?.focus();
      input.current?.select();
    }
  }
  return <div className="website-dns-field">
    <label htmlFor={id}>{label}</label>
    <div className="website-dns-value">
      <input id={id} ref={input} readOnly value={value} onFocus={event => event.target.select()} />
      <button type="button" aria-label={`Copy ${label.toLowerCase()}`} title={copied ? 'Copied' : `Copy ${label.toLowerCase()}`}
        onClick={copy}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</button>
    </div>
    {copied && <span className="website-dns-copied" role="status">Copied</span>}
  </div>;
}

function ConnectionCard({ name, provider, icon, url, visible, busy, expired, onToggle, onDisconnect, onRenew, children }) {
  return <article className="github-connection-card">
    <header>
      <span className="connection-card-icon">{icon}</span>
      <div className="connection-card-identity">
        {url ? <a href={url} data-private="" target="_blank" rel="noopener noreferrer" data-github-connection={provider === 'GitHub' ? '' : undefined}>{name}</a> : <strong>{name}</strong>}
        <small>{provider}{expired && ' · Verification expired'}</small>
      </div>
      <button type="button" className="connection-card-disconnect" disabled={busy}
        title="Disconnect" aria-label={`Disconnect ${name}`} onClick={onDisconnect}><X aria-hidden="true" /></button>
    </header>
    <div className="connection-card-display">
      {expired ? <button type="button" disabled={busy} onClick={onRenew}>Verify again</button> : <>
        <span>Display on profile</span>
        <button type="button" className="connection-card-switch" role="switch" aria-checked={visible}
          aria-label={`Display ${name} on profile`} disabled={busy} onClick={() => onToggle(!visible)} />
      </>}
    </div>
    {children}
  </article>;
}

function WebsiteConnections({ githubButton, githubCards }) {
  const [data, setData] = React.useState(null);
  const [domain, setDomain] = React.useState('');
  const [showChallenge, setShowChallenge] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const dialog = React.useRef(null);
  const connections = data?.connections || [];
  const challenge = showChallenge ? data?.challenge : null;

  async function requestWebsite(path = '', method = 'GET', body, signal) {
    const res = await fetch('/api/connections/website' + path, {
      method, signal, headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || 'Website connection request failed.');
    return payload;
  }

  React.useEffect(() => {
    const controller = new AbortController();
    requestWebsite('', 'GET', undefined, controller.signal).then(setData)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, []);

  async function update(path, method, body) {
    setBusy(true);
    setError('');
    try {
      setData(await requestWebsite(path, method, body));
      if (path === '/start') setShowChallenge(true);
      if (path === '/verify') dialog.current?.close();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function open(renewDomain) {
    setDomain(renewDomain || data?.challenge?.domain || '');
    setShowChallenge(Boolean(data?.challenge && (!renewDomain || renewDomain === data.challenge.domain)));
    setError('');
    dialog.current.showModal();
  }

  function close() {
    setError('');
    dialog.current.close();
  }

  return <div className="website-connections-settings">
    <div className="connection-provider-row">
      {githubButton}
      <ConnectionProvider label="Website" action="Connect website" disabled={!data || busy || connections.length >= data.limit} onClick={() => open()}>
        <WebsiteProviderIcon />
      </ConnectionProvider>
    </div>
    {githubCards}
    {connections.map(connection => {
      const path = '/' + encodeURIComponent(connection.domain);
      const expired = connection.expires <= Date.now();
      return <ConnectionCard key={connection.domain} name={connection.domain} provider="Website"
        icon={<Globe2 aria-hidden="true" />} url={expired ? null : `https://${connection.domain}/`}
        visible={connection.visible} busy={busy} expired={expired} onRenew={() => open(connection.domain)}
        onToggle={visible => update(path, 'PATCH', { visible })} onDisconnect={() => update(path, 'DELETE')} />;
    })}
    {error && !dialog.current?.open && <p role="alert">{error}</p>}
    <dialog ref={dialog} className="website-verification-dialog" aria-labelledby="website-verification-title"
      onCancel={() => setError('')}>
      <header>
        <div>
          <h3 id="website-verification-title">{challenge ? 'Verify your website' : 'Connect a website'}</h3>
          <small>Step {challenge ? 2 : 1} of 2</small>
        </div>
        <button type="button" className="website-dialog-close" aria-label="Close" onClick={close}><X aria-hidden="true" /></button>
      </header>
      <form onSubmit={event => {
        event.preventDefault();
        if (!busy) update(challenge ? '/verify' : '/start', 'POST', challenge ? undefined : { domain });
      }}>
        {challenge ? <div key={challenge.value} className="website-dialog-step">
          <p>Add this TXT record at your DNS provider, then select Verify. Verification lasts 90 days.</p>
          <section className="website-dns-record" aria-label="DNS TXT record">
            <h4>DNS TXT record</h4>
            <DnsRecordField label="Host" value={challenge.host} />
            <DnsRecordField label="Value" value={challenge.value} />
          </section>
        </div> : <div key="domain" className="website-dialog-step">
          <p>Enter the domain you want to link to your Mooted profile.</p>
          <label>Domain<input type="text" autoFocus required maxLength={253} placeholder="example.com"
            autoCapitalize="none" autoCorrect="off" spellCheck={false}
            value={domain} onChange={event => setDomain(event.target.value)} /></label>
        </div>}
        {error && <div className="website-dialog-error" role="alert">
          <strong>{challenge ? 'Verification unsuccessful' : 'Could not continue'}</strong>
          <p>{error}</p>
        </div>}
        <div className="website-dialog-actions">
          <button type="button" className="website-dialog-back" disabled={busy} onClick={challenge ? () => { setShowChallenge(false); setError(''); } : close}>
            {challenge ? 'Back' : 'Cancel'}
          </button>
          <button type="submit" className="website-dialog-submit" disabled={busy || (!challenge && !domain.trim())}>
            {busy ? (challenge ? 'Verifying…' : 'Preparing…') : (challenge ? 'Verify' : 'Continue')}
          </button>
        </div>
      </form>
    </dialog>
  </div>;
}

function useTwitchConnection() {
  const [data, setData] = React.useState(null), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  async function send(method, body, path = '') {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/connections/twitch' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      const next = await response.json();
      if (!response.ok) throw Error(next.error || 'Twitch connection request failed.');
      if (next.url) { location.assign(next.url); return; }
      setData(next);
    } catch (error) { setError(error.message); }
    setBusy(false);
  }
  React.useEffect(() => { void send('GET'); }, []);
  return { data, busy, error, send };
}

export function GitHubConnectionsSettings({ result }) {
  const twitch = useTwitchConnection(), channel = twitch.data?.connection;
  const [data, setData] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState(results[result] || '');

  React.useEffect(() => {
    const controller = new AbortController();
    request('GET', undefined, controller.signal).then(setData)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, []);

  async function change(method, body, id) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const next = await request(method, body, undefined, id);
      if (method === 'POST') {
        location.assign(next.url);
        return;
      }
      setData(next);
      if (method === 'DELETE') setNotice('GitHub account disconnected.');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="github-connections-settings">
    <h2>Connections</h2>
    <p>Connect GitHub, Twitch or a website to show it on your Mooted profile.</p>
    <WebsiteConnections githubButton={<>
      <ConnectionProvider label="GitHub" action="Connect GitHub" disabled={busy || !data?.enabled || data.connections.length >= data.limit}
        onClick={() => change('POST')}><GitHubIcon /></ConnectionProvider>
      {twitch.data?.enabled && <ConnectionProvider label="Twitch" action="Connect Twitch" disabled={twitch.busy || Boolean(channel)}
        onClick={() => twitch.send('POST', {}, '/start')}><TwitchIcon /></ConnectionProvider>}
    </>} githubCards={<>{data?.connections?.map(connection => <ConnectionCard key={connection.id}
      name={connection.login} provider="GitHub" icon={<GitHubIcon />}
      url={`https://github.com/${encodeURIComponent(connection.login)}`} visible={connection.visible} busy={busy}
      onToggle={visible => change('PATCH', { visible }, connection.id)}
      onDisconnect={() => change('DELETE', undefined, connection.id)} />)}
      {channel && <ConnectionCard name={channel.name} provider={channel.live ? 'Twitch · Live now' : 'Twitch'} icon={<TwitchIcon />}
        url={`https://www.twitch.tv/${encodeURIComponent(channel.login)}`} visible={channel.visible} busy={twitch.busy}
        onToggle={visible => twitch.send('PATCH', { visible })} onDisconnect={() => twitch.send('DELETE')}>
        <div className="connection-card-display">
          <span>Show when I’m live</span>
          <button type="button" className="connection-card-switch" role="switch" aria-checked={channel.shareLive}
            aria-label="Show when I’m live" disabled={twitch.busy} onClick={() => twitch.send('PATCH', { shareLive: !channel.shareLive })} />
        </div>
      </ConnectionCard>}</>} />
    {notice && <p role="status">{notice}</p>}
    {(error || twitch.error) && <p role="alert">{error || twitch.error}</p>}
    {!data && !error && <p role="status">Loading connections…</p>}
    {data && !data.enabled && <p>GitHub linking is unavailable on this server.</p>}
  </section>;
}
