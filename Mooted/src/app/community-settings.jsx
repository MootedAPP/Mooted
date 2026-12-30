// Server settings and most of their pages.
import React from 'react';
import {createPortal} from 'react-dom';
import {Sticker as StickerTabIcon, CirclePause, ChevronDown, Hash, ArrowLeft, Settings, Sparkles, ShieldCheck, X, History, Users, Shield, LockKeyhole, FileText, Search, CircleCheck, UserRound, Plus, Compass, UserPlus, Trash2, Smile, Copy, Tag} from 'lucide-react';
import {CommunityTemplatePage} from '../lazy-parts.jsx';
import {formatNumber} from '../numbers.js';
import {ServerSettingsIcon} from '../server-settings-icons.jsx';
import {confirmDeletion} from '../channel-delete-confirm.jsx';
import {SaveBar} from '../save-bar.jsx';
import {MobileAppSheet, useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {localDate} from '../local-date.js';
import {SafetySection, SafetyRow} from '../safety-overview.jsx';
import {RoleMark} from '../role-icon.jsx';
import {ServerTagSettings} from '../server-tags.jsx';
import {SERVER_TAGS_ENABLED} from '../features.js';
import {CommunityStickerPanel} from '../sticker-settings.jsx';
import {dismissMobileSettingsSheet} from '../mobile-settings-menu.jsx';
import {Switch} from '../channel-permissions.jsx';
import {isOwnBotRole} from '../own-bot-role.js';
import {useLiveEffect} from '../live-updates.js';
import {OFFLINE_MEMBERS_LIMIT} from '../row-window.js';
import {MootedSelect} from '../mooted-select.jsx';
import {prefersReducedMotion} from '../motion-preference.js';
import {PhoneServerSettingsMenu} from '../phone-server-settings.jsx';
import {dismissSettingsOverlay} from './common.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {CommunityImageCropModal} from './image-crop.jsx';
import {CommunityRoleEditor} from './community-roles.jsx';
import {AutoModRulesSettings} from './automod-settings.jsx';
import {CommunityEmojiPanel, CommunityFeaturePanel} from './community-features.jsx';

export function CommunitySettingsModal({ detail, onClose, reload, onMembers, onDeleted }) {
  const overlayRef = React.useRef(null);
  const closeSettings = React.useCallback(() => {
    if (overlayRef.current?.closest(".mobile-app-sheet-settings")) dismissMobileSettingsSheet(onClose);
    else dismissSettingsOverlay(overlayRef.current, onClose);
  }, [onClose]);
  const [mobileMenu, setMobileMenu] = React.useState(true);
  const phone = useMobileAppSheet();
  const owns = detail.community.owner,
    canManage = owns || detail.permissions?.manageCommunity,
    canRoles = owns || detail.permissions?.manageRoles,
    canEmoji = canManage || detail.permissions?.manageExpressions,
    canInvites = canManage || detail.permissions?.createInvites,
    canAudit = canManage || detail.permissions?.viewAuditLog,
    canTemplates = canManage || detail.permissions?.manageTemplates,
    canBans = owns;
  const [tab, setTab] = React.useState(
      canManage
        ? "overview"
        : canRoles
          ? "roles"
          : canEmoji
            ? "emoji"
            : canInvites
              ? "invites"
              : canAudit
                ? "audit"
                : canTemplates
                  ? "templates"
                  : "overview",
    ),
    [selectedRole, setSelectedRole] = React.useState(detail.roles[0]?.id),
    [remote, setRemote] = React.useState([]),
    [remoteType, setRemoteType] = React.useState(null),
    [recordsVersion, setRecordsVersion] = React.useState(0),
    [saved, setSaved] = React.useState(""),
    [deleteOpen, setDeleteOpen] = React.useState(false),
    [deleteName, setDeleteName] = React.useState(""),
    [deleteCode, setDeleteCode] = React.useState(""),
    [deleteError, setDeleteError] = React.useState(""),
    [deleting, setDeleting] = React.useState(false);
  const recordsRequest = React.useRef(0);
  const recordsScope=React.useRef('');
  const role =
    detail.roles.find((item) => item.id === selectedRole) || detail.roles[0];
  const saveCommunity = async (changes) => {
    const response = await fetch(`/api/communities/${detail.community.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Could not save community settings.");
    }
    setSaved("Saved");
    setTimeout(() => setSaved(""), 1400);
    await reload();
  };
  const loadRecords = React.useCallback(() => {
    const config = { invites: ["invites", "invites"], bans: ["bans", "bans"] }[
      tab
    ];
    const request = ++recordsRequest.current;
    const scope=`${detail.community.id}:${tab}`;
    if(recordsScope.current!==scope){setRemote([]);setRemoteType(null);recordsScope.current=scope}
    if (!config) return undefined;
    const controller = new AbortController();
    fetch(`/api/communities/${detail.community.id}/${config[0]}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(data.error || `Could not load ${tab}.`);
        return data;
      })
      .then((data) => {
        if (request === recordsRequest.current) {
          setRemote(Array.isArray(data?.[config[1]]) ? data[config[1]] : []);
          setRemoteType(tab);
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError" && request === recordsRequest.current)
          setRemote([]);
      });
    return () => {
      controller.abort();
      if (request === recordsRequest.current) recordsRequest.current += 1;
    };
  }, [tab, detail.community.id, recordsVersion]);
  React.useEffect(() => {
    const close = (e) => e.key === "Escape" && closeSettings();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [closeSettings]);
  React.useLayoutEffect(() => {
    if (!phone || mobileMenu || prefersReducedMotion()) return;
    overlayRef.current?.querySelector(":scope>main")?.animate([{ translate: "0 48px" }, { translate: "0 0" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [phone, mobileMenu]);
  React.useEffect(() => loadRecords(), [loadRecords]);
  const deleteCommunity = async (event) => {
    event.preventDefault();
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch(`/api/communities/${detail.community.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ totpCode: deleteCode }),
      });
      if (response.ok) {
        onClose();
        onDeleted?.(detail.community.id);
        return;
      }
      const data = await response.json().catch(() => ({}));
      setDeleteError(data.error || "Could not delete this community.");
    } catch {
      setDeleteError("Could not delete this community.");
    } finally {
      setDeleting(false);
    }
  };
  const serverTabIcons={overview:UserRound,"community-setup":Sparkles,"server-tag":Tag,discovery:Compass,emoji:Smile,stickers:StickerTabIcon,members:Users,roles:Shield,invites:UserPlus,bans:LockKeyhole,moderation:ShieldCheck,automod:Sparkles,audit:History,templates:FileText};
  const navGroups = [
    [
      "Server",
      canManage
        ? [
            ["overview", "Server Profile"],
            ["community-setup", "Engagement"],
            ...(SERVER_TAGS_ENABLED ? [["server-tag", "Server Tag"]] : []),
            ["discovery", "Discovery"],
          ]
        : [],
    ],
    ["Expressions", canEmoji ? [["emoji", "Emoji"], ["stickers", "Stickers"]] : []],
    [
      "People",
      [
        ...(canManage ? [["members", "Members"]] : []),
        ...(canRoles ? [["roles", "Roles"]] : []),
        ...(canInvites ? [["invites", "Invites"]] : []),
        ...(canBans ? [["bans", "Bans"]] : []),
      ],
    ],
    [
      "Moderation",
      [
        ...(canManage ? [["moderation", "Safety Setup"], ["automod", "AutoMod"]] : []),
        ...(canAudit ? [["audit", "Audit Log"]] : []),
      ],
    ],
    ["Advanced", canTemplates ? [["templates", "Community Templates"]] : []],
  ].filter(([, items]) => items.length);
  const nav = navGroups.flatMap(([, items]) => items);
  const openDelete = () => {
    setDeleteName("");
    setDeleteCode("");
    setDeleteError("");
    setDeleteOpen(true);
  };
  const openSetting = (id) => { if (id === "members" && onMembers) onMembers(); else { setTab(id); setMobileMenu(false); } };
  const shell = (
    <div
      ref={overlayRef}
      className={`community-settings-shade server-settings ${mobileMenu ? "mobile-community-menu" : "mobile-community-page"}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeSettings();
      }}
    >
      {phone ? <PhoneServerSettingsMenu groups={navGroups} icons={serverTabIcons} fallback={Settings} hidden={!mobileMenu} onSelect={openSetting} onClose={closeSettings} onDelete={owns ? openDelete : undefined}/> : <aside>
        <header>
          <button className="mobile-community-close" aria-label="Close server settings" onClick={closeSettings}><ArrowLeft/></button><b>{detail.community.name}</b>
        </header>
        <div className="community-settings-nav">
          {navGroups.map(([group, items]) => (
            <section key={group}>
              <small>{group}</small>
              {items.map(([id, label]) => (
                <button
                  key={id}
                  className={tab === id ? "active" : ""}
                  data-mobile-open-content={id==='members' ? true : undefined}
                  onClick={() => openSetting(id)}
                >
                  <span className="community-settings-tab-icon" aria-hidden="true"><ServerSettingsIcon id={id} fallback={serverTabIcons[id] || Settings}/></span><span className="community-settings-tab-label">{label}</span>
                </button>
              ))}
            </section>
          ))}
          {owns && (
            <section className="community-settings-danger">
              <small>DANGER ZONE</small>
              <button
                className="danger"
                onClick={openDelete}
              >
                <span className="community-settings-tab-icon" aria-hidden="true"><Trash2/></span><span className="community-settings-tab-label">Delete community</span>
              </button>
            </section>
          )}
        </div>
      </aside>}
      {(!phone || !mobileMenu) && <main>
        <button className="community-settings-close" aria-label="Close server settings" onClick={closeSettings}>
          <X />
          <small>ESC</small>
        </button>
        <header className="mobile-community-heading"><button aria-label="Back to server settings" onClick={()=>setMobileMenu(true)}><ArrowLeft/></button><b>{nav.find((item) => item[0] === tab)?.[1]}</b></header><h1>{nav.find((item) => item[0] === tab)?.[1]}</h1>
        {tab === "overview" && (
          <CommunityOverview
            detail={detail}
            save={saveCommunity}
            saved={saved}
            reload={reload}
          />
        )}{" "}
        {tab === "server-tag" && <ServerTagSettings community={detail.community}/>}
        {tab === "community-setup" && (
          <CommunitySetup
            detail={detail}
            save={(settings) => saveCommunity({ settings })}
          />
        )}{" "}
        {tab === "roles" && canRoles && (
          <CommunityRoleEditor
            detail={detail}
            role={role}
            selectedRole={selectedRole}
            setSelectedRole={setSelectedRole}
            reload={reload}
            onBackToSettings={()=>setMobileMenu(true)}
          />
        )}{" "}
        {tab === "moderation" && (
          <CommunityModeration
            detail={detail}
            settings={detail.community.settings || {}}
            save={(settings) => saveCommunity({ settings })}
          />
        )}{" "}
        {tab === "automod" && canManage && (
          <div className="automod-page">
            <AutoModRulesSettings
              detail={detail}
              value={detail.community.settings?.autoMod}
              onSave={(autoMod) => saveCommunity({ settings: { autoMod } })}
              onManageRoles={canRoles ? () => setTab("roles") : undefined}
            />
          </div>
        )}
        {tab === "members" && (
          <CommunityMembers detail={detail} reload={reload} />
        )}{" "}
        {["invites", "bans"].includes(tab) && (
          <CommunityRecords
            type={tab}
            records={remoteType === tab ? remote : []}
            detail={detail}
            refresh={() => setRecordsVersion((value) => value + 1)}
          />
        )}{" "}
        {tab === "emoji" && <CommunityEmojiPanel detail={detail} />}{" "}
        {tab === "stickers" && <CommunityStickerPanel detail={detail} />}
        {tab === "discovery" && (
          <CommunityFeaturePanel
            type={tab}
            detail={detail}
            saveCommunity={saveCommunity}
          />
        )}{" "}
        {tab === "audit" && <CommunityAuditLog detail={detail} />}{" "}
        {tab === "templates" && <CommunityTemplates detail={detail} />}
      </main>}
      {deleteOpen && (
        <div
          className="community-delete-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget &&
            !deleting &&
            setDeleteOpen(false)
          }
        >
          <form className="community-delete-modal" onSubmit={deleteCommunity}>
            <header>
              <h2>Delete community</h2>
              <button
                type="button"
                aria-label="Close"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
              >
                <X />
              </button>
            </header>
            <p>
              Are you sure you want to delete{" "}
              <strong>{detail.community.name}</strong>? This action cannot be
              undone. All channels, messages, roles, invites, and settings will
              be permanently deleted.
            </p>
            {detail.currentUserTwoFactorEnabled && (
              <label>
                Two-factor authentication code
                <input
                  autoFocus
                  value={deleteCode}
                  onChange={(event) =>
                    setDeleteCode(
                      event.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength="6"
                  required
                />
              </label>
            )}
            {deleteError && (
              <div className="community-delete-error">{deleteError}</div>
            )}
            <footer>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
              >
                I changed my mind
              </button>
              <button
                className="danger"
                disabled={
                  deleting ||
                  (detail.currentUserTwoFactorEnabled &&
                    deleteCode.length !== 6)
                }
              >
                {deleting ? "Deleting…" : "Delete community"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
  return phone
    ? <MobileAppSheet kind="settings" title="Server settings" header={false} onClose={closeSettings} onEscape={() => (mobileMenu ? closeSettings() : setMobileMenu(true))}>{shell}</MobileAppSheet>
    : createPortal(shell, document.body);
}

function CommunityChannelSelect({
  value,
  channels,
  onChange,
  placeholder = "Select a channel",
}) {
  const [open, setOpen] = React.useState(false),
    root = React.useRef(null),
    selected = channels.find((channel) => Number(channel.id) === Number(value));
  React.useEffect(() => {
    const close = (event) =>
      !root.current?.contains(event.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div
      className={`community-channel-select${open ? " open" : ""}`}
      ref={root}
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <span>
          {selected ? (
            <>
              <Hash />
              {selected.name}
            </>
          ) : (
            placeholder
          )}
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="community-channel-options">
          <button
            type="button"
            className={!value ? "selected" : ""}
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
          >
            <span>No channel</span>
            {!value && <CircleCheck />}
          </button>
          {channels.map((channel) => (
            <button
              type="button"
              className={Number(value) === Number(channel.id) ? "selected" : ""}
              key={channel.id}
              onClick={() => {
                onChange(channel.id);
                setOpen(false);
              }}
            >
              <span>
                <Hash />
                {channel.name}
              </span>
              {Number(value) === Number(channel.id) && <CircleCheck />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Engagement: welcome messages for new members, the channel they are posted in, and roles given automatically on join.
// Engagement → Custom Invite Link: a memorable invite code for this server (server-validated).
function CustomInviteLink({ community, canManage }) {
  const [saved, setSaved] = React.useState(community.vanityCode || ""), [draft, setDraft] = React.useState(community.vanityCode || ""), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(""), [notice, setNotice] = React.useState("");
  React.useEffect(() => { setSaved(community.vanityCode || ""); setDraft(community.vanityCode || ""); }, [community.id, community.vanityCode]);
  const base = `${location.origin}/invite/`;
  const value = draft.trim().toLowerCase();
  // Same rules as the server, so mistakes show while typing.
  const localError = !value ? "" : value.length < 2 ? "Your custom invite link must be at least 2 characters long." : !/^[a-z0-9_-]+$/.test(value) ? "Use only letters, numbers, dashes and underscores." : !community.verified && /m[o0]{2}t[e3]d/i.test(value) ? "Only verified servers can use “mooted” in custom invite links." : "";
  const save = async (code) => {
    setBusy(true); setError(""); setNotice("");
    const response = await fetch(`/api/communities/${community.id}/vanity-invite`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(data.error || "Could not save your invite link."); return; }
    setSaved(data.vanityCode || ""); setDraft(data.vanityCode || "");
    setNotice(data.vanityCode ? "Custom invite link saved." : "Custom invite link removed.");
  };
  const copy = () => navigator.clipboard?.writeText(base + saved).then(() => setNotice("Invite link copied."), () => {});
  return (
    <section className="engagement-section custom-invite-section">
      <h3>Custom Invite Link</h3>
      <p>Give people an easy-to-remember link to join your server. Anyone with the link can join, so make sure at least one text channel is open to all members.</p>
      <div className="custom-invite-panel">
        <label htmlFor={`custom-invite-${community.id}`}>Invite URL</label>
        <div className={`custom-invite-input${error || localError ? " invalid" : ""}`} onMouseDown={(event) => { if (event.target.tagName !== "INPUT") { event.preventDefault(); event.currentTarget.querySelector("input")?.focus(); } }}>
          <span>{base}</span>
          <input id={`custom-invite-${community.id}`} value={draft} maxLength={32} disabled={!canManage || busy} placeholder="your-server" autoComplete="off" spellCheck={false} onChange={(event) => { setDraft(event.target.value.replace(/\s+/g, "-")); setError(""); setNotice(""); }} onKeyDown={(event) => { if (event.key === "Enter" && value && !localError && value !== saved) save(value); }} />
        </div>
        {(error || localError) && <p className="custom-invite-error" role="alert">{error || localError}</p>}
        {notice && !error && <p className="custom-invite-notice" role="status">{notice}</p>}
        <footer>
          {saved && <button type="button" className="custom-invite-secondary" onClick={copy}>Copy link</button>}
          {saved && canManage && <button type="button" className="custom-invite-secondary" disabled={busy} onClick={() => save("")}>Remove</button>}
          {canManage && <button type="button" className="custom-invite-save" disabled={busy || !value || Boolean(localError) || value === saved} onClick={() => save(value)}>{busy ? "Saving…" : "Save link"}</button>}
        </footer>
      </div>
    </section>
  );
}

function CommunitySetup({ detail, save }) {
  const stored = detail.community.settings || {},
    textChannels = detail.channels.filter((channel) => channel.kind === "text"),
    defaultChannel = textChannels.find((channel) => !channel.announcement) || textChannels[0] || null;
  const initial = React.useMemo(() => ({
    welcomeMessages: stored.welcomeMessages !== undefined ? stored.welcomeMessages !== false : !stored.hideJoinMessages,
    systemChannelId: Number(stored.systemChannelId) || Number(defaultChannel?.id) || null,
    autoRoleIds: (Array.isArray(stored.autoRoleIds) ? stored.autoRoleIds : []).map(Number),
    rulesChannelId: Number(stored.rulesChannelId) || null,
    updatesChannelId: Number(stored.updatesChannelId) || null,
    hideOfflineMembers: Boolean(stored.hideOfflineMembers),
  }), [JSON.stringify(stored), defaultChannel?.id]);
  const [settings, setSettings] = React.useState(initial),
    [saving, setSaving] = React.useState(false),
    [error, setError] = React.useState("");
  React.useEffect(() => setSettings(initial), [initial]);
  const owner = Boolean(detail.community.owner),
    mayAssign = owner || Boolean(detail.permissions?.manageRoles),
    rank = owner ? Infinity : Number(detail.viewerRank) || 0,
    roles = (detail.roles || []).filter((role) => role.name !== "@everyone"),
    assignable = (role) => mayAssign && (owner || Number(role.position) < rank),
    dirty = JSON.stringify(settings) !== JSON.stringify(initial),
    set = (key, value) => setSettings((current) => ({ ...current, [key]: value }));
  const toggleRole = (role) => {
    if (!assignable(role)) return;
    set("autoRoleIds", settings.autoRoleIds.includes(Number(role.id))
      ? settings.autoRoleIds.filter((id) => id !== Number(role.id))
      : [...settings.autoRoleIds, Number(role.id)]);
  };
  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      await save(settings);
    } catch (error) {
      setError(error.message || "Could not save these settings.");
    } finally {
      setSaving(false);
    }
  };
  const reset = () => {
    setSettings(initial);
    setError("");
  };
  return (
    <>
      <div className="community-setup community-engagement">
        <header className="engagement-intro">
          <p>Choose where members read the rules and where your team receives community updates.</p>
        </header>
        <section className="engagement-section community-setup-channels">
          <h3>Community channels</h3>
          <p>Point members to your rules and keep moderators up to date.</p>
          <div className="engagement-row">
            <span><b>Read rules</b><small>Where members find your server rules and guidelines.</small></span>
            <CommunityChannelSelect
              value={settings.rulesChannelId}
              channels={textChannels.filter((channel) => !channel.announcement)}
              onChange={(rulesChannelId) => set("rulesChannelId", rulesChannelId)}
            />
          </div>
          <div className="engagement-row">
            <span><b>Community updates channel</b><small>Where Mooted sends important updates for moderators and admins.</small></span>
            <CommunityChannelSelect
              value={settings.updatesChannelId}
              channels={textChannels}
              onChange={(updatesChannelId) => set("updatesChannelId", updatesChannelId)}
            />
          </div>
        </section>
        <section className="engagement-section">
          <h3>System messages</h3>
          <p>Choose which automatic messages Mooted posts in your server.</p>
          <label className="server-switch">
            <input type="checkbox" checked={settings.welcomeMessages} onChange={(event) => set("welcomeMessages", event.target.checked)} />
            <span><b>Send a random welcome message when someone joins this server.</b><small>A friendly line with their name is posted in the system messages channel.</small></span>
          </label>
          <div className="engagement-row">
            <span><b>System messages channel</b><small>The channel where welcome messages are posted.</small></span>
            <CommunityChannelSelect
              value={settings.systemChannelId}
              channels={textChannels}
              onChange={(systemChannelId) => set("systemChannelId", systemChannelId)}
            />
          </div>
        </section>
        <section className="engagement-section">
          <h3>Member list</h3>
          <p>Choose who appears in the list on the right of your channels.</p>
          <label className={`server-switch${detail.community.offlineMembersLocked ? " disabled" : ""}`}>
            <input type="checkbox" checked={!settings.hideOfflineMembers} disabled={detail.community.offlineMembersLocked} onChange={(event) => set("hideOfflineMembers", !event.target.checked)} />
            <span><b>Show offline members</b><small>{detail.community.offlineMembersLocked ? `Servers with ${OFFLINE_MEMBERS_LIMIT} or more members only show people who are online. This keeps Mooted fast. You can still search for and mention everyone.` : "When this is off, only people who are online appear. You can still search for and mention everyone."}</small></span>
          </label>
        </section>
        <section className="engagement-section">
          <h3>Auto roles</h3>
          <p>
            New members get these roles as soon as they join.
            {mayAssign ? " You can only choose roles below your highest role." : " You need the Manage Roles permission to change them."}
          </p>
          {roles.length ? (
            <div className="auto-role-list">
              {roles.map((role) => {
                const selected = settings.autoRoleIds.includes(Number(role.id)), allowed = assignable(role);
                return (
                  <label key={role.id} className={`auto-role-option${selected ? " selected" : ""}${allowed ? "" : " locked"}`} title={allowed ? undefined : "This role is at or above your highest role."}>
                    <input type="checkbox" checked={selected} disabled={!allowed} onChange={() => toggleRole(role)} />
                    <RoleMark role={role} colour={role.color && role.color !== "#ffffff" ? role.color : "var(--set-faint, #8d8d96)"} />
                    <span>{role.name}</span>
                    {!allowed && <LockKeyhole aria-hidden="true" />}
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="empty-inline">Create a role in Roles to assign it automatically.</p>
          )}
        </section>
      </div>
      {dirty && (
        <SaveBar className="channel-unsaved-bar" error={error} busy={saving} onUndo={reset} onSave={submit}/>
      )}
    </>
  );
}

export function CommunityOverview({ detail, save, saved, reload }) {
  const initial = {
    name: detail.community.name,
    description: detail.community.description || "",
    settings: detail.community.settings || {},
  };
  const [draft, setDraft] = React.useState(initial),
    [saving, setSaving] = React.useState(false),
    [iconFile, setIconFile] = React.useState(null),
    [iconPreview, setIconPreview] = React.useState(""),
    [removeIcon, setRemoveIcon] = React.useState(false),
    [bannerFile, setBannerFile] = React.useState(null),
    [bannerPreview, setBannerPreview] = React.useState(""),
    [removeBanner, setRemoveBanner] = React.useState(false),
    [invite, setInvite] = React.useState({ file: null, preview: "", remove: false }),
    [crop, setCrop] = React.useState(null),
    [error, setError] = React.useState("");
  React.useEffect(() => {
    setDraft(initial);
    setIconFile(null);
    setIconPreview("");
    setRemoveIcon(false);
    setBannerFile(null);
    setBannerPreview("");
    setRemoveBanner(false);
    setInvite({ file: null, preview: "", remove: false });
    setError("");
  }, [
    detail.community.name,
    detail.community.description,
    detail.community.iconUrl,
    detail.community.bannerUrl,
    detail.community.inviteBackgroundUrl,
    JSON.stringify(detail.community.settings),
  ]);
  React.useEffect(
    () => () => {
      if (iconPreview) URL.revokeObjectURL(iconPreview);
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    },
    [iconPreview, bannerPreview],
  );
  React.useEffect(() => () => {
    if (invite.preview) URL.revokeObjectURL(invite.preview);
  }, [invite.preview]);
  const dirty =
      Boolean(invite.file) ||
      invite.remove ||
      Boolean(iconFile) ||
      removeIcon ||
      Boolean(bannerFile) ||
      removeBanner ||
      JSON.stringify(draft) !== JSON.stringify(initial),
    updateSettings = (key, value) =>
      setDraft((current) => ({
        ...current,
        settings: { ...current.settings, [key]: value },
      }));
  const chooseIcon = (file) => {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        file.type,
      )
    ) {
      setError("Choose a JPG, JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Community icons must be 3 MB or smaller.");
      return;
    }
    setCrop({ file, type: "icon" });
    setError("");
  };
  const chooseBanner = (file) => {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        file.type,
      )
    ) {
      setError("Choose a JPG, JPEG, PNG, WebP, or GIF banner.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Community banners must be 8 MB or smaller.");
      return;
    }
    setCrop({ file, type: "banner" });
    setError("");
  };
  const chooseInvite = (file) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) return setError("Choose a JPG, JPEG, PNG, WebP, or GIF image.");
    if (file.size > 8 * 1024 * 1024) return setError("Invite backgrounds must be 8 MB or smaller.");
    setCrop({ file, type: "invite" });
    setError("");
  };
  const acceptCrop = (file) => {
    if (crop.type === "invite") {
      setInvite({ file, preview: URL.createObjectURL(file), remove: false });
    } else if (crop.type === "icon") {
      if (iconPreview) URL.revokeObjectURL(iconPreview);
      setIconFile(file);
      setIconPreview(URL.createObjectURL(file));
      setRemoveIcon(false);
    } else {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
      setRemoveBanner(false);
    }
    setCrop(null);
  };
  const reset = () => {
    if (iconPreview) URL.revokeObjectURL(iconPreview);
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setDraft(initial);
    setIconFile(null);
    setIconPreview("");
    setRemoveIcon(false);
    setBannerFile(null);
    setBannerPreview("");
    setRemoveBanner(false);
    setInvite({ file: null, preview: "", remove: false });
    setError("");
  };
  const saveAll = async () => {
    setSaving(true);
    setError("");
    if (removeIcon) {
      const response = await fetch(
        `/api/communities/${detail.community.id}/icon`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Could not remove this icon.");
        setSaving(false);
        return;
      }
    } else if (iconFile) {
      const body = new FormData();
      body.append("icon", iconFile);
      const response = await fetch(
        `/api/communities/${detail.community.id}/icon`,
        { method: "POST", body },
      );
      if (!response.ok) {
        setError(
          (await response.json().catch(() => ({}))).error ||
            "Could not upload this icon.",
        );
        setSaving(false);
        return;
      }
    }
    if (removeBanner) {
      const response = await fetch(
        `/api/communities/${detail.community.id}/banner`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Could not remove this banner.");
        setSaving(false);
        return;
      }
    } else if (bannerFile) {
      const body = new FormData();
      body.append("banner", bannerFile);
      const response = await fetch(
        `/api/communities/${detail.community.id}/banner`,
        { method: "POST", body },
      );
      if (!response.ok) {
        setError(
          (await response.json().catch(() => ({}))).error ||
            "Could not upload this banner.",
        );
        setSaving(false);
        return;
      }
    }
    if (invite.remove || invite.file) {
      const body = invite.remove ? undefined : new FormData();
      if (body) body.append("image", invite.file);
      const response = await fetch(`/api/communities/${detail.community.id}/invite-background/image`, { method: body ? "POST" : "DELETE", body });
      if (!response.ok) {
        setError((await response.json().catch(() => ({}))).error || "Could not save this invite background.");
        setSaving(false);
        return;
      }
    }
    await save(draft);
    setSaving(false);
    setInvite({ file: null, preview: "", remove: false });
    setIconFile(null);
    setIconPreview("");
    setRemoveIcon(false);
    setBannerFile(null);
    setBannerPreview("");
    setRemoveBanner(false);
    await reload();
  };
  const shownIcon = removeIcon ? "" : iconPreview || detail.community.iconUrl;
  const shownBanner = removeBanner
    ? ""
    : bannerPreview || detail.community.bannerUrl;
  const shownInvite = invite.remove ? "" : invite.preview || detail.community.inviteBackgroundUrl;
  const setField = (key, value) =>
    setDraft((current) => ({ ...current, [key]: value }));
  return (
    <>
      <div className="community-overview">
        <h2>Branding</h2>
        <span className="community-branding-label">Icon</span>
        <div className="branding-row">
          <div className="community-icon-preview">
            {shownIcon ? (
              <img src={shownIcon} alt="" />
            ) : (
              detail.community.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <div className="branding-actions">
              <label className="branding-upload">
                Upload icon
                <input
                  hidden
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    chooseIcon(event.target.files[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              {(shownIcon || detail.community.iconUrl) && (
                <button
                  type="button"
                  className="branding-remove"
                  onClick={() => {
                    if (iconPreview) URL.revokeObjectURL(iconPreview);
                    setIconFile(null);
                    setIconPreview("");
                    setRemoveIcon(true);
                  }}
                >
                  Remove icon
                </button>
              )}
            </div>
            <small>JPG, JPEG, PNG, WebP, or GIF. Automatically compressed to 512 &times; 512 when saved.</small>
          </div>
        </div>
        <label>
          Name
          <input
            value={draft.name}
            onChange={(event) => setField("name", event.target.value)}
          />
        </label>
        <span className="community-branding-label">Banner</span>
        <div className="branding-banner-row">
          <div className="community-banner-preview">
            {shownBanner ? (
              <img src={shownBanner} alt="Community banner preview" />
            ) : (
              <span>No banner</span>
            )}
          </div>
          <div>
            <div className="branding-actions">
              <label className="branding-upload">
                Upload banner
                <input
                  hidden
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    chooseBanner(event.target.files[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              {shownBanner && (
                <button
                  type="button"
                  className="branding-remove"
                  onClick={() => {
                    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
                    setBannerFile(null);
                    setBannerPreview("");
                    setRemoveBanner(true);
                  }}
                >
                  Remove banner
                </button>
              )}
            </div>
            <small>Recommended 16:9. Images are cropped and compressed to 960 &times; 540.</small>
          </div>
        </div>
        <span className="community-branding-label">Invite background</span>
        <div className="branding-banner-row">
          <div className="community-banner-preview">
            {shownInvite ? <img src={shownInvite} alt="Invite background preview" /> : <span>{shownBanner ? "Uses your banner" : "No background"}</span>}
          </div>
          <div>
            <div className="branding-actions">
              <label className="branding-upload">
                Upload background
                <input
                  hidden
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    chooseInvite(event.target.files[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              {shownInvite && (
                <button type="button" className="branding-remove" onClick={() => setInvite({ file: null, preview: "", remove: Boolean(detail.community.inviteBackgroundUrl) })}>
                  Remove background
                </button>
              )}
            </div>
            <small>Shown behind your invite page and Discovery preview. Recommended 1920 &times; 1080. Without one, your banner is used.</small>
          </div>
        </div>
        <label>
          Description
          <textarea
            value={draft.description}
            onChange={(event) => setField("description", event.target.value)}
            maxLength="300"
          />
        </label>
        <CustomInviteLink community={detail.community} canManage={Boolean(detail.community.owner || detail.permissions?.manageCommunity)} />
        <h2>Default notifications</h2>
        <label>
          Default notification settings
          <MootedSelect
            value={draft.settings.defaultNotifications || "mentions"}
            onChange={(event) =>
              updateSettings("defaultNotifications", event.target.value)
            }
          >
            <option value="all">All messages</option>
            <option value="mentions">Only @mentions</option>
            <option value="none">Nothing</option>
          </MootedSelect>
        </label>
      </div>
      {dirty && (
        <SaveBar className="channel-unsaved-bar" error={error} busy={saving} canSave={draft.name.trim().length >= 2} onUndo={reset} onSave={saveAll}/>
      )}
      {crop && (
        <CommunityImageCropModal
          file={crop.file}
          type={crop.type}
          onCancel={() => setCrop(null)}
          onDone={acceptCrop}
        />
      )}
    </>
  );
  /*
  return <><div className="community-overview"><h2>Branding</h2><div className="branding-row"><div className="community-icon-preview">{shownIcon?<img src={shownIcon} alt=""/>:detail.community.name.slice(0,2).toUpperCase()}</div><div><label className="branding-upload">Upload icon<input hidden type="file" accept="image/png,image/jpeg,image/gif,.jpg,.jpeg,.png,.gif" onChange={e=>chooseIcon(e.target.files[0])}/></label><small>PNG, JPEG, JPG, or GIF. Automatically compressed to 512 × 512 when saved.</small></div></div><label>NAME<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>DESCRIPTION<textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value)} maxLength="300"/></label><h2>Default notifications</h2><label>DEFAULT NOTIFICATION SETTINGS<MootedSelect value={draft.settings.defaultNotifications||'mentions'} onChange={e=>updateSettings('defaultNotifications',e.target.value)}><option value="all">All messages</option><option value="mentions">Only @mentions</option><option value="none">Nothing</option></MootedSelect></label></div>{dirty&&<SaveBar className="channel-unsaved-bar" error={error} busy={saving} canSave={draft.name.trim().length>=2} onUndo={reset} onSave={saveAll}/>}</>
  */
}

function CommunityModeration({ detail, settings, save }) {
  const [error,setError]=React.useState("");
  const update = (key, value) => save({ [key]: value });
  const updateControl=(key,value)=>{setError("");update(key,value).catch(error=>setError(error.message))};
  const canChange2fa =
    detail.community.owner &&
    (detail.currentUserTwoFactorEnabled ||
      Boolean(settings.requireModerator2fa));
  const verificationLevels=[
    ["none","None","No verification is required."],
    ["low","Low","Members need a verified email address."],
    ["medium","Medium","Accounts must be at least 5 minutes old."],
    ["high","High","Members must have been in the server for at least 10 minutes."],
  ];
  const verification=settings.verification||"none";
  return (
    <div className="community-moderation safety-setup">
      {error&&<p role="alert">{error}</p>}
      <SafetySection id="safety-verification" title="Member verification" description="Choose what members must have before they can participate in this server.">
        <fieldset className="safety-verification-options" aria-label="Verification level">
          {verificationLevels.map(([value,label,description])=><label key={value}>
            <input type="radio" name="safety-verification-level" value={value} checked={verification===value} onChange={()=>updateControl("verification",value)}/>
            <span><b>{label}</b><small>{description}</small></span>
          </label>)}
        </fieldset>
      </SafetySection>
      <SafetySection id="safety-moderators" title="2FA requirement" description="Require two-factor authentication for moderators before they can take sensitive actions.">
        <SafetyRow title="Require 2FA for moderation actions" description={!detail.community.owner?"Only the community owner can change this setting.":!detail.currentUserTwoFactorEnabled&&!settings.requireModerator2fa?"Enable 2FA on your own account before turning this on.":"Moderators need 2FA to ban, kick, time out or remove messages."}>
          <input type="checkbox" role="switch" aria-label="Require 2FA for moderation actions" checked={Boolean(settings.requireModerator2fa)} disabled={!canChange2fa} onChange={(e) => updateControl("requireModerator2fa", e.target.checked)}/>
        </SafetyRow>
      </SafetySection>
    </div>
  );
}

function CommunityMembers({ detail, reload }) {
  const [query, setQuery] = React.useState("");
  return (
    <div className="community-members-settings">
      <header>
        <div>
          <h2>Recent members</h2>
          <p>
            Showing {formatNumber(detail.members.length)} total member
            {detail.members.length === 1 ? "" : "s"}
          </p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username or ID"
        />
      </header>
      <div className="members-table">
        <b>NAME</b>
        <b>MEMBER SINCE</b>
        <b>ROLES</b>
        {detail.members
          .filter((member) =>
            `${member.displayName} ${member.username} ${member.publicId}`
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map((member) => (
            <React.Fragment key={member.id}>
              <span className="member-cell">
                <UserAvatar user={member} className="community-member-avatar" />
                <span>
                  <b>
                    {member.displayName}
                    {member.role === "owner" && " 👑"}
                  </b>
                  <small>@{member.username}</small>
                </span>
              </span>
              <span>{localDate(member.joinedAt).toLocaleDateString()}</span>
              <span className="member-role-list">
                {detail.roles
                  .filter((role) => role.name !== "@everyone")
                  .map((role) => (
                    <label key={role.id}>
                      <input
                        type="checkbox"
                        checked={member.roleIds.includes(role.id)}
                        disabled={isOwnBotRole(role, member) && member.roleIds.includes(role.id)}
                        onChange={async (e) => {
                          const roleIds = e.target.checked
                            ? [...member.roleIds, role.id]
                            : member.roleIds.filter((id) => id !== role.id);
                          await fetch(
                            `/api/communities/${detail.community.id}/members/${member.id}`,
                            {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ roleIds }),
                            },
                          );
                          await reload();
                        }}
                      />
                      <i style={{ background: role.color }} />
                      {role.name}
                    </label>
                  ))}
              </span>
            </React.Fragment>
          ))}
      </div>
    </div>
  );
}

function CommunityAuditLog({ detail }) {
  const [entries, setEntries] = React.useState([]),
    [actions, setActions] = React.useState([]),
    [action, setAction] = React.useState(""),
    [actorId, setActorId] = React.useState(""),
    [search, setSearch] = React.useState(""),
    [debounced, setDebounced] = React.useState(""),
    [loading, setLoading] = React.useState(true),
    [hasMore, setHasMore] = React.useState(false),
    [error, setError] = React.useState("");
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const load = React.useCallback(
    async (append = false) => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ limit: "50" });
      if (action) params.set("action", action);
      if (actorId) params.set("actorId", actorId);
      if (debounced) params.set("search", debounced);
      if (append && entries.length) params.set("before", entries.at(-1).id);
      const response = await fetch(
          `/api/communities/${detail.community.id}/audit-log?${params}`,
        ),
        data = await response.json().catch(() => ({}));
      setLoading(false);
      if (!response.ok) {
        setError(data.error || "Could not load the audit log.");
        return;
      }
      setEntries((current) =>
        append ? [...current, ...data.entries] : data.entries || [],
      );
      setActions(data.actions || []);
      setHasMore(Boolean(data.hasMore));
    },
    [
      detail.community.id,
      action,
      actorId,
      debounced,
      entries.length ? entries.at(-1)?.id : null,
    ],
  );
  React.useEffect(() => {
    setEntries([]);
    load(false);
  }, [detail.community.id, action, actorId, debounced]);
  const labels = {
    COMMUNITY_CREATE: "Created the community",
    COMMUNITY_UPDATE: "Updated community settings",
    COMMUNITY_ICON_UPDATE: "Changed the community icon",
    COMMUNITY_ICON_REMOVE: "Removed the community icon",
    COMMUNITY_INVITE_BACKGROUND_UPDATE: "Changed the invite background",
    COMMUNITY_INVITE_BACKGROUND_REMOVE: "Removed the invite background",
    MEMBER_JOIN: "Joined the community",
    MEMBER_KICK: "Removed a member",
    MEMBER_PRUNE: "Pruned inactive members",
    MEMBER_BAN: "Banned a member",
    MEMBER_TIMEOUT: "Timed out",
    MEMBER_TIMEOUT_REMOVE: "Removed the timeout from",
    MEMBER_UNBAN: "Removed a ban",
    MEMBER_ROLES_UPDATE: "Updated member roles",
    OWNERSHIP_TRANSFER: "Transferred ownership",
    ROLE_CREATE: "Created a role",
    ROLE_UPDATE: "Updated a role",
    ROLE_DELETE: "Deleted a role",
    CHANNEL_CREATE: "Created a channel",
    CHANNEL_UPDATE: "Updated a channel",
    CHANNEL_DELETE: "Deleted a channel",
    CHANNEL_PERMISSIONS_UPDATE: "Updated channel permissions",
    CATEGORY_CREATE: "Created a category",
    CATEGORY_UPDATE: "Updated a category",
    CATEGORY_DELETE: "Deleted a category",
    INVITE_CREATE: "Created an invite",
    INVITE_REVOKE: "Revoked an invite",
    INVITES_PAUSE: "Paused invites",
    INVITES_RESUME: "Turned invites back on",
    EXPRESSION_CREATE: "Added an expression",
    TEMPLATE_CREATE: "Created a template",
    TEMPLATE_UPDATE: "Updated a template",
    TEMPLATE_SYNC: "Synced a template",
    TEMPLATE_DELETE: "Deleted a template",
  };
  return (
    <div className="audit-settings">
      <header>
        <div>
          <h2>Audit log</h2>
          <p>
            Review moderation and community-management changes. Entries cannot
            be edited or deleted.
          </p>
        </div>
      </header>
      <div className="audit-filters">
        <label className="audit-search settings-search-field">
          <Search />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search the audit log"
            aria-label="Search audit log"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X />
            </button>
          )}
        </label>
        <MootedSelect
          value={actorId}
          onChange={(event) => setActorId(event.target.value)}
        >
          <option value="">All members</option>
          {detail.members.map((member) => (
            <option value={member.id} key={member.id}>
              {member.displayName}
            </option>
          ))}
        </MootedSelect>
        <MootedSelect
          value={action}
          onChange={(event) => setAction(event.target.value)}
        >
          <option value="">All actions</option>
          {actions.map((value) => (
            <option value={value} key={value}>
              {labels[value] || value.replaceAll("_", " ").toLowerCase()}
            </option>
          ))}
        </MootedSelect>
      </div>
      {error && <div className="server-dialog-error">{error}</div>}
      <div className="audit-list">
        {entries.map((entry) => (
          <article key={entry.id}>
            <UserAvatar user={entry} className="audit-avatar" />
            <span>
              <b>{entry.displayName}</b>
              <p>
                {labels[entry.action] ||
                  entry.action.replaceAll("_", " ").toLowerCase()}
                {entry.target && (
                  <>
                    {" "}
                    <strong>{entry.target}</strong>
                  </>
                )}
              </p>
              {entry.details && <small>{entry.details}</small>}
            </span>
            <time>{localDate(entry.createdAt).toLocaleString()}</time>
          </article>
        ))}
        {!loading && !entries.length && (
          <div className="audit-empty">
                        <b>No audit entries found</b>
            <p>Try changing your filters.</p>
          </div>
        )}
      </div>
      {loading && <div className="audit-loading">Loading audit log…</div>}
      {hasMore && !loading && (
        <button className="audit-load-more" onClick={() => load(true)}>
          Load older entries
        </button>
      )}
    </div>
  );
}

function CommunityTemplates({ detail }) {
  const [templates, setTemplates] = React.useState(null),
    [previewCode, setPreviewCode] = React.useState(""),
    [name, setName] = React.useState(""),
    [description, setDescription] = React.useState(""),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(""),
    [copied, setCopied] = React.useState("");
  const load = React.useCallback(async () => {
    const response = await fetch(
        `/api/communities/${detail.community.id}/templates`,
      ),
      data = await response.json().catch(() => ({}));
    if (response.ok) setTemplates(data.templates || []);
    else setError(data.error || "Could not load templates.");
  }, [detail.community.id]);
  useLiveEffect(() => { load(); }, [load]);
  const create = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch(
        `/api/communities/${detail.community.id}/templates`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description }),
        },
      ),
      data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      if (response.status === 409) await load();
      setError(data.error || "Could not create this template.");
      return;
    }
    setTemplates([data.template]);
    setName("");
    setDescription("");
  };
  const update = async (template, changes) => {
    setBusy(true);
    setError("");
    const response = await fetch(
      `/api/communities/${detail.community.id}/templates/${template.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      },
    );
    setBusy(false);
    if (!response.ok) {
      setError(
        (await response.json().catch(() => ({}))).error ||
          "Could not update this template.",
      );
      return;
    }
    await load();
  };
  const remove = async (template) => {
    if (
      !await confirmDeletion({title:'Delete template',text:<>Are you sure you want to delete the template <b>“{template.name}”</b>? Servers already made with it will not be affected.</>})
    )
      return;
    setBusy(true);
    const response = await fetch(
      `/api/communities/${detail.community.id}/templates/${template.id}`,
      { method: "DELETE" },
    );
    setBusy(false);
    if (response.ok) await load();
    else setError("Could not delete this template.");
  };
  const copy = async (template) => {
    const url = `${location.origin}/template/${template.code}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      setError("Could not copy the link. Select the link to copy it manually.");
      return;
    }
    setCopied(template.code);
    setTimeout(() => setCopied(""), 1300);
  };
  return (
    <div className="template-workspace">
      <div className="template-intro">
        <p>Share your server setup with a reusable template link.</p>
        <p>Anyone with the link can start a new server with the same channels, roles, permissions, and default settings.</p>
      </div>
      <div className="template-copy-guide">
        <section>
          <h2>Included in the template</h2>
          <ul>
            <li>Categories, channels, and channel topics</li>
            <li>Roles and permissions</li>
            <li>Default server settings</li>
          </ul>
        </section>
        <section>
          <h2>Stays with the original server</h2>
          <ul>
            <li>Messages and uploads</li>
            <li>Members and bots</li>
            <li>Server icon and banner</li>
          </ul>
        </section>
      </div>
      {error && <p className="server-dialog-error" role="alert">{error}</p>}
      {templates?.length === 0 && <form className="template-generator" onSubmit={create}>
        <label>
          Template title
          <input value={name} onChange={(event) => setName(event.target.value)} minLength="2" maxLength="100" placeholder="e.g. Study group" required />
        </label>
        <label>
          Description <small>(optional)</small>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength="300" placeholder="What is this server set up for?" />
        </label>
        <button className="template-primary" disabled={busy || name.trim().length < 2}>
          {busy ? "Working?" : "Generate template"}
        </button>
      </form>}
      {templates?.length > 0 && (
        <section className="template-library" aria-label="Saved templates">
          <h2>{templates.length === 1 ? "Active template" : "Existing templates"}</h2>
          {templates.map((template) => (
            <article key={template.id}>
              <h3>{template.name}</h3>
              {template.description && <p>{template.description}</p>}
              <small>Used {template.usageCount} {template.usageCount === 1 ? "time" : "times"} {"\u00b7"} Updated {new Date(template.updatedAt).toLocaleDateString()}</small>
              <div className="template-link-field">
                <input type="url" aria-label="Template link" readOnly value={location.origin + "/template/" + template.code} onFocus={(event) => event.target.select()} />
                <button className="template-primary" onClick={() => copy(template)}>{copied === template.code ? "Copied" : "Copy link"}</button>
              </div>
              <div className="template-actions">
                <button className="danger" disabled={busy} onClick={() => remove(template)}>Delete</button>
                <button disabled={busy} onClick={() => update(template, { sync: true })}>Sync with server</button>
                <button onClick={() => setPreviewCode(template.code)}>Preview</button>
              </div>
            </article>
          ))}
        </section>
      )}
      {previewCode && createPortal(
        <CommunityTemplatePage code={previewCode} withApp={false} onClose={() => setPreviewCode("")} />,
        document.body,
      )}
    </div>
  );
}

function CommunityBans({ records, detail, refresh }) {
  const [query, setQuery] = React.useState("");
  const [removeTarget, setRemoveTarget] = React.useState(null);
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState("");
  const safeRecords = Array.isArray(records) ? records : [];
  const filtered = safeRecords.filter(
    (record) =>
      record &&
      `${record.displayName || ""} ${record.username || ""} ${record.reason || ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const removeBan = async () => {
    if (!removeTarget) return;
    setWorking(true);
    setError("");
    const response = await fetch(
      `/api/communities/${detail.community.id}/bans/${removeTarget.userId}`,
      { method: "DELETE" },
    );
    setWorking(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || "Could not remove this ban.");
      return;
    }
    setRemoveTarget(null);
    refresh?.();
  };
  return (
    <>
      <div className="ban-settings-v2">
        <header className="ban-settings-heading">
          <div>
            <h2>Banned members</h2>
            <p>
              People on this list cannot rejoin this community until their ban
              is removed.
            </p>
          </div>
        </header>
        <label className="ban-settings-search settings-search-field">
          <Search />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search banned members"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search">
              <X />
            </button>
          )}
        </label>
        {filtered.length > 0 ? (
          <div className="ban-settings-list">
            {filtered.map((record) => (
              <article key={record.userId}>
                <UserAvatar user={record} className="ban-settings-avatar" />
                <div className="ban-settings-person">
                  <b>{record.displayName}</b>
                  <small>{record.username}</small>
                </div>
                <div className="ban-settings-reason">
                  <small>REASON</small>
                  <span>{record.reason || "No reason provided"}</span>
                </div>
                <time>
                  <small>BANNED</small>
                  {localDate(record.createdAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
                <button
                  className="ban-settings-remove"
                  onClick={() => {
                    setError("");
                    setRemoveTarget(record);
                  }}
                >
                  Remove ban
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="ban-settings-empty">
                        <b>{query ? "No matching bans" : "No banned members"}</b>
            <p>
              {query
                ? "Try searching by another name, username, or reason."
                : "When somebody is banned from this community, they’ll appear here."}
            </p>
          </div>
        )}
      </div>
      {removeTarget && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setRemoveTarget(null)
          }
        >
          <section className="delete-channel-dialog unban-dialog">
            <header>
              <h2>Remove ban</h2>
              <button aria-label="Close" onClick={() => setRemoveTarget(null)}>
                <X />
              </button>
            </header>
            <div className="unban-member">
              <UserAvatar user={removeTarget} className="ban-settings-avatar" />
              <span>
                <b>{removeTarget.displayName}</b>
                <small>{removeTarget.username}</small>
              </span>
            </div>
            <p>
              Remove the ban for <b>{removeTarget.displayName}</b>? They will be
              able to rejoin {detail.community.name} using an invite.
            </p>
            {error && <div className="server-dialog-error">{error}</div>}
            <footer>
              <button onClick={() => setRemoveTarget(null)}>Cancel</button>
              <button disabled={working} onClick={removeBan}>
                {working ? "Removing…" : "Remove ban"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

// Stops anyone new from joining, for example during a raid. Links are kept and work again once it is turned off.
function PauseInvites({detail,onChanged}){
  const stored=Boolean(detail.community.settings?.invitesPaused),[paused,setPaused]=React.useState(stored),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  React.useEffect(()=>setPaused(stored),[stored]);
  if(!(detail.community.owner||detail.permissions?.administrator||detail.permissions?.manageCommunity))return paused?<p className="pause-invites on"><CirclePause/><span><b>Invites are paused</b><small>Nobody new can join until a manager turns them back on.</small></span></p>:null;
  const change=async next=>{
    if(busy)return;setBusy(true);setError('');setPaused(next);
    try{
      const response=await fetch(`/api/communities/${detail.community.id}/invites-paused`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({paused:next})});
      if(!response.ok)throw new Error((await response.json().catch(()=>({}))).error||'Could not change this. Try again.');
      onChanged?.();
    }catch(failure){setPaused(!next);setError(failure.message)}finally{setBusy(false)}
  };
  return <div className={`chset pause-invites${paused?' on':''}`}><CirclePause/><span><b>{paused?'Invites are paused':'Pause invites'}</b><small>{paused?'Nobody new can join. Your links will work again when you turn this off.':'Stop anyone new from joining, for example during a raid. Your links are kept.'}</small>{error&&<small className="pause-invites-error" role="alert">{error}</small>}</span><Switch label="Pause invites" checked={paused} onChange={change}/></div>;
}

function CommunityRecords({ type, records = [], detail, refresh }) {
  const labels = { invites: "Invites", bans: "Banned members" };
  const [revoked, setRevoked] = React.useState([]),
    [revokeTarget, setRevokeTarget] = React.useState(null),
    [working, setWorking] = React.useState(false),
    [createOpen, setCreateOpen] = React.useState(false),
    [expiresDays, setExpiresDays] = React.useState(7),
    [maxUses, setMaxUses] = React.useState(0),
    [temporary, setTemporary] = React.useState(false),
    [channelId, setChannelId] = React.useState(
      detail.channels.find((channel) => channel.kind === "text")?.id || "",
    );
  const safeRecords = Array.isArray(records) ? records : [];
  const [expiryTick, setExpiryTick] = React.useState(0);
  const now = Date.now();
  let nextExpiry = Infinity;
  const visible = type === "invites" ? safeRecords.filter((record) => {
    if (!record || revoked.includes(record.id)) return false;
    if (record.maxUses > 0 && record.uses >= record.maxUses) return false;
    if (!record.expiresAt) return true;
    const expiry = Date.parse(record.expiresAt);
    if (!(expiry > now)) return false;
    nextExpiry = Math.min(nextExpiry, expiry);
    return true;
  }) : safeRecords;
  React.useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return;
    const delay = Math.max(0, Math.min(nextExpiry - Date.now(), 2_147_483_647));
    const timer = setTimeout(() => setExpiryTick((tick) => tick + 1), delay);
    return () => clearTimeout(timer);
  }, [nextExpiry, expiryTick]);
  const revoke = async () => {
    setWorking(true);
    const response = await fetch(
      `/api/communities/${detail.community.id}/invites/${revokeTarget.id}`,
      { method: "DELETE" },
    );
    setWorking(false);
    if (response.ok) {
      setRevoked((value) => [...value, revokeTarget.id]);
      setRevokeTarget(null);
      refresh?.();
    }
  };
  const createInvite = async (event) => {
    event.preventDefault();
    setWorking(true);
    const response = await fetch(
      `/api/communities/${detail.community.id}/invite`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresDays, maxUses, temporary, channelId }),
      },
    );
    setWorking(false);
    if (response.ok) {
      setCreateOpen(false);
      refresh?.();
    }
  };
  const expiry = (record) =>
    !record.expiresAt
      ? "Never"
      : new Date(record.expiresAt) <= new Date()
        ? "Expired"
        : new Date(record.expiresAt).toLocaleString();
  if (type === "bans")
    return (
      <CommunityBans records={safeRecords} detail={detail} refresh={refresh} />
    );
  return (
    <>
      <div className="invite-settings-v2">
        <header>
          <div>
            <h2>Invites</h2>
            <p>
              Create invite links that anyone can use to join, and manage every
              active link.
            </p>
          </div>
          <button onClick={() => setCreateOpen(true)}>
            <Plus />
            Create Invite Link
          </button>
        </header>
        <PauseInvites detail={detail} onChanged={refresh}/>
        <section className="invite-summary">
          <div>
            <b>{visible.length}</b>
            <span>Active links</span>
          </div>
          <div>
            <b>
              {visible.reduce(
                (total, item) => total + Number(item.uses || 0),
                0,
              )}
            </b>
            <span>Total uses</span>
          </div>
          <div>
            <b>{visible.filter((item) => item.temporary).length}</b>
            <span>Temporary</span>
          </div>
        </section>
        <div className="invite-table">
          <div className="invite-table-head">
            <b>INVITER</b>
            <b>INVITE CODE</b>
            <b>USES</b>
            <b>EXPIRES</b>
            <b>CHANNEL</b>
            <b />
          </div>
          {visible.map((record) => (
            <article key={record.id}>
              <span className="invite-inviter">
                {record.inviterAvatar ? (
                  <img src={record.inviterAvatar} alt="" />
                ) : (
                  <UserRound />
                )}
                <b>{record.inviterName || "Unknown"}</b>
              </span>
              <code data-mobile-label="Invite code">{record.code}</code>
              <span data-mobile-label="Uses">
                {record.uses} / {record.maxUses || "∞"}
              </span>
              <span data-mobile-label="Expires">{expiry(record)}</span>
              <span>#{record.channelName || "general"}</span>
              <div>
                <button
                  title="Copy invite" aria-label="Copy invite link"
                  onClick={() =>
                    navigator.clipboard?.writeText(
                      `${location.origin}/invite/${record.code}`,
                    )
                  }
                >
                  <Copy />
                </button>
                <button
                  className="danger"
                  title="Revoke invite"
                  onClick={() => setRevokeTarget(record)}
                >
                  <Trash2 />
                </button>
              </div>
            </article>
          ))}
        </div>
        {visible.length === 0 && (
          <div className="records-empty">
                        <b>No active invite links</b>
            <p>Create a link to invite somebody to this community.</p>
          </div>
        )}
      </div>
      {createOpen && (
        <div
          className="server-dialog-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setCreateOpen(false)
          }
        >
          <form
            className="server-dialog create-invite-settings"
            onSubmit={createInvite}
          >
            <header>
              <h2>Create invite link</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X />
              </button>
            </header>
            <label>
              INVITE TO
              <MootedSelect
                value={channelId}
                onChange={(event) => setChannelId(Number(event.target.value))}
              >
                {(detail.channels || [])
                  .filter((channel) => channel.kind === "text")
                  .map((channel) => (
                    <option value={channel.id} key={channel.id}>
                      #{channel.name}
                    </option>
                  ))}
              </MootedSelect>
            </label>
            <label>
              EXPIRE AFTER
              <MootedSelect
                value={expiresDays}
                onChange={(event) => setExpiresDays(Number(event.target.value))}
              >
                <option value="1">1 day</option>
                <option value="7">7 days</option>
                <option value="30">30 days</option>
                <option value="0">Never</option>
              </MootedSelect>
            </label>
            <label>
              MAX NUMBER OF USES
              <MootedSelect
                value={maxUses}
                onChange={(event) => setMaxUses(Number(event.target.value))}
              >
                <option value="0">No limit</option>
                <option value="1">1 use</option>
                <option value="5">5 uses</option>
                <option value="10">10 uses</option>
                <option value="25">25 uses</option>
                <option value="100">100 uses</option>
              </MootedSelect>
            </label>
            <label className="server-switch">
              <span>
                <b>Grant temporary membership</b>
                <small>
                  Remove members automatically when they disconnect.
                </small>
              </span>
              <input
                type="checkbox"
                checked={temporary}
                onChange={(event) => setTemporary(event.target.checked)}
              />
            </label>
            <footer>
              <button type="button" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button disabled={working}>
                {working ? "Creating…" : "Create link"}
              </button>
            </footer>
          </form>
        </div>
      )}
      {revokeTarget && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setRevokeTarget(null)
          }
        >
          <section className="delete-channel-dialog">
            <header>
              <h2>Revoke invite link</h2>
              <button aria-label="Close" onClick={() => setRevokeTarget(null)}>
                <X />
              </button>
            </header>
            <p>
              Revoke invite <b>{revokeTarget.code}</b>? Anyone using this link
              will no longer be able to join.
            </p>
            <footer>
              <button onClick={() => setRevokeTarget(null)}>Cancel</button>
              <button disabled={working} onClick={revoke}>
                {working ? "Revoking…" : "Revoke invite"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
