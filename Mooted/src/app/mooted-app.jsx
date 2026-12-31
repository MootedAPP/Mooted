// The chat app itself: the server list, conversations and everything they open.
import {openRecoveryLink} from '../private-recovery-link.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {MoreVertical, Infinity as InfinityIcon, Hash, Settings, X, Activity, Shield, MessageCircle, Search, CircleCheck, Eye, EyeOff, UserRound, Star, Folder, Plus, Compass, Volume2, UserPlus, LogOut, Trash2, Copy, MailOpen, Snowflake, Flag, TriangleAlert, Clock3} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {InAppBotInstall} from '../in-app-bot-install.jsx';
import {pendingBotInstall} from '../bot-install-links.js';
import {HomeOverview} from '../home-overview.jsx';
import {FavouritesPanel} from '../favourites-panel.jsx';
import {setChatPrefs} from '../chat-prefs.js';
import {confirmAction} from '../channel-delete-confirm.jsx';
import {IncomingDmCalls} from '../dm-calls.jsx';
import {useAppNotTranslated} from '../crash-guard.jsx';
import {PlusPage, FullProfileModal, DiscoverySidebar, DiscoveryView, QuickSwitcher, ForumChannelView, CommunityInviteModal, CommunityModal, FullSettingsModal, preloadChatParts} from '../lazy-parts.jsx';
import {MobileAddFriendSheet} from '../mobile-add-friend.jsx';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {VoiceParticipantMenu} from '../voice-participant-menu.jsx';
import {MobileNotifications} from '../mobile-notifications.jsx';
import {useMessageNotificationSound} from '../use-notification-sound.js';
import {unreadNavigationKey, nextUnreadTarget, createNavigationCache} from '../unread-navigation.js';
import {deviceChats, reconcileChatMessages, fetchDeviceChat} from '../device-chat-cache.js';
import {InstallAppButton} from '../install-app.jsx';
import {usePendingInviteJoin} from '../invite-page.jsx';
import {localDate} from '../local-date.js';
import {MessageRequests, MessageRequests as MessageRequestsPage} from '../message-requests.jsx';
import {canShowStatus} from '../status-value.js';
import {StatusText} from '../status-text.jsx';
import {showDiscoverySurface} from '../app-discovery.jsx';
import {withChannelPings, withChannelRead} from '../channel-pings.js';
import {NameText} from '../name-style.jsx';
import {createLiveChatLoads} from '../live-chat-loads.js';
import {RestrictedAccountPage} from '../restricted-account.jsx';
import {bugPath} from '../bugs-shared.js';
import {ActivityLine} from '../rich-presence.jsx';
import {AccountActivity} from '../account-activity.jsx';
import {useDesktopOverlay} from '../desktop-overlay.js';
import {channelReadKey, followChannelRead} from '../channel-reads.js';
import {streamerMode, useStreamerModeRoot} from '../streamer-mode.js';
import {InboxButton, NotificationInbox} from '../notification-inbox.jsx';
import {roleColourStyle} from '../role-colour.js';
import {setDeveloperMode, developerMode} from '../developer-mode.js';
import {setDateFormatPreference} from '../date-format.js';
import {THEMES_ENABLED} from '../features.js';
import {ReportDialog} from '../report-dialog.jsx';
import {ServerTag} from '../server-tags.jsx';
import {ColourThemeSidebar} from '../colour-theme-settings.jsx';
import {useColourTheme} from '../use-colour-theme.js';
import {useGitHubConnectionResult} from '../github-connections.jsx';
import {DesktopChatTabs, dmTitle} from '../desktop-chat-tabs.jsx';
import {MemberModViewHost} from '../member-mod-view.jsx';
import {setGifAutoplay} from '../gif-hover.jsx';
import {markAppScope} from '../app-scope.js';
import {MobileNavigation} from '../mobile-navigation.jsx';
import {chatIsInView} from '../dm-read-state.js';
import {ProfileBadges} from '../profile-badge.jsx';
import {currentComposer, moveIntoMessages} from '../message-navigation.js';
import {shortcutAction, shortcutHint, setShortcutBindings} from '../shortcuts.js';
import {RoleContextMenu} from '../role-context-menu.jsx';
import {useAppBadge} from '../app-badge.js';
import {resolveCommunityProfile} from '../community-profile.js';
import {VoiceCallView} from '../voice-call.jsx';
import {setAppLanguage} from '../i18n.js';
import {recordRecentChannel} from '../recent-channels.js';
import {FriendActivity} from '../friend-activity.jsx';
import {connectLiveSocket, LIVE_UPDATE_EVENT} from '../live-updates.js';
import {withMobileFlag, watchMobileClient, mobileBadgeClass} from '../mobile-presence.js';
import {ServerFolderList, ServerFolderChoices, useServerFolders} from '../server-folders.jsx';
import {patchPresence, presenceBatch, knowsAnyone} from '../live-presence.js';
import {MootedSelect} from '../mooted-select.jsx';
import {DirectMessagesSidebar, CreateDirectMessageModal, DirectMessageView as DirectMessageViewBase} from '../dm.jsx';
import {InteractionModalHost, INTERACTION_EVENT, INTERACTION_EVENT_TYPES} from '../bot-interactions.jsx';
import {boundedCache, requestPool, reconcileDmConversations, createRefreshQueue} from '../chat-loading.js';
import ExternalLinkGuard from '../external-link-guard.jsx';
import {setAccessibilityModes} from '../motion-preference.js';
import {AvatarDecoration, ProfileFrame, avatarDecorationClass, frameClass} from '../decorations.jsx';
import {notifyCopied, Logo, PersonalNotesIcon} from './common.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {goTo} from './navigation.jsx';
import {ImageLightbox, ImageContextMenu} from './images.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';
import {playVoiceSound, VoiceSession, PeerVoiceWarning} from './voice-session.jsx';
import {queueCommunityAction, CommunitySidebar} from './community-sidebar.jsx';
import {CommunityView} from './community-view.jsx';
import {BottomAccountPanel} from './account-panel.jsx';

const DirectMessageView = (props) => (
  <DirectMessageViewBase
    {...props}
    EmojiPanel={ServerEmojiPicker}
    ImageViewer={ImageLightbox}
    ImageMenu={ImageContextMenu}
  />
);

function DmRailPortal({ conversations, userId, onOpen }) {
  const [target, setTarget] = React.useState(null),
    unread = conversations.filter((item) => item.unreadCount > 0).sort((a,b)=>localDate(b.lastMessage?.createdAt||b.updatedAt)-localDate(a.lastMessage?.createdAt||a.updatedAt)).slice(0,4);
  React.useLayoutEffect(()=>{const rail=document.querySelector('.server-rail');if(rail!==target)setTarget(rail);if(rail){const space=unread.length?`${unread.length*51+8}px`:'0px';if(rail.style.getPropertyValue('--dm-rail-space')!==space)rail.style.setProperty('--dm-rail-space',space)}});
  React.useEffect(()=>()=>target?.style.removeProperty('--dm-rail-space'),[target]);
  if (!target || !unread.length) return null;
  return createPortal(
    <div className="dm-rail-stack">
      {unread.map((conversation) => {
        const member =
          conversation.members.find((item) => item.id !== userId) ||
          conversation.members[0];
        // Group chats show their own group icon and name, not one member's avatar.
        const grouped = conversation.group || conversation.notes, groupName = grouped
          ? conversation.name || conversation.members.filter((item) => item.id !== userId).map((item) => item.displayName || item.username).join(", ") || "Group chat"
          : "";
        const picture = grouped ? conversation.avatarUrl : member?.avatarUrl;
        const label = grouped ? groupName : member?.displayName || member?.username || "?";
        return (
          <button
            type="button"
            key={conversation.id}
            className={conversation.group ? "dm-rail-group" : undefined}
            title={grouped ? `Open ${groupName}` : `Open message from ${member?.displayName || "Direct message"}`}
            onClick={() => onOpen(conversation.id)}
          >
            {picture ? (
              <img src={picture} alt="" />
            ) : (
              <span>
                {(label || "?")[0].toUpperCase()}
              </span>
            )}
            <em>
              {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
            </em>
          </button>
        );
      })}
    </div>,
    target,
  );
}

function MessageNotificationAnnouncer({enabled}) {
  const [announcement, setAnnouncement] = React.useState(null);
  React.useEffect(() => {
    if (!enabled) return;
    const announce = ({detail}) => {
      if (!["dm", "mention"].includes(detail?.kind)) return;
      setAnnouncement({key: detail.kind + ":" + detail.messageId, text: detail.kind === "dm" ? "New direct message." : "You were mentioned in a conversation."});
    };
    window.addEventListener("mooted-message-notification", announce);
    return () => window.removeEventListener("mooted-message-notification", announce);
  }, [enabled]);
  return <div className="mooted-screen-reader-status" role="status" aria-atomic="true">{enabled && announcement && <span key={announcement.key}>{announcement.text}</span>}</div>;
}

function SidebarDivider({ label, side, onWidth }) {
  const drag = React.useRef(null);
  const measure = (element) => {
    const panel = element.parentElement;
    const app = panel.closest('.mooted-app');
    const scale = app.getBoundingClientRect().width / app.offsetWidth || 1;
    const rightRail = app.querySelector(':scope > .community-members');
    const available = app.clientWidth - panel.offsetLeft - (rightRail?.offsetWidth || 0);
    return { scale, width: panel.offsetWidth, max: Math.max(170, Math.min(440, available - 300)) };
  };
  const resize = (value, max) => onWidth(Math.max(170, Math.min(max, Math.round(value))));
  return <div className="sidebar-divider" role="separator" aria-orientation="vertical" aria-label={label}
    tabIndex={0} aria-valuemin={170} aria-valuemax={440} aria-valuenow={side}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.focus();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { ...measure(event.currentTarget), x: event.clientX };
    }}
    onPointerMove={event => {
      const start = drag.current;
      if (start && event.currentTarget.hasPointerCapture(event.pointerId)) resize(start.width + (event.clientX - start.x) / start.scale, start.max);
    }}
    onLostPointerCapture={() => { drag.current = null; }}
    onDoubleClick={() => onWidth(null)}
    onKeyDown={event => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      const { width, max } = measure(event.currentTarget);
      resize(width + direction * 12, max);
    }}
  />;
}

