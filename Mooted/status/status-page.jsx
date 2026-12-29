import React from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle2, CircleAlert, Clock3, RefreshCw } from 'lucide-react';
import './status.css';
import footer from '../content/footer.json';

const names = { operational: 'Operational', degraded: 'Degraded performance', outage: 'Service disruption', maintenance: 'Maintenance', unknown: 'No recent data' };
const stages = { investigating: 'Investigating', identified: 'Identified', monitoring: 'Monitoring', resolved: 'Resolved', scheduled: 'Scheduled', maintenance: 'In maintenance' };
const utcDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
const dayDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const dayMs = 86_400_000;

function useStatus() {
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState('');
  const active = React.useRef(null);
  const refresh = React.useCallback(async () => {
    active.current?.abort();
    const request = new AbortController();
    active.current = request;
    try {
      const response = await fetch('/api/status', { signal: request.signal, cache: 'no-store' });
      if (!response.ok) throw Error('Status data is temporarily unavailable.');
      const next = await response.json();
      if (!request.signal.aborted) { setData(next); setError(''); }
    } catch {
      if (!request.signal.aborted) setError('Status data is temporarily unavailable.');
    }
  }, []);
  React.useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 30_000);
    return () => { clearInterval(timer); active.current?.abort(); };
  }, [refresh]);
  return { data, error, refresh };
}

function componentStatus(component, incidents) {
  const affected = incidents.filter(incident => (incident.service === 'all' || incident.service === component.id) && !['resolved', 'scheduled'].includes(incident.stage));
  if (component.status === 'outage' || affected.some(item => item.impact === 'outage')) return 'outage';
  if (component.status === 'degraded' || affected.some(item => item.impact === 'degraded')) return 'degraded';
  if (affected.some(item => item.impact === 'maintenance')) return 'maintenance';
  return component.status;
}

function ServiceHistory({ component, incidents, time }) {
  const reports = new Map(component.history.map(day => [day.day, day]));
  const today = time - time % dayMs;
  const days = Array.from({ length: 90 }, (_, index) => {
    const date = new Date(today - (89 - index) * dayMs);
    return { date, report: reports.get(date.toISOString().slice(0, 10)) };
  });
  const totals = component.history.reduce((sum, day) => ({ passed: sum.passed + day.passed, samples: sum.samples + day.samples }), { passed: 0, samples: 0 });
  const status = componentStatus(component, incidents);
  const describe = ({ date, report }) => dayDate.format(date) + ': ' + (report ? report.passed + ' of ' + report.samples + ' checks counted as uptime' : 'No checks recorded');
  return (
    <article className="ms-service">
      <div className="ms-service-top">
        <div><h3>{component.name}</h3><p>{component.description}</p></div>
        <span className={'ms-pill ' + status}>{names[status]}</span>
      </div>
      <div className="ms-bars" aria-hidden="true">
        {days.map(day => <span key={day.date.toISOString()} title={describe(day)} data-result={!day.report ? 'unknown' : day.report.passed === day.report.samples ? 'operational' : day.report.passed === 0 ? 'outage' : 'degraded'}/>)}
      </div>
      <div className="ms-scale"><span>89 days ago</span><strong>{totals.samples ? (100 * totals.passed / totals.samples).toFixed(2) + '% uptime' : 'Collecting history'}</strong><span>Today</span></div>
      <details className="ms-history"><summary>View recorded daily checks</summary>
        {component.history.length ? <ul>{days.filter(day => day.report).reverse().map(day => <li key={day.date.toISOString()}>{describe(day)}</li>)}</ul> : <p>Daily results will appear after the first check.</p>}
      </details>
    </article>
  );
}

function Incident({ incident }) {
  return (
    <details className="ms-incident" open={!['resolved', 'scheduled'].includes(incident.stage) || undefined}>
      <summary><strong>{incident.title}</strong><span className={'ms-pill ' + (incident.stage === 'resolved' ? 'operational' : incident.stage === 'scheduled' ? 'unknown' : incident.impact)}>{stages[incident.stage]}</span></summary>
      {incident.updates.map((update, index) => (
        <div className="ms-update" key={index}>
          <div><b>{stages[update.stage]}</b><time dateTime={new Date(update.created_at).toISOString()}>{utcDate.format(update.created_at)} UTC</time></div>
          <p>{update.message}</p>
        </div>
      ))}
    </details>
  );
}

