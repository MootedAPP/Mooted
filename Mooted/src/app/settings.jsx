// User settings.
import React from 'react';
import {createPortal} from 'react-dom';
import {RadioTower, Infinity as InfinityIcon, MonitorSmartphone, ArrowRight, ChevronDown, ArrowLeft, Mic, Settings, Sparkles, Paintbrush, X, Activity, HandHeart, ExternalLink, Heart, Shield, MessageCircle, Globe2, Search, CircleCheck, EyeOff, UserRound, Plus, SlidersHorizontal, Crown, LogOut, Layers, Gamepad2, Pencil, Link2, LayoutDashboard, Clock3} from 'lucide-react';
import {CameraSettings} from '../camera-settings.jsx';
import {VoiceVolumeSettings} from '../voice-volume-settings.jsx';
import {BrowserVoiceDevices} from '../browser-voice-devices.jsx';
import {SettingsNavIcon} from '../settings-nav-icon.jsx';
import {SaveBar} from '../save-bar.jsx';
import {OAuthConnections} from '../lazy-parts.jsx';
import {MobileNotifications} from '../mobile-notifications.jsx';
import {MobileAppSheet, useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {AccountVerificationDialog} from '../account-verification-dialog.jsx';
import {BackupCodesSetting, PasskeySetting} from '../account-security.jsx';
import {searchSettings, showSetting, SettingsSearchResults} from '../settings-search.jsx';
import {DataRequest} from '../data-request.jsx';
import {NotificationSoundPicker} from '../notification-sound-picker.jsx';
import {deviceChats} from '../device-chat-cache.js';
import {ChannelIcon} from '../channel-icon.jsx';
import {defaultAvatarUrl, isDefaultAvatar} from '../default-avatars.js';
import {useStreamerMode} from '../streamer-mode.js';
import {StreamerModeSettings} from '../streamer-mode-view.jsx';
import {GameOverlaySettings, hasGameOverlay} from '../desktop-overlay-settings.jsx';
import {DesktopWindowsSettings, RichPresenceSettings, WindowsSettingsIcon, hasDesktopSettings, desktopSettingsTitle} from '../desktop-settings.jsx';
import {SettingsVersionInfo} from '../settings-version-info.jsx';
import {formatDateTime, DATE_FORMATS} from '../date-format.js';
import {MicTest} from '../mic-test.jsx';
import {THEMES_ENABLED, PROFILE_DECORATIONS_ENABLED} from '../features.js';
import {BlockedUsers, YourReports} from '../safety-lists.jsx';
import {Twemoji} from '../twemoji.jsx';
import {normaliseProfileTheme} from '../colour-themes.js';
import {ColourThemeSettings} from '../colour-theme-settings.jsx';
import {ProfileStudio, fadeProfileWindow} from '../profile-studio.jsx';
import {normaliseProfileTabs} from '../profile-tabs.js';
import {GitHubConnectionsSettings} from '../github-connections.jsx';
import {ComposerStickerIcon} from '../sticker-ui.jsx';
import {ComposerGifIcon, ComposerEmojiIcon} from '../composer-controls.jsx';
import {MobileSettingsMenu, dismissMobileSettingsSheet} from '../mobile-settings-menu.jsx';
import {ignoreHistoryPop} from '../mobile-history.js';
import {AccountStanding} from '../account-standing.jsx';
import {ShortcutSettings} from '../shortcut-settings.jsx';
import {LanguagePicker} from '../language-picker.jsx';
import {AccessibilityPreview} from '../accessibility-preview.jsx';
import {LANGUAGE_CHOICE} from '../i18n.js';
import {ChannelTypingActivity} from '../channel-typing.jsx';
import {SidebarScroll} from '../sidebar-scroll.jsx';
import {DevicesPanel} from '../devices-panel.jsx';
import {MobileDevicesPage} from '../mobile-devices-page.jsx';
import {MootedSelect} from '../mooted-select.jsx';
import SettingsSubnavMotion from '../settings-subnav-motion.jsx';
import {SubscriptionSettings} from '../subscription-settings.jsx';
import {GiftInventory} from '../gift-inventory.jsx';
import {safeHex} from '../safe-colour.js';
import {prefersReducedMotion} from '../motion-preference.js';
import {DecorationSettings} from '../decorations.jsx';
import {normaliseDecorations} from '../decorations.js';
import {dismissSettingsOverlay, timeTabLabel} from './common.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {goTo, SiteLink} from './navigation.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';
import {screenFrameRate} from './screen-share.js';
import {CommunityImageCropModal} from './image-crop.jsx';
import {ToggleRow, SettingsSection, SettingAction, PrivacySwitch, AppearanceSlider, SettingsNotice, PushToTalkKeySetting, SettingSelect} from './settings-controls.jsx';

export function FullSettingsModal({
  githubConnectionResult,
  mobileDirect=false,
  user,
  tab: chosenTab,
  setTab: changeTab,
  onOpenPlus,
  onExploreThemes,
  onClose,
  onSave,
  onUser,
  socket,
}) {
  const setTab = React.useCallback(next => {
    if (next !== "plus") return changeTab(next);
    // On phones, closing settings also steps back in the browser history; the page opens once that has happened.
    const finish = () => {
      onClose();
      if (!document.querySelector(".mobile-app-sheet-settings")) return onOpenPlus();
      let opened = false;
      const open = () => { if (!opened) { opened = true; window.removeEventListener("popstate", open); setTimeout(onOpenPlus); } };
      window.addEventListener("popstate", open); setTimeout(open, 400);
    };
    if (document.querySelector(".mobile-app-sheet-settings")) dismissMobileSettingsSheet(finish);
    else dismissSettingsOverlay(document.querySelector(".settings-overlay"), finish);
  }, [changeTab, onClose, onOpenPlus]);
  const mobile = useMobileAppSheet();
  // On computers the profile editor is a window of its own, over whichever settings page was open before it.
  const profileWindow = !mobile && chosenTab === "profile", lastPage = React.useRef("account"), openedOnProfile = React.useRef(chosenTab === "profile");
  if (chosenTab !== "profile") { lastPage.current = chosenTab; openedOnProfile.current = false; }
  const tab = profileWindow ? lastPage.current : chosenTab;
  const mobileHistory = React.useRef({marker:null,toMenu:null});
  React.useEffect(() => {
    if (mobile && tab === "shortcuts") setTab("profile");
    // Appearance is desktop-only; Devices is its own page on mobile only.
    if (mobile && tab === "appearance") setTab("profile");
    if (!mobile && tab === "devices") setTab("account");
  }, [mobile, tab, setTab]);
  React.useEffect(()=>{
    if(!window.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches)return;
    const marker='settings-'+Date.now();mobileHistory.current.marker=marker;history.pushState({...history.state,mootedMobileSettings:marker},'',location.href);
    // Back on a sub-page returns to the settings list (each sub-page pushes its own entry); back on the list closes settings.
    const back=event=>{if(event.state?.mootedMobileSettings===marker&&!event.state.mootedSettingsPage){mobileHistory.current.toMenu?.();return}onClose()};window.addEventListener('popstate',back);
    return()=>{window.removeEventListener('popstate',back);mobileHistory.current.marker=null;const state=history.state;if(state?.mootedMobileSettings===marker){ignoreHistoryPop();history.go(state.mootedSettingsPage?-2:-1)}};
  },[]);
  const [dataRequestOpen,setDataRequestOpen]=React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [mobileSettingsMenu,setMobileSettingsMenu]=React.useState(!mobileDirect);
  // Mobile sub-pages slide in from the right over the settings list ("in") and back out ("out"); the list moves a little with them.
  const [mobilePageMotion,setMobilePageMotion]=React.useState(null);
  const reducedMotion=prefersReducedMotion;
  const openMobilePage=next=>{
    if(next==="plus")return setTab(next);
    const state=history.state,marker=mobileHistory.current.marker;
    if(marker&&state?.mootedMobileSettings===marker&&!state.mootedSettingsPage)history.pushState({...state,mootedSettingsPage:true},'',location.href);
    setTab(next);setMobileSettingsMenu(false);if(mobile&&!reducedMotion())setMobilePageMotion("in");
  };
  const showMobileMenu=()=>{setMobileSettingsMenu(true);if(mobile&&!reducedMotion())setMobilePageMotion("out")};
  mobileHistory.current.toMenu=showMobileMenu;
  const backToMobileMenu=()=>{const state=history.state;if(state?.mootedSettingsPage&&state.mootedMobileSettings===mobileHistory.current.marker)history.back();else showMobileMenu()};
  React.useLayoutEffect(()=>{
    if(!mobilePageMotion)return;
    const content=document.querySelector(".mobile-app-sheet-settings .settings-content");
    if(!content?.animate){setMobilePageMotion(null);return}
    const entering=mobilePageMotion==="in",frames=[{transform:"translateX(100%)"},{transform:"translateX(0)"}],timing={duration:entering?320:260,easing:"cubic-bezier(.22,.9,.24,1)",fill:"forwards"};
    const animation=content.animate(entering?frames:frames.reverse(),timing);
    const under=[{transform:"translateX(0)"},{transform:"translateX(-24%)"}],list=document.querySelector(".mobile-app-sheet-settings .mobile-settings-index")?.animate(entering?under:under.reverse(),timing);
    let done=false;const finish=()=>{if(!done){done=true;setMobilePageMotion(null)}};
    animation.finished.then(finish,()=>{});
    const timer=setTimeout(finish,700); // a hidden or backgrounded pane can pause animations
    return()=>{clearTimeout(timer);animation.cancel();list?.cancel()};
  },[mobilePageMotion]);
  // Every mobile sub-page shares one scroller: start each page at the top, not where the last one was left.
  React.useLayoutEffect(()=>{
    if(!mobile||mobileSettingsMenu)return;
    const page=document.querySelector(".mobile-app-sheet-settings .settings-content .community-sidebar-scroll");
    if(page)page.scrollTop=0;
  },[mobile,mobileSettingsMenu,tab]);
  const [accountSection, setAccountSection] = React.useState("sign-in");
  const [voiceSection, setVoiceSection] = React.useState("voice-audio");
  const [accessibilitySection, setAccessibilitySection] = React.useState("accessibility-visual");
  const [appearanceSection, setAppearanceSection] = React.useState("appearance-messages");
  const [privacySection, setPrivacySection] = React.useState("profile-privacy");
  const [profileSection, setProfileSection] = React.useState("profile-customise");
  const [pageSection, setPageSection] = React.useState("");
  const hideDetails = useStreamerMode(user).hideDetails;
  const [expandedNav, setExpandedNav] = React.useState(
    tab === "account" ? "account" : null,
  );
  const [revealEmail, setRevealEmail] = React.useState(false);
  const [editEmail, setEditEmail] = React.useState(false);
  const [usernameOpen, setUsernameOpen] = React.useState(false);
  const [nextUsername, setNextUsername] = React.useState(user.username);
  const [usernameError, setUsernameError] = React.useState("");
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState("");
  const [twoFactor, setTwoFactor] = React.useState(null);
  const [twoFactorError, setTwoFactorError] = React.useState("");
  const [sessions, setSessions] = React.useState(null);
  const [disableOpen, setDisableOpen] = React.useState(false);
  const [deletionOpen,setDeletionOpen]=React.useState(false);
  const [draft, setDraft] = React.useState({
    displayName: user.displayName,
    pronouns: user.pronouns,
    customStatus: user.customStatus,
    aboutMe: user.settings.aboutMe || "",
    accentColor: safeHex(user.settings.accentColor, "#6c63ff"),
    accentColorMode:user.settings.accentColorMode||'auto',
    badgePreferences: user.settings.badgePreferences||{order:[],hidden:[]},
    profileTabs: normaliseProfileTabs(user.settings.profileTabs),
    profileTheme: normaliseProfileTheme(user.settings.profileTheme),
    decorations: normaliseDecorations(user.settings.decorations),
      profileTimeZone: user.settings.profileTimeZone || "",
      profileTimeEnabled: Boolean(user.settings.profileTimeEnabled),
  });
  const [dirty, setDirty] = React.useState(false);
  const [pendingAvatar,setPendingAvatar]=React.useState(null),[pendingBanner,setPendingBanner]=React.useState(null),[profileCrop,setProfileCrop]=React.useState(null);
  React.useEffect(()=>()=>{if(pendingAvatar?.url)URL.revokeObjectURL(pendingAvatar.url)},[pendingAvatar?.url]);
  React.useEffect(()=>()=>{if(pendingBanner?.url)URL.revokeObjectURL(pendingBanner.url)},[pendingBanner?.url]);
  const previewAvatar=pendingAvatar?(pendingAvatar.removed?defaultAvatarUrl(user.id):pendingAvatar.url):user.avatarUrl;
  const previewBanner=pendingBanner?(pendingBanner.removed?'':pendingBanner.url):user.bannerUrl;

  const [pendingTag,setPendingTag]=React.useState(undefined);
  const [profileSaving,setProfileSaving]=React.useState(false),[profileSaveError,setProfileSaveError]=React.useState("");
  const closeSettings = React.useCallback(() => {
    if (document.querySelector(".mobile-app-sheet-settings")) return dismissMobileSettingsSheet(onClose);
    dismissSettingsOverlay(document.querySelector(".settings-overlay"), onClose);
  }, [onClose]);
  // Unsaved changes keep the profile window open; its save bar shakes instead.
  const leaveProfile = next => {
    if (!dirty) return next();
    document.querySelector(".ps-dock:not([data-surface-ghost])>.save-bar")?.animate?.([0,-7,7,-5,5,0].map(x=>({transform:`translateX(${x}px)`})),{duration:prefersReducedMotion()?0:320});
  };
  // The window fades away first; whatever is behind it shows through meanwhile.
  const closeProfile = () => leaveProfile(() => {
    if (openedOnProfile.current) { fadeProfileWindow(); closeSettings(); }
    else fadeProfileWindow(() => setTab(lastPage.current));
  });
  // Changing page fades the new one in.
  const shownPage = React.useRef(tab);
  React.useLayoutEffect(() => {
    if (shownPage.current === tab) return;
    shownPage.current = tab;
    if (!mobile && !prefersReducedMotion()) document.querySelectorAll(".settings-overlay .settings-content .settings-title,.settings-overlay .settings-content>.community-sidebar-scroll>div").forEach(page => page.animate?.([{opacity:0},{opacity:1}],{duration:180,easing:"ease-out"}));
  }, [tab, mobile]);
  const groups = [
    [
      "Your account",
      [
        ["profile", "Profile", UserRound],
        ["account", "Account", Shield],
        ...(mobile ? [["devices", "Devices", MonitorSmartphone]] : []),
        ["privacy", "Privacy", EyeOff],
        ["connections", "Connections", Link2],
      ],
    ],
    [
      "Billing",
      [
        ["plus", "Mooted Plus", InfinityIcon],
        ["subscriptions", "Subscriptions", Crown],
        ["gifts", "Gifts", Heart],
      ],
    ],
    [
      "App Settings",
      [
        ...(mobile ? [] : [["appearance", "Appearance", Sparkles]]),
        ...(THEMES_ENABLED ? [["theme", "Theme", Paintbrush]] : []),
        ["notifications", "Notifications", Activity],
        ["chat", "Chat", MessageCircle],
        ["voice", "Voice & video", Mic],
        ["streamer", "Streamer mode", RadioTower],
        ["accessibility", "Accessibility", CircleCheck],
        ["language", timeTabLabel, LANGUAGE_CHOICE?Globe2:Clock3],
        ...(mobile ? [] : [["shortcuts", "Shortcuts", Settings]]),
        ["advanced", "Advanced", SlidersHorizontal],
      ],
    ],
    ...(hasDesktopSettings() ? [["Desktop Settings", [["rich-presence", "Rich presence", Gamepad2], ...(hasGameOverlay() ? [["overlay", "Game overlay", Layers]] : []), ["windows", desktopSettingsTitle(), WindowsSettingsIcon]]]] : []),
    ["Developer", [["applications", "Authorised Bots", Gamepad2]]],
    ...(user.staffAccess
      ? [
          [
            "Staff",
            [
              ["staff-dashboard", "Staff dashboard", LayoutDashboard],
            ],
          ],
        ]
      : []),
  ];
  const labels = Object.fromEntries(
    groups.flatMap(([, items]) => items.map(([id, label]) => [id, label])),
  );
  const updateSetting = async (changes) => {
    const r = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error||"Could not save settings.");
    onUser(data.user);
  };
  const [appearanceDraft, setAppearanceDraft] = React.useState({});
  const appearanceSaveQueue = React.useRef(Promise.resolve());
  const chatFontSize = appearanceDraft.chatFontSize ?? (user.settings.chatFontSize || 18);
  const defaultGroupSpacing = user.settings.compactMode ? 4 : 8;
  const mediaSaturation = appearanceDraft.chatMediaSaturation ?? (user.settings.chatMediaSaturation ?? 100);
  const groupSpacing = appearanceDraft.messageGroupSpacing ?? (user.settings.messageGroupSpacing ?? defaultGroupSpacing);
  const previewAppearance = (key, value) => setAppearanceDraft(current => ({...current, [key]: value}));
  const saveAppearance = (key, value, previewValue = value) => {
    appearanceSaveQueue.current = appearanceSaveQueue.current.then(async () => {
      try {
        await updateSetting({[key]: value});
      } catch (error) {
        window.dispatchEvent(new CustomEvent("mooted-toast", {detail: {title: "Could not save setting", message: error.message, tone: "warning"}}));
      } finally {
        setAppearanceDraft(current => current[key] === previewValue ? {...current, [key]: undefined} : current);
      }
    });
  };
  const chooseProfileImage=(file,type)=>{if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)){setProfileSaveError('Choose a JPG, PNG, WebP or GIF image.');return}if(file.size>(type==='banner'?8:3)*1024*1024){setProfileSaveError(type==='banner'?'Banners must be 8 MB or smaller.':'Profile pictures must be 3 MB or smaller.');return}setProfileSaveError('');setProfileCrop({file,type});};
  const removeAvatar=()=>{setPendingAvatar({removed:true});setDirty(true)};
  const acceptProfileCrop=file=>{const next={file,url:URL.createObjectURL(file)};if(profileCrop.type==='icon')setPendingAvatar(next);else setPendingBanner(next);setProfileCrop(null);setDirty(true)};
  const changeDraft = (key, value) => {
    const next = { ...draft, [key]: value,...(key==="accentColor"?{accentColorMode:"manual"}:{}) };
    setDraft(next);
    setDirty(true);
    if (socket?.readyState === 1)
      socket.send(
        JSON.stringify({
          type: "profile-draft",
          draft: {
            displayName: next.displayName,
            pronouns: next.pronouns,
            customStatus: next.customStatus,
            settings: { aboutMe: next.aboutMe, accentColor: next.accentColor,profileTheme:next.profileTheme },
            decorations: next.decorations,
          },
        }),
      );
  };
  const saveProfile = async (e) => {
    e?.preventDefault();
    setProfileSaving(true);setProfileSaveError("");
    try{
      for(const [kind,pending,setPending] of [['avatar',pendingAvatar,setPendingAvatar],['banner',pendingBanner,setPendingBanner]]){
        if(!pending)continue;
        let options={method:'DELETE'};if(!pending.removed){const body=new FormData();body.append(kind,pending.file);options={method:'POST',body}};
        const response=await fetch('/api/me/'+kind,options);const result=response.status===204?null:await response.json();if(!response.ok)throw new Error(result?.error||'Could not save '+kind);
        setPending(null);if(result?.user)onUser(result.user);else{const current=await fetch('/api/me');if(current.ok)onUser((await current.json()).user)}
      }
      const updated=await onSave(draft);onUser(updated);
      if(pendingTag!==undefined){
        const response=await fetch('/api/server-tags/selected',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({communityId:pendingTag?.communityId??null})});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not save server tag.');
        window.dispatchEvent(new Event('mooted-server-tag-updated'));
      }
      setPendingTag(undefined);setDirty(false);
    }catch(error){setProfileSaveError(error.message||"Could not save your profile.")}finally{setProfileSaving(false)}
  };
  const resetDraft = () => {
    setPendingAvatar(null);setPendingBanner(null);setPendingTag(undefined);setProfileSaveError("");
    setDraft({
      displayName: user.displayName,
      pronouns: user.pronouns,
      customStatus: user.customStatus,
      aboutMe: user.settings.aboutMe || "",
      accentColor: safeHex(user.settings.accentColor, "#6c63ff"),
    accentColorMode:user.settings.accentColorMode||'auto',
    badgePreferences: user.settings.badgePreferences||{order:[],hidden:[]},
    profileTabs: normaliseProfileTabs(user.settings.profileTabs),
    profileTheme: normaliseProfileTheme(user.settings.profileTheme),
    decorations: normaliseDecorations(user.settings.decorations),
      profileTimeZone: user.settings.profileTimeZone || "",
      profileTimeEnabled: Boolean(user.settings.profileTimeEnabled),
    });
    setDirty(false);
  };
  const usernameValid =
    nextUsername.length >= 2 &&
    nextUsername.length <= 24 &&
    nextUsername === nextUsername.trim() &&
    /^[a-z0-9_ ]+$/i.test(nextUsername);
  const submitUsername = async (e) => {
    e.preventDefault();
    if (!usernameValid) return;
    const r = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: nextUsername }),
    });
    const data = await r.json();
    if (r.ok) {
      onUser(data.user);
      setUsernameOpen(false);
      setNotice("Username updated.");
    } else setUsernameError(data.error);
  };
  const submitPassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (values.newPassword !== values.confirmPassword)
      return setPasswordError("New passwords do not match.");
    const r = await fetch("/api/account/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (r.ok) {
      setPasswordOpen(false);
      setNotice("Password updated.");
    } else setPasswordError((await r.json()).error);
  };
  const openTwoFactor = async () => {
    setTwoFactorError("");
    if (user.twoFactorEnabled) {
      setTwoFactor({ disable: true });
      return;
    }
    // Enrolment starts with the current password; the QR code is only issued after it is confirmed.
    setTwoFactor({ confirm: true });
  };
  const submitTwoFactor = async (e) => {
    e.preventDefault();
    setTwoFactorError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (twoFactor.confirm) {
      const r = await fetch("/api/account/2fa/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: values.password }) });
      const data = await r.json().catch(() => ({}));
      if (r.ok) setTwoFactor(data);
      else setTwoFactorError(data.error || "Could not complete the request.");
      return;
    }
    const url = twoFactor.disable
      ? "/api/account/2fa/disable"
      : "/api/account/2fa/enable";
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await r.json();
    if (r.ok) {
      onUser(data.user);
      setTwoFactor(null);
      if (data.backupCodes) window.dispatchEvent(new CustomEvent("mooted-backup-codes", { detail: { codes: data.backupCodes } }));
      setNotice(
        twoFactor.disable
          ? "Two-factor authentication disabled."
          : "Two-factor authentication enabled.",
      );
    } else setTwoFactorError(data.error);
  };
  const openSessions = async () => {
    const r = await fetch("/api/account/sessions");
    const data = await r.json();
    if (r.ok) setSessions(data.sessions);
  };
  const disableAccount = async (e) => {
    e.preventDefault();
    const r = await fetch("/api/account/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    });
    if (r.ok) goTo("/login");
    else setNotice((await r.json()).error);
  };
  const requestPolicy = user.settings.friendRequests || "everyone";
  const requestsFromEveryone = requestPolicy === "everyone";
  const requestsFromMutuals = requestPolicy.includes("friends of friends");
  const requestsFromCommunity = requestPolicy.includes("community members");
  const setFriendRequestGroups = (mutual, community) => {
    const groups = [mutual && "friends of friends", community && "community members"].filter(Boolean);
    return updateSetting({friendRequests: groups.join(" and ") || "nobody"});
  };
  const control = (key, title, description) => (
    <ToggleRow
      title={title}
      description={description}
      value={user.settings[key]}
      onChange={(value) => updateSetting({ [key]: value })}
    />
  );
  React.useEffect(() => {
    const close = (e) => {
      if (e.key !== "Escape") return;
      if (twoFactor) setTwoFactor(null);
      else if (sessions) setSessions(null);
      else if (disableOpen) setDisableOpen(false);
      else if (passwordOpen) setPasswordOpen(false);
      else if (usernameOpen) setUsernameOpen(false);
      else if (profileWindow) closeProfile();
      else closeSettings();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [
    closeSettings,
    profileWindow,
    dirty,
    usernameOpen,
    passwordOpen,
    twoFactor,
    sessions,
    disableOpen,
  ]);
  React.useEffect(() => {
    const dismiss = (e) =>
      e.target.closest(".settings-overlay") &&
      !e.target.closest(".settings-sidebar,.settings-content,.mobile-settings-index") &&
      closeSettings();
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [closeSettings]);
  React.useEffect(() => {
    const action = (e) => {
      const { action: verb, title } = e.detail;
      if (verb === "Change password") {
        setPasswordError("");
        setPasswordOpen(true);
      } else if (title === "Two-factor authentication") openTwoFactor();
      else if (title === "Devices") openSessions();
      else if (title === "Disable account") setDisableOpen(true);
      else if (title === "Authorized bots") setTab("applications");
      else
        setNotice(
          `${title} requires a secure deployed environment and is unavailable on localhost.`,
        );
    };
    window.addEventListener("mooted-setting-action", action);
    return () => window.removeEventListener("mooted-setting-action", action);
  }, [user.twoFactorEnabled]);
  // Every page starts at its top, wherever the previous one was scrolled to.
  React.useLayoutEffect(() => {
    const page = document.querySelector(".settings-content .community-sidebar-scroll");
    if (page) page.scrollTop = 0;
  }, [tab]);
  React.useEffect(() => {
    if (!["account", "privacy", "appearance", "accessibility", "notifications", "chat", "voice", "language"].includes(tab)) return;
    const root = document.querySelector(".settings-content .community-sidebar-scroll");
    if (tab !== "account") {
      if (!root) return;
      const sectionSelector = tab === "privacy" ? ".privacy-sections > .settings-page-section" : '[id^="settings-' + tab + '-"]';
      const setSection = tab === "privacy" ? setPrivacySection : tab === "appearance" ? setAppearanceSection : tab === "accessibility" ? setAccessibilitySection : tab === "voice" ? setVoiceSection : setPageSection;
      const sections = Array.from(root.querySelectorAll(sectionSelector));
      if (!sections.length) return;
      const updateActiveSection = () => {
        const maxScroll = root.scrollHeight - root.clientHeight;
        const header = root.querySelector(".settings-title");
        const marker = (header?.getBoundingClientRect().bottom ?? root.getBoundingClientRect().top) + 17;
        const current = maxScroll > 1 && root.scrollTop >= maxScroll - 1
          ? sections.at(-1)
          : sections.findLast(section => section.getBoundingClientRect().top <= marker) || sections[0];
        setSection(current.id.replace("settings-", ""));
      };
      updateActiveSection();
      root.addEventListener("scroll", updateActiveSection, { passive: true });
      return () => root.removeEventListener("scroll", updateActiveSection);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((x) => x.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (visible) setAccountSection(visible.target.id.replace("settings-", ""));
      },
      { root, rootMargin: "-70px 0px -55% 0px", threshold: 0 },
    );
    document
      .querySelectorAll(".settings-page-section")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tab]);
  const settingResults = query.trim() ? searchSettings(query, groups) : null;
  const openSetting = (page, label) => {
    if (page === "plus") return setTab(page);
    if (mobile) openMobilePage(page);
    else setTab(page);
    setMobileSettingsMenu(false);
    if (label) showSetting(label);
  };
  // On mobile, settings open in a bottom sheet; Escape/back closes the top popup first.
  const closeMobileSheet = () => {
    if (twoFactor) setTwoFactor(null);
    else if (sessions) setSessions(null);
    else if (disableOpen) setDisableOpen(false);
    else if (passwordOpen) setPasswordOpen(false);
    else if (usernameOpen) setUsernameOpen(false);
    else if (editEmail) setEditEmail(false);
    else if (dataRequestOpen) setDataRequestOpen(false);
    else if (profileCrop) setProfileCrop(null);
    else onClose();
  };
  const phoneProfile = mobile && chosenTab === "profile" && profileSection !== "profile-decorations";
  const changeUsername = () => {setNextUsername(user.username);setUsernameError("");setUsernameOpen(true)};
  const usernameSetting = (
    <div className="username-setting">
      <span>
        <b>Username</b>
        <small>{user.username}</small>
      </span>
      <button
        type="button"
        onClick={changeUsername}
      >
        Change username
      </button>
    </div>
  );
  // Escape on a sub-page goes back to the settings list (like the back arrow); on the list it closes Settings.
  const escapeMobileSheet = () => {
    const popup = deletionOpen || twoFactor || sessions || disableOpen || passwordOpen || usernameOpen || editEmail || dataRequestOpen || profileCrop;
    if (!popup && !mobileSettingsMenu) backToMobileMenu();
    else closeMobileSheet();
  };
  const inMobileSheet = node => mobile ? <MobileAppSheet kind="settings" title="Settings" header={false} onClose={closeMobileSheet} onEscape={escapeMobileSheet}>{node}</MobileAppSheet> : node;
  return inMobileSheet(
    <div
      className={`settings-overlay settings-mooted ${mobileSettingsMenu&&mobilePageMotion!=="out"?"mobile-settings-menu":"mobile-settings-page"}${mobilePageMotion?" mobile-settings-animating":""} ${user.twoFactorEnabled ? "has-2fa" : "no-2fa"}`}
    >
      {mobile&&<MobileSettingsMenu groups={groups} results={settingResults} onOpenResult={openSetting} query={query} onQuery={setQuery} hidden={!mobileSettingsMenu&&!mobilePageMotion} onSelect={openMobilePage} onClose={closeSettings} onLogout={async()=>{await deviceChats.clear(user.id);const response=await fetch('/api/logout',{method:'POST'});if(!response.ok)throw Error('Could not sign out. Try again.');goTo('/login')}}/>}
      <aside className="settings-sidebar">
        <button className="mobile-settings-dismiss" onClick={closeSettings}>Close settings</button>
        <strong>User settings</strong>
        <div className="settings-search settings-search-field">
          <Search />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search settings"
          />
        </div>
        <button className="settings-user" onClick={() => {setTab("profile");setMobileSettingsMenu(false)}}>
          <UserAvatar user={user} className="tiny-avatar" />
          <span>{user.displayName}<small className="settings-user-edit"><Pencil aria-hidden="true"/>Edit your profile</small></span>
          <ArrowRight />
        </button>
        <SidebarScroll className="settings-navigation-scroll" label="Settings navigation">{settingResults?<SettingsSearchResults results={settingResults} tab={tab} onOpen={openSetting}/>:<SettingsSidebarNav
          groups={groups}
          tab={tab}
          setTab={next=>{setTab(next);if(next!=="plus")setMobileSettingsMenu(false)}}
          accountSection={accountSection}
          setAccountSection={setAccountSection}
          voiceSection={voiceSection}
          setVoiceSection={setVoiceSection}
          accessibilitySection={accessibilitySection}
          setAccessibilitySection={setAccessibilitySection}
          appearanceSection={appearanceSection}
          setAppearanceSection={setAppearanceSection}
          privacySection={privacySection}
          setPrivacySection={setPrivacySection}
          profileSection={profileSection}
          setProfileSection={setProfileSection}
          pageSection={pageSection}
          setPageSection={setPageSection}
          expandedNav={expandedNav}
          setExpandedNav={setExpandedNav}
        />}
        <div className="settings-sidebar-bottom">
          <a className="settings-donate" href="/donate" target="_blank" rel="noopener noreferrer">
            <HandHeart aria-hidden="true" />
            Donate
            <ExternalLink className="settings-donate-external" aria-hidden="true" />
          </a>
          <button
            className="signout"
            onClick={async () => {
              await deviceChats.clear(user.id);
    await fetch("/api/logout", { method: "POST" });
              goTo("/login");
            }}
          >
            <LogOut />
            Sign out
          </button>
          <SettingsVersionInfo/>
          <nav className="settings-legal-links" aria-label="Support">
            <a href="/support" target="_blank" rel="noopener noreferrer">Support</a>
            <a href="/bugs/new" target="_blank" rel="noopener noreferrer">Report a bug</a>
          </nav>
          <nav className="settings-legal-links" aria-label="Legal">
            <SiteLink href="/terms">Terms of service</SiteLink>
            <SiteLink href="/privacy">Privacy policy</SiteLink>
          </nav>
        </div></SidebarScroll>
      </aside>
      <SidebarScroll className="settings-content" label="Settings page" footer={
        tab==="profile"&&dirty&&!profileCrop&&!phoneProfile&&!(mobile&&mobileSettingsMenu)&&(
          <footer className="profile-save-dock">
            <SaveBar className="profile-unsaved-bar" error={profileSaveError} busy={profileSaving} onUndo={resetDraft} onSave={saveProfile}/>
          </footer>
        )
      }>
        <header className="settings-title"><button className="mobile-settings-back" onClick={backToMobileMenu} aria-label="Back to settings"><ArrowLeft/></button>
          {tab==='standing'&&<button type="button" aria-label="Back to Account" onClick={()=>setTab("account")}><ArrowLeft/></button>}<h1>{tab==='standing'?'Account / Account Standing':PROFILE_DECORATIONS_ENABLED&&tab==='profile'&&profileSection==='profile-decorations'?'Profile / Decorations':tab === "language" ? timeTabLabel : labels[tab]}</h1>
          {phoneProfile&&<div className="psf-save">{dirty&&<button type="button" disabled={profileSaving} onClick={resetDraft}>Undo</button>}<button type="button" className="is-save" disabled={!dirty||profileSaving} onClick={saveProfile}>{profileSaving?'Saving…':'Save'}</button></div>}

          <button
            className="settings-close"
            onClick={closeSettings}
            aria-label="Close"
          >
            <X />
            <small>ESC</small>
          </button>
        </header>
        {chosenTab === "profile" && (
          <div hidden={profileWindow} className={`profile-settings${dirty?" has-unsaved-changes":""}${profileSection==="profile-decorations"?" profile-decorations-page":""}`}>
            {!profileWindow&&profileSection==="profile-decorations"?<div id="settings-profile-decorations">
              <DecorationSettings user={{...user,displayName:draft.displayName||user.displayName,avatarUrl:previewAvatar,bannerUrl:previewBanner,pronouns:draft.pronouns,settings:{...user.settings,...draft}}} value={draft.decorations} disabled={profileSaving} onChange={value=>changeDraft("decorations",value)}/>
            </div>:<>

            {phoneProfile&&dirty&&profileSaveError&&<p className="psf-error" role="alert">{profileSaveError}</p>}
            <ProfileStudio windowed={profileWindow} onClose={closeProfile} saveBar={dirty&&!profileCrop&&<SaveBar className="profile-unsaved-bar" error={profileSaveError} busy={profileSaving} onUndo={resetDraft} onSave={saveProfile}/>} user={user} draft={draft} change={changeDraft} changeTime={changes=>{setDraft(current=>({...current,...changes}));setDirty(true)}} saving={profileSaving}
              avatar={previewAvatar} banner={previewBanner} hasAvatar={Boolean(previewAvatar)&&!isDefaultAvatar(previewAvatar)} onImage={chooseProfileImage} onRemoveAvatar={removeAvatar} onRemoveBanner={()=>{setPendingBanner({removed:true});setDirty(true)}}
              tag={pendingTag} onTag={tag=>{setPendingTag(tag);setDirty(true)}} onUsername={changeUsername} onConnections={()=>mobile?openMobilePage("connections"):leaveProfile(()=>fadeProfileWindow(()=>setTab("connections")))}
              EmojiPicker={ServerEmojiPicker} Select={MootedSelect} Avatar={UserAvatar}/>
            </>}
            {profileSaveError&&!dirty&&<p className="username-error" role="alert">{profileSaveError}</p>}
            {profileCrop&&createPortal(<div className="settings-popout-layer"><CommunityImageCropModal iconLabel="avatar" file={profileCrop.file} type={profileCrop.type} onCancel={()=>setProfileCrop(null)} onDone={acceptProfileCrop}/></div>,document.body)}
          </div>
        )}
        {tab === "standing" && <AccountStanding user={user}/>}
        {mobile && tab === "devices" && <MobileDevicesPage/>}
        {tab === "account" && (
          <div className="account-sections">
            <SettingsSection id="sign-in" title="Sign-in details">
              <div className="account-edit-form">
                <div className="private-field">
                  <span>
                    <b>Email address</b>
                    <small>
                      {revealEmail && !hideDetails
                        ? user.email
                        : user.email.replace(/(^.).*(@.*$)/, "$1••••••••••$2")}
                      {hideDetails?" Hidden while streamer mode is on.":<button className="email-reveal" type="button" onClick={()=>setRevealEmail(!revealEmail)}>{revealEmail?'Hide':'Reveal'}</button>}
                    </small>
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditEmail(!editEmail)}
                  >
                    Change email
                  </button>
                </div>
              <SettingAction
                title="Password"
                text="Use a strong password you do not use anywhere else."
                action="Change password"
              />
                {notice && <span>{notice}</span>}
              </div>
              {editEmail&&<AccountVerificationDialog flow="email" email={user.email} onUser={onUser} onClose={()=>setEditEmail(false)}/>}
            </SettingsSection>
            <SettingsSection id="standing" title="Account Standing"><SettingAction title="Account Standing" text="See your account status and any active restrictions." action="View account standing" onClick={()=>setTab("standing")}/></SettingsSection>
            <SettingsSection id="reports" title="Your reports"><YourReports/></SettingsSection>
            <SettingsSection id="security" title="Security">

              <SettingAction
                title="Two-factor authentication"
                text={user.twoFactorEnabled ? "Two-factor authentication is enabled. Your account is protected with an authenticator." : "Add an extra layer of security to your account."}
                action={user.twoFactorEnabled ? "Disable" : "Enable"}
                onClick={openTwoFactor}
              />
              <BackupCodesSetting user={user} />
              <PasskeySetting user={user} />
              {!mobile && <SettingAction
                title="Devices"
                text="Review devices signed in to your account."
                action="Manage"
              />}
            </SettingsSection>
            <SettingsSection id="danger" title="Danger zone">
              <SettingAction
                title="Disable account"
                text="Temporarily disable your account. You can reactivate it later by signing back in."
                action="Disable account"
              />
              <SettingAction title="Delete account" text="Schedule permanent deletion of your account and personal data. You can cancel before the deletion date." action="Delete account" danger onClick={()=>setDeletionOpen(true)}/>
              {deletionOpen&&<AccountVerificationDialog flow="deletion" email={user.email} twoFactor={user.twoFactorEnabled} onUser={onUser} onClose={()=>setDeletionOpen(false)}/>}
            </SettingsSection>
            <SettingsSection id="blocked" title="Blocked users">
              <BlockedUsers/>
            </SettingsSection>
          </div>
        )}
        {tab === "privacy" && (
          <div className="account-sections privacy-sections">
            <SettingsSection id="profile-privacy" title="Profile privacy">
              <fieldset className="privacy-visibility">
                <legend>Who can see your full profile</legend>
                {[["communities", "Friends and all communities", "Your full profile is visible to friends and to anyone in your communities."], ["small-communities", "Friends and small communities only", "Your full profile is visible to friends and members of your communities with 200 or fewer members."], ["friends", "Friends only", "Your full profile is only visible to your friends."]].map(([value, title, description]) => (
                  <label key={value}>
                    <input type="radio" name="profile-visibility" checked={(user.settings.profileVisibility || "communities") === value} onChange={() => updateSetting({profileVisibility: value})}/>
                    <span><b>{title}</b><small>{description}</small></span>
                  </label>
                ))}
                <p className="section-copy">Everyone else sees your avatar, banner and theme, but not your About me, connections or local time.</p>
              </fieldset>
              <fieldset className="privacy-visibility">
                <legend>Who can see mutual friends on your profile?</legend>
                {[[true, "People with friends in common", "People viewing your profile can see the friends you share."], [false, "Only you", "Other people cannot see your mutual friends list on your profile."]].map(([value, title, description]) => (
                  <label key={title}>
                    <input type="radio" name="mutual-friend-visibility" checked={(user.settings.showMutualFriends !== false) === value} onChange={() => updateSetting({showMutualFriends: value})}/>
                    <span><b>{title}</b><small>{description}</small></span>
                  </label>
                ))}
              </fieldset>
            </SettingsSection>
            <SettingsSection id="permissions" title="Friends & direct messages">
              <h3>Friend requests</h3>
              <p className="section-copy">Choose who can send you a friend request.</p>
              <div className="privacy-switches" role="group" aria-label="Who can send you a friend request">
                <PrivacySwitch title="Everyone" description="Anyone who finds you can send a request. Turn this off to choose below, or leave it all off for nobody." checked={requestsFromEveryone} onChange={value => updateSetting({friendRequests: value ? "everyone" : "nobody"})}/>
                <PrivacySwitch title="Friends of friends" description="People who share at least one friend with you." checked={requestsFromEveryone || requestsFromMutuals} disabled={requestsFromEveryone} onChange={value => setFriendRequestGroups(value, requestsFromCommunity)}/>
                <PrivacySwitch title="Community members" description="People who share a community with you, other than Mooted’s own." checked={requestsFromEveryone || requestsFromCommunity} disabled={requestsFromEveryone} onChange={value => setFriendRequestGroups(requestsFromMutuals, value)}/>
              </div>
              <h3>Direct messages</h3>
              <p className="section-copy">Friends can always message you.</p>
              <div className="privacy-switches">
                <PrivacySwitch title="Community members" description="People who share a community with you can start a conversation." checked={user.settings.directMessages === "everyone"} onChange={value => updateSetting({directMessages: value ? "everyone" : "friends"})}/>
              </div>
            </SettingsSection>
            <SettingsSection id="communication" title="Communication">
              <h3>Incoming calls</h3>
              <p className="section-copy">Choose who can ring you. You can still join anyone’s call from your chat with them.</p>
              <label className="setting-select">
                <span><b>Allowed callers</b></span>
                <MootedSelect ariaLabel="Allowed callers" value={user.settings.allowedCallers || "everyone"} onChange={event => updateSetting({allowedCallers: event.target.value})}>
                  <option value="everyone">Anyone you have a chat with</option>
                  <option value="friends">Only friends can call you</option>
                  <option value="nobody">Block all incoming calls</option>
                </MootedSelect>
              </label>
              <h3>Group chats</h3>
              <p className="section-copy">Choose who can add you directly to a group chat. Other eligible invites go to Message Requests.</p>
              <label className="setting-select">
                <span><b>Who can add you directly</b></span>
                <MootedSelect ariaLabel="Who can add you directly" value={user.settings.groupInvites || "friends"} onChange={event => updateSetting({groupInvites: event.target.value})}>
                  <option value="friends">Friends</option>
                  <option value="nobody">Nobody</option>
                </MootedSelect>
              </label>
              {control(
                "messageRequests",
                "Message requests",
                "Keep messages from unknown people in a separate inbox.",
              )}
            </SettingsSection>
            <SettingsSection id="activity-data" title="Activity sharing">
              {control(
                "showActivity",
                "Share voice activity with friends",
                "Friends can see when you join a voice channel they already have access to.",
              )}
              {control(
                "showRecentGames",
                "Show recently played games",
                "People who can see your full profile can see games you played in the last 30 days. Turning this off also deletes the list and pauses your Game Time and Game Variety badges.",
              )}
              {control(
                "telemetry",
                "Usage analytics",
                "Share anonymous performance information to improve Mooted.",
              )}
            </SettingsSection>
            <SettingsSection id="safety" title="Sensitive content">
              <p className="section-copy">
                Automatically reduce unwanted or sensitive content.
              </p>
              {control(
                "sensitiveMedia",
                "Filter sensitive media",
                "Blur potentially sensitive images until you choose to view them.",
              )}
              {control(
                "spamFilter",
                "Filter spam",
                "Detect and hide suspicious friend requests and messages.",
              )}
            </SettingsSection>
            <SettingsSection id="data-export" title="Data export">
              <SettingAction title="Download your data" text="Choose the account data you want to download as a PDF." action="Request data" onClick={()=>setDataRequestOpen(true)}/>
              {dataRequestOpen&&<DataRequest twoFactor={user.twoFactorEnabled} onClose={()=>setDataRequestOpen(false)}/>}
            </SettingsSection>
          </div>
        )}
        {tab === "subscriptions" && <SubscriptionSettings onUser={onUser} onOpenGifts={()=>setTab("gifts")} onOpenPlus={()=>setTab("plus")}/>}
        {tab === "gifts" && <GiftInventory key="gift-inventory" user={user} onUser={onUser} onOpenSubscriptions={()=>setTab("subscriptions")}/>}
        {tab === "appearance" && (
          <div className="account-sections">
            <SettingsSection id="appearance-messages" title="Messages">
              <div className="appearance-message-preview" aria-label="Message preview" data-dense={user.settings.compactMode === true} style={{
                "--preview-chat-size": chatFontSize + "px",
                "--preview-group-gap": groupSpacing + "px",
              }}>
                <div className="appearance-preview-bar" aria-hidden="true"><ChannelIcon channel={{kind:"text"}}/><b>general</b></div>
                <div className="appearance-preview-messages">
                  <div><UserAvatar user={{displayName:"Robin",avatarUrl:"/default-avatars/pink.webp"}} className="tiny-avatar"/><div><header><b>Robin</b><small>Today at 9:41</small></header><p>Movie night on Friday?</p><p><Twemoji>Drop your picks here 🍿</Twemoji></p></div></div>
                  <div><UserAvatar user={user} className="tiny-avatar"/><div><header><b>{user.displayName || user.username}</b><small>Today at 9:48</small></header><p>Found the old projector. We’re all set.</p><p>I’ll make popcorn.</p></div></div>
                </div>
                <div className="appearance-preview-composer" aria-hidden="true"><Plus/><span>Message #general</span><ComposerGifIcon/><ComposerStickerIcon/><ComposerEmojiIcon/></div>
              </div>
              <AppearanceSlider label="Chat font size" values={[12,13,14,16,18,20,24]} value={chatFontSize} defaultValue={18} onPreview={value=>previewAppearance("chatFontSize", value)} onCommit={value=>saveAppearance("chatFontSize", value===14?0:value, value)} onReset={()=>{previewAppearance("chatFontSize", 14);saveAppearance("chatFontSize", 0, 14)}}/>
              <AppearanceSlider label="Space between message groups" values={[0,4,8,16,24]} value={groupSpacing} defaultValue={defaultGroupSpacing} onPreview={value=>previewAppearance("messageGroupSpacing", value)} onCommit={value=>saveAppearance("messageGroupSpacing", value===defaultGroupSpacing?null:value, value)} onReset={()=>{previewAppearance("messageGroupSpacing", defaultGroupSpacing);saveAppearance("messageGroupSpacing", null, defaultGroupSpacing)}}/>
              <fieldset className="privacy-visibility">
                <legend>Message density</legend>
                {[[false,"Comfy","Keep more vertical space around messages."],[true,"Dense","Fit more messages on screen."]].map(([dense,label,description])=><label key={label}><input type="radio" name="message-density" checked={Boolean(user.settings.compactMode)===dense} onChange={()=>updateSetting({compactMode:dense})}/><span><b>{label}</b><small>{description}</small></span></label>)}
              </fieldset>
            </SettingsSection>
            <SettingsSection id="appearance-interface" title="Interface">
              <fieldset className="privacy-visibility">
                <legend>Channel list typing indicators</legend>
                <div className="community-channel-list appearance-channel-preview" aria-label="Channel list preview">
                  <div className="community-channel-row appearance-preview-row">
                      <span className="community-channel-icon"><ChannelIcon channel={{kind:"text"}}/></span>
                      <span className="channel-row-name">general</span>
                      {user.settings.channelTypingDisplay !== "hidden" && <ChannelTypingActivity users={[user]} Avatar={UserAvatar} showAvatars={user.settings.channelTypingDisplay !== "dots"}/>}
                  </div>
                </div>
                {[["avatars","Typing indicator and avatars"],["dots","Typing indicator only"],["hidden","Hidden"]].map(([value,label])=><label key={value}><input type="radio" name="channel-typing-display" checked={(user.settings.channelTypingDisplay||"avatars")===value} onChange={()=>updateSetting({channelTypingDisplay:value})}/><span><b>{label}</b></span></label>)}
              </fieldset>
              {control("showDmBanners", "Show profile banners in direct messages", "Show a faded version of the other person’s banner at the top of your chat with them.")}
              {!mobile && control("showTabBar", "Show tab bar", "Show your open chats as tabs, with your inbox and help, across the top of the window.")}
              {!mobile && <>
                <h3>Sidebar buttons</h3>
                {control("showFavouritesButton", "Favourites", "The star at the top of your server list.")}
                {control("showPlusButton", "Mooted Plus", "The button above your direct messages.")}
                {control("showDownloadButton", "Get the app", "The download button at the bottom of your server list.")}
              </>}
            </SettingsSection>
            {!mobile && <SettingsSection id="appearance-active-now" title="Active now">
              <ToggleRow title="Show Active now on the home screen" description="See friends who are in accessible voice channels." value={user.settings.showActiveNow!==false} onChange={value=>updateSetting({showActiveNow:value})}/>
            </SettingsSection>}
            <SettingsSection id="appearance-font" title="App font">
              {control("systemFont", "Use system font", "Use your device’s own font instead of Mooted’s.")}
            </SettingsSection>
          </div>
        )}
        {THEMES_ENABLED && tab === "theme" && (
          <div className="appearance-layout">
            <h2 className="appearance-theme-title">Theme</h2><p>Make Mooted feel like you.</p><h3 className="appearance-default-title">Base theme</h3>
            <div className="theme-grid">
              <button
                aria-label="Dark" title="Dark" aria-pressed={!user.settings?.colourTheme && user.theme === "dark"} className={!user.settings?.colourTheme && user.theme === "dark" ? "active" : ""}
                onClick={async () => {await updateSetting({colourTheme:null});onUser(await onSave({theme:"dark"}))}}
              >
                <i className="theme-preview dark" />
                Dark
              </button>
              <button
                aria-label="Midnight" title="Midnight" aria-pressed={!user.settings?.colourTheme && user.theme === "midnight"} className={!user.settings?.colourTheme && user.theme === "midnight" ? "active" : ""}
                onClick={async () => {await updateSetting({colourTheme:null});onUser(await onSave({theme:"midnight"}))}}
              >
                <i className="theme-preview midnight" />
                Midnight
              </button>
              <button
                aria-label="Light" title="Light" aria-pressed={!user.settings?.colourTheme && user.theme === "light"} className={!user.settings?.colourTheme && user.theme === "light" ? "active" : ""}
                onClick={async () => {await updateSetting({colourTheme:null});onUser(await onSave({theme:"light"}))}}
              >
                <i className="theme-preview light" />
                Light
              </button>
            </div>
            <ColourThemeSettings user={user} onSave={updateSetting} onOpenPlus={onOpenPlus} onExplore={onExploreThemes}/>
          </div>
        )}
        {tab === "notifications" && (
          <div className="account-sections">
            <SettingsSection id="notifications-general" title="General">
              <MobileNotifications userId={user.id} Toggle={ToggleRow}/>
              {control(
                "desktopNotifications",
                "Desktop notifications",
                "Show notifications on this device while Mooted is in the background.",
              )}
              {control("showUnreadCount", "Unread count on the icon", "Show how many messages are waiting on Mooted’s icon and in the tab title.")}
              {control(
                "quietHours",
                "Quiet mode",
                "Silence notification pop-ups and sounds until you turn this off.",
              )}
            </SettingsSection>
            <SettingsSection id="notifications-sounds" title="Sounds">
              <NotificationSoundPicker key={user.id} userId={user.id} tone={user.settings.notificationTone} volume={user.settings.notificationVolume ?? 100} onSave={updateSetting} Select={MootedSelect}/>
              <AppearanceSlider label="Volume" values={[0,25,50,75,100]} value={appearanceDraft.notificationVolume ?? user.settings.notificationVolume ?? 100} defaultValue={100} unit="%" onPreview={value=>previewAppearance("notificationVolume",value)} onCommit={value=>saveAppearance("notificationVolume",value)} onReset={()=>{previewAppearance("notificationVolume",100);saveAppearance("notificationVolume",100)}}/>
              {control(
                "notificationSounds",
                "Notification sounds",
                "Play a sound for notifications you have enabled.",
              )}
            </SettingsSection>
            <SettingsSection id="notifications-events" title="Notify me about">
              {control(
                "notifyMentions",
                "Mentions",
                "Notify you when someone mentions you.",
              )}
              {control(
                "notifyDMs",
                "Direct messages",
                "Notify you about new direct messages.",
              )}
              {control(
                "notifyReactions",
                "Reactions",
                "Notify you when someone reacts to your message.",
              )}
              {control(
                "notifyFriendRequests",
                "Friend requests",
                "Notify you about new requests and accepted friends.",
              )}
              {control(
                "notifyEvents",
                "Events",
                "Remind you when events you are interested in are starting.",
              )}
            </SettingsSection>
            <SettingsSection id="notifications-email" title="Email">
              {control(
                "emailNotifications",
                "Email notifications",
                "Receive important account and security updates by email.",
              )}
            </SettingsSection>
            <SettingsNotice
              title="Status takes priority"
              text="Do Not Disturb overrides notification delivery until your status changes."
            />
          </div>
        )}
        {tab === "chat" && (
          <div className="account-sections">
            <SettingsSection id="chat-display" title="Display">
              {control("renderEmbeds", "Show embeds and link previews", "Display rich previews for links posted in chat.")}
              {control("showReactions", "Show reactions", "Show emoji reactions under messages.")}
              {control("emojiAnimations", "Animate emoji", "When this is off, animated emoji only play while you hover over them.")}
              {control("gifAutoplay", "Automatically play GIFs", "When this is off, GIFs on desktop only play while you hover over them.")}
              {control("hideBlockedMessages", "Hide messages from blocked users", "Leave them out completely instead of showing “1 blocked message”.")}
            </SettingsSection>
            <SettingsSection id="chat-spoilers" title="Spoilers">
              <fieldset className="privacy-visibility">
                <legend>Show spoiler text</legend>
                {[["click", "On click", "Spoilers stay covered until you click them."], ["moderate", "In channels I moderate", "Always shown where you can manage messages."], ["always", "Always", "Spoilers are never covered."]].map(([value, title, description]) => (
                  <label key={value}>
                    <input type="radio" name="spoiler-display" checked={(user.settings.spoilerDisplay || "click") === value} onChange={() => updateSetting({spoilerDisplay: value})}/>
                    <span><b>{title}</b><small>{description}</small></span>
                  </label>
                ))}
              </fieldset>
            </SettingsSection>
            <SettingsSection id="chat-input" title="Typing and sending">
              {control("convertEmoticons", "Turn text smileys into emoji", "Sends :) as 🙂 and <3 as ❤️.")}
              {control("stripLinkTracking", "Remove tracking from links", "Takes tracking codes, such as utm_source, out of links you send.")}
              {!mobile && control("doubleClickMessages", "Double-click a message to edit or reply", "Edits your own messages and replies to other people’s.")}
            </SettingsSection>
            <SettingsSection id="chat-buttons" title="Message box buttons">
              <p className="section-copy">Choose which buttons sit beside your message box.</p>
              {control("showTimestampButton", "Timestamp")}
              {control("showGifButton", "GIFs")}
              {control("showStickerButton", "Stickers")}
              {control("showEmojiButton", "Emoji")}
            </SettingsSection>
          </div>
        )}
        {tab === "voice" && (
          <div className="account-sections voice-video-settings">
            <SettingsSection id="voice-audio" title="Audio">
              <h3>Input and output</h3>
              <BrowserVoiceDevices settings={user.settings} onChange={updateSetting}/>
              <h3>Volume</h3>
              <VoiceVolumeSettings settings={user.settings} onSave={updateSetting}/>
              <h3>Microphone processing</h3>
              {control("noiseCancellation", "Noise cancellation", "Reduce background noise from fans and typing.")}
              {control("echoCancellation", "Echo cancellation", "Reduce speaker audio picked up by your microphone.")}
              {control("autoGainControl", "Automatic gain control", "Keep your speaking volume consistent.")}
              <h3>Talk controls</h3>
              <ToggleRow title="Push-to-talk" description="Hold a key to transmit while Mooted is focused." value={user.settings.inputMode === "push-to-talk"} onChange={enabled=>updateSetting({inputMode:enabled?"push-to-talk":"voice-activity"})}/>
              {user.settings.inputMode === "push-to-talk" && <PushToTalkKeySetting value={user.settings.pushToTalkKey || "Backquote"} onChange={code=>updateSetting({pushToTalkKey:code})}/>}
              <MicTest settings={user.settings}/>
            </SettingsSection>
            <SettingsSection id="voice-video" title="Video">
              <h3>Camera</h3>
              <CameraSettings settings={user.settings} onSave={updateSetting}/>
              <SettingSelect label="Camera quality" value={user.settings.cameraQuality || "1080p"} onChange={value=>updateSetting({cameraQuality:value})} options={["720p","1080p","1440p"]}/>
              <h3>Screen sharing</h3>
              <div className="voice-device-fields">
                <SettingSelect label="Screen share quality" value={user.settings.screenShareQuality || "1080p"} onChange={value=>updateSetting({screenShareQuality:value})} options={["720p","1080p","1440p","4K"]}/>
                <SettingSelect label="Frame rate" value={screenFrameRate(user.settings.screenShareFrameRate) + " fps"} onChange={value=>updateSetting({screenShareFrameRate:String(screenFrameRate(value))})} options={["30 fps","60 fps","120 fps"]}/>
              </div>
            </SettingsSection>
            <SettingsSection id="voice-calls" title="In-call behaviour">
              {control("confirmVoiceJoin", "Confirm before joining voice channels", "Ask first, so a stray click doesn’t put you in a channel.")}
              {control("confirmCalls", "Confirm before starting calls", "Ask first before calling someone from a direct message.")}
            </SettingsSection>
          </div>
        )}
        {tab === "accessibility" && (
          <div className="account-sections accessibility-settings">
            <div className="accessibility-preview-host" data-underline={user.settings.underlineMessageLinks === true} data-dim={user.settings.dimStrikethrough === true} style={{"--preview-saturation": mediaSaturation + "%"}}><AccessibilityPreview user={user} settings={user.settings}/></div>
            <SettingsSection id="accessibility-visual" title="Visual">
              <AppearanceSlider label="Chat media saturation" values={[0,25,50,75,100]} value={mediaSaturation} defaultValue={100} unit="%" onPreview={value=>previewAppearance("chatMediaSaturation",value)} onCommit={value=>saveAppearance("chatMediaSaturation",value)} onReset={()=>{previewAppearance("chatMediaSaturation",100);saveAppearance("chatMediaSaturation",100)}}/>
              {control("underlineMessageLinks", "Always underline message links", "Make chat links easier to distinguish from surrounding text.")}
              {control("dimStrikethrough", "Dim strikethrough text", "Use a softer colour for crossed-out text.")}
              {control("highContrast", "High contrast", "Make panel borders, controls, and secondary text easier to distinguish.")}
            </SettingsSection>
            <SettingsSection id="accessibility-previews" title="Message previews">
              <fieldset className="privacy-visibility">
                <legend>In your direct messages list</legend>
                {[["all", "All messages", "Show the latest message under every conversation."], ["unread", "Unread only", "Only for conversations with unread messages."], ["none", "None", "Show people’s status instead."]].map(([value, title, description]) => (
                  <label key={value}>
                    <input type="radio" name="dm-previews" checked={(user.settings.dmPreviews || (mobile ? "all" : "none")) === value} onChange={() => updateSetting({dmPreviews: value})}/>
                    <span><b>{title}</b><small>{description}</small></span>
                  </label>
                ))}
              </fieldset>
            </SettingsSection>
            <SettingsSection id="accessibility-screen-reader" title="Screen reader">
              {control("announceMessageNotifications", "Announce message notifications", "Read out incoming DM and mention alerts through your screen reader when notification sounds are enabled.")}
            </SettingsSection>
            <SettingsSection id="accessibility-keyboard" title="Keyboard">
              {control("composerFocusRing", "Show a focus ring on the message box", "Outline the message box when it has focus.")}
            </SettingsSection>
            <SettingsSection id="accessibility-animation" title="Animation">
              {control("gifAutoplay", "Automatically play GIFs", "When off, GIFs on desktop play only while you hover over them.")}
            </SettingsSection>
            <SettingsSection id="accessibility-motion" title="Motion">
              {control("followSystemMotion", "Follow system motion preference", "Reduce movement when your operating system requests it.")}
              {control("reducedMotion", "Reduce motion", "Reduce interface animation even when your system allows it.")}
            </SettingsSection>
          </div>
        )}
        {tab === "language" && (
          <div className="account-sections">
            {LANGUAGE_CHOICE&&<SettingsSection id="language-interface" title="Interface language">
              <div className="language-time-settings"><p>Choose the language you want Mooted to display.</p><LanguagePicker value={user.settings.language||"English (UK)"} onChange={language=>updateSetting({language})}/></div>
            </SettingsSection>}
            <SettingsSection id="language-time" title="Time format">
              <div className="language-time-settings"><fieldset aria-label="Time format">{[["auto","Auto"],["12","12-hour"],["24","24-hour"]].map(([value,label])=><label key={value}><input type="radio" name="time-format" value={value} checked={(user.settings.timeFormat||"auto")===value} onChange={()=>updateSetting({timeFormat:value})}/><span>{label}</span></label>)}</fieldset></div>
            </SettingsSection>
            <SettingsSection id="language-date" title="Date format">
              <div className="language-time-settings"><fieldset className="date-format-setting" aria-label="Date format">{DATE_FORMATS.map(value=>{const now=new Date(),example=formatDateTime(now,value);return <label key={value}><input type="radio" name="date-format" value={value} checked={(user.settings.dateFormat||"auto")===value} onChange={()=>updateSetting({dateFormat:value})}/><span><b>{{auto:"Auto",iso:"ISO 8601",dayFirst:"Day first",monthFirst:"Month first"}[value]}</b><small>{value==="auto"?`Regional format: ${example}`:example}</small></span></label>})}</fieldset></div>
            </SettingsSection>
            <SettingsSection id="language-spellcheck" title="Spellcheck">
              {control("spellcheck", "Check spelling as you type", "Underlines mistakes in the message box, using your browser’s dictionary.")}
            </SettingsSection>
          </div>
        )}
        {!mobile && tab === "shortcuts" && <ShortcutSettings bindings={user.settings.shortcuts||{}} onSave={updateSetting}/>}
        {tab === "windows" && <DesktopWindowsSettings/>}
        {tab === "rich-presence" && <RichPresenceSettings/>}
        {tab === "streamer" && <StreamerModeSettings user={user} control={control} Section={SettingsSection} onSave={updateSetting}/>}
        {tab === "overlay" && hasGameOverlay() && <GameOverlaySettings/>}
        {tab === "advanced" && (
          <div className="settings-stack">
            {control("trustAllLinks", "Trust all external links", "Skip the warning when you open a link to another website. Only turn this on if you check links yourself.")}
            {control(
              "developerMode",
              "Developer mode",
              "Expose IDs and extra diagnostic actions in context menus.",
            )}
            {!mobile && !hasDesktopSettings() && control(
              "hardwareAcceleration",
              "Hardware acceleration",
              "Use your graphics processor to keep Mooted smooth.",
            )}
            {control(
              "telemetry",
              "Usage analytics",
              "Share anonymous performance information to improve Mooted.",
            )}
            <SettingsNotice
              title="Advanced settings"
              text="These controls affect this device and are synchronized to your account where supported."
            />
          </div>
        )}
        {tab === "connections" && <GitHubConnectionsSettings key={user.id} result={githubConnectionResult}/>}
        {tab === "applications" && <OAuthConnections key={user.id}/>}
        {tab === "staff-dashboard" && user.staffAccess && <section className="staff-launcher">
          <p>Manage reports, accounts and communities in the staff dashboard.</p>
          <a className="staff-launcher-open" href={"/mootedstaff/dashboard/"+user.publicId}>Open staff dashboard<ArrowRight/></a>
          <footer><span>Signed in as <b>{user.displayName||user.username}</b></span><small>Staff actions are audited.</small></footer>
        </section>}
        {usernameOpen && (
          createPortal(<div className="settings-popout-layer"><div
            className="username-modal-backdrop"
            onMouseDown={(e) =>
              e.target === e.currentTarget && setUsernameOpen(false)
            }
          >
            <form className="username-modal" onSubmit={submitUsername}>
              <button
                className="username-modal-close"
                type="button"
                aria-label="Close"
                onClick={() => setUsernameOpen(false)}
              >
                <X />
              </button>
              <h2>Change your username</h2>
              {(
                <>
                  <p>
                    Usernames can contain letters, numbers, underscores, and
                    spaces. They are case-insensitive.
                  </p>
                  <label>
                    Username
                    <input
                      autoFocus
                      value={nextUsername}
                      maxLength="24"
                      onChange={(e) => {
                        setNextUsername(e.target.value);
                        setUsernameError("");
                      }}
                    />
                  </label>
                  <div className="username-rules">
                    <span
                      className={
                        nextUsername.length >= 2 && nextUsername.length <= 24
                          ? "valid"
                          : ""
                      }
                    >
                      <CircleCheck />
                      Between 2 and 24 characters
                    </span>
                    <span
                      className={
                        /^[a-z0-9_ ]+$/i.test(nextUsername) &&
                        nextUsername === nextUsername.trim()
                          ? "valid"
                          : ""
                      }
                    >
                      <CircleCheck />
                      Letters, numbers, underscores, and internal spaces only
                    </span>
                  </div>
                </>
              )}
              <p className="username-grace-notice">Your previous username stays reserved for you for 3 days, so you can change back during that time.</p>
              {usernameError && (
                <div className="username-error">{usernameError}</div>
              )}
              <footer>
                <button
                  type="button"
                  onClick={() => setUsernameOpen(false)}
                >Cancel</button>
                <button disabled={!usernameValid}>Change username</button>
              </footer>
            </form>
          </div></div>,document.body)
        )}
        {passwordOpen && (
          createPortal(<div className="settings-popout-layer"><div
            className="username-modal-backdrop"
            onMouseDown={(e) =>
              e.target === e.currentTarget && setPasswordOpen(false)
            }
          >
            <form
              className="username-modal password-modal"
              onSubmit={submitPassword}
            >
              <button
                className="username-modal-close"
                type="button"
                aria-label="Close"
                onClick={() => setPasswordOpen(false)}
              >
                <X />
              </button>
              <h2>Change your password</h2>
              <p>
                Use at least 8 characters and choose a password you don’t use
                elsewhere.
              </p>
              <label>
                Current password
                <input
                  name="currentPassword"
                  type="password"
                  required
                  autoFocus
                />
              </label>
              <label>
                New password
                <input
                  name="newPassword"
                  type="password"
                  minLength="8"
                  required
                />
              </label>
              <label>
                Confirm new password
                <input
                  name="confirmPassword"
                  type="password"
                  minLength="8"
                  required
                />
              </label>
              {passwordError && (
                <div className="username-error">{passwordError}</div>
              )}
              <footer>
                <button type="button" onClick={() => setPasswordOpen(false)}>
                  Cancel
                </button>
                <button>Change password</button>
              </footer>
            </form>
          </div></div>,document.body)
        )}
        {twoFactor && (
          createPortal(<div className="settings-popout-layer"><div
            className="username-modal-backdrop"
            onMouseDown={(e) =>
              e.target === e.currentTarget && setTwoFactor(null)
            }
          >
            <form className="security-modal" onSubmit={submitTwoFactor}>
              <header>
                <div>
                  <h2>
                    {twoFactor.disable
                      ? "Disable two-factor authentication"
                      : "Set up two-factor authentication"}
                  </h2>
                  <p>
                    {twoFactor.disable
                      ? "Confirm with your password and a current authenticator code or a backup code."
                      : twoFactor.confirm
                      ? "Enter your current password to continue."
                      : "Scan the QR code with an authenticator app, or enter the setup key manually."}
                  </p>
                </div>
                <button type="button" onClick={() => setTwoFactor(null)}>
                  <X />
                </button>
              </header>
              {twoFactor.disable ? (
                <>
                  <label>
                    Current password
                    <input name="password" type="password" required />
                  </label>
                  <label>
                    Authentication or backup code
                    <input
                      name="code"
                      autoComplete="one-time-code"
                      maxLength="12"
                      required
                    />
                  </label>
                </>
              ) : twoFactor.confirm ? (
                <label>
                  Current password
                  <input name="password" type="password" autoComplete="current-password" required autoFocus />
                </label>
              ) : (
                <div className="two-factor-setup">
                  <img
                    data-private=""
                    src={twoFactor.qrCode}
                    alt="Two-factor authentication QR code"
                  />
                  <div>
                    <b>Manual setup key</b>
                    <code data-private="">{twoFactor.secret}</code>
                    <small>
                      Keep this key private. Anyone with it can generate your
                      codes.
                    </small>
                    <label>
                      6-digit authentication code
                      <input
                        name="code"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength="6"
                        placeholder="000000"
                        required
                        autoFocus
                      />
                    </label>
                  </div>
                </div>
              )}
              {twoFactorError && (
                <div className="username-error">{twoFactorError}</div>
              )}
              <footer>
                <button type="button" onClick={() => setTwoFactor(null)}>
                  Cancel
                </button>
                <button className={twoFactor.disable ? "danger-button" : ""}>
                  {twoFactor.disable ? "Disable 2FA" : twoFactor.confirm ? "Continue" : "Enable 2FA"}
                </button>
              </footer>
            </form>
          </div></div>,document.body)
        )}
        {sessions && <DevicesPanel initialSessions={sessions} onClose={()=>setSessions(null)} onSignedOut={()=>{setSessions(null);goTo("/login")}} />}
        {disableOpen && (
          createPortal(<div className="settings-popout-layer"><div
            className="username-modal-backdrop"
            onMouseDown={(e) =>
              e.target === e.currentTarget && setDisableOpen(false)
            }
          >
            <form className="security-modal" onSubmit={disableAccount}>
              <header>
                <div>
                  <h2>Disable your account?</h2>
                  <p>
                    You’ll be signed out everywhere. Signing back in will
                    reactivate your account.
                  </p>
                </div>
                <button type="button" onClick={() => setDisableOpen(false)}>
                  <X />
                </button>
              </header>
              <label>
                Current password
                <input name="password" type="password" required autoFocus />
              </label>
              <footer>
                <button type="button" onClick={() => setDisableOpen(false)}>
                  Cancel
                </button>
                <button className="danger-button">Disable account</button>
              </footer>
            </form>
          </div></div>,document.body)
        )}
      </SidebarScroll>
    </div>
  );
}
const SettingsSidebarNav = ({
  groups,
  tab,
  setTab,
  accountSection,
  setAccountSection,
  voiceSection,
  setVoiceSection,
  accessibilitySection,
  setAccessibilitySection,
  appearanceSection,
  setAppearanceSection,
  privacySection,
  setPrivacySection,
  profileSection,
  setProfileSection,
  pageSection,
  setPageSection,
  expandedNav,
  setExpandedNav,
}) => {
  const children = {
    // Profile drops down into its own pages rather than scroll sections.
    profile: [
      ["profile-customise", "Customise"],
    ],
    account: [
      ["sign-in", "Sign-in details"],
      ["security", "Security"],
      ["standing", "Account Standing"],
      ["reports", "Your reports"],
      ["danger", "Danger zone"],
      ["blocked", "Blocked users"],
    ],
    voice: [
      ["voice-audio", "Audio"],
      ["voice-video", "Video"],
      ["voice-calls", "In-call behaviour"],
    ],
    notifications: [
      ["notifications-general", "General"],
      ["notifications-sounds", "Sounds"],
      ["notifications-events", "Notify me about"],
      ["notifications-email", "Email"],
    ],
    chat: [
      ["chat-display", "Display"],
      ["chat-spoilers", "Spoilers"],
      ["chat-input", "Typing and sending"],
      ["chat-buttons", "Message box buttons"],
    ],
    language: [
      ...(LANGUAGE_CHOICE?[["language-interface", "Interface language"]]:[]),
      ["language-time", "Time format"],
      ["language-date", "Date format"],
      ["language-spellcheck", "Spellcheck"],
    ],
    accessibility: [
      ["accessibility-visual", "Visual"],
      ["accessibility-previews", "Message previews"],
      ["accessibility-screen-reader", "Screen reader"],
      ["accessibility-keyboard", "Keyboard"],
      ["accessibility-animation", "Animation"],
      ["accessibility-motion", "Motion"],
    ],
    appearance: [
      ["appearance-messages", "Messages"],
      ["appearance-interface", "Interface"],
      ["appearance-active-now", "Active now"],
      ["appearance-font", "App font"],
    ],
    privacy: [
      ["profile-privacy", "Profile privacy"],
      ["permissions", "Friends & direct messages"],
      ["communication", "Communication"],
      ["activity-data", "Activity sharing"],
      ["safety", "Sensitive content"],
      ["data-export", "Data export"],
    ],
  };
  const selections = {
    account: [accountSection, setAccountSection],
    voice: [voiceSection, setVoiceSection],
    accessibility: [accessibilitySection, setAccessibilitySection],
    appearance: [appearanceSection, setAppearanceSection],
    privacy: [privacySection, setPrivacySection],
    profile: [profileSection, setProfileSection],
    notifications: [pageSection, setPageSection],
    chat: [pageSection, setPageSection],
    language: [pageSection, setPageSection],
  };
  return (
    <nav>
      {groups.map(([group, items]) => (
        <section key={group}>
          <b>{group}</b>
          {items.map(([id, label, Icon]) => (
            <React.Fragment key={id}>
              <button
                className={tab === id ? "active" : ""}
                aria-expanded={children[id] ? expandedNav === id && tab === id : undefined}
                onClick={() => {
                  if (children[id] && tab === id)
                    setExpandedNav(expandedNav === id ? null : id);
                  else {
                    setTab(id);
                    setExpandedNav(children[id] ? id : null);
                  }
                }}
              >
                <SettingsNavIcon id={id} fallback={Icon}/>
                <span>{label}</span>
                {children[id] && (
                  <ChevronDown
                    className={`nav-arrow nav-chevron ${expandedNav === id && tab === id ? "open" : ""}`}
                  />
                )}
              </button>
              {children[id] && (
                <SettingsSubnavMotion open={expandedNav === id && tab === id}>
                  {children[id].map(([section, text]) => {
                    const [current, setCurrent] = selections[id];
                    return (
                      <button
                        className={current === section ? "selected" : ""}
                        key={section}
                        onClick={() => {
                          setCurrent(section);
                          document
                            .getElementById(`settings-${section}`)
                            ?.scrollIntoView({
                              behavior: "auto",
                              block: "start",
                            });
                        }}
                      >
                        {text}
                      </button>
                    );
                  })}
                </SettingsSubnavMotion>
              )}
            </React.Fragment>
          ))}
        </section>
      ))}
    </nav>
  );
};