export function MootedApp() {
  const phone = useMobileAppSheet();
  React.useEffect(()=>preloadChatParts(),[]);
  useAppNotTranslated();
  const [sidebarWidths, setSidebarWidths] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('mooted:sidebar-widths')) || {}; }
    catch { return {}; }
  });
  const saveSidebarWidth = (kind, width) => {
    setSidebarWidths(current => ({ ...current, [kind]: width }));
  };
  React.useEffect(() => {
    try { localStorage.setItem('mooted:sidebar-widths', JSON.stringify(sidebarWidths)); } catch {}
  }, [sidebarWidths]);
  const pushRoute=React.useRef(new URLSearchParams(location.search));
  const [user, setUser] = React.useState(null);
  const languageSetting = user?.settings?.language;
  const [, setLanguageApplied] = React.useState(0);
  React.useEffect(() => { if (user) setAppLanguage(languageSetting).then(() => setLanguageApplied((value) => value + 1)); }, [languageSetting, Boolean(user)]);
  const [fullProfile, setFullProfile] = React.useState(null);
  const [profileAvatarOpen, setProfileAvatarOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [friends, setFriends] = React.useState({
    friends: [],
    incoming: [],
    outgoing: [],
  });
  const [friendMenu, setFriendMenu] = React.useState(null);
  const [tab, setTab] = React.useState(() =>
    location.pathname === "/channels/@discover" ? "discover" : "online",
  );
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [statusOpen, setStatusOpen] = React.useState(false);
  const [accountsOpen, setAccountsOpen] = React.useState(false);
  const [idCopied, setIdCopied] = React.useState(false);
  const githubConnectionResult = useGitHubConnectionResult();
  const [settingsOpen, setSettingsOpen] = React.useState(()=>Boolean(githubConnectionResult||new URLSearchParams(location.search).get("gift")||new URLSearchParams(location.search).get("settings")==="account"||sessionStorage.getItem("mooted:pending-gift")));
  const [settingsMobilePage,setSettingsMobilePage]=React.useState(Boolean(githubConnectionResult));
  React.useEffect(()=>{const open=()=>{setFullProfile(null);setSettingsTab('profile');setSettingsMobilePage(true);setSettingsOpen(true)};window.addEventListener('mooted-open-profile-editor',open);return()=>window.removeEventListener('mooted-open-profile-editor',open)},[]);
  React.useEffect(()=>{const open=event=>{setFullProfile(null);setSettingsTab(event.detail);setSettingsMobilePage(true);setSettingsOpen(true)};window.addEventListener('mooted-open-settings',open);return()=>window.removeEventListener('mooted-open-settings',open)},[]);
  React.useEffect(()=>{const open=()=>{setFullProfile(null);setSettingsTab('account');setSettingsMobilePage(true);setSettingsOpen(true)};window.addEventListener('mooted-open-account-settings',open);return()=>window.removeEventListener('mooted-open-account-settings',open)},[]);
  useColourTheme(user);
  useMessageNotificationSound(user);
  const [settingsTab, setSettingsTab] = React.useState(()=>githubConnectionResult?"connections":new URLSearchParams(location.search).has("gift")||sessionStorage.getItem("mooted:pending-gift")?"gifts":new URLSearchParams(location.search).get("settings")==="account"?"account":"profile");
  // Mooted Plus has one page, above the direct messages; every link to it ends up there.
  const openPlusPageRef=React.useRef(null);
  React.useEffect(()=>{const open=()=>openPlusPageRef.current?.();window.addEventListener("mooted-open-badge-plus",open);return()=>window.removeEventListener("mooted-open-badge-plus",open)},[]);
  React.useEffect(() => {
    if (!friendMenu) return;
    const close = (event) => {
      if (!event.target.closest(".friend-actions-menu,.friend-row-more"))
        setFriendMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [friendMenu]);
  React.useEffect(() => {
    const theme = THEMES_ENABLED && ["dark", "midnight", "light"].includes(user?.theme)
      ? user.theme
      : "dark";
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.timeFormat = user?.settings?.timeFormat || "auto";
    document.documentElement.style.colorScheme = theme === "light" ? "light" : "dark";
    return () => {
      delete document.documentElement.dataset.theme;
      document.documentElement.style.removeProperty("color-scheme");
    };
  }, [user?.theme, user?.settings?.timeFormat]);
  // Mirrored during render so menus and dates rendered below already follow the settings.
  setDeveloperMode(user?.settings?.developerMode);
  setGifAutoplay(user?.settings?.gifAutoplay);
  useStreamerModeRoot(user);
  React.useEffect(()=>{const root=document.documentElement;root.classList.toggle('system-font',user?.settings?.systemFont===true)},[user?.settings?.systemFont]);
  setDateFormatPreference(user?.settings?.dateFormat);
  setAccessibilityModes(user?.settings || null); // html.reduce-motion / html.high-contrast, for portals too
  React.useEffect(() => () => setAccessibilityModes(null), []); // leaving the app (homepages) clears them
  if (user) document.documentElement.dataset.timeFormat = user.settings?.timeFormat || "auto";
  const [friendName, setFriendName] = React.useState("");
  const [friendSearch,setFriendSearch]=React.useState("");
  const [friendMessage, setFriendMessage] = React.useState(null);
  const [friendRequestBusy, setFriendRequestBusy] = React.useState(false);
  const [dmConversations, setDmConversations] = React.useState([]),[dmFolders,setDmFolders]=React.useState([]);
  const [selectedDm, setSelectedDm] = React.useState(null);
  const [dmCreateOpen, setDmCreateOpen] = React.useState(false);
  const [addFriendOpen, setAddFriendOpen] = React.useState(false);
  // The mobile DM details sheet asks for a new group with that person already picked.
  React.useEffect(()=>{const open=event=>setDmCreateOpen({selected:event.detail?.userIds||[]});window.addEventListener('mooted-new-group',open);return()=>window.removeEventListener('mooted-new-group',open)},[]);
  const [dmVersion, setDmVersion] = React.useState(0);
  const [communityOpen, setCommunityOpen] = React.useState(false);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = React.useState(false);
  const [communities, setCommunities] = React.useState([]);
  const initialChannelRoute=React.useRef(location.pathname.match(/^\/channels\/(\d+)\/(\d+)$/));
  const initialRouteLoading=React.useRef(!!initialChannelRoute.current);
  React.useEffect(()=>{const route=initialChannelRoute.current;if(!route||!communities.length)return;initialChannelRoute.current=null;const community=communities.find(item=>String(item.publicId||item.id)===route[1]||String(item.id)===route[1]);if(community)setSelectedCommunity(community.id);else initialRouteLoading.current=false},[communities]);






  const [draggedCommunity, setDraggedCommunity] = React.useState(null);

  const [serverHover, setServerHover] = React.useState(null);
  const [serverContext, setServerContext] = React.useState(null);
  const [contextInvite, setContextInvite] = React.useState(null);
  const [leaveTarget, setLeaveTarget] = React.useState(null);
  const [memberAction, setMemberAction] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [rateLimitRemaining, setRateLimitRemaining] = React.useState(0);
  const [rateLimitOpen, setRateLimitOpen] = React.useState(false);
  React.useEffect(() => {
    const show = (event) => {
      setRateLimitRemaining(Math.max(1, Number(event.detail) || 20));
      setRateLimitOpen(true);
    };
    window.addEventListener("mooted-message-rate-limit", show);
    return () => window.removeEventListener("mooted-message-rate-limit", show);
  }, []);
  React.useEffect(() => {
    if (!rateLimitRemaining) return undefined;
    const timer = setTimeout(
      () => setRateLimitRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [rateLimitRemaining]);
  React.useEffect(() => {
    if (!rateLimitOpen) return undefined;
    const close = (event) => {
      if (event.key === "Escape") setRateLimitOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [rateLimitOpen]);
  const [selectedCommunity, setSelectedCommunity] = React.useState(null);
  const [communityDetail, setCommunityDetail] = React.useState(null);
  const [selectedChannel, setSelectedChannel] = React.useState(null);
  const [communityMessages, setCommunityMessages] = React.useState([]);
  const [communityMessagesChannel, setCommunityMessagesChannel] =
    React.useState(null);
  const messageWindowChannel=React.useRef(null);
  messageWindowChannel.current=communityMessagesChannel;
  const [communityMessagePage, setCommunityMessagePage] = React.useState({hasMoreBefore:false,hasMoreAfter:false});
  const [communityTypers, setCommunityTypers] = React.useState({});
  const [voicePrompt, setVoicePrompt] = React.useState(null);
  const [voiceCall, setVoiceCall] = React.useState(null);
  const [voiceState, setVoiceState] = React.useState({
    participants: [],
    status: "Disconnected",
    error: "",
    muted: localStorage.getItem("mooted:voice-muted") === "1",
    deafened: localStorage.getItem("mooted:voice-deafened") === "1",
  });
  const previousVoiceState=React.useRef(voiceState);
  React.useEffect(()=>{
    const previous=previousVoiceState.current;
    previousVoiceState.current=voiceState;
    if(user?.settings?.notificationSounds===false||user?.settings?.quietHours||streamerMode().muteSounds)return;
    if(previous.deafened!==voiceState.deafened)
      playVoiceSound(voiceState.deafened?'deafen':'undeafen');
    else if(previous.muted!==voiceState.muted)
      playVoiceSound(voiceState.muted?'mute':'unmute');
  },[voiceState.muted,voiceState.deafened,user?.settings?.notificationSounds,user?.settings?.quietHours]);
  React.useEffect(() => {
    localStorage.setItem("mooted:voice-muted", voiceState.muted ? "1" : "0");
    localStorage.setItem(
      "mooted:voice-deafened",
      voiceState.deafened ? "1" : "0",
    );
  }, [voiceState.muted, voiceState.deafened]);
  React.useEffect(() => {
    if (voiceCall) return undefined;
    const mute = () =>
        setVoiceState((current) => ({
          ...current,
          muted: !current.muted,
          deafened: current.muted ? false : current.deafened,
        })),
      deafen = () =>
        setVoiceState((current) => {
          const deafened = !current.deafened;
          return {
            ...current,
            deafened,
            muted: deafened ? true : current.muted,
          };
        });
    window.addEventListener("mooted-voice-mute", mute);
    window.addEventListener("mooted-voice-deafen", deafen);
    return () => {
      window.removeEventListener("mooted-voice-mute", mute);
      window.removeEventListener("mooted-voice-deafen", deafen);
    };
  }, [voiceCall]);
  const socketRef = React.useRef(null);
  const sendRealtime = React.useCallback((payload) => {
    if (socketRef.current?.readyState === WebSocket.OPEN)
      socketRef.current.send(JSON.stringify(payload));
  }, []);
  // On a phone, the drawer and full-screen sheets hide the chat even though the window still has focus. They must not
  // make new messages look read, so follow the body classes mobile-navigation.jsx keeps up to date.
  const [chatInView,setChatInView]=React.useState(()=>chatIsInView(document));
  const chatInViewRef=React.useRef(chatInView);
  React.useEffect(()=>{
    const update=()=>{
      const next=chatIsInView(document);
      setChatInView(next);
      if(next!==chatInViewRef.current){
        chatInViewRef.current=next;
        // The drawer slide finishes after React's render, so its class change is what tells read tracking the chat is back.
        window.dispatchEvent(new Event('mooted-mobile-view-change'));
      }
    };
    update();
    const observer=new MutationObserver(update);
    observer.observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
    window.addEventListener('mooted-mobile-view-change',update);
    return()=>{observer.disconnect();window.removeEventListener('mooted-mobile-view-change',update)};
  },[]);
  // Tell the server which chat is open and visible, so it can skip push notifications for it.
  const activeChatKey=settingsOpen||!chatInView?null:selectedCommunity&&selectedChannel&&/^\d+$/.test(String(selectedChannel))?`channel:${selectedChannel}`:!selectedCommunity&&tab==="dm"&&selectedDm?`dm:${selectedDm}`:null;
  // The DM you are looking at never shows as unread (no flash in the rail or DM list before it is marked read).
  const shownDmConversations=React.useMemo(()=>activeChatKey?.startsWith("dm:")?dmConversations.map(item=>`dm:${item.id}`===activeChatKey&&item.unreadCount?{...item,unreadCount:0}:item):dmConversations,[dmConversations,activeChatKey]);
  // A push notification tapped while the app is already open asks the app to switch chat without a full reload.
  React.useEffect(()=>{
    if(!('serviceWorker' in navigator))return;
    const open=event=>{
      if(event.data?.type!=='mooted-open-push'||typeof event.data.url!=='string')return;
      let url;try{url=new URL(event.data.url,location.origin)}catch{return}
      if(url.origin!==location.origin)return;
      event.ports[0]?.postMessage(true); // tells sw.js that the app is handling it
      pushRoute.current=new URLSearchParams(url.search);
      if(url.pathname==='/channels/@me'){
        if(pushRoute.current.has('pushFriends')){pushRoute.current.delete('pushFriends');setSettingsOpen(false);setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);setTab('pending');window.dispatchEvent(new Event('mooted-mobile-open-chat'));return}
        const pushId=Number(pushRoute.current.get('pushDm'));
        if(pushId){pushRoute.current.delete('pushDm');setSettingsOpen(false);setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(pushId);setTab('dm');window.dispatchEvent(new Event('mooted-mobile-open-chat'));}
        return;
      }
      window.location.assign(url.href);
    };
    navigator.serviceWorker.addEventListener('message',open);
    return()=>navigator.serviceWorker.removeEventListener('message',open);
  },[]);
  React.useEffect(()=>{
    const report=()=>sendRealtime({type:"active-chat",chat:document.visibilityState==="visible"&&document.hasFocus()?activeChatKey:null,visible:document.visibilityState==="visible"});
    report();
    const timer=setInterval(report,10000);
    const hidden=()=>sendRealtime({type:"active-chat",chat:null,visible:false});
    document.addEventListener("visibilitychange",report);
    window.addEventListener("focus",report);
    window.addEventListener("blur",report);
    window.addEventListener("pagehide",hidden);
    window.addEventListener("mooted-report-active-chat",report);
    return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",report);window.removeEventListener("focus",report);window.removeEventListener("blur",report);window.removeEventListener("pagehide",hidden);window.removeEventListener("mooted-report-active-chat",report)};
  },[activeChatKey,sendRealtime]);
  const serverDragPreviewRef = React.useRef(null);
  React.useEffect(()=>{const open=async event=>{window.dispatchEvent(new Event('mooted-close-mini-profiles'));setProfileAvatarOpen(false);const profile=event.detail;if(!profile?.member)return;if(profile.community&&String(profile.community.id)!==String(communityDetail?.community?.id)){try{const response=await fetch(`/api/communities/${profile.community.id}`);if(!response.ok)throw new Error('Profile unavailable');const detail=await response.json();setFullProfile({...profile,...resolveCommunityProfile(detail,profile.member)});}catch{window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not load this voice profile. Please try again.',tone:'warning'}}));}return;}setFullProfile(profile?.community?{...profile,...resolveCommunityProfile(communityDetail,profile.member)}:profile)};window.addEventListener('mooted-open-full-profile',open);return()=>window.removeEventListener('mooted-open-full-profile',open)},[communityDetail]);
  const fullProfileOpen=Boolean(fullProfile);
  React.useEffect(()=>{if(fullProfileOpen)window.dispatchEvent(new Event('mooted-close-mini-profiles'))},[fullProfileOpen]);
  React.useEffect(()=>{setFullProfile(current=>current?.community&&String(current.community.id)===String(communityDetail?.community?.id)?{...current,...resolveCommunityProfile(communityDetail,current.member)}:current)},[communityDetail])
  React.useEffect(()=>{const open=event=>{if(!event.target.closest('.full-profile-avatar-wrap')||event.target.closest('.full-profile-presence')||!fullProfile?.member?.avatarUrl)return;event.preventDefault();event.stopPropagation();setProfileAvatarOpen(true)};document.addEventListener('click',open,true);return()=>document.removeEventListener('click',open,true)},[fullProfile])
  React.useEffect(()=>{const open=event=>{if(event.target.closest('.profile-badge-item,.server-tag-chip,.server-tag-popover,.mooted-bot-tag'))return;const trigger=event.target.closest('.dm-profile-card .dm-avatar,.dm-profile-card h2,.dm-sidebar-profile .dm-avatar,.dm-sidebar-profile h2');if(!trigger)return;const card=trigger.closest('.dm-profile-card,.dm-sidebar-profile'),name=card?.querySelector('h2')?.childNodes?.[0]?.textContent?.trim(),member=dmConversations.flatMap(item=>item.members||[]).find(item=>item.displayName===name);if(member){event.preventDefault();event.stopPropagation();setFullProfile({member})}};document.addEventListener('click',open,true);return()=>document.removeEventListener('click',open,true)},[dmConversations])
  const [focusedMessageRequest,setFocusedMessageRequest]=React.useState(null);
  const openMessageRequests=(requestId=null)=>{
    setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);
    setFocusedMessageRequest(requestId);setTab('requests');window.dispatchEvent(new Event('mooted-mobile-open-chat'));
  };
  const openPlusPage=()=>{
    setFullProfile(null);setSettingsOpen(false);setSettingsMobilePage(false);
    setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);setTab('plus');
    window.dispatchEvent(new Event('mooted-mobile-open-chat'));
  };
  openPlusPageRef.current=openPlusPage;
  React.useEffect(()=>{const open=()=>openMessageRequests();window.addEventListener('mooted-open-message-requests',open);return()=>window.removeEventListener('mooted-open-message-requests',open)},[]);
  const loadFriends = React.useCallback(async () => {
    const r = await fetch("/api/friends");
    if (r.ok) {
      setFriends(await r.json());
      if(pushRoute.current.has('pushFriends')){pushRoute.current.delete('pushFriends');setTab('pending');window.dispatchEvent(new Event('mooted-mobile-open-chat'))}
    }
  }, []);
  const dmListSerial=React.useRef(0);
  const queueDmList=React.useMemo(()=>createRefreshQueue(),[user?.id]);
  const loadDms = React.useCallback(()=>queueDmList(async () => {
    const serial=++dmListSerial.current,accountId=activeAccount.current;
    const response = await fetch("/api/dms");
    if (response.ok){const data=await response.json(),conversations=data.conversations||[];if(serial!==dmListSerial.current||accountId!==activeAccount.current)return;setDmConversations(current=>reconcileDmConversations(current,conversations));setDmFolders(current=>JSON.stringify(current)===JSON.stringify(data.folders||[])?current:data.folders||[]);
      const pushId=Number(pushRoute.current.get('pushDm'));
      if(pushId&&conversations.some(conversation=>conversation.id===pushId)){
        if(pushRoute.current.has('recovery')){openRecoveryLink(pushId,pushRoute.current.get('recovery'));pushRoute.current.delete('recovery')}
        pushRoute.current.delete('pushDm');setSelectedDm(pushId);setTab('dm');window.dispatchEvent(new Event('mooted-mobile-open-chat'));
      }
      for(const conversation of conversations.slice(0,8))void deviceChats.read(activeAccount.current,'dm:'+conversation.id);}
  }), [queueDmList]);
  const [savedFolders,setSavedFolders]=React.useState([]);
  const loadCommunities = React.useCallback(async () => {
    const r = await fetch("/api/communities");
    if (r.ok) {
      const data = await r.json();
      setCommunities(data.communities || []);
      setCommunityDetail(current=>withChannelPings(current,data.communities||[]));
      setSavedFolders(data.folders || []);
    }
  }, []);
  const [folderLayout,saveFolders]=useServerFolders(communities,savedFolders,loadCommunities);
  const [queuedTexts,setQueuedTexts]=React.useState([]);
  const queuedTextsRef=React.useRef(queuedTexts);queuedTextsRef.current=queuedTexts;
  const countsTimer=React.useRef(null);
  React.useEffect(()=>()=>clearTimeout(countsTimer.current),[]);
  const scheduleCommunityCounts=React.useCallback(()=>{
    if(!countsTimer.current)countsTimer.current=setTimeout(()=>{countsTimer.current=null;loadCommunities()},1000);
  },[loadCommunities]);
  const activeAccount=React.useRef(user?.id);activeAccount.current=user?.id;
  const communityLoadRevision = React.useRef(0);
  const communityRetryAttempts = React.useRef(new Map()), loadCommunityRef = React.useRef(null);
  React.useEffect(() => { loadCommunityRef.current = loadCommunity; });
  const communityCache=React.useRef(boundedCache());
  const channelCache=React.useRef(boundedCache(30));
  const historyRevisions=React.useRef(new Map());
  const chatRequests=React.useRef(requestPool());
  React.useEffect(()=>{
    communityCache.current=boundedCache();channelCache.current=boundedCache(30);
    chatRequests.current=requestPool();historyRevisions.current.clear();
    communityLoadRevision.current++;setQueuedTexts([]);
  },[user?.id]);
  const liveSelection=React.useRef({selectedCommunity,selectedChannel,selectedDm});
  liveSelection.current={selectedCommunity,selectedChannel,selectedDm};
  const peopleOnScreen=React.useRef({friends,dmConversations});peopleOnScreen.current={friends,dmConversations};
  const loadCommunity = React.useCallback(async (id) => {
    const revision=++communityLoadRevision.current,accountId=activeAccount.current;
    if (!id) return false;
    try {
      const previewRoleId = localStorage.getItem(`mooted:view-role:${id}`);
      const r = await chatRequests.current(`/api/communities/${id}${previewRoleId ? `?previewRoleId=${encodeURIComponent(previewRoleId)}` : ""}`);
      if (revision!==communityLoadRevision.current||accountId!==activeAccount.current) return false;
      if (!r.ok) {
        // Rate limited or a server hiccup: try again a few times with back-off instead of
        // leaving the community stuck on its loading screen.
        if (r.status === 429 || r.status >= 500 || !r.status) {
          const attempt = (communityRetryAttempts.current.get(String(id)) || 0) + 1;
          if (attempt <= 4) {
            communityRetryAttempts.current.set(String(id), attempt);
            setTimeout(() => {
              if (String(liveSelection.current.selectedCommunity) === String(id)) loadCommunityRef.current?.(id);
            }, 1500 * 2 ** (attempt - 1));
            return false;
          }
        }
        communityRetryAttempts.current.delete(String(id));
        communityCache.current.delete(id);
        if (((r.status === 403 && !previewRoleId) || r.status === 404) && String(liveSelection.current.selectedCommunity) === String(id)) {
          liveSelection.current = { selectedCommunity: null, selectedChannel: null };
          initialRouteLoading.current = false;
          setSelectedCommunity(null);
          setSelectedChannel(null);
          setSelectedDm(null);
          setTab('online');
        }
        if (previewRoleId && r.status === 403) localStorage.removeItem(`mooted:view-role:${id}`);
        setCommunityDetail((current) =>
          String(current?.community?.id) === String(id) ? null : current,
        );
        return false;
      }
      const data = r.data;
      if (revision!==communityLoadRevision.current||accountId!==activeAccount.current) return false;
      communityRetryAttempts.current.delete(String(id));
      communityCache.current.set(id,data);
      if(String(liveSelection.current.selectedCommunity)!==String(id))return false;
      setCommunityDetail(data);
      setSelectedChannel((current) => {
        const route=location.pathname.match(/^\/channels\/(\d+)\/(\d+)$/);const linked=route&&data.channels.find(channel=>String(channel.publicId||channel.id)===route[2]||String(channel.id)===route[2]);if(linked&&current==null)return linked.id;
        if (
          (current === "members" &&
            (data.community.owner || data.permissions?.manageCommunity)) ||
          data.channels.some(
            (channel) => String(channel.id) === String(current),
          )
        )
          return current;
        const savedChannelId = localStorage.getItem(
            `mooted:last-channel:${data.community.id}`,
          ),
          savedChannel = data.channels.find(
            (channel) => String(channel.id) === String(savedChannelId),
          );
        return (
          savedChannel?.id ||
          data.channels.find((channel) => channel.kind === "text")?.id ||
          data.channels[0]?.id ||
          null
        );
      });
      return true;
    } catch {
      setCommunityDetail((current) =>
        String(current?.community?.id) === String(id) ? null : current,
      );
      return false;
    }
  }, []);
  React.useEffect(() => {
    const viewAsRole = async (event) => {
      const communityId = event.detail?.communityId;
      if (!communityId) return;
      document.querySelector(".community-settings-close")?.click();
      await loadCommunity(communityId);
    };
    window.addEventListener("mooted-view-as-role", viewAsRole);
    return () => window.removeEventListener("mooted-view-as-role", viewAsRole);
  }, [loadCommunity]);
  const loadCommunityMessages = React.useCallback(async (id, cursor = {}) => {
    if (!id) return;
    const accountId=activeAccount.current;
    const revision=(historyRevisions.current.get(String(id))||0)+1;
    historyRevisions.current.set(String(id),revision);
    const query = cursor.before ? `?before=${cursor.before}` : cursor.after ? `?after=${cursor.after}` : cursor.around ? `?around=${cursor.around}` : cursor.latest ? "?latest=1" : "";
    const pending=(query?chatRequests.current(`/api/channels/${id}/messages${query}`,{fresh:!!cursor.fresh}):fetchDeviceChat(`/api/channels/${id}/messages`,accountId,'channel:'+id).then(async response=>({ok:response.ok,status:response.status,data:await response.json()}))).catch(()=>({ok:false,status:0}));
    if(!cursor.before&&!cursor.after&&!channelCache.current.get(id)){
      const saved=await deviceChats.read(accountId,'channel:'+id);
      if(saved&&historyRevisions.current.get(String(id))===revision&&accountId===activeAccount.current){channelCache.current.set(id,saved);if(String(liveSelection.current.selectedChannel)===String(id)){setCommunityMessages(current=>current.length?current:saved.messages);setCommunityMessagesChannel(id)}}
    }
    const r=await pending;
    if(historyRevisions.current.get(String(id))!==revision||accountId!==activeAccount.current)return;
    if(!r.ok&&[401,403,404].includes(r.status)){
      channelCache.current.delete(id);void deviceChats.delete(accountId,'channel:'+id);
      if(String(liveSelection.current.selectedChannel)===String(id))setCommunityMessages([]);
    }
    if (r.ok) {
      const data = r.data;
      // Read on another device while this one was away.
      const readElsewhere=!cursor.before&&!cursor.after&&followChannelRead(localStorage,accountId,id,data.read)&&!data.read.manual;
      if(!cursor.before&&!cursor.after&&!cursor.around){channelCache.current.set(id,data);deviceChats.set(accountId,'channel:'+id,data)}
      if(String(liveSelection.current.selectedChannel)!==String(id))return;
      if(readElsewhere)window.dispatchEvent(new CustomEvent('mooted-channel-read',{detail:{...data.read,channelId:id,returned:true}}));

      setCommunityMessages((current) => {
        if (!cursor.before && !cursor.after) {
          const first=data.messages[0]?.id;
          const last=data.messages.at(-1)?.id;
          const preserve=cursor.live&&!readElsewhere&&String(messageWindowChannel.current)===String(id);
          const earlier=preserve&&first?current.filter(message=>Number(message.id)<Number(first)):[];
          const later=preserve&&last&&data.hasMoreAfter?current.filter(message=>Number(message.id)>Number(last)):[];
          return reconcileChatMessages(current,[...earlier,...data.messages,...later]);
        }
        const merged = cursor.before ? [...data.messages, ...current] : [...current, ...data.messages];
        return [...new Map(merged.map((message) => [message.id, message])).values()].sort((a,b)=>a.id-b.id);
      });
      setCommunityMessagePage((current) => ({
        hasMoreBefore: cursor.after || cursor.live&&!readElsewhere&&current.hasMoreBefore ? current.hasMoreBefore : data.hasMoreBefore,
        hasMoreAfter: cursor.before ? current.hasMoreAfter : data.hasMoreAfter,
      }));
      setCommunityMessagesChannel(id);
      return data;
    }
  }, []);
  const liveChatLoads=React.useRef(null);liveChatLoads.current??=createLiveChatLoads({load:id=>loadCommunityMessages(id,{fresh:true,live:true}),isOpen:id=>String(liveSelection.current.selectedChannel)===String(id)});
  React.useEffect(() => {
    fetch("/api/me")
      .then(async (r) => {
        if (!r.ok) {
          // The session expired or was revoked elsewhere: drop this device's chat snapshots too.
          if (r.status === 401) await deviceChats.clearAll();
          goTo(pushRoute.current.has("install_bot")?"/login?next="+encodeURIComponent("/channels/@me?"+pushRoute.current.toString()):"/login");
          return;
        }
        const accountUser=(await r.json()).user;setUser(accountUser);if(['banned','suspended'].includes(accountUser.accountStatus))return;
        await Promise.all([loadFriends(), loadCommunities(), loadDms()]);
      })
      .catch(() => goTo(pushRoute.current.has("install_bot")?"/login?next="+encodeURIComponent("/channels/@me?"+pushRoute.current.toString()):"/login"))
      .finally(() => setLoading(false));
  }, [loadFriends, loadCommunities, loadDms]);
  React.useEffect(() => {
    if (selectedCommunity) loadCommunity(selectedCommunity);
  }, [selectedCommunity, loadCommunity]);
  React.useEffect(() => {
    if (Number.isFinite(Number(selectedChannel)))
      loadCommunityMessages(selectedChannel);
  }, [selectedChannel, loadCommunityMessages]);
  React.useEffect(() => {
    if (
      !communityDetail ||
      !Number.isFinite(Number(selectedChannel)) ||
      String(communityDetail.community.id) !== String(selectedCommunity) ||
      !communityDetail.channels.some(
        (channel) => String(channel.id) === String(selectedChannel),
      )
    )
      return;
    localStorage.setItem(
      `mooted:last-channel:${communityDetail.community.id}`,
      String(selectedChannel),
    );
    const visited = communityDetail.channels.find((channel) => String(channel.id) === String(selectedChannel));
    recordRecentChannel(communityDetail.community, visited, communityDetail.categories?.find((category) => String(category.id) === String(visited?.categoryId))?.name);
  }, [selectedCommunity, selectedChannel, communityDetail]);
  React.useEffect(() => {
    if (!user || ["banned","suspended"].includes(user.accountStatus)) return;
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    let onlineCounts=null;
    const presence = presenceBatch(changes => {
      setCommunityDetail(current => {
        if (!current?.members) return current;
        const members = patchPresence(current.members, changes);
        if (members === current.members) return current;
        const next = { ...current, members };
        communityCache.current.set(current.community.id, next);
        return next;
      });
      const {friends,dmConversations} = peopleOnScreen.current;
      if ([friends.friends,friends.incoming,friends.outgoing].some(people => knowsAnyone(people||[], changes))) loadFriends();
      if (dmConversations.some(conversation => knowsAnyone(conversation.members||[], changes))) loadDms();
      // The "x online" numbers can be a few seconds behind.
      onlineCounts ??= setTimeout(() => { onlineCounts=null; loadCommunities(); window.dispatchEvent(new CustomEvent("mooted-community-counts-updated")); }, 15000);
    });
    const disconnect = connectLiveSocket(() => withMobileFlag(`${protocol}://${location.host}/ws`), {
    onSocket: socket => { socketRef.current = socket; },
    onOpen: () => {
      const {selectedCommunity,selectedChannel}=liveSelection.current;
      loadFriends();
      loadCommunities();
      loadDms();
      window.dispatchEvent(new CustomEvent(LIVE_UPDATE_EVENT));
      window.dispatchEvent(new Event("mooted-report-active-chat"));
      if (selectedCommunity) loadCommunity(selectedCommunity);
      if (selectedChannel&&Number.isFinite(Number(selectedChannel)))loadCommunityMessages(selectedChannel,{live:true});
    },
    onMessage: (message) => {
      if(message.type==='message-notification'&&!(streamerMode().quiet&&streamerMode().muteSounds))window.dispatchEvent(new CustomEvent('mooted-message-notification',{detail:message}));
      if(message.deletedIds)for(const id of message.deletedIds)window.dispatchEvent(new CustomEvent('mooted-message-deleted',{detail:{kind:message.type==='dms-updated'?'dm':'channel',id}}));
      if(message.type==='emoji-favourites-updated')window.dispatchEvent(new Event('mooted-emoji-favourites-sync'));
      if(message.type==='user-apps-updated')window.dispatchEvent(new Event('mooted-user-apps-updated'));
      if(message.type==='gif-favourites-updated')window.dispatchEvent(new Event('mooted-gif-favourites-sync'));
      if(message.type==='channels-read')for(const read of message.reads||[]){
        followChannelRead(localStorage,activeAccount.current,read.channelId,read);
        window.dispatchEvent(new CustomEvent('mooted-channel-read',{detail:read}));
        window.dispatchEvent(new CustomEvent('mooted-reads-updated',{detail:{channelId:read.channelId,manual:read.manual||!read.caughtUp}}));
      }
      if(message.type==='stream-updated')window.dispatchEvent(new CustomEvent('mooted-stream-updated',{detail:message}));
      if(message.type==='activity-updated')window.dispatchEvent(new CustomEvent('mooted-activity-updated',{detail:message}));
      if(INTERACTION_EVENT_TYPES.includes(message.type))window.dispatchEvent(new CustomEvent(INTERACTION_EVENT,{detail:message}));
      if(["inbox-updated","community-messages-updated","messages-updated","dms-updated","communities-updated","state-updated"].includes(message.type))window.dispatchEvent(new Event("mooted-inbox-refresh"));
      const {selectedCommunity,selectedChannel}=liveSelection.current;
      if(message.type==='settings-updated')fetch('/api/me').then(response=>response.ok?response.json():null).then(data=>{if(data?.user)setUser(data.user)}).catch(()=>{});
      if (message.type === "state-updated") {
        window.dispatchEvent(new CustomEvent(LIVE_UPDATE_EVENT));
        loadFriends();loadCommunities();loadDms();
        fetch('/api/me').then(response=>response.ok?response.json():null).then(data=>{if(data?.user)setUser(data.user)}).catch(()=>{});
        if(selectedCommunity)loadCommunity(selectedCommunity);
        if(selectedChannel&&Number.isFinite(Number(selectedChannel)))loadCommunityMessages(selectedChannel,{live:true});
      }
      if (
        ["friends-updated", "profile-updated"].includes(
          message.type,
        )
      )
        loadFriends();
      if (message.type === "communities-updated")
        window.dispatchEvent(
          new CustomEvent("mooted-community-counts-updated"),
        );
      if(message.type === "dm-call-updated")window.dispatchEvent(new CustomEvent("mooted-dm-call-updated",{detail:message}));
      if(message.type === "friends-updated")window.dispatchEvent(new Event("mooted-friends-updated"));
      if(message.type === "private-keys")window.dispatchEvent(new Event("mooted-private-keys"));
      if (message.type === "dms-read") loadDms();
      if (message.type === "dms-updated") {
        loadDms();
        if(message.conversationId==null||String(message.conversationId)===String(liveSelection.current.selectedDm))setDmVersion((value) => value + 1);
      }
      if (message.type === "presence-updated") {
        window.dispatchEvent(
          new CustomEvent("mooted-presence-updated", { detail: message }),
        );
        setFullProfile((current) =>
          current?.member && message.userId!=null && String(current.member.id) === String(message.userId)
            ? { ...current, member: { ...current.member, online: Boolean(message.online), mobile: Boolean(message.mobile), ...(message.status ? { status: message.status } : {}) } }
            : current,
        );
        presence.add(message);
      }
      if (message.type === "profile-updated") {
        const changed=message.user,changedId=message.userId??changed?.id;
        if(changed){setCommunityMessages(messages=>messages.map(message=>String(message.userId)===String(changedId)?{...message,bot:changed.bot,botVerified:changed.botVerified}:message));window.dispatchEvent(new CustomEvent('mooted-profile-updated',{detail:changed}));if(String(changedId)===String(user.id))setUser(current=>({...current,...changed,settings:{...current.settings,...changed.settings}}));setFullProfile(current=>current?.member&&String(current.member.id)===String(changedId)?{...current,member:{...current.member,...changed,settings:{...current.member.settings,...changed.settings}}}:current)}

        if (String(message.userId) === String(user.id) && message.badges)
          setUser((current) => ({ ...current, badges: message.badges }));
        loadDms();
        if (selectedCommunity) loadCommunity(selectedCommunity);
        setFullProfile((current) => current?.member && message.userId!=null && String(current.member.id) === String(message.userId) ? { ...current, member: { ...current.member, badges: message.badges || current.member.badges, ...(message.plusSince!==undefined?{plusSince:message.plusSince}:{}), ...(message.bannerUrl!==undefined?{bannerUrl:message.bannerUrl}:{}) } } : current);
      }
      if (message.type === "forum-reply" && user.settings?.notifyMentions!==false) window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"New forum reply",message:message.title,tone:"info"}}));
      if (message.type === "plus-billing-gift") window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"You have a new gift link",message:`A free ${message.days||5}-day Mooted Plus gift link is ready to share in Settings → Gifts.`,tone:"success"}}));
      if (message.type === "support-reply") window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Mooted Support replied",message:"Read the answer",tone:"info",href:`/support/requests/${message.ticketId}`}}));
      if (message.type === "staff-urgent-report") window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Urgent report",message:message.reason,tone:"warning",href:"/mootedstaff/dashboard/account"}}));
      if (message.type === "bug-update") window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:`Update on bug #${message.bugId}`,message:"See what changed",tone:"info",href:bugPath({id:message.bugId})}}));
      if(message.type === "server-tag-updated") window.dispatchEvent(new Event("mooted-server-tag-updated"));
      if (message.type === "communities-updated") {
        loadCommunities();
        if (selectedCommunity) loadCommunity(selectedCommunity);
      }
      if (message.type === "voice-activity") window.dispatchEvent(new CustomEvent("mooted-voice-activity", { detail: message }));
      if (message.type === "voice-rooms-updated") {
        window.dispatchEvent(new Event(LIVE_UPDATE_EVENT));
        loadCommunities();
        if (String(message.communityId) === String(selectedCommunity))
          loadCommunity(selectedCommunity);
      }
      if (message.type === "community-events-updated")
        window.dispatchEvent(
          new CustomEvent("mooted-community-events-updated", { detail: message }),
        );
      if (message.type === "community-messages-updated") {
        const ownPending=message.clientMessageId&&queuedTextsRef.current.some(item=>item.key===message.clientMessageId);
        if(!ownPending){
          scheduleCommunityCounts();
          channelCache.current.delete(message.channelId);
          if (String(message.channelId) === String(selectedChannel))void liveChatLoads.current(selectedChannel);
        }
      }
      if(message.type==="dm-typing"&&message.user?.id)window.dispatchEvent(new CustomEvent("mooted-dm-typing",{detail:message}));
      if (message.type === "community-typing" && message.user?.id) {
        window.dispatchEvent(new CustomEvent("mooted-community-typing", { detail: message }));
        const key = `${message.channelId}:${message.user.id}`;
        setCommunityTypers((current) => {
          const next = { ...current };
          if (message.active)
            next[key] = {
              ...message.user,
              channelId: message.channelId,
              expiresAt: Date.now() + 6500,
            };
          else delete next[key];
          return next;
        });
      }
      if (message.type === "profile-draft")
        setUser((current) => ({
          ...current,
          ...message.draft,
          settings: { ...current.settings, ...message.draft.settings },
        }));
    },
    });
    const timer = setInterval(
      () =>
        socketRef.current?.readyState === 1 &&
        socketRef.current.send(JSON.stringify({ type: "ping" })),
      25000,
    );
    const unwatchMobile = watchMobileClient(() => socketRef.current);
    return () => {
      clearInterval(timer);
      unwatchMobile();
      disconnect();presence.stop();clearTimeout(onlineCounts);
    };
  }, [
    user?.id,
    loadFriends,
    loadCommunities,
    loadCommunity,
    loadCommunityMessages,
    loadDms,
  ]);
  React.useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setCommunityTypers((current) => {
        const next = Object.fromEntries(
          Object.entries(current).filter(([, item]) => item.expiresAt > now),
        );
        return Object.keys(next).length === Object.keys(current).length
          ? current
          : next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  React.useEffect(() => {
    const click = (e) => {
      if (profileOpen && !e.target.closest(".account-strip")) {
        setProfileOpen(false);
        setStatusOpen(false);
        setAccountsOpen(false);
      }
    };
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, [profileOpen]);
  React.useEffect(() => {
    const open = (event) => setMemberAction(event.detail);
    window.addEventListener("member-action", open);
    return () => window.removeEventListener("member-action", open);
  }, []);
  React.useEffect(() => {
    const show = (event) => {
      const detail = event.detail || {
          title: "Report submitted",
          message: "Thanks. Our safety team will review it.",
        };
      const text = `${detail.title || ""} ${detail.message || ""}`;
      setToast({
        ...detail,
        tone:
          detail.tone ||
          (/not sent|could not|failed|error|denied|too quickly|try again|unable/i.test(text)
            ? "warning"
            : "success"),
      });
      setTimeout(() => setToast(null), 4200);
    };
    window.addEventListener("mooted-toast", show);
    return () => window.removeEventListener("mooted-toast", show);
  }, []);
  React.useEffect(() => {
    const refresh = event => {
      scheduleCommunityCounts();
      if(event.detail?.manual)return;
      setCommunities(current=>!current.some(community=>community.unreadChannelIds?.some(id=>String(id)===String(event.detail?.channelId)))?current:current.map(community=>community.unreadChannelIds?.some(id=>String(id)===String(event.detail?.channelId))
        ? {...community,unreadChannelIds:community.unreadChannelIds.filter(id=>String(id)!==String(event.detail?.channelId))}
        : community));
      setCommunityDetail(current=>{
        if(!current)return current;
        const next=withChannelRead(current,event.detail?.channelId);if(next===current)return current;
        communityCache.current.set(current.community.id,next);
        return next;
      });
    };
    window.addEventListener("mooted-reads-updated", refresh);
    return () => window.removeEventListener("mooted-reads-updated", refresh);
  }, [scheduleCommunityCounts]);
  React.useEffect(()=>{const redeemed=event=>{if(event.detail?.id)setUser(current=>current&&String(current.id)===String(event.detail.id)?{...current,...event.detail}:current)};window.addEventListener('mooted-gift-redeemed',redeemed);return()=>window.removeEventListener('mooted-gift-redeemed',redeemed)},[]);
  React.useEffect(()=>{const open=async event=>{const target=event.detail;if(!target?.communityId)return;const response=await fetch('/api/communities/'+target.communityId);if(!response.ok)return;const detail=await response.json(),channel=detail.channels?.find(c=>String(c.id)===String(target.id));if(!channel)return;setCommunityDetail(detail);setSelectedCommunity(target.communityId);setTab('community');setSelectedChannel(channel.id);if(channel.kind==='voice')setVoiceCall({channel,community:detail.community,open:()=>{setSelectedCommunity(target.communityId);setSelectedChannel(channel.id)}})};window.addEventListener('mooted-open-cross-server-channel',open);return()=>window.removeEventListener('mooted-open-cross-server-channel',open)},[]);
  React.useEffect(()=>{const open=event=>{const channel=communityDetail?.channels?.find(item=>String(item.id)===String(event.detail)||String(item.publicId)===String(event.detail));if(channel){if(channel.kind==='voice'){const community=communityDetail.community;setVoiceCall(current=>String(current?.channel?.id)===String(channel.id)?current:{channel,community,open:()=>{setSelectedCommunity(community.id);setSelectedChannel(channel.id)}})}setSelectedChannel(channel.id)}};window.addEventListener('mooted-open-channel',open);return()=>window.removeEventListener('mooted-open-channel',open)},[communityDetail]);
  // The last DM and server that were open, for the shortcut that goes back and forth between them.
  const swapPlaces=React.useRef(null),lastPlaces=React.useRef({});
  if(lastPlaces.current.user!==user?.id)lastPlaces.current={user:user?.id};
  const unreadNavigation=React.useRef(createNavigationCache());
  React.useEffect(()=>{unreadNavigation.current.invalidate()},[communities,dmConversations,communityDetail]);
  React.useEffect(()=>{unreadNavigation.current=createNavigationCache();const warm=setTimeout(()=>unreadNavigation.current.read().catch(()=>{}),500);const invalidate=()=>unreadNavigation.current.invalidate();window.addEventListener('mooted-live-update',invalidate);window.addEventListener('mooted-inbox-refresh',invalidate);return()=>{clearTimeout(warm);window.removeEventListener('mooted-live-update',invalidate);window.removeEventListener('mooted-inbox-refresh',invalidate)}},[user?.id]);
  React.useEffect(()=>{setShortcutBindings(user?.settings?.shortcuts)},[user?.settings?.shortcuts]);
  React.useEffect(()=>{
    const shortcut=event=>{
      if(settingsOpen||event.target?.closest?.('[role="dialog"],.username-modal-backdrop,.settings-popout-layer'))return;
      const navigation=unreadNavigationKey(event);if(navigation){event.preventDefault();const accountId=user?.id;void unreadNavigation.current.read().then(items=>{if(accountId!==activeAccount.current)return;const current=selectedCommunity?{kind:'channel',id:selectedChannel}:{kind:'dm',id:selectedDm};const target=nextUnreadTarget(items,current,navigation.direction,navigation.mentions);if(!target)return;if(target.kind==='dm'){setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(target.id);setTab('dm')}else{if(String(selectedCommunity)!==String(target.communityId))selectCommunity(target.communityId);setSelectedChannel(target.id)}window.dispatchEvent(new Event('mooted-mobile-open-chat'))}).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message,tone:'warning'}})));return}
      const action=shortcutAction(event,user?.settings?.shortcuts||{});if(!action||['editLast','editNext'].includes(action)||quickSwitcherOpen&&action!=='switcher')return;// The message box and the edit box handle these.
      if(action.startsWith('quickReply')){
        // Another text box, such as search or an edit, keeps the keys for itself.
        if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]')&&!event.target.closest('.community-composer'))return;
        event.preventDefault();window.dispatchEvent(new CustomEvent('mooted-quick-reply',{detail:action==='quickReplyUp'?-1:1}));return;
      }
      if(action==='moveIntoMessages'){if(moveIntoMessages(event))event.preventDefault();return}
      event.preventDefault();
      if(['stickers','gifs','emojis'].includes(action)){
        const form=currentComposer(),button=form?.querySelector(`button[aria-label="${{stickers:'Stickers',gifs:'GIFs',emojis:'Emoji'}[action]}"]`);
        if(!button||button.disabled)return;
        const closing=button.getAttribute('aria-pressed')==='true';button.click();
        if(closing)form.querySelector('.community-composer-rich')?.focus({preventScroll:true});
        return;
      }
      if(action==='swapPlaces'||action==='swapPlacesToo'){swapPlaces.current?.();return}
      if(action==='switcher'){setQuickSwitcherOpen(value=>!value);return}
      if(['mute','deafen','camera','screen'].includes(action)){window.dispatchEvent(new Event('mooted-voice-'+action));return}
      if(action==='disconnect'){setVoiceCall(null);return}
      if(action==='plus'){openPlusPageRef.current?.();return}
      if(['settings','profile','shortcuts'].includes(action)){setSettingsTab(action==='settings'?'account':action);setSettingsOpen(true);return}
      if(action==='friends'){setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);setTab('online');return}
      if(action==='newDm'){setDmCreateOpen(true);return}
      if(action==='composer'){document.querySelector('.community-composer-rich,[contenteditable="true"],.dm-composer textarea,.notes-composer textarea')?.focus();return}
      if(action==='voiceMessage'){window.dispatchEvent(new Event('mooted-voice-message'));return}
      if(action==='search'){document.querySelector('.community-view header input,.dm-view header input,.notes-search input,.friends-search input,.forum-search-create input')?.focus();return}
      if(['nextChannel','previousChannel'].includes(action)){const channels=(communityDetail?.channels||[]).filter(channel=>!['link','voice','category'].includes(channel.kind)),index=channels.findIndex(channel=>String(channel.id)===String(selectedChannel));if(channels.length)setSelectedChannel(channels[(index+(action==='nextChannel'?1:-1)+channels.length)%channels.length].id)}
    };
    window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);
  },[user?.id,user?.settings?.shortcuts,settingsOpen,communityDetail,selectedChannel,selectedCommunity,selectedDm,quickSwitcherOpen]);
  React.useEffect(() => {
    const move = (event) => {
      setSelectedChannel(event.detail.channelId);
      setVoiceCall((current) =>
        current
          ? {
              ...current,
              channel: {
                ...current.channel,
                id: event.detail.channelId,
                name: event.detail.channelName,
              },
              open: () => setSelectedChannel(event.detail.channelId),
            }
          : current,
      );
    };
    window.addEventListener("mooted-voice-moved", move);
    return () => window.removeEventListener("mooted-voice-moved", move);
  }, []);
  React.useEffect(() => {
    const close = () => {
      setServerContext(null);
    };
    const blockNativeMenu = (event) => event.preventDefault();
    document.addEventListener("mousedown", close);
    document.addEventListener("contextmenu", blockNativeMenu);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("contextmenu", blockNativeMenu);
    };
  }, []);
  const logout = async () => {
    await deviceChats.clear(user.id);
    await fetch("/api/logout", { method: "POST" });
    goTo("/login");
  };
  const friendAction = async (url, method = "POST", body) => {
    const r = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
      const data = await r.json();
      throw new Error(data.error || "Could not update friends.");
    }
    const result=await r.json().catch(()=>({}));
    await loadFriends();
    return result;
  };
  const openRequestProfile=(item)=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...item,id:item.userId}}}));
  const requestRowClick=(event,item)=>{if(event.target.closest('button,a,.server-tag-chip'))return;openRequestProfile(item)};
  const requestRowKey=(event,item)=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();openRequestProfile(item)}};
  const friendRequestPending=React.useRef(false);
  const sendRequest = async (e) => {
    e.preventDefault();
    if(friendRequestPending.current)return;
    friendRequestPending.current=true;
    setFriendRequestBusy(true);
    setFriendMessage(null);
    try {
      const result=await friendAction("/api/friends/request", "POST", {
        username: friendName,
      });
      if(result.accepted&&result.userId){setFriendName('');await openDm(result.userId);return;}
      setFriendMessage({text:"Friend request sent.", success:true});
      setFriendName("");
    } catch (error) {
      setFriendMessage({text:error.message, success:false});
    } finally {
      friendRequestPending.current=false;
      setFriendRequestBusy(false);
    }
  };
  const createDm = async (userIds, name = "", avatar = null, group = userIds.length > 1) => {
    const response = await fetch("/api/dms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds, name, group }),
      }),
      data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Could not create conversation.");
    if (group && avatar) {
      const body = new FormData();
      body.append("avatar", avatar);
      const avatarResponse = await fetch(`/api/dms/${data.id}/avatar`, {
        method: "POST",
        body,
      });
      if (!avatarResponse.ok)
        throw new Error(
          (await avatarResponse.json()).error ||
            "The group was created, but its picture could not be uploaded.",
        );
    }
    await loadDms();
    setSelectedCommunity(null);
    setSelectedDm(data.id);
    setTab("dm");

  };
  const notesOpen=tab==='dm'&&Boolean(dmConversations.find(item=>item.id===Number(selectedDm))?.notes);
  const openNotes=async()=>{
    try{
      const response=await fetch('/api/notes',{method:'POST'}),data=await response.json();
      if(!response.ok)throw Error(data.error||'Please try again in a moment.');
      if(!dmConversations.some(item=>item.id===data.id))await loadDms();
      setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(data.id);setTab('dm');setFavouritesView(false);
      window.dispatchEvent(new Event('mooted-mobile-open-chat'));
    }catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not open your notes',message:error.message,tone:'warning'}}))}
  };
  const openDm = async (userId) => {
    const existing=dmConversations.find(item=>!item.group&&!item.notes&&item.members.some(member=>String(member.id)===String(userId)));
    if(existing){setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(existing.id);setTab('dm');window.dispatchEvent(new Event('mooted-mobile-open-chat'));return}
    try {
      const response = await fetch("/api/dms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userIds: [userId] }),
        }),
        data = await response.json();
      if (response.status === 409 && data.requestId) { openMessageRequests(data.requestId); return; }
      if (!response.ok)
        throw new Error(data.error || "Could not open this conversation.");
      await loadDms();
      setSelectedCommunity(null);
      setCommunityDetail(null);
      setSelectedChannel(null);
      setSelectedDm(data.id);
      setTab("dm");
      window.dispatchEvent(new Event('mooted-mobile-open-chat'));
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent("mooted-toast", {
          detail: { title: "Could not open message", message: error.message },
        }),
      );
    }
  };
  const openVoiceCall = (prompt) => {
    const open = () => {
      if (prompt.dmId) {
        setSelectedCommunity(null);
        setSelectedDm(prompt.dmId);
        setTab("dm");
      } else {
        setSelectedCommunity(prompt.community.id);
        setSelectedChannel(prompt.channel.id);
      }
    };
    setVoiceCall({...prompt, open});
    open();
  };
  // The share button beside your current game: join first, then start sharing as soon as the call is connected.
  const shareOnJoin=React.useRef(null);
  const shareScreenIn=({channel,conversation})=>{
    shareOnJoin.current={id:channel?String(channel.id):'dm:'+conversation.id,until:Date.now()+60000};
    setVoiceState(current=>({...current,status:'Disconnected'}));
    if(channel)requestVoiceJoin({channel,community:communityDetail.community});
    else startDmCall(dmConversations.find(item=>item.id===conversation.id));
  };
  React.useEffect(()=>{
    const wanted=shareOnJoin.current;
    if(!wanted||!voiceCall||voiceState.status!=='In voice chat')return;
    shareOnJoin.current=null;
    if(wanted.id===String(voiceCall.channel.id)&&Date.now()<wanted.until&&!voiceState.sharingScreen)window.dispatchEvent(new Event('mooted-voice-screen'));
  },[voiceCall,voiceState.status]);
  const requestVoiceJoin = async (prompt) => {
    if (!prompt.dmId && user.settings.confirmVoiceJoin === true && !await confirmAction({title:'Join voice channel?',text:<>You’ll join <b>{prompt.channel.name}</b>, and people there may hear you.</>,action:'Join'})) return;
    if (user.settings.peerVoiceWarningAcknowledged === true) openVoiceCall(prompt);
    else setVoicePrompt(prompt);
  };
  const startDmCall = async (conversation) => {
    if(voiceCall?.dmId===conversation.id){window.dispatchEvent(new CustomEvent('mooted-dm-call-show',{detail:{conversationId:conversation.id}}));return}
    if(!conversation.group&&conversation.members.some(member=>member.deleted))return;
    const title =
      conversation.name ||
      conversation.members
        .filter((member) => member.id !== user.id)
        .map((member) => member.displayName)
        .join(", ") ||
      "Direct message";
    if(user.settings.confirmCalls===true){
      const current=await fetch('/api/dms/'+conversation.id+'/call').then(response=>response.ok?response.json():null).catch(()=>null);
      if(!current?.call&&!await confirmAction({title:'Start a call?',text:<>This will call <b>{title}</b>.</>,action:'Call'}))return;
    }
    requestVoiceJoin({
      dmId: conversation.id,
      channel: { id: `dm:${conversation.id}`, name: title },
      community: { id: `dm-${conversation.id}`, name: "Direct Messages" },
    });
  };
  React.useEffect(() => {
    const open = (event) => openDm(event.detail);
    const call=event=>startDmCall(event.detail);
    // Opens a conversation (group DMs too) by its id; used by the desktop app's notifications.
    const openConversation=event=>{const id=Number(event.detail);if(!id)return;setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(id);setTab('dm')};
    window.addEventListener("mooted-open-dm", open);
    window.addEventListener("mooted-open-conversation", openConversation);
    window.addEventListener("mooted-profile-call",call);
    return () => {window.removeEventListener("mooted-open-dm", open);window.removeEventListener("mooted-open-conversation", openConversation);window.removeEventListener("mooted-profile-call",call)};
  }, [user?.id,user?.settings.peerVoiceWarningAcknowledged,user?.settings.confirmCalls,voiceCall?.dmId]);
  const closeDm = async (id, options = {}) => {
    await fetch(`/api/dms/${id}${options.silent ? "?silent=1" : ""}`, {
      method: "DELETE",
    });
    if (String(selectedDm) === String(id)) {
      setSelectedDm(null);
      setTab("online");
    }
    await loadDms();
  };
  const saveProfile = async (changes) => {
    const r = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    setUser(data.user);
    return data.user;
  };
  // A voice or stage channel opened from Favourites joins once its server has loaded, like a sidebar click.
  const pendingFavouriteVoice = React.useRef(null);
  React.useEffect(() => { const pending = pendingFavouriteVoice.current; if (!pending || String(communityDetail?.community?.id) !== String(pending.communityId)) return; pendingFavouriteVoice.current = null; chooseCommunityChannel(pending.channelId); });
  const chooseCommunityChannel = (id) => {
    const channel = communityDetail?.channels.find(
      (item) => String(item.id) === String(id),
    );
    if (channel?.kind === "voice") {
      if (String(voiceCall?.channel.id) === String(channel.id)) {
        setSelectedChannel(channel.id);
        return;
      }
      requestVoiceJoin({channel, community:communityDetail.community});
      return;
    }
    if (String(id) !== String(selectedChannel)) {
      setCommunityMessages([]);
      setCommunityMessagesChannel(null);
    }
    setSelectedChannel(id);
  };
  const acknowledgeVoiceWarning = async () => {
    const prompt = voicePrompt;
    if (!prompt) return;
    const response = await fetch("/api/me/voice-warning", {method:"POST"});
    if (!response.ok) throw new Error("Could not save your acknowledgement. Try again.");
    setUser(current=>current?.id===user.id
      ? {...current, settings:{...current.settings, peerVoiceWarningAcknowledged:true}}
      : current);
    openVoiceCall(prompt);
    setVoicePrompt(null);
  };
  const leaveVoice = () => {
    playVoiceSound("leave");
    setVoiceCall(null);
    setVoiceState({
      participants: [],
      status: "Disconnected",
      error: "",
      muted: voiceState.muted,
      deafened: voiceState.deafened,
    });
    if (
      communityDetail?.channels.find(
        (item) => String(item.id) === String(selectedChannel),
      )?.kind === "voice"
    )
      setSelectedChannel(
        communityDetail.channels.find((item) => item.kind === "text")?.id ||
          null,
      );
  };
  useDesktopOverlay(voiceState,voiceCall,leaveVoice);
  const [favouritesView, setFavouritesView] = React.useState(false);
  const selectCommunity = (id) => {
    setFavouritesView(false);
    const alreadySelected = String(selectedCommunity) === String(id);
    const hasDetail = String(communityDetail?.community?.id) === String(id);
    const change = () => {
      setSelectedCommunity(id);
      setTab("community");
      if (!alreadySelected) {
        const cached=communityCache.current.get(id);
        const saved=localStorage.getItem(`mooted:last-channel:${id}`);
        const channel=cached?.channels.find(item=>String(item.id)===String(saved))||cached?.channels.find(item=>item.kind==='text');
        const nextChannel=channel?.id||(saved&&Number(saved))||null;
        const history=channelCache.current.get(nextChannel);
        liveSelection.current={selectedCommunity:id,selectedChannel:nextChannel};
        setCommunityDetail(cached||null);
        setSelectedChannel(nextChannel);
        setCommunityMessages(history?.messages||[]);
        setCommunityMessagePage(history?{hasMoreBefore:history.hasMoreBefore,hasMoreAfter:history.hasMoreAfter}:{});
        setCommunityMessagesChannel(history?nextChannel:null);
      }
    };
    if (!alreadySelected || !hasDetail) {
      change();
      if (alreadySelected && !hasDetail) loadCommunity(id);
    } else setTab("community");
  };
  React.useEffect(() => {
    const openCommunity = (event) => {
      selectCommunity(event.detail);
      loadCommunities();
    };
    window.addEventListener("mooted-open-community", openCommunity);
    return () =>
      window.removeEventListener("mooted-open-community", openCommunity);
  }, [loadCommunities, selectedCommunity, communityDetail]);
  // An invite accepted on the invite page (/invite/<code>) is opened here once the account is loaded;
  // one only remembered goes back to the invite card so the join is always an explicit click.
  usePendingInviteJoin(Boolean(user), (community) => window.dispatchEvent(new CustomEvent("mooted-open-community", { detail: community.id })), (code) => goTo("/invite/" + code));
  const returnHome = () => {
    setFavouritesView(false);
    initialRouteLoading.current=false;
    setSelectedCommunity(null);
    setCommunityDetail(null);
    setSelectedChannel(null);
    setSelectedDm(null);
    setTab("online");
  };
  const leaveCommunity = async () => {
    if (!leaveTarget) return;
    const response = await fetch(`/api/communities/${leaveTarget.id}/leave`, {
      method: "POST",
    });
    if (response.ok) {
      setLeaveTarget(null);
      returnHome();
      await loadCommunities();
    }
  };


  const markCommunitiesRead=async ids=>{
    for(const communityId of ids){
      const response=await fetch(`/api/communities/${communityId}/read`,{method:"PUT"}).catch(()=>null);if(!response?.ok)continue;
      for(const read of (await response.json()).reads||[]){const key=channelReadKey(user.id,read.channelId);localStorage.setItem(key,String(read.messageId));localStorage.removeItem(`${key}:manual`)}
      window.dispatchEvent(new CustomEvent("mooted-community-marked-read",{detail:{communityId}}));
    }
    await loadCommunities();
  };

  React.useEffect(() => {
    const selector = [
      ".community-member-profile",
      ".note-author-card",
      ".dm-sidebar-profile",
      ".dm-profile-card",
      ".server-context-menu",
      ".status-menu",
      ".account-menu",
      ".notes-plus-menu",
      ".notes-emoji-picker",
      ".server-composer-menu",
      ".mooted-emoji-picker",
      ".mooted-message-menu",
      ".dm-message-emoji-picker",
      ".dm-composer-emoji",
      ".dm-details",
      ".community-pins-panel",
      ".community-search-panel",
      ".image-context-menu",
      // Every reaction has a card, hidden until the mouse is on it.
      "button:hover>.reaction-hover-card",
      ".pinned-notes-panel",
    ].join(",");
    let frame = 0, popupsOpen = false;
    const clamp = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Runs for every DOM change and scroll frame: skip the layout reads unless a popup is open.
        // Slide-up sheets place themselves, so they are left out before anything is measured.
        const popups = [...document.querySelectorAll(selector)].filter(element => !element.closest(".mobile-message-action-sheet,.mobile-channel-action-sheet,.mobile-profile-sheet,.mobile-community-sheet,[data-phone-popup],.mobile-picker-dock,.mobile-app-sheet"));
        popupsOpen = popups.length > 0;
        if (!popupsOpen) return;
        const app = document.querySelector(".mooted-app"),
          scale =
            app && app.offsetWidth
              ? app.getBoundingClientRect().width / app.offsetWidth
              : 1;
        popups.forEach((element) => {
          if (!element.getClientRects().length) return;
          element.style.translate = "";
          const rect = element.getBoundingClientRect(),
            margin = 8;
          let x = 0,
            y = 0;
          if (rect.width > innerWidth - margin * 2) {
            element.style.maxWidth = `${(innerWidth - margin * 2) / scale}px`;
            x = margin - rect.left;
          } else {
            if (rect.right > innerWidth - margin)
              x = innerWidth - margin - rect.right;
            if (rect.left < margin) x += margin - rect.left;
          }
          if (rect.height > innerHeight - margin * 2) {
            element.style.maxHeight = `${(innerHeight - margin * 2) / scale}px`;
            element.style.overflowY = "auto";
            y = margin - rect.top;
          } else {
            if (rect.bottom > innerHeight - margin)
              y = innerHeight - margin - rect.bottom;
            if (rect.top < margin) y += margin - rect.top;
          }
          if (x || y) element.style.translate = `${x / scale}px ${y / scale}px`;
        });
      });
    };
    const observer = new MutationObserver(clamp);
    observer.observe(document.body, { childList: true, subtree: true });
    // A tap can open or close a menu by changing classes only; check once after it.
    const afterClick = () => clamp();
    const onScroll = () => { if (popupsOpen) clamp(); };
    document.addEventListener("click", afterClick, true);
    window.addEventListener("resize", clamp);
    window.addEventListener("scroll", onScroll, true);
    clamp();
    return () => {
      observer.disconnect();
      document.removeEventListener("click", afterClick, true);
      window.removeEventListener("resize", clamp);
      window.removeEventListener("scroll", onScroll, true);
      cancelAnimationFrame(frame);
    };
  }, []);
  setChatPrefs(user?.settings,selectedCommunity&&communityDetail?.permissions?.manageMessages);
  const appPingCount = communities.reduce((total,community)=>total+Math.max(0,Number(community.mentionCount)||0),0)
    + shownDmConversations.reduce((total,conversation)=>total+(conversation.muted?0:Math.max(0,Number(conversation.unreadCount)||0)),0);
  useAppBadge(user&&user.settings?.showUnreadCount!==false?appPingCount:0);
  // Mobile home tile badge: unread direct messages (muted ones excluded) plus incoming friend requests.
  const homeUnreadCount = shownDmConversations.reduce((total,conversation)=>total+(conversation.muted?0:Math.max(0,Number(conversation.unreadCount)||0)),0) + (friends.incoming?.length||0);
  // Back on a phone brings an older address with it; count those so the address below is written again.
  const [addressVisit,setAddressVisit]=React.useState(0);
  React.useEffect(()=>{const back=event=>{if(event.isTrusted&&event.state?.mootedMobile&&location.pathname.startsWith('/channels/'))setAddressVisit(count=>count+1)};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[]);
  React.useEffect(() => {
    if (!user) return;
    const pingPrefix = appPingCount > 0 && user.settings.showUnreadCount !== false ? `(${appPingCount}) ` : '';
    if(initialRouteLoading.current&&!selectedCommunity)return;
    if(selectedCommunity&&String(communityDetail?.community?.id)!==String(selectedCommunity))return;
    if (
      selectedCommunity &&
      communityDetail &&
      String(communityDetail.community.id) === String(selectedCommunity)
    ) {
      const channel = communityDetail.channels.find(
        (item) => String(item.id) === String(selectedChannel),
      );
      if (channel) {
        initialRouteLoading.current=false;
        document.title = `${pingPrefix}Mooted | #${channel.name} | ${communityDetail.community.name}`;
        history.replaceState(
          history.state || {},
          "",
          `/channels/${communityDetail.community.publicId}/${channel.publicId}${channel.kind==="forum"?location.search:""}`,
        );
      } else if (selectedChannel === "members") {
        document.title = `${pingPrefix}Mooted | Members | ${communityDetail.community.name}`;
        history.replaceState(
          history.state || {},
          "",
          `/channels/${communityDetail.community.publicId}/members`,
        );
      }
    } else if (!selectedCommunity && tab === "discover") {
      document.title = `${pingPrefix}Mooted | Explore`;
      history.replaceState(history.state || {}, "", `/channels/@discover${new URLSearchParams(location.search).has("bot")?"?bot="+encodeURIComponent(new URLSearchParams(location.search).get("bot")):""}`);
    } else if (!selectedCommunity) {
      document.title = `${pingPrefix}Mooted | My Friends`;
      history.replaceState(history.state || {}, "", `/channels/@me`);
    }
  }, [
    selectedCommunity,
    selectedChannel,
    communityDetail,
    tab,
    user?.publicId,
    user?.settings?.showUnreadCount,
    addressVisit,
    appPingCount,
  ]);
  const copyUserId = async () => {
    const value = String(user.publicId);
    const legacy = () => {
      const input = document.createElement("textarea");
      input.value = value;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      if (copied) notifyCopied();
      return copied;
    };
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(value);
      else if (!legacy()) throw new Error();
      setIdCopied(true);
      setStatusOpen(false);
      setAccountsOpen(false);
      setTimeout(() => setIdCopied(false), 1800);
    } catch {
      if (legacy()) {
        setIdCopied(true);
        setTimeout(() => setIdCopied(false), 1800);
      }
    }
  };
  if (loading || !user)
    return (
      <div className="app-loading">
        <Logo large />
        <span>Opening Mooted…</span>
      </div>
    );
  if(["banned","suspended"].includes(user.accountStatus))return <RestrictedAccountPage user={user}/>;
  const initial = (user.displayName || user.username)[0].toUpperCase();
  const visibleFriends =
    friends.friends.filter(friend=>(tab!=="online"||friend.online)&&`${friend.displayName} ${friend.username}`.toLowerCase().includes(friendSearch.trim().toLowerCase()));


  // Right-clicking a server opens its menu without switching to it. The server is only opened
  // when a menu action needs the community view (invite, settings, create channel, ...).
  const openCommunityContext = (event, community) => {
    event.preventDefault();
    event.stopPropagation();
    setServerHover(null);
    const current=String(selectedCommunity)===String(community.id);
    setServerContext({ community, left: event.clientX, top: event.clientY, permissions: current?communityDetail?.permissions:null });
    if(!current)fetch(`/api/communities/${community.id}`).then(response=>response.ok?response.json():null).then(detail=>{if(detail?.permissions)setServerContext(value=>value&&String(value.community.id)===String(community.id)?{...value,permissions:detail.permissions}:value)}).catch(()=>{});
  };
  const serverContextPermissions=serverContext&&String(selectedCommunity)===String(serverContext.community.id)&&communityDetail?.permissions||serverContext?.permissions;
  const runServerContextAction=action=>{
    const id=serverContext?.community?.id;
    if(id==null)return;
    if(String(selectedCommunity)===String(id)&&String(communityDetail?.community?.id)===String(id)){window.dispatchEvent(new CustomEvent("community-action",{detail:action}));return}
    // Inviting people to another server should not switch you into it: load that server and open its invite dialog here.
    if(action==="invite"){fetch(`/api/communities/${id}`).then(response=>response.ok?response.json():null).then(data=>{if(data?.community)setContextInvite(data)}).catch(()=>{});return}
    queueCommunityAction({id:String(id),action});
    selectCommunity(id);
  };
  const makeServerDragImage = (community, source) => {
    const size = 56,
      canvas = document.createElement("canvas"),
      scale = Math.max(1, window.devicePixelRatio || 1),
      rect = source.getBoundingClientRect();
    canvas.width = size * scale;
    canvas.height = size * scale;
    canvas.style.cssText = `position:fixed;z-index:99999;left:${rect.left + (rect.width - size) / 2}px;top:${rect.top + (rect.height - size) / 2}px;width:${size}px;height:${size}px;pointer-events:none`;
    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.save();
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#625bea";
    context.fillRect(0, 0, size, size);
    const image = source.querySelector("img");
    if (image?.complete && image.naturalWidth) {
      context.drawImage(image, 0, 0, size, size);
    } else {
      context.fillStyle = "#fff";
      context.font = "900 16px Inter, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        community.name.slice(0, 2).toUpperCase(),
        size / 2,
        size / 2,
      );
    }
    context.restore();
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
    context.lineWidth = 5;
    context.strokeStyle = "#121118";
    context.stroke();
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    context.lineWidth = 2;
    context.strokeStyle = "#8178ff";
    context.stroke();
    document.body.appendChild(canvas);
    return canvas;
  };
  // What the tab bar should show for the page that is open; nothing while a server is still loading.
  const tabEntry=(()=>{
    if(selectedCommunity){
      const community=communityDetail?.community;if(String(community?.id)!==String(selectedCommunity)||!selectedChannel)return null;
      const channel=communityDetail.channels.find(item=>String(item.id)===String(selectedChannel));
      return {kind:'community',key:`channel:${selectedCommunity}:${selectedChannel}`,communityId:selectedCommunity,channelId:selectedChannel,channel:channel&&{id:channel.id,kind:channel.kind,media:channel.media,stage:channel.stage,announcement:channel.announcement,name:channel.name},label:channel?.name||(String(selectedChannel).includes('members')?'Members':community.name),subtitle:community.name,icon:community.iconUrl};
    }
    if(tab==='dm'){
      const conversation=dmConversations.find(item=>String(item.id)===String(selectedDm));if(!conversation)return null;
      return {kind:'dm',key:`dm:${selectedDm}`,dmId:selectedDm,label:dmTitle(conversation,user.id),icon:conversation.avatarUrl||(!conversation.group&&conversation.members?.find(member=>String(member.id)!==String(user.id))?.avatarUrl)||''};
    }
    const page={discover:'Explore',plus:'Mooted Plus',requests:'Message requests',community:null}[tab];if(page===null)return null;
    return {kind:'page',key:`page:${page?tab:'online'}`,page:page?tab:'online',label:page||'Friends'};
  })();
  const openTabEntry=entry=>{
    if(entry.kind==='community'){
      selectCommunity(entry.communityId);
      // Opening a tab never joins a voice channel by itself.
      if(!entry.channelId||entry.channel?.kind==='voice'&&String(voiceCall?.channel.id)!==String(entry.channelId))return;
      const history=channelCache.current.get(entry.channelId);
      liveSelection.current={selectedCommunity:entry.communityId,selectedChannel:entry.channelId};
      setSelectedChannel(entry.channelId);setCommunityMessages(history?.messages||[]);
      setCommunityMessagePage(history?{hasMoreBefore:history.hasMoreBefore,hasMoreAfter:history.hasMoreAfter}:{});
      setCommunityMessagesChannel(history?entry.channelId:null);
      return;
    }
    setFavouritesView(false);setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);
    setSelectedDm(entry.kind==='dm'?entry.dmId:null);setTab(entry.kind==='dm'?'dm':entry.page);
  };
  if(tabEntry?.kind==='community')lastPlaces.current.server=tabEntry.communityId;
  if(tabEntry?.kind==='dm'&&!notesOpen)lastPlaces.current.dm=tabEntry.dmId;
  swapPlaces.current=()=>{
    if(selectedCommunity){
      const conversations=dmConversations.filter(item=>!item.notes),dm=conversations.find(item=>String(item.id)===String(lastPlaces.current.dm))||conversations[0];
      if(!dm){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'You have no direct messages yet'}}));return}
      openTabEntry({kind:'dm',dmId:dm.id});
    }else{
      const community=communities.find(item=>String(item.id)===String(lastPlaces.current.server))||communities[0];if(!community)return;
      selectCommunity(community.id);
    }
    window.dispatchEvent(new Event('mooted-mobile-open-chat'));
  };
  const communityRailButton = (community) => (
    <button
      draggable
      key={community.id}
      className={`server-button community-rail-button ${String(selectedCommunity) === String(community.id) ? "active" : ""} ${String(draggedCommunity?.id) === String(community.id) ? "dragging" : ""}`}
      aria-label={community.name}
      onDragStart={(event) => {
        serverDragPreviewRef.current?.remove();
        const ghost = makeServerDragImage(community, event.currentTarget);
        serverDragPreviewRef.current = ghost;
        event.dataTransfer.setDragImage(ghost, 28, 28);
        requestAnimationFrame(() => {
          if (serverDragPreviewRef.current === ghost) {
            ghost.style.setProperty("left", "-200px");
            ghost.style.setProperty("top", "-200px");
          }
        });
        setDraggedCommunity(community);
        setServerHover(null);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(community.id));
      }}
      onDragEnd={() => {
        serverDragPreviewRef.current?.remove();
        serverDragPreviewRef.current = null;
        setDraggedCommunity(null);
      }}
      onMouseEnter={(event) => {
        if(event.currentTarget.closest('[data-server-rail-expanded="true"]')){setServerHover(null);return}
        if (draggedCommunity) return;
        const rect = event.currentTarget.getBoundingClientRect(),
          app = event.currentTarget.closest(".mooted-app"),
          appRect = app?.getBoundingClientRect(),
          scaleX = appRect && app?.offsetWidth ? appRect.width / app.offsetWidth : 1,
          scaleY = appRect && app?.offsetHeight ? appRect.height / app.offsetHeight : 1,
          cardHeight = community.voiceMembers?.length ? 98 : 71,
          halfCardHeight = (cardHeight * scaleY) / 2,
          visualCenter = Math.max(
            halfCardHeight + 8,
            Math.min(
              window.innerHeight - halfCardHeight - 8,
              rect.top + rect.height / 2,
            ),
          );
        setServerHover({
          community,
          left: (rect.right + 14 - (appRect?.left || 0)) / scaleX,
          top: (visualCenter - (appRect?.top || 0)) / scaleY,
        });
      }}
      onMouseLeave={() => setServerHover(null)}
      onClick={() => {
        setServerHover(null);
        selectCommunity(community.id);
      }}
      onContextMenu={(event) => openCommunityContext(event, community)}
    >
      {community.iconUrl ? (
        <img src={community.iconUrl} alt="" draggable={false} />
      ) : (
        <span className="server-rail-initials">{community.name.slice(0, 2).toUpperCase()}</span>
      )}
      {community.voiceMembers?.length > 0 && <span className="server-voice-badge" role="img" aria-label="Voice channel active"><Volume2/></span>}
      <span className="server-rail-row-copy"><b>{community.name}</b><small><i/>{(community.onlineCount||0).toLocaleString('en-GB')} online</small></span>
      {community.unreadCount > 0 && (
        <i className="server-unread-dot" aria-hidden="true" />
      )}
      {community.mentionCount > 0 && (
        <em className="server-mention-badge">
          {community.mentionCount > 99 ? "99+" : community.mentionCount}
        </em>
      )}
    </button>
  );

  return (
    <main
      ref={markAppScope}
      data-high-contrast={user.settings.highContrast === true ? "" : undefined}
      data-reduce-motion={user.settings.reducedMotion === true ? "" : undefined}
      data-follow-system-motion={user.settings.followSystemMotion !== false ? "" : undefined}
      data-composer-focus-ring={user.settings.composerFocusRing === true ? "" : undefined}
      data-hide-reactions={user.settings.showReactions === false ? "" : undefined}
      data-hide-timestamp-button={user.settings.showTimestampButton === false ? "" : undefined}
      data-hide-gif-button={user.settings.showGifButton === false ? "" : undefined}
      data-hide-sticker-button={user.settings.showStickerButton === false ? "" : undefined}
      data-hide-emoji-button={user.settings.showEmojiButton === false ? "" : undefined}
      data-hide-plus-button={user.settings.showPlusButton === false ? "" : undefined}
      data-hide-favourites-button={user.settings.showFavouritesButton === false ? "" : undefined}
      data-hide-download-button={user.settings.showDownloadButton === false ? "" : undefined}
      data-dense-chat={user.settings.compactMode === true ? "" : undefined}
      data-chat-group-spacing={Number.isFinite(user.settings.messageGroupSpacing) ? "" : undefined}
      data-channel-typing={user.settings.channelTypingDisplay}
      data-chat-font-size={user.settings.chatFontSize || undefined}
      data-underline-message-links={user.settings.underlineMessageLinks === true ? "" : undefined}
      data-dim-strikethrough={user.settings.dimStrikethrough === true ? "" : undefined}
      className={`mooted-app theme-${THEMES_ENABLED ? user.theme || "dark" : "dark"} ${selectedCommunity ? "community-mode" : ""} ${tab === "discover" ? "discover-mode" : ""} ${user.avatarUrl ? "has-avatar" : ""}`}
      style={{
        "--chat-sidebar-width": Number.isFinite(sidebarWidths.server) ? sidebarWidths.server + "px" : undefined,
        "--chat-media-saturation": (user.settings.chatMediaSaturation ?? 100) + "%",
        "--chat-group-spacing": Number.isFinite(user.settings.messageGroupSpacing) ? user.settings.messageGroupSpacing + "px" : undefined,
        "--chat-text-size": user.settings.chatFontSize ? user.settings.chatFontSize + "px" : undefined,
        "--avatar-image": user.avatarUrl ? `url(${user.avatarUrl})` : "none",
      }}
    >
      <MobileNotifications key={user.id} userId={user.id} prompt/>
      <MessageNotificationAnnouncer enabled={user.settings.announceMessageNotifications === true}/>
      <ExternalLinkGuard />
      <InAppBotInstall initial={pendingBotInstall(pushRoute.current)}/>
      <InteractionModalHost EmojiPicker={ServerEmojiPicker} />
      <MemberModViewHost Select={MootedSelect} currentCommunityId={selectedCommunity}/>
      <NotificationInbox key={`inbox:${user.id}`} onOpen={item=>{if(item.kind==='dm'){setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(item.dmId);setTab('dm')}else{if(String(selectedCommunity)!==String(item.communityId)){setCommunityDetail(null);setCommunityMessages([])}setSelectedCommunity(item.communityId);setSelectedChannel(item.channelId);setTab('community')}let tries=0;const jump=()=>{const el=document.getElementById((item.kind==='dm'?'dm-message-':'message-')+item.id);if(el){el.scrollIntoView({block:'center',behavior:'auto'});el.classList.add('inbox-jump-highlight');setTimeout(()=>el.classList.remove('inbox-jump-highlight'),1800)}else if(++tries<30)setTimeout(jump,100)};setTimeout(jump,150)}}/>

      <DesktopChatTabs user={user} key={`tabs:${user.id}`} hidden={user.settings?.showTabBar===false} userId={user.id} communities={communities} conversations={shownDmConversations} current={tabEntry} onOpen={openTabEntry} onSearch={()=>setQuickSwitcherOpen(true)}/>
      <MobileNavigation serverId={selectedCommunity} selection={String(selectedChannel)+':'+String(selectedDm)+':'+tab} user={user} decorationParts={{AvatarDecoration,ProfileFrame,avatarDecorationClass,frameClass}} renderBadges={member=><ProfileBadges user={member}/>} communities={communities} conversations={shownDmConversations} isChat={!!selectedCommunity||tab==='dm'} fullscreen={!!selectedCommunity||tab==='dm'||tab==='discover'} onCommunity={selectCommunity} onConversation={id=>{setSelectedCommunity(null);setSelectedDm(id);setTab('dm')}} onFriends={next=>{setSelectedCommunity(null);setSelectedDm(null);setTab(next||'online')}} onMessages={()=>{setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null)}} onUser={setUser} onSettings={(next,direct)=>{setSettingsTab(next||'profile');setSettingsMobilePage(!!direct);setSettingsOpen(true)}}/>
      <aside className="server-rail">
        <button
          className={`server-button home ${!favouritesView && !selectedCommunity && !notesOpen && tab !== "discover" ? "active" : ""}`}
          aria-label="Mooted home"
          onClick={returnHome}
        >
          <Logo /><span className="server-rail-row-copy"><b>Mooted</b><small>Your conversations</small></span>
          {friends.incoming?.length>0&&<span className="home-friend-request-badge" aria-label={`${friends.incoming.length} incoming friend requests`}>{friends.incoming.length>99?'99+':friends.incoming.length}</span>}
          {homeUnreadCount>0&&<span className="home-unread-badge" aria-label={`${homeUnreadCount} unread`}>{homeUnreadCount>99?'99+':homeUnreadCount}</span>}
        </button>
        <button type="button" className={`server-button favourites-rail-button ${favouritesView ? "active" : ""}`} aria-label="Favourites" aria-pressed={favouritesView} title="Favourites" onClick={() => setFavouritesView((value) => !value)}><Star fill="currentColor" /></button>
        {/* Private notes, one click away wherever you are. */}
        <button type="button" className={`server-button notes-rail-button${notesOpen&&!favouritesView&&!selectedCommunity?' active':''}`} aria-label="Personal notes" title="Personal notes" onClick={openNotes}><PersonalNotesIcon/></button>
        <div className="rail-divider" />
        <div className="server-list-dropzone">
          <ServerFolderList communities={communities} layout={folderLayout} save={saveFolders} renderServer={communityRailButton} selected={selectedCommunity} onMarkRead={markCommunitiesRead}/>
        </div>
        <button
          className="server-button ghost"
          title="Create or join a community"
          onClick={() => setCommunityOpen(true)}
        >
          <Plus /><span className="server-rail-row-copy"><b>Add Community</b></span>
        </button>
        <button
          className={`server-button ghost ${tab === "discover" ? "active" : ""}`}
          title="Explore communities"
          onClick={() => {
            setSelectedCommunity(null);
            setCommunityDetail(null);
            setSelectedChannel(null);
            setSelectedDm(null);
            setTab("discover");
          }}
        >
          <Compass /><span className="server-rail-row-copy"><b>Discovery</b></span>
        </button>
        <span className="rail-spacer" />
        <InstallAppButton/>

      </aside>
      {serverHover && (
        <div
          className="server-hover-card"
          style={{ left: serverHover.left, top: serverHover.top }}
        >
          <i />
          <header>
            {serverHover.community.verified ? (
              <img
                className="server-hover-verified"
                src="/verified-community-badge.png"
                alt="Verified community"
              />
            ) : (
              serverHover.community.discoverable && (
                <img
                  className="server-hover-verified"
                  src="/discoverable-community-badge.png"
                  alt="Discoverable community"
                />
              )
            )}
            <b>{serverHover.community.name}</b>
          </header>
          <footer>
            <span>
              <i />
              {formatNumber(serverHover.community.onlineCount)} online
            </span>
            <span>
              <i />
              {formatNumber(serverHover.community.memberCount)} member
              {serverHover.community.memberCount === 1 ? "" : "s"}
            </span>
          </footer>
          {serverHover.community.voiceMembers?.length > 0 && (
            <div className="server-hover-voice">
              <Volume2 />
              {serverHover.community.voiceMembers.map((member) => (
                <UserAvatar
                  key={member.id}
                  user={member}
                  className="server-hover-voice-avatar"
                />
              ))}
              <small>
                {serverHover.community.voiceMembers.length} in voice
              </small>
            </div>
          )}
        </div>
      )}
      {contextInvite && <CommunityInviteModal detail={contextInvite} onClose={() => setContextInvite(null)} />}
      <RoleContextMenu />

      {serverContext && (
        <div
          className="server-context-menu server-community-menu"
          style={{ left: serverContext.left, top: serverContext.top }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {(serverContext.community.owner ||
            serverContextPermissions?.createInvites) && (
            <button
              onClick={() => {
                runServerContextAction("invite");
                setServerContext(null);
              }}
            >
              <UserPlus />
              Invite members
            </button>
          )}
          {(serverContext.community.owner ||
            serverContextPermissions?.manageCommunity ||
            serverContextPermissions?.manageChannels ||
            serverContextPermissions?.manageRoles ||
            serverContextPermissions?.viewAuditLog ||
            serverContextPermissions?.manageTemplates) && (
            <button
              onClick={() => {
                runServerContextAction("settings");
                setServerContext(null);
              }}
            >
              <Settings />
              Community settings
            </button>
          )}
          {(serverContext.community.owner ||
            serverContextPermissions?.manageChannels) && (
            <>
              <button
                onClick={() => {
                  runServerContextAction("channel");
                  setServerContext(null);
                }}
              >
                <Hash />
                Create channel
              </button>
              <button
                onClick={() => {
                  runServerContextAction("category");
                  setServerContext(null);
                }}
              >
                <Folder />
                Create category
              </button>
            </>
          )}
          <hr />
          <button
            disabled={!serverContext.community.unreadCount}
            onClick={async () => {
              await markCommunitiesRead([serverContext.community.id]);
              setServerContext(null);
            }}
          >
            <MailOpen />
            Mark all as read
          </button>
          <button
            onClick={() => {
              runServerContextAction("notifications");
              setServerContext(null);
            }}
          >
            <Activity />
            Notification settings
          </button>
          <button
            onClick={() => {
              runServerContextAction("privacy");
              setServerContext(null);
            }}
          >
            <Shield />
            Privacy settings
          </button>
          <hr />
          <ServerFolderChoices community={serverContext.community} communities={communities} layout={folderLayout} save={saveFolders} onDone={()=>setServerContext(null)}/>
          <button onClick={() => setServerContext(null)}>
            <EyeOff />
            Hide muted channels
          </button>
          {developerMode() && <button
            onClick={() => {
              navigator.clipboard?.writeText(
                String(
                  serverContext.community.publicId ||
                    serverContext.community.id,
                ),
              );
              setServerContext(null);
            }}
          >
            <Copy />
            Copy community ID
          </button>}
          <hr />
          {!serverContext.community.owner && (
            <button
              className="danger"
              onClick={() => {
                setLeaveTarget(serverContext.community);
                setServerContext(null);
              }}
            >
              <LogOut />
              Leave community
            </button>
          )}
          <button
            onClick={() => {
              runServerContextAction("notifications");
              setServerContext(null);
            }}
          >
            <Volume2 />
            Mute community
          </button>
          <hr />
          <button
            className="danger"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("mooted-report-community", {detail:serverContext.community}));
              setServerContext(null);
            }}
          >
            <Flag /> Report community
          </button>
        </div>
      )}



      {selectedCommunity && communityDetail?.rolePreview && (
        <div className="role-preview-bar">
          <Eye />
          <span>
            Viewing <b>{communityDetail.community.name}</b> as
            <strong style={roleColourStyle(communityDetail.rolePreview.color)}>
              {communityDetail.rolePreview.name}
            </strong>
          </span>
          <button
            type="button"
            onClick={async () => {
              localStorage.removeItem(`mooted:view-role:${selectedCommunity}`);
              await loadCommunity(selectedCommunity);
            }}
          >
            Exit role view
          </button>
        </div>
      )}
      <aside className="dm-panel">
        {favouritesView ? (
          <FavouritesPanel onClose={() => setFavouritesView(false)} onOpen={(entry) => { if (entry.kind === "voice") { if (String(communityDetail?.community?.id) === String(entry.community.id)) { chooseCommunityChannel(entry.id); return; } pendingFavouriteVoice.current = { communityId: entry.community.id, channelId: entry.id }; selectCommunity(entry.community.id); setFavouritesView(true); return; } selectCommunity(entry.community.id); setFavouritesView(true); const history = channelCache.current.get(entry.id); liveSelection.current = { selectedCommunity: entry.community.id, selectedChannel: entry.id }; setSelectedChannel(entry.id); setCommunityMessages(history?.messages || []); setCommunityMessagesChannel(history ? entry.id : null); }} selectedChannel={selectedChannel} />
        ) : selectedCommunity && communityDetail ? (
          <CommunitySidebar
            unreadChannelIds={communities.find(item=>String(item.id)===String(selectedCommunity))?.unreadChannelIds}
            detail={communityDetail}
            currentUser={user}
            selectedChannel={selectedChannel}
            onChannel={chooseCommunityChannel}
            reload={() => loadCommunity(selectedCommunity)}
            onLeave={() => setLeaveTarget(communityDetail.community)}
            onDeleted={(id) => {
              setCommunities(current => current.filter(community => String(community.id) !== String(id)));
              if (String(liveSelection.current.selectedCommunity) === String(selectedCommunity)) {
                communityLoadRevision.current++;
                liveSelection.current = { selectedCommunity: null, selectedChannel: null };
                channelCache.current.clear();
                returnHome();
              }
              void loadCommunities();
            }}
            voiceCall={voiceCall}
            voiceState={voiceState}
          />
        ) : selectedCommunity ? (
          <div className="community-loading" aria-busy="true" />
        ) : tab === "discover" ? (
          <DiscoverySidebar />
        ) : (
          <>
            <div className="mobile-messages-header"><h1>Messages</h1><span className="mobile-messages-actions"><button type="button" className="mobile-messages-explore" aria-label="Explore communities, bots and themes" title="Explore" onClick={()=>{setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);setTab("discover");window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}><Compass/></button><button type="button" className="mobile-messages-search" aria-label="Search messages and conversations" onClick={()=>setQuickSwitcherOpen(true)}><Search/></button><button type="button" className="mobile-add-friends-pill" aria-label={friends.incoming.length?`Add friends, ${friends.incoming.length} incoming friend request${friends.incoming.length===1?'':'s'}`:'Add friends'} onClick={()=>setAddFriendOpen(true)}><UserPlus/><span>Add friends</span>{friends.incoming.length>0&&<b aria-hidden="true">{friends.incoming.length>99?'99+':friends.incoming.length}</b>}</button></span></div>
            <button
              className="quick-switch"
              title={["","Disabled"].includes(shortcutHint("switcher",user.settings?.shortcuts))?undefined:shortcutHint("switcher",user.settings?.shortcuts)}
              onClick={() => setQuickSwitcherOpen(true)}
            >
              <span>Find or start a conversation</span>
            </button>
            <nav className="dm-nav">
              <button
                data-sidebar-shortcut="friends"
                className={["online","all","pending","add","blocked"].includes(tab) ? "selected" : ""}
                onClick={() => setTab("online")}
              >
                <span className="sidebar-shortcut-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="9" r="4"/><circle cx="5" cy="7" r="3"/><circle cx="19" cy="7" r="3"/><path d="M5 12a5 5 0 0 0-5 5h6a7 7 0 0 1 2-4.9A5 5 0 0 0 5 12Zm14 0a5 5 0 0 0-3 1.1 7 7 0 0 1 2 4.9h6a5 5 0 0 0-5-5ZM12 14a6 6 0 0 0-6 6v1h12v-1a6 6 0 0 0-6-6Z"/></svg></span>
                Friends
                {friends.incoming?.length>0&&<b className="dm-nav-count" aria-label={`${friends.incoming.length} incoming friend request${friends.incoming.length===1?'':'s'}`}>{friends.incoming.length>99?'99+':friends.incoming.length}</b>}
              </button>
              <button
                className={`dm-nav-notes${notesOpen?' selected':''}`}
                onClick={openNotes}
              >
                <span className="sidebar-shortcut-icon" aria-hidden="true"><PersonalNotesIcon/></span>
                Personal notes
              </button>
              <button
                className={`dm-nav-plus${tab==='plus'?' selected':''}`}
                onClick={() => {
                  setTab("plus");
                  setSelectedDm(null);
                  window.dispatchEvent(new Event('mooted-mobile-open-chat'));
                }}
              >
                <span className="sidebar-shortcut-icon" aria-hidden="true"><InfinityIcon/></span>
                Mooted Plus
              </button>
              <MessageRequests active={tab === "requests"}/>
            </nav>
            <DirectMessagesSidebar
              onRefresh={loadDms}
              folders={dmFolders}
              previews={user.settings.dmPreviews}
              conversations={shownDmConversations.filter(item=>!item.notes)}
              userId={user.id}
              selectedId={tab==="dm"?selectedDm:null}
              onSelect={(id) => {
                setSelectedDm(id);
                setTab("dm");
              }}
              onCreate={() => setDmCreateOpen(true)}
              onClose={closeDm}
            />
          </>
        )}
        {voiceCall && (
          <VoiceSession
            call={voiceCall}
            user={user}
            initialMuted={voiceState.muted}
            initialDeafened={voiceState.deafened}
            onState={setVoiceState}
            onLeave={leaveVoice}
            onOpenSettings={() => {
              setSettingsTab("voice");
              setSettingsOpen(true);
            }}
          />
        )}
        <IncomingDmCalls user={user} conversations={dmConversations} activeConversationId={!selectedCommunity&&tab==='dm'?selectedDm:null} voiceConversationId={voiceCall?.dmId} onJoin={startDmCall}/>
        <VoiceParticipantMenu user={user}/>
        <AccountActivity userId={user.id} visible={!voiceCall&&canShowStatus(user)}
          channels={selectedCommunity&&communityDetail?communityDetail.channels.filter(channel=>channel.kind==='voice'):[]}
          conversation={!selectedCommunity&&tab==='dm'?shareableDm(dmConversations.find(item=>item.id===Number(selectedDm)),user.id):null} onShare={shareScreenIn}/>
        <BottomAccountPanel
          user={user}
          saveProfile={saveProfile}
          logout={logout}
          openSettings={() => {
            setSettingsOpen(true);
            setSettingsTab("account");
          }}
          openVoiceSettings={() => {
            setSettingsTab("voice");
            setSettingsOpen(true);
          }}
          onUser={setUser}
          voiceActive={Boolean(voiceCall)}
          voiceState={voiceState}
        />
        {tab !== 'discover' && <SidebarDivider
          label={selectedCommunity ? 'Resize channel list' : 'Resize direct message list'}
          side={sidebarWidths.server ?? 300}
          onWidth={width => saveSidebarWidth('server', width)}
        />}
      </aside>
      {selectedCommunity && communityDetail ? (
        voiceCall &&
        String(voiceCall.channel.id) === String(selectedChannel) ? (
          <VoiceCallView
            Avatar={UserAvatar}
            user={user}
            call={voiceCall}
            state={voiceState}
            permissions={communityDetail.permissions}
            onLeave={leaveVoice}
            onOpenSettings={() => {
              setSettingsTab("voice");
              setSettingsOpen(true);
            }}
          />
        ) : communityDetail.channels.find(
            (channel) => String(channel.id) === String(selectedChannel),
          )?.kind === "forum" ? (
          <ForumChannelView
            key={`${user.id}-${selectedChannel}`}
            channel={communityDetail.channels.find(
              (channel) => String(channel.id) === String(selectedChannel),
            )}
            detail={communityDetail}
            user={user}
            reloadCommunity={() => loadCommunity(selectedCommunity)}
          />
        ) : (
          <CommunityView
            queuedTexts={queuedTexts}
            setQueuedTexts={setQueuedTexts}
            detail={communityDetail}
            channelId={selectedChannel}
            messages={communityMessages}
            messagesChannelId={communityMessagesChannel}
            onMessageSent={(channelId,message)=>{
              historyRevisions.current.set(String(channelId),(historyRevisions.current.get(String(channelId))||0)+1);
              if(String(message.userId)!==String(activeAccount.current))return;
              const disk=deviceChats.peek(user.id,'channel:'+channelId);if(disk&&!disk.messages.some(item=>item.id===message.id))deviceChats.set(user.id,'channel:'+channelId,{...disk,messages:[...disk.messages,message]});
              const saved=channelCache.current.get(channelId);
              if(saved&&!saved.messages.some(item=>item.id===message.id))channelCache.current.set(channelId,{...saved,messages:[...saved.messages,message]});
              if(String(liveSelection.current.selectedChannel)===String(channelId)){
                setCommunityMessages(current=>current.some(item=>item.id===message.id)?current:[...current,message].sort((a,b)=>a.id-b.id));
                setCommunityMessagesChannel(channelId);
              }
            }}
            reload={(options) => loadCommunityMessages(selectedChannel,{fresh:true,...options})}
            reloadCommunity={() => loadCommunity(selectedCommunity)}
            user={user}
            typers={Object.values(communityTypers).filter(
              (item) => String(item.channelId) === String(selectedChannel) && String(item.id) !== String(user.id),
            )}
            messagePage={communityMessagePage}
            loadOlder={() => loadCommunityMessages(selectedChannel,{before:communityMessages[0]?.id})}
            loadNewer={() => loadCommunityMessages(selectedChannel,{after:communityMessages.at(-1)?.id})}
            sendRealtime={sendRealtime}
          />
        )
      ) : selectedCommunity ? (
        <main className="community-view community-loading" aria-busy="true" aria-label="Loading server" />
      ) : tab === "home" ? (
        <HomeOverview user={user} onEditProfile={()=>{setSettingsTab('profile');setSettingsOpen(true)}} onOpenServer={selectCommunity} onOpenInvite={()=>goTo('/invite/mooted')}/>
      ) : tab === "plus" ? (
        <main className="plus-home-workspace" aria-label="Mooted Plus"><PlusPage user={user} onOpenGifts={()=>{setSettingsTab("gifts");setSettingsMobilePage(true);setSettingsOpen(true)}} onOpenMembership={()=>{setSettingsTab("subscriptions");setSettingsMobilePage(true);setSettingsOpen(true)}}/></main>
      ) : tab === "requests" ? (
        <MessageRequestsPage page focusedRequestId={focusedMessageRequest} onRefresh={loadDms} onSelect={id=>{setSelectedDm(id);setTab("dm")}}/>
      ) : tab === "discover" ? (
        <DiscoveryView
          onOpen={selectCommunity}
          loadCommunities={loadCommunities}
          user={user}
          onUser={setUser}
          onOpenPlus={openPlusPage}
        />
      ) : tab === "dm" &&
        selectedDm &&
        dmConversations.find(
          (item) => String(item.id) === String(selectedDm),
        ) ? (
          <DirectMessageView
            inCall={voiceCall?.dmId===Number(selectedDm)}
            sharingInCall={Boolean(voiceState.participants?.some(person=>person.sharingScreen))}
            liveCall={voiceCall?.dmId===Number(selectedDm)&&<VoiceCallView embedded Avatar={UserAvatar} user={user} call={voiceCall} state={voiceState} onLeave={leaveVoice} onOpenSettings={()=>{setSettingsTab("voice");setSettingsOpen(true)}}/>}
            socketRef={socketRef}
            conversation={dmConversations.find(
              (item) => String(item.id) === String(selectedDm),
            )}
            user={user}
            refreshKey={dmVersion}
            reloadConversations={loadDms}
            onCall={() =>
              startDmCall(
                dmConversations.find(
                  (item) => String(item.id) === String(selectedDm),
                ),
              )
            }
            onClose={(options) => closeDm(selectedDm, options)}
            onNewGroup={(id) => setDmCreateOpen({selected:[id]})}
          />
      ) : (
        <section className="friends-view friends-with-activity">
          {user.settings.showActiveNow !== false && <FriendActivity onOpen={activity=>{selectCommunity(activity.community.id);setSelectedChannel(activity.channel.id)}}/>}
          <header className="friends-tabs">
            <b>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="9" r="4"/><circle cx="5" cy="7" r="3"/><circle cx="19" cy="7" r="3"/><path d="M5 12a5 5 0 0 0-5 5h6a7 7 0 0 1 2-4.9A5 5 0 0 0 5 12Zm14 0a5 5 0 0 0-3 1.1 7 7 0 0 1 2 4.9h6a5 5 0 0 0-5-5ZM12 14a6 6 0 0 0-6 6v1h12v-1a6 6 0 0 0-6-6Z"/></svg>
              My friends
            </b>
            <i />
            <button
              className={tab === "online" ? "active" : ""}
              onClick={() => setTab("online")}
            >
              Online
            </button>
            <button
              className={tab === "all" ? "active" : ""}
              onClick={() => setTab("all")}
            >
              All
            </button>
            <button
              className={tab === "pending" ? "active" : ""}
              onClick={() => setTab("pending")}
            >
              Pending{" "}
              {friends.incoming.length > 0 && (
                <em>{friends.incoming.length}</em>
              )}
            </button>
            <button
              className={`add-friend ${!phone && tab === "add" ? "active" : ""}`}
              onClick={() => phone ? setAddFriendOpen(true) : setTab("add")}
            >
              Add friend
            </button>
            <span />
            <InboxButton/>
          </header>
          {tab === "add" && !phone ? (
            <div className="add-friend-view">
              <section className="add-friend-card" aria-labelledby="add-friend-heading">
                <header>
                  <div>
                    <h1 id="add-friend-heading">Add a friend</h1>
                    <p>Send a friend request using their Mooted username.</p>
                  </div>
                </header>
                <form onSubmit={sendRequest}>
                  <label htmlFor="add-friend-username">Mooted username</label>
                  <div className="add-friend-field">
                    <span aria-hidden="true">@</span>
                    <input
                      id="add-friend-username"
                      onKeyDown={event=>{if(event.key==="Enter"&&!event.nativeEvent.isComposing&&!event.repeat){event.preventDefault();event.stopPropagation();event.currentTarget.form?.requestSubmit()}}}
                      value={friendName}
                      onChange={event=>{setFriendName(event.target.value.toLowerCase());setFriendMessage(null)}}
                      placeholder="Enter a username"
                      autoCapitalize="none"
                      spellCheck={false}
                      minLength={2}
                      readOnly={friendRequestBusy}
                      required
                    />
                  </div>
                  <button type="submit" disabled={friendRequestBusy||friendName.trim().length<2}>
                    {friendRequestBusy?"Sending…":"Send friend request"}
                  </button>
                </form>
                {friendMessage&&<div className="add-friend-result" data-success={friendMessage.success} role={friendMessage.success?"status":"alert"}>
                  {friendMessage.success?<CircleCheck aria-hidden="true"/>:<TriangleAlert aria-hidden="true"/>}
                  <span>{friendMessage.text}</span>
                  {friendMessage.success&&<button type="button" onClick={()=>{setFriendMessage(null);setTab("pending")}}>View pending</button>}
                </div>}
              </section>
            </div>
          ) : tab === "pending" ? (
            <div className="friend-list">
              <h3>Incoming — {friends.incoming.length}</h3>
              {friends.incoming.map((item) => (
                <div className="friend-row friend-request-row" key={`in-${item.id}`} role="button" tabIndex={0} aria-label={`View ${item.displayName}'s profile`} onClick={event=>requestRowClick(event,item)} onKeyDown={event=>requestRowKey(event,item)}>
                  <div className="friend-avatar">{item.avatarUrl?<img src={item.avatarUrl} alt=""/>:item.displayName[0]}</div>
                  <div>
                    <b className="friend-row-name"><span className="friend-name-text">{item.displayName}</span><ServerTag userId={item.userId} interactive/></b>
                    <span>{item.username} · Incoming friend request</span>
                  </div>
                  <button
                    className="accept"
                    onClick={async() => {await friendAction(`/api/friends/requests/${item.id}/accept`);await openDm(item.userId)}}
                  >
                    <CircleCheck />
                  </button>
                  <button
                    onClick={() =>
                      friendAction(`/api/friends/requests/${item.id}`, "DELETE")
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              <h3>Outgoing — {friends.outgoing.length}</h3>
              {friends.outgoing.map((item) => (
                <div className="friend-row friend-request-row" key={`out-${item.id}`} role="button" tabIndex={0} aria-label={`View ${item.displayName}'s profile`} onClick={event=>requestRowClick(event,item)} onKeyDown={event=>requestRowKey(event,item)}>
                  <div className="friend-avatar">{item.avatarUrl?<img src={item.avatarUrl} alt=""/>:item.displayName[0]}</div>
                  <div>
                    <b className="friend-row-name"><span className="friend-name-text">{item.displayName}</span><ServerTag userId={item.userId} interactive/></b>
                    <span>{item.username} · Request sent</span>
                  </div>
                  <button
                    onClick={() =>
                      friendAction(`/api/friends/requests/${item.id}`, "DELETE")
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              {friends.incoming.length + friends.outgoing.length === 0 && (
                <div className="mini-empty">No pending friend requests.</div>
              )}
            </div>
          ) : (
            <>
              <div className="friends-search">
                <Search />
                <input
                  aria-label="Search friends" value={friendSearch} onChange={event=>setFriendSearch(event.target.value)} placeholder={`Search ${tab === "online" ? "online " : ""}friends`}
                />
              </div>
              {visibleFriends.length ? (
                <div className="friend-list">
                  <h3>
                    {tab === "online" ? "Online Friends" : "All Friends"} —{" "}
                    {visibleFriends.length}
                  </h3>
                  {visibleFriends.map((friend) => (
                    <div className="friend-row" key={friend.id} role="button" tabIndex={0} aria-label={`View ${friend.displayName}'s profile`} onClick={event=>{if(!event.target.closest('button,a,.server-tag-chip'))window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:friend}}))}} onKeyDown={event=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:friend}}))}}} onContextMenu={event=>{event.preventDefault();event.stopPropagation();setFriendMenu({friend,left:Math.max(8,Math.min(event.clientX+4,innerWidth-192)),top:Math.max(8,Math.min(event.clientY+4,innerHeight-140))})}}>
                      <div className="friend-avatar">
                        {friend.avatarUrl?<img src={friend.avatarUrl} alt=""/>:friend.displayName[0]}
                        <i className={friend.online ? `online status-${["idle","dnd"].includes(friend.status) ? friend.status : "online"}${mobileBadgeClass(friend, ["idle","dnd"].includes(friend.status) ? friend.status : "online")}` : "status-offline"} />
                      </div>
                      <div>
                        <b className="friend-row-name"><span className="friend-name-text"><NameText user={friend}/></span><ServerTag userId={friend.id} interactive/></b>
                        <ActivityLine userId={friend.id} customStatus={friend.customStatus} visible={canShowStatus(friend)} className="friend-row-activity">
                        <span>
                          {canShowStatus(friend)&&friend.customStatus?.trim()?<StatusText text={friend.customStatus}/>:friend.online ? (friend.status === "dnd" ? "Do Not Disturb" : friend.status === "idle" ? "Idle" : "Online") : "Offline"}
                        </span>
                        </ActivityLine>
                      </div>
                      <button title="Message" onClick={() => openDm(friend.id)}>
                        <MessageCircle />
                      </button>
                      <button
                        className="friend-row-more"
                        title="More"
                        onClick={(event) => {
                          const rect = event.currentTarget.getBoundingClientRect(), width = 184, height = 132;
                          setFriendMenu({
                            friend,
                            left: Math.max(8, Math.min(rect.right - width, innerWidth - width - 8)),
                            top: Math.max(8,Math.min(rect.bottom + 4, innerHeight - height - 8)),
                          });
                        }}
                      >
                        <MoreVertical />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="friends-empty">
                  <div className="people-art">
                    <span />
                    <span />
                    <span />
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="9" r="4"/><circle cx="5" cy="7" r="3"/><circle cx="19" cy="7" r="3"/><path d="M5 12a5 5 0 0 0-5 5h6a7 7 0 0 1 2-4.9A5 5 0 0 0 5 12Zm14 0a5 5 0 0 0-3 1.1 7 7 0 0 1 2 4.9h6a5 5 0 0 0-5-5ZM12 14a6 6 0 0 0-6 6v1h12v-1a6 6 0 0 0-6-6Z"/></svg>
                  </div>
                  <h1>
                    {tab === "online" && friends.friends.length
                      ? "No friends are online right now"
                      : "This friends list needs more power"}
                  </h1>
                  <p>
                    {tab === "online" && friends.friends.length
                      ? "They’ll show up here when they’re back."
                      : "Where we’re going, we need more friends."}
                  </p>
                  <button onClick={() => phone ? setAddFriendOpen(true) : setTab("add")}>
                    <UserPlus /> Add your first friend
                  </button>
                </div>
              )}
              {friendMenu && createPortal(
                <div
                  className="server-context-menu friend-actions-menu"
                  style={{ left: friendMenu.left, top: friendMenu.top }}
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <button onClick={() => { setFullProfile({ member: friendMenu.friend }); setFriendMenu(null); }}>
                    <UserRound /> View profile
                  </button>
                  {developerMode() && <button onClick={() => { navigator.clipboard?.writeText(String(friendMenu.friend.publicId || friendMenu.friend.id)); setFriendMenu(null); }}>
                    <Snowflake /> Copy user ID
                  </button>}
                  <hr />
                  <button className="danger" onClick={async () => { const id = friendMenu.friend.id; setFriendMenu(null); await friendAction(`/api/friends/${id}`, "DELETE"); }}>
                    <Trash2 /> Remove friend
                  </button>
                </div>
              ,document.body)}
            </>
          )}
        </section>
      )}
      <DmRailPortal
        conversations={shownDmConversations}
        userId={user.id}
        onOpen={(id) => {
          setSelectedCommunity(null);
          setCommunityDetail(null);
          setSelectedChannel(null);
          setSelectedDm(id);
          setTab("dm");
        }}
      />
      {THEMES_ENABLED&&<ColourThemeSidebar user={user} onUser={setUser} onRevealApp={()=>setSettingsOpen(false)} onBack={()=>{setSettingsTab("theme");setSettingsOpen(true)}} onOpenPlus={openPlusPage}/>}
      {settingsOpen && (
        <FullSettingsModal
          user={user}
          tab={settingsTab}
          setTab={setSettingsTab}
          mobileDirect={settingsMobilePage}
          githubConnectionResult={githubConnectionResult}
          onClose={() => {setSettingsOpen(false);setSettingsMobilePage(false)}}
          onOpenPlus={openPlusPage}
          onExploreThemes={()=>{setSettingsOpen(false);setSettingsMobilePage(false);setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(null);showDiscoverySurface('themes');setTab("discover");window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}
          onSave={saveProfile}
          onUser={setUser}
          socket={socketRef.current}
        />
      )}
      {fullProfile && (
        <FullProfileModal
          profile={{...fullProfile,member:{...fullProfile.member,self:fullProfile.member.id===user.id}}}
          onCommunityChanged={(id) => { if (String(id) === String(selectedCommunity)) loadCommunity(id); }}
          onClose={() => { setProfileAvatarOpen(false); setFullProfile(null); }}
        />
      )}
      {profileAvatarOpen && fullProfile?.member?.avatarUrl && (
        <ImageLightbox src={fullProfile.member.avatarUrl} onClose={() => setProfileAvatarOpen(false)} />
      )}
      {dmCreateOpen && (
        <CreateDirectMessageModal
          friends={friends.friends}
          initialSelected={dmCreateOpen?.selected}
          onClose={() => setDmCreateOpen(false)}
          onCreate={createDm}
        />
      )}
      {addFriendOpen && (
        <MobileAddFriendSheet
          incoming={friends.incoming}
          onClose={() => setAddFriendOpen(false)}
          onSend={async (username) => {const result=await friendAction("/api/friends/request","POST",{username});if(result.accepted&&result.userId){setAddFriendOpen(false);await openDm(result.userId)}return result}}
          onAccept={(item) => friendAction(`/api/friends/requests/${item.id}/accept`)}
          onIgnore={(item) => friendAction(`/api/friends/requests/${item.id}`, "DELETE")}
          renderAvatar={(item) => <UserAvatar user={{...item,id:item.userId}} presence={item.online!==undefined} className="app-avatar mobile-add-friend-avatar"/>}
        />
      )}
      {communityOpen && (
        <CommunityModal
          onClose={() => setCommunityOpen(false)}
          onCreated={async (community) => {
            await loadCommunities();
            selectCommunity(community.id);
            setCommunityOpen(false);
          }}
        />
      )}
      {quickSwitcherOpen && (
        <QuickSwitcher
          communities={communities}
          communityDetail={communityDetail}
          conversations={shownDmConversations}
          userId={user.id}
          onClose={() => setQuickSwitcherOpen(false)}
          onOpenCommunity={selectCommunity}
          onOpenChannel={(id) => {
            if (communityDetail) {
              setSelectedCommunity(communityDetail.community.id);
              setSelectedChannel(id);
              setTab("community");
            }
          }}
          onOpenDm={(id) => {
            setSelectedCommunity(null);
            setCommunityDetail(null);
            setSelectedChannel(null);
            setSelectedDm(id);
            setTab("dm");
          }}
          onOpenHome={returnHome}
        />
      )}
      {leaveTarget && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setLeaveTarget(null)
          }
        >
          <section className="delete-channel-dialog">
            <header>
              <h2>Leave community</h2>
              <button aria-label="Close" onClick={() => setLeaveTarget(null)}>
                <X />
              </button>
            </header>
            <p>
              Are you sure you want to leave <b>{leaveTarget.name}</b>? You’ll
              need a new invite to rejoin.
            </p>
            <footer>
              <button onClick={() => setLeaveTarget(null)}>Cancel</button>
              <button onClick={leaveCommunity}>Leave community</button>
            </footer>
          </section>
        </div>
      )}
      {memberAction && (
        <MemberActionModal
          action={memberAction}
          onClose={() => setMemberAction(null)}
          onDone={async () => {
            setMemberAction(null);
            if (selectedCommunity) await loadCommunity(selectedCommunity);
            await loadFriends();
          }}
        />
      )}
      {voicePrompt && (
        <PeerVoiceWarning
          channel={voicePrompt.channel}
          onCancel={() => setVoicePrompt(null)}
          onJoin={acknowledgeVoiceWarning}
        />
      )}
      {toast && (
        <div className={`app-toast ${toast.tone || "success"}`} role="status" onClick={() => setToast(null)}>
          <div className="app-toast-icon">
            {toast.tone === "warning" ? <TriangleAlert /> : <CircleCheck />}
          </div>
          <span>
            <b>{toast.title}</b>
            <small>{toast.href ? <a href={toast.href} target="_blank" rel="noopener noreferrer" style={{color:"inherit",textDecoration:"underline"}}>{toast.message}</a> : toast.message}</small>
          </span>
        </div>
      )}
      {rateLimitRemaining > 0 && rateLimitOpen && (
        <div
          className="message-rate-limit-shade"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setRateLimitOpen(false);
          }}
        >
          <section className="message-rate-limit-popup" role="alertdialog" aria-modal="true">
            <button
              className="message-rate-limit-close"
              aria-label="Close"
              onClick={() => setRateLimitOpen(false)}
            >
              <X />
            </button>
            <div className="message-rate-limit-icon"><Clock3 /></div>
            <span className="message-rate-limit-kicker">MESSAGE COOLDOWN</span>
            <h2>You’re sending messages too quickly</h2>
            <p>Take a quick pause before sending another message.</p>
            <div className="message-rate-limit-timer">
              <b>{rateLimitRemaining}</b>
              <span>second{rateLimitRemaining === 1 ? "" : "s"} remaining</span>
            </div>
            <small>15 messages are allowed every 20 seconds across all chats.</small>
          </section>
        </div>
      )}
    </main>
  );
}

