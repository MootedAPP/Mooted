// Staff dashboard › Apps: upload a Windows or Linux build (its dist folder after `npm run dist`) and publish it as the
// update feed for installed apps and the /download page. Server side: src/desktop-releases-api.js.
import React from 'react';
import {Upload, CheckCircle, Circle, Download, Monitor, Terminal, Smartphone} from 'lucide-react';
import {StaffAndroidReleases} from './staff-android-releases.jsx';
import './staff-desktop-releases.css';

const CHUNK_BYTES = 8 * 1024 * 1024;
const PLATFORMS = {
  windows: {
    label: 'Windows', source: 'From the Windows app’s dist folder after npm run dist', Icon: Monitor, api: '/api/staff/desktop-releases', feed: 'latest.yml', main: 'exe', download: '/desktop/download',
    pattern: /^Mooted-Setup-\d+\.\d+\.\d+\.exe$/, accept: '.exe,.msi,.yml,.blockmap',
    files: [['Installer', 'exe', true], ['Blockmap', 'exe.blockmap', true], ['MSI installer', 'msi', false]],
    links: [['Installer (.exe)', 'exe', ''], ['MSI', 'msi', '?format=msi']],
  },
  linux: {
    label: 'Linux', source: 'From the unzipped Mooted-Linux download of a GitHub build', Icon: Terminal, api: '/api/staff/desktop-releases/linux', feed: 'latest-linux.yml', main: 'AppImage', download: '/desktop/download',
    pattern: /^Mooted-Linux-\d+\.\d+\.\d+\.AppImage$/, accept: '.AppImage,.deb,.yml',
    files: [['AppImage (any Linux)', 'AppImage', true], ['Debian, Ubuntu and Mint', 'deb', true]],
    links: [['AppImage', 'AppImage', '?platform=linux'], ['.deb', 'deb', '?platform=linux&format=deb']],
  },
};

const TABS = {...PLATFORMS, android: {label: 'Android', Icon: Smartphone}};

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error || 'Request failed.'); error.status = response.status; throw error; }
  return data;
}

