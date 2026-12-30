// Ctrl+K: jump to a server, channel or conversation.
import React from 'react';
import {createPortal} from 'react-dom';
import {Hash, X, Building2, Users, MessageCircle, Search} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {MobileAppSheet} from '../mobile-app-sheet.jsx';
import {useQuickSwitcherViewport} from '../quick-switcher-viewport.js';
import {getRecentChannels} from '../recent-channels.js';

export function QuickSwitcher({
  communities,
  communityDetail,
  conversations,
  userId,
  onClose,
  onOpenCommunity,
  onOpenChannel,
  onOpenDm,
  onOpenHome,
}) {
  const viewportStyle=useQuickSwitcherViewport();
  const [query, setQuery] = React.useState(""),
    [active, setActive] = React.useState(0),
    inputRef = React.useRef(null);
  const mode = query[0],
    needle = (["#", "@", "!"].includes(mode) ? query.slice(1) : query)
      .trim()
      .toLowerCase();
  const dmTitle = (conversation) =>
    conversation.name ||
    (conversation.members||[])
      ?.filter((member) => String(member.id) !== String(userId))
      .map((member) => member.displayName)
      .join(", ") ||
    "Direct message";
  // Recently visited channels across communities (only ones still in a community you're in).
  const recentChannels = React.useMemo(() => getRecentChannels()
    .filter((item) => communities.some((community) => String(community.id) === String(item.communityId)))
    .map((item) => {
      const community = communities.find((entry) => String(entry.id) === String(item.communityId));
      return {
        id: `channel-${item.channelId}`,
        kind: "channel",
        recent: true,
        label: item.name,
        category: item.category,
        detail: community?.name || item.communityName,
        iconUrl: community?.iconUrl || item.iconUrl,
        communityId: item.communityId,
        value: item.channelId,
        keywords: `${item.name} ${community?.name || item.communityName} ${item.category} channel`,
      };
    }), [communities]);
  const all = [
    ...communities.map((community) => ({
      id: `community-${community.id}`,
      kind: "community",
      label: community.name,
      detail: "Community",
      iconUrl: community.iconUrl,
      value: community.id,
      keywords: `${community.name} community server`,
    })),
    ...recentChannels,
    ...(communityDetail?.channels || [])
      .filter((channel) => channel.kind === "text" && !recentChannels.some((item) => String(item.value) === String(channel.id)))
      .map((channel) => ({
        id: `channel-${channel.id}`,
        kind: "channel",
        label: channel.name,
        category: communityDetail.categories?.find((category) => String(category.id) === String(channel.categoryId))?.name || "",
        detail: communityDetail.community.name,
        iconUrl: communityDetail.community.iconUrl,
        communityId: communityDetail.community.id,
        value: channel.id,
        keywords: `${channel.name} ${communityDetail.community.name} channel`,
      })),
    ...conversations.map((conversation) => ({
      id: `dm-${conversation.id}`,
      kind: "dm",
      label: dmTitle(conversation),
      detail: conversation.group
        ? `${formatNumber(conversation.members.length)} members`
        : conversation.notes ? "Only you can see these" : "Direct message",
      value: conversation.id,
      avatarUrl:
        conversation.avatarUrl ||
        conversation.members?.find(
          (member) => String(member.id) !== String(userId),
        )?.avatarUrl,
      keywords: `${dmTitle(conversation)} ${(conversation.members || []).map((member) => member.username).join(" ")}`,
    })),
    {
      id: "home",
      kind: "home",
      label: "Friends",
      detail: "Home",
      keywords: "friends home online",
    },
  ];
  const modeKinds =
    mode === "#"
      ? ["channel"]
      : mode === "@"
        ? ["dm"]
        : mode === "!"
          ? ["community"]
          : null;
  const score = (item) => {
    const text = `${item.label} ${item.keywords}`.toLowerCase();
    if (!needle) return 1;
    if (text.startsWith(needle)) return 4;
    if (item.label.toLowerCase().includes(needle)) return 3;
    const terms = needle.split(/\s+/).filter(Boolean);
    return terms.every((term) => text.includes(term)) ? 2 : 0;
  };
  const showingRecent = !needle && !mode && recentChannels.length > 0;
  const results = showingRecent ? recentChannels.slice(0, 10) : all
    .filter(
      (item) =>
        (!modeKinds || modeKinds.includes(item.kind)) && score(item) > 0,
    )
    .sort((a, b) => score(b) - score(a))
    .slice(0, 30);
  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);
  React.useEffect(() => setActive(0), [query]);
  const choose = (item) => {
    if (!item) return;
    if (item.kind === "community") onOpenCommunity(item.value);
    if (item.kind === "channel") {
      if (item.communityId && String(item.communityId) !== String(communityDetail?.community?.id)) {
        try { localStorage.setItem(`mooted:last-channel:${item.communityId}`, String(item.value)); } catch {}
        onOpenCommunity(item.communityId);
      } else onOpenChannel(item.value);
    }
    if (item.kind === "dm") onOpenDm(item.value);
    if (item.kind === "home") onOpenHome();
    onClose();
    window.dispatchEvent(new Event("mooted-mobile-open-chat"));
  };
  React.useEffect(() => {
    const keys = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((value) => Math.min(results.length - 1, value + 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((value) => Math.max(0, value - 1));
      }
      if (event.key === "Enter") {
        event.preventDefault();
        choose(results[active]);
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const icon = (item) =>
    item.iconUrl ? (
      <img src={item.iconUrl} alt="" />
    ) : item.kind === "community" ? (
      <Building2 />
    ) : item.kind === "channel" ? (
      <Hash />
    ) : item.kind === "dm" ? (
      <MessageCircle />
    ) : (
      <Users />
    );
  const groups = results.reduce((map, item) => {
    const name = showingRecent
      ? "Previous channels"
      : item.kind === "community"
        ? "Communities"
        : item.kind === "channel"
          ? "Channels"
          : item.kind === "dm"
            ? "Direct messages"
            : "Navigation";
    (map[name] ??= []).push(item);
    return map;
  }, {});
  return createPortal(
    <MobileAppSheet title="Search conversations" kind="quick-search" header={false} onClose={onClose}><div
      style={viewportStyle}
      className="quick-switcher-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="quick-switcher-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Quick switcher"
      >
        <header>
          <Search />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for channels, people, or communities"
            aria-label="Search for channels, people, or communities"
          />
          <button type="button" className="quick-switcher-close" aria-label="Close quick switcher" onClick={onClose}><X/></button>
        </header>
        <div className="quick-switcher-results">
          {results.length ? (
            Object.entries(groups).map(([name, items]) => (
              <section key={name}>
                <h3>{name}</h3>
                {items.map((item) => {
                  const index = results.indexOf(item);
                  return (
                    <button
                      type="button"
                      className={`quick-switcher-row quick-switcher-${item.kind}${index === active ? " active" : ""}`}
                      key={item.id}
                      onMouseEnter={()=>{if(matchMedia("(hover:hover) and (pointer:fine)").matches)setActive(index)}}
                      onClick={() => choose(item)}
                    >
                      <i className="quick-switcher-icon">
                        {item.kind === "channel" ? (item.iconUrl ? <img src={item.iconUrl} alt="" /> : <span className="quick-switcher-initials" translate="no">{String(item.detail || "").split(/\s+/).map((word) => word[0]).join("").slice(0, 2)}</span>) : icon(item)}
                        {item.kind === "channel" && <span className="quick-switcher-hash" aria-hidden="true">#</span>}
                      </i>
                      <span className="quick-switcher-label">
                        <b translate="no">{item.label}</b>
                        {item.kind === "channel" && item.category && <small translate="no">{item.category}</small>}
                      </span>
                      <span className="quick-switcher-where" translate={item.kind === "channel" || item.kind === "community" ? "no" : undefined}>{item.kind === "community" ? "Community" : item.detail}</span>
                    </button>
                  );
                })}
              </section>
            ))
          ) : (
            <div className="quick-switcher-empty">
              <Search />
              <b>No results found</b>
              <span>Try another name or filter.</span>
            </div>
          )}
        </div>
        <footer className="quick-switcher-prefixes">
          <span>Start searches with</span>
          <kbd title="Direct messages">@</kbd>
          <kbd title="Channels">#</kbd>
          <kbd title="Communities">!</kbd>
          <span>to narrow down results.</span>
        </footer>
      </section>
    </div></MobileAppSheet>,document.body
  );
}
