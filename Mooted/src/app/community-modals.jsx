// Windows for creating, joining, inviting to and muting a server.
import {refusePrivateChat} from '../private-chat-pin.js';
import React from 'react';
import {Check, ArrowRight, Hash, X, Download, Search, Plus, Link2, House} from 'lucide-react';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {ChannelCreateDialog} from '../channel-create-dialog.jsx';
import {CategoryCreateDialog} from '../category-create-dialog.jsx';
import {MootedSelect} from '../mooted-select.jsx';
import {UserAvatar} from './user-avatar.jsx';

export function CommunityModal({ onClose, onCreated }) {
  const [mode, setMode] = React.useState("menu");
  const [name, setName] = React.useState("");
  const [invite, setInvite] = React.useState("");
  const [discordTemplate, setDiscordTemplate] = React.useState("");
  const [discordTemplateInfo, setDiscordTemplateInfo] = React.useState(null);
  const [icon, setIcon] = React.useState(null);
  const [preview, setPreview] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    const close = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  React.useEffect(
    () => () => preview && URL.revokeObjectURL(preview),
    [preview],
  );
  const chooseIcon = (file) => {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        file.type,
      ) ||
      file.size > 3 * 1024 * 1024
    ) {
      setError(
        "Choose a JPG, JPEG, PNG, WebP, or GIF image no larger than 3 MB.",
      );
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setIcon(file);
    setPreview(URL.createObjectURL(file));
    setError("");
  };
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("name", name);
    if (icon) body.append("icon", icon);
    const response = await fetch("/api/communities", { method: "POST", body });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not create this community.");
      return;
    }
    onCreated(data.community);
  };
  const join = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/communities/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not join this community.");
      return;
    }
    onCreated(data.community);
  };
  const inspectDiscordTemplate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/discord-templates/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: discordTemplate }),
      }),
      data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not read that Discord template.");
      setDiscordTemplateInfo(null);
      return;
    }
    setDiscordTemplateInfo(data.template);
  };
  const importDiscordTemplate = async () => {
    setBusy(true);
    setError("");
    const response = await fetch("/api/communities/import-discord-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: discordTemplate }),
      }),
      data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not import that Discord template.");
      return;
    }
    onCreated(data.community);
  };
  return (
    <div
      className="community-modal-shade"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="community-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-modal-title"
      >
        <header>
          <h2 id="community-modal-title">
            {mode === "create"
              ? "Create a community"
              : mode === "join"
                ? "Join a community"
                : mode === "discord"
                  ? "Import Discord template"
                  : "Add a community"}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </header>
        {mode === "menu" && (
          <>
            <p>
              Create a place for your people, or use an invite to join one.
            </p>
            <div className="community-modal-options community-menu-options">
              <button type="button" onClick={() => setMode("create")}>
                <span>
                  <House />
                </span>
                <span className="community-option-copy">
                  <b>Create your own</b>
                  <small>Start a new community and make it yours.</small>
                </span>
                <ArrowRight />
              </button>
              <button type="button" className="discord-template-option" onClick={() => setMode("discord")}>
                <span className="discord-template-icon" aria-hidden="true">
                  <Download />
                </span>
                <span className="community-option-copy">
                  <b>Import Discord template</b>
                  <small>
                    Copy its categories, channels, voice rooms, and roles.
                  </small>
                </span>
                <ArrowRight />
              </button>
              <div className="community-invite-block">
                <h3>Already have an invite?</h3>
                <p>Join a community with an invite link or code.</p>
                <button type="button" onClick={() => setMode("join")}>
                  <Link2 />
                  Join a community
                </button>
              </div>
            </div>
          </>
        )}
        {mode === "create" && (
          <form className="community-form" onSubmit={create}>
            <p>Create a community for you and your friends to chat.</p>
            <label className="community-icon-input">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={(e) => chooseIcon(e.target.files[0])}
              />
              <span className={preview ? "has-preview" : ""}>
                {preview ? (
                  <img src={preview} alt="Selected community icon" />
                ) : (
                  <>
                    <Plus />
                    <small>Upload icon</small>
                  </>
                )}
              </span>
              <em>Community icon</em>
              <small>
                Optional · JPG, JPEG, PNG, WebP or GIF · 3 MB maximum
              </small>
            </label>
            <label>
              COMMUNITY NAME
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength="2"
                maxLength="100"
                placeholder="My new community"
                required
              />
              <small>{name.length}/100</small>
            </label>
            <p className="community-guidelines">
              By creating a community, you agree to follow and uphold the{" "}
              <a href="/guidelines">Mooted community guidelines</a>.
            </p>
            {error && <div className="community-error">{error}</div>}
            <footer>
              <button
                type="button"
                onClick={() => {
                  setMode("menu");
                  setError("");
                }}
              >
                Back
              </button>
              <button disabled={busy || name.trim().length < 2}>
                {busy ? "Creating…" : "Create community"}
              </button>
            </footer>
          </form>
        )}
        {mode === "join" && (
          <form className="community-form" onSubmit={join}>
            <p>Enter an invite link or invite code to join a community.</p>
            <label>
              INVITE LINK
              <input
                autoFocus
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
                placeholder="https://mooted.app/invite/example"
                required
              />
            </label>
            <div className="invite-example">
              <Link2 />
              <span>
                <b>Invites are private</b>
                <small>Only people with a valid invite can join.</small>
              </span>
            </div>
            {error && <div className="community-error">{error}</div>}
            <footer>
              <button
                type="button"
                onClick={() => {
                  setMode("menu");
                  setError("");
                }}
              >
                Back
              </button>
              <button disabled={busy || !invite.trim()}>
                {busy ? "Joining…" : "Join Community"}
              </button>
            </footer>
          </form>
        )}
        {mode === "discord" && (
          <form
            className="community-form discord-template-form"
            onSubmit={inspectDiscordTemplate}
          >
            <p>
              Paste a public Discord server template link or its template code.
              Mooted will recreate the supported structure as a new community.
            </p>
            <label>
              DISCORD TEMPLATE
              <input
                autoFocus
                value={discordTemplate}
                onChange={(event) => {
                  setDiscordTemplate(event.target.value);
                  setDiscordTemplateInfo(null);
                }}
                placeholder="https://discord.new/example"
                required
              />
            </label>
            {discordTemplateInfo && (
              <section className="discord-template-preview">
                <header>
                  <span>D</span>
                  <div>
                    <b>{discordTemplateInfo.name}</b>
                    {discordTemplateInfo.creator && (
                      <small>Template by {discordTemplateInfo.creator}</small>
                    )}
                  </div>
                </header>
                {discordTemplateInfo.description && (
                  <p>{discordTemplateInfo.description}</p>
                )}
                <div>
                  <span>
                    <b>{discordTemplateInfo.categoryCount}</b> categories
                  </span>
                  <span>
                    <b>{discordTemplateInfo.textCount}</b> text channels
                  </span>
                  <span>
                    <b>{discordTemplateInfo.voiceCount}</b> voice channels
                  </span>
                  <span>
                    <b>{discordTemplateInfo.roleCount}</b> roles
                  </span>
                </div>
                <small>
                  Messages, members, bots, integrations, and Discord-specific
                  permissions are not imported.
                </small>
              </section>
            )}
            {error && <div className="community-error">{error}</div>}
            <footer>
              <button
                type="button"
                onClick={() => {
                  setMode("menu");
                  setError("");
                  setDiscordTemplateInfo(null);
                }}
              >
                Back
              </button>
              {discordTemplateInfo ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={importDiscordTemplate}
                >
                  {busy ? "Importing…" : "Import community"}
                </button>
              ) : (
                <button disabled={busy || !discordTemplate.trim()}>
                  {busy ? "Checking…" : "Preview template"}
                </button>
              )}
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}

export function CommunityCreateModal({ detail, initial, onClose, onDone }) {
  const [kind, setKind] = React.useState("text"),
    [name, setName] = React.useState(""),
    [url, setUrl] = React.useState(""),
    [isPrivate, setPrivate] = React.useState(false),
    [roleIds, setRoleIds] = React.useState([]),
    [categoryId, setCategoryId] = React.useState(initial.categoryId || ""),
    [parentId, setParentId] = React.useState(initial.parentId || null),
    [error, setError] = React.useState("");
  const category = initial.type === "category";
  // Mobile create-channel has no category picker: channels made there always start uncategorised.
  const mobileSheet = useMobileAppSheet();
  const submit = async (e) => {
    e.preventDefault();
    const endpoint = category
      ? `/api/communities/${detail.community.id}/categories`
      : `/api/communities/${detail.community.id}/channels`;
    const targetCategoryId = mobileSheet ? "" : categoryId;
    const body = category ? { name, parentId, private: isPrivate, roleIds: isPrivate ? roleIds : [] } : { name, kind, linkUrl: url, categoryId: targetCategoryId, private: isPrivate };
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || `Could not create this ${category ? "category" : "channel"}. Please try again.`);
      return;
    }
    onDone(
      {
        ...data,
        name,
        kind: ({ announcement: "text", stage: "voice", media: "forum" })[kind] || kind,
        announcement: kind === "announcement",
        stage: kind === "stage",
        media: kind === "media",
        categoryId: targetCategoryId ? Number(targetCategoryId) : null,
      },
      category,
    );
  };
  if (!category)return <ChannelCreateDialog Select={MootedSelect} kind={kind} setKind={setKind} name={name} setName={setName} url={url} setUrl={setUrl} isPrivate={isPrivate} setPrivate={setPrivate} categoryId={categoryId} setCategoryId={setCategoryId} detail={detail} error={error} onClose={onClose} onSubmit={submit}/>;
  return <CategoryCreateDialog Select={MootedSelect} parentId={parentId} setParentId={setParentId} name={name} setName={setName} isPrivate={isPrivate} setPrivate={setPrivate} roleIds={roleIds} setRoleIds={setRoleIds} detail={detail} error={error} onClose={onClose} onSubmit={submit}/>;
}

