// The page behind a server template link.
import React from 'react';
import {Hash, X, FileText, Volume2, TriangleAlert} from 'lucide-react';
import {MootedApp} from '../lazy-parts.jsx';
import {useLiveEffect} from '../live-updates.js';
import {goTo} from './navigation.jsx';

export function CommunityTemplatePage({ code, withApp = true, onClose }) {
  const [template, setTemplate] = React.useState(null),
    [name, setName] = React.useState(""),
    [loading, setLoading] = React.useState(true),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState("");
  const close = onClose || (() => goTo("/channels/@me"));
  useLiveEffect(() => {
    fetch(`/api/community-templates/${encodeURIComponent(code)}`)
      .then(async (response) => {
        if (response.status === 401) {
          goTo(`/login?next=${encodeURIComponent(location.pathname)}`);
          return null;
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(data.error || "Could not load this template.");
        return data.template;
      })
      .then((value) => {
        if (value) {
          setTemplate(value);
          setName(value.name);
          setLoading(false);
        }
      })
      .catch((reason) => {
        setError(reason.message);
        setLoading(false);
      });
  }, [code]);
  const useTemplate = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch(
        `/api/community-templates/${encodeURIComponent(code)}/use`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      ),
      data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not create this community.");
      return;
    }
    goTo(`/channels/${data.community.id}`);
  };
  return (
    <>
      {withApp && <MootedApp />}
      <div
        className="template-use-shade"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            close();
          }
        }}
        onMouseDown={(event) => event.target === event.currentTarget && close()}
      >
        <section
          className="template-use-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="template-use-title"
        >
          <button
            className="template-use-close"
            type="button"
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
          {loading ? (
            <div className="template-use-loading">
              <FileText />
              <p>Loading community template…</p>
            </div>
          ) : template ? (
            <>
              <div className="template-use-summary">
                <small>Server template</small>
                <h1 id="template-use-title">
                  {template.name}
                </h1>
                <p>
                  {template.description ||
                    `A reusable community template from ${template.sourceName}.`}
                </p>
                <span>
                  {template.usageCount
                    ? `Used ${template.usageCount} time${template.usageCount === 1 ? "" : "s"}`
                    : "Be the first to use this template"}
                </span>
              </div>
              <form className="template-use-form" onSubmit={useTemplate}>
                <header>
                  <h2>Set up your community</h2>
                  <p>
                    This copies the template’s categories, channels, roles, and
                    permissions. Members and messages are never copied.
                  </p>
                </header>
                <label>
                  Server name
                  <input
                    autoFocus
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    minLength="2"
                    maxLength="100"
                    required
                  />
                </label>
                {template.channels?.length > 0 && (
                  <section className="template-preview-channels">
                    <h3>Template channels</h3>
                    <ul>
                      {template.channels.map((channel) => (
                        <li key={channel.id}>
                          {channel.kind === "voice" ? <Volume2 aria-hidden="true" /> : <Hash aria-hidden="true" />}
                          <span>{channel.name}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <dl>
                  <div>
                    <dt>Created from</dt>
                    <dd>{template.sourceName}</dd>
                  </div>
                  <div>
                    <dt>Last updated</dt>
                    <dd>{new Date(template.updatedAt).toLocaleDateString()}</dd>
                  </div>
                </dl>
                {error && <div className="community-error">{error}</div>}
                <footer>
                  <button type="button" onClick={close}>
                    Close
                  </button>
                  <button disabled={busy}>
                    {busy ? "Creating…" : "Create community"}
                  </button>
                </footer>
              </form>
            </>
          ) : (
            <div className="template-use-error">
              <TriangleAlert />
              <h1 id="template-use-title">Template unavailable</h1>
              <p>{error}</p>
              <button onClick={close}>Return to Mooted</button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