export function StatusPage({ Link, homeOrigin = '' }) {
  const { data, error, refresh } = useStatus();
  const states = data?.components.map(component => componentStatus(component, data.incidents)) ?? [];
  const overall = error ? 'unknown' : ['outage', 'degraded', 'maintenance', 'unknown'].find(state => states.includes(state)) || (states.length ? 'operational' : 'unknown');
  const headline = error ? error : !data ? 'Checking service status…' : overall === 'operational' ? 'All monitored services operational' : overall === 'unknown' ? 'Waiting for recent checks' : names[overall];
  const Signal = overall === 'operational' ? CheckCircle2 : overall === 'unknown' ? Clock3 : CircleAlert;
  const ongoing = data?.incidents.filter(incident => incident.stage !== 'resolved') ?? [];
  const resolved = data?.incidents.filter(incident => incident.stage === 'resolved') ?? [];
  return (
    <div className="mooted-status">
      <header className="ms-nav"><Link href={homeOrigin + "/"} className="ms-brand"><img src="/mooted-white-wordmark.png" alt="Mooted"/></Link><Link href={homeOrigin + "/"}><ArrowLeft size={16}/> Back to Mooted</Link></header>
      <main className="ms-main">
        <h1>Service status</h1>
        <div className={'ms-summary ' + overall} role="status"><Signal size={24} aria-hidden="true"/><div><strong>{headline}</strong><p>{data ? 'Data retrieved at ' + utcDate.format(data.generatedAt) + ' UTC' : 'Mooted checks its services every minute.'}</p></div><button type="button" aria-label="Refresh status" title="Refresh status" onClick={refresh}><RefreshCw size={17}/></button></div>
        {ongoing.length > 0 && <section className="ms-section"><h2>Active incidents & notices</h2>{ongoing.map(incident => <Incident key={incident.id} incident={incident}/>)}</section>}
        <section className="ms-section"><div className="ms-section-heading"><h2>Service checks</h2><span>90-day history · UTC</span></div>
          {data ? data.components.map(component => <ServiceHistory key={component.id} component={component} incidents={data.incidents} time={data.generatedAt}/>) : <p>{error ? 'Try refreshing to load the latest checks.' : 'Loading service checks…'}</p>}
          <p className="ms-muted">Only outages confirmed by five minutes of consecutive failed checks count against uptime. Days without samples are shown in grey.</p>
        </section>
        <section className="ms-section"><h2>Incident history</h2>{resolved.length ? resolved.map(incident => <Incident key={incident.id} incident={incident}/>) : <p className="ms-muted">{data ? 'No resolved incidents have been posted.' : 'Incident history is unavailable.'}</p>}</section>
      </main>
      <footer className="ms-footer">
        <div className="ms-footer-intro">
          <Link href={homeOrigin + '/'}><img src="/mooted-white-wordmark.png" alt="Mooted"/></Link>
          <p>Mooted is a platform created in the United Kingdom. It has no external influence so your best interests are always at heart.</p>
        </div>
        <nav className="ms-footer-links" aria-label="Footer">
          {footer.groups.map(([title, links]) => (
            <section key={title}>
              <h2>{title}</h2>
              {links.map(([label, href]) => href === '/status'
                ? <Link key={href} href={homeOrigin ? '/' : '/status'} aria-current="page">{label}</Link>
                : <Link key={href} href={href.startsWith('/') ? homeOrigin + href : href}>{label}</Link>)}
            </section>
          ))}
        </nav>
        <small className="ms-footer-base">© 2026 Mooted - Made In the <img src="/flags/gb.svg" alt="" width="16" height="12"/> United Kingdom</small>
      </footer>
    </div>
  );
}

export function StaffStatusPanel({ token, publicStatusHref = "/status" } = {}) {
  const { data, error, refresh } = useStatus();
  const [selected, setSelected] = React.useState('');
  const [result, setResult] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const publish = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setSaving(true);
    setResult('');
    try {
      const response = await fetch('/api/staff/status/incidents' + (selected ? '/' + selected + '/updates' : ''), {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(fields),
      });
      if (!response.ok) throw Error((await response.json()).error || 'Could not publish the update.');
      form.reset();
      setResult('Published to the public status page.');
      void refresh();
    } catch (error) { setResult(error.message); }
    finally { setSaving(false); }
  };
  return (
    <section className="ms-staff">
      <h2>Service status</h2><a href={publicStatusHref}>View the public status page <ArrowUpRight size={14}/></a>
      {error && <p role="alert">{error}</p>}
      <label>Incident<select value={selected} disabled={saving} onChange={event => { setSelected(event.target.value); setResult(''); }}>
        <option value="">New incident or maintenance notice</option>
        {data?.incidents.map(incident => <option key={incident.id} value={incident.id}>{incident.title} ({stages[incident.stage]})</option>)}
      </select></label>
      <form key={selected} onSubmit={publish}>
        {!selected && <>
          <label>Title<input name="title" required maxLength={120}/></label>
          <label>Affected service<select name="service"><option value="all">All services</option>{data?.components.map(component => <option key={component.id} value={component.id}>{component.name}</option>)}</select></label>
          <label>Impact<select name="impact"><option value="degraded">Degraded performance</option><option value="outage">Service disruption</option><option value="maintenance">Maintenance</option></select></label>
        </>}
        <label>Stage<select name="stage">{Object.entries(stages).filter(([id]) => selected || id !== 'resolved').map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Public update<textarea name="message" required maxLength={2000} rows={4}/></label>
        <button type="submit" disabled={saving}>{saving ? 'Publishing…' : selected ? 'Publish update' : 'Publish notice'}</button>
        {result && <p role="status">{result}</p>}
      </form>
    </section>
  );
}
