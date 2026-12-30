// The Discover page: servers, apps and themes.
import React from 'react';
import {createPortal} from 'react-dom';
import {Palette, ChevronDown, X, Users, Search, CircleCheck, Compass, Gamepad2, Languages} from 'lucide-react';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {localDate} from '../local-date.js';
import {ThemeGallery} from '../theme-explore.jsx';
import {useDiscoverySurface, AppDiscoveryGallery, DiscoveryPhoneHead} from '../app-discovery.jsx';
import {THEMES_ENABLED} from '../features.js';
import {TagChip} from '../server-tags.jsx';
import {HoverBackground} from '../animated-media.jsx';
import {useLiveEffect} from '../live-updates.js';
import {UserAvatar} from './user-avatar.jsx';

export const discoveryCategories = [
  ["all", "All"],
  ["gaming", "Gaming"],
  ["social", "Social"],
  ["entertainment", "Entertainment"],
  ["education", "Education"],
  ["technology", "Technology"],
  ["other", "Other"],
];
export const discoveryLanguages = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Italian",
  "Dutch",
  "Polish",
  "Swedish",
  "Norwegian",
  "Danish",
  "Finnish",
  "Czech",
  "Romanian",
  "Hungarian",
  "Greek",
  "Turkish",
  "Russian",
  "Ukrainian",
  "Arabic",
  "Hebrew",
  "Hindi",
  "Bengali",
  "Urdu",
  "Chinese",
  "Japanese",
  "Korean",
  "Vietnamese",
  "Thai",
  "Indonesian",
  "Malay",
  "Filipino",
  "Other",
];
const discoveryCategoryGroup = (value) =>
  ["music", "content-creator", "anime-manga", "movies-tv"].includes(value)
    ? "entertainment"
    : value === "science-technology"
      ? "technology"
      : value;

