// Server settings: emoji and discovery.
import React from 'react';
import {Upload as EmojiUploadIcon, Sparkles, X, Activity, Search, CircleCheck, Plus, Trash2, Smile, TriangleAlert} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {localDate} from '../local-date.js';
import {captureEmojiDrop, emojiFileName, readEmojiDrop} from '../emoji-drop.js';
import {useLiveEffect} from '../live-updates.js';
import {DiscoverySelect, discoveryCategories, discoveryLanguages} from './discovery.jsx';

export function CommunityEmojiPanel({ detail }) {
  const [search,setSearch]=React.useState(""),[dragging,setDragging]=React.useState(false);
  const [importStatus,setImportStatus]=React.useState("");
  const importing=React.useRef(false);
  const [editingEmoji,setEditingEmoji]=React.useState(null),[emojiDraft,setEmojiDraft]=React.useState('');
  const renameEmoji=async event=>{event.preventDefault();if(busy)return;setBusy(true);setError('');try{const response=await fetch(`/api/communities/${detail.community.id}/expressions/${editingEmoji}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:emojiDraft})});if(!response.ok)throw Error((await response.json()).error||'Could not rename emoji.');setEditingEmoji(null);await load()}catch(error){setError(error.message)}finally{setBusy(false)}};
  const imageInput=React.useRef(null);
  const [records, setRecords] = React.useState([]),
    [name, setName] = React.useState(""),
    [file, setFile] = React.useState(null),
    [preview, setPreview] = React.useState(""),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(""),
    [removeTarget, setRemoveTarget] = React.useState(null);
  const load = React.useCallback(
    () =>
      fetch(`/api/communities/${detail.community.id}/expressions`)
        .then((response) => response.json())
        .then((data) =>
          setRecords(
            (data.expressions || []).filter((item) => item.kind === "emoji"),
          ),
        ),
    [detail.community.id],
  );
  useLiveEffect(() => { load(); }, [load]);
  React.useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const choose = (fileValue) => {
    if(fileValue&&!['image/png','image/jpeg','image/gif','image/webp'].includes(fileValue.type)){setError('Choose a PNG, JPG, GIF or WebP image.');return}
    if(fileValue&&fileValue.size>1024*1024){setError('Emoji images can be up to 1 MB.');return}
    if(fileValue&&!name)setName(emojiFileName(fileValue));
    if (preview) URL.revokeObjectURL(preview);
    setFile(fileValue || null);
    setPreview(fileValue ? URL.createObjectURL(fileValue) : "");
    setError("");
  };
  const saveEmoji = async (image, emojiName) => {
    const body = new FormData();
    body.append("kind", "emoji");
    body.append("name", emojiName);
    body.append("image", image);
    const response = await fetch(
      `/api/communities/${detail.community.id}/expressions`,
      { method: "POST", body },
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw Object.assign(new Error(data.error || "Could not upload this emoji."), {status:response.status, code:data.code});
    }
  };
  const upload = async (event) => {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setError("");
    setImportStatus("");
    try {
      await saveEmoji(file,name);
      choose(null);
      setName("");
      await load();
    } catch(error) { setError(error.message); }
    finally { setBusy(false); }
  };
  const dropEmoji = async event => {
    event.preventDefault();
    setDragging(false);
    if(busy||importing.current)return;
    const {entries,bulk}=captureEmojiDrop(event.dataTransfer);
    if(!entries.length)return;
    if(!bulk){
      try { for await(const image of readEmojiDrop(entries)) choose(image); }
      catch { setError("Could not read the dropped image."); }
      return;
    }
    importing.current=true;
    setBusy(true);
    setError("");
    setImportStatus("Importing emojis…");
    const names=new Set(records.map(record=>record.name.toLowerCase()));
    let uploaded=0, skipped=0, full=false;
    try {
      for await(const image of readEmojiDrop(entries)){
        const emojiName=emojiFileName(image);
        if(!['image/png','image/jpeg','image/gif','image/webp'].includes(image.type)||image.size>1024*1024||emojiName.length<2||names.has(emojiName)){
          skipped++;
          continue;
        }
        if(names.size>=75){full=true;break}
        try {
          await saveEmoji(image,emojiName);
          names.add(emojiName);
          uploaded++;
          setImportStatus(`Importing emojis… ${uploaded} uploaded`);
        } catch(error) {
          if(error.code==="EMOJI_LIMIT"){full=true;break}
          if(![400,409,413].includes(error.status))throw error;
          skipped++;
        }
      }
    } catch(error) { setError(error.message||"Could not complete the emoji import."); }
    finally {
      setImportStatus(`Uploaded ${uploaded} ${uploaded===1?"emoji":"emojis"}.${skipped?` Skipped ${skipped} unsupported, invalid or duplicate files.`:""}${full?" The server has no emoji slots left.":""}`);
      if(uploaded){try{await load()}catch{setError("Emojis were uploaded, but the list could not refresh.")}}
      importing.current=false;
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    const response = await fetch(
      `/api/communities/${detail.community.id}/expressions/${removeTarget.id}`,
      { method: "DELETE" },
    );
    setBusy(false);
    if (response.ok) {
      setRemoveTarget(null);
      await load();
    } else setError("Could not remove this emoji.");
  };
  const normalName = name.toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const filtered=records.filter(record=>record.name.toLowerCase().includes(search.trim().toLowerCase().replace(/^:|:$/g,"")));
  return (
    <>
      <div className="emoji-settings-v2 emoji-reference">
        <label className="emoji-library-search settings-search-field"><Search/><input aria-label="Search uploaded emoji" placeholder="Search emojis" value={search} onChange={event=>setSearch(event.target.value)}/>{search&&<button type="button" aria-label="Clear emoji search" onClick={()=>setSearch('')}><X/></button>}</label>
        <section className="emoji-slot-card"><div><h3>Emoji slots</h3><span>{records.length} / 75</span></div><button type="button" disabled={busy||records.length>=75} onClick={()=>imageInput.current?.click()}><EmojiUploadIcon/>Upload emoji</button><p>Emoji names need at least 2 characters and can use letters, numbers, and underscores. Emojis must be under 1 MB. Images are resized to 200 × 200 pixels and compressed automatically.</p></section>
        {!file&&<button type="button" className={`emoji-reference-drop${dragging?' dragging':''}`} aria-disabled={busy} onClick={()=>{if(!busy)imageInput.current?.click()}} onDragOver={event=>{event.preventDefault();if(!busy)setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={dropEmoji}><EmojiUploadIcon/><span>Drag and drop emoji files or folders here</span><small className="emoji-format-hint">PNG, JPG, GIF or WebP · up to 1 MB · resized to 200 × 200</small></button>}
        <section className={`emoji-upload-card emoji-reference-editor${file?" has-file":""}${dragging?' dragging':''}`} onDragOver={event=>{event.preventDefault();if(!busy)setDragging(true)}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDragging(false)}} onDrop={dropEmoji}>
          <button type="button" className="emoji-upload-preview" aria-label="Choose emoji image" disabled={busy} onClick={()=>imageInput.current?.click()}>
            {preview ? <img src={preview} alt="Selected emoji" /> : <><Smile/><small>Choose image</small></>}
          </button>
          <form onSubmit={upload}>
            <div>
              <h3>Upload an emoji</h3>
              <p>
                Drop an image here or choose a file. PNG, JPG, GIF or WebP, up to 1 MB; resized to 200 × 200.
              </p>
            </div>
            <label>
              EMOJI NAME
              <div className="emoji-name-input">
                <span>:</span>
                <input
                  aria-label="Emoji name"
                  disabled={busy}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="emoji_name"
                  minLength="2"
                  maxLength="32"
                  required
                />
                <span>:</span>
              </div>
            </label>
            <div className="emoji-upload-actions">
              <label className="branding-upload">
                {file?"Change image":"Choose image"}
                <input
                  hidden
                  ref={imageInput}
                  disabled={busy}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                  onChange={(event) => choose(event.target.files[0])}
                />
              </label>
              <button
                className="emoji-upload-submit"
                disabled={
                  busy || !file || normalName.length < 2 || records.length >= 75
                }
              >
                <Plus/>{busy ? "Uploading…" : "Upload emoji"}
              </button>
            </div>
          </form>
        </section>
        {error && <p className="emoji-settings-error" role="alert">{error}</p>}
        {importStatus && <p role="status">{importStatus}</p>}
        <section className={`emoji-library${!records.length&&!search?" reference-empty":""}`}>
          {filtered.length ? (
            filtered.map((record) => (
              <article key={record.id}>
                <img src={record.imageUrl} alt={`:${record.name}:`} />
                <span>
                  {editingEmoji===record.id?<form className="emoji-inline-rename" onSubmit={renameEmoji}><input autoFocus aria-label="Emoji name" value={emojiDraft} maxLength={32} onChange={event=>setEmojiDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Escape')setEditingEmoji(null)}}/><button disabled={busy}>Save</button><button type="button" disabled={busy} onClick={()=>setEditingEmoji(null)}>Cancel</button></form>:<button className="emoji-rename-name" title="Rename emoji" onClick={()=>{setEditingEmoji(record.id);setEmojiDraft(record.name)}}>:{record.name}:</button>}
                  <small>Added to {detail.community.name}</small>
                </span>
                <button
                  title={`Remove ${record.name}`}
                  onClick={() => setRemoveTarget(record)}
                >
                  <Trash2 />
                  Remove
                </button>
              </article>
            ))
          ) : (
            <div className="emoji-empty">
                            <b>{search?"No emoji found":"Make this community your own"}</b>
              <p>{search?"Try a different name.":"Add your first custom emoji to use in messages and reactions."}</p>
            </div>
          )}
        </section>
      </div>
      {removeTarget && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setRemoveTarget(null)
          }
        >
          <section className="delete-channel-dialog">
            <header>
              <h2>Remove emoji</h2>
              <button aria-label="Close" onClick={() => setRemoveTarget(null)}>
                <X />
              </button>
            </header>
            <p>
              Remove <b>:{removeTarget.name}:</b> from this community? It will
              disappear from the emoji picker.
            </p>
            <footer>
              <button onClick={() => setRemoveTarget(null)}>Cancel</button>
              <button disabled={busy} onClick={remove}>
                {busy ? "Removing…" : "Remove emoji"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function DiscoverySettingsPanel({ detail }) {
  const [data, setData] = React.useState(null);
  const [description, setDescription] = React.useState("");
  const [communityType, setCommunityType] = React.useState("gaming");
  const [primaryLanguage, setPrimaryLanguage] = React.useState("English");
  const [tags, setTags] = React.useState([]);
  const [tagDraft, setTagDraft] = React.useState("");
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const load = React.useCallback(
    () =>
      fetch(`/api/communities/${detail.community.id}/discovery-application`)
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok)
            throw new Error(
              result.error || "Could not load Discovery settings.",
            );
          setData(result);
          if (result.application) {
            setDescription(result.application.description || "");
            setCommunityType(result.application.communityType || "gaming");
            setPrimaryLanguage(result.application.primaryLanguage || "English");
            setTags(result.application.tags || []);
            setAcceptedTerms(Boolean(result.application.acceptedTerms));
          }
        })
        .catch((cause) => setError(cause.message)),
    [detail.community.id],
  );
  useLiveEffect(() => { load(); }, [load]);
  const eligibility = data?.eligibility || {
    memberCount: detail.members.length,
    memberReady: detail.members.length >= 20,
    ageReady:
      Date.now() - localDate(detail.community.createdAt).getTime() >=
      7 * 24 * 60 * 60 * 1000,
    twoFactorReady: Boolean(detail.community.settings?.requireModerator2fa),
    contentReady: true,
  };
  const application = data?.application;
  const cooldownActive = Boolean(
    data?.cooldownUntil && new Date(data.cooldownUntil) > new Date(),
  );
  const warnings = [
    !eligibility.memberReady && [
      "Not enough members",
      `Your community needs at least ${eligibility.memberRequirement || 20} members before it can be listed in Discovery. You currently have ${formatNumber(eligibility.memberCount)}.`,
    ],
    !eligibility.ageReady && [
      "Community is too new",
      `Your community must be at least ${eligibility.ageRequirementDays || 7} days old before applying.`,
    ],
    !eligibility.contentReady && [
      "Community details need attention",
      "Update the community name or profile so it follows the Mooted Guidelines.",
    ],
  ].filter(Boolean);
  const eligible = warnings.length === 0;
  const locked =
    application?.status === "pending" ||
    application?.status === "approved" ||
    cooldownActive;
  const addTag = () => {
    const tag = tagDraft
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9 _-]/g, "")
      .slice(0, 24);
    if (tag && !tags.includes(tag) && tags.length < 10)
      setTags((current) => [...current, tag]);
    setTagDraft("");
  };
  const submit = async (event) => {
    event.preventDefault();
    if (!eligible || locked) return;
    setSubmitting(true);
    setError("");
    const response = await fetch(
      `/api/communities/${detail.community.id}/discovery-application`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          communityType,
          description,
          primaryLanguage,
          tags,
          acceptedTerms,
        }),
      },
    );
    const result = await response.json().catch(() => ({}));
    setSubmitting(false);
    if (!response.ok) {
      setError(result.error || "Could not submit your application.");
      return;
    }
    await load();
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: {
          title: "Application submitted",
          message: "Mooted staff will review your community for Discovery.",
        },
      }),
    );
  };
  return (
    <div className="discovery-settings-v3">
      <header>
        <h2>Discovery</h2>
        <p>List your community in Discovery so others can find and join it.</p>
      </header>
      {warnings.map(([title, text]) => (
        <div className="discovery-warning" key={title}>
          <TriangleAlert />
          <span>
            <b>{title}</b>
            <small>{text}</small>
          </span>
        </div>
      ))}
      {application?.status === "pending" && (
        <div className="discovery-application-state pending">
          <Activity />
          <span>
            <b>Application under review</b>
            <small>Mooted staff are reviewing this community.</small>
          </span>
        </div>
      )}
      {application?.status === "approved" && (
        <div className="discovery-application-state approved">
          <CircleCheck />
          <span>
            <b>Approved for Discovery</b>
            <small>This community can now appear publicly.</small>
          </span>
        </div>
      )}
      {cooldownActive && (
        <div className="discovery-application-state denied">
          <X />
          <span>
            <b>Applications temporarily blocked</b>
            <small>
              You can apply again on{" "}
              {new Date(data.cooldownUntil).toLocaleDateString()}.
            </small>
            {application?.staffNote && <em>{application.staffNote}</em>}
          </span>
        </div>
      )}
      <form onSubmit={submit}>
        <label>
          <b>Description</b>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            minLength="150"
            maxLength="1000"
            placeholder="Describe what your community is about"
            disabled={locked}
          />
          <small className={description.trim().length >= 150 ? "valid" : ""}>
            {description.trim().length}/150 minimum
          </small>
        </label>
        <label>
          <b>Category</b>
          <DiscoverySelect
            value={communityType}
            onChange={setCommunityType}
            options={discoveryCategories.filter(([value]) => value !== "all")}
            disabled={locked}
            ariaLabel="Community category"
          />
          <small>
            Choose the category that best describes your community. You can
            change this any time.
          </small>
        </label>
        <label>
          <b>Primary language</b>
          <DiscoverySelect
            value={primaryLanguage}
            onChange={setPrimaryLanguage}
            options={discoveryLanguages}
            disabled={locked}
            ariaLabel="Primary language"
          />
          <small>
            The language most of your community speaks. It's used to filter results in Discovery.
          </small>
        </label>
        <label>
          <b>Custom tags</b>
          <div className="discovery-tag-input">
            <input
              value={tagDraft}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add a tag and press Enter"
              maxLength="24"
              disabled={locked || tags.length >= 10}
            />
            <button
              type="button"
              onClick={addTag}
              disabled={locked || !tagDraft.trim() || tags.length >= 10}
            >
              Add
            </button>
          </div>
          {tags.length > 0 && (
            <div className="discovery-tags">
              {tags.map((tag) => (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() =>
                    setTags((current) => current.filter((item) => item !== tag))
                  }
                  key={tag}
                >
                  {tag}
                  <X />
                </button>
              ))}
            </div>
          )}
          <small>
            Up to 10 tags help people find your community. They show up when people search in Discovery.
          </small>
        </label>
        <label className="discovery-accept">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            disabled={locked}
          />
          <span>
            <b>Accept the Mooted Guidelines &amp; Terms of Service</b>
            <small>I confirm this community follows Mooted’s rules.</small>
          </span>
        </label>
        {error && <div className="server-dialog-error">{error}</div>}
        <footer>
          <button
            disabled={
              !detail.community.owner ||
              !eligible ||
              locked ||
              submitting ||
              description.trim().length < 150 ||
              !acceptedTerms
            }
          >
            {submitting
              ? "Submitting…"
              : application?.status === "pending"
                ? "Under review"
                : application?.status === "approved"
                  ? "Approved"
                  : cooldownActive
                    ? "Application unavailable"
                    : "Submit application"}
          </button>
        </footer>
      </form>
    </div>
  );
}

export function CommunityFeaturePanel({ type, detail, saveCommunity }) {
  const [records, setRecords] = React.useState([]),
    [name, setName] = React.useState(""),
    [file, setFile] = React.useState(null),
    [message, setMessage] = React.useState("");
  const [discovery, setDiscovery] = React.useState(null),
    [applicationOpen, setApplicationOpen] = React.useState(false),
    [communityType, setCommunityType] = React.useState(""),
    [description, setDescription] = React.useState(""),
    [acceptedTerms, setAcceptedTerms] = React.useState(null),
    [submitting, setSubmitting] = React.useState(false),
    [applicationError, setApplicationError] = React.useState("");
  const content = {
    emoji: [
      "Custom emoji",
      "Upload emoji for your members to use in conversations.",
    ],
    discovery: [
      "Community discovery",
      "Configure whether this community can be found publicly.",
    ],
  }[type];
  const load = React.useCallback(() => {
    if (type === "emoji")
      fetch(`/api/communities/${detail.community.id}/expressions`)
        .then((r) => r.json())
        .then((data) =>
          setRecords(
            (data.expressions || []).filter((item) => item.kind === "emoji"),
          ),
        );
  }, [type, detail.community.id]);
  useLiveEffect(load, [load]);
  const loadDiscovery = React.useCallback(() => {
    if (type === "discovery")
      fetch(`/api/communities/${detail.community.id}/discovery-application`)
        .then(async (response) => {
          const data = await response.json().catch(() => ({}));
          if (response.ok) setDiscovery(data);
        })
        .catch(() => {});
  }, [type, detail.community.id]);
  useLiveEffect(loadDiscovery, [loadDiscovery]);
  const create = async (e) => {
    e.preventDefault();
    setMessage("");
    const body = new FormData();
    body.append("kind", "emoji");
    body.append("name", name);
    if (file) body.append("image", file);
    const response = await fetch(
      `/api/communities/${detail.community.id}/expressions`,
      { method: "POST", body },
    );
    const data = await response.json();
    setMessage(
      response.ok ? "Uploaded and compressed to 200 × 200." : data.error,
    );
    if (response.ok) {
      setName("");
      setFile(null);
      load();
    }
  };
  if (type === "discovery") return <DiscoverySettingsPanel detail={detail} />;
  return (
    <div className="community-feature-manager">
      <header>
        <div>
          <Sparkles />
        </div>
        <span>
          <h2>{content[0]}</h2>
          <p>
            {records.length}/75 slots used · Images are compressed to 200 × 200.
          </p>
        </span>
      </header>
      <form onSubmit={create}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Emoji name"
          minLength="2"
          maxLength="32"
          required
        />
        <input
          type="file"
          accept="image/png,image/jpeg,image/gif,.jpg,.jpeg,.png,.gif"
          onChange={(e) => setFile(e.target.files[0])}
          required
        />
        <button disabled={records.length >= 75}>Upload emoji</button>
      </form>
      {message && <p className="feature-message">{message}</p>}
      <section>
        {records.length ? (
          records.map((record) => (
            <article key={record.id}>
              <img src={record.imageUrl} alt="" />
              <span>
                {editingEmoji===record.id?<form className="emoji-inline-rename" onSubmit={renameEmoji}><input autoFocus aria-label="Emoji name" value={emojiDraft} maxLength={32} onChange={event=>setEmojiDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Escape')setEditingEmoji(null)}}/><button disabled={busy}>Save</button><button type="button" disabled={busy} onClick={()=>setEditingEmoji(null)}>Cancel</button></form>:<button className="emoji-rename-name" title="Rename emoji" onClick={()=>{setEditingEmoji(record.id);setEmojiDraft(record.name)}}>:{record.name}:</button>}
                <small>Custom emoji</small>
              </span>
              <button
                className="danger"
                onClick={async () => {
                  await fetch(
                    `/api/communities/${detail.community.id}/expressions/${record.id}`,
                    { method: "DELETE" },
                  );
                  load();
                }}
              >
                <Trash2 /> Remove
              </button>
            </article>
          ))
        ) : (
          <p>No custom emoji yet.</p>
        )}
      </section>
    </div>
  );
}