function MemberActionModal({ action, onClose, onDone }) {
  const [reason, setReason] = React.useState(action.type==='nickname'&&action.member.displayName!==action.member.accountDisplayName?action.member.displayName:""),
    [deleteMessageHistory, setDeleteMessageHistory] = React.useState("none"),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState("");
  const { type, member, community } = action;
  if (type === "report") return <ReportDialog kind="profile" target={{reportedUserId:member.id,communityId:community.id}} person={{id:member.id,name:member.displayName}} name={member.displayName} avatar={member.avatarUrl} onClose={onClose}/>;
  const submit = async (event, nickname = reason) => {
    event.preventDefault();
    if(busy)return;
    setBusy(true);
    setError("");
    let response;
    if (type === "nickname")
      response = await fetch(
        `/api/communities/${community.id}/members/${member.id}/nickname`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nickname }),
        },
      );
    if (type === "kick")
      response = await fetch(
        `/api/communities/${community.id}/members/${member.id}`,
        { method: "DELETE" },
      );
    if (type === "ban")
      response = await fetch(`/api/communities/${community.id}/bans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: member.username,
          reason,
          deleteMessageHistory,
        }),
      });
    if (type === "report")
      response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedUserId: member.id,
          communityId: community.id,
          reason: action.reportReason || "User report",
          details: reason,
        }),
      });
    if (!response?.ok) {
      setError(
        (await response?.json().catch(() => ({})))?.error ||
          "Could not complete this action.",
      );
      setBusy(false);
      return;
    }
    onDone();
  };
  const titles = {
    nickname: "Change nickname",
    kick: "Kick member",
    ban: "Ban member",
    report: "Report user",
  };
  return (
    <div
      className="delete-channel-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <form
        className={`server-dialog member-action-dialog${type === "ban" ? " ban-dialog" : ""}`}
        onSubmit={submit}
      >
        <header>
          <h2>{titles[type]}</h2>
          <button aria-label="Close" type="button" onClick={onClose}>
            <X />
          </button>
        </header>
        {type === "ban" && (
          <div className="ban-member-preview">
            <UserAvatar user={member} className="community-member-avatar" />
            <span>
              <b>{member.displayName}</b>
              <small>@{member.username}</small>
            </span>
          </div>
        )}
        <p>
          {type === "nickname"
            ? `Choose how ${member.displayName} appears in ${community.name}.`
            : type === "kick"
              ? `Remove ${member.displayName} from ${community.name}? They can rejoin with another invite.`
              : type === "ban"
                ? `This removes them from ${community.name} and prevents them from joining again until the ban is revoked.`
                : `Send a report about ${member.displayName} to Mooted’s safety team.`}
        </p>
        {type === "nickname" && (
          <label>
            NICKNAME
            <input
              autoFocus
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength="32"
              placeholder={member.accountDisplayName || member.username}
            />
            <small>Leave blank to use {member.accountDisplayName || member.username}.</small>
          </label>
        )}
        {type === "ban" && (
          <>
            <label>
              REASON
              <textarea
                autoFocus
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength="300"
                placeholder="Explain why this member is being banned"
              />
              <small>{reason.length}/300</small>
            </label>
            <label>
              DELETE MESSAGE HISTORY
              <MootedSelect
                value={deleteMessageHistory}
                onChange={(event) =>
                  setDeleteMessageHistory(event.target.value)
                }
              >
                <option value="none">Don’t delete any</option>
                <option value="hour">Previous hour</option>
                <option value="day">Previous 24 hours</option>
                <option value="week">Previous 7 days</option>
              </MootedSelect>
            </label>
          </>
        )}
        {type === "report" && (
          <label>
            DETAILS
            <textarea
              autoFocus
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength="1000"
              placeholder="Tell us what happened"
            />
          </label>
        )}
        {error && <div className="server-dialog-error">{error}</div>}
        <footer>
          {type==='nickname'&&<button type="button" disabled={busy} onClick={event=>submit(event,'')}>Reset nickname</button>}
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className={["kick", "ban"].includes(type) ? "danger-button" : ""}
            disabled={busy}
          >
            {busy ? "Working…" : titles[type]}
          </button>
        </footer>
      </form>
    </div>
  );
}

// A conversation you can call, with its name; not one with a deleted person or the official Mooted account.
const shareableDm=(conversation,userId)=>{
  const others=conversation?.members.filter(member=>member.id!==userId)||[];
  if(!others.length||!conversation.group&&(others[0].deleted||others[0].bot))return null;
  return {id:conversation.id,title:conversation.name||others.map(member=>member.displayName).join(', ')};
};
