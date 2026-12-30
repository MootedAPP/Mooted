// Staff dashboard: community updates and discovery applications.
import React from 'react';
import {X, Building2} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {confirmAction} from '../channel-delete-confirm.jsx';
import {localDate} from '../local-date.js';
import {useLiveEffect} from '../live-updates.js';

export function StaffCommunityUpdates() {
  const [content, setContent] = React.useState(""),
    [updates, setUpdates] = React.useState([]),
    [reach, setReach] = React.useState(null),
    [loading, setLoading] = React.useState(true),
    [sending, setSending] = React.useState(false),
    [error, setError] = React.useState("");
  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/staff/community-updates")
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(data.error || "Could not load updates.");
        setUpdates(data.updates || []);
        setReach(data.reach ?? null);
      })
      .catch((error) => setError(error.message))
      .finally(() => setLoading(false));
  }, []);
  useLiveEffect(load, [load]);
  const send = async (event) => {
    event.preventDefault();
    if (
      !content.trim() ||
      !await confirmAction({title:'Send this update?',text:'It will be posted in every server that has set up a Community Updates channel.',action:'Send update'})
    )
      return;
    setSending(true);
    setError("");
    const response = await fetch("/api/staff/community-updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      }),
      data = await response.json().catch(() => ({}));
    setSending(false);
    if (!response.ok) {
      setError(data.error || "Could not send this update.");
      return;
    }
    setContent("");
    load();
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: {
          title: "Community update sent",
          message: `Delivered to ${data.deliveredCount} ${data.deliveredCount === 1 ? "server" : "servers"}.`,
        },
      }),
    );
  };
  return (
    <div className="staff-community-updates">
      <div className="section-intro">
        <h2>Community updates</h2>
        <p>
          Publish an official Mooted update to every server that has selected a
          Community Updates channel.
        </p>
      </div>
      <form onSubmit={send}>
        <label>
          Update
          <textarea
            autoFocus
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength="2000"
            placeholder="Write the update server admins should receive…"
          />
          <small>{content.length}/2000</small>
        </label>
        {error && <div className="server-dialog-error">{error}</div>}
        {reach !== null && <p className="staff-reach">{reach ? `This reaches ${reach.toLocaleString('en-GB')} ${reach === 1 ? "server" : "servers"}.` : "No server has chosen a channel for updates yet."}</p>}
        <button disabled={sending || !content.trim() || reach === 0}>
          {sending ? "Sending…" : "Send update"}
        </button>
      </form>
      <h3>Recent updates</h3>
      {loading ? (
        <div className="empty-settings">Loading updates…</div>
      ) : updates.length ? (
        <div className="staff-update-history">
          {updates.map((update) => (
            <article key={update.id}>
              <p>{update.content}</p>
              <small>
                {update.authorName} ·{" "}
                {localDate(update.createdAt).toLocaleString()} · Delivered to{" "}
                {update.deliveredCount}{" "}
                {update.deliveredCount === 1 ? "server" : "servers"}
              </small>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-settings">
                    <h3>No updates sent</h3>
          <p>Published community updates will appear here.</p>
        </div>
      )}
    </div>
  );
}

export function StaffDiscoveryApplications() {
  const [applications, setApplications] = React.useState([]),
    [filter, setFilter] = React.useState("pending"),
    [loading, setLoading] = React.useState(true),
    [decision, setDecision] = React.useState(null),
    [staffNote, setStaffNote] = React.useState(""),
    [working, setWorking] = React.useState(false),
    [error, setError] = React.useState("");
  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/staff/discovery-applications")
      .then((response) => response.json())
      .then((data) => setApplications(data.applications || []))
      .finally(() => setLoading(false));
  }, []);
  useLiveEffect(load, [load]);
  const visible = applications.filter(
    (application) => filter === "all" || application.status === filter,
  );
  const review = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError("");
    const response = await fetch(
      `/api/staff/discovery-applications/${decision.application.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: decision.status, staffNote }),
      },
    );
    const data = await response.json().catch(() => ({}));
    setWorking(false);
    if (!response.ok) {
      setError(data.error || "Could not review this application.");
      return;
    }
    setDecision(null);
    setStaffNote("");
    load();
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: {
          title:
            decision.status === "approved"
              ? "Community approved"
              : "Application denied",
          message:
            decision.status === "approved"
              ? "The community is now eligible to appear in Discovery."
              : "The community cannot apply again for three weeks.",
        },
      }),
    );
  };
  return (
    <>
      <div className="staff-reports staff-discovery">
        <div className="section-intro">
          <h2>Discovery servers</h2>
          <p>
            Review complete community applications and control access to public
            Discovery.
          </p>
        </div>
        <nav>
          {["pending", "approved", "denied", "all"].map((value) => (
            <button
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
              key={value}
            >
              {value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </nav>
        {loading ? (
          <div className="empty-settings">
            <span>Loading applications…</span>
          </div>
        ) : visible.length ? (
          visible.map((application) => (
            <article key={application.id}>
              <header>
                <div className="discovery-review-community">
                  {application.communityIcon ? (
                    <img src={application.communityIcon} alt="" />
                  ) : (
                    <Building2 />
                  )}
                  <span>
                    <b>{application.communityName}</b>
                    <small>
                      {formatNumber(application.memberCount)} members ·{" "}
                      {application.communityType}
                    </small>
                  </span>
                </div>
                <span className={`report-status ${application.status}`}>
                  {application.status}
                </span>
              </header>
              <blockquote>{application.description}</blockquote>
              <div className="staff-discovery-details">
                <span>
                  <b>Language</b>
                  {application.primaryLanguage || "English"}
                </span>
                <span>
                  <b>Tags</b>
                  {application.tags?.length
                    ? application.tags.join(", ")
                    : "No tags"}
                </span>
              </div>
              <small>
                Applied by {application.applicantName} (@
                {application.applicantUsername}) · Community ID{" "}
                {application.communityPublicId} ·{" "}
                {localDate(application.createdAt).toLocaleString()}
              </small>
              {application.staffNote && (
                <p className="staff-review-note">
                  <b>Staff note:</b> {application.staffNote}
                </p>
              )}
              {(
                <footer>
                  <button
                    className="danger"
                    onClick={() => {
                      setDecision({ application, status: "denied" });
                      setStaffNote(application.staffNote || "");
                      setError("");
                    }}
                  >{application.status === "approved" ? "Remove approval" : "Deny"}</button>
                  <button
                    onClick={() => {
                      setDecision({ application, status: "approved" });
                      setStaffNote(application.staffNote || "");
                      setError("");
                    }}
                  >
                    Approve
                  </button>
                </footer>
              )}
            </article>
          ))
        ) : (
          <div className="empty-settings">
                        <h3>No {filter === "all" ? "" : filter} applications</h3>
            <p>Discovery applications matching this filter will appear here.</p>
          </div>
        )}
      </div>
      {decision && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setDecision(null)
          }
        >
          <form className="server-dialog staff-action-dialog" onSubmit={review}>
            <header>
              <h2>
                {decision.status === "approved"
                  ? "Approve community"
                  : "Deny application"}
              </h2>
              <button aria-label="Close" type="button" onClick={() => setDecision(null)}>
                <X />
              </button>
            </header>
            <p>
              {decision.status === "approved" ? (
                <>
                  Approve <b>{decision.application.communityName}</b> for public
                  Discovery?
                </>
              ) : (
                <>
                  Deny <b>{decision.application.communityName}</b>? It will be
                  unable to apply again for three weeks.
                </>
              )}
            </p>
            <label>
              STAFF NOTE
              <textarea
                value={staffNote}
                onChange={(event) => setStaffNote(event.target.value)}
                maxLength="1000"
                placeholder={
                  decision.status === "denied"
                    ? "Explain what should be improved before reapplying"
                    : "Optional internal review note"
                }
                required={decision.status === "denied"}
              />
            </label>
            {error && <div className="server-dialog-error">{error}</div>}
            <footer>
              <button type="button" onClick={() => setDecision(null)}>
                Cancel
              </button>
              <button
                className={decision.status === "denied" ? "danger-button" : ""}
                disabled={working}
              >
                {working
                  ? "Saving…"
                  : decision.status === "approved"
                    ? "Approve"
                    : "Deny for 3 weeks"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