const sizeLabel = bytes => bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
const readVersion = text => (String(text).match(/^version:\s*['"]?(\d+\.\d+\.\d+)/m) || [])[1] || '';
const readPath = text => (String(text).match(/^path:\s*['"]?([^'"\r\n]+?)['"]?\s*$/m) || [])[1] || '';

export function StaffDesktopReleases() {
  const [platform, setPlatform] = React.useState('windows');
  const [busy, setBusy] = React.useState(false);
  return <div className="staff-desktop-platforms">
    <div className="desktop-release-tabs" role="tablist" aria-label="Platform">{Object.entries(TABS).map(([id, {label, Icon}]) =>
      <button key={id} type="button" role="tab" id={'desktop-release-tab-' + id} aria-selected={platform === id} aria-controls="desktop-release-panel" disabled={busy && platform !== id} title={busy && platform !== id ? 'Wait for the upload to finish' : undefined} onClick={() => setPlatform(id)}><Icon aria-hidden="true"/>{label}</button>)}</div>
    <div role="tabpanel" id="desktop-release-panel" aria-labelledby={'desktop-release-tab-' + platform}>{platform === 'android' ? <StaffAndroidReleases onBusy={setBusy}/> : <PlatformReleases key={platform} platform={platform} onBusy={setBusy}/>}</div>
  </div>;
}

function PlatformReleases({platform, onBusy}) {
  const config = PLATFORMS[platform], {Icon} = config;
  const [live, setLive] = React.useState(null);
  const [error, setError] = React.useState('');
  const [picked, setPicked] = React.useState(null); // {version, base, files: {<ext>: File, feed}}
  const [progress, setProgress] = React.useState(null); // {label, done, total}
  const [message, setMessage] = React.useState('');
  const [dragging, setDragging] = React.useState(false);
  const busy = Boolean(progress);
  React.useEffect(() => { onBusy(busy); return () => onBusy(false); }, [busy, onBusy]);

  const load = React.useCallback(() => request(config.api).then(data => { setLive(data); setError(''); }).catch(e => setError(e.message)), [config]);
  React.useEffect(() => { load(); }, [load]);

  const choose = async fileList => {
    setMessage(''); setError('');
    const files = [...fileList];
    const feedFile = files.find(file => file.name === config.feed);
    if (!feedFile) { setPicked(null); setError(`Include ${config.feed} from the same build.`); return; }
    const text = await feedFile.text();
    const version = readVersion(text), main = readPath(text);
    if (!version || !config.pattern.test(main)) { setPicked(null); setError(`That ${config.feed} does not describe a Mooted ${config.label} installer.`); return; }
    const base = main.slice(0, -config.main.length);
    const byName = name => files.find(file => file.name === name) || null;
    setPicked({version, base, files: {...Object.fromEntries(config.files.map(([, ext]) => [ext, byName(base + ext)])), feed: feedFile}});
  };

  const uploadFile = async (file, onProgress) => {
    for (let offset = 0; offset < file.size; offset += CHUNK_BYTES) {
      const chunk = file.slice(offset, Math.min(file.size, offset + CHUNK_BYTES));
      let attempt = 0;
      for (;;) {
        try {
          await request(`${config.api}/staging/${encodeURIComponent(file.name)}?offset=${offset}`, {method: 'PUT', headers: {'Content-Type': 'application/octet-stream'}, body: chunk});
          break;
        } catch (e) {
          if (++attempt >= 3 || (e.status && e.status < 500 && e.status !== 409)) throw e;
          await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
        }
      }
      onProgress(Math.min(file.size, offset + CHUNK_BYTES));
    }
  };

  const complete = Boolean(picked) && config.files.every(([, ext, required]) => !required || picked.files[ext]);
  const publish = async () => {
    if (!complete) return;
    setError(''); setMessage('');
    // The feed goes last, so the server only ever holds a complete set before publishing.
    const queue = [...config.files.map(([, ext]) => picked.files[ext]), picked.files.feed].filter(Boolean);
    const total = queue.reduce((sum, file) => sum + file.size, 0);
    let done = 0;
    try {
      setProgress({label: 'Preparing…', done: 0, total});
      await request(config.api + '/staging', {method: 'DELETE'});
      for (const file of queue) {
        const before = done;
        await uploadFile(file, sent => { done = before + sent; setProgress({label: `Uploading ${file.name}`, done, total}); });
      }
      setProgress({label: 'Checking and publishing…', done: total, total});
      const result = await request(config.api + '/publish', {method: 'POST'});
      setLive(result);
      setPicked(null);
      setMessage(`Version ${result.published} is live. Installed apps pick it up within 4 hours (or on their next start), and the download page links to it now.`);
    } catch (e) {
      setError(e.message || 'Upload failed.');
    } finally {
      setProgress(null);
    }
  };

  const current = live?.current;
  const checklist = picked && [
    ...config.files.map(([label, ext, required]) => [label, picked.base + ext, picked.files[ext], required]),
    ['Update feed', config.feed, picked.files.feed, true],
  ];
  const ready = complete && !busy;
  const older = picked && current && picked.version.split('.').map(Number).reduce((diff, part, i) => diff || part - current.version.split('.').map(Number)[i], 0) < 0;

  return <section className="staff-desktop-releases">
    <h2><Icon aria-hidden="true"/>{config.label} app</h2>
    <p>Publish a new build of Mooted for {config.label}. Installed apps update themselves from it, and <a href="/download" target="_blank" rel="noreferrer">mooted.app/download</a> links to it straight away.</p>

    <div className="desktop-release-live">
      <div>
        <small>Live version</small>
        <b>{current ? current.version : live ? 'None published yet' : 'Loading…'}</b>
        {current?.releaseDate && <span>Built {new Date(current.releaseDate).toLocaleString()}</span>}
      </div>
      {current && <div className="desktop-release-links">
        {config.links.filter(([, ext]) => live.files.some(file => file.name === current.path.slice(0, -config.main.length) + ext)).map(([label, ext, query]) => <a key={ext} href={config.download + query}><Download aria-hidden="true"/>{label}</a>)}
      </div>}
    </div>

    <label className={'desktop-release-drop' + (dragging ? ' dragging' : '') + (busy ? ' disabled' : '')}
      onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => { event.preventDefault(); setDragging(false); if (!busy) choose(event.dataTransfer.files); }}>
      <Upload aria-hidden="true"/>
      <b>Drop the release files here, or click to choose them</b>
      <span>{config.source}: {config.files.map(([, ext]) => <React.Fragment key={ext}><code>.{ext}</code>, </React.Fragment>)}and <code>{config.feed}</code>.</span>
      <input type="file" multiple accept={config.accept} disabled={busy} onChange={event => { choose(event.target.files); event.target.value = ''; }}/>
    </label>

    {picked && <div className="desktop-release-picked">
      <h3>Version {picked.version}{current && ` (live: ${current.version})`}</h3>
      <ul>{checklist.map(([label, name, file, required]) => <li key={name} className={file ? 'ok' : required ? 'missing' : 'optional'}>
        {file ? <CheckCircle aria-hidden="true"/> : <Circle aria-hidden="true"/>}
        <span><b>{label}</b> {name}</span>
        <small>{file ? sizeLabel(file.size) : required ? 'Missing' : 'Optional, not included'}</small>
      </li>)}</ul>
      {older && <p role="alert">This is older than the live version; installed apps would ignore it. Bump the version and build again.</p>}
      <button type="button" className="desktop-release-publish" disabled={!ready || older} onClick={publish}>Upload and publish {picked.version}</button>
    </div>}

    {progress && <div className="desktop-release-progress" role="status">
      <span>{progress.label}</span>
      <progress max={progress.total || 1} value={progress.done}/>
      <small>{sizeLabel(progress.done)} of {sizeLabel(progress.total)}. Keep this page open.</small>
    </div>}
    {message && <p className="desktop-release-message" role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}

    {live?.files?.length > 0 && <details className="desktop-release-files">
      <summary>Files on the server ({live.files.length})</summary>
      <table><tbody>{live.files.map(file => <tr key={file.name}><td>{file.name}</td><td>{sizeLabel(file.size)}</td><td>{new Date(file.modified).toLocaleString()}</td></tr>)}</tbody></table>
      <p>The live and the previous version are kept; older installers are removed when you publish.</p>
    </details>}
  </section>;
}
