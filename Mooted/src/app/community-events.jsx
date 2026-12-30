// Server events.
import React from 'react';
import {createPortal} from 'react-dom';
import {Check, Settings, X, Users, Globe2, CircleCheck, CalendarDays, Volume2, MoreHorizontal, Trash2, Link2, Snowflake, Flag} from 'lucide-react';
import {MobileAppSheet} from '../mobile-app-sheet.jsx';
import {localDate} from '../local-date.js';
import {developerMode} from '../developer-mode.js';
import {useLiveEffect} from '../live-updates.js';
import {MootedSelect} from '../mooted-select.jsx';
import {EventCopyButton, EventStepper, EventSteps, foldEvent} from '../event-steps.jsx';
import {UserAvatar} from './user-avatar.jsx';

export function MootedCommunityEventsModal({ detail, currentUser, onClose }) {
  const initialTimes = React.useMemo(() => {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const date = (value) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
    const time = (value) => `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
    return { startDate: date(start), startTime: time(start), endDate: date(end), endTime: time(end) };
  }, []);
  const [events, setEvents] = React.useState([]);
  const [canCreate, setCanCreate] = React.useState(false);
  const [eventsLoaded, setEventsLoaded] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [step, setStep] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [createdId, setCreatedId] = React.useState(null);
  const [eventMenu, setEventMenu] = React.useState(null);
  const [editingEvent, setEditingEvent] = React.useState(null);
  const [draft, setDraft] = React.useState({ locationType: "external", channelId: detail.channels.find((channel) => channel.kind === "voice")?.id || "", location: "", name: "", description: "", frequency: "none", ...initialTimes });
  const load = React.useCallback(async () => {
    const response = await fetch(`/api/communities/${detail.community.id}/events`).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    if (response?.ok) { setEvents(data.events || []); setCanCreate(Boolean(data.canCreate)); }
    setEventsLoaded(true);
  }, [detail.community.id]);
  useLiveEffect(() => { load(); }, [load]);
  React.useEffect(() => { const close = (event) => !event.target.closest('.mooted-event-menu-wrap,.mooted-event-menu') && setEventMenu(null); document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close); }, []);
  React.useEffect(() => {
    const close = (event) => event.key === "Escape" && onClose();
    const refresh = (event) => String(event.detail?.communityId) === String(detail.community.id) && load();
    window.addEventListener("keydown", close);
    window.addEventListener("mooted-community-events-updated", refresh);
    return () => { window.removeEventListener("keydown", close); window.removeEventListener("mooted-community-events-updated", refresh); };
  }, [detail.community.id, load, onClose]);
  const combine = (date, time) => { const value = new Date(`${date}T${time}`); return Number.isNaN(value.getTime()) ? "" : value.toISOString(); };
  const localParts=value=>({date:`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`,time:`${String(value.getHours()).padStart(2,"0")}:${String(value.getMinutes()).padStart(2,"0")}`});
  const changeStart=(key,value)=>setDraft(current=>{const oldStart=new Date(`${current.startDate}T${current.startTime}`),oldEnd=new Date(`${current.endDate}T${current.endTime}`),duration=Number.isNaN(oldEnd-oldStart)||oldEnd<=oldStart?7200000:oldEnd-oldStart,nextStart=new Date(`${key==="startDate"?value:current.startDate}T${key==="startTime"?value:current.startTime}`),end=Number.isNaN(nextStart.getTime())?{date:current.endDate,time:current.endTime}:localParts(new Date(nextStart.getTime()+duration));return{...current,[key]:value,endDate:end.date,endTime:end.time}});
  const setDuration=minutes=>setDraft(current=>{const start=new Date(`${current.startDate}T${current.startTime}`),end=localParts(new Date(start.getTime()+minutes*60000));return{...current,endDate:end.date,endTime:end.time}});
  const eventStart = combine(draft.startDate, draft.startTime);
  const eventEnd = combine(draft.endDate, draft.endTime);
  const locationReady = draft.locationType === "voice" ? Boolean(draft.channelId) : Boolean(draft.location.trim());
  const infoReady = Boolean(draft.name.trim() && draft.startDate && draft.startTime && draft.endDate && draft.endTime && new Date(eventEnd) > new Date(eventStart));
  const createEvent = async () => {
    setBusy(true); setError("");
    const payload = { name: draft.name, description: draft.description, locationType: draft.locationType, channelId: draft.channelId, location: draft.location, scheduledStart: eventStart, scheduledEnd: eventEnd, frequency:draft.frequency };
    // A network failure must not leave the button stuck on "Creating…".
    const response = await fetch(editingEvent ? `/api/community-events/${editingEvent.id}` : `/api/communities/${detail.community.id}/events`, { method: editingEvent ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => ({ ok: false, json: async () => ({}) }));
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) return setError(data.error || `Could not ${editingEvent ? "save" : "create"} event.`);
    if (editingEvent) { setEditingEvent(null); setCreating(false); setStep(0); await load(); return; }
    setCreatedId(data.id); await load();
  };
  const respond = async (event) => { await fetch(`/api/community-events/${event.id}/response`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interested: !event.interested }) }); await load(); };
  const manage = async (event, action) => { if (action !== "delete") { editEvent(event); return; } const response = await fetch(`/api/community-events/${event.id}`, { method: "DELETE" }); if (response.ok) { await foldEvent(document.querySelector(`.mooted-event-card[data-event-id="${event.id}"]`)); await load(); } };
  const endEvent = async (event) => { const response = await fetch(`/api/community-events/${event.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "completed" }) }).catch(() => null); if (response?.ok) await load(); };
  const copyEvent = async (id) => { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?event=${id}`); };
  const copyEventId = async (event) => { await navigator.clipboard.writeText(String(event.id)); setEventMenu(null); };
  const reportEvent = (event) => { setEventMenu(null); window.dispatchEvent(new CustomEvent('mooted-report-target', { detail: { eventId: event.id, targetName: event.name, targetContent: event.description } })); };
  const resetCreate = () => { setCreating(false); setEditingEvent(null); setCreatedId(null); setStep(0); setError(""); };
  const editEvent = (event) => { const parts = (value) => { const date = localDate(value); return { date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`, time: `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}` }; }, startDate = new Date(event.scheduledStart), start = parts(startDate), end = parts(event.scheduledEnd || new Date(startDate.getTime() + 7200000)); setDraft({ locationType: event.locationType, channelId: event.channelId || "", location: event.location || "", name: event.name, description: event.description || "", frequency: event.frequency||"none", startDate: start.date, startTime: start.time, endDate: end.date, endTime: end.time }); setEditingEvent(event); setEventMenu(null); setStep(0); setError(""); setCreating(true); };
  const renderEventSheet=(content,dismiss=onClose)=>createPortal(
    <MobileAppSheet title={creating?'Create event':'Events'} kind="events" header={creating&&!createdId} onClose={dismiss}>{content}</MobileAppSheet>,
    document.body,
  );
  if (createdId) return renderEventSheet(<div className="mooted-event-shade" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section key="done" className="mooted-event-success ev-window"><button className="mooted-event-close" aria-label="Close" onClick={onClose}><X /></button><div className="mooted-event-orbit"><CalendarDays /><span className="ev-tick" aria-hidden="true"><Check /></span></div><h2>All set. Now share your event!</h2><p>Copy the event link below to invite people to your event.</p><div className="mooted-event-copy"><span>{`${location.origin}${location.pathname}?event=${createdId}`}</span><EventCopyButton onCopy={() => copyEvent(createdId)}>Copy</EventCopyButton></div><small>Your event link can be shared with server members.</small></section></div>);
  if (creating) return renderEventSheet(<div className="mooted-event-shade"><section key="create" className="mooted-event-wizard ev-window">
    <EventStepper labels={["Location", "Event Info", "Review"]} step={step} onStep={setStep} />
    <EventSteps step={step}>
      {step === 0 && <><h2>{editingEvent ? "Edit event location" : "Where is your event?"}</h2><p>So no one gets lost on where to go.</p><label className="event-radio"><input type="radio" checked={draft.locationType === "voice"} onChange={() => setDraft({ ...draft, locationType: "voice" })}/><Volume2 /><span><b>Voice Channel</b><small>Hang out with voice, video, Screen Share and Go Live.</small></span></label><label className="event-radio"><input type="radio" checked={draft.locationType === "external"} onChange={() => setDraft({ ...draft, locationType: "external" })}/><Globe2 /><span><b>Somewhere Else</b><small>External link or in-person location.</small></span></label>{draft.locationType === "voice" ? <label key="voice" className="event-field ev-swap">Channel <MootedSelect value={draft.channelId} onChange={(event) => setDraft({ ...draft, channelId: event.target.value })}><option value="">Select a voice channel</option>{detail.channels.filter((channel) => channel.kind === "voice").map((channel) => <option value={channel.id} key={channel.id}>{channel.name}</option>)}</MootedSelect></label> : <label key="place" className="event-field ev-swap">Location <b>*</b><input autoFocus value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Add a location, link or something." /></label>}</>}
      {step === 1 && <><h2>What's your event about?</h2><p>Fill out the details of your event.</p><label className="event-field">Event name <b>*</b><input autoFocus maxLength="100" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="What's your event?" /></label><div className="event-datetime-grid"><label className="event-field">Start date <b>*</b><input type="date" value={draft.startDate} onChange={(event) => changeStart("startDate",event.target.value)}/></label><label className="event-field">Start time <b>*</b><input type="time" step="60" aria-label="Start time" value={draft.startTime} onChange={(event) => changeStart("startTime",event.target.value)} /></label><label className="event-field">End date <b>*</b><input type="date" value={draft.endDate} min={draft.startDate} onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}/></label><label className="event-field">End time <b>*</b><input type="time" step="60" aria-label="End time" value={draft.endTime} onChange={(event) => setDraft({ ...draft, endTime: event.target.value })} /></label></div><div className="event-duration"><span>Length</span>{[[30,"30 min"],[60,"1 hour"],[120,"2 hours"],[180,"3 hours"]].map(([minutes,label])=><button type="button" key={minutes} aria-pressed={new Date(eventEnd)-new Date(eventStart)===minutes*60000} onClick={()=>setDuration(minutes)}>{label}</button>)}</div>{new Date(eventEnd)<=new Date(eventStart)&&<p className="ev-note" role="alert">The event needs to end after it starts.</p>}<label className="event-field">Repeats <b>*</b><MootedSelect value={draft.frequency} onChange={(event) => setDraft({ ...draft, frequency: event.target.value })}><option value="none">Does not repeat</option><option value="daily">Every day</option><option value="weekly">Every week</option><option value="monthly">Every month</option></MootedSelect></label><label className="event-field">Description<textarea maxLength="1000" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Tell people a little more about your event. Markdown, new lines and links are supported." /></label></>}
      {step === 2 && <><div className="event-review-card"><header><CalendarDays /><b>{new Date(eventStart).toLocaleString(undefined, { weekday: "long", hour: "numeric",
                hour12: typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "12" ? true : typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "24" ? false : undefined, minute: "2-digit" })}</b><span className="event-preview-attendance"><UserAvatar user={currentUser || { displayName: "?" }} /><i><Users />0</i></span></header><h3>{draft.name}</h3>{draft.description && <p>{draft.description}</p>}<footer>{draft.locationType === "voice" ? <Volume2 /> : <Globe2 />}{draft.locationType === "voice" ? detail.channels.find((channel) => String(channel.id) === String(draft.channelId))?.name : draft.location}</footer></div><div className="event-review-copy"><h2>Here's a preview of your event.</h2><p>This event will auto-start when it's time.</p></div>{error && <p className="community-error">{error}</p>}</>}
    </EventSteps>
    <footer className="event-wizard-footer">{step > 0 ? <button className="back" onClick={() => setStep(step - 1)}>Back</button> : <span />}<button onClick={resetCreate}>Cancel</button>{step < 2 ? <button className="primary" disabled={step === 0 ? !locationReady : !infoReady} onClick={() => setStep(step + 1)}>Next</button> : <button className="primary" disabled={busy} onClick={createEvent}>{busy ? (editingEvent ? "Saving…" : "Creating…") : (editingEvent ? "Save Changes" : "Create Event")}</button>}</footer>
  </section></div>,resetCreate);
  return renderEventSheet(<div className="mooted-event-shade" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section key="list" className="mooted-events-modal ev-window"><header><div><CalendarDays /><h2>{events.length ? `${events.length} Event${events.length === 1 ? "" : "s"}` : "Events"}</h2>{canCreate && <button onClick={() => setCreating(true)}>Create Event</button>}</div><button className="mooted-event-close" aria-label="Close" onClick={onClose}><X /></button></header><main>{events.length ? events.map((event) => <article className="mooted-event-card" key={event.id} data-event-id={event.id}><div className="mooted-event-main"><header><CalendarDays /><b>{new Date(event.scheduledStart).toLocaleString(undefined, { weekday: "long", hour: "numeric",
                hour12: typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "12" ? true : typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "24" ? false : undefined, minute: "2-digit" })}</b><span><UserAvatar user={{ displayName: event.creatorName, avatarUrl: event.creatorAvatarUrl }} /><Users /><i key={event.interestedCount} className="ev-count" style={{fontStyle:"normal"}}>{event.interestedCount}</i></span></header><h3>{event.name}</h3>{event.description && <p>{event.description}</p>}</div><footer><span>{event.locationType === "voice" ? <Volume2 /> : <Globe2 />}{event.locationType === "voice" ? event.channelName : event.location}</span><div><span className="mooted-event-menu-wrap"><button title="Event options" aria-expanded={eventMenu?.id === event.id} onClick={(clickEvent) => { const rect = clickEvent.currentTarget.getBoundingClientRect(); setEventMenu(current => current?.id === event.id ? null : { id: event.id, left: Math.max(8, rect.right - 200), top: rect.top - 8 }); }}><MoreHorizontal /></button>{eventMenu?.id === event.id && createPortal(<span className="mooted-event-menu" style={{ left: eventMenu.left, top: eventMenu.top }}>{event.canManage && <span className="mooted-event-menu-group"><button onClick={async () => { setEventMenu(null); await (event.status === "active" ? endEvent(event) : manage(event, "active")); }}><Settings />{event.status === "active" ? "End Event" : "Manage Event"}</button><button className="danger" onClick={async () => { setEventMenu(null); await manage(event, "delete"); }}><Trash2 />Delete Event</button></span>}<span className="mooted-event-menu-group"><button className="danger" onClick={() => reportEvent(event)}><Flag />Report Event</button></span>{developerMode() && <span className="mooted-event-menu-group"><button onClick={() => copyEventId(event)}><Snowflake />Copy Event ID</button></span>}</span>, document.body)}</span><EventCopyButton onCopy={() => copyEvent(event.id)}><Link2 />Copy Link</EventCopyButton><button className={event.interested ? "interested" : ""} onClick={() => respond(event)}>{event.interested && <CircleCheck />}{event.interested ? "Interested" : "Interested?"}</button></div></footer></article>) : !eventsLoaded ? <div className="mooted-events-loading" role="status" aria-busy="true" aria-label="Loading events"><span /><span /></div> : <div className="mooted-events-empty"><h2>There are no upcoming events.</h2><p>Schedule an event for any planned activity in your server.</p>{canCreate && <small>You can give other people permission to create events in <b>Server Settings &gt; Roles.</b></small>}</div>}</main></section></div>);
}