export function CommunityInviteModal({ detail, onClose, initialChannelId }) {
  const [invite, setInvite] = React.useState(null),
    [advanced, setAdvanced] = React.useState(false),
    [savedLinkSettings, setSavedLinkSettings] = React.useState(null),
    [days, setDays] = React.useState(7),
    [uses, setUses] = React.useState(0),
    [temporary, setTemporary] = React.useState(false),
    [copied, setCopied] = React.useState(false),
    [loading, setLoading] = React.useState(false);
  const create = React.useCallback(async () => {
    setLoading(true);
    const response = await fetch(
      `/api/communities/${detail.community.id}/invite`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiresDays: Number(days),
          maxUses: Number(uses),
          temporary,
          channelId: initialChannelId || detail.channels.find((channel) => channel.kind === "text")
            ?.id,
        }),
      },
    );
    if (response.ok) setInvite(await response.json());
    setLoading(false);
  }, [detail.community.id, detail.channels, days, uses, temporary, initialChannelId]);
  React.useEffect(() => {
    create();
  }, []);
  const [friends, setFriends] = React.useState(null),
    [friendQuery, setFriendQuery] = React.useState(""),
    [sent, setSent] = React.useState({}),
    [inviteError, setInviteError] = React.useState("");
  React.useEffect(() => {
    let alive = true;
    fetch("/api/friends")
      .then((response) => (response.ok ? response.json() : { friends: [] }))
      .then((data) => alive && setFriends(data.friends || []))
      .catch(() => alive && setFriends([]));
    return () => { alive = false; };
  }, []);
  const copy = async () => {
    await navigator.clipboard?.writeText(invite?.url || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1300);
  };
  const targetChannel =
    detail.channels.find((channel) => String(channel.id) === String(initialChannelId)) ||
    detail.channels.find((channel) => channel.kind === "text");
  const memberIds = new Set((detail.members || []).map((member) => String(member.id)));
  const invitable = (friends || []).filter((friend) => !memberIds.has(String(friend.id)));
  const query = friendQuery.trim().toLowerCase();
  const shown = invitable.filter(
    (friend) => !query || `${friend.displayName || ""} ${friend.username || ""}`.toLowerCase().includes(query),
  );
  // Inviting a friend sends them the invite link in your DM with them.
  const inviteFriend = async (friend) => {
    if (!invite?.url || sent[friend.id]) return;
    setInviteError("");
    setSent((current) => ({ ...current, [friend.id]: "sending" }));
    try {
      const dm = await fetch("/api/dms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userIds: [friend.id] }) });
      const conversation = await dm.json().catch(() => ({}));
      if (!dm.ok) throw new Error(conversation.error || "Could not open a DM with this friend.");
      refusePrivateChat(conversation.id);
      const message = await fetch(`/api/dms/${conversation.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: invite.url }) });
      if (!message.ok) throw new Error((await message.json().catch(() => ({}))).error || "Could not send the invite.");
      setSent((current) => ({ ...current, [friend.id]: "sent" }));
    } catch (cause) {
      setSent((current) => { const next = { ...current }; delete next[friend.id]; return next; });
      setInviteError(cause.message);
    }
  };
  return (
    <div
      className="server-dialog-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      {advanced ? <section className="server-dialog invite-link-settings-dialog" role="dialog" aria-label="Invite link settings">
        <header>
          <h2>Invite link settings</h2>
          <button type="button" aria-label="Close" onClick={onClose}><X /></button>
        </header>
        <div className="invite-link-settings-body">
          <label className="invite-link-settings-field">
            <b>Expire after</b>
            <MootedSelect value={String(days)} ariaLabel="Expire after" onChange={(event) => setDays(event.target.value)}>
              <option value="1">1 day</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="0">Never</option>
            </MootedSelect>
          </label>
          <label className="invite-link-settings-field">
            <b>Max number of uses</b>
            <MootedSelect value={String(uses)} ariaLabel="Max number of uses" onChange={(event) => setUses(event.target.value)}>
              <option value="0">No limit</option>
              <option value="1">1 use</option>
              <option value="5">5 uses</option>
              <option value="10">10 uses</option>
              <option value="25">25 uses</option>
              <option value="100">100 uses</option>
            </MootedSelect>
          </label>
          <label className="invite-link-settings-toggle">
            <span>
              <b>Temporary membership</b>
              <small>Members are removed when offline unless given a role.</small>
            </span>
            <input type="checkbox" role="switch" checked={temporary} onChange={(event) => setTemporary(event.target.checked)} />
            <i aria-hidden="true">{temporary ? <Check /> : <X />}</i>
          </label>
        </div>
        <footer>
          <button type="button" className="invite-link-settings-cancel" onClick={() => { if (savedLinkSettings) { setDays(savedLinkSettings.days); setUses(savedLinkSettings.uses); setTemporary(savedLinkSettings.temporary); } setAdvanced(false); }}>Cancel</button>
          <button type="button" className="invite-link-settings-create" disabled={loading} onClick={async () => { await create(); setAdvanced(false); }}>{loading ? "Creating…" : "Create new link"}</button>
        </footer>
      </section> : <section className="server-dialog invite-dialog invite-friends-dialog">
        <header>
          <div>
            <h2>Invite friends to {detail.community.name}</h2>
            {targetChannel && <p className="invite-friends-target">Recipients will be taken to <Hash /> <span>{targetChannel.name}</span></p>}
          </div>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </header>
        <label className="invite-friends-search">
          <Search />
          <input value={friendQuery} onChange={(event) => setFriendQuery(event.target.value)} placeholder="Search friends" aria-label="Search friends" />
        </label>
        <div className="invite-friends-list">
          {friends === null ? (
            <p className="invite-friends-empty">Loading friends…</p>
          ) : !friends.length ? (
            <p className="invite-friends-empty">You currently have no friends added on Mooted!</p>
          ) : !invitable.length ? (
            <p className="invite-friends-empty">All of your friends are in the server... Awesome!</p>
          ) : !shown.length ? (
            <p className="invite-friends-empty">No friends match “{friendQuery}”.</p>
          ) : (
            shown.map((friend) => (
              <div className="invite-friend-row" key={friend.id}>
                <UserAvatar user={friend} className="invite-friend-avatar" presence />
                <span>
                  <b>{friend.displayName || friend.username}</b>
                  <small>@{friend.username}</small>
                </span>
                <button type="button" disabled={!invite || Boolean(sent[friend.id])} onClick={() => inviteFriend(friend)}>
                  {sent[friend.id] === "sent" ? "Sent" : sent[friend.id] === "sending" ? "Sending…" : "Invite"}
                </button>
              </div>
            ))
          )}
        </div>
        {inviteError && <p className="server-dialog-error invite-friends-error">{inviteError}</p>}
        <div className="invite-friends-footer">
          <b>Or send an invite link to a friend:</b>
          <div className="invite-link">
            <input readOnly value={loading ? "Creating invite…" : invite?.url || ""} aria-label="Invite link" />
            <button type="button" disabled={!invite} onClick={copy}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <div className="invite-expiry">
            <span>
              {Number(days) === 0
                ? "Your invite link never expires."
                : `Your invite link expires in ${days} day${Number(days) === 1 ? "" : "s"}.`}
            </span>
            <button type="button" onClick={() => { setSavedLinkSettings({ days, uses, temporary }); setAdvanced(true); }}>
              Edit invite link
            </button>
          </div>
        </div>
      </section>}
    </div>
  );
}

export function CommunityPreferenceModal({ type, detail, onClose }) {
  const [preferences, setPreferences] = React.useState({
      notificationLevel: "mentions",
      mute: false,
      suppressEveryone: false,
      suppressRoles: false,
      replyMention: "inherit",
      mobilePush: true,
      notificationSounds: true,
      notifyEvents: true,
      notifyThreads: true,
      directMessages: true,
      botMessages: true,
    }),
    [profile, setProfile] = React.useState({ nickname: "", bio: "" }),
    [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    fetch(`/api/communities/${detail.community.id}/preferences`)
      .then((r) => r.json())
      .then((data) => {
        setPreferences((value) => ({ ...value, ...data.preferences }));
        setProfile(data.profile);
        setReady(true);
      });
  }, [detail.community.id]);
  const save = async () => {
    await fetch(`/api/communities/${detail.community.id}/preferences`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        preferences,
        nickname: profile.nickname,
        bio: profile.bio,
      }),
    });
    onClose();
  };
  const toggle = (key, value) =>
    setPreferences((current) => ({ ...current, [key]: value }));
  if (!ready) return null;
  return (
    <div
      className="server-dialog-shade"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section className="server-dialog preference-dialog">
        <header>
          <h2>
            {type === "notifications"
              ? "Notification settings"
              : type === "privacy"
                ? "Privacy settings"
                : "Edit community profile"}
          </h2>
          <button onClick={onClose}>
            <X />
          </button>
        </header>
        {type === "notifications" && <div className="compact-notifications">
          <label className="server-switch"><input type="checkbox" checked={preferences.mute} onChange={e=>toggle('mute',e.target.checked)}/><span><b>Mute {detail.community.name}</b><small>Pause notifications and unread badges.</small></span></label>
          <label className="notification-level"><span>Notify me about</span><MootedSelect value={preferences.notificationLevel} onChange={e=>toggle('notificationLevel',e.target.value)}><option value="all">All messages</option><option value="mentions">Only mentions</option><option value="nothing">Nothing</option></MootedSelect></label>
          <label className="server-switch"><input type="checkbox" checked={preferences.suppressEveryone} onChange={e=>toggle('suppressEveryone',e.target.checked)}/><span><b>Suppress @everyone and @here</b></span></label>
          <label className="server-switch"><input type="checkbox" checked={preferences.suppressRoles} onChange={e=>toggle('suppressRoles',e.target.checked)}/><span><b>Suppress role mentions</b></span></label>
          <label className="server-switch"><input type="checkbox" checked={preferences.notificationSounds} onChange={e=>toggle('notificationSounds',e.target.checked)}/><span><b>Notification sounds</b></span></label>
        </div>}
        {type === "privacy" && (
          <>
            <label className="server-switch">
              <input
                type="checkbox"
                checked={preferences.directMessages}
                onChange={(e) => toggle("directMessages", e.target.checked)}
              />
              <span>
                <b>Direct messages</b>
                <small>Let members of this community DM you.</small>
              </span>
            </label>
            <label className="server-switch">
              <input
                type="checkbox"
                checked={preferences.botMessages}
                onChange={(e) => toggle("botMessages", e.target.checked)}
              />
              <span>
                <b>Bot direct messages</b>
                <small>Let bots in this community DM you.</small>
              </span>
            </label>
          </>
        )}
        {type === "profile" && (
          <>
            <p>Use a different identity inside {detail.community.name}.</p>
            <label>
              COMMUNITY NICKNAME
              <input
                value={profile.nickname}
                onChange={(e) =>
                  setProfile((value) => ({
                    ...value,
                    nickname: e.target.value,
                  }))
                }
                maxLength="32"
                placeholder="Leave blank to use your display name"
              />
            </label>
            <label>
              COMMUNITY BIO
              <input
                value={profile.bio}
                onChange={(e) =>
                  setProfile((value) => ({ ...value, bio: e.target.value }))
                }
                maxLength="300"
                placeholder="Tell this community about yourself"
              />
            </label>
          </>
        )}
        <footer>
          <button onClick={onClose}>Cancel</button>
          <button onClick={save}>Save changes</button>
        </footer>
      </section>
    </div>
  );
}