export function DiscoverySelect({
  value,
  onChange,
  options,
  disabled = false,
  icon: Icon,
  ariaLabel,
}) {
  const [open, setOpen] = React.useState(false);
  const root = React.useRef(null);
  React.useEffect(() => {
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const selected = options.find(
    (option) => (Array.isArray(option) ? option[0] : option) === value,
  );
  const selectedLabel = Array.isArray(selected)
    ? selected[1]
    : selected || value;
  return (
    <div className={`discovery-select ${open ? "open" : ""}`} ref={root}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        title={selectedLabel}
        data-filtered={value !== 'all'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {Icon && <Icon />}
        <span>{selectedLabel}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="discovery-select-menu">
          {options.map((option) => {
            const optionValue = Array.isArray(option) ? option[0] : option,
              optionLabel = Array.isArray(option) ? option[1] : option;
            return (
              <button
                type="button"
                className={optionValue === value ? "selected" : ""}
                onClick={() => {
                  onChange(optionValue);
                  setOpen(false);
                }}
                key={optionValue}
              >
                <span>{optionLabel}</span>
                {optionValue === value && <CircleCheck />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DiscoverySidebar() {
 const [surface,setSurface]=useDiscoverySurface();
 const open=next=>{setSurface(next);window.dispatchEvent(new Event('mooted-mobile-open-chat'))};
  return (
    <div className="discover-sidebar">
      <h2>Explore</h2>
      <nav aria-label="Explore channels">
        <button type="button" className={surface==='communities'?'active':''} aria-current={surface==='communities'?'page':undefined} onClick={()=>open('communities')}>
          <Users />
          <span>Communities</span>
        </button>
        <button type="button" className={surface==='apps'?'active':''} aria-current={surface==='apps'?'page':undefined} onClick={()=>open('apps')}>
          <Gamepad2 />
          <span>Bots</span>
        </button>
        {THEMES_ENABLED&&<button type="button" className={surface==='themes'?'active':''} aria-current={surface==='themes'?'page':undefined} onClick={()=>open('themes')}>
          <Palette />
          <span>Themes</span>
        </button>}
      </nav>
    </div>
  );
}

export function DiscoveryView({ onOpen, loadCommunities, user, onUser, onOpenPlus }) {
 const phone=useMobileAppSheet();
 const [surface]=useDiscoverySurface();
  const [communities, setCommunities] = React.useState([]),
    [query, setQuery] = React.useState(""),
    [category, setCategory] = React.useState("all"),
    [language, setLanguage] = React.useState("all"),
    [preview, setPreview] = React.useState(null),
    [joining, setJoining] = React.useState(false),
    [error, setError] = React.useState("");
  const load = React.useCallback(
    () =>
      fetch("/api/discovery")
        .then((response) => response.json())
        .then((data) => {
          const next = data.communities || [];
          setCommunities(next);
          setPreview((current) =>
            current
              ? next.find((item) => item.id === current.id) || current
              : null,
          );
        })
        .catch(() => setCommunities([])),
    [],
  );
  useLiveEffect(() => { load(); }, [load]);
  React.useEffect(() => {
    const close = (event) => event.key === "Escape" && setPreview(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const visible = communities.filter(
    (community) =>
      (category === "all" ||
        discoveryCategoryGroup(community.category) === category) &&
      (language === "all" || community.primaryLanguage === language) &&
      `${community.name} ${community.description} ${(community.tags || []).join(" ")}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const openCommunity = async (community) => {
    if (community.joined) {
      setPreview(null);
      onOpen(community.id);
      return;
    }
    setJoining(true);
    setError("");
    const response = await fetch(`/api/discovery/${community.id}/join`, {
      method: "POST",
    });
    const data = await response.json().catch(() => ({}));
    setJoining(false);
    if (!response.ok) {
      setError(data.error || "Could not join this community.");
      return;
    }
    await loadCommunities();
    setPreview(null);
    onOpen(community.id);
  };
  if(surface==='apps')return <AppDiscoveryGallery/>;
  if(surface==='themes'&&THEMES_ENABLED)return <ThemeGallery user={user} onUser={onUser} onOpenPlus={onOpenPlus}/>;
  // On phones the preview is a sheet over the whole app, bottom bar included.
  const placePreview = (node) => (phone ? createPortal(node, document.body) : node);
  const closePreview = (
    <button className="discover-preview-close" type="button" aria-label="Close preview" onClick={() => setPreview(null)}>
      <X />
    </button>
  );
  return (
    <section className="discover-view">
      <header className="discover-header">
        <DiscoveryPhoneHead />
        <div className="discover-tabs" role="tablist">
          {discoveryCategories.map(([value, label]) => (
            <button
              role="tab"
              aria-selected={category === value}
              className={category === value ? "active" : ""}
              onClick={() => setCategory(value)}
              key={value}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="discover-tools">
          <label>
            <Search />
            <input
              aria-label="Search communities"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search communities"
            />
          </label>
          <DiscoverySelect
            value={language}
            onChange={setLanguage}
            options={[
              ["all", "All languages"],
              ...discoveryLanguages.map((item) => [item, item]),
            ]}
            icon={Languages}
            ariaLabel="Filter by language"
          />
        </div>
      </header>
      <div className="discover-results">
        <p role="status">
          {visible.length} {visible.length === 1 ? "community" : "communities"}{" "}
          found
        </p>
        {visible.length ? (
          <div className="discover-grid">
            {visible.map((community) => (
              <article className="discover-card" key={community.id}>
                <button
                  aria-label={`Preview ${community.name}`}
                  onClick={() => {
                    setError("");
                    setPreview(community);
                  }}
                >
                  <HoverBackground
                    as="span"
                    className="discover-card-banner"
                    src={community.bannerUrl}
                    hoverTarget=".discover-card"
                    style={(url) =>
                      url
                        ? { backgroundImage: `url(${url})` }
                        : undefined
                    }
                  />
                  <span className="discover-card-body">
                    <UserAvatar
                      user={{
                        ...community,
                        displayName: community.name,
                        avatarUrl: community.iconUrl,
                      }}
                      className="discover-card-icon"
                    />
                    <span className="discover-card-title">
                      <b>{community.name}</b>
                      <span className="discover-server-badges">
                        {community.verified ? (
                          <img
                            className="discover-server-badge"
                            src="/verified-community-badge.png"
                            alt="Verified community"
                            title="Verified community"
                          />
                        ) : community.discoverable ? (
                          <img
                            className="discover-server-badge"
                            src="/discoverable-community-badge.png"
                            alt="Discoverable community"
                            title="Discoverable community"
                          />
                        ) : null}
                      </span>
                      {community.serverTag&&<TagChip tag={community.serverTag}/>}
                    </span>
                    <span className="discover-card-description">
                      {community.description || "A community on Mooted."}
                    </span>
                  </span>
                  <span className="discover-card-footer">
                    <span>
                      <i />
                      {community.onlineCount.toLocaleString('en-GB')} online
                    </span>
                    <span>
                      <i />
                      {community.memberCount.toLocaleString('en-GB')} {community.memberCount === 1 ? "member" : "members"}
                    </span>
                  </span>
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="discover-empty">
            <Compass />
            <h2>No communities found</h2>
            <p>Try another category, language, or search term.</p>
          </div>
        )}
      </div>
      {preview && placePreview(
        <div
          className="discover-preview"
          role="dialog"
          aria-modal="true"
          aria-label={preview.name}
          onMouseDown={(event) =>
            event.target === event.currentTarget && setPreview(null)
          }
          style={
            preview.inviteBackgroundUrl || preview.bannerUrl
              ? { "--discover-preview-banner": `url(${preview.inviteBackgroundUrl || preview.bannerUrl})` }
              : undefined
          }
        >
          {!phone && closePreview}
          <article>
            {phone && <><span className="discover-preview-banner" aria-hidden="true" />{closePreview}</>}
            <span className="discover-preview-icon" aria-label={preview.name}>
              {preview.iconUrl ? <img src={preview.iconUrl} alt="" /> : preview.name.slice(0, 2).toUpperCase()}
            </span>
            <small>Public community</small>
            <h2>
              {preview.name}
              <span className="discover-server-badges">
                {preview.verified ? (
                  <img
                    className="discover-server-badge"
                    src="/verified-community-badge.png"
                    alt="Verified community"
                    title="Verified community"
                  />
                ) : preview.discoverable ? (
                  <img
                    className="discover-server-badge"
                    src="/discoverable-community-badge.png"
                    alt="Discoverable community"
                    title="Discoverable community"
                  />
                ) : null}
              </span>
            </h2>
            <div>
              <span>
                <i />
                {preview.onlineCount.toLocaleString('en-GB')} online
              </span>
              <span>
                <i />
                {preview.memberCount.toLocaleString('en-GB')} members
              </span>
            </div>
            <p>{preview.description || "A community on Mooted."}</p>
            {preview.createdAt && <small className="discover-preview-established">Est. {localDate(preview.createdAt).toLocaleDateString("en-GB",{month:"short",year:"numeric"})}</small>}
            {preview.tags?.length > 0 && (
              <nav>
                {preview.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </nav>
            )}
            {error && <div className="server-dialog-error">{error}</div>}
            <button
              className="discover-preview-open"
              disabled={joining}
              onClick={() => openCommunity(preview)}
            >
              {joining
                ? "Joining…"
                : preview.joined
                  ? "Go to Community"
                  : "Join Community"}
            </button>
          </article>
        </div>
      )}
    </section>
  );
}
