import {formatNumber} from './numbers.js';
import {InAppBotInstall} from './in-app-bot-install.jsx';
import {botInstallChatUrl,pendingBotInstall} from './bot-install-links.js';
import {matchCommandDraft} from './command-structure.js';

import {appendAttachment,attachmentItems,AttachmentDrafts,useAttachmentCleanup,ExtraMessageAttachments} from './message-attachments.jsx';
import {ServerStatusBadge} from "./server-status-badge.jsx";
import {HomeOverview} from './home-overview.jsx';
import './plus-home-workspace.css';
import {CameraSettings} from './camera-settings.jsx';
import {VoiceVolumeSettings} from './voice-volume-settings.jsx';
import {BrowserVoiceDevices} from './browser-voice-devices.jsx';
import {SettingsNavIcon} from './settings-nav-icon.jsx';
import './channel-scroll-header.css';
import {
  Palette,Images,RadioTower,Hand,DoorOpen} from 'lucide-react';
import {StageSidebarCard,StageRowStatus,StageRowPeople} from './stage.jsx';
import {FavouritesPanel} from './favourites-panel.jsx';
import {ServerSettingsIcon} from './server-settings-icons.jsx';
import './sidebar-shortcuts.css';
import {windowInFront} from './window-in-front.js';
import {useServerSearch,ServerSearchBox,ServerSearchResults} from './server-search.jsx';
import {setPendingJump,takePendingJump,flashMessage} from './message-jump.js';
import {MoreVertical} from 'lucide-react';
import {WebhookCard,WebhookFullProfile} from './webhook-profile.jsx';
import {RefreshCw,Slash,Signal} from 'lucide-react';
import {welcomeTemplate} from './welcome-messages.js';
import {setChatPrefs,messageDoubleClicked,prepareOutgoing} from "./chat-prefs.js";
import "./chat-prefs.css";
import {EmojiImage} from "./message-markdown.jsx";
import {confirmAction,confirmDeletion,deleteCategory} from "./channel-delete-confirm.jsx";
import {SaveBar} from "./save-bar.jsx";
import {IncomingDmCalls} from './dm-calls.jsx';
import {installTranslationGuard,useAppNotTranslated,AppBoundary} from './crash-guard.jsx';
import {SupportPage,supportTitle,BugsPage,bugsTitle,ModeratorsPage,StatusPage,StaffStatusPanel,ActivityPicker,StaffDashboard,DeveloperPortal,OAuthConnections,WebhookSender,PlusPage,CompanyPage,DonationsPage,HelpPage,PolicyPage,PublicSection,SafetyLibrary,safetyTitle} from './lazy-parts.jsx';
import {MobileAddFriendSheet} from './mobile-add-friend.jsx';
import {voicePlayback} from './voice-audio.js';
import {VoiceRemoteAudio} from './voice-remote-audio.jsx';
import {VoiceParticipantMenu,VoiceMembersList,openVoiceMemberMenu,useVoicePeople} from './voice-participant-menu.jsx';
import {MobileNotifications} from './mobile-notifications.jsx';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import {PhoneVoiceControls} from './phone-voice-controls.jsx';
import {usePointerReorder} from './use-pointer-reorder.js';
import {GripVertical} from 'lucide-react';
import {AccountVerificationDialog} from './account-verification-dialog.jsx';
import {BackupCodesSetting,PasskeySetting} from './account-security.jsx';
import {AuthBackdrop,PasskeySignIn} from './auth-page.jsx';
import {useChannelDraft,useDraft,useDraftReply} from './channel-draft.js';
import {useRailClearance} from './rail-clearance.js';
import {searchSettings,showSetting,SettingsSearchResults} from './settings-search.jsx';
import {forumMemory} from './forum-drafts.js';
import {DataRequest} from './data-request.jsx';
import {DeletedProfile,DeletedProfileNotice,DELETED_USER_ACCENT,DELETED_USER_AVATAR,DELETED_USER_CREATED_AT} from './deleted-profile.jsx';
import {useMessageNotificationSound} from './use-notification-sound.js';
import {NotificationSoundPicker} from './notification-sound-picker.jsx';
import './composer-stack.css';
import {ReplyPreviewText} from './reply-preview.jsx';
import {EmojiText,useReactionEmojis} from './emoji-text.jsx';
import {unreadNavigationKey,nextUnreadTarget,createNavigationCache} from './unread-navigation.js';
import {copyImagePixels} from './copy-image.js';
import {deviceChats,reconcileChatMessages,fetchDeviceChat} from './device-chat-cache.js';
import './quiet-motion.css';
import {stableMessage} from './stable-message.jsx';
import {ProfileRoleChips} from './profile-role-chips.jsx';
import {EmojiFavouriteMenu} from './emoji-favourite-menu.jsx';
import {InstallAppButton} from './install-app.jsx';
import {MessageHoverBar} from './message-hover-bar.jsx';
import {useQuickSwitcherViewport} from './quick-switcher-viewport.js';
import './mobile-quick-switcher.css';
import {useEmojiFavourites} from './emoji-favourites.js';
import './emoji-favourites.css';
import {useHoverPopout} from './use-hover-popout.js';
import {BirthDate} from './birth-date.jsx';
import {InvitePage,InviteHeader,InviteAccept,inviteBannerStyle,rememberPendingInvite,usePendingInviteJoin} from './invite-page.jsx';
import './feedback-fixes.css';
import {localDate} from './local-date.js';
import {clientId} from './client-id.js';
import {EmailVerification} from './email-verification.jsx';
import './email-verification.css';
import {SafetySection,SafetyRow} from './safety-overview.jsx';
import {MessageEditor} from './message-editor.jsx';
import {saveMessageEdit} from './message-edit.js';
import authCopy from '../content/account-pages.json';
import {footer as footerCopy} from './generated/site-footer.js';
import {openProfileEditorFromSheet} from './mobile-sheet-dismiss.js';
import {ModeratorActions} from './moderator-actions.jsx';
import {MobileChannelSearch} from './mobile-channel-search.jsx';
import {ChannelCreateDialog} from './channel-create-dialog.jsx';
import {CategoryCreateDialog} from './category-create-dialog.jsx';
import {MessageRequests,MessageRequests as MessageRequestsPage} from './message-requests.jsx';
import {canShowStatus} from './status-value.js';
import './account-status-bubble.css';
import {ProfileStatusBubble} from './profile-status-bubble.jsx';
import {StatusText} from './status-text.jsx';
import {splitStatus,joinStatus} from './status-value.js';
import {ChannelExtraOptions} from './channel-extra-options.jsx';
import {ChannelNotificationBell,ChannelFavouriteStar} from './channel-header-actions.jsx';
import {DuplicateChannelModal} from './duplicate-channel.jsx';
import {CreatePollDialog,PollCard,PollClosedNotice,PollMenuIcon} from './poll.jsx';
import './server-rail-expand.css';
import {ThemeGallery} from './theme-explore.jsx';
import {useDiscoverySurface,showDiscoverySurface,AppDiscoveryGallery,DiscoveryPhoneHead} from './app-discovery.jsx';
import {RoleGradientPicker} from './role-gradient-picker.jsx';
import {ChannelIcon} from './channel-icon.jsx';
import {DownloadPage} from './download-page.jsx';
// Styles for the part loaded on demand in lazy-parts.jsx (webhook-sender.jsx).
import './webhook-embed-editor.css';
import './channel-settings.css';
import './message-timestamp.css';
import './cross-server-mention.css';
import './twemoji.css';
import './code-block-copy.css';
import './message-embeds.css';
import './landing-page.css';
import './bot-install-choices.css';
import './developer-portal.css';
import './bot-install-dialog.css';
import './bot-discovery-detail.css';
import './app-listing-editor.css';
import './verified-badge.css';
import './theme-embed.css';
import './link-feedback.css';

import {PresenceStatusMenu} from './presence-status-menu.jsx';
import {useBlockedUsers,BlockedMessages} from './blocked-messages.jsx';
import {ProfileBlock,ProfileConfirmation} from './profile-block.jsx';
import {MiniProfileMessage} from './mini-profile-message.jsx';
import {defaultAvatarUrl,isDefaultAvatar} from './default-avatars.js';
import {LandingPage} from './landing-page.jsx';
import {ProfileLimitedNotice} from './profile-limited-notice.jsx';
import {withChannelPings,withChannelRead} from './channel-pings.js';
import {useChannelNames} from './channel-names.js';
import {NameText} from './name-style.jsx';
import {createLiveChatLoads} from './live-chat-loads.js';
import {EmojiFieldButton} from './emoji-field-button.jsx';
import {captureEmojiDrop, emojiFileName, readEmojiDrop} from './emoji-drop.js';
import {AccountSwitcher,notifyAccountChange,watchAccountChanges} from './account-switcher.jsx';
import {RestrictedAccountPage} from './restricted-account.jsx';
// Styles for the part loaded on demand in lazy-parts.jsx (support-page.jsx).
import './landing-page.css';
import './case-ui.css';
import './support-page.css';
// Styles for the part loaded on demand in lazy-parts.jsx (bugs-page.jsx).
import './landing-page.css';
import './case-ui.css';
import './bug-parts.css';
import './support-page.css';
import './bugs-page.css';
import './moderators-page.css';
import {bugPath} from './bugs-shared.js';
// Styles for the part loaded on demand in lazy-parts.jsx (status-page.jsx).
import '../status/status.css';
import {StaffDesktopReleases} from './staff-desktop-releases.jsx';
import {ActivityLine,ActivityCard,useActivity} from './rich-presence.jsx';
import {AccountActivity} from './account-activity.jsx';
import {useDesktopOverlay} from './desktop-overlay.js';
import {channelReadKey,followChannelRead} from './channel-reads.js';
import {canMarkDmRead as isLooking} from './dm-read-state.js';
import {streamerMode,useStreamerMode,useStreamerModeRoot} from './streamer-mode.js';
import {StreamerModeSettings} from './streamer-mode-view.jsx';
import {GameOverlaySettings,hasGameOverlay} from './desktop-overlay-settings.jsx';
import {DesktopWindowsSettings,RichPresenceSettings,WindowsSettingsIcon,hasDesktopSettings,desktopSettingsTitle} from './desktop-settings.jsx';
// Styles for the part loaded on demand in lazy-parts.jsx (staff-dashboard.jsx).
import './twemoji.css';
import './status-text.css';
import './case-ui.css';
import './bug-parts.css';
import './staff-cases.css';
import './staff-dashboard.css';
import {SharedThemePage} from './shared-theme-page.jsx';
import {InboxButton,NotificationInbox} from './notification-inbox.jsx';
import {memberRoleColour,roleColourStyle} from './role-colour.js';
import {insertIntoCommand} from './command-fields.jsx';
import {MemberRoleIcon,RoleIcon,RoleIconField,RoleMark} from './role-icon.jsx';
import {MutualServers,MutualServersScreen,useMutualServers} from './mutual-servers.jsx';
import {MutualFriendsScreen,useMutualFriends} from './mutual-friends.jsx';
import {ProfileBoard,useWideProfile} from './full-profile-board.jsx';
import {RecentGames} from './recent-games.jsx';
import {SettingsVersionInfo} from './settings-version-info.jsx';
import {formatMessageTime} from './message-time.js';
import {setDeveloperMode,developerMode} from './developer-mode.js';
import {setDateFormatPreference,formatDateTime,formatTime,DATE_FORMATS} from './date-format.js';
import {MicTest} from './mic-test.jsx';
import {THEMES_ENABLED,PROFILE_DECORATIONS_ENABLED,PROFILE_THEMES_ENABLED,PROFILE_BANNERS_ENABLED} from './features.js';
import {noticeTime,PinChatNotice,PinMessageDialog,usePinPopoutPresence} from './pin-message.jsx';
import {PinnedMessageCard,PinsEmpty} from './pinned-messages.jsx';
import {useEditableMessage,wantsEditLastMessage,editLastMessage,substituteLastMessage} from './edit-last-message.js';
// Styles for the part loaded on demand in lazy-parts.jsx (public-sections.jsx).
import './public-sections.css';
import './landing-page.css';
import './company-page.css';
import './donations-page.css';
import './policy-page.css';
import './help-page.css';
import './safety-library.css';
import {ReportDialog} from './report-dialog.jsx';
import {BlockedUsers,YourReports} from './safety-lists.jsx';
import {BadgeWindow} from './badge-window.jsx';
import {ServerTag,ServerTagSettings,ServerTagPicker,TagChip} from './server-tags.jsx';
import {SERVER_TAGS_ENABLED} from './features.js';
import './server-settings-sizing.css';
import {BotTag,StaffBotVerifications} from './bot-verification.jsx';
import {Twemoji} from './twemoji.jsx';
import {reactionEmojiName} from './reaction-emoji.js';
import {downloadPlatform} from './download-platform.js';
import {normaliseProfileTheme,profileThemeStyle} from './colour-themes.js';
import './profile-themes.css';
import './appearance-layout.css';
import {ColourThemeSettings,ColourThemeSidebar} from "./colour-theme-settings.jsx";
import {useColourTheme} from "./use-colour-theme.js";
// Styles for the part loaded on demand in lazy-parts.jsx (developer-oauth.jsx).
import './authorised-apps.css';
import {ProfileWidgets, useProfileWidgets} from './profile-widgets.jsx';
import {ProfileBlog} from './profile-blog.jsx';
import {ProfileStudio,fadeProfileWindow} from './profile-studio.jsx';
import {normaliseProfileTabs} from './profile-tabs.js';
import {GitHubConnectionsSettings, ProfileGitHubConnection, useGitHubConnectionResult} from './github-connections.jsx';
import {Code2 as DeveloperCodeIcon} from 'lucide-react';
// Styles for the part loaded on demand in lazy-parts.jsx (developer-portal.jsx).
import './bot-install-choices.css';
import './developer-portal.css';
import './bot-install-dialog.css';
import './bot-discovery-detail.css';
import './app-listing-editor.css';
import './account-switcher.css';
import './authorised-apps.css';
import './developer-workspace.css';
import './developer-app.css';
import {DesktopChatTabs,dmTitle} from './desktop-chat-tabs.jsx';
import {communityStatus} from './community-status.jsx';
import {MemberModViewHost} from './member-mod-view.jsx';
import {MemberContextMenu} from './member-context-menu.jsx';
import {TimeoutIcon,TimeoutNotice,isTimedOut} from './timeout-member.jsx';
import {mayOpenModView} from './mod-permissions.js';
import {CHAT_MEDIA_ACCEPT,chatMediaError} from './chat-media.js';
import {ChatMedia} from './chat-video.jsx';
import {HoverGif,hasWebpAnimation,setGifAutoplay} from './gif-hover.jsx';
import {AvatarImage,HoverBackground,HoverBannerVar} from './animated-media.jsx';
import {markAppScope} from './app-scope.js';
import {CommunityComposerInput, DraftScope, insertIntoComposer, rememberApplicationCommand} from './community-composer-input.jsx';
import {channelUiPermissions,canManageChatMessages} from './channel-ui-permissions.js';
import {ComposerScrollbar} from './composer-scrollbar.jsx';
import {ComposerStickerIcon,MessageSticker,StickerBrowser} from './sticker-ui.jsx';
import {CommunityStickerPanel} from './sticker-settings.jsx';
import {isSticker} from './stickers.js';
import {ComposerTextarea,composerFormatShortcut,resizeRichComposer,ComposerGifIcon,ComposerEmojiIcon,ComposerImageIcon} from './composer-controls.jsx';
import {decorateComposer} from './composer-formatting.js';
import { MessageActionMenu, QuickReactions } from './message-action-menu.jsx';
import {Upload as EmojiUploadIcon,Sticker as StickerTabIcon} from 'lucide-react';
import {ChannelActionMenu} from './channel-action-menu.jsx';
import {useSheetDrag} from './use-sheet-drag.js';
import {ReactionSheet,useInstantReactions} from './reactions.jsx';
import {MobileProfileSheet} from './mobile-profile-sheet.jsx';
import {MobileSettingsMenu,dismissMobileSettingsSheet} from "./mobile-settings-menu.jsx";
import {Send,AtSign} from "lucide-react";
import {MobileNavigation} from "./mobile-navigation.jsx";
import {Infinity as InfinityIcon} from "lucide-react";
import {ProfileBadges} from "./profile-badge.jsx";
import {GiftClaimPage} from './gift-embed.jsx';
import {AccountStanding} from './account-standing.jsx';
import {ProfileSinceIcon} from './profile-since-icon.jsx';
import {shortcutAction,shortcutHint} from './shortcuts.js';
import {TimestampButton,TimestampMenuItem} from './timestamp-editor.jsx';
import {VoiceMessageMenuItem,VoiceMessageRecorder,uploadVoiceMessage,useVoiceMessageShortcut} from './voice-message.jsx';
import {attachmentLabel} from './voice-message-format.js';
import {RoleContextMenu} from './role-context-menu.jsx';
import {ShortcutSettings} from './shortcut-settings.jsx';
import {LanguagePicker} from './language-picker.jsx';
import {useFriendship} from './use-friendship.js';
import {useAppBadge} from './app-badge.js';
import {PruneMembers} from './prune-members.jsx';
import {ProfileBio} from './profile-bio.jsx';
import {AccessibilityPreview} from './accessibility-preview.jsx';
import {CommunityMenu,MenuIcon} from './community-menu.jsx';
import {ForumPostComposer} from './forum-post-composer.jsx';
import {resolveCommunityProfile} from './community-profile.js';
import {ForumMedia,ForumCardMedia} from './forum-media.jsx';
import {Check,CirclePause} from 'lucide-react';
import {Switch} from './channel-permissions.jsx';
import './pause-invites.css';
import {ListFilter,ArrowDownWideNarrow,ChevronLeft} from 'lucide-react';
import {MemberRowMenu,AnchoredMenu} from './member-row-menu.jsx';
import {CategorySettings} from './category-settings.jsx';
import {categoryItems,categoryTree} from './category-tree.js';
import {BotCreator} from './bot-creator.jsx';
import './sub-categories.css';
import {ChannelSettings} from './channel-settings.jsx';
import {useVoiceActivities,useTicker,formatElapsed,recentActivities} from './voice-activity.js';
// Styles for the part loaded on demand in lazy-parts.jsx (ActivityViews.jsx).
import './activities/activities.css';
import {VoiceCallView} from './voice-call.jsx';
import {ActivityGameIcon,activityLabel} from './activities/VoiceActivityShelf.jsx';
import {setAppLanguage,LANGUAGES,LANGUAGE_CHOICE} from './i18n.js';
const timeTabLabel=LANGUAGE_CHOICE?"Language & Time":"Date & Time";
import {ChannelTypingActivity,ChannelTypingIndicator} from './channel-typing.jsx';
import {getRecentChannels, recordRecentChannel} from './recent-channels.js';
import {installSurfaceFades} from './surface-fades.js';
import {installNameMotion} from './name-motion.js';
import {anchorStatusToolbar} from './status-toolbar-anchor.js';
import {installMobileSheetMotion} from './mobile-sheet-motion.js';
import {installPhonePopups} from './phone-popups.js';
import {installPhoneMotion} from './phone-motion.js';
import {installMessageTouch} from './message-touch.js';
import {isOwnBotRole,OWN_BOT_ROLE_HINT} from './own-bot-role.js';
installSurfaceFades();
installNameMotion();
installMobileSheetMotion();
installPhoneMotion();
installPhonePopups();
installMessageTouch();
import {ForumActionDialog} from './forum-action-dialog.jsx';
import {PlusBannerEditor} from './plus.jsx';
// Styles for the part loaded on demand in lazy-parts.jsx (plus-page.jsx).
import './plus-page.css';
import './landing-page.css';
import {AttachmentExpired,ComposerLengthCounter,messageLengthToast} from './plus-ui.jsx';
import {messageLimitFor} from './plus-perks.js';
import {FriendActivity} from './friend-activity.jsx';
import {useLiveEffect,connectLiveSocket,LIVE_UPDATE_EVENT} from './live-updates.js'
import {withMobileFlag,watchMobileClient,mobileBadgeClass} from './mobile-presence.js'
import React from "react";
import {replaceMicrophone,requestMicrophone,negotiateVoicePeer,setMicrophoneVolume} from './voice-media.js';
import {MicOff,VolumeOff,HeadphoneOff,VideoOff,ScreenShare,ScreenShareOff,PhoneOff} from 'lucide-react';
import {SidebarScroll} from './sidebar-scroll.jsx';
import {DevicesPanel} from './devices-panel.jsx';
import {MobileDevicesPage} from './mobile-devices-page.jsx';
import {MonitorSmartphone} from 'lucide-react';
import {MemberRolePicker} from './member-role-picker.jsx';
import {ServerFolderList,ServerFolderChoices,useServerFolders} from './server-folders.jsx';
import {moveItem} from './server-folders.js';
import {AccountVoiceMenu} from './account-voice-menu.jsx';
import { groupCommunityMembers } from "./member-groups.js";
import { MemberRows, GrowingGroups } from "./member-rows.jsx";
import { OFFLINE_MEMBERS_LIMIT } from "./row-window.js";
import { patchPresence, presenceBatch, knowsAnyone } from "./live-presence.js";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { GifBrowser } from './gif-browser.jsx';
import { EmojiSectionIcon, randomPreviewHand, rememberPickedEmoji, useFrequentEmojis } from './emoji-picker-rail.jsx';
import fullEmojiData from "../node_modules/emoji-picker-react/src/data/emojis.json" with {type:"json"};
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Maximize,
  Minimize,
  ChevronRight,
  Hash,
  ArrowLeft,
  Mic,
  Settings,
  Sparkles,
  Paintbrush,
  RotateCcw,
  ShieldCheck,
  Video,
  Menu,
  X,
  Download,
  Map as MapIcon,
  History,
  LifeBuoy,
  Rocket,
  BookOpen,
  Activity,
  Newspaper,
  HandHeart,
  ExternalLink,
  Heart,
  Building2,
  Users,
  Shield,
  LockKeyhole,
  MessageCircle,
  Zap,
  Globe2,
  FileText,
  Search,
  CircleCheck,
  Eye,
  EyeOff,
  Mail,
  UserRound,
  CalendarDays,
  Star,
  Folder,
  FolderPlus,
  Plus,
  Compass,
  Headphones,
  Volume2,
  SlidersHorizontal,
  UserPlus,
  Inbox,
  MoreHorizontal,
  Crown,
  LogOut,
  Layers,
  Gamepad2,
  Pin,
  Trash2,
  Pencil,
  Smile,
  Image,
  Languages,
  Reply,
  Forward,
  Copy,
  MailOpen,
  Link2,
  Snowflake,
  House,
  Flag,
  TriangleAlert,
  ClipboardCheck,
  LayoutDashboard,
  Clock3,
  Bell,
  Tag,
} from "lucide-react";
import "./styles.css";
import "./app.css";
import "./refinements.css";
import "./notes-overlays.css";
import "./forum.css";
import "./forum-settings.css";
import "./forum-polish.css";

// Keep copy feedback consistent everywhere, including DMs and nested popouts.
const notifyCopied = (title = "Copied to clipboard") => {
  if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: { title, tone: "success" },
      }),
    );
    // Copy actions are terminal menu actions: dismiss the originating popout.
    requestAnimationFrame(() =>
      document.body?.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      ),
    );
};
if (typeof window !== "undefined" && navigator.clipboard && !window.__mootedClipboardToasts) {
  window.__mootedClipboardToasts = true;
  try {
    if (typeof navigator.clipboard.writeText === "function") {
      const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (...args) => {
        const result = await writeText(...args);
        notifyCopied();
        return result;
      };
    }
    if (typeof navigator.clipboard.write === "function") {
      const write = navigator.clipboard.write.bind(navigator.clipboard);
      navigator.clipboard.write = async (...args) => {
        const result = await write(...args);
        notifyCopied("Image copied to clipboard");
        return result;
      };
    }
  } catch {
    // Browsers with non-writable clipboard methods continue using existing feedback.
  }
}
import "./community-modal.css";

import {MootedSelect} from './mooted-select.jsx';
import "./overrides.css";
import "./profile-full-overrides.css";

import "./events-mooted.css";
import "./events-fixes.css";
import {EventCopyButton,EventStepper,EventSteps,foldEvent} from './event-steps.jsx';
import "./event-menu.css";
import "./profile-badges.css";
import "./profile-badge-tooltip.css";
import "./invite-embed-fixes.css";
import "./event-embed.css";
import "./event-embed-compact.css";
import "./channel-integrations.css";
import "./channel-integration-follows.css";
import "./typing-presence.css";
import "./motion-polish.css";
import "./settings-mooted.css";
import "./mobile.css";
import "./compact-desktop.css";
import "./emoji-manager.css";
import "./composer-controls.css";
import "./theme-overrides.css";
import "./light-mode.css";
import "./colour-themes.css";
import "./status-editor.css";
import "./settings-reference.css";
import "./server-settings-reference.css";
import "./server-templates.css";
import "./channel-list-compact.css";
import "./bugfix-polish.css";
import "./ui-polish-nov.css";
import "./members-page.css";
import "./fri-plus.css";
import "./fri-profile.css";
import "./fri-settings.css";
import SettingsSubnavMotion from "./settings-subnav-motion.jsx";
import "./fri-dates.css";
import "./fri-menus.css";
import "./fri-mobile.css";
import "./fri-misc.css";
import "./d2-activities.css";
import "./d2-webhooks.css";
import "./d2-pickers.css";
import "./d2-settings.css";
import "./d2-profile.css";
import "./d2-misc.css";
import "./m3-settings.css";
import "./m3-gestures.css";
import "./m3-sheets.css";
import "./m3-community.css";
import "./m3-dms.css";
import "./m3-status.css";
import "./auth-page.css";
import "./b2-invite.css";
import "./b2-ownership.css";
import "./b2-misc.css";
import {loadGifFavourites,subscribeGifFavourites,setGifFavouriteLocally,isGifFavourite} from "./gif-favourites.js";
const incomingColourTheme=new URLSearchParams(location.search).get("theme");if(THEMES_ENABLED&&incomingColourTheme&&incomingColourTheme.length<=3000)sessionStorage.setItem("mooted:pending-theme",incomingColourTheme);
const incomingGift=location.pathname.match(/^\/gift\/((?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24}))$/)?.[1]||new URLSearchParams(location.search).get("gift");if(incomingGift)sessionStorage.setItem("mooted:pending-gift",incomingGift);
import {ProfileLocalTime,ProfileTimeEditor} from "./profile-local-time.jsx";
import {SubscriptionSettings} from "./subscription-settings.jsx";
import {GiftInventory} from "./gift-inventory.jsx";
import {
  pageData as editablePageData,
  legalPages as editableLegalPages,
} from "./page-content/index.js";

const visitorDownload=downloadPlatform(typeof navigator==='undefined'?{}:navigator);
const platformName =
    typeof navigator === "undefined"
      ? ""
      : navigator.userAgentData?.platform || navigator.platform || "",
  usesAppleShortcuts = /mac|iphone|ipad|ipod/i.test(platformName),
  shortcutLabel = (...keys) => {
    const labels = keys.map((key) =>
      usesAppleShortcuts && key === "Shift" ? "⇧" : key,
    );
    labels.unshift(usesAppleShortcuts ? "⌘" : "Ctrl");
    return labels.join(usesAppleShortcuts ? " " : " + ");
  };
const formatSlowmodeDuration = (seconds) => {
  const value = Math.max(0, Number(seconds) || 0);
  if (value >= 3600) return `${Math.ceil(value / 3600)}h`;
  if (value >= 60) return `${Math.ceil(value / 60)}m`;
  return `${value}s`;
};
if (typeof window !== "undefined" && !window.__mootedRateLimitFetch) {
  window.__mootedRateLimitFetch = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const response = await nativeFetch(...args);
    const retryAfter = Number(response.headers.get("X-Mooted-Message-Rate-Limit"));
    if (retryAfter > 0)
      window.dispatchEvent(
        new CustomEvent("mooted-message-rate-limit", { detail: retryAfter }),
      );
    return response;
  };
}
import {
  DirectMessagesSidebar,
  CreateDirectMessageModal,
  DirectMessageView as DirectMessageViewBase,
} from "./dm.jsx";
import LinkPreviews from "./link-preview.jsx";
import {MessageComponents,EphemeralMessage,InteractionModalHost,ThinkingIndicator,UsedCommand,useEphemeralMessages,withEphemeral,INTERACTION_EVENT,INTERACTION_EVENT_TYPES} from "./bot-interactions.jsx";
import {visibleMessageText,knownGifHost} from "./gif-message.js";
import {safeHex} from "./safe-colour.js";
import {boundedCache,requestPool,acknowledgedMessage,reconcileDmConversations,createRefreshQueue} from "./chat-loading.js";
import ExternalLinkGuard,{openExternalLink} from "./external-link-guard.jsx";
import OwnerCrown from "./owner-crown.jsx";
import MessageMarkdown from "./message-markdown.jsx";
import AttachmentDraft from "./attachment-draft.jsx";
import {prefersReducedMotion,setAccessibilityModes} from "./motion-preference.js";
import "./friends-refresh.css";
import "./discovery-header.css";
import {AvatarDecoration,Nameplate,ProfileEffect,ProfileFrame,DecorationSettings,avatarDecorationClass,nameplateClass,frameClass} from "./decorations.jsx";
import {normaliseDecorations} from "./decorations.js";
import "./bugs2-themes.css";
import "./bugs2-tooltips.css";
import "./bugs2-profile.css";
import "./bugs2-mobile.css";
import "./settings-panel-layout.css";
import "./popup-fades.css";
import "./server-search-layout.css";
import "./mobile-voice-overhaul.css";
import "./profile-card-refresh.css";
import "./mini-profile.css";
import "./roomy-layout.css";
import "./channel-list-roomy.css";
import "./discovery-roomy.css";
import "./chat-type.css";
import "./voice-bar.css";
import "./dm-refresh.css";
import "./phone-layout.css";
import "./phone-friends.css";
import "./phone-discovery.css";
import "./phone-forums.css";
import "./reply-bar.css";
import {PhoneServerSettingsMenu} from './phone-server-settings.jsx';
import {AccountMicIcon,AccountSpeakerIcon,AccountSettingsIcon,AccountTooltip,AccountStatusRoll} from "./account-bar.jsx";
import "./settings-flat.css";
import "./badges-right.css";
import "./badge-sizes.css";
import './phone-motion.css';
import './light-surfaces.css';
import './light-fixes.css';
import "./a11y-modes.css"; // Settings › Accessibility modes; keep this the LAST stylesheet import so it wins over every layer

const pageData = editablePageData;
const legalPages = editableLegalPages;
const standardEmojiCategories = [
  { category: "smileys_people", name: "People" },
  { category: "animals_nature", name: "Nature" },
  { category: "food_drink", name: "Food & drink" },
  { category: "activities", name: "Activities" },
  { category: "travel_places", name: "Travel" },
  { category: "objects", name: "Objects" },
  { category: "symbols", name: "Symbols" },
  { category: "flags", name: "Flags" },
];

const Avatar = ({ name, color }) => (
  <span className="avatar" style={{ background: color }}>
    {name[0]}
  </span>
);
const Logo = ({ large = false }) => (
  <span className={`mark ${large ? "large" : ""}`}>
    <img src="/mooted-icon-original.png" alt="" />
  </span>
);
// Screen shares: keep resolution (text stays readable) and give the encoder enough bitrate to avoid stalls.
// Screen share presets: resolution and frame rate are chosen separately and can change while sharing.
const SCREEN_SIZES = { 720: [1280, 720], 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] };
const SCREEN_BITRATES = { 720: { 30: 2.5, 60: 4, 120: 6 }, 1080: { 30: 4.5, 60: 7, 120: 10 }, 1440: { 30: 8, 60: 12, 120: 16 }, 2160: { 30: 14, 60: 20, 120: 25 } };
const screenQualityKey = (value) => { const key = String(value || "1080").replace(/p$/i, "").replace(/^4k$/i, "2160"); return SCREEN_SIZES[key] ? key : "1080"; };
const screenFrameRate = (value) => { const fps = Number(String(value || "30").replace(/fps$/i, "")); return [30, 60, 120].includes(fps) ? fps : 30; };
const screenConstraints = (quality, fps) => { const [width, height] = SCREEN_SIZES[screenQualityKey(quality)]; return { width: { ideal: width, max: width }, height: { ideal: height, max: height }, frameRate: { ideal: fps, max: fps } }; };
const tuneScreenSender = (sender, quality = "1080", fps = 30) => {
  try {
    const parameters = sender.getParameters();
    const bitrate = Math.round((SCREEN_BITRATES[screenQualityKey(quality)]?.[fps] || 4.5) * 1_000_000);
    parameters.degradationPreference = fps >= 60 ? "balanced" : "maintain-resolution";
    if (parameters.encodings?.length) parameters.encodings = parameters.encodings.map((encoding) => ({ ...encoding, maxBitrate: bitrate, maxFramerate: fps }));
    sender.setParameters(parameters).catch(() => {});
  } catch {}
};
// decorationLive: the avatar decoration animates all the time (profile cards); elsewhere it moves on hover.
const UserAvatar = ({ user, className = "app-avatar", presence = false, typing = false, playAnimation = false, decorationLive = false, ...props }) => (
  <div className={className + avatarDecorationClass(user)} {...props}>
    {user.avatarUrl ? (
      <AvatarImage src={user.avatarUrl} alt="" playAnimation={playAnimation} />
    ) : (
      (user.displayName || user.username || "?")[0].toUpperCase()
    )}
    {user.decorations?.avatar && <AvatarDecoration id={user.decorations.avatar} live={decorationLive} />}
    {presence && user.online !== false && user.botVerified !== 2 && (
      <i className={`${typing ? "status-typing " : ""}status-${user.status || "online"}${typing ? "" : mobileBadgeClass(user)}`}>
        {typing && <><span/><span/><span/></>}
      </i>
    )}
  </div>
);


function FullProfileModal({profile,onClose,onCommunityChanged}){
  const wide=useWideProfile();
  const {member:baseMember,community:openedIn,roles=[],allRoles=[],permissions:communityPermissions=null}=profile||{};
  // Somebody who isn't in the server (any more) has no join date or roles there.
  const community=baseMember?.joinedAt?openedIn:null;
  const canManageRoles=Boolean(community&&(community.owner||communityPermissions?.manageRoles||communityPermissions?.administrator));
  // Profiles opened from lightweight lists (friends, requests, mutual friends) lack banner, about me, member since, etc.
  const [fetchedProfile,setFetchedProfile]=React.useState(null);
  React.useEffect(()=>{setFetchedProfile(null);const id=baseMember?.id;if(id==null||baseMember?.deleted)return;let active=true;fetch(`/api/users/${encodeURIComponent(id)}/profile`).then(response=>response.ok?response.json():null).then(data=>{if(!active)return;if(data?.user)setFetchedProfile(data.user);else if(!baseMember.settings)setFetchedProfile({id,profileLimited:true,stranger:true})}).catch(()=>{});return()=>{active=false}},[baseMember?.id,baseMember?.profileLimited]);
  const member=React.useMemo(()=>{if(!baseMember||!fetchedProfile||String(fetchedProfile.id)!==String(baseMember.id))return baseMember;const known=Object.fromEntries(Object.entries(baseMember).filter(([,value])=>value!==undefined&&value!==null&&value!==''));return {...fetchedProfile,...known,settings:{...(fetchedProfile.settings||{}),...(baseMember.settings||{})}}},[baseMember,fetchedProfile]);
  const [chosenTab,setTab]=React.useState(profile?.initialTab||null),[moreOpen,setMoreOpen]=React.useState(false)
  // Clicking anywhere else, or Escape, closes the menu. The "Block?" window opens from it, so clicks in there don't count.
  React.useEffect(()=>{
    if(!moreOpen)return;
    const away=event=>{if(!event.target.closest?.('.full-profile-more,.full-profile-more-toggle,.profile-block-shade'))setMoreOpen(false)};
    const escape=event=>{if(event.key!=='Escape'||document.querySelector('.profile-block-shade'))return;event.stopPropagation();setMoreOpen(false)};
    document.addEventListener('pointerdown',away);document.addEventListener('keydown',escape,true);
    return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',escape,true)};
  },[moreOpen]);
  const {friendsSince,friendState,friendRequest,addFriend,cancelFriendRequest,removeFriend}=useFriendship(member),[removing,setRemoving]=React.useState(null);
  const mutualFriends=useMutualFriends(member?.id,Boolean(member&&!member.self&&!member.bot));
  const mutualServers=useMutualServers(member?.id,Boolean(member&&!member.self&&member.botVerified!==2));
  const profileWidgets=useProfileWidgets(member);
  React.useEffect(()=>{const close=event=>event.key==='Escape'&&onClose();window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[onClose])
  React.useEffect(()=>{setTab(member?.self?null:profile?.initialTab||null)},[member?.id,member?.self,profile?.initialTab])
  if(!member)return null
  const presenceStatus=member.online===false||member.status==='invisible'?'offline':member.status||'online',accent=profileThemeStyle(member.settings?.profileTheme)['--profile-accent']||safeHex(member.accentColor||member.settings?.accentColor,'#625bea'),date=value=>value?localDate(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Unknown'
  if(member.webhook)return <WebhookFullProfile member={member} onClose={onClose} Avatar={UserAvatar}/>;
  if(member.deleted)return <div className="full-profile-shade" onMouseDown={event=>event.target===event.currentTarget&&onClose()}>
    <section className="full-profile-modal deleted-full-profile" aria-label="Deleted User profile" style={{'--profile-accent':DELETED_USER_ACCENT}}>
      <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button><div className="full-profile-banner" style={{background:DELETED_USER_ACCENT}}/>
      <div className="full-profile-head"><div className="full-profile-avatar-wrap"><UserAvatar user={{displayName:'Deleted User',avatarUrl:DELETED_USER_AVATAR}} className="full-profile-avatar" playAnimation/></div></div>
      <div className="full-profile-identity"><h1 className="profile-display-name">Deleted User</h1><span>Deleted User#0000</span></div>
      <main><DeletedProfileNotice/><section className="full-profile-mooted-since"><b>Mooted member since</b><p>{date(DELETED_USER_CREATED_AT)}</p></section></main>
    </section>
  </div>;
  // Shared by both layouts: two columns on a computer, one column on phones and small windows.
  const banner=<HoverBackground className="full-profile-banner" src={member.bannerUrl} playAnimation style={url=>({background:url?`url(${url}) center/cover`:accent})}/>;
  const avatar=<div className="full-profile-avatar-wrap"><UserAvatar user={member} className="full-profile-avatar" decorationLive playAnimation/><ProfileStatusBubble user={member} text={member.customStatus}/><span className={`full-profile-avatar-shade${member.avatarUrl?' has-image':''}`}>View avatar</span><span className={`full-profile-presence ${presenceStatus}${mobileBadgeClass(member,presenceStatus)}`} role="img" aria-label={presenceStatus==='dnd'?'Do Not Disturb':presenceStatus==='idle'?'Idle':presenceStatus==='offline'?'Offline':'Online'}/></div>;
  const actions=<div className="full-profile-actions">{member.self?<button className="full-profile-edit" onClick={()=>{openProfileEditorFromSheet(onClose)}}><Pencil/>Edit profile</button>:<><button className="primary full-profile-message" onClick={()=>{window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}));onClose()}}><MessageCircle/>Message</button>{!member.bot&&<button className={`full-profile-add-friend ${friendState}`} title={friendState==='friends'?'Remove friend':friendState==='pending'?(friendRequest?.direction==='incoming'?'Decline friend request':'Cancel friend request'):'Add friend'} aria-label={friendState==='friends'?'Remove friend':undefined} disabled={!['none','pending','friends'].includes(friendState)||friendState==='pending'&&!friendRequest?.id} onClick={friendState==='friends'?()=>setRemoving({}):friendState==='pending'?cancelFriendRequest:addFriend}>{friendState==='friends'?<Users/>:['pending','sending','cancelling'].includes(friendState)?<Clock3/>:<UserPlus/>}</button>}{removing&&<ProfileConfirmation title={`Remove ${member.displayName} as a friend?`} description="You can send them a friend request again later." confirmLabel="Remove friend" busy={removing.busy} error={removing.error||''} onCancel={()=>setRemoving(null)} onConfirm={async()=>{setRemoving({busy:true});try{await removeFriend();setRemoving(null)}catch(error){setRemoving({error:error.message})}}}/>}</>}<button className="full-profile-more-toggle" title="More options" aria-expanded={moreOpen} onClick={()=>setMoreOpen(value=>!value)}><MoreHorizontal/></button>{moreOpen&&<div className="full-profile-more"><button onClick={()=>{navigator.clipboard?.writeText(member.username);setMoreOpen(false)}}><Copy/>Copy username</button>{developerMode()&&<button onClick={()=>{navigator.clipboard?.writeText(String(member.publicId||member.id));setMoreOpen(false)}}><Snowflake/>Copy user ID</button>}{!member.self&&member.botVerified!==2&&<button type="button" className="full-profile-report-menu" onClick={()=>{setMoreOpen(false);window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{reportedUserId:member.id,targetName:member.displayName,title:"Report profile"}}))}}><Flag/>Report profile</button>}{!member.self&&<ProfileBlock member={member}/>}</div>}</div>;
  const identity=<div className="full-profile-identity"><h1 className="profile-display-name"><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}<ProfileBadges user={member}/></h1><span>{member.username}{member.pronouns&&` · ${member.pronouns}`}</span></div>;
  const about=member.settings?.aboutMe?.trim()&&<section aria-label="About me"><MessageMarkdown text={String(member.settings.aboutMe||"").trim()}/></section>;
  const since=<>{community?<section><b>Member since</b><div className="full-profile-dates"><span><ProfileSinceIcon className="mooted-member-icon" label="Mooted"><img src="/mooted-profile-logo.png" alt="Mooted"/></ProfileSinceIcon>{date(member.createdAt)}</span><span><ProfileSinceIcon className="community-member-icon" label={community.name}>{community.iconUrl?<img src={community.iconUrl} alt={community.name}/>:community.name?.slice(0,2).toUpperCase()}</ProfileSinceIcon>{date(member.joinedAt)}</span></div></section>:member.createdAt&&<section className="full-profile-mooted-since"><b>Mooted member since</b><p>{date(member.createdAt)}</p></section>}{friendsSince&&<section className="full-profile-mooted-since"><b>Friends since</b><p>{date(friendsSince)}</p></section>}<BotCreator member={member}/></>;
  const connections=<ProfileGitHubConnection connection={member.githubConnection} website={member.websiteConnection} twitch={member.twitchConnection}/>;
  const openFriend=friend=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:friend}}));
  // The owner's own order; the first tab opens unless something asked for another one.
  const tabs=normaliseProfileTabs(member.settings?.profileTabs).filter(id=>id==='overview'||(id==='communities'?!member.self:id==='friends'?!member.self&&!member.bot:!member.bot&&member.botVerified!==2)),tab=tabs.includes(chosenTab)?chosenTab:tabs[0];
  const mutualTab=tab==='blog'?<ProfileBlog member={member} Avatar={UserAvatar}/>:tab==='activity'?<RecentGames member={member} visible={canShowStatus(member)}/>:tab==='communities'?<MutualServersScreen userId={member.id} onNavigate={onClose} state={mutualServers}/>:<MutualFriendsScreen state={mutualFriends} onOpen={openFriend}/>;
  if(wide&&member.botVerified!==2)return <div className="full-profile-shade" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><section className={"full-profile-modal fpb"+frameClass(member)} aria-label={`${member.displayName}'s profile`} style={{'--profile-accent':accent,...profileThemeStyle(member.settings?.profileTheme)}}><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/>
    <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button>
    <div className="fpb-side">{banner}
      <div className="full-profile-head">{avatar}</div>
      <div className="full-profile-identity"><h1 className="profile-display-name"><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}</h1><span>{member.username}{member.pronouns&&` • ${member.pronouns}`}</span><ProfileBadges user={member} className="fpb-badge-row"/></div>
      {actions}
      <ProfileLimitedNotice member={member}/>
      <div className="fpb-about">{about}<ProfileLocalTime user={member}/>{since}{community&&(roles.length>0||canManageRoles)?<section className="fpb-roles"><header><b>Roles</b>{canManageRoles&&<span className="full-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/></span>}</header>{canManageRoles?<ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/>:<div className="full-profile-roles">{roles.length?roles.map(role=><span key={role.id} data-role-id={role.id} data-role-name={role.name}><i style={{background:role.color}}/>{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>}</section>:null}{connections}</div>
    </div>
    <div className="fpb-main">
      <nav className="fpb-tabs" aria-label="Profile">{tabs.map(id=>[id,{overview:'Board',activity:'Activity',blog:'Blog',friends:mutualFriends.loading?'Mutual friends':mutualFriends.friends.length?`${mutualFriends.friends.length} Mutual ${mutualFriends.friends.length===1?'friend':'friends'}`:'No mutual friends',communities:mutualServers.loading?'Mutual servers':mutualServers.servers.length?`${mutualServers.servers.length} Mutual ${mutualServers.servers.length===1?'server':'servers'}`:'No mutual servers'}[id]]).map(([id,label])=><button type="button" key={id} className={tab===id?'active':''} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}>{label}</button>)}</nav>
      <div className="fpb-panel" key={tab}>{tab==='overview'?<ProfileBoard member={member} showActivity={canShowStatus(member)} activity={<ActivityCard userId={member.id} visible={canShowStatus(member)}/>} widgets={profileWidgets}/>:mutualTab}</div>
    </div>
  </section></div>
  return <div className="full-profile-shade" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><section className={"full-profile-modal"+(member.botVerified===2?" official-full-profile":"")+frameClass(member)} style={{'--profile-accent':accent,...profileThemeStyle(member.settings?.profileTheme)}}><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/>
    <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button>{banner}
    <div className="full-profile-head">{avatar}{actions}</div>
    <ProfileLimitedNotice member={member}/>
    {identity}
    <nav>{tabs.map(id=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{id==='overview'?'Overview':id==='activity'?'Activity':id==='blog'?'Blog':id==='friends'?`Mutual friends${mutualFriends.loading?'':` (${mutualFriends.friends.length})`}`:`Mutual servers${mutualServers.loading?'':` (${mutualServers.servers.length})`}`}</button>)}</nav>
    <main>{tab==='overview'?<><ActivityCard userId={member.id} visible={canShowStatus(member)}/>{about}<ProfileLocalTime user={member}/>{since}{community&&<section><div className="community-profile-role-heading"><b>Roles</b>{canManageRoles&&<span className="full-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/></span>}</div>{canManageRoles?<ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/>:<div className="full-profile-roles">{roles.length?roles.map(role=><span key={role.id} data-role-id={role.id} data-role-name={role.name}><i style={{background:role.color}}/>{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>}</section>}<ProfileWidgets member={member} state={profileWidgets}/>{connections}</>:mutualTab}</main>
  </section></div>
}
const RulesChannelIcon = () => (
  <svg className="rules-channel-icon" viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <mask id="rules-channel-cutout">
        <rect width="24" height="24" fill="white" />
        <path
          d="m7.1 9.1 2.15 2.15 4.15-4.3"
          fill="none"
          stroke="black"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
    </defs>
    <rect
      x="3"
      y="2.5"
      width="14"
      height="14"
      rx="2.4"
      fill="currentColor"
      mask="url(#rules-channel-cutout)"
    />
    <path
      d="M19.5 6.5v12.75H6.75"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const fullImageUrl = (src) => new URL(src, window.location.origin).href;
const copyImageUrl = (src) => navigator.clipboard?.writeText(fullImageUrl(src));
const copyImage=async src=>{try{await copyImagePixels(src)}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message||'Could not copy image.',tone:'warning'}}))}};
const saveImage = async (src) => {
  // connect-src allows only this origin, so a remote image (e.g. a GIF) opens in a new tab instead.
  const response = await fetch(src).catch(() => null);
  if (!response) { window.open(src, "_blank", "noopener,noreferrer"); return; }
  if (!response.ok) return;
  const blob = await response.blob(),
    objectUrl = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = objectUrl;
  link.download =
    decodeURIComponent(
      new URL(src, window.location.origin).pathname.split("/").pop(),
    ) || "mooted-image";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};
function ImageContextMenu({ src, position, onClose }) {
  const menuRef = React.useRef(null);
  React.useEffect(() => {
    const dismiss = event => { if (!menuRef.current?.contains(event.target)) onClose(); };
    const key = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', key);
    window.addEventListener('blur', onClose);
    return () => { document.removeEventListener('pointerdown', dismiss, true); document.removeEventListener('keydown', key); window.removeEventListener('blur', onClose); };
  }, [onClose]);
  return (
    <div
      className="image-context-menu"
      ref={menuRef}
      style={position}
      onMouseDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button
        onClick={async () => {
          onClose();
          await copyImage(src);
        }}
      >
        <Copy />
        Copy image
      </button>
      <button
        onClick={async () => {
          onClose();
          await saveImage(src);
        }}
      >
        <Download />
        Save image as
      </button>
      <hr />
      <button
        onClick={async () => {
          onClose();
          await copyImageUrl(src);
        }}
      >
        <Link2 />
        Copy image URL
      </button>
    </div>
  );
}
function ImageLightbox({ src, onClose }) {
  const [zoom, setZoom] = React.useState(1),
    [menu, setMenu] = React.useState(null);
  React.useEffect(() => {
    setZoom(1);
    setMenu(null);
  }, [src]);
  React.useEffect(() => {
    // Caught first, so Escape closes only the picture and not the profile or page under it.
    const close = (event) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [onClose]);
  return createPortal(
    <div
      className="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
        setMenu(null);
      }}
    >
      <ChatMedia
        src={src}
        alt="Image preview"
        style={{ transform: `scale(${zoom})` }}
        onMouseDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenu({
            left: Math.max(8, Math.min(event.clientX, window.innerWidth - 222)),
            top: Math.max(8, Math.min(event.clientY, window.innerHeight - 154)),
          });
        }}
      />
      <div className="image-lightbox-tools">
        <button
          title="Zoom out"
          onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          title="Zoom in"
          onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
        >
          +
        </button>
        <i />
        <button title="Copy image" onClick={() => copyImage(src)}>
          <Copy />
        </button>
        <button title="Save image as" onClick={() => saveImage(src)}>
          <Download />
        </button>
        <button title="Copy image URL" onClick={() => copyImageUrl(src)}>
          <Link2 />
        </button>
      </div>
      <button className="image-lightbox-close" title="Close" onClick={onClose}>
        <X />
      </button>
      {menu && (
        <ImageContextMenu
          src={src}
          position={menu}
          onClose={() => setMenu(null)}
        />
      )}
    </div>,
    document.body,
  );
}
const emojiFromUnified = (unified) =>
  unified
    .split("-")
    .map((value) => String.fromCodePoint(Number.parseInt(value, 16)))
    .join("");
const emojiSlug = (value) =>
  String(value || "emoji")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "emoji";
const emojiCategoryMeta = {
  smileys_people: ["people", "People", "☺"],
  animals_nature: ["nature", "Nature", "❧"],
  food_drink: ["food", "Food & drink", "♨"],
  activities: ["activities", "Activities", "★"],
  travel_places: ["travel", "Travel", "◷"],
  objects: ["objects", "Objects", "◆"],
  symbols: ["symbols", "Symbols", "✦"],
  flags: ["flags", "Flags", "⚑"],
};
const usedEmojiShortcodes = new Map(),
  standardEmojiShortcodes = new Map(),
  emojiSkinVariants = new Map();
const mootedEmojiSections = Object.entries(emojiCategoryMeta).map(
  ([source, [id, name, icon]]) => [
    id,
    name,
    icon,
    (fullEmojiData.emojis[source] || []).map((item) => {
      const names = item.n || [],
        displayName = item.u.toLowerCase()==="1f525"?"fire":names[names.length - 1] || "emoji",
        base = emojiSlug(displayName),
        seen = (usedEmojiShortcodes.get(base) || 0) + 1;
      usedEmojiShortcodes.set(base, seen);
      const shortcode = seen === 1 ? base : `${base}_${seen}`,
        emoji = emojiFromUnified(item.u),
        variations = (item.v || []).map((unified) => ({
          unified,
          emoji: emojiFromUnified(unified),
        }));
      const entry = {
        emoji,
        name: displayName,
        shortcode,
        aliases: names.map(emojiSlug),
        variations,
      };
      standardEmojiShortcodes.set(shortcode, emoji);
      if (variations.length) emojiSkinVariants.set(emoji, variations);
      for (const alias of entry.aliases)
        if (!standardEmojiShortcodes.has(alias))
          standardEmojiShortcodes.set(alias, emoji);
      return entry;
    }),
  ],
);
standardEmojiShortcodes.set("smile", "🙂");
const emojiSkinTones = ["", "1f3fb", "1f3fc", "1f3fd", "1f3fe", "1f3ff"];
const applyEmojiSkinTone = (emoji, tone) => {
  if (!tone) return emoji;
  return (
    emojiSkinVariants
      .get(emoji)
      ?.find((item) => item.unified.split("-").includes(tone))?.emoji || emoji
  );
};
const savedEmojiSkinTone = () =>
  typeof window === "undefined"
    ? ""
    : localStorage.getItem("mooted-emoji-skin-tone") || "";
const replaceEmojiShortcodes = (value) =>
  String(value).replace(/:([a-z0-9_+-]+):/gi, (match, name) => {
    const emoji = standardEmojiShortcodes.get(name.toLowerCase());
    return emoji ? applyEmojiSkinTone(emoji, savedEmojiSkinTone()) : match;
  });
const encodeCustomEmojiShortcodes = (value, emojis = []) =>
  String(value).replace(/:([a-z0-9_]+):/gi, (match, name) => {
    const emoji = emojis.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );
    return emoji ? `:${emoji.communityId}_${emoji.name}:` : match;
  });
// Arrow keys move between emojis in the picker grid; Down from the search box enters the grid and Up from the top row returns to it.
function navigateEmojiGrid(event,grid){
  if(!grid||!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey)return;
  const buttons=[...grid.querySelectorAll("section > div > button")].filter(button=>button.offsetParent);
  if(!buttons.length)return;
  const focus=button=>{event.preventDefault();button.focus({preventScroll:true});button.scrollIntoView({block:"nearest"});button.dispatchEvent(new MouseEvent("mouseover",{bubbles:true}))};
  const search=event.currentTarget.querySelector(".mooted-emoji-search input");
  if(event.target===search){if(event.key==="ArrowDown")focus(buttons[0]);return}
  const index=buttons.indexOf(event.target);
  if(index<0)return;
  if(event.key==="ArrowLeft"){if(index>0)focus(buttons[index-1]);else event.preventDefault();return}
  if(event.key==="ArrowRight"){if(index<buttons.length-1)focus(buttons[index+1]);else event.preventDefault();return}
  const rect=event.target.getBoundingClientRect(),center=rect.left+rect.width/2,down=event.key==="ArrowDown";
  const rows=buttons.map(button=>({button,rect:button.getBoundingClientRect()})).filter(item=>down?item.rect.top>=rect.bottom-2:item.rect.bottom<=rect.top+2);
  if(!rows.length){event.preventDefault();if(!down)search?.focus();return}
  const rowTop=down?Math.min(...rows.map(item=>item.rect.top)):Math.max(...rows.map(item=>item.rect.top));
  const row=rows.filter(item=>Math.abs(item.rect.top-rowTop)<4);
  const target=row.reduce((best,item)=>Math.abs(item.rect.left+item.rect.width/2-center)<Math.abs(best.rect.left+best.rect.width/2-center)?item:best);
  focus(target.button);
}
function ServerEmojiPicker({
  groups = [],
  onPick,
  onClose,
  className = "",
  communityId = null,
  communityIcon = "",
  initialTab = "emoji",
  emojiOnly = false,
  stickers = false,
  channelId = null,
  onTabChange,
}) {
  const startTab = initialTab === "gifs" || (stickers && initialTab === "stickers") ? initialTab : "emoji";
  const [query, setQuery] = React.useState(""),
    [tab, setTab] = React.useState(startTab),
    [preview, setPreview] = React.useState({
      emoji: "😊",
      name: "What's Your Mood?",
    }),
    [activeCategory, setActiveCategory] = React.useState(null),
    [collapsedServers, setCollapsedServers] = React.useState(() => new Set()),
    [collapsedSections, setCollapsedSections] = React.useState(() => new Set()),
    [skinTone, setSkinTone] = React.useState(savedEmojiSkinTone),
    [skinMenu, setSkinMenu] = React.useState(false),
    [previewHand] = React.useState(randomPreviewHand);
  const scrollRef = React.useRef(null),
    sections = React.useRef({}),
    jumpedTo = React.useRef(null);
  // The composer buttons switch the open picker's tab without remounting it.
  React.useEffect(() => { setTab(startTab); }, [startTab]);
  const selectTab = (next) => { setTab(next); onTabChange?.(next); };
  const [favourites,toggleFavourite]=useEmojiFavourites();
  const frequent=useFrequentEmojis();
  const [emojiMenu,setEmojiMenu]=React.useState(null);
  // Escape closes the small menus first, then the picker, and nothing behind it.
  const escapePicker=React.useRef(null);escapePicker.current=emojiMenu||!skinMenu&&!onClose?null:()=>skinMenu?setSkinMenu(false):onClose();
  React.useEffect(()=>{const escape=event=>{if(event.key!=='Escape'||event.isComposing||event.defaultPrevented||!escapePicker.current)return;event.preventDefault();event.stopPropagation();escapePicker.current()};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true)},[]);
  const openEmojiMenu=(event,item)=>{event.preventDefault();event.stopPropagation();setEmojiMenu({item,x:event.clientX,y:event.clientY})};
  const closeEmojiMenu=()=>{setEmojiMenu(null);requestAnimationFrame(()=>scrollRef.current?.closest('.mooted-emoji-picker')?.querySelector('input')?.focus({preventScroll:true}))};
  const customEmojis=groups.flatMap(group=>group.emojis.map(emoji=>({...emoji,communityId:emoji.communityId??group.communityId})));
  const resolveListed=item=>item.kind==='custom'?({...item,custom:customEmojis.find(emoji=>String(emoji.id)===item.key.slice(7))}):item;
  const visibleFavourites=favourites.map(resolveListed).filter(item=>item.kind!=='custom'||item.custom);
  const search = query.trim().toLowerCase();
  const visibleFrequent=search?[]:frequent.map(resolveListed).filter(item=>item.kind!=='custom'||item.custom);
  const filtered = mootedEmojiSections.map((section) => ({
    ...{ id: section[0], name: section[1], icon: section[2] },
    emojis: section[3].filter(
      (item) =>
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.shortcode.includes(search) ||
        item.aliases.some((alias) => alias.includes(search)),
    ),
  }));
  // While searching, community emoji groups with no matches are left out entirely (no empty headers).
  const searchedGroups=groups.map(group=>({...group,emojis:group.emojis.filter(emoji=>!search||emoji.name.toLowerCase().includes(search))})).filter(group=>!search||group.emojis.length>0);
  const railIds=[...(visibleFrequent.length?["recent"]:[]),...(visibleFavourites.length?["favourites"]:[]),...searchedGroups.map(group=>`custom-${group.communityId}`),...filtered.map(section=>section.id)];
  const currentCategory=railIds.includes(activeCategory)?activeCategory:railIds[0];
  const choose = (emoji, name) => {
    rememberPickedEmoji({kind:"unicode",key:"unicode:"+emoji,token:emoji,name:String(name||"").replace(/^:|:$/g,"")});
    onPick(emoji);
    setPreview({ emoji, name });
  };
  const chooseCustom = (emoji) => {
    const label = `:${emoji.name}:`, token = `:${emoji.communityId}_${emoji.name}:`;
    rememberPickedEmoji({kind:"custom",key:"custom:"+emoji.id,token,name:emoji.name});
    onPick(token, { text: label });
    setPreview({ emoji: <img src={emoji.imageUrl} alt="" />, name: label });
  };
  const chooseSkinTone = (tone) => {
    setSkinTone(tone);
    localStorage.setItem("mooted-emoji-skin-tone", tone);
    setSkinMenu(false);
  };
  const toggleSection = (id) =>
    setCollapsedSections((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleServer = (id) =>
    setCollapsedServers((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const expand = (setter, id) => setter((current) => { if (!current.has(id)) return current; const next = new Set(current); next.delete(id); return next; });
  const scrollTo = (id) => {
    setTab("emoji");
    setActiveCategory(id);
    jumpedTo.current = Date.now();
    if (id.startsWith("custom-")) expand(setCollapsedServers, Number(id.slice(7)) || id.slice(7));
    else expand(setCollapsedSections, id);
    sections.current[id]?.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  };
  // Highlight the rail icon of the section at the top of the list while scrolling.
  const trackScroll = () => {
    const main = scrollRef.current;
    if (!main) return;
    // Don't let the jump from a rail click re-pick a neighbouring section (e.g. a short one at the end).
    if (Date.now() - (jumpedTo.current || 0) < 120) return;
    const top = main.getBoundingClientRect().top + 12;
    let id = null;
    for (const node of main.querySelectorAll(":scope>section[data-section]")) {
      if (node.getBoundingClientRect().top <= top) id = node.dataset.section;
      else break;
    }
    if (id && id !== activeCategory) setActiveCategory(id);
  };
  const sectionHeading = (id, label, icon, collapsed, onToggle) => (
    <h3>
      <button type="button" aria-expanded={!collapsed} onClick={onToggle}>
        {icon}
        <span>{label}</span>
        <ChevronDown className={collapsed ? "collapsed" : ""} />
      </button>
    </h3>
  );
  const listedButton = (item) => (
    <button type="button" key={item.key} title={item.name} aria-label={item.name} onContextMenu={event=>openEmojiMenu(event,item)} onClick={()=>item.kind==='custom'?chooseCustom(item.custom):choose(item.token,item.name)} onMouseEnter={()=>setPreview({emoji:item.kind==='custom'?<img src={item.custom.imageUrl} alt=""/>:item.token,name:item.kind==='custom'?`:${item.custom.name}:`:`:${String(item.name||"").replace(/^:|:$/g,"")}:`})}>{item.kind==='custom'?<img src={item.custom.imageUrl} alt={item.name}/>:<Twemoji>{item.token}</Twemoji>}</button>
  );
  const groupIcon = (group) => {
    const src = group.communityIcon || (group.communityId === communityId && communityIcon);
    return src ? <img src={src} alt="" /> : <span>{group.communityName.slice(0, 2).toUpperCase()}</span>;
  };
  return (
    <MobileAppSheet title={stickers?"Emojis, GIFs and stickers":"Emojis and GIFs"} kind="emoji" onClose={onClose}><div
      className={`mooted-emoji-picker ${className}`}
      data-picker-tab={tab}
      onKeyDown={event=>{if(tab==="emoji")navigateEmojiGrid(event,scrollRef.current)}}
      onMouseDown={(event) => {
        if (skinMenu && !event.target.closest(".mooted-skin-tone"))
          setSkinMenu(false);
      }}
    >
      <header role="tablist">
        {!emojiOnly && <button
          type="button"
          role="tab"
          aria-selected={tab === "gifs"}
          className={tab === "gifs" ? "active" : ""}
          onClick={() => selectTab("gifs")}
        >
          GIFs
        </button>}
        {stickers && <button
          type="button"
          role="tab"
          aria-selected={tab === "stickers"}
          className={tab === "stickers" ? "active" : ""}
          onClick={() => selectTab("stickers")}
        >
          Stickers
        </button>}
        <button
          type="button"
          role="tab"
          aria-selected={tab === "emoji"}
          className={tab === "emoji" ? "active" : ""}
          onClick={() => selectTab("emoji")}
        >
          Emojis
        </button>
      </header>
      {tab === "emoji" ? (
        <>
          <div className="mooted-emoji-search">
            <label>
              <Search />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoFocus={!window.matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches}
                placeholder="Find the emoji of your dreams"
              />
            </label>
            <div className="mooted-skin-tone">
              <button
                type="button"
                aria-label="Choose emoji skin tone"
                title="Choose emoji skin tone"
                aria-expanded={skinMenu}
                onClick={() => setSkinMenu((value) => !value)}
              >
                <Twemoji>{applyEmojiSkinTone(previewHand, skinTone)}</Twemoji>
              </button>
              {skinMenu && (
                <div>
                  {emojiSkinTones.map((tone) => (
                    <button
                      type="button"
                      className={tone === skinTone ? "active" : ""}
                      aria-label={
                        tone ? "Choose skin tone" : "Use default skin tone"
                      }
                      key={tone || "default"}
                      onClick={() => chooseSkinTone(tone)}
                    >
                      <Twemoji>{applyEmojiSkinTone(previewHand, tone)}</Twemoji>
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>

          <div className="mooted-emoji-browser">
            <nav aria-label="Emoji categories">
              {visibleFrequent.length>0&&<button type="button" title="Frequently used" aria-label="Frequently used" className={currentCategory==='recent'?'active':''} onClick={()=>scrollTo('recent')}><EmojiSectionIcon id="recent"/></button>}
              {visibleFavourites.length>0&&<button type="button" title="Favourites" aria-label="Favourite emojis" className={currentCategory==='favourites'?'active':''} onClick={()=>scrollTo('favourites')}><EmojiSectionIcon id="favourites"/></button>}
              {searchedGroups.map((group) => (
                <button
                  type="button"
                  className={`emoji-rail-community${currentCategory === `custom-${group.communityId}` ? " active" : ""}`}
                  key={group.communityId}
                  title={group.communityName}
                  aria-label={group.communityName}
                  onClick={() => scrollTo(`custom-${group.communityId}`)}
                >
                  {groupIcon(group)}
                </button>
              ))}
              {filtered.map((section) => (
                <button
                  type="button"
                  className={currentCategory === section.id ? "active" : ""}
                  key={section.id}
                  title={section.name}
                  aria-label={section.name}
                  onClick={() => scrollTo(section.id)}
                >
                  <EmojiSectionIcon id={section.id} />
                </button>
              ))}
            </nav>
            <main ref={scrollRef} onScroll={trackScroll}>
              {visibleFrequent.length>0&&<section data-section="recent" ref={element=>{sections.current.recent=element}} className="mooted-emoji-frequent">{sectionHeading("recent","Frequently used",<EmojiSectionIcon id="recent"/>,collapsedSections.has("recent"),()=>toggleSection("recent"))}{!collapsedSections.has("recent")&&<div role="group" aria-label="Frequently used emojis">{visibleFrequent.map(listedButton)}</div>}</section>}
              {visibleFavourites.length>0&&<section data-section="favourites" ref={element=>{sections.current.favourites=element}} className="mooted-emoji-favourites">{sectionHeading("favourites","Favourites",<EmojiSectionIcon id="favourites"/>,collapsedSections.has("favourites"),()=>toggleSection("favourites"))}{!collapsedSections.has("favourites")&&<div className="emoji-favourites-grid" role="group" aria-label="Favourite emojis">{visibleFavourites.map(listedButton)}</div>}</section>}
              {searchedGroups.map((group) => (
                <section
                  key={group.communityId}
                  data-section={`custom-${group.communityId}`}
                  ref={(node) =>
                    (sections.current[`custom-${group.communityId}`] = node)
                  }
                >
                  {sectionHeading(`custom-${group.communityId}`, group.communityName, <i className="emoji-section-community">{groupIcon(group)}</i>, collapsedServers.has(group.communityId), () => toggleServer(group.communityId))}
                  {!collapsedServers.has(group.communityId) && (
                    <div>
                      {group.emojis
                        .map((emoji) => (
                          <button
                            type="button"
                            key={emoji.id}
                            title={`:${emoji.name}: · Right-click to favourite`}
                            onContextMenu={event=>openEmojiMenu(event,{kind:"custom",key:"custom:"+emoji.id,token:`:${emoji.communityId??group.communityId}_${emoji.name}:`,name:emoji.name})}
                            onMouseEnter={() =>
                              setPreview({
                                emoji: <img src={emoji.imageUrl} alt="" />,
                                name: `:${emoji.name}:`,
                              })
                            }
                            onClick={() => chooseCustom({...emoji,communityId:emoji.communityId??group.communityId})}
                          >
                            <img src={emoji.imageUrl} alt={`:${emoji.name}:`} />
                          </button>
                        ))}
                    </div>
                  )}
                </section>
              ))}
              {filtered.map(
                (section) =>
                  section.emojis.length > 0 && (
                    <section
                      key={section.id}
                      data-section={section.id}
                      ref={(node) => (sections.current[section.id] = node)}
                    >
                      {sectionHeading(section.id, section.name, <EmojiSectionIcon id={section.id} />, collapsedSections.has(section.id), () => toggleSection(section.id))}
                      {!collapsedSections.has(section.id) && (
                        <div>
                          {section.emojis.map((item, index) => (
                            <button
                              type="button"
                              key={`${section.id}-${index}`}
                              title={`:${item.shortcode}: · Right-click to favourite`}
                              onContextMenu={event=>{const token=applyEmojiSkinTone(item.emoji,skinTone);openEmojiMenu(event,{kind:"unicode",key:"unicode:"+token,token,name:item.shortcode})}}
                              onMouseEnter={() =>
                                setPreview({
                                  emoji: applyEmojiSkinTone(
                                    item.emoji,
                                    skinTone,
                                  ),
                                  name: `:${item.shortcode}:`,
                                })
                              }
                              onClick={() =>
                                choose(
                                  applyEmojiSkinTone(item.emoji, skinTone),
                                  `:${item.shortcode}:`,
                                )
                              }
                            >
                              {<Twemoji>{applyEmojiSkinTone(item.emoji, skinTone)}</Twemoji>}
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  ),
              )}
            </main>
          </div>
          {emojiMenu&&<EmojiFavouriteMenu menu={emojiMenu} favourite={favourites.some(item=>item.key===emojiMenu.item.key)} onClose={closeEmojiMenu} onToggle={event=>{toggleFavourite(event,emojiMenu.item);closeEmojiMenu()}}/>}
          <footer>
            <strong>{typeof preview.emoji==='string'?<Twemoji>{preview.emoji}</Twemoji>:preview.emoji}</strong>
            <span>{preview.name}</span>
          </footer>
        </>
      ) : tab === "stickers" ? (
        <StickerBrowser communityId={communityId} channelId={channelId} onPick={(sticker) => onPick("", { sticker })} />
      ) : (
        <GifBrowser onPick={(gif) => onPick("", { gif })} />
      )}
    </div></MobileAppSheet>
  );
}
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
const linkedMessage = (text) =>
  String(text)
    .split(/(https?:\/\/[^\s]+)/gi)
    .map((part, index) =>
      /^https?:\/\//i.test(part) ? (
        <a
          className="message-link"
          href={part}
          target="_blank"
          rel="noreferrer"
          key={index}
        >
          {part}
        </a>
      ) : (
        <React.Fragment key={index}>{part}</React.Fragment>
      ),
    );
const renderCommunityMessage = (text, emojis = []) => {
  const byToken = new Map(
    emojis.map((emoji) => [`:${emoji.communityId}_${emoji.name}:`, emoji]),
  );
  return String(text)
    .split(/(:\d+_[a-z0-9_]+:|https?:\/\/[^\s]+)/gi)
    .map((part, index) => {
      const custom = byToken.get(part);
      if (custom)
        return (
          <img
            className="inline-custom-emoji"
            src={custom.imageUrl}
            alt={`:${custom.name}:`}
            title={`${custom.name} · ${custom.communityName}`}
            key={index}
          />
        );
      return /^https?:\/\//i.test(part) ? (
        <a
          className="message-link"
          href={part}
          target="_blank"
          rel="noreferrer"
          key={index}
        >
          {part}
        </a>
      ) : (
        <React.Fragment key={index}>{part}</React.Fragment>
      );
    });
};
const gifFavouriteId = (url) => {
  let hash = 2166136261;
  for (const character of String(url)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `embed-${(hash >>> 0).toString(36)}`;
};
function EmbeddedGif({
  src,
  onClick,
  onContextMenu,
  className = "community-message-image",
}) {
  const [favourite, setFavourite] = React.useState(false),
    isGif = /(^|\.)klipy\.com\//i.test(src) || /\.gif(?:$|[?#])/i.test(src);
  React.useEffect(() => {
    if (!isGif) return;
    const apply=list=>setFavourite(isGifFavourite(list,src));
    const unsubscribe=subscribeGifFavourites(apply);
    loadGifFavourites().then(apply);
    return unsubscribe;
  }, [src, isGif]);
  const toggle = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const next = !favourite;
    setFavourite(next);
    setGifFavouriteLocally({ title: "Saved GIF", url: src, previewUrl: src }, next);
    const response = await fetch(
      `/api/gifs/favourites/${gifFavouriteId(src)}`,
      {
        method: next ? "PUT" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: next
          ? JSON.stringify({ title: "Saved GIF", url: src, previewUrl: src })
          : undefined,
      },
    );
    if (!response.ok) { setFavourite(!next); setGifFavouriteLocally({ title: "Saved GIF", url: src, previewUrl: src }, !next); }
  };
  return (
    <figure className={`message-gif-embed${isGif?' is-gif':''}`}>
      <ChatMedia
        className={className}
        src={src}
        alt="GIF attachment"
        onClick={onClick}
        onContextMenu={onContextMenu}
      />
      {isGif && (
        <button
          type="button"
          className={`message-gif-heart${favourite ? " favourite" : ""}`}
          title={favourite ? "Remove from favourites" : "Add to favourites"}
          onClick={toggle}
        >
          <Heart fill={favourite ? "currentColor" : "none"} />
        </button>
      )}
    </figure>
  );
}

const goTo = (href) => {
  const go = () => {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    requestAnimationFrame(() => {
      const id = href.split("#")[1];
      if (id) document.getElementById(id)?.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
  };
  if (document.startViewTransition) document.startViewTransition(go);
  else go();
};
const navigate = (event, href) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  goTo(href);
};
const SiteLink = ({ href, children, ...props }) => (
  <a href={href} onClick={(e) => navigate(e, href)} {...props}>
    {children}
  </a>
);
const pageIcons = {
  download: Download,
  map: MapIcon,
  history: History,
  help: LifeBuoy,
  rocket: Rocket,
  book: BookOpen,
  activity: Activity,
  press: Newspaper,
  heart: Heart,
  company: Building2,
  guidelines: Users,
  safety: Shield,
  security: LockKeyhole,
};
const detailIcons = [
  MessageCircle,
  ShieldCheck,
  Zap,
  Globe2,
  FileText,
  Search,
  CircleCheck,
];
const customEmojiSvg = (symbol, color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${color}"/><text x="32" y="43" text-anchor="middle" font-size="34">${symbol}</text></svg>`)}`;
const mootedCustomEmojis = [
  ["mooted_wave", "👋", "#655cf3"],
  ["mooted_love", "♥", "#e55173"],
  ["mooted_party", "★", "#8c5be8"],
  ["mooted_fire", "🔥", "#d96a42"],
  ["mooted_yes", "✓", "#26a875"],
  ["mooted_no", "×", "#d95765"],
  ["mooted_note", "♪", "#3f83cf"],
  ["mooted_spark", "✦", "#b68139"],
].map(([id, symbol, color]) => ({
  id,
  names: [id],
  imgUrl: customEmojiSvg(symbol, color),
}));
const customEmojiByName = Object.fromEntries(
  mootedCustomEmojis.map((emoji) => [`:${emoji.id}:`, emoji.imgUrl]),
);

const Feature = ({ icon, title, children }) => (
  <article className="feature">
    <div className="feature-icon">{icon}</div>
    <h3>{title}</h3>
    <p>{children}</p>
  </article>
);

const footerGroups=footerCopy.groups;

function SiteFooter({ description = footerCopy.description, homepage = false } = {}) {
  return (
    <footer className={homepage ? "mega-footer lp-wave-footer" : "mega-footer"}>
      <div className="footer-intro">
        <SiteLink className="brand" href="/">
          <img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/>
        </SiteLink>
        <p>{description}</p>
        <div className="footer-badge">
          <span className="pulse" /> {footerCopy.status}
        </div>
      </div>
      <div className="footer-groups">
        {footerGroups.map(([title, links]) => (
          <section key={title}>
            <h3>{title}</h3>
            {links.map(([label, href]) =>
              href.startsWith("/") && href !== "/status" ? (
                <SiteLink key={label} href={href}>
                  {label}
                </SiteLink>
              ) : (
                <a key={label} href={href}>
                  {label}
                </a>
              ),
            )}
          </section>
        ))}
      </div>
      <div className="footer-base">
        {homepage ? <small className="footer-made-in">© 2026 Mooted - Made In the <img src="/flags/gb.svg" alt="" width={16} height={12}/> United Kingdom</small> : <>
          <small>{footerCopy.copyright}</small>
          <span>{footerCopy.location}</span>
        </>}
      </div>
    </footer>
  );
}

const homepageFooterDescription = 'Mooted is a platform created in the United Kingdom. It has no external influence so your best interests are always at heart.';
function App() { return <LandingPage Link={SiteLink} Footer={SiteFooter} footerDescription={homepageFooterDescription} download={visitorDownload}/>; }



function PageArtwork({ data }) {
  const Icon = pageIcons[data.icon] || Sparkles;
  return (
    <div
      className={`page-art art-${data.visual || "orbit"}`}
      aria-hidden="true"
    >
      <div className="art-grid" />
      <div className="art-ring ring-a" />
      <div className="art-ring ring-b" />
      <div className="art-card card-a">
        <span />
        <span />
        <span />
      </div>
      <div className="art-card card-b">
        <span />
        <span />
      </div>
      <div className="art-icon">
        <Icon />
      </div>
      <div className="art-dot dot-a" />
      <div className="art-dot dot-b" />
    </div>
  );
}

function ContentPage({data,path}){return <PublicSection key={path} data={data} path={path} Link={SiteLink} Footer={SiteFooter}/>;}



function LegalPage({type}){
  const path='/'+type;
  return <PolicyPage data={legalPages[type]||pageData[path]} path={path} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>;
}

// Password recovery always works from an email address (never a username): request a link, or enter the code from it.
function PasswordRecoveryPage({ mode }) {
  const linked = React.useMemo(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get("token") || "", code = params.get("code") || "";
    return /^[\w-]{43}$/.test(token) && /^\d{6}$/.test(code) ? { token, code } : null;
  }, []);
  const [step, setStep] = React.useState(mode === "reset" ? (linked ? "checking" : "invalid") : "email");
  const [token, setToken] = React.useState(""), [email, setEmail] = React.useState("");
  const [busy, setBusy] = React.useState(false), [message, setMessage] = React.useState("");
  const call = async (path, body) => {
    const response = await fetch(`/api/account/recovery/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "This reset link is invalid or has expired.");
    return data;
  };
  React.useEffect(() => {
    if (!linked) return;
    history.replaceState(null, "", location.pathname);
    call("verify", linked).then(data => { setToken(data.token); setStep("password") }).catch(error => { setMessage(error.message); setStep("invalid") });
  }, [linked]);
  const submit = async event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setMessage("");
    try {
      if (step === "email") {
        const value = String(form.email || "").trim();
        if (!value.includes("@")) throw new Error("Enter the email address on your account. A username can't be used to reset a password.");
        setToken((await call("start", { email: value })).token); setEmail(value); setStep("sent");
      } else if (step === "sent") {
        setToken((await call("verify", { token, code: String(form.code || "").trim() })).token); setStep("password");
      } else if (step === "password") {
        if (form.password !== form.confirm) throw new Error("The passwords don't match.");
        await call("finish", { token, password: form.password }); setStep("done");
      }
    } catch (error) { setMessage(error.message) } finally { setBusy(false) }
  };
  const copy = {
    email: ["Forgot your password?", "Enter the email address on your account and we'll send you a link to reset your password."],
    sent: ["Check your email", `If ${email} belongs to an account, we've sent a reset link. It expires in 10 minutes. You can also enter the code from the email.`],
    checking: ["Checking your link…", "One moment."],
    password: ["Choose a new password", "Use at least 8 characters. You'll be signed out on your other devices."],
    done: ["Password changed", "Your password has been reset. You can now sign in."],
    invalid: ["Link expired", "This reset link is invalid or has expired. Request a new one."],
  }[step];
  return (
    <main className="auth-page recovery-page">
      <AuthBackdrop/>
      <SiteLink className="auth-brand" href="/"><img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></SiteLink>
      <section className="auth-card">
        <div className="auth-logo"><Logo large /></div>
        <h1>{copy[0]}</h1>
        <p>{copy[1]}</p>
        {["email", "sent", "password"].includes(step) && (
          <form onSubmit={submit} key={step}>
            {step === "email" && <AuthField label="Email address" type="email" name="email" placeholder={authCopy.you_example_com} icon={Mail} autoComplete="email" autoFocus />}
            {step === "sent" && <AuthField label="Code from the email" name="code" placeholder="XXXX-XXXX" icon={ShieldCheck} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength="12" />}
            {step === "password" && <>
              <AuthField label="New password" type="password" name="password" placeholder={authCopy["at_least_8_characters"]} icon={LockKeyhole} autoComplete="new-password" minLength="8" />
              <AuthField label="Confirm new password" type="password" name="confirm" placeholder="Repeat your new password" icon={LockKeyhole} autoComplete="new-password" minLength="8" />
            </>}
            {message && <p className="auth-message auth-error" role="alert">{message}</p>}
            <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : step === "email" ? "Send reset link" : step === "sent" ? "Continue" : "Reset password"}</button>
          </form>
        )}
        {step === "invalid" && message && <p className="auth-message auth-error" role="alert">{message}</p>}
        <p className="auth-switch">
          {step === "done" ? <SiteLink href="/login">Back to sign in</SiteLink> : step === "invalid" ? <SiteLink href="/forgot-password">Request a new link</SiteLink> : <SiteLink href="/login">Back to sign in</SiteLink>}
        </p>
      </section>
    </main>
  );
}
function AuthField({
  label,
  type = "text",
  name,
  placeholder,
  icon: Icon,
  autoComplete,
  required = true,
  ...inputProps
}) {
  const [visible, setVisible] = React.useState(false);
  const password = type === "password";
  return (
    <label className="auth-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      <div>
        <Icon size={18} />
        <input
          name={name}
          type={password && visible ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          {...inputProps}
        />
        {password && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </label>
  );
}

const discoveryCategories = [
  ["all", "All"],
  ["gaming", "Gaming"],
  ["social", "Social"],
  ["entertainment", "Entertainment"],
  ["education", "Education"],
  ["technology", "Technology"],
  ["other", "Other"],
];
const discoveryLanguages = [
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

function DiscoverySelect({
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

function DiscoverySidebar() {
 const [surface,setSurface]=useDiscoverySurface();
  return (
    <div className="discover-sidebar">
      <h2>Explore</h2>
      <nav>
        <button className={surface==='communities'?'active':''} onClick={()=>{setSurface('communities');window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}>
          <Users />
          Communities
        </button>
        <button className={surface==='apps'?'active':''} onClick={()=>{setSurface('apps');window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}>
          <Gamepad2 />
          Bots
        </button>
        {THEMES_ENABLED&&<button className={surface==='themes'?'active':''} onClick={()=>{setSurface('themes');window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}>
          <Palette />
          Themes
        </button>}
      </nav>
    </div>
  );
}

function DiscoveryView({ onOpen, loadCommunities, user, onUser, onOpenPlus }) {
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
        <DiscoveryPhoneHead surface="communities" />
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

function QuickSwitcher({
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

function MootedApp() {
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
  // Tell the server which chat is open and visible, so it can skip push notifications for it.
  const activeChatKey=settingsOpen?null:selectedCommunity&&selectedChannel&&/^\d+$/.test(String(selectedChannel))?`channel:${selectedChannel}`:!selectedCommunity&&tab==="dm"&&selectedDm?`dm:${selectedDm}`:null;
  // The DM you are looking at never shows as unread (no flash in the rail or DM list before it is marked read).
  const shownDmConversations=React.useMemo(()=>activeChatKey?.startsWith("dm:")?dmConversations.map(item=>`dm:${item.id}`===activeChatKey&&item.unreadCount?{...item,unreadCount:0}:item):dmConversations,[dmConversations,activeChatKey]);
  React.useEffect(()=>{
    const report=()=>sendRealtime({type:"active-chat",chat:document.visibilityState==="visible"&&document.hasFocus()?activeChatKey:null,visible:document.visibilityState==="visible"});
    report();
    const timer=setInterval(report,15000);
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
      if(pushRoute.current.has('pushFriends')){pushRoute.current.delete('pushFriends');setTab('pending')}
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
        pushRoute.current.delete('pushDm');setSelectedDm(pushId);setTab('dm');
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
  const unreadNavigation=React.useRef(createNavigationCache());
  React.useEffect(()=>{unreadNavigation.current.invalidate()},[communities,dmConversations,communityDetail]);
  React.useEffect(()=>{unreadNavigation.current=createNavigationCache();const warm=setTimeout(()=>unreadNavigation.current.read().catch(()=>{}),500);const invalidate=()=>unreadNavigation.current.invalidate();window.addEventListener('mooted-live-update',invalidate);window.addEventListener('mooted-inbox-refresh',invalidate);return()=>{clearTimeout(warm);window.removeEventListener('mooted-live-update',invalidate);window.removeEventListener('mooted-inbox-refresh',invalidate)}},[user?.id]);
  React.useEffect(()=>{
    const shortcut=event=>{
      if(settingsOpen||event.target?.closest?.('[role="dialog"],.username-modal-backdrop,.settings-popout-layer'))return;
      const navigation=unreadNavigationKey(event);if(navigation){event.preventDefault();const accountId=user?.id;void unreadNavigation.current.read().then(items=>{if(accountId!==activeAccount.current)return;const current=selectedCommunity?{kind:'channel',id:selectedChannel}:{kind:'dm',id:selectedDm};const target=nextUnreadTarget(items,current,navigation.direction,navigation.mentions);if(!target)return;if(target.kind==='dm'){setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);setSelectedDm(target.id);setTab('dm')}else{if(String(selectedCommunity)!==String(target.communityId))selectCommunity(target.communityId);setSelectedChannel(target.id)}window.dispatchEvent(new Event('mooted-mobile-open-chat'))}).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message,tone:'warning'}})));return}
      const action=shortcutAction(event,user?.settings?.shortcuts||{});if(!action||quickSwitcherOpen&&action!=='switcher')return;
      event.preventDefault();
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
      ".reaction-hover-card",
      ".pinned-notes-panel",
    ].join(",");
    let frame = 0;
    const clamp = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Runs for every DOM change and scroll frame: skip the layout reads unless a popup is open.
        const popups = document.querySelectorAll(selector);
        if (!popups.length) return;
        const app = document.querySelector(".mooted-app"),
          scale =
            app && app.offsetWidth
              ? app.getBoundingClientRect().width / app.offsetWidth
              : 1;
        popups.forEach((element) => {
          if (!element.getClientRects().length || element.closest(".mobile-message-action-sheet,.mobile-channel-action-sheet,.mobile-profile-sheet,.mobile-community-sheet,[data-phone-popup]")) return;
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
    window.addEventListener("resize", clamp);
    window.addEventListener("scroll", clamp, true);
    clamp();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", clamp);
      window.removeEventListener("scroll", clamp, true);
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
    queuedCommunityAction={id:String(id),action};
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
      <MobileNavigation serverId={selectedCommunity} selection={String(selectedChannel)+':'+String(selectedDm)+':'+tab} user={user} decorationParts={{AvatarDecoration,ProfileFrame,avatarDecorationClass,frameClass}} renderBadges={member=><ProfileBadges user={member}/>} communities={communities} conversations={shownDmConversations} isChat={!!selectedCommunity||tab==='dm'} onCommunity={selectCommunity} onConversation={id=>{setSelectedCommunity(null);setSelectedDm(id);setTab('dm')}} onFriends={next=>{setSelectedCommunity(null);setSelectedDm(null);setTab(next||'online')}} onMessages={()=>{setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null)}} onUser={setUser} onSettings={(next,direct)=>{setSettingsTab(next||'profile');setSettingsMobilePage(!!direct);setSettingsOpen(true)}}/>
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
          data-mobile-open-content
          onClick={() => {
            setSelectedCommunity(null);
            setCommunityDetail(null);
            setSelectedChannel(null);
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
            <div className="mobile-messages-header"><h1>Messages</h1><span className="mobile-messages-actions"><button type="button" className="mobile-messages-search" aria-label="Search messages and conversations" onClick={()=>setQuickSwitcherOpen(true)}><Search/></button><button type="button" className="mobile-add-friends-pill" aria-label={friends.incoming.length?`Add friends, ${friends.incoming.length} incoming friend request${friends.incoming.length===1?'':'s'}`:'Add friends'} onClick={()=>setAddFriendOpen(true)}><UserPlus/><span>Add friends</span>{friends.incoming.length>0&&<b aria-hidden="true">{friends.incoming.length>99?'99+':friends.incoming.length}</b>}</button></span></div>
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
              className={`add-friend ${tab === "add" ? "active" : ""}`}
              onClick={() => setTab("add")}
            >
              Add friend
            </button>
            <span />
            <InboxButton/>
          </header>
          {tab === "add" ? (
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
                  <button onClick={() => setTab("add")}>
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
          onExploreThemes={()=>{setSettingsOpen(false);setSettingsMobilePage(false);setSelectedCommunity(null);setCommunityDetail(null);setSelectedChannel(null);showDiscoverySurface('themes');setTab("discover");window.dispatchEvent(new Event('mooted-mobile-open-chat'))}}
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

function PeerVoiceWarning({ channel, onCancel, onJoin }) {
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const confirm = async () => {
    setSaving(true);
    setError("");
    try {
      await onJoin();
    } catch {
      setError("Could not save your acknowledgement. Try again.");
      setSaving(false);
    }
  };
  return (
    <div
      className="voice-warning-shade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-warning-title"
      onMouseDown={(event) =>
        !saving && event.target === event.currentTarget && onCancel()
      }
    >
      <section className="voice-warning-dialog">
        <header>
          <span>
            <TriangleAlert />
          </span>
          <div>
            <small>BEFORE YOU JOIN</small>
            <h2 id="voice-warning-title">Peer-to-peer voice call</h2>
          </div>
          <button type="button" aria-label="Close" disabled={saving} onClick={onCancel}>
            <X />
          </button>
        </header>
        <p>
          Mooted voice calls connect you directly to the other people in{" "}
          <b>{channel.name}</b>. This keeps audio off Mooted’s servers, but it
          also means call participants may be able to discover your IP address
          and approximate location.
        </p>
        <div className="voice-warning-facts">
          <span>
            <Shield />
            <b>Direct encrypted audio</b>
            <small>
              Audio is protected by WebRTC encryption and is not relayed or
              recorded by Mooted.
            </small>
          </span>
          <span>
            <Users />
            <b>Your network address is exposed</b>
            <small>
              Only join calls with people you trust. A VPN can reduce this
              exposure.
            </small>
          </span>
        </div>
        <label>
          <input
            type="checkbox"
            checked={acknowledged}
            disabled={saving}
            onChange={(event) => setAcknowledged(event.target.checked)}
          />
          <span>
            I understand that other callers may see my IP address and approximate location.
          </span>
        </label>
        <p>You’ll only see this warning once per account.</p>
        {error&&<p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={saving} onClick={onCancel}>Cancel</button>
          <button type="button" disabled={!acknowledged||saving} onClick={confirm}>
            <Volume2 />
            {saving?"Joining…":"Join voice"}
          </button>
        </footer>
      </section>
    </div>
  );
}

function playVoiceSound(kind) {
  try {
    const AudioEngine = window.AudioContext || window.webkitAudioContext,
      context = new AudioEngine(),
      gain = context.createGain(),
      oscillator = context.createOscillator(),
      notes = {
        join: [520, 700],
        leave: [520, 340],
        mute: [420, 280],
        unmute: [280, 420],
        deafen: [300, 220],
        undeafen: [220, 440],
      }[kind] || [440];
    if(context.state==='suspended')context.resume().catch(()=>context.close());
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
    oscillator.connect(gain);
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(notes[0], context.currentTime);
    if (notes[1])
      oscillator.frequency.exponentialRampToValueAtTime(
        notes[1],
        context.currentTime + 0.17,
      );
    oscillator.start();
    oscillator.stop(context.currentTime + 0.24);
    oscillator.onended = () => context.close();
  } catch {}
}

function VoiceSession({
  call,
  user,
  initialMuted = false,
  initialDeafened = false,
  onState,
  onLeave,
  onOpenSettings,
}) {
  const mobile = useMobileAppSheet();
  const [mobileVoiceOpen,setMobileVoiceOpen]=React.useState(false);
  const voiceActivity=useVoiceActivities(call.community?call.channel.id:null),[activityPicker,setActivityPicker]=React.useState(false),activityNow=useTicker(voiceActivity.joined.length>0);
  // Starting an activity adds it next to any that are already running (up to the channel's cap).
  const pickActivity=async game=>{
    try{await voiceActivity.start(game);setActivityPicker(false);call.open?.();if(mobile)window.dispatchEvent(new Event('mooted-mobile-open-chat'))}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not start activity',message:error.message,tone:'warning'}}))}
  };
  const closeMobileVoice=React.useCallback(()=>setMobileVoiceOpen(false),[]);
  React.useEffect(()=>{setMobileVoiceOpen(false)},[call.channel.id,mobile]);
  const [callSettings,setCallSettings]=React.useState({...user.settings,inputVolume:user.settings.inputVolume??100,outputVolume:user.settings.outputVolume??100});
  React.useEffect(()=>{const open=()=>onOpenSettings();window.addEventListener('mooted-open-voice-settings',open);return()=>window.removeEventListener('mooted-open-voice-settings',open)},[onOpenSettings]);
  const [voicePeople]=useVoicePeople(user.id);
  const [serverVoice,setServerVoice]=React.useState({serverMuted:false,serverDeafened:false});
  const serverVoiceRef=React.useRef(serverVoice);serverVoiceRef.current=serverVoice;
  const applyServerVoice=participant=>{
    const flags={serverMuted:!!participant.serverMuted,serverDeafened:!!participant.serverDeafened};
    serverVoiceRef.current=flags;setServerVoice(flags);
    if(flags.serverMuted||flags.serverDeafened)for(const track of streamRef.current?.getAudioTracks()||[])track.enabled=false;
  };
  const switchingMic=React.useRef(false);
  const [connectionAttempt,retryConnection]=React.useReducer(value=>value+1,0);
  const [participants, setParticipants] = React.useState([]),
    [status, setStatus] = React.useState("Connecting"),
    [error, setError] = React.useState(""),
    [muted, setMuted] = React.useState(
      Boolean(initialMuted || initialDeafened),
    ),
    [deafened, setDeafened] = React.useState(Boolean(initialDeafened)),
    [remoteStreams, setRemoteStreams] = React.useState({}),
    [unreachable, setUnreachable] = React.useState([]), // peer IDs whose sound cannot get through right now
    [soundBlocked, setSoundBlocked] = React.useState(false),
    [cameraOn, setCameraOn] = React.useState(false),
    [sharingScreen, setSharingScreen] = React.useState(false),
    [mediaRevision, setMediaRevision] = React.useState(0),
    [shareFps, setShareFps] = React.useState(() => screenFrameRate(user.settings.screenShareFrameRate)),
    [quality, setQuality] = React.useState(
      screenQualityKey(user.settings.screenShareQuality || "1080p"),
    );
  const socketRef = React.useRef(null),
    streamRef = React.useRef(null),
    peersRef = React.useRef(new Map());
  React.useEffect(()=>{
    let active=true;
    const update=async event=>{
      const patch=event.detail||{},next={...callSettings,...patch};
      if(patch.inputVolume!==undefined)setMicrophoneVolume(streamRef.current,patch.inputVolume);
      // Browsers only apply noise suppression, echo cancellation and auto gain when the microphone is opened,
      // so changing them (or the input device) reopens the microphone and swaps the track in the call.
      const reopen=['inputDevice','noiseCancellation','echoCancellation','autoGainControl'].some(key=>patch[key]!==undefined&&patch[key]!==callSettings[key]);
      if(reopen&&streamRef.current){
        if(switchingMic.current)return;
        switchingMic.current=true;
        const targetStream=streamRef.current;
        try{await replaceMicrophone(targetStream,peersRef.current,next,muted||deafened||serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened,navigator.mediaDevices,()=>active&&streamRef.current===targetStream);if(active&&streamRef.current===targetStream){setCallSettings(next);setMediaRevision(value=>value+1);setError('')}}
        catch(reason){if(active)setError(`Could not update the microphone: ${reason.message}`)}
        finally{switchingMic.current=false}
      }else setCallSettings(next);
    };
    window.addEventListener('mooted-voice-settings',update);
    return()=>{active=false;window.removeEventListener('mooted-voice-settings',update)};
  },[callSettings,muted,deafened]);
  // Voice & video settings changed on the Settings page apply to the call that is running.
  React.useEffect(()=>{
    const patch={};
    for(const key of ['noiseCancellation','echoCancellation','autoGainControl','inputDevice','inputMode','pushToTalkKey','inputVolume','outputVolume'])if(user.settings[key]!==undefined&&user.settings[key]!==callSettings[key])patch[key]=user.settings[key];
    if(Object.keys(patch).length)window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:patch}));
  },[user.settings.noiseCancellation,user.settings.echoCancellation,user.settings.autoGainControl,user.settings.inputDevice,user.settings.inputMode,user.settings.pushToTalkKey,user.settings.inputVolume,user.settings.outputVolume]);
  const send = React.useCallback((payload) => {
    if (socketRef.current?.readyState === 1)
      socketRef.current.send(JSON.stringify(payload));
  }, []);
  const unreachableNames=participants.filter(person=>unreachable.includes(person.peerId)).map(person=>person.displayName);
  const connectionProblem=status!=='In voice chat'?'':soundBlocked?'Your browser is holding back the sound. Click or tap anywhere to hear everyone.':unreachableNames.length?`Can’t connect to ${unreachableNames.length>2?unreachableNames.length+' people':unreachableNames.join(' and ')}. You won’t hear each other yet. Still trying…`:'';
  const publishState = React.useCallback(
    (nextMuted = muted, nextDeafened = deafened) =>
      send({ type: "voice-state", muted: nextMuted, deafened: nextDeafened }),
    [send, muted, deafened],
  );
  React.useEffect(()=>{
    for(const participant of participants){
      const peer=peersRef.current.get(participant.peerId);if(!peer)continue;
      const sender=peer.getTransceivers().find(item=>item.receiver.track?.kind==='audio')?.sender;
      const desired=participant.serverDeafened||voicePeople[participant.id]?.deafened?null:streamRef.current?.getAudioTracks()[0]||null;
      if(sender&&sender.track!==desired)sender.replaceTrack(desired).catch(()=>{});
    }
  },[participants,mediaRevision,voicePeople]);
  const microphoneRequestBusy=React.useRef(false);
  const enableMicrophone = React.useCallback(async () => {
    if(serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened){setError('A moderator has restricted your voice.');return}
    if(microphoneRequestBusy.current)return;
    microphoneRequestBusy.current=true;
    let captured;
    try {
      const targetStream=streamRef.current;
      captured=await requestMicrophone(callSettings);
      if(!targetStream||streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
      const track=captured.getAudioTracks()[0];
      if(!track)throw new Error('No microphone was available.');
      const previous=streamRef.current.getAudioTracks();
      for(const peer of peersRef.current.values()){
        const sender=peer.getSenders().find(sender=>sender.track?.kind==='audio');
        if(sender)await sender.replaceTrack(track);else peer.addTrack(track,streamRef.current);
      }
      if(streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
      previous.forEach(old=>{streamRef.current.removeTrack(old);old.stop()});
      streamRef.current.addTrack(track);
      setMuted(false);setDeafened(false);setError('');setMediaRevision(value=>value+1);
      publishState(false,false);
    }catch(reason){captured?.getTracks().forEach(track=>track.stop());setError(reason.message)}finally{microphoneRequestBusy.current=false}
  },[callSettings,publishState]);
  const toggleMute = React.useCallback(() => {
    if(serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened){setError('A moderator has restricted your voice.');return}
    if(!streamRef.current?.getAudioTracks().some(track=>track.readyState==='live')){enableMicrophone();return}
    if (deafened) setDeafened(false);
    setMuted((value) => {
      const next = !value;
      for (const track of streamRef.current?.getAudioTracks() || [])
        track.enabled = !next;
      publishState(next, false);
      return next;
    });
  }, [deafened, publishState, enableMicrophone]);
  const toggleDeafen = React.useCallback(
    () =>
      setDeafened((value) => {
        const next = !value;
        if (next) setMuted(true);
        for (const track of streamRef.current?.getAudioTracks() || [])
          track.enabled = !next && !muted && !serverVoiceRef.current.serverMuted && !serverVoiceRef.current.serverDeafened;
        publishState(next ? true : muted, next);
        return next;
      }),
    [muted, publishState],
  );
  // Push to talk: the microphone only sends while the bound key (or mouse side button) is held.
  const pushToTalk = callSettings.inputMode === "push-to-talk";
  const pushToTalkKey = callSettings.pushToTalkKey || "Backquote";
  const [pushToTalkHeld, setPushToTalkHeld] = React.useState(false);
  React.useEffect(() => {
    if (!pushToTalk) { setPushToTalkHeld(false); return; }
    let releaseTimer = 0;
    const press = () => { clearTimeout(releaseTimer); setPushToTalkHeld(true); };
    // A short release delay keeps the end of words from being clipped.
    const release = () => { clearTimeout(releaseTimer); releaseTimer = setTimeout(() => setPushToTalkHeld(false), 150); };
    const keyDown = (event) => { if (event.code === pushToTalkKey && !event.repeat) press(); };
    const keyUp = (event) => { if (event.code === pushToTalkKey) release(); };
    const mouseCode = (event) => (event.button === 3 ? "Mouse4" : event.button === 4 ? "Mouse5" : "");
    const mouseDown = (event) => { if (mouseCode(event) && mouseCode(event) === pushToTalkKey) press(); };
    const mouseUp = (event) => { if (mouseCode(event) && mouseCode(event) === pushToTalkKey) release(); };
    const stop = () => { clearTimeout(releaseTimer); setPushToTalkHeld(false); };
    window.addEventListener("keydown", keyDown, true);
    window.addEventListener("keyup", keyUp, true);
    window.addEventListener("mousedown", mouseDown, true);
    window.addEventListener("mouseup", mouseUp, true);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearTimeout(releaseTimer);
      window.removeEventListener("keydown", keyDown, true);
      window.removeEventListener("keyup", keyUp, true);
      window.removeEventListener("mousedown", mouseDown, true);
      window.removeEventListener("mouseup", mouseUp, true);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [pushToTalk, pushToTalkKey]);
  React.useEffect(() => {
    const open = !muted && !deafened && !serverVoice.serverMuted && !serverVoice.serverDeafened && (!pushToTalk || pushToTalkHeld);
    for (const track of streamRef.current?.getAudioTracks() || []) track.enabled = open;
  }, [muted, deafened, serverVoice, pushToTalk, pushToTalkHeld, mediaRevision, status]);
  const publishMediaState = React.useCallback(
    (nextCamera, nextScreen) =>
      send({
        type: "voice-media-state",
        cameraOn: nextCamera,
        sharingScreen: nextScreen,
      }),
    [send],
  );
  // Apply screen share quality/frame-rate changes to a running share without restarting it.
  const shareSettingsRef = React.useRef({ quality, fps: shareFps });
  shareSettingsRef.current = { quality, fps: shareFps };
  React.useEffect(() => {
    const track = streamRef.current?.getVideoTracks().find((item) => item.datasetKind === "screen" && item.readyState === "live");
    if (!track) return;
    track.applyConstraints(screenConstraints(quality, shareFps)).catch(() => {});
    for (const peer of peersRef.current.values()) {
      const sender = peer.getSenders().find((item) => item.track === track);
      if (sender) tuneScreenSender(sender, quality, shareFps);
    }
  }, [quality, shareFps]);
  const cameraFacing=React.useRef('user');
  const videoRequests=React.useRef(new Set());
  const addVideoTrack = React.useCallback(
    async (kind) => {
      if(videoRequests.current.has(kind))return;
      videoRequests.current.add(kind);
      let captured;
      try {
        if (!streamRef.current) throw new Error("Voice is still connecting.");
        const targetStream=streamRef.current;
        const video = screenConstraints(quality, shareFps);
        captured =
          kind === "screen"
            ? await (()=>{
                if(!navigator.mediaDevices?.getDisplayMedia)throw new Error('Screen sharing is unavailable here. Open Mooted using HTTPS in a browser that supports screen sharing.');
                return navigator.mediaDevices.getDisplayMedia({
                video,
                audio: false,
              });})()
            : await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720, frameRate: 30, ...(mobile?{facingMode:{ideal:cameraFacing.current}}:user.settings.cameraDevice&&user.settings.cameraDevice!=='Default'?{deviceId:{exact:user.settings.cameraDevice}}:{}) },
                audio: false,
              });
        if(streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
        const track = captured.getVideoTracks()[0];
        if (!track){captured.getTracks().forEach(track=>track.stop());return}
        track.datasetKind = kind;
        if (kind === "screen") { try { track.contentHint = "detail"; } catch {} }
        streamRef.current.addTrack(track);
        for (const peer of peersRef.current.values()) {
          const sender = peer.addTrack(track, streamRef.current);
          if (kind === "screen") tuneScreenSender(sender, quality, shareFps);
        }
        const stop = () => {
          for (const peer of peersRef.current.values()) {
            const sender = peer
              .getSenders()
              .find((item) => item.track === track);
            if (sender) peer.removeTrack(sender);
          }
          streamRef.current?.removeTrack(track);
          track.onended=null;
          track.stop();
          if (kind === "screen") {
            setSharingScreen(false);
            publishMediaState(cameraOn, false);
          } else {
            setCameraOn(false);
            publishMediaState(false, sharingScreen);
          }
          setMediaRevision((value) => value + 1);
        };
        track.onended = stop;
        if (kind === "screen") {
          setSharingScreen(true);
          publishMediaState(cameraOn, true);
        } else {
          setCameraOn(true);
          publishMediaState(true, sharingScreen);
        }
        setMediaRevision((value) => value + 1);
      } catch (mediaError) {
        captured?.getTracks().forEach(track=>track.stop());
        if(!streamRef.current)return;
        setError(mediaError.name === 'NotAllowedError'
          ? `${kind === 'screen' ? 'Screen sharing' : 'Camera access'} was cancelled or blocked. Allow access in your browser and device privacy settings, then try again.`
          : mediaError.message || `Could not start ${kind}.`);
      }finally{videoRequests.current.delete(kind)}
    },
    [quality, cameraOn, sharingScreen, publishMediaState,user.settings.cameraDevice,mobile],
  );
  const stopVideoTrack = React.useCallback((kind) => {
    const track = streamRef.current
      ?.getVideoTracks()
      .find((item) => item.datasetKind === kind);
    track?.onended?.();
  }, []);
  const flipCamera = React.useCallback(async()=>{
    if(videoRequests.current.has('camera')||!streamRef.current)return;
    cameraFacing.current=cameraFacing.current==='user'?'environment':'user';
    stopVideoTrack('camera');
    await addVideoTrack('camera');
  },[stopVideoTrack,addVideoTrack]);
  const toggleCamera = React.useCallback(
    () => (cameraOn ? stopVideoTrack("camera") : addVideoTrack("camera")),
    [cameraOn, stopVideoTrack, addVideoTrack],
  );
  const toggleScreen = React.useCallback(
    () => (sharingScreen ? stopVideoTrack("screen") : addVideoTrack("screen")),
    [sharingScreen, stopVideoTrack, addVideoTrack],
  );
  React.useEffect(() => {
    streamRef.current
      ?.getAudioTracks()
      .forEach((track) =>
        track
          .applyConstraints({
            echoCancellation: callSettings.echoCancellation !== false,
            noiseSuppression: callSettings.noiseCancellation !== false,
            autoGainControl: callSettings.autoGainControl !== false,
          })
          .catch(() => {}),
      );
  }, [
    callSettings.echoCancellation,
    callSettings.noiseCancellation,
    callSettings.autoGainControl,
    mediaRevision,
  ]);
  React.useEffect(() => {
    const preset = {
      720: { width: 1280, height: 720 },
      1080: { width: 1920, height: 1080 },
      1440: { width: 2560, height: 1440 },
    }[String(user.settings.cameraQuality || "1080p").replace("p", "")] || {
      width: 1920,
      height: 1080,
    };
    streamRef.current
      ?.getVideoTracks()
      .filter((track) => track.datasetKind === "camera")
      .forEach((track) =>
        track.applyConstraints({ ...preset, frameRate: 30 }).catch(() => {}),
      );
  }, [user.settings.cameraQuality, mediaRevision]);
  React.useEffect(() => {
    let attached = null;
    const receive = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "voice-force-state" && message.action === "move")
          window.dispatchEvent(
            new CustomEvent("mooted-voice-moved", { detail: message }),
          );
      } catch {}
    };
    const timer = setInterval(() => {
      if (socketRef.current && socketRef.current !== attached) {
        attached?.removeEventListener("message", receive);
        attached = socketRef.current;
        attached.addEventListener("message", receive);
      }
    }, 100);
    return () => {
      clearInterval(timer);
      attached?.removeEventListener("message", receive);
    };
  }, []);
  React.useEffect(() => {
    const mute = () => toggleMute(),
      deafen = () => toggleDeafen(),
      camera = () => toggleCamera(),
      screen = () => toggleScreen(),
      setShareQuality = (event) => setQuality(screenQualityKey(event.detail)),
      setShareFrameRate = (event) => setShareFps(screenFrameRate(event.detail)),
      moderate = (event) => send({ type: "voice-moderate", ...event.detail });
    window.addEventListener("mooted-voice-mute", mute);
    window.addEventListener("mooted-voice-deafen", deafen);
    window.addEventListener("mooted-voice-camera", camera);
    window.addEventListener("mooted-voice-camera-flip", flipCamera);
    window.addEventListener("mooted-voice-screen", screen);
    window.addEventListener("mooted-voice-quality", setShareQuality);
    window.addEventListener("mooted-voice-framerate", setShareFrameRate);
    window.addEventListener("mooted-voice-moderate", moderate);
    return () => {
      window.removeEventListener("mooted-voice-mute", mute);
      window.removeEventListener("mooted-voice-deafen", deafen);
      window.removeEventListener("mooted-voice-camera", camera);
      window.removeEventListener("mooted-voice-camera-flip", flipCamera);
      window.removeEventListener("mooted-voice-screen", screen);
      window.removeEventListener("mooted-voice-quality", setShareQuality);
      window.removeEventListener("mooted-voice-framerate", setShareFrameRate);
      window.removeEventListener("mooted-voice-moderate", moderate);
    };
  }, [toggleMute, toggleDeafen, toggleCamera, toggleScreen, flipCamera, send]);
  React.useEffect(
    () =>
      onState({
        participants,
        reconnect:retryConnection,
        status,
        error,
        connectionProblem,
        muted:muted||serverVoice.serverMuted||serverVoice.serverDeafened,
        deafened:deafened||serverVoice.serverDeafened,
        serverMuted:serverVoice.serverMuted,
        serverDeafened:serverVoice.serverDeafened,
        cameraOn,
        sharingScreen,
        quality,
        shareFps,
        callSettings,
        microphoneReady: Boolean(streamRef.current?.getAudioTracks().some(track=>track.readyState==='live')),
        mirrorCamera: !mobile && user.settings.mirrorCamera !== false,
        localStream: streamRef.current,
        remoteStreams,
      }),
    [
      participants,
      status,
      error,
      connectionProblem,
      muted,
      deafened,
      cameraOn,
      sharingScreen,
      quality,
      shareFps,
      callSettings,
      serverVoice,
      remoteStreams,
      mediaRevision,
      user.settings.mirrorCamera,
      onState,
    ],
  );
  React.useEffect(() => {
    let disposed = false,
      voiceSocket = null,
      localStream = null;
    const releaseMedia = () => {
      for (const stream of new Set([localStream,streamRef.current]))
        stream?.getTracks().forEach(track=>{track.onended=null;track.stop()});
      streamRef.current=null;
      for(const peer of peersRef.current.values())peer.close();
      peersRef.current.clear();
      for(const stop of activityMonitors.values())stop();
      activityMonitors.clear();
      for(const link of links.values())clearTimeout(link.timer);
      links.clear();setUnreachable([]);
    };
    const peerId = globalThis.crypto?.randomUUID?.() || `voice-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      configuration = {
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      };
    const activityMonitors = new Map();
    const signalHandlers = new Map();
    const links = new Map(); // per peer: how often the connection was restarted, and the timer that spots a slow one
    const reachable=(target,yes)=>setUnreachable(current=>yes?current.includes(target)?current.filter(id=>id!==target):current:current.includes(target)?current:[...current,target]);
    const monitorStream = (stream, target) => {
      if (activityMonitors.has(target) || !window.AudioContext) return;
      const context = new AudioContext(),
        source = context.createMediaStreamSource(stream),
        analyser = context.createAnalyser(),
        samples = new Uint8Array(128);
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);
      // Separate speaking thresholds and a short hold avoid flicker through pauses.
      let frame = 0,
        last = false,
        level = 0,
        quietSince = 0;
      const check = () => {
        analyser.getByteTimeDomainData(samples);
        let energy = 0;
        for (const sample of samples) {
          const value = (sample - 128) / 128;
          energy += value * value;
        }
        const now = performance.now(), instant = Math.sqrt(energy / samples.length);
        level = level * 0.8 + instant * 0.2;
        let speaking = last;
        if (!last) {
          if (level > 0.04) { speaking = true; quietSince = 0; }
        } else if (level > 0.02) quietSince = 0;
        else if (!quietSince) quietSince = now;
        else if (now - quietSince >= 700) { speaking = false; }
        if (speaking !== last) {
          last = speaking;
          setParticipants((current) =>
            current.map((item) =>
              item.peerId === target ? { ...item, speaking } : item,
            ),
          );
        }
        frame = setTimeout(check,100);
      };
      frame = setTimeout(check,100);
      activityMonitors.set(target, () => {
        clearTimeout(frame);
        source.disconnect();
        context.close();
      });
    };
    const removePeer = (target) => {
      peersRef.current.get(target)?.close();
      peersRef.current.delete(target);
      signalHandlers.delete(target);
      clearTimeout(links.get(target)?.timer);links.delete(target);reachable(target,true);
      activityMonitors.get(target)?.();
      activityMonitors.delete(target);
      setRemoteStreams((current) => {
        const next = { ...current };
        delete next[target];
        return next;
      });
    };
    const createPeer = (target) => {
      if (peersRef.current.has(target)) return peersRef.current.get(target);
      const peer = new RTCPeerConnection(configuration);
      for (const track of localStream?.getTracks() || []) {
        const sender = peer.addTrack(track, localStream);
        if (track.datasetKind === "screen") tuneScreenSender(sender, shareSettingsRef.current.quality, shareSettingsRef.current.fps);
      }
      peer.onicecandidate = (event) =>
        event.candidate &&
        send({
          type: "voice-signal",
          targetPeerId: target,
          candidate: event.candidate,
        });
      peer.ontrack = (event) => {
        setRemoteStreams((current) => ({
          ...current,
          [target]: event.streams[0],
        }));
        const remote=event.streams[0];
        if(remote){
          const refresh=()=>setRemoteStreams(current=>({...current,[target]:remote}));
          remote.onaddtrack=refresh;
          remote.onremovetrack=refresh;
          event.track.onunmute=refresh;
          if(remote.getAudioTracks().length)monitorStream(remote, target);
        }
      };
      peer.onconnectionstatechange = () => {
        const link=links.get(target);if(!link||peersRef.current.get(target)!==peer)return;
        if(peer.connectionState==='connected'){clearTimeout(link.timer);link.tries=0;reachable(target,true)}
        if(peer.connectionState==='failed'){reachable(target,false);retryLink(Math.min(15000,1000*2**link.tries++))}
      };
      // Networks change and block. Keep looking for another route instead of leaving the person silent for the whole call.
      const retryLink=wait=>{
        const link=links.get(target);clearTimeout(link.timer);
        link.timer=setTimeout(()=>{
          if(peersRef.current.get(target)!==peer||peer.connectionState==='connected')return;
          reachable(target,false);if(peer.signalingState==='stable')peer.restartIce();
          retryLink(15000);
        },wait);
      };
      links.set(target,{tries:0,timer:0});retryLink(15000);
      peersRef.current.set(target, peer);
      const negotiate=negotiateVoicePeer(peer,peerId>target,payload=>send({type:'voice-signal',targetPeerId:target,...payload}));
      const offer=peer.onnegotiationneeded;
      peer.onnegotiationneeded=()=>offer().catch(()=>setError('Could not negotiate the call. Reconnect to try again.'));
      signalHandlers.set(target,negotiate);
      return peer;
    };
    const start = async () => {
      try {
        setError('');
        setStatus('Connecting');
        setParticipants([]);
        setRemoteStreams({});
        setCameraOn(false);
        setSharingScreen(false);
        try{localStream = await requestMicrophone(callSettings)}
        catch(reason){
          if(disposed)return;
          setError(reason.message);
          setMuted(true);
          localStream = new MediaStream();
        }
        for (const track of localStream.getAudioTracks())
          track.enabled = !(initialMuted || initialDeafened);
        if (disposed) {
          localStream.getTracks().forEach((track) => track.stop());
          return;
        }
        const configResponse=await fetch('/api/voice/config');
        if(!configResponse.ok)throw new Error('Could not load secure voice configuration. Reconnect to try again.');
        const voiceConfig=await configResponse.json();
        configuration.iceServers=voiceConfig.iceServers;
        // The server can require relay-only transport so participants never learn each other's addresses.
        if(voiceConfig.iceTransportPolicy==='relay')configuration.iceTransportPolicy='relay';
        if(disposed){localStream.getTracks().forEach(track=>track.stop());return}
        streamRef.current = localStream;
        if(localStream.getAudioTracks().length)monitorStream(localStream, peerId);
        const protocol = location.protocol === "https:" ? "wss" : "ws";
        voiceSocket = new WebSocket(withMobileFlag(`${protocol}://${location.host}/ws`));
        socketRef.current = voiceSocket;
        voiceSocket.onopen = () => {
          voiceSocket.send(
            JSON.stringify({
              type: "voice-join",
              channelId: call.channel.id,
              peerId,
            }),
          );
          voiceSocket.send(
            JSON.stringify({
              type: "voice-state",
              muted: !localStream.getAudioTracks().length || Boolean(initialMuted || initialDeafened),
              deafened: Boolean(initialDeafened),
            }),
          );
        };
        voiceSocket.onmessage = async (event) => {
          const message = JSON.parse(event.data);
          if (message.type === "voice-participants") {
            applyServerVoice(message.self);
            setParticipants([message.self, ...message.participants]);
            setStatus("In voice chat");
            playVoiceSound("join");
            for (const participant of message.participants)
              createPeer(participant.peerId);
          }
          if (message.type === "voice-peer-joined") {
            playVoiceSound("join");
            setParticipants((current) =>
              current.some((item) => item.peerId === message.participant.peerId)
                ? current
                : [...current, message.participant],
            );
          }
          if (message.type === "voice-peer-left") {
            playVoiceSound("leave");
            removePeer(message.peerId);
            setParticipants((current) =>
              current.filter((item) => item.peerId !== message.peerId),
            );
          }
          if (message.type === "voice-participant-state" && message.peerId===peerId)applyServerVoice(message);
          if (message.type === "voice-participant-state")
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId
                  ? {
                      ...item,
                      muted: message.muted,
                      deafened: message.deafened,
                      serverMuted: message.serverMuted,
                      serverDeafened: message.serverDeafened,
                    }
                  : item,
              ),
            );
          if (message.type === "voice-participant-profile" && message.participant)
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId ? { ...item, ...message.participant } : item,
              ),
            );
          if (message.type === "voice-participant-media")
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId
                  ? {
                      ...item,
                      cameraOn: message.cameraOn,
                      sharingScreen: message.sharingScreen,
                    }
                  : item,
              ),
            );
          if (message.type === "voice-force-state") {
            if (message.action === "disconnect") onLeave();
          }
          if (message.type === "voice-error") {
            releaseMedia();
            voiceSocket?.close();
            setError(message.error);
            setStatus("Disconnected");
          }
          if (message.type === "voice-signal") {
            createPeer(message.fromPeerId);
            try {
              await signalHandlers.get(message.fromPeerId)(message);
            } catch {
              setError('Could not connect to the other participant. Reconnect to try again.');
            }
          }
        };
        voiceSocket.onerror = () => {
          releaseMedia();
          voiceSocket?.close();
          setError("Could not connect to voice.");
          setStatus("Disconnected");
        };
        voiceSocket.onclose = () => {if(!disposed){releaseMedia();setCameraOn(false);setSharingScreen(false);setStatus("Disconnected")}};
      } catch (startError) {
        releaseMedia();
        voiceSocket?.close();
        if(disposed)return;
        setError(
          startError.name === "NotAllowedError"
            ? "Microphone access was denied. Enable it in your browser settings to join voice."
            : startError.message,
        );
        setStatus("Disconnected");
      }
    };
    start();
    return () => {
      disposed = true;
      if (voiceSocket?.readyState === 1)
        voiceSocket.send(JSON.stringify({ type: "voice-leave" }));
      voiceSocket?.close();
      for (const peer of peersRef.current.values()) peer.close();
      peersRef.current.clear();
      for (const stop of activityMonitors.values()) stop();
      activityMonitors.clear();
      releaseMedia();
      socketRef.current = null;
    };
  }, [call.channel.id, send, connectionAttempt]);
  const railPanel = React.useRef(null);
  useRailClearance(railPanel);
  const openCall = () => {
    setMobileVoiceOpen(false);
    call.open();
    if(mobile)window.dispatchEvent(new Event('mooted-mobile-open-chat'));
  };
  const controls = (
      <div
        ref={railPanel}
        className={`voice-connection-panel voice-popout-v2 ${status === "Disconnected" ? "voice-disconnected" : "voice-connected"}`}
      >
        {voiceActivity.joined.map(activity=>{const label=activityLabel(activity,voiceActivity.activities);return <div key={activity.id} className="voice-popout-activity">
          <span className="voice-popout-activity-icon" aria-hidden="true"><ActivityGameIcon game={activity.game}/></span>
          <button type="button" onClick={()=>{voiceActivity.focus(activity.id);openCall()}}><b>{label}</b><small>{formatElapsed(activity.startedAt,activityNow)} elapsed</small></button>
          <button type="button" className="voice-popout-activity-leave" title={`Leave ${label}`} aria-label={`Leave ${label}`} onClick={()=>voiceActivity.leave(activity.id).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not leave activity',message:error.message,tone:'warning'}})))}><LogOut/></button>
        </div>})}
        <header>
          <button type="button" className="voice-popout-status" onClick={openCall} title={`Open ${call.channel.name}`}>
            <b><Signal aria-hidden="true" />{status === "In voice chat" ? "Voice Connected" : status === "Connecting" ? "Connecting…" : status}</b>
            <small>{call.channel.name} / {call.community.name}</small>
          </button>
          <div>
            {mobile&&<>
              <button type="button" disabled={status!=="In voice chat"} aria-label={muted?'Unmute microphone':'Mute microphone'} aria-pressed={muted} onClick={()=>window.dispatchEvent(new Event('mooted-voice-mute'))}>{muted?<MicOff/>:<Mic/>}</button>
              <button type="button" disabled={status!=="In voice chat"} aria-label={deafened?'Undeafen':'Deafen'} aria-pressed={deafened} onClick={()=>window.dispatchEvent(new Event('mooted-voice-deafen'))}>{deafened?<VolumeOff/>:<Volume2/>}</button>
            </>}
            <button type="button" title="Voice settings" aria-label="Voice settings" onClick={()=>{setMobileVoiceOpen(false);onOpenSettings()}}>
              <Settings />
            </button>
            <button type="button" className="voice-popout-disconnect" title="Disconnect" aria-label="Disconnect" onClick={onLeave}>
              <PhoneOff />
            </button>
          </div>
        </header>
        <div className="voice-popout-buttons">
          {mobile&&cameraOn&&<button type="button" aria-label="Switch front and back camera" title="Switch camera" onClick={()=>window.dispatchEvent(new Event('mooted-voice-camera-flip'))}><RotateCcw/></button>}
          <button type="button" disabled={status!=="In voice chat"} className={cameraOn?'active':''} title={cameraOn?'Turn off camera':'Turn on camera'} aria-label={cameraOn?'Turn off camera':'Turn on camera'} aria-pressed={cameraOn} onClick={()=>window.dispatchEvent(new Event('mooted-voice-camera'))}>{cameraOn?<VideoOff/>:<Video/>}</button>
          <button type="button" className={sharingScreen?'active':''} disabled={status!=="In voice chat"||(!sharingScreen&&!navigator.mediaDevices?.getDisplayMedia)} title={sharingScreen?'Stop sharing your screen':'Share your screen'} aria-label={sharingScreen?'Stop sharing your screen':'Share your screen'} aria-pressed={sharingScreen} onClick={()=>window.dispatchEvent(new Event('mooted-voice-screen'))}>{sharingScreen?<ScreenShareOff/>:<ScreenShare/>}</button>
          {call.community&&<button type="button" className={`voice-popout-activities${voiceActivity.joined.length?' active':''}${activityPicker?' open':''}`} title="Activities" aria-label="Activities" aria-haspopup="dialog" aria-expanded={activityPicker} onClick={()=>{if(mobile)setMobileVoiceOpen(false);setActivityPicker(value=>!value)}}><Gamepad2/></button>}
        </div>

        {mobile&&!navigator.mediaDevices?.getDisplayMedia&&<p className="mobile-screen-share-unavailable">Screen sharing isn’t supported by this browser or app on this device.</p>}
        {mobile&&<p className="mobile-voice-summary">{participants.length} {participants.length===1?'person':'people'} in this call · {muted||serverVoice.serverMuted?'Microphone off':'Microphone on'}</p>}
        {mobile&&<VoiceMembersList participants={participants} community={call.community} channel={call.channel} Avatar={UserAvatar} onOpen={openCall} onMemberAction={closeMobileVoice}/>}
        {(error||connectionProblem) && <p role="alert">{error||connectionProblem}</p>}
        {status === 'Disconnected' && <button type="button" className="voice-reconnect-button" onClick={()=>retryConnection()}><RefreshCw size={16}/><span>Reconnect</span></button>}
      </div>
  );
  return (
    <>
      {activityPicker&&createPortal(<ActivityPicker onPick={pickActivity} onClose={()=>setActivityPicker(false)} recentIds={recentActivities()}/>,document.body)}
      {mobile ? <>
        {createPortal(<button type="button" className="mobile-voice-launcher" aria-label={`Open voice controls for ${call.channel.name}`} aria-haspopup="dialog" aria-expanded={mobileVoiceOpen} onClick={()=>setMobileVoiceOpen(true)}>
          <UserAvatar user={user} className="mobile-voice-launcher-avatar"/>
          <span className="mobile-voice-launcher-status" data-status={status==='Disconnected'?'offline':muted||serverVoice.serverMuted?'muted':'active'} aria-hidden="true">{status==='Disconnected'?<PhoneOff/>:muted||serverVoice.serverMuted?<MicOff/>:<Volume2/>}</span>
          <span className="mobile-voice-launcher-copy"><b>{call.channel.name}</b><small data-state={status==='In voice chat'?'live':status==='Disconnected'?'lost':'wait'}>{status==='In voice chat'?'Voice connected':status==='Disconnected'?'Disconnected':'Connecting…'}{call.community?.name?` · ${call.community.name}`:''}</small></span>
        </button>,document.body)}
        {mobileVoiceOpen&&<MobileAppSheet title="Voice controls" kind="voice-connection" onClose={closeMobileVoice}><PhoneVoiceControls call={call} participants={participants} status={status} error={error||connectionProblem} muted={muted||Boolean(serverVoice.serverMuted)} deafened={deafened||Boolean(serverVoice.serverDeafened)} cameraOn={cameraOn} sharingScreen={sharingScreen} Avatar={UserAvatar} onOpen={openCall} onClose={closeMobileVoice} onLeave={()=>{closeMobileVoice();onLeave()}} onReconnect={()=>retryConnection()} onSettings={()=>{closeMobileVoice();onOpenSettings()}}/></MobileAppSheet>}
      </> : controls}
      {Object.entries(remoteStreams).map(([id,stream])=>{
        const participant=participants.find(person=>person.peerId===id);
        const playback=voicePlayback(participant,voicePeople[participant?.id],callSettings.outputVolume??100,deafened||serverVoice.serverDeafened);
        return <VoiceRemoteAudio key={id} stream={stream} {...playback} sink={callSettings.outputDevice==='Default'?'':callSettings.outputDevice||''} onError={setError} onBlocked={setSoundBlocked}/>;
      })}
    </>
  );
}

function VoiceActivityTimer({ startedAt }) {
  const now = useTicker(true);
  return <time className="channel-activity-timer" dateTime={startedAt}>{formatElapsed(startedAt, now)}</time>;
}

// Channel row: the oldest activity's short name, plus "+N" when more are running (all names in the tooltip).
function ChannelActivityName({ channel }) {
  const all = channel.activities?.length ? channel.activities : [channel.activity], extra = all.length - 1;
  return <small className="channel-activity-name" title={all.map((activity) => activityLabel(activity, all)).join(", ")}>
    <span>{all[0].name.replace(/^Mooted /, "")}</span>{extra > 0 && <span className="channel-activity-more">+{extra}</span>}
  </small>;
}


const PersonalNotesIcon=()=><svg viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M6 2h12a3 3 0 0 1 3 3v10l-7 7H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm1.500 5a1.200 1.200 0 0 0 0 2.400h9a1.200 1.200 0 0 0 0-2.400Zm0 5a1.200 1.200 0 0 0 0 2.400H12a1.200 1.200 0 0 0 0-2.400Zm6.500 3.500h5L14 20.500Z"/></svg>;

function ForumChannelView({ channel, detail, user, reloadCommunity }) {
  const [threadAttachment,setThreadAttachment]=React.useState(null),[threadImagePreview,setThreadImagePreview]=React.useState(false);
  const threadImageInput=React.useRef(null);
  const threadMessages=React.useRef(null);
  const threadScroll=React.useRef({id:null,follow:false});
  const selfMember=detail?.members?.find(member=>String(member.id)===String(user.id));
  const [threadProfile,setThreadProfile]=React.useState(null);
  const [replyEmoji,setReplyEmoji]=React.useState(false);
  const [viewLayout,setViewLayout]=React.useState(null),[sortMenu,setSortMenu]=React.useState(false);
  const [reactionPost,setReactionPost]=React.useState(null),[forumEmojiGroups,setForumEmojiGroups]=React.useState([]);
  useLiveEffect(()=>{fetch("/api/emoji-picker").then(response=>response.json()).then(data=>setForumEmojiGroups(data.groups||[])).catch(()=>{})},[]);
  const [memory]=React.useState(()=>forumMemory(user.id,channel.id));
  const postImage=React.useRef(memory.compose?.file||null),replyImage=React.useRef(null);
  const [replyingTo,setReplyingTo]=React.useState(null);
  const linkedPost=React.useRef(Number(new URLSearchParams(location.search).get("forumPost"))||memory.openId);
  const [pinsOnly,setPinsOnly]=React.useState(false),[showOlder,setShowOlder]=React.useState(false),[forumAction,setForumAction]=React.useState(null);
  const [data, setData] = React.useState({ posts: [], settings: channel.forum || {} }),
    [search, setSearch] = React.useState(""),
    [tags, setTags] = React.useState([]),
    [sort, setSort] = React.useState("activity"),
    [creating, setCreating] = React.useState(memory.creating),
    [open, setOpen] = React.useState(null),
    [reply, setReply] = React.useState(memory.reply),
    replyEditor = React.useRef(null),
    [editing, setEditing] = React.useState(false),
    [threadMenu, setThreadMenu] = React.useState(false),
    [fullThread, setFullThread] = React.useState(false),
    [postContext, setPostContext] = React.useState(null),
    [error, setError] = React.useState("");
  React.useEffect(()=>{if(!sortMenu)return;const close=event=>{if(event.type==='keydown'&&event.key!=='Escape')return;if(event.type!=='keydown'&&event.target.closest('.forum-sort-wrap'))return;setSortMenu(false)};document.addEventListener('mousedown',close);window.addEventListener('keydown',close);return()=>{document.removeEventListener('mousedown',close);window.removeEventListener('keydown',close)}},[sortMenu]);
  React.useEffect(()=>{if(!threadMenu)return;const dismiss=event=>{if(event.type==='keydown'&&event.key!=='Escape')return;if(event.type!=='keydown'&&event.target.closest('.forum-thread-menu-wrap'))return;setThreadMenu(false)};document.addEventListener('mousedown',dismiss);window.addEventListener('keydown',dismiss);return()=>{document.removeEventListener('mousedown',dismiss);window.removeEventListener('keydown',dismiss)}},[threadMenu]);
  React.useEffect(()=>{if(!threadProfile)return;const close=event=>{if(event.type==='keydown'&&event.key!=='Escape')return;if(event.type==='mousedown'&&event.target.closest('.community-member-profile,.community-message-profile-button,.community-message-author,.mobile-profile-backdrop,.moderator-actions-shade'))return;setThreadProfile(null)};document.addEventListener('mousedown',close);window.addEventListener('keydown',close);window.addEventListener('mooted-close-mini-profiles',close);return()=>{document.removeEventListener('mousedown',close);window.removeEventListener('keydown',close);window.removeEventListener('mooted-close-mini-profiles',close)}},[threadProfile]);
  const openThreadProfile=(event,author)=>{const {member}=resolveCommunityProfile(detail,author),box=event.currentTarget.getBoundingClientRect();setThreadProfile(current=>String(current?.member.id)===String(member.id)?null:{member,left:Math.max(12,Math.min(innerWidth-312,box.left-312)),top:Math.max(12,Math.min(box.top-35,innerHeight-500)),anchorTop:box.top-12})};
  React.useEffect(()=>()=>{if(threadAttachment?.url)URL.revokeObjectURL(threadAttachment.url)},[threadAttachment?.url]);
  React.useEffect(()=>{replyImage.current=null;setThreadAttachment(null);setThreadImagePreview(false)},[open?.id]);
  const stageThreadImage=file=>{if(!file)return;const mediaError=chatMediaError(file,user);if(mediaError){setError(mediaError);return}replyImage.current=file;setThreadAttachment({file,name:file.name||'image.png',url:URL.createObjectURL(file)});setError('')};
  const permissions = data.permissions || detail?.permissions || {}, canCreate = Boolean(permissions.createForumPosts), canReply = Boolean(permissions.sendForumMessages);
  const load=React.useCallback(async()=>{try{const response=await fetch(`/api/channels/${channel.id}/forum-posts`),result=await response.json().catch(()=>({}));if(!response.ok||!Array.isArray(result.posts))throw new Error(result.error||'Could not load forum posts.');setData(result);setOpen(current=>current?result.posts.find(post=>post.id===current.id)||null:null);const view=document.querySelector('.mooted-forum');if(!document.hidden&&view&&getComputedStyle(view).visibility!=='hidden'){const read=await fetch(`/api/channels/${channel.id}/read`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({messageId:result.readMessageId})});if(read.ok)window.dispatchEvent(new CustomEvent('mooted-reads-updated',{detail:{channelId:channel.id}}))}}catch(error){setError(error.message)}},[channel.id]);
  const forumFetch=async(...args)=>{try{const response=await fetch(...args),data=await response.json().catch(()=>({}));if(!response.ok)setError(data.error||'This forum action could not be completed.');return {ok:response.ok,json:async()=>data}}catch{setError('Could not reach the server. Your draft has been kept.');return {ok:false,json:async()=>({error:'Could not reach the server.'})}}};
  React.useEffect(()=>{const id=linkedPost.current;if(id&&data.posts.some(post=>post.id===id)){setOpen(current=>current||data.posts.find(post=>post.id===id));if(memory.edit?.id===id)setEditing(true);linkedPost.current=null;}},[data.posts]);
  React.useEffect(()=>{memory.creating=creating;memory.reply=reply;if(open||!linkedPost.current)memory.openId=open?.id||null},[memory,creating,reply,open?.id]);
  const stopEditing=()=>{memory.edit=null;setEditing(false)};
  useLiveEffect(() => { load(); }, [load]);
  React.useEffect(()=>{let frame;const resume=()=>{if(document.hidden)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>load())};window.addEventListener('mooted-mobile-open-chat',resume);document.addEventListener('visibilitychange',resume);return()=>{cancelAnimationFrame(frame);window.removeEventListener('mooted-mobile-open-chat',resume);document.removeEventListener('visibilitychange',resume)}},[load]);
  React.useLayoutEffect(()=>{
    const list=threadMessages.current;
    if(!list||!open){threadScroll.current={id:null,follow:false,top:0};return}
    // A post with replies opens at the newest one, like any chat. One without starts at the top, ready to read.
    if(threadScroll.current.id!==open.id)threadScroll.current={id:open.id,follow:open.replies.length>0,top:0};
    list.scrollTop=threadScroll.current.follow?list.scrollHeight:list.scrollTop;
  },[open?.id,open?.replies?.length]);
  // Pictures and previews load after the post opens; stay at the newest reply while they do.
  React.useEffect(()=>{
    const list=threadMessages.current;if(!list||!open)return;
    const sizes=new ResizeObserver(()=>{if(threadScroll.current.follow)list.scrollTop=list.scrollHeight}),watch=()=>{for(const child of list.children)sizes.observe(child)},added=new MutationObserver(watch);
    sizes.observe(list);watch();added.observe(list,{childList:true});
    return()=>{sizes.disconnect();added.disconnect()};
  },[open?.id]);
  React.useEffect(()=>{if(!postContext)return;const close=()=>setPostContext(null),key=event=>event.key==='Escape'&&close();window.addEventListener('mousedown',close);window.addEventListener('blur',close);window.addEventListener('keydown',key);return()=>{window.removeEventListener('mousedown',close);window.removeEventListener('blur',close);window.removeEventListener('keydown',key)}},[postContext]);
  const timeAgo=value=>{const seconds=Math.max(0,(Date.now()-new Date(value.endsWith("Z")?value:value+"Z").getTime())/1000);return seconds<60?"Just now":seconds<3600?`${Math.floor(seconds/60)}m ago`:seconds<86400?`${Math.floor(seconds/3600)}h ago`:`${Math.floor(seconds/86400)}d ago`};
  const visible = data.posts.filter(post => (!pinsOnly||post.pinned) && (showOlder||post.pinned||Date.now()-new Date(post.lastActivityAt.endsWith("Z")?post.lastActivityAt:post.lastActivityAt+"Z").getTime()<(data.settings.hideAfterHours||168)*3600000) && (!search || `${post.title} ${post.content} ${(post.replies||[]).map(reply=>reply.content).join(" ")}`.toLowerCase().includes(search.toLowerCase())) && (!tags.length || tags.every(tag => post.tags.includes(tag)))).sort((a,b)=>a.pinned===b.pinned?sort==="newest"?localDate(b.createdAt)-localDate(a.createdAt):sort==="oldest"?localDate(a.createdAt)-localDate(b.createdAt):sort==="replies"?b.replyCount-a.replyCount:new Date(b.lastActivityAt)-new Date(a.lastActivityAt):Number(b.pinned)-Number(a.pinned));
  const create=async event=>{event.preventDefault();setError('');const form=new FormData(event.currentTarget);let options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:form.get('title'),content:form.get('content'),tags:form.getAll('tags')})};if(postImage.current){const body=new FormData();body.append('image',postImage.current);body.append('title',form.get('title'));body.append('content',form.get('content')||'');body.append('tags',JSON.stringify(form.getAll('tags')));options={method:'POST',body}}const response=await forumFetch(`/api/channels/${channel.id}/forum-posts${postImage.current?'/image':''}`,options),result=await response.json();if(response.ok){postImage.current=null;memory.compose=null;memory.creating=false;memory.openId=result.post.id;setCreating(false);setOpen(result.post);await load()}};
  const sendReply=async (event,override)=>{event.preventDefault();const content=override??reply;if(!content.trim()&&!replyImage.current)return;setError('');let options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,replyToId:replyingTo?.isForumPost?undefined:replyingTo?.id})};if(replyImage.current){const body=new FormData();body.append('image',replyImage.current,threadAttachment?.name||replyImage.current.name);body.append('content',content);if(replyingTo?.id&&!replyingTo?.isForumPost)body.append('replyToId',String(replyingTo.id));options={method:'POST',body}}const response=await forumFetch(`/api/forum-posts/${open.id}/replies${replyImage.current?'/image':''}`,options),result=await response.json();if(response.ok){threadScroll.current.follow=true;replyImage.current=null;setThreadAttachment(null);setThreadImagePreview(false);setOpen(result.post);setReply('');setReplyingTo(null);await load()}};
  const update = async (post, changes) => { setError(""); const response = await forumFetch(`/api/forum-posts/${post.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) }), result = await response.json(); if (response.ok) { setOpen(result.post); await load(); return true; } setError(result.error || "Could not update that post."); return false; };
  const follow = async post => { const response = await forumFetch(`/api/forum-posts/${post.id}/follow`, {method:"POST"}), result = await response.json(); if(response.ok){setOpen(current=>current?.id===post.id?({...current,following:result.following}):current);await load()} };
  const reactionContent=emoji=>{const custom=forumEmojiGroups.flatMap(group=>group.emojis||[]).find(item=>`:${item.communityId}_${item.name}:`===emoji);return custom?<img src={custom.url||custom.imageUrl} alt={custom.name}/>:<EmojiText text={emoji}/>};
  const reactToPost = async (post,emoji) => { const response=await forumFetch(`/api/forum-posts/${post.id}/react`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({emoji})}),result=await response.json();if(response.ok){setOpen(current=>current?.id===post.id?result.post:current);await load()} };
  const copyThreadLink = async post => { try{await navigator.clipboard.writeText(`${location.origin}/channels/${detail.community.publicId||detail.community.id}/${channel.publicId||channel.id}?forumPost=${post.id}`)}catch{setError("Could not copy the link. Clipboard access is unavailable.")} setThreadMenu(false); };
  const removePost=post=>setForumAction({title:'Delete post?',description:'This permanently deletes the post and its replies.',button:'Delete post',url:`/api/forum-posts/${post.id}`,method:'DELETE'});
  const editForumReply=item=>setForumAction({title:'Edit reply',edit:true,content:item.content,url:`/api/forum-replies/${item.id}`,method:'PATCH'});
  const deleteForumReply=item=>setForumAction({title:'Delete reply?',description:'This permanently deletes this reply.',button:'Delete reply',url:`/api/forum-replies/${item.id}`,method:'DELETE'});
  const setMuted=async value=>{const result=await forumFetch(`/api/forum-posts/${open.id}/preferences`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({muted:value})});if(result.ok){setOpen(current=>({...current,muted:value}));await load()}};
  const saveEdit = async event => { event.preventDefault(); const form = new FormData(event.currentTarget); if(await update(open,{title:form.get("title"),content:form.get("content"),tags:form.getAll("tags")}))stopEditing(); };
  const closeThread=()=>{stopEditing();setOpen(null);setFullThread(false);setThreadMenu(false);setReplyingTo(null);setReplyEmoji(false)};
  return <section className={`forum-view mooted-forum${channel.media?" media-channel":""}${open?" thread-open":""}${fullThread?" thread-full":""}`}>
    <header>{channel.media?<Images />:<MessageCircle />}<b>{channel.name}</b>{channel.topic&&<span>{channel.topic}</span>}</header>
    <div className="forum-toolbar"><div className="forum-search-create"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} type="search" aria-label="Search forum posts" placeholder={channel.media?"Search media…":"Search posts…"}/>{canCreate&&<button onClick={()=>{setError('');setCreating(true)}}>{channel.media?<Images/>:<MessageCircle/>}{channel.media?"Upload":"New post"}</button>}</div><div className="forum-sort-wrap"><button className="forum-sort-toggle" aria-expanded={sortMenu} onClick={()=>setSortMenu(value=>!value)}><SlidersHorizontal/>{channel.media?"Sort":"Sort & view"}<ChevronDown/></button>{sortMenu&&<div className="forum-sort-menu"><b>Sort by</b>{[['activity','Recently active'],['newest','Date posted']].map(([value,label])=><button key={value} onClick={()=>{setSort(value);setSortMenu(false)}}>{label}{sort===value&&<Check/>}</button>)}{!channel.media&&<b>View as</b>}{(channel.media?[]:[['list','List'],['gallery','Gallery']]).map(([value,label])=><button key={value} onClick={()=>{setViewLayout(value);setSortMenu(false)}}>{label}{(viewLayout||data.settings.defaultLayout||'list')===value&&<Check/>}</button>)}<button onClick={()=>{setSort('activity');setViewLayout(null);setSortMenu(false)}}>Reset to default</button></div>}</div></div>
    {creating&&<div className="forum-inline-compose"><ForumPostComposer media={Boolean(channel.media)} user={user} initialTitle={channel.media?"":search} tags={data.settings.tags||[]} requireTag={data.settings.requireTag} fileRef={postImage} onCreate={create} memory={memory} onClose={()=>{memory.compose=null;setCreating(false)}} error={error} EmojiPanel={ServerEmojiPicker} emojiGroups={forumEmojiGroups} communityId={detail.community.id}/></div>}
    {data.settings.guidelines && <section className="forum-guidelines" aria-label="Post guidelines"><div className="forum-guidelines-heading"><FileText/><div><b>Post guidelines</b><small>A few things to keep in mind before posting.</small></div></div><div className="forum-guidelines-content"><MessageMarkdown text={data.settings.guidelines}/></div></section>}
    {!!data.settings.tags?.length && <div className="forum-tags"><Tag/><button className={!tags.length?"active":""} onClick={()=>setTags([])}>All</button>{data.settings.tags.map(tag=><button key={tag} className={tags.includes(tag)?"active":""} onClick={()=>setTags(current=>current.includes(tag)?current.filter(x=>x!==tag):[...current,tag])}>{tag}</button>)}</div>}
    {error&&!open&&!creating&&<p className="forum-error" role="alert">{error}</p>}<main className={`forum-posts ${channel.media||(viewLayout||data.settings.defaultLayout) === "gallery" ? "gallery" : "list"}`}>
      {visible.map(post=><article className={`forum-post${channel.media?' media-tile':''}${open?.id===post.id?' active':''}`} key={post.id} role="button" tabIndex="0" onKeyDown={event=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();setOpen(post)}}} onClick={()=>setOpen(post)} onContextMenu={event=>{event.preventDefault();event.stopPropagation();setPostContext({post,x:event.clientX,y:event.clientY})}}>{post.imageUrl&&<ForumCardMedia src={post.imageUrl}/>}<div className="forum-card-content">{post.pinned&&<span className="forum-card-pinned"><Pin/>Pinned</span>}{post.title&&<h3>{post.title}</h3>}{channel.media?<div className="media-tile-author"><UserAvatar user={post.author} className="media-tile-avatar"/><span>{post.author.displayName}</span>{post.content&&<em><EmojiText text={post.content}/></em>}</div>:<p><b>{post.author.displayName}:</b> <EmojiText text={post.content}/></p>}{post.tags.length>0&&<div className="forum-card-tags">{post.tags.map(tag=><em key={tag}>{tag}</em>)}</div>}<div className="forum-card-meta">{(post.reactions||[]).map(reaction=><button key={reaction.emoji} className={reaction.reacted?'active':''} disabled={!permissions.addReactions} aria-label={`${reaction.reacted?'Remove':'Add'} ${reaction.emoji} reaction`} onClick={event=>{event.stopPropagation();reactToPost(post,reaction.emoji)}}>{reactionContent(reaction.emoji)} {formatNumber(reaction.count)}</button>)}<span><MessageCircle/>{post.replyCount}</span><span>{timeAgo(post.lastActivityAt)}</span>{post.locked&&<LockKeyhole/>}</div></div></article>)}
      {!visible.length&&<div className="forum-empty">{channel.media?<Images/>:<MessageCircle/>}<h2>{search||tags.length?"No posts found":"No posts yet"}</h2><p>{channel.media&&canCreate?"Share an image or video to start the gallery.":canCreate?"Start a discussion and give everyone a place to jump in.":"You can read discussions here when someone creates one."}</p></div>}
    </main>
    {postContext&&<div className="forum-card-context" style={{left:Math.min(postContext.x,window.innerWidth-230),top:Math.min(postContext.y,window.innerHeight-390)}} onMouseDown={event=>event.stopPropagation()}><section><button onClick={()=>{setOpen(postContext.post);setPostContext(null)}}><MessageCircle/>Open Post</button><button onClick={()=>{follow(postContext.post);setPostContext(null)}}><Bell/>{postContext.post.following?"Unfollow Post":"Follow Post"}</button></section>{postContext.post.canEdit&&<section><button onClick={()=>{setOpen(postContext.post);setEditing(true);setPostContext(null)}}><Pencil/>Edit Post</button></section>}{postContext.post.canManage&&<section><button onClick={()=>{update(postContext.post,{locked:!postContext.post.locked});setPostContext(null)}}><LockKeyhole/>{postContext.post.locked?"Reopen Post":"Close Post"}</button><button onClick={()=>{update(postContext.post,{pinned:!postContext.post.pinned});setPostContext(null)}}><Pin/>{postContext.post.pinned?"Unpin Post":"Pin Post"}</button></section>}<section><button onClick={()=>{copyThreadLink(postContext.post);setPostContext(null)}}><Link2/>Copy Link</button>{developerMode()&&<button onClick={()=>{navigator.clipboard.writeText(String(postContext.post.id));setPostContext(null)}}><Snowflake/>Copy Thread ID</button>}</section>{postContext.post.canEdit&&<section><button className="danger" onClick={()=>{removePost(postContext.post);setPostContext(null)}}><Trash2/>Delete Post</button></section>}</div>}

    {open&&<div className={`forum-thread-dock${fullThread?" full":""}`}><section className="forum-thread"><header><button type="button" className="forum-thread-back" aria-label="Back to posts" onClick={closeThread}><ArrowLeft/></button><div><span>{open.tags.map(tag=><em key={tag}>{tag}</em>)}</span><h2>{channel.media?<Images aria-hidden="true"/>:<MessageCircle aria-hidden="true"/>}<span>{open.title||"Media post"}</span></h2></div><div className="forum-thread-menu-wrap"><button type="button" aria-label="Post options" title="Post options" aria-expanded={threadMenu} onClick={()=>setThreadMenu(value=>!value)}><MoreHorizontal/></button>{threadMenu&&<div className="forum-thread-menu"><section><button onClick={()=>{follow(open);setThreadMenu(false)}}><Bell/>{open.following?"Unfollow Post":"Follow Post"}</button><button className="forum-full-view" onClick={()=>{setFullThread(value=>!value);setThreadMenu(false)}}><Eye/>{fullThread?"Return to Split View":"Open in Full View"}</button></section><section><button onClick={()=>{setMuted(!open.muted);setThreadMenu(false)}}><Volume2/>{open.muted?"Unmute Post":"Mute Post"}</button><button onClick={()=>{setForumAction({title:"Post notifications",description:open.muted?"This post is muted. Unmute it to receive new-reply notifications when following.":"Following this post enables new-reply notifications. Mute it to stop them.",button:open.muted?"Unmute post":"Mute post",url:`/api/forum-posts/${open.id}/preferences`,method:"PATCH",body:{muted:!open.muted}});setThreadMenu(false)}}><Settings/>Notification Settings <ChevronDown/></button></section>{open.canEdit&&<section><button onClick={()=>{setEditing(true);setThreadMenu(false)}}><Pencil/>Edit Post</button>{open.canManage&&<button onClick={()=>{update(open,{pinned:!open.pinned});setThreadMenu(false)}}><Pin/>{open.pinned?"Unpin Post":"Pin Post"}</button>}</section>}<section><button onClick={()=>{setSearch(open.title);setThreadMenu(false)}}><Search/>Search</button><button onClick={()=>{setPinsOnly(value=>!value);setThreadMenu(false)}}><Pin/>Pins</button></section>{open.canManage&&<section><button onClick={()=>{update(open,{locked:!open.locked});setThreadMenu(false)}}><LockKeyhole/>{open.locked?"Reopen Post":"Close Post"}</button></section>}{open.canEdit&&<section><button className="danger" onClick={()=>removePost(open)}><Trash2/>Delete Post</button></section>}<section><button onClick={()=>copyThreadLink(open)}><Link2/>Copy Link</button>{developerMode()&&<button onClick={()=>{navigator.clipboard.writeText(String(open.id));setThreadMenu(false)}}><Snowflake/>Copy Thread ID</button>}</section></div>}</div><button type="button" className="forum-thread-close" title="Close post" aria-label="Close post" onClick={closeThread}><X/></button></header>
      <main ref={threadMessages} className="community-messages forum-thread-messages"
        onScroll={event=>{const list=event.currentTarget,scroll=threadScroll.current;if(list.scrollHeight-list.scrollTop-list.clientHeight<32)scroll.follow=true;else if(list.scrollTop<scroll.top-1)scroll.follow=false;scroll.top=list.scrollTop}}>
        <div className="forum-thread-heading">
          <span><MessageCircle aria-hidden="true"/></span>
          <div><small>{channel.name}</small><h1>{open.title||"Media post"}</h1></div>
        </div>
      {[{...open.author,id:open.id,userId:open.author.id,content:open.content,imageUrl:open.imageUrl,suppressEmbeds:open.suppressEmbeds,updatedAt:open.updatedAt,createdAt:open.createdAt,reactions:open.reactions||[],pinned:open.pinned,isForumPost:true},...open.replies].map((item,index,items)=>{const previous=items[index-1],newDay=!previous||localDate(previous.createdAt).toDateString()!==localDate(item.createdAt).toDateString(),member=detail.members?.find(member=>member.id===item.userId),grouped=!newDay&&!item.replyToId&&!item.isForumPost&&!previous?.isForumPost&&previous?.userId===item.userId&&localDate(item.createdAt)-localDate(previous.createdAt)<300000;return <React.Fragment key={`${item.isForumPost?'post':'reply'}-${item.id}`}>{newDay&&<div className="community-message-date"><span/>{localDate(item.createdAt).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<span/></div>}<CommunityMessage replyingToId={replyingTo?.id} message={{...member,...item,userId:item.userId,displayName:item.displayName||member?.displayName||open.author.displayName,avatarUrl:item.avatarUrl||member?.avatarUrl||'',grouped,reactions:item.reactions||[]}} apiBase={item.isForumPost?'/api/forum-posts':'/api/forum-replies'} idPrefix={item.isForumPost?'forum-post':'forum-reply'} reportTarget={item.isForumPost?{forumPostId:item.id}:{forumReplyId:item.id}} user={user} permissions={{...permissions,manageMessages:open.canManage}} reload={load} communityId={detail.community.id} communityIcon={detail.community.iconUrl} members={detail.members||[]} channels={detail.channels||[]} roles={detail.roles||[]} customEmojis={forumEmojiGroups.flatMap(group=>group.emojis||[])} onProfile={openThreadProfile} onReply={selected=>setReplyingTo(selected)}/>{index===0&&<div className="forum-follow-row"><button onClick={()=>follow(open)}><Bell/>{open.following?'Following':'Follow'}</button><button title="Copy link" onClick={()=>copyThreadLink(open)}><Link2/></button></div>}</React.Fragment>})}</main>{error&&<p className="forum-error">{error}</p>}{threadAttachment&&<div className="forum-thread-attachment"><AttachmentDraft attachment={threadAttachment} onPreview={()=>setThreadImagePreview(true)} onRename={name=>setThreadAttachment(current=>({...current,name}))} onRemove={()=>{replyImage.current=null;setThreadAttachment(null);setThreadImagePreview(false)}}/></div>}{replyingTo&&<div className="community-replying-bar"><span>Replying to {replyingTo.displayName}</span><button type="button" onClick={()=>setReplyingTo(null)}><X/></button></div>}{!canReply&&isTimedOut(selfMember)&&<TimeoutNotice until={selfMember.timeoutUntil} onEnd={()=>{reloadCommunity?.();window.dispatchEvent(new Event(LIVE_UPDATE_EVENT))}}/>}{canReply&&<form className="community-composer forum-reply-composer" onSubmit={sendReply}><button type="button" className="composer-attachment-trigger" title="Upload file" aria-label="Upload file" disabled={open.locked&&!open.canManage} onClick={()=>threadImageInput.current?.click()}><Plus/></button><input ref={threadImageInput} hidden type="file" accept={CHAT_MEDIA_ACCEPT} onChange={event=>{stageThreadImage(event.target.files[0]);event.target.value=""}}/><CommunityComposerInput inputRef={replyEditor} value={reply} onChange={setReply} onEditLast={()=>editLastMessage(['community:/api/forum-posts','community:/api/forum-replies'])} onPasteImage={stageThreadImage} disabled={open.locked&&!open.canManage} autoFocusKey={open.id} emojis={forumEmojiGroups.flatMap(group=>group.emojis||[])} members={detail.members||[]} channels={detail.channels||[]} roles={detail.roles||[]} massMentions={Boolean(detail.permissions?.mentionEveryone||detail.community.owner)} placeholder={open.locked&&!open.canManage?"This post is closed":`Message #${open.title||channel.name}`}/><TimestampButton editorRef={replyEditor} value={reply} onChange={setReply} disabled={open.locked&&!open.canManage}/><button type="button" className="composer-gif-button" aria-label="GIFs" data-composer-tooltip="GIFs" disabled={open.locked&&!open.canManage} onClick={()=>setReplyEmoji("gifs")}><ComposerGifIcon/></button><button type="button" className="composer-emoji-button" aria-label="Emoji" data-composer-tooltip="Emoji" disabled={open.locked&&!open.canManage} onClick={()=>setReplyEmoji("emoji")}><ComposerEmojiIcon/></button>
        <button type="submit" className="forum-send-reply" aria-label="Send reply" title="Send reply" disabled={open.locked&&!open.canManage||!reply.trim()&&!threadAttachment}><Send size={17}/></button>
      </form>}</section>{editing&&<div className="forum-modal-shade"><form className="forum-edit" onSubmit={saveEdit} onChange={event=>{const form=new FormData(event.currentTarget);memory.edit={id:open.id,title:form.get('title'),content:form.get('content'),tags:form.getAll('tags')}}}><header><h2>Edit post</h2><button type="button" onClick={stopEditing}><X/></button></header><label>POST TITLE<input name="title" defaultValue={memory.edit?.id===open.id?memory.edit.title:open.title} maxLength="100" required={!channel.media}/></label><label>MESSAGE<textarea name="content" defaultValue={memory.edit?.id===open.id?memory.edit.content:open.content} maxLength="4000" required/></label>{!!data.settings.tags?.length&&<fieldset><legend>TAGS</legend>{data.settings.tags.map(tag=><label key={tag}><input type="checkbox" name="tags" value={tag} defaultChecked={(memory.edit?.id===open.id?memory.edit.tags:open.tags).includes(tag)}/><span>{tag}</span></label>)}</fieldset>}<footer><button type="button" onClick={stopEditing}>Cancel</button><button>Save Changes</button></footer></form></div>}</div>}
    {replyEmoji&&open&&createPortal(<div className="forum-reaction-shade" onMouseDown={event=>{if(event.target===event.currentTarget)setReplyEmoji(false)}}><ServerEmojiPicker onClose={()=>setReplyEmoji(false)} initialTab={replyEmoji} className="forum-regular-reaction-menu" groups={forumEmojiGroups} communityId={detail.community.id} onPick={(emoji,meta)=>{if(meta?.gif){sendReply({preventDefault(){}},meta.gif.url);setReplyEmoji(false);return}setReply(value=>value+emoji);setReplyEmoji(false)}}/></div>,document.body)}
    {reactionPost&&createPortal(<div className="forum-reaction-shade" onMouseDown={event=>{if(event.target===event.currentTarget)setReactionPost(null)}}><section className="forum-reaction-picker" role="dialog" aria-modal="true" aria-label="React to post"><header><b>React to post</b><button aria-label="Close reaction picker" onClick={()=>setReactionPost(null)}><X/></button></header><ServerEmojiPicker onClose={()=>setReactionPost(null)} className="forum-regular-reaction-menu" groups={forumEmojiGroups} communityId={detail.community.id} communityIcon={detail.community.iconUrl} onPick={(emoji,meta)=>{if(meta?.gif)return;reactToPost(reactionPost,emoji);setReactionPost(null)}}/></section></div>,document.body)}
    {forumAction&&<ForumActionDialog action={forumAction} onClose={()=>setForumAction(null)} onSave={async content=>{const response=await forumFetch(forumAction.url,{method:forumAction.method,headers:{'Content-Type':'application/json'},body:forumAction.edit?JSON.stringify({content}):forumAction.body?JSON.stringify(forumAction.body):undefined});if(!response.ok)throw new Error((await response.json()).error||'Could not save the change.');await load()}}/>}
    {threadImagePreview&&threadAttachment&&createPortal(<ImageLightbox src={threadAttachment.url} onClose={()=>setThreadImagePreview(false)}/>,document.body)}
    {threadProfile&&createPortal(<div className="community-mode forum-profile-layer"><CommunityMemberProfile member={resolveCommunityProfile(detail,threadProfile.member).member} allRoles={detail.roles||[]} community={detail.community} permissions={detail.permissions} currentUser={user} position={threadProfile} reloadCommunity={reloadCommunity||load} close={()=>setThreadProfile(null)}/></div>,document.body)}
  </section>;
}

function CommunityModal({ onClose, onCreated }) {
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

function useMobileChannelActions(detail,setContext){
  React.useEffect(()=>{const open=event=>{if(String(event.detail?.communityId)!==String(detail.community.id))return;const channel=detail.channels.find(item=>String(item.id)===String(event.detail.channelId));if(channel)setContext({channel,left:0,top:0})};const dismiss=()=>setContext(null);window.addEventListener('mooted-dismiss-mobile-overlays',dismiss);window.addEventListener('mooted-mobile-channel-actions',open);return()=>{window.removeEventListener('mooted-dismiss-mobile-overlays',dismiss);window.removeEventListener('mooted-mobile-channel-actions',open)}},[detail.community.id,detail.channels]);
}

function LegacyCommunitySidebar({
  currentUser,
  detail,
  selectedChannel,
  onChannel,
  reload,
}) {
  const [menu, setMenu] = React.useState(false),
    [eventsOpen, setEventsOpen] = React.useState(false),
    [settings, setSettings] = React.useState(false),
    [creator, setCreator] = React.useState(null),
    [invite, setInvite] = React.useState(false),
    [channelSettings, setChannelSettings] = React.useState(null),
    [duplicateChannel, setDuplicateChannel] = React.useState(null),
    [categorySettings, setCategorySettings] = React.useState(null),
    [preference, setPreference] = React.useState(null),
    [context, setContext] = React.useState(null);
  useMobileChannelActions(detail,setContext);
  const categories = detail.categories || [];
  const uncategorized = detail.channels.filter(
    (channel) => !channel.categoryId,
  ).sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||a.position-b.position);
  const mayManage =
    detail.community.owner ||
    detail.permissions?.manageCommunity ||
    detail.permissions?.manageChannels ||
    detail.permissions?.manageRoles ||
    detail.permissions?.viewAuditLog ||
    detail.permissions?.manageTemplates;
  const mayManageChannels =
    detail.community.owner || detail.permissions?.manageChannels;
  React.useEffect(() => {
    const close = () => setContext(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  React.useEffect(() => {
    if (!menu) return;
    const close = (event) => {
      if (!event.target.closest(".community-dropdown,.community-name,.server-scrolled-header,.community-sidebar-banner-art"))
        setMenu(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu]);
  React.useEffect(() => {
    const action = (event) => {
      const type = event.detail;
      if (
        type === "invite" &&
        (detail.community.owner || detail.permissions?.createInvites)
      )
        setInvite(true);
      if (type === "settings" && mayManage) setSettings(true);
      if (type === "channel" && mayManageChannels) setCreator("channel");
      if (type === "category" && mayManageChannels) setCreator("category");
      if (["notifications", "privacy", "profile"].includes(type))
        setPreference(type);
    };
    window.addEventListener("community-action", action);
    return () => window.removeEventListener("community-action", action);
  }, [
    detail.community.owner,
    detail.permissions,
    mayManage,
    mayManageChannels,
  ]);
  const openChannelContext = (event, channel) => {
    event.preventDefault();
    event.stopPropagation();
    setContext({ channel, left: event.clientX, top: event.clientY });
  };
  const openCategoryContext = (event, category) => {
    event.preventDefault();
    event.stopPropagation();
    setContext({ category, left: event.clientX, top: event.clientY });
  };
  React.useEffect(() => {
    if (!detail.permissions?.moveMembers && !detail.community.owner) return;
    const cleanups = [];
    for (const channel of detail.channels.filter(
      (item) => item.kind === "voice",
    )) {
      const rows = [...document.querySelectorAll(".community-channel-row")],
        row = rows.find(
          (item) =>
            item
              .querySelector(":scope>button:first-child")
              ?.textContent.trim() === channel.name,
        );
      if (!row) continue;
      const participants =
        String(voiceCall?.channel.id) === String(channel.id)
          ? voiceState?.participants || []
          : channel.voiceParticipants || [];
      [...row.querySelectorAll(".voice-channel-members>button")].forEach(
        (button, index) => {
          const participant = participants[index];
          if (!participant) return;
          button.draggable = true;
          button.classList.add("voice-member-draggable");
          const start = (event) => {
            event.stopPropagation();
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData(
              "application/mooted-voice-peer",
              participant.peerId,
            );
            event.dataTransfer.setData("text/plain", participant.displayName);
          };
          button.addEventListener("dragstart", start);
          cleanups.push(() => button.removeEventListener("dragstart", start));
        },
      );
      const over = (event) => {
        if (
          event.dataTransfer.types.includes("application/mooted-voice-peer")
        ) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          row.classList.add("voice-member-drop-target");
        }
      };
      const leave = () => row.classList.remove("voice-member-drop-target");
      const drop = async (event) => {
        const peerId = event.dataTransfer.getData(
          "application/mooted-voice-peer",
        );
        if (!peerId) return;
        event.preventDefault();
        leave();
        const response = await fetch("/api/voice/move", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ peerId, channelId: channel.id }),
        });
        if (response.ok)
          window.dispatchEvent(
            new CustomEvent("mooted-toast", {
              detail: {
                title: "Member moved",
                message: `Moved to ${channel.name}.`,
              },
            }),
          );
        else
          window.dispatchEvent(
            new CustomEvent("mooted-toast", {
              detail: {
                title: "Could not move member",
                message:
                  (await response.json().catch(() => ({}))).error ||
                  "Try again.",
              },
            }),
          );
        await reload();
      };
      row.addEventListener("dragover", over);
      row.addEventListener("dragleave", leave);
      row.addEventListener("drop", drop);
      cleanups.push(() => {
        row.removeEventListener("dragover", over);
        row.removeEventListener("dragleave", leave);
        row.removeEventListener("drop", drop);
      });
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [
    detail.channels,
    detail.permissions?.moveMembers,
    detail.community.owner,
    voiceCall?.channel.id,
    voiceState?.participants,
    reload,
  ]);
  return (
    <>
      <div
        className={`community-identity${detail.community.bannerUrl ? " has-banner" : ""}`}
        style={
          detail.community.bannerUrl
            ? { "--community-banner": `url(${detail.community.bannerUrl})` }
            : undefined
        }
      >
        {detail.community.bannerUrl&&<HoverBannerVar as="button" type="button" className="community-sidebar-banner-art" src={detail.community.bannerUrl} host=".community-identity" name="--community-banner" aria-label={`Open ${detail.community.name} server menu`} onClick={()=>setMenu(value=>!value)} aria-expanded={menu}/>}
        <button
          className="community-name"
          onClick={() => setMenu((value) => !value)}
          onContextMenu={(event) => {
            event.preventDefault();
            setMenu(true);
          }}
        >
          {detail.community.verified ? (
            <i className="verified-community-mark">
              <img
                src="/verified-community-badge.png"
                alt="Verified community"
              />
              <small>Verified community</small>
            </i>
          ) : (
            detail.community.discoverable && (
              <i className="verified-community-mark">
                <img
                  src="/discoverable-community-badge.png"
                  alt="Discoverable community"
                />
                <small>Discoverable community</small>
              </i>
            )
          )}
          <span>{detail.community.name}</span>
          <ChevronDown className={menu ? "open" : ""} />
        </button>
        {<div className="community-sidebar-banner-meta">{Number(detail.community.memberCount??detail.members?.length??0).toLocaleString('en-GB')} {Number(detail.community.memberCount??detail.members?.length??0)===1?'member':'members'}<span aria-hidden="true">·</span><span className="community-banner-status">{communityStatus(detail.community)}</span></div>}
      </div>
      {menu && (
        <CommunityMenu detail={detail} userId={currentUser?.id} onClose={()=>setMenu(false)} onProfile={()=>{setPreference("profile");setMenu(false)}} onRefresh={reload}>
          {(detail.community.owner || detail.permissions?.createInvites) && (
            <button
              onClick={() => {
                setInvite(true);
                setMenu(false);
              }}
            >
              <UserPlus />
              Invite members
            </button>
          )}
          {mayManage && (
            <button
              onClick={() => {
                setSettings(true);
                setMenu(false);
              }}
            >
              <Settings />
              Community settings
            </button>
          )}
          {mayManageChannels && (
            <>
              <button
                onClick={() => {
                  setCreator("channel");
                  setMenu(false);
                }}
              >
                <Hash />
                Create channel
              </button>
              <button
                onClick={() => {
                  setCreator("category");
                  setMenu(false);
                }}
              >
                <Folder />
                Create category
              </button>
            </>
          )}
          <hr />
          <button
            onClick={() => {
              setPreference("notifications");
              setMenu(false);
            }}
          >
            <Activity />
            Notification settings
          </button>
          <button
            onClick={() => {
              setPreference("privacy");
              setMenu(false);
            }}
          >
            <Shield />
            Privacy settings
          </button>
          <button className="danger"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("mooted-report-community",{detail:detail.community}));
              setMenu(false);
            }}
          >
            <Flag />
            Report community
          </button>
        </CommunityMenu>
      )}
      <div className="community-channel-list">
        <button
          className={`members-shortcut ${selectedChannel === "members" ? "active" : ""}`}
          onClick={() => onChannel("members")}
        >
          <Users />
          Members<span>{formatNumber(detail.members.length)}</span>
        </button>
        {false&&<section><div className="channel-favourites-heading">★ Favourites</div>{detail.channels.filter(channel=>channel.favourite).map(channel=><div className="community-channel-row" key={channel.id} onContextMenu={event=>openChannelContext(event,channel)}><button onClick={()=>onChannel(channel.id)}><Star size={16}/>{channel.name}</button></div>)}</section>}
        {categories.map((category) => (
          <section
            className="community-category"
            key={category.id}
            onContextMenu={(event) => openCategoryContext(event, category)}
          >
            <header>
              {category.name}{" "}
              {mayManageChannels && (
                <button
                  aria-label={`Create channel in ${category.name}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setCreator({ type: "channel", categoryId: category.id });
                  }}
                >
                  <Plus />
                </button>
              )}
            </header>
            {detail.channels
              .filter((channel) => channel.categoryId === category.id)
              .sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||a.position-b.position)
              .map((channel) => (
                <div
                  className={"community-channel-row"+(selectedChannel === channel.id ? " channel-selected" : "")+(channel.mentionCount > 0 ? " has-mentions" : "")}
                  key={channel.id}
                  onContextMenu={(event) => openChannelContext(event, channel)}
                >
                  <button
                    className={selectedChannel === channel.id ? "active" : ""}
                    onClick={() =>
                      channel.kind === "link"
                        ? openExternalLink(channel.linkUrl)
                        : onChannel(channel.id)
                    }
                  >
                    <span className="community-channel-icon"><ChannelIcon channel={channel} defaultIcon={<RulesChannelIcon/>} rules={Number(detail.community.settings?.rulesChannelId)===Number(channel.id)}/>
                      {channel.private && channel.kind !== "link" && (
                        <i className="channel-private-lock" aria-label="Private channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M7 8V6a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1Zm2 0h6V6a3 3 0 0 0-6 0v2Z"/></svg></i>
                      )}
                    </span>
                    {channel.name}
                    <ChannelTypingIndicator channelId={channel.id} Avatar={UserAvatar} />
                    {channel.mentionCount > 0 && (
                      <em className="channel-mention-badge">
                        {channel.mentionCount > 99
                          ? "99+"
                          : channel.mentionCount}
                      </em>
                    )}
                  </button>
                  {(detail.community.owner || detail.permissions?.createInvites) && (
  <button type="button" className="channel-cog channel-invite" title="Invite members" aria-label={`Invite members to ${channel.name}`} onClick={() => setInvite(true)}><UserPlus /></button>
)}
                  {mayManageChannels && (
                    <button
                      className="channel-cog"
                      title="Channel settings"
                      onClick={() => setChannelSettings(channel)}
                    >
                      <Settings />
                    </button>
                  )}
                </div>
              ))}
          </section>
        ))}
        {uncategorized.length > 0 && (
          <section>
            <header>CHANNELS</header>
            {uncategorized.map((channel) => (
              <div
                className={"community-channel-row"+(selectedChannel === channel.id ? " channel-selected" : "")+(channel.mentionCount > 0 ? " has-mentions" : "")}
                key={channel.id}
                onContextMenu={(event) => openChannelContext(event, channel)}
              >
                <button
                  className={selectedChannel === channel.id ? "active" : ""}
                  onClick={() => onChannel(channel.id)}
                >
                  <span className="community-channel-icon"><ChannelIcon channel={channel} defaultIcon={<RulesChannelIcon/>} rules={Number(detail.community.settings?.rulesChannelId)===Number(channel.id)}/>
                    {channel.private && (
                      <i className="channel-private-lock" aria-label="Private channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M7 8V6a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1Zm2 0h6V6a3 3 0 0 0-6 0v2Z"/></svg></i>
                    )}
                  </span>
                  {channel.name}
                  <ChannelTypingIndicator channelId={channel.id} Avatar={UserAvatar} />
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
      {context?.channel && (
<ChannelActionMenu channel={context.channel} communityId={detail.community.id} position={{left:context.left,top:context.top}} onClose={()=>setContext(null)} onInvite={()=>{setInvite(context.channel);setContext(null)}} extras={<ChannelExtraOptions channel={context.channel} detail={detail} onClose={()=>setContext(null)} onUpdated={reload} onInvite={()=>{setInvite(context.channel);setContext(null)}}/>}>
          <button
            onClick={() => {
              onChannel(context.channel.id);
              window.dispatchEvent(new Event('mooted-mobile-open-chat'));
              setContext(null);
            }}
          >
            <Hash />
            Open channel
          </button>
          <button>
            <Activity />
            Notification settings
          </button>
          {developerMode() && <button
            onClick={() => {
              navigator.clipboard?.writeText(String(context.channel.id));
              setContext(null);
            }}
          >
            <Copy />
            Copy channel ID
          </button>}
          {mayManageChannels && (
            <>
              <hr />
              <button
                onClick={() => {
                  setChannelSettings(context.channel);
                  setContext(null);
                }}
              >
                <Settings />
                Edit channel
              </button>
              <button onClick={() => {setDuplicateChannel(context.channel);setContext(null)}}><Copy/>Duplicate channel</button>
              <button
                onClick={() => {
                  setCreator({
                    type: "channel",
                    categoryId: context.channel.categoryId,
                  });
                  setContext(null);
                }}
              >
                <Plus />
                Create channel
              </button>
            </>
          )}
        </ChannelActionMenu>
      )}
      {context?.category && (
        <div
          className="server-context-menu"
          style={{ left: context.left, top: context.top }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button
            onClick={() => {
              setCreator({ type: "channel", categoryId: context.category.id });
              setContext(null);
            }}
          >
            <Plus />
            Create channel
          </button>
          {developerMode() && <button
            onClick={() => {
              navigator.clipboard?.writeText(String(context.category.id));
              setContext(null);
            }}
          >
            <Copy />
            Copy category ID
          </button>}
          {mayManageChannels && (
            <>
              <hr />
              <button
                onClick={() => {
                  setCategorySettings(context.category);
                  setContext(null);
                }}
              >
                <Pencil />
                Edit category
              </button>
              <button
                className="danger"
                onClick={async () => {
                  const category = context.category;
                  setContext(null);
                  if (await deleteCategory(category, detail.channels.filter((channel) => channel.categoryId === category.id).length)) reload();
                }}
              >
                <Trash2 />
                Delete category
              </button>
            </>
          )}
        </div>
      )}
      {duplicateChannel && mayManageChannels && <DuplicateChannelModal channel={duplicateChannel} onClose={()=>setDuplicateChannel(null)} onDone={async created=>{setDuplicateChannel(null);await reload();onChannel(created.id)}}/>}
      {creator && mayManageChannels && (
        <CommunityCreateModal
          detail={detail}
          initial={typeof creator === "object" ? creator : { type: creator }}
          onClose={() => setCreator(null)}
          onDone={async () => {
            setCreator(null);
            await reload();
          }}
        />
      )}
      {invite && (
        <CommunityInviteModal
          detail={detail}
          initialChannelId={typeof invite === "object" ? invite?.id : undefined}
          onClose={() => setInvite(false)}
        />
      )}
      {settings && (
        <CommunitySettingsModal
          detail={detail}
          onClose={() => setSettings(false)}
          onMembers={() => {setSettings(false);onChannel('members');}}
          reload={reload}
        />
      )}
      {channelSettings && (
        <ChannelSettings userId={currentUser?.id} Avatar={UserAvatar}
          channel={channelSettings}
          detail={detail}
          onClose={async () => {
            setChannelSettings(null);
            await reload();
          }}
          onDone={async () => {
            setChannelSettings(null);
            await reload();
          }}
        />
      )}
      {categorySettings && (
        <CategorySettings userId={currentUser?.id} Avatar={UserAvatar} category={categorySettings} detail={detail} onClose={() => setCategorySettings(null)} onDone={async (result) => { if (!result?.keepOpen) setCategorySettings(null); await reload(); }}/>
      )}
      {preference && (
        <CommunityPreferenceModal
          type={preference}
          detail={detail}
          onClose={() => setPreference(null)}
        />
      )}
    </>
  );
}

// A server context-menu action waiting for that server's sidebar to mount (set when right-clicking a server that is not open).
let queuedCommunityAction=null;
function CommunitySidebar({
  unreadChannelIds=[],
  detail,
  currentUser,
  selectedChannel,
  onChannel,
  reload,
  onLeave,
  onDeleted,
  voiceCall,
  voiceState,
}) {
  const identityRef = React.useRef(null),
    channelListRef = React.useRef(null);
  const mobile=useMobileAppSheet();
  const [sortingChannels,setSortingChannels]=React.useState(false);
  const [channelOrderSaving,setChannelOrderSaving]=React.useState(false);
  React.useEffect(()=>setSortingChannels(false),[detail.community.id,mobile]);
  const [menu, setMenu] = React.useState(false),
    [eventsOpen, setEventsOpen] = React.useState(false),
    [settings, setSettings] = React.useState(false),
    [creator, setCreator] = React.useState(null),
    [invite, setInvite] = React.useState(false),
    [channelSettings, setChannelSettings] = React.useState(null),
    [duplicateChannel, setDuplicateChannel] = React.useState(null),
    [categorySettings, setCategorySettings] = React.useState(null),
    [preference, setPreference] = React.useState(null),
    [context, setContext] = React.useState(null),
    [dragged, setDragged] = React.useState(null),
    [draggedCategory, setDraggedCategory] = React.useState(null),
    [dropTarget, setDropTarget] = React.useState(null);
  useMobileChannelActions(detail,setContext);
  const collapseStorageKey = `mooted:collapsed-categories:${detail.community.id}`;
  const mutedStorageKey = `mooted:hide-muted-channels:${detail.community.id}`;
  const [hideMutedChannels, setHideMutedChannels] = React.useState(
    () =>
      localStorage.getItem(
        `mooted:hide-muted-channels:${detail.community.id}`,
      ) === "1",
  );
  const [collapsedCategories, setCollapsedCategories] = React.useState(() => {
    try {
      return new Set(
        JSON.parse(
          localStorage.getItem(
            `mooted:collapsed-categories:${detail.community.id}`,
          ) || "[]",
        ),
      );
    } catch {
      return new Set();
    }
  });
  React.useEffect(()=>{if(channelListRef.current)channelListRef.current.scrollTop=0},[detail.community.id]);
  React.useEffect(()=>{
    const list=channelListRef.current,identity=identityRef.current;
    if(!list||!identity)return;
    const update=()=>{
      const distance=Math.max(1,identity.offsetHeight),progress=Math.min(1,list.scrollTop/distance);
      list.style.setProperty('--server-header-progress',String(progress));
      list.classList.toggle('server-header-visible',list.scrollTop>=distance);
    };
    const observer=new ResizeObserver(update);observer.observe(identity);
    list.addEventListener('scroll',update,{passive:true});update();
    return()=>{observer.disconnect();list.removeEventListener('scroll',update)};
  },[detail.community.id,detail.community.bannerUrl]);

  const mayManage =
    detail.community.owner ||
    detail.permissions?.manageCommunity ||
    detail.permissions?.manageChannels ||
    detail.permissions?.manageRoles ||
    detail.permissions?.viewAuditLog ||
    detail.permissions?.manageTemplates;
  const mayManageChannels =
    detail.community.owner || detail.permissions?.manageChannels;
  const canViewMembersTab =
    detail.community.owner || detail.permissions?.manageCommunity;
  const channelIsVisible = (channel) => (!hideMutedChannels || !channel.muted);
  const uncategorized = detail.channels
    .filter((channel) => !channel.categoryId && channelIsVisible(channel))
    .sort((a, b) => Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) || a.position-b.position);
  // Top-level categories, each with the categories inside it as `children`.
  const categories = categoryTree((detail.categories || []).map((category) => ({
    ...category,
    channels: detail.channels
      .filter(
        (channel) =>
          channel.categoryId === category.id && channelIsVisible(channel),
      )
      .sort((a, b) => Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) || a.position-b.position),
  })));
  for (const category of categories.flatMap((item) => [item, ...item.children])) category.items = categoryItems(category.channels, category.children);
  React.useEffect(() => {
    const close = () => setContext(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  React.useEffect(() => {
    try {
      setCollapsedCategories(
        new Set(JSON.parse(localStorage.getItem(collapseStorageKey) || "[]")),
      );
    } catch {
      setCollapsedCategories(new Set());
    }
  }, [collapseStorageKey]);
  React.useEffect(
    () => setHideMutedChannels(localStorage.getItem(mutedStorageKey) === "1"),
    [mutedStorageKey],
  );
  React.useEffect(() => {
    if (!menu) return;
    const close = (event) => {
      if (!event.target.closest(".community-dropdown,.community-name,.server-scrolled-header,.community-sidebar-banner-art"))
        setMenu(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu]);
  React.useEffect(() => {
    const action = (event) => {
      const type = event.detail;
      if (
        type === "invite" &&
        (detail.community.owner || detail.permissions?.createInvites)
      )
        setInvite(true);
      if (type === "settings" && mayManage) setSettings(true);
      if (type === "channel" && mayManageChannels)
        setCreator({ type: "channel" });
      if (type === "category" && mayManageChannels)
        setCreator({ type: "category" });
      if (["notifications", "privacy", "profile"].includes(type))
        setPreference(type);
    };
    window.addEventListener("community-action", action);
    return () => window.removeEventListener("community-action", action);
  }, [
    detail.community.owner,
    detail.permissions,
    mayManage,
    mayManageChannels,
  ]);
  React.useEffect(() => {
    const queued = queuedCommunityAction;
    if (!queued || queued.id !== String(detail.community.id)) return;
    queuedCommunityAction = null;
    window.dispatchEvent(new CustomEvent("community-action", { detail: queued.action }));
  }, [detail.community.id]);
  const openContext = (event, value) => {
    event.preventDefault();
    event.stopPropagation();
    const app = event.currentTarget.closest(".mooted-app"),
      bounds = app?.getBoundingClientRect(),
      scale = app?.offsetWidth ? bounds.width / app.offsetWidth : 1;
    setContext({
      ...value,
      left: (event.clientX - (bounds?.left || 0)) / scale + 3,
      top: (event.clientY - (bounds?.top || 0)) / scale + 3,
    });
  };
  const toggleCategory = (categoryId) =>
    setCollapsedCategories((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      localStorage.setItem(collapseStorageKey, JSON.stringify([...next]));
      return next;
    });
  const reorder = async (target, categoryId, after = false, moving = dragged) => {
    if (!moving || moving.id === target?.id) {
      setDragged(null);
      setDropTarget(null);
      return;
    }
    const group = detail.channels
      .filter(
        (channel) =>
          (channel.categoryId || null) === (categoryId || null) &&
          channel.id !== moving.id,
      )
      .sort((a, b) => Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) || a.position-b.position);
    let index = target
      ? group.findIndex((channel) => channel.id === target.id)
      : group.length;
    if (index < 0) index = group.length;
    if (after) index += 1;
    group.splice(index, 0, { ...moving, categoryId });
    try{
    const response=await fetch(`/api/communities/${detail.community.id}/channels/reorder`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        draggedId: moving.id,
        categoryId,
        orderedIds: group.map((channel) => channel.id),
      }),
    });
    if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||"Could not reorder channels.");
    await reload();
    }catch(error){
      window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not reorder channels',message:error.message,tone:'warning'}}));
    }finally{setDragged(null);setDropTarget(null)}
  };
  const findSortChannel=id=>detail.channels.find(channel=>String(channel.id)===id);
  // Channels and the categories inside a category share one order. A target is a channel id, `category-<id>` (an inner
  // category), `end-<id>` (the bottom of a category) or `uncategorized`.
  const innerCategories=categories.flatMap(category=>category.children);
  const findInnerCategory=id=>innerCategories.find(category=>`category-${category.id}`===id);
  const placeFor=target=>{
    if(target.startsWith('end-')){const parent=categories.find(category=>`end-${category.id}`===target);return parent&&{parent}}
    const inner=findInnerCategory(target);
    if(inner)return {parent:inner.parent,key:target};
    const channel=findSortChannel(target);
    return channel&&{parent:categories.find(category=>category.id===channel.categoryId),key:`channel-${channel.id}`,channel};
  };
  const placeInCategory=async(parent,key,targetKey,after)=>{
    const keys=categoryItems(detail.channels.filter(channel=>channel.categoryId===parent.id),parent.children).map(item=>item.key).filter(item=>item!==key);
    const index=targetKey?keys.indexOf(targetKey):-1;
    keys.splice(index<0?keys.length:index+(after?1:0),0,key);
    setChannelOrderSaving(true);
    try{
      const response=await fetch(`/api/categories/${parent.id}/order`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:keys})});
      if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Check your connection and try again.');
      await reload();
    }catch(error){
      window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not change the order',message:error.message,tone:'warning'}}));
    }finally{setChannelOrderSaving(false);setDragged(null);setDraggedCategory(null);setDropTarget(null)}
  };
  const canDropChannel=(id,target)=>{
    if(!mayManageChannels||channelOrderSaving)return false;
    // An inner category moves freely within the one around it, and never out of it by dragging.
    if(id.startsWith('category-')){const inner=findInnerCategory(id),place=placeFor(target);return Boolean(inner&&place?.parent?.id===inner.parent.id&&!place.channel?.pinned)}
    const moving=findSortChannel(id);
    if(!moving)return false;
    if(target==="uncategorized")return moving.categoryId!=null;
    const place=placeFor(target);
    return place?.channel?Boolean(moving.pinned)===Boolean(place.channel.pinned):Boolean(place)&&!moving.pinned;
  };
  const moveSortedChannel=async(id,target,after)=>{
    if(!canDropChannel(id,target))return;
    const place=target==="uncategorized"?null:placeFor(target);
    if(place?.parent?.children.length)return placeInCategory(place.parent,id.startsWith('category-')?id:`channel-${id}`,place.key,after);
    setChannelOrderSaving(true);
    try{await reorder(place?.channel||null,place?.channel?.categoryId||null,Boolean(place)&&after,findSortChannel(id))}
    finally{setChannelOrderSaving(false)}
  };
  const channelDrag=usePointerReorder(moveSortedChannel,canDropChannel);
  const channelSortActive=sortingChannels&&mayManageChannels;
  const reorderChannelWithKeys=(event,id)=>{
    if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
    event.preventDefault();
    const rows=[...event.currentTarget.closest('[data-sort-list]').querySelectorAll('[data-sort-id]')];
    const ids=rows.map(row=>row.dataset.sortId).filter(target=>canDropChannel(String(id),target));
    const down=event.key==='ArrowDown';
    const target=ids[ids.indexOf(String(id))+(down?1:-1)];
    if(target)moveSortedChannel(String(id),target,down);
  };
  // Where a dragged category would land on this one: before, after, or inside it. Null leaves it to the category around.
  const categoryDropZone = (event, category) => {
    const moving = draggedCategory;
    if (!moving || moving.id === category.id) return null;
    // A category with others inside cannot go inside one, and an inner one stays in the category it is in.
    if (category.parent ? moving.children.length || (moving.parent && moving.parent.id !== category.parent.id) : moving.parent) return null;
    const box = event.currentTarget.getBoundingClientRect(),
      header = event.currentTarget.querySelector(":scope>header").getBoundingClientRect(),
      place = (event.clientY - header.top) / header.height;
    if (!category.parent && !moving.children.length && place > 0.3 && place < (box.height > header.height * 1.5 ? 1 : 0.7)) return "inside";
    return event.clientY > box.top + box.height / 2 ? "after" : "before";
  };
  const dropCategory = async (target, zone) => {
    const key = `category-${draggedCategory.id}`;
    if (target.parent) return placeInCategory(target.parent, key, `category-${target.id}`, zone === "after");
    if (zone === "inside") {
      if (collapsedCategories.has(target.id)) toggleCategory(target.id);
      return placeInCategory(target, key);
    }
    return reorderCategory(target, zone === "after");
  };
  const reorderCategory = async (target, after = false) => {
    const order = (detail.categories || []).map((item) => item.id).filter((id) => id !== draggedCategory.id);
    order.splice(order.indexOf(target.id) + (after ? 1 : 0), 0, draggedCategory.id);
    setDraggedCategory(null);
    setDropTarget(null);
    const response = await fetch(`/api/communities/${detail.community.id}/categories/reorder`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: order }),
    }).catch(() => null);
    if (!response?.ok) window.dispatchEvent(new CustomEvent("mooted-toast", { detail: { title: "Could not move the category", message: "Check your connection and try again.", tone: "warning" } }));
    await reload();
  };
  // A dragged channel can go before or after an inner category as well as into it.
  const besideInnerCategory = (event, category) => {
    if (!category.parent || !canDropChannel(String(dragged.id), `category-${category.id}`)) return null;
    const header = event.currentTarget.querySelector(":scope>header").getBoundingClientRect(),
      place = (event.clientY - header.top) / header.height;
    if (place < 0.35) return "before";
    return place > 0.65 && place <= 1.2 && collapsedCategories.has(category.id) ? "after" : null;
  };
  const unreadChannels=new Set(unreadChannelIds.map(String));
  const channelDropIsAfter=(event)=>{
    const {top,height}=event.currentTarget.getBoundingClientRect();
    return event.clientY>top+height/2;
  };
  const draggedItem = dragged ? String(dragged.id) : draggedCategory?.parent ? `category-${draggedCategory.id}` : null;
  const categorySection = (category) => {
    const collapsed = !channelSortActive && collapsedCategories.has(category.id),
      channelDragged = (event) => !draggedCategory && dragged && event.dataTransfer.types.includes("application/mooted-channel");
    return (
      <section
        draggable={mayManageChannels&&!channelSortActive}
        className={`community-category${category.parent ? " sub-category" : ""}${collapsed ? " collapsed" : ""}${dropTarget === `category-before-${category.id}` ? " category-drop-target" : ""}${dropTarget === `category-after-${category.id}` ? " category-drop-target-after" : ""}${dropTarget === `category-inside-${category.id}` ? " category-drop-inside" : ""}${channelSortActive && category.parent ? channelDrag.rowClass(`category-${category.id}`) : ""}`}
        data-sort-id={channelSortActive && category.parent ? `category-${category.id}` : undefined}
        key={category.id}
        onDragStart={(event) => {
          if (event.target.closest(".community-channel-row")) return;
          event.stopPropagation();
          setDraggedCategory(category);
          event.dataTransfer.effectAllowed = "move";
          // Only the heading follows the mouse, like a channel's row does.
          const header = event.currentTarget.querySelector(":scope>header"), box = header.getBoundingClientRect();
          event.dataTransfer.setDragImage(header, event.clientX - box.left, event.clientY - box.top);
        }}
        onDragOver={(event) => {
          if (channelDragged(event)) {
            event.preventDefault();
            event.stopPropagation();
            const beside = besideInnerCategory(event, category);
            setDropTarget(beside ? `category-${beside}-${category.id}` : `category-${category.id}`);
            return;
          }
          const zone = categoryDropZone(event, category);
          if (!zone) {
            if (draggedCategory && !category.parent) setDropTarget(null);
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          setDropTarget(`category-${zone}-${category.id}`);
        }}
        onDrop={(event) => {
          if (channelDragged(event)) {
            event.preventDefault();
            event.stopPropagation();
            const beside = besideInnerCategory(event, category);
            if (beside) placeInCategory(category.parent, `channel-${dragged.id}`, `category-${category.id}`, beside === "after");
            else if (category.children.length) placeInCategory(category, `channel-${dragged.id}`);
            else reorder(null, category.id);
            return;
          }
          const zone = categoryDropZone(event, category);
          if (!zone) return;
          event.preventDefault();
          event.stopPropagation();
          dropCategory(category, zone);
        }}
        onDragEnd={() => {
          setDraggedCategory(null);
          setDropTarget(null);
        }}
        onContextMenu={(event) => openContext(event, { category })}
      >
        <header>
          <button
            type="button"
            className="category-collapse"
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Expand" : "Collapse"} ${category.name}`}
            onClick={(event) => {
              event.stopPropagation();
              toggleCategory(category.id);
            }}
          >
            <ChevronDown />
            <span>{category.name}</span>
          </button>
          {channelSortActive && category.parent?.items.length > 1 ? (
            <button type="button" className="pointer-sort-handle channel-sort-handle" aria-label={`Reorder ${category.name}`} disabled={channelOrderSaving} onClick={event=>event.stopPropagation()} onKeyDown={event=>reorderChannelWithKeys(event,`category-${category.id}`)} {...channelDrag.handle(`category-${category.id}`)}><GripVertical/></button>
          ) : mayManageChannels && (
            <button
              aria-label={`Create channel in ${category.name}`}
              onClick={(event) => {
                event.stopPropagation();
                setCreator({ type: "channel", categoryId: category.id });
              }}
            >
              <Plus />
            </button>
          )}
        </header>
        {!collapsed && (
          <div className={dropTarget === `category-${category.id}` ? "channel-drop-zone" : ""}>
            {category.items.map((item) => item.channel ? channelRow(item.channel) : categorySection(item.category))}
            {category.children.length > 0 && mayManageChannels && (
              <div
                className={`category-end-drop${dragged || draggedCategory || channelDrag.dragging ? " accepting-drop" : ""}${dropTarget === `end-${category.id}` ? " active" : ""}${channelSortActive ? channelDrag.rowClass(`end-${category.id}`) : ""}`}
                data-sort-id={channelSortActive ? `end-${category.id}` : undefined}
                aria-hidden="true"
                onDragOver={(event) => {
                  if (!draggedItem || !canDropChannel(draggedItem, `end-${category.id}`)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  setDropTarget(`end-${category.id}`);
                }}
                onDrop={(event) => {
                  if (!draggedItem) return;
                  event.preventDefault();
                  event.stopPropagation();
                  moveSortedChannel(draggedItem, `end-${category.id}`, true);
                }}
              />
            )}
          </div>
        )}
      </section>
    );
  };
  const channelRow = (channel) => {
    const unread=unreadChannels.has(String(channel.id));
    const connected =
        channel.kind === "voice" &&
        String(voiceCall?.channel.id) === String(channel.id),
      participants = connected
        ? voiceState?.participants || []
        : channel.voiceParticipants || [];
    return (
      <div
        draggable={mayManageChannels&&!mobile&&!channelSortActive}
        data-sort-id={channelSortActive?channel.id:undefined}
        className={`community-channel-row${selectedChannel === channel.id ? " channel-selected" : ""}${unread ? " channel-unread" : ""}${connected ? " voice-connected" : ""}${dropTarget === `voice-${channel.id}` ? " voice-member-drop-target" : ""}${dropTarget === `before-${channel.id}` ? " channel-drop-target" : ""}${dropTarget === `after-${channel.id}` ? " channel-drop-target-after" : ""}${channelSortActive?channelDrag.rowClass(channel.id):""}`}
        key={channel.id}
        onDragStart={(event) => {
          event.stopPropagation();
          if(channelSortActive||!mayManageChannels){event.preventDefault();return}
          setDragged(channel);
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("application/mooted-channel",String(channel.id));
        }}
        onDragOver={(event) => {
          if(event.dataTransfer.types.includes('application/mooted-voice-peer')){
            if(channel.kind!=='voice'||!(detail.community.owner||detail.permissions?.administrator||detail.permissions?.moveMembers))return;
            event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='move';setDropTarget(`voice-${channel.id}`);return;
          }
          if (draggedCategory?.parent && canDropChannel(draggedItem, String(channel.id))) {
            event.preventDefault();
            event.stopPropagation();
            setDropTarget(`${channelDropIsAfter(event) ? "after" : "before"}-${channel.id}`);
            return;
          }
          if (!mayManageChannels || draggedCategory || !event.dataTransfer.types.includes("application/mooted-channel")) return;
          event.stopPropagation();
          if(!dragged||dragged.id===channel.id||!canDropChannel(String(dragged.id),String(channel.id))){
            setDropTarget(null);
            return;
          }
          event.preventDefault();
          event.dataTransfer.dropEffect="move";
          const after=channelDropIsAfter(event);
          setDropTarget(`${after ? "after" : "before"}-${channel.id}`);
        }}
        onDrop={async(event) => {
          if (draggedCategory) {
            if (!draggedItem || !canDropChannel(draggedItem, String(channel.id))) return;
            event.preventDefault();
            event.stopPropagation();
            await moveSortedChannel(draggedItem, String(channel.id), channelDropIsAfter(event));
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          const peerId=event.dataTransfer.getData('application/mooted-voice-peer');
          if(peerId){
            setDropTarget(null);
            if(channel.kind!=='voice'||!(detail.community.owner||detail.permissions?.administrator||detail.permissions?.moveMembers))return;
            try{
              const response=await fetch('/api/voice/move',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({peerId,channelId:channel.id})});
              if(!response.ok)throw new Error((await response.json()).error||'Could not move this member.');
              window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Member moved',message:`Moved to ${channel.name}.`,tone:'success'}}));
              await reload();
            }catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not move member',message:error.message,tone:'warning'}}))}
            return;
          }
          const movingId=event.dataTransfer.getData("application/mooted-channel");
          if(movingId)await moveSortedChannel(movingId,String(channel.id),channelDropIsAfter(event));
        }}
        onDragEnd={() => {
          setDragged(null);
          setDropTarget(null);
        }}
        onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDropTarget(null)}}
        onContextMenu={(event) => {if(channelSortActive){event.preventDefault();return}openContext(event, { channel })}}
      >
        <button
          className={selectedChannel === channel.id ? "channel-row-open active" : "channel-row-open"}
          disabled={channelSortActive}
          onClick={() =>
            channel.kind === "link"
              ? openExternalLink(channel.linkUrl)
              : onChannel(channel.id)
          }
        >
          <span className="community-channel-icon"><ChannelIcon channel={channel} defaultIcon={<RulesChannelIcon/>} rules={Number(detail.community.settings?.rulesChannelId)===Number(channel.id)}/>
            {channel.private && channel.kind !== "link" && (
              <i className="channel-private-lock" aria-label="Private channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M7 8V6a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1Zm2 0h6V6a3 3 0 0 0-6 0v2Z"/></svg></i>
            )}
          </span>
          <span className="channel-row-name">{unread&&<i className="channel-row-unread-dot" aria-hidden="true"/>}{channel.name}{channel.kind==="voice"&&channel.activity&&<ChannelActivityName channel={channel}/>}{channel.stage&&!channel.activity&&!channelSortActive&&<StageRowStatus channel={channel}/>}</span>
          {channel.kind==="voice"&&channel.activity&&<VoiceActivityTimer startedAt={channel.activity.startedAt}/>}
          {channel.kind!=="voice"&&<ChannelTypingIndicator channelId={channel.id} Avatar={UserAvatar} />}
          {unread&&<span className="channel-unread-marker" role="img" aria-label="Unread messages"/>}
          {channel.mentionCount > 0 && (
            <em className="channel-mention-badge">
              {channel.mentionCount > 99 ? "99+" : channel.mentionCount}
            </em>
          )}
        </button>
        {channelSortActive&&<button type="button" className="pointer-sort-handle channel-sort-handle" aria-label={`Reorder ${channel.name}`} disabled={channelOrderSaving} onClick={event=>event.stopPropagation()} onKeyDown={event=>reorderChannelWithKeys(event,channel.id)} {...channelDrag.handle(channel.id)}><GripVertical/></button>}
        {!channelSortActive&&(detail.community.owner || detail.permissions?.createInvites) && (
  <button type="button" className="channel-cog channel-invite" title="Invite members" aria-label={`Invite members to ${channel.name}`} onClick={() => setInvite(true)}><UserPlus /></button>
)}
        {!channelSortActive&&mayManageChannels && (
          <button
            className="channel-cog"
            title="Channel settings"
            onClick={() => setChannelSettings(channel)}
          >
            <Settings />
          </button>
        )}
        {!channelSortActive&&channel.stage&&participants.length>0&&<StageRowPeople channel={channel} participants={participants} community={detail.community} Avatar={UserAvatar}/>}
        {!channelSortActive&&!channel.stage&&participants.length > 0 && (
          <div className="voice-channel-members">
            {participants.map((participant) => (
              <button type="button" key={participant.peerId} onContextMenu={event=>openVoiceMemberMenu(event,participant,detail.community,channel)}>
                <UserAvatar
                  user={participant}
                  className={`voice-channel-member-avatar${(participant.speaking && !participant.muted && !participant.deafened) ? " speaking" : ""}`}
                />
                <span className="voice-channel-member-name">{participant.displayName}</span>
                {participant.sharingScreen&&<span className="voice-channel-live" aria-label="Screen sharing live" title="Screen sharing">LIVE</span>}
                {participant.deafened?<HeadphoneOff style={{color:participant.serverDeafened?'#ed6575':undefined}}/>:participant.muted?<MicOff style={{color:participant.serverMuted?'#ed6575':undefined}}/>:null}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };
  React.useEffect(() => {
    const cleanups = [];
    for (const channel of detail.channels.filter(
      (item) => item.kind === "voice",
    )) {
      const row = [...document.querySelectorAll(".community-channel-row")].find(
        (item) =>
          item
            .querySelector(":scope>button:first-child")
            ?.textContent.trim()
            .startsWith(channel.name),
      );
      if (!row) continue;
      const primary = row.querySelector(":scope>button:first-child"),
        participants =
          String(voiceCall?.channel.id) === String(channel.id)
            ? voiceState?.participants || []
            : channel.voiceParticipants || [];
      primary.querySelector(".voice-limit-badge")?.remove();
      if (channel.voiceUserLimit > 0) {
        const badge = document.createElement("span");
        badge.className = "voice-limit-badge";
        badge.innerHTML = `<b>${String(participants.length).padStart(2, "0")}</b><i></i><b>${String(channel.voiceUserLimit).padStart(2, "0")}</b>`;
        primary.appendChild(badge);
        cleanups.push(() => badge.remove());
      }
      if (detail.permissions?.moveMembers || detail.permissions?.administrator || detail.community.owner) {
        [...row.querySelectorAll(".voice-channel-members>button")].forEach(
          (button, index) => {
            const participant = participants[index];
            if (!participant) return;
            button.draggable = true;
            button.classList.add("voice-member-draggable");
            const start = (event) => {
              event.stopPropagation();
              event.dataTransfer.setData(
                "application/mooted-voice-peer",
                participant.peerId,
              );
              event.dataTransfer.effectAllowed='move';
            };
            button.addEventListener("dragstart", start);
            cleanups.push(() => button.removeEventListener("dragstart", start));
          },
        );
      }
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [
    detail.channels,
    detail.permissions?.moveMembers,
    detail.permissions?.administrator,
    detail.community.owner,
    voiceCall?.channel.id,
    voiceState?.participants,
  ]);
  return (
    <>
      <SidebarScroll ref={channelListRef} className="server-channel-scroll">
      <div className={`server-title-row${detail.community.bannerUrl ? " has-banner" : ""}`}>
      <button type="button" className="server-scrolled-header" onClick={()=>setMenu(value=>!value)} aria-label={`Open ${detail.community.name} server menu`} aria-expanded={menu}>
        {(detail.community.verified||detail.community.discoverable)&&<ServerStatusBadge community={detail.community}/>}
        <span>{detail.community.name}</span><ChevronDown className={menu?'open':''}/>
      </button>
      </div>
      <div
        ref={identityRef}
        className={`community-identity${detail.community.bannerUrl ? " has-banner" : ""}`}
        style={
          detail.community.bannerUrl
            ? {
                "--community-banner": `url(${detail.community.bannerUrl})`,
                "--banner-collapse": 0,
                "--banner-progress": 0,
                "--banner-offset": "0px",
                "--banner-scale": 1,
                "--banner-art-opacity": 1,
                "--banner-shade-opacity": 1,
              }
            : undefined
        }
      >
        {detail.community.bannerUrl&&<HoverBannerVar as="button" type="button" className="community-sidebar-banner-art" src={detail.community.bannerUrl} host=".community-identity" name="--community-banner" aria-label={`Open ${detail.community.name} server menu`} onClick={()=>setMenu(value=>!value)} aria-expanded={menu}/>}
        <button
          className="community-name"
          onClick={() => setMenu((value) => !value)}
          onContextMenu={(event) => {
            event.preventDefault();
            setMenu(true);
          }}
        >
          {detail.community.verified ? (
            <i className="verified-community-mark">
              <img
                src="/verified-community-badge.png"
                alt="Verified community"
              />
              <small>Verified community</small>
            </i>
          ) : (
            detail.community.discoverable && (
              <i className="verified-community-mark">
                <img
                  src="/discoverable-community-badge.png"
                  alt="Discoverable community"
                />
                <small>Discoverable community</small>
              </i>
            )
          )}
          <span>{detail.community.name}</span>
          {mobile && detail.community.bannerUrl ? <MoreHorizontal className="community-name-more" /> : <ChevronDown className={menu ? "open" : ""} />}
        </button>
        {<div className="community-sidebar-banner-meta">{Number(detail.community.memberCount??detail.members?.length??0).toLocaleString('en-GB')} {Number(detail.community.memberCount??detail.members?.length??0)===1?'member':'members'}<span aria-hidden="true">·</span><span className="community-banner-status">{communityStatus(detail.community)}</span></div>}
      </div>
      {menu && (
        <CommunityMenu detail={detail} userId={currentUser?.id} onClose={()=>setMenu(false)} onProfile={()=>{setPreference("profile");setMenu(false)}} onRefresh={reload}>
          {(detail.community.owner || detail.permissions?.createInvites) && (
            <button
              onClick={() => {
                setInvite(true);
                setMenu(false);
              }}
            >
              <MenuIcon name="invite" />
              Invite members
            </button>
          )}
          {mayManage && (
            <button
              onClick={() => {
                setSettings(true);
                setMenu(false);
              }}
            >
              <MenuIcon name="settings" />
              Community settings
            </button>
          )}
          {mayManageChannels && (
            <>
              <button
                onClick={() => {
                  setCreator({ type: "channel" });
                  setMenu(false);
                }}
              >
                <MenuIcon name="channel" />
                Create channel
              </button>
              <button
                onClick={() => {
                  setCreator({ type: "category" });
                  setMenu(false);
                }}
              >
                <MenuIcon name="category" />
                Create category
              </button>
              <button type="button" className="community-menu-reorder" onClick={()=>{setSortingChannels(true);setMenu(false)}}><GripVertical/>Reorder channels</button>
            </>
          )}
          <hr />
          <button
            onClick={() => {
              setPreference("notifications");
              setMenu(false);
            }}
          >
            <MenuIcon name="bell" />
            Notification settings
          </button>
          <button
            onClick={() => {
              setPreference("privacy");
              setMenu(false);
            }}
          >
            <MenuIcon name="shield" />
            Privacy settings
          </button>
          <button className="danger"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("mooted-report-community",{detail:detail.community}));
              setMenu(false);
            }}
          >
            <MenuIcon name="flag" />
            Report community
          </button>
          {!detail.community.owner && (
            <>
              <hr />
              <button
                className="danger"
                onClick={() => {
                  setMenu(false);
                  onLeave?.();
                }}
              >
                <MenuIcon name="leave" />
                Leave community
              </button>
            </>
          )}
        </CommunityMenu>
      )}
      <div
        className={`community-channel-list${channelSortActive?" mobile-channel-sorting":""}`}
        data-sort-list={channelSortActive?"":undefined}
        onContextMenu={(event) => {if(channelSortActive){event.preventDefault();return}openContext(event, { channelList: true })}}
      >
        {channelSortActive&&<div className="mobile-channel-sort-heading"><b>Reorder channels</b><button type="button" disabled={channelOrderSaving} onClick={()=>{channelDrag.clear();setSortingChannels(false)}}>{channelOrderSaving?"Saving…":"Done"}</button></div>}
        {!channelSortActive&&<StageSidebarCard channels={detail.channels} connectedId={voiceCall?.community?voiceCall.channel.id:null} onOpen={onChannel}/>}
        <button
          className="members-shortcut events-shortcut"
          onClick={() => setEventsOpen(true)}
        >
          <CalendarDays />
          Events
        </button>
        {canViewMembersTab && (
          <button
            className={`members-shortcut ${selectedChannel === "members" ? "active" : ""}`}
            onClick={() => onChannel("members")}
          >
            <Users />
            Members<span>{formatNumber(detail.members.length)}</span>
          </button>
        )}
        {false&&<section><div className="channel-favourites-heading">★ Favourites</div>{detail.channels.filter(channel=>channel.favourite&&channelIsVisible(channel)).map(channel=>channelRow(channel))}</section>}
        {uncategorized.length > 0 && (
          <section
            className={`uncategorized-channels${dropTarget === "uncategorized" ? " channel-drop-zone" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDropTarget("uncategorized");
            }}
            onDrop={(event) => {
              event.preventDefault();
              reorder(null, null);
            }}
          >
            {uncategorized.map(channelRow)}
          </section>
        )}
        {categories.length > 0&&(
          <div
            className={`channel-uncategorized-drop${dragged?.categoryId!=null||channelDrag.dragging?" accepting-drop":""}${dropTarget==="uncategorized-top"?" active":""}${channelSortActive?channelDrag.rowClass("uncategorized"):""}`}
            data-sort-id={channelSortActive?"uncategorized":undefined}
            aria-hidden="true"
            onDragOver={(event)=>{
              if(!dragged||!event.dataTransfer.types.includes("application/mooted-channel")||!canDropChannel(String(dragged.id),"uncategorized"))return;
              event.preventDefault();
              event.dataTransfer.dropEffect="move";
              setDropTarget("uncategorized-top");
            }}
            onDragLeave={(event)=>{
              if(!event.currentTarget.contains(event.relatedTarget))setDropTarget(current=>current==="uncategorized-top"?null:current);
            }}
            onDrop={(event)=>{
              const id=event.dataTransfer.getData("application/mooted-channel");
              if(!id)return;
              event.preventDefault();
              moveSortedChannel(id,"uncategorized",false);
            }}
          />
        )}
        {categories.map(categorySection)}
      </div>
      </SidebarScroll>
      {context?.channel && (
        <ChannelActionMenu channel={context.channel} communityId={detail.community.id} position={{left:context.left,top:context.top}} onClose={()=>setContext(null)} onInvite={()=>{setInvite(context.channel);setContext(null)}} extras={<ChannelExtraOptions channel={context.channel} detail={detail} onClose={()=>setContext(null)} onUpdated={reload} onInvite={()=>{setInvite(context.channel);setContext(null)}}/>}>
          <button
            onClick={() => {
              onChannel(context.channel.id);
              window.dispatchEvent(new Event('mooted-mobile-open-chat'));
              setContext(null);
            }}
          >
            <Hash />
            Open channel
          </button>
          {developerMode() && <button
            onClick={() =>
              navigator.clipboard?.writeText(
                String(context.channel.publicId || context.channel.id),
              )
            }
          >
            <Copy />
            Copy channel ID
          </button>}
          {mayManageChannels && (
            <>
              <hr />
              <button
                onClick={() => {
                  setChannelSettings(context.channel);
                  setContext(null);
                }}
              >
                <Settings />
                Edit channel
              </button>
              <button onClick={() => {setDuplicateChannel(context.channel);setContext(null)}}><Copy/>Duplicate channel</button>
              <button
                onClick={() => {
                  setCreator({
                    type: "channel",
                    categoryId: context.channel.categoryId,
                  });
                  setContext(null);
                }}
              >
                <Plus />
                Create channel
              </button>
            </>
          )}
        </ChannelActionMenu>
      )}
      {context?.category && (
        <div
          className="server-context-menu"
          style={{ left: context.left, top: context.top }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {mayManageChannels && (
            <button
              onClick={() => {
                setCreator({
                  type: "channel",
                  categoryId: context.category.id,
                });
                setContext(null);
              }}
            >
              <Plus />
              Create channel
            </button>
          )}
          {mayManageChannels && !context.category.parent && (
            <button
              onClick={() => {
                setCreator({ type: "category", parentId: context.category.id });
                setContext(null);
              }}
            >
              <FolderPlus />
              Create category inside
            </button>
          )}
          {developerMode() && <button
            onClick={() =>
              navigator.clipboard?.writeText(String(context.category.id))
            }
          >
            <Copy />
            Copy category ID
          </button>}
          {mayManageChannels && (
            <>
              <hr />
              <button
                onClick={() => {
                  setCategorySettings(context.category);
                  setContext(null);
                }}
              >
                <Pencil />
                Edit category
              </button>
              <button
                className="danger"
                onClick={async () => {
                  const category = context.category;
                  setContext(null);
                  if (await deleteCategory(category, detail.channels.filter((channel) => channel.categoryId === category.id).length, category.children.length)) reload();
                }}
              >
                <Trash2 />
                Delete category
              </button>
            </>
          )}
        </div>
      )}
      {context?.channelList && (
        <div
          className="server-context-menu channel-list-context-menu"
          style={{ left: context.left, top: context.top }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button
            className="channel-list-muted-toggle"
            onClick={() => {
              setHideMutedChannels((value) => {
                const next = !value;
                localStorage.setItem(mutedStorageKey, next ? "1" : "0");
                return next;
              });
              setContext(null);
            }}
          >
            <EyeOff />
            Hide muted channels
            <span
              className={`channel-list-checkbox${hideMutedChannels ? " checked" : ""}`}
            >
              {hideMutedChannels ? "✓" : ""}
            </span>
          </button>
          {(mayManageChannels ||
            detail.community.owner ||
            detail.permissions?.createInvites) && <hr />}
          {mayManageChannels && (
            <>
              <button
                onClick={() => {
                  setCreator({ type: "channel" });
                  setContext(null);
                }}
              >
                <Hash />
                Create channel
              </button>
              <button
                onClick={() => {
                  setCreator({ type: "category" });
                  setContext(null);
                }}
              >
                <Folder />
                Create category
              </button>
            </>
          )}
          {(detail.community.owner || detail.permissions?.createInvites) && (
            <button
              onClick={() => {
                setInvite(true);
                setContext(null);
              }}
            >
              <UserPlus />
              Invite to server
            </button>
          )}
        </div>
      )}
      {duplicateChannel && mayManageChannels && <DuplicateChannelModal channel={duplicateChannel} onClose={()=>setDuplicateChannel(null)} onDone={async created=>{setDuplicateChannel(null);await reload();onChannel(created.id)}}/>}
      {creator && mayManageChannels && (
        <CommunityCreateModal
          detail={detail}
          initial={creator}
          onClose={() => setCreator(null)}
          onDone={async (created, isCategory) => {
            setCreator(null);
            await reload();
            if (!isCategory && created?.id) onChannel(created.id);
          }}
        />
      )}
      {invite && (
        <CommunityInviteModal
          detail={detail}
          initialChannelId={typeof invite === "object" ? invite?.id : undefined}
          onClose={() => setInvite(false)}
        />
      )}{" "}
      {settings && (
        <CommunitySettingsModal
          detail={detail}
          onClose={() => setSettings(false)}
          onDeleted={onDeleted}
          onMembers={() => {setSettings(false);onChannel('members');}}
          reload={reload}
        />
      )}{" "}
      {channelSettings && (
        <ChannelSettings userId={currentUser?.id} Avatar={UserAvatar}
          channel={channelSettings}
          detail={detail}
          onClose={() => setChannelSettings(null)}
          onDone={async () => {
            setChannelSettings(null);
            await reload();
          }}
        />
      )}{" "}
      {categorySettings && (
        <CategorySettings Select={MootedSelect} userId={currentUser?.id} Avatar={UserAvatar} category={categorySettings} detail={detail} onClose={() => setCategorySettings(null)} onDone={async (result) => { if (!result?.keepOpen) setCategorySettings(null); await reload(); }}/>
      )}{" "}
      {preference && (
        <CommunityPreferenceModal
          type={preference}
          detail={detail}
          onClose={() => setPreference(null)}
        />
      )}
      {eventsOpen && <MootedCommunityEventsModal detail={detail} currentUser={currentUser} onClose={() => setEventsOpen(false)} />}
    </>
  );
}

function MootedCommunityEventsModal({ detail, currentUser, onClose }) {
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

function CommunityEventsModal({ detail, onClose }) {
  const [events, setEvents] = React.useState([]), [canCreate, setCanCreate] = React.useState(false), [tab, setTab] = React.useState("upcoming"), [creating, setCreating] = React.useState(false), [busy, setBusy] = React.useState(false), [error, setError] = React.useState("");
  const [draft, setDraft] = React.useState({ name: "", description: "", locationType: "voice", channelId: detail.channels.find((channel) => channel.kind === "voice")?.id || "", location: "", scheduledStart: "", scheduledEnd: "" });
  const load = React.useCallback(async () => { const response = await fetch(`/api/communities/${detail.community.id}/events`), data = await response.json().catch(() => ({})); if (response.ok) { setEvents(data.events || []); setCanCreate(Boolean(data.canCreate)); } }, [detail.community.id]);
  useLiveEffect(() => { load(); }, [load]);
  React.useEffect(() => { const refresh = (event) => String(event.detail?.communityId) === String(detail.community.id) && load(); window.addEventListener("mooted-community-events-updated", refresh); return () => window.removeEventListener("mooted-community-events-updated", refresh); }, [detail.community.id, load]);
  React.useEffect(() => { const close = (event) => event.key === "Escape" && onClose(); window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, [onClose]);
  const now = Date.now(), visible = events.filter((event) => tab === "upcoming" ? !["completed", "cancelled"].includes(event.status) && new Date(event.scheduledStart).getTime() >= now - 3600000 : ["completed", "cancelled"].includes(event.status) || new Date(event.scheduledStart).getTime() < now - 3600000);
  const submit = async (event) => { event.preventDefault(); setBusy(true); setError(""); const response = await fetch(`/api/communities/${detail.community.id}/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) }), data = await response.json().catch(() => ({})); setBusy(false); if (!response.ok) return setError(data.error || "Could not create event."); setCreating(false); setDraft((value) => ({ ...value, name: "", description: "", location: "", scheduledStart: "", scheduledEnd: "" })); await load(); };
  const respond = async (event) => { await fetch(`/api/community-events/${event.id}/response`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interested: !event.interested }) }); await load(); };
  const manage = async (event, action) => { const response = await fetch(`/api/community-events/${event.id}`, action === "delete" ? { method: "DELETE" } : { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: action }) }); if (response.ok) await load(); };
  return createPortal(<div className="community-events-shade" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="community-events-modal">
    <header><div><CalendarDays /><span><small>SERVER EVENTS</small><h2>Events</h2></span></div><button onClick={onClose}><X /></button></header>
    <nav><button className={tab === "upcoming" ? "active" : ""} onClick={() => setTab("upcoming")}>Upcoming</button><button className={tab === "past" ? "active" : ""} onClick={() => setTab("past")}>Past</button>{canCreate && <button className="create-event" onClick={() => setCreating(true)}><Plus />Create Event</button>}</nav>
    <main>{visible.length ? visible.map((event) => <article className="community-event-card" key={event.id}><div className="event-date"><b>{new Date(event.scheduledStart).toLocaleDateString(undefined, { day: "2-digit" })}</b><small>{new Date(event.scheduledStart).toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</small></div><div className="event-copy"><small>{new Date(event.scheduledStart).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric",
                hour12: typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "12" ? true : typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "24" ? false : undefined, minute: "2-digit" })}</small><h3>{event.name}</h3><p>{event.description || "No description provided."}</p><span>{event.locationType === "voice" ? <><Volume2 />{event.channelName}</> : <><Globe2 />{event.location}</>}</span><footer><Users />{event.interestedCount} interested · Created by {event.creatorName}</footer></div><aside><button className={event.interested ? "interested" : ""} onClick={() => respond(event)}>{event.interested ? <CircleCheck /> : <Star />}{event.interested ? "Interested" : "Interested?"}</button>{event.canManage && <><button onClick={() => manage(event, event.status === "active" ? "completed" : "active")}>{event.status === "active" ? "End Event" : "Start Event"}</button><button className="danger" onClick={() => manage(event, "delete")}><Trash2 /></button></>}</aside></article>) : <div className="events-empty"><CalendarDays /><h3>No {tab} events</h3><p>{tab === "upcoming" ? "When an event is scheduled, it will appear here." : "Past events will appear here."}</p></div>}</main>
    {creating && <form className="event-create-panel" onSubmit={submit}><header><div><small>CREATE EVENT</small><h3>Where is your event?</h3></div><button type="button" onClick={() => setCreating(false)}><X /></button></header><div className="event-location-types"><button type="button" className={draft.locationType === "voice" ? "active" : ""} onClick={() => setDraft({ ...draft, locationType: "voice" })}><Volume2 /><span><b>Voice Channel</b><small>Meet in a server voice channel</small></span></button><button type="button" className={draft.locationType === "external" ? "active" : ""} onClick={() => setDraft({ ...draft, locationType: "external" })}><Globe2 /><span><b>Somewhere Else</b><small>Share a physical or external location</small></span></button></div><label>EVENT NAME<input value={draft.name} maxLength="100" onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label><div className="event-form-grid"><label>START DATE & TIME<input type="datetime-local" value={draft.scheduledStart} onChange={(event) => setDraft({ ...draft, scheduledStart: event.target.value })} required /></label><label>END DATE & TIME<input type="datetime-local" value={draft.scheduledEnd} onChange={(event) => setDraft({ ...draft, scheduledEnd: event.target.value })} /></label></div>{draft.locationType === "voice" ? <label>VOICE CHANNEL<MootedSelect value={draft.channelId} onChange={(event) => setDraft({ ...draft, channelId: event.target.value })}>{detail.channels.filter((channel) => channel.kind === "voice").map((channel) => <option value={channel.id} key={channel.id}>{channel.name}</option>)}</MootedSelect></label> : <label>LOCATION<input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Add a location or link" required /></label>}<label>DESCRIPTION<textarea value={draft.description} maxLength="1000" onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>{error && <p className="community-error">{error}</p>}<footer><button type="button" onClick={() => setCreating(false)}>Cancel</button><button disabled={busy}>{busy ? "Creating…" : "Create Event"}</button></footer></form>}
  </section></div>, document.body);
}

function CommunityCreateModal({ detail, initial, onClose, onDone }) {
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

function CategorySettingsModal({ category, onClose, onDone }) {
  const [name, setName] = React.useState(category.name),
    [saving, setSaving] = React.useState(false),
    [error, setError] = React.useState("");
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch(`/api/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setSaving(false);
    if (response.ok) onDone();
    else
      setError((await response.json()).error || "Could not update category.");
  };
  return (
    <div
      className="server-dialog-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <form className="server-dialog" onSubmit={submit}>
        <header>
          <h2>Edit category</h2>
          <button type="button" onClick={onClose}>
            <X />
          </button>
        </header>
        <label>
          CATEGORY NAME
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength="100"
          />
        </label>
        {error && <p className="server-dialog-error">{error}</p>}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button disabled={saving || !name.trim()}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </footer>
      </form>
    </div>
  );
}

function LegacyCommunityInviteManager({ detail, onClose }) {
  const [records, setRecords] = React.useState([]),
    [creating, setCreating] = React.useState(false),
    [days, setDays] = React.useState(7),
    [uses, setUses] = React.useState(0),
    [channelId, setChannelId] = React.useState(
      (detail.channels || []).find((channel) => channel.kind === "text")?.id ||
        "",
    ),
    [copied, setCopied] = React.useState("");
  const load = React.useCallback(
    () =>
      fetch(`/api/communities/${detail.community.id}/invites`)
        .then((response) => response.json())
        .then((data) => setRecords(data.invites || [])),
    [detail.community.id],
  );
  useLiveEffect(() => { load(); }, [load]);
  const create = async () => {
    const response = await fetch(
      `/api/communities/${detail.community.id}/invite`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiresDays: Number(days),
          maxUses: Number(uses),
          channelId: Number(channelId),
        }),
      },
    );
    if (response.ok) {
      setCreating(false);
      await load();
    }
  };
  const copy = async (record) => {
    await navigator.clipboard?.writeText(
      `${location.origin}/invite/${record.code}`,
    );
    setCopied(record.code);
    setTimeout(() => setCopied(""), 1300);
  };
  const revoke = async (record) => {
    await fetch(
      `/api/communities/${detail.community.id}/invites/${record.id}`,
      { method: "DELETE" },
    );
    await load();
  };
  return (
    <div
      className="server-dialog-shade invite-manager-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="invite-manager">
        <header>
          <div>
            <h2>Invites</h2>
            <p>Create an invite link that anyone can use to join.</p>
          </div>
          <button onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="invite-manager-actions">
          <b>Active invite links</b>
          <button onClick={() => setCreating(true)}>
            <Plus />
            Create invite link
          </button>
        </div>
        {records.length ? (
          <div className="invite-table">
            <header>
              <b>Invite code</b>
              <b>Uses</b>
              <b>Expires</b>
              <b>Channel</b>
              <span />
            </header>
            {records.map((record) => (
              <article key={record.id}>
                <button className="invite-code" onClick={() => copy(record)}>
                  {copied === record.code ? "Copied!" : record.code}
                </button>
                <span>
                  {record.uses}/{record.maxUses || "∞"}
                </span>
                <span>
                  {record.expiresAt
                    ? new Date(record.expiresAt).toLocaleString()
                    : "Never"}
                </span>
                <span data-mobile-label="Channel">#{record.channelName || "general"}</span>
                <button
                  className="invite-revoke"
                  title="Revoke invite" aria-label="Revoke invite"
                  onClick={() => revoke(record)}
                >
                  <X />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="invite-empty">
                        <b>No active invite links</b>
            <p>Create one to start inviting people.</p>
          </div>
        )}
        {creating && (
          <div
            className="invite-create-shade"
            onMouseDown={(event) =>
              event.target === event.currentTarget && setCreating(false)
            }
          >
            <section>
              <header>
                <h3>Create invite link</h3>
                <button onClick={() => setCreating(false)}>
                  <X />
                </button>
              </header>
              <label>
                CHANNEL
                <MootedSelect
                  value={channelId}
                  onChange={(event) => setChannelId(event.target.value)}
                >
                  {detail.channels
                    .filter((channel) => channel.kind === "text")
                    .map((channel) => (
                      <option key={channel.id} value={channel.id}>
                        #{channel.name}
                      </option>
                    ))}
                </MootedSelect>
              </label>
              <div>
                <label>
                  EXPIRE AFTER
                  <MootedSelect
                    value={days}
                    onChange={(event) => setDays(event.target.value)}
                  >
                    <option value="1">1 day</option>
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                    <option value="0">Never</option>
                  </MootedSelect>
                </label>
                <label>
                  MAX USES
                  <MootedSelect
                    value={uses}
                    onChange={(event) => setUses(event.target.value)}
                  >
                    <option value="0">No limit</option>
                    <option value="1">1 use</option>
                    <option value="5">5 uses</option>
                    <option value="10">10 uses</option>
                    <option value="100">100 uses</option>
                  </MootedSelect>
                </label>
              </div>
              <footer>
                <button onClick={() => setCreating(false)}>Cancel</button>
                <button onClick={create}>Create link</button>
              </footer>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

function CommunityInviteModal({ detail, onClose, initialChannelId }) {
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

function CommunityPreferenceModal({ type, detail, onClose }) {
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

const communityPermissionGroups = {
  "CHANNEL ACCESS": [["viewChannel", "View channels"]],
  "SERVER MANAGEMENT": [
    ["administrator", "Administrator"],
    ["manageCommunity", "Manage community"],
    ["viewAuditLog", "View audit log"],
    ["manageTemplates", "Manage community templates"],
    ["manageRoles", "Manage roles"],
    ["manageChannels", "Manage channels"],
    ["manageExpressions", "Manage emoji"],
  ],
  "MEMBERS & INVITES": [
    ["moderateMembers", "Timeout members"],
    ["kickMembers", "Kick members"],
    ["banMembers", "Ban members"],
    ["createInvites", "Create invite links"],
    ["changeNickname", "Change own nickname"],
    ["manageNicknames", "Manage nicknames"],
    ["createEvents", "Create events"],
    ["manageEvents", "Manage events"],
  ],
  "MESSAGING": [
    ["sendMessages", "Send messages"],
    ["forwardMessages", "Forward messages"],
    ["manageMessages", "Manage messages"],
    ["pinMessages", "Pin messages"],
    ["createPolls", "Create polls"],
    ["readHistory", "Read message history"],
    ["bypassSlowmode", "Bypass slowmode"],
  ],
  "FORUMS": [
    ["createForumPosts", "Create forum posts"],
    ["sendForumMessages", "Send messages in forum posts"],
    ["manageForumPosts", "Manage forum posts"],
  ],
  "MEDIA & MENTIONS": [
    ["embedLinks", "Embed links"],
    ["attachFiles", "Attach files"],
    ["mentionEveryone", "Mention @everyone and @here"],
    ["mentionRoles", "Mention non-mentionable roles"],
    ["useExternalEmoji", "Use external emoji and stickers"],
    ["addReactions", "Add reactions"],
  ],
  "AUDIO & VIDEO": [
    ["connect", "Connect to voice"],
    ["speak", "Speak"],
    ["stream", "Stream video"],
    ["useVoiceActivity", "Use voice activity"],
    ["prioritySpeaker", "Priority speaker"],
    ["muteMembers", "Mute members"],
    ["deafenMembers", "Deafen members"],
    ["moveMembers", "Move members"],
  ],
};

function dismissSettingsOverlay(overlay, onClose) {
  if (!overlay || prefersReducedMotion()) {
    onClose();
    return;
  }
  if (overlay.classList.contains("settings-closing")) return;
  overlay.classList.add("settings-closing");
  let closed = false;
  const finish = () => { if (!closed) { closed = true; onClose(); } };
  overlay
    .animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(.985)" },
      ],
      { duration: 180, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
    )
    .finished.then(finish, finish);
  setTimeout(finish, 280); // close even if the animation is paused (e.g. a backgrounded window)
}

function CommunitySettingsModal({ detail, onClose, reload, onMembers, onDeleted }) {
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

function LegacyCommunityRoleEditor({
  detail,
  role,
  selectedRole,
  setSelectedRole,
  reload,
}) {
  const [draft, setDraft] = React.useState(role);
  const [state, setState] = React.useState("");
  const [view, setView] = React.useState("display");
  const [memberQuery, setMemberQuery] = React.useState("");
  React.useEffect(
    () => setDraft(role),
    [
      role?.id,
      role?.name,
      role?.color,
      JSON.stringify(role?.permissions),
      role?.hoisted,
      role?.mentionable,
    ],
  );
  if (!draft) return null;
  const save = async (changes) => {
    const next = { ...draft, ...changes };
    setDraft(next);
    setState("Saving…");
    const response = await fetch(`/api/roles/${draft.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    setState(response.ok ? "Saved" : "Could not save");
    if (response.ok) await reload();
    setTimeout(() => setState(""), 1200);
  };
  const create = async () => {
    const response = await fetch(
      `/api/communities/${detail.community.id}/roles`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "New role" }),
      },
    );
    const data = await response.json();
    if (response.ok) {
      await reload();
      setSelectedRole(data.id);
    }
  };
  const remove = async () => {
    if (draft.name === "@everyone" || !await confirmDeletion({title:'Delete role',text:<>Are you sure you want to delete the role <b>{draft.name}</b>?</>})) return;
    const response = await fetch(`/api/roles/${draft.id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      setSelectedRole(
        detail.roles.find((item) => item.name === "@everyone")?.id,
      );
      await reload();
    }
  };
  const palette = [
    "#99aab5",
    "#1abc9c",
    "#2ecc71",
    "#3498db",
    "#9b59b6",
    "#e91e63",
    "#f1c40f",
    "#e67e22",
    "#e74c3c",
    "#607d8b",
    "#11806a",
    "#206694",
    "#71368a",
    "#ad1457",
    "#c27c0e",
    "#992d22",
  ];
  const members = detail.members.filter((member) =>
    `${member.displayName} ${member.username}`
      .toLowerCase()
      .includes(memberQuery.toLowerCase()),
  );
  const toggleMember = async (member, enabled) => {
    const roleIds = enabled
      ? [...new Set([...member.roleIds, draft.id])]
      : member.roleIds.filter((id) => id !== draft.id);
    setState("Saving…");
    const response = await fetch(
      `/api/communities/${detail.community.id}/members/${member.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleIds }),
      },
    );
    setState(response.ok ? "Saved" : "Could not save");
    if (response.ok) await reload();
    setTimeout(() => setState(""), 1200);
  };
  return (
    <div className="role-editor mooted-role-editor">
      <nav>
        <button onClick={create}>
          <Plus />
          Create role
        </button>
        {detail.roles.map((item) => (
          <button
            className={item.id === selectedRole ? "active" : ""}
            key={item.id}
            data-role-id={item.id}
            data-role-name={item.name}
            onClick={() => {
              setSelectedRole(item.id);
              setView("display");
            }}
          >
            <i style={{ background: item.color }} />
            {item.name}
          </button>
        ))}
      </nav>
      <section>
        <header className="role-editor-heading">
          <div>
            <h2>EDIT ROLE — {draft.name.toUpperCase()}</h2>
            <p>Members use the permissions from every role assigned to them.</p>
          </div>
          <span>{state}</span>
        </header>
        <div className="role-editor-tabs">
          <button
            className={view === "display" ? "active" : ""}
            onClick={() => setView("display")}
          >
            Display
          </button>
          <button
            className={view === "permissions" ? "active" : ""}
            onClick={() => setView("permissions")}
          >
            Permissions
          </button>
          <button
            className={view === "members" ? "active" : ""}
            onClick={() => setView("members")}
          >
            Manage Members (
            {
              detail.members.filter((member) =>
                member.roleIds.includes(draft.id),
              ).length
            }
            )
          </button>
        </div>
        {view === "display" && (
          <>
            <label>
              ROLE NAME
              <input
                value={draft.name}
                disabled={draft.name === "@everyone"}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                onBlur={() =>
                  draft.name !== role.name && save({ name: draft.name })
                }
              />
            </label>
            <div className="role-colour-field">
              <span className="role-colour-label">Role colour</span>
              <small>Members use their highest role with a colour. Uncoloured roles are skipped.</small>
              <div className="role-color-palette"><button type="button" className={`role-no-color ${!draft.color ? "active" : ""}`} aria-label="No role colour" title="No colour — use default text" aria-pressed={!draft.color} onClick={()=>update("color", "")}><span aria-hidden="true" className="role-no-color-mark"/></button>
                <input
                  aria-label="Custom solid role colour"
                    disabled={draft.color?.startsWith("linear-gradient")}
                  type="color"
                  value={draft.color?.match(/#[0-9a-f]{6}/i)?.[0] || "#99aab5"}
                  onChange={(e) => save({ color: e.target.value })}
                />
                {palette.map((color) => (
                  <button
                    type="button"
                    aria-label={color}
                    className={
                      (draft.color || "").toLowerCase() === color ? "active" : ""
                    }
                    style={{ background: color }}
                    key={color}
                    onClick={() => save({ color })}
                  />
                ))}
              </div>
<RoleGradientPicker value={draft.color} name={draft.name} onChange={value=>update("color",value)}/>
            </div>
            <label className="server-switch">
              <input
                type="checkbox"
                checked={Boolean(draft.hoisted)}
                onChange={(e) => save({ hoisted: e.target.checked })}
              />
              <span>
                <b>Display role members separately</b>
                <small>
                  Show this role as its own group in the member list.
                </small>
              </span>
            </label>
            <label className="server-switch">
              <input
                type="checkbox"
                checked={Boolean(draft.mentionable)}
                onChange={(e) => save({ mentionable: e.target.checked })}
              />
              <span>
                <b>Allow anyone to mention this role</b>
                <small>Members can notify everyone assigned to it.</small>
              </span>
            </label>
            {draft.name !== "@everyone" && (
              <button className="role-delete" onClick={remove}>
                <Trash2 />
                Delete role
              </button>
            )}
          </>
        )}
        {view === "permissions" &&
          Object.entries(communityPermissionGroups).map(
            ([group, permissions]) => (
              <div className="permission-group" key={group}>
                <h3>{group}</h3>
                {permissions.map(([id, label]) => (
                  <label key={id}>
                    <span>
                      <b>{label}</b>
                      <small>
                        {id === "viewChannel" ? "Allow this role to see channels. Other roles or channel overrides can also grant access." : `Allow members with this role to ${label.toLowerCase()}.`}
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.permissions[id])}
                      onChange={(e) =>
                        save({
                          permissions: {
                            ...draft.permissions,
                            [id]: e.target.checked,
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            ),
          )}
        {view === "members" && (
          <div className="role-member-manager">
            <label className="settings-search-field">
              <Search />
              <input
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search members"
              />
            </label>
            {members.map((member) => (
              <label key={member.id}>
                <UserAvatar user={member} className="community-member-avatar" />
                <span>
                  <b>{member.displayName}</b>
                  <small>@{member.username}</small>
                </span>
                <input
                  type="checkbox"
                  checked={member.roleIds.includes(draft.id)}
                  disabled={draft.name === "@everyone" || (isOwnBotRole(draft, member) && member.roleIds.includes(draft.id))}
                  title={isOwnBotRole(draft, member) ? OWN_BOT_ROLE_HINT : undefined}
                  onChange={(e) => toggleMember(member, e.target.checked)}
                />
              </label>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CommunityRoleEditor({
  detail,
  role,
  selectedRole,
  setSelectedRole,
  reload,
  onBackToSettings,
}) {
  const mobile=useMobileAppSheet();
  const [mobileEditing,setMobileEditing]=React.useState(false);
  const [roleQuery,setRoleQuery]=React.useState("");
  const [permissionQuery,setPermissionQuery]=React.useState("");
  const [reordering,setReordering]=React.useState(false);
  const [roleOrder,setRoleOrder]=React.useState(null);
  const roleOrderBase=React.useRef(null);
  const editorRef=React.useRef(null);
  React.useEffect(()=>{if(!mobile)setView(current=>current==="colour"?"display":current)},[mobile]);
  const navigate=view=>{
    setView(view);
    setPermissionQuery("");
    editorRef.current?.closest("main")?.scrollTo(0,0);
  };
  const [orderedRoles,setOrderedRoles]=React.useState(detail.roles);
  const [draggedRole,setDraggedRole]=React.useState(null),[roleDrop,setRoleDrop]=React.useState(null);
  React.useEffect(()=>{setOrderedRoles(detail.roles)},[detail.roles]);
  const reorderRole=async(id,targetId,after=false)=>{
    if(saving||id===targetId)return;
    const previous=orderedRoles,roles=previous.filter(item=>item.name!=='@everyone'),moving=roles.find(item=>item.id===id);
    if(!canMove(moving))return;
    const dropTarget=roles.find(item=>item.id===targetId);
    if(dropTarget&&!canMove(dropTarget))return;
    const reordered=roles.filter(item=>item.id!==id),target=reordered.findIndex(item=>item.id===targetId);
    if(target<0&&targetId!==previous.find(item=>item.name==='@everyone')?.id)return;
    reordered.splice(target<0?reordered.length:target+Number(after),0,moving);
    if(reordered.every((item,index)=>item.id===roles[index].id))return;
    setOrderedRoles([...reordered,...previous.filter(item=>item.name==='@everyone')]);setSaving(true);setError('');
    try{const response=await fetch(`/api/communities/${detail.community.id}/roles/reorder`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roleIds:reordered.map(item=>item.id)})});if(!response.ok)throw Error((await response.json()).error||'Could not reorder roles.');await reload()}catch(error){setOrderedRoles(previous);setError(error.message)}finally{setSaving(false)}
  };
  const [roleDrafts,setRoleDrafts]=React.useState({});
  // Pictures chosen for role icons, by the preview address that stands in for them until they are uploaded on save.
  const iconFiles=React.useRef(new Map());
  const forgetIconFiles=()=>{for(const preview of iconFiles.current.keys())URL.revokeObjectURL(preview);iconFiles.current.clear()};
  React.useEffect(()=>()=>forgetIconFiles(),[]);
  const [selectedView,setView]=React.useState("display"),
    [saving,setSaving]=React.useState(false),
    [error,setError]=React.useState(""),
    [memberQuery,setMemberQuery]=React.useState(""),
    [deleteOpen,setDeleteOpen]=React.useState(false);
  const isEveryone=role?.name==="@everyone";
  const canEditRole=Boolean(role&&(isEveryone||detail.community.owner||Number(role.position)<Number(detail.viewerRank)));
  const view=isEveryone?"permissions":selectedView;
  const draft=role&&{...role,...roleDrafts[role.id]};
  const pending=Object.entries(roleDrafts);
  const dirty=pending.length>0;
  const invalid=pending.some(([,changes])=>changes.name!==undefined&&!changes.name.trim());
  const update=(key,value)=>{
    if(!canEditRole||saving)return;
    setRoleDrafts(current=>{
      const changes={...current[role.id],[key]:value};
      if(JSON.stringify(value)===JSON.stringify(role[key]))delete changes[key];
      const next={...current};
      if(Object.keys(changes).length)next[role.id]=changes;
      else delete next[role.id];
      return next;
    });
  };
  const chooseIconFile=file=>{const preview=URL.createObjectURL(file);iconFiles.current.set(preview,file);update("icon",preview)};
  const reset=()=>{setRoleDrafts({});forgetIconFiles();setError("")};
  const save=async()=>{
    if(!dirty||invalid||saving)return;
    const uploads=[],edits=[];
    for(const [id,changes] of pending){
      const file=iconFiles.current.get(changes.icon),{icon,...rest}=changes;
      if(file)uploads.push([id,file]);
      const edit=file?rest:changes;
      if(Object.keys(edit).length)edits.push({id:Number(id),...edit});
    }
    setSaving(true);
    setError("");
    try{
      const check=async response=>{if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||"Could not save role changes.")};
      if(edits.length)await check(await fetch(`/api/communities/${detail.community.id}/roles`,{
        method:"PATCH",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({roles:edits}),
      }));
      for(const [id,file] of uploads){const body=new FormData();body.append("icon",file);await check(await fetch(`/api/roles/${id}/icon`,{method:"POST",body}))}
      await reload();
      setRoleDrafts({});
      forgetIconFiles();
    }catch(reason){setError(reason.message||"Could not save role changes.")}
    finally{setSaving(false)}
  };
  const create = async () => {
    const response = await fetch(
      `/api/communities/${detail.community.id}/roles`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "New role" }),
      },
    );
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      await reload();
      setSelectedRole(data.id);
      if(mobile){setMobileEditing(true);navigate("display")}
    }else{
      setError(data.error||"Could not create a role.");
    }
  };
  const remove = async () => {
    if(!canEditRole||isEveryone||saving)return;
    setSaving(true);
    setError("");
    try {
    const response = await fetch(`/api/roles/${role.id}`, { method: "DELETE" });
    if (response.ok) {
      setDeleteOpen(false);
      setRoleDrafts(current=>{const next={...current};delete next[role.id];return next});
      if(mobile)setMobileEditing(false);
      setSelectedRole(
        detail.roles.find((item) => item.name === "@everyone")?.id,
      );
      await reload();
    }else{
      setError((await response.json().catch(()=>({}))).error||"Could not delete this role.");
    }
    }catch{setError("Could not delete this role. Please try again.")}
    finally{setSaving(false)}
  };
  const toggleMember = async (member, enabled) => {
    const roleIds = enabled
      ? [...new Set([...member.roleIds, role.id])]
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
  };
  const palette = [
    "#99aab5",
    "#1abc9c",
    "#2ecc71",
    "#3498db",
    "#9b59b6",
    "#e91e63",
    "#f1c40f",
    "#e67e22",
    "#e74c3c",
    "#607d8b",
    "#11806a",
    "#206694",
    "#71368a",
    "#ad1457",
    "#c27c0e",
    "#992d22",
  ];
  const members = detail.members.filter((member) =>
    `${member.displayName} ${member.username}`
      .toLowerCase()
      .includes(memberQuery.toLowerCase()),
  );
  const memberCounts=new Map();
  if(mobile)for(const member of detail.members)for(const id of member.roleIds)memberCounts.set(id,(memberCounts.get(id)||0)+1);
  const everyone=orderedRoles.find(item=>item.name==="@everyone");
  const customRoles=orderedRoles.filter(item=>item.name!=="@everyone");
  const matchesRole=item=>item.name.toLowerCase().includes(roleQuery.trim().toLowerCase());
  const listedRoles=reordering?(roleOrder||[]).map(id=>customRoles.find(item=>item.id===id)).filter(Boolean):customRoles.filter(matchesRole);
  const canMove=item=>item&&(detail.community.owner||Number(item.position)<Number(detail.viewerRank));
  const canDropRole=(id,target)=>!saving&&canMove(customRoles.find(item=>String(item.id)===id))&&canMove(customRoles.find(item=>String(item.id)===target));
  const moveRole=(id,target,after)=>{
    if(!canDropRole(id,target))return;
    setRoleOrder(current=>{
      if(!current)return current;
      const moving=current.find(value=>String(value)===id);
      const next=current.filter(value=>value!==moving),index=next.findIndex(value=>String(value)===target);
      if(moving===undefined||index<0)return current;
      next.splice(index+Number(after),0,moving);
      return next;
    });
  };
  const roleDrag=usePointerReorder(moveRole,canDropRole);
  const orderKey=customRoles.map(item=>item.id).join(',');
  const cancelReorder=()=>{roleDrag.clear();setReordering(false);setRoleOrder(null);setError("")};
  const saveRoleOrder=async()=>{
    if(saving||!roleOrder)return;
    if(roleOrderBase.current!==orderKey){setError("The role order changed. Cancel and reopen Reorder to start again.");return}
    setSaving(true);setError("");
    try{
      const response=await fetch(`/api/communities/${detail.community.id}/roles/reorder`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({roleIds:roleOrder})});
      if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||"Could not reorder roles.");
      await reload();
      cancelReorder();
    }catch(error){setError(error.message)}
    finally{setSaving(false)}
  };
  const openRole=item=>{
    setSelectedRole(item.id);
    setMobileEditing(true);
    setMemberQuery("");
    navigate(item.name==="@everyone"?"permissions":"display");
  };
  const backToRoles=()=>{setMobileEditing(false);navigate("display")};
  const mobileHeader=(title,back,action,subtitle)=><header className="mobile-roles-heading">
    <button type="button" aria-label="Back" onClick={back}><ArrowLeft/></button>
    <span><b>{title}</b>{subtitle&&<small>{subtitle}</small>}</span>
    {action||<span aria-hidden="true"/>}
  </header>;
  const roleIsLocked=item=>item.name!=="@everyone"&&!canMove(item);
  const roleRow=(item,description,icon)=><button type="button" className={`mobile-role-row${roleIsLocked(item)?" role-row-locked":""}`} onClick={()=>openRole(item)}>
    {item.icon?<RoleMark role={item}/>:<i style={{background:item.name==="@everyone"?undefined:item.color||undefined}}>{icon}</i>}
    <span><b>{roleIsLocked(item)&&<LockKeyhole className="role-lock-icon" aria-hidden="true"/>}{item.name}</b><small>{roleIsLocked(item)?`${description} · Read-only`:description}</small></span><ChevronRight/>
  </button>;
  const saveBar=dirty&&!deleteOpen&&<SaveBar className="channel-unsaved-bar role-unsaved-bar" error={error} busy={saving} canSave={!invalid} onUndo={reset} onSave={save}/>;
  if(mobile&&(!mobileEditing||!role))return <div className="mobile-roles" ref={editorRef}>
    {reordering?<header className="mobile-roles-heading mobile-roles-reorder-heading">
      <button type="button" disabled={saving} onClick={cancelReorder}>Cancel</button><b>Server Roles</b>
      <button type="button" disabled={saving||roleDrag.dragging||roleOrder?.join(',')===orderKey} onClick={saveRoleOrder}>{saving?"Saving…":"Save"}</button>
    </header>:mobileHeader("Server Roles",()=>{if(dirty){setError("Save or reset your role changes before leaving Roles.");return}onBackToSettings()},<button type="button" aria-label="Create role" onClick={create}><Plus/></button>)}
    {!reordering&&<label className="mobile-role-search settings-search-field"><Search/><input type="search" aria-label="Search roles" placeholder="Search roles" value={roleQuery} onChange={event=>setRoleQuery(event.target.value)}/></label>}
    <p className="mobile-roles-intro">{reordering?"Drag the handles to reorder roles. You can also use the arrow keys on a focused handle.":"Use roles to group server members and assign permissions."}</p>
    {error&&(!dirty||reordering)&&<p role="alert">{error}</p>}
    {!reordering&&everyone&&matchesRole(everyone)&&<div className="mobile-role-card">{roleRow(everyone,"Default permissions for all server members",<Users/>)}</div>}
    <div className="mobile-role-list-heading"><b>Roles · {customRoles.length}</b>{!reordering&&customRoles.length>1&&<button type="button" disabled={saving} onClick={()=>{roleOrderBase.current=orderKey;setRoleOrder(customRoles.map(item=>item.id));setReordering(true);setError("");editorRef.current?.closest("main")?.scrollTo(0,0)}}>Reorder</button>}</div>
    <div className="mobile-role-card" data-sort-list>{listedRoles.map((item,index)=>{
      const count=memberCounts.get(item.id)||0;
      return <div key={item.id}>{reordering?<div data-sort-id={item.id} className={`mobile-role-row${roleDrag.rowClass(item.id)}`}>
        <button type="button" className="pointer-sort-handle" disabled={saving||!canMove(item)} aria-label={`Reorder ${item.name}`} {...roleDrag.handle(item.id)} onKeyDown={event=>{
          if(!["ArrowUp","ArrowDown"].includes(event.key))return;
          event.preventDefault();
          const down=event.key==="ArrowDown",target=listedRoles[index+(down?1:-1)];
          if(target)moveRole(String(item.id),String(target.id),down);
        }}><GripVertical/></button>
        <i style={{background:item.color||undefined}}><Shield/></i><span><b>{item.name}</b><small>{formatNumber(count)} {count===1?"member":"members"}</small></span>
      </div>:roleRow(item,`${formatNumber(count)} ${count===1?"member":"members"}`,<Shield/>)}</div>;
    })}</div>
    {!listedRoles.length&&<p>{roleQuery?"No roles match your search.":"No custom roles yet."}</p>}
    {!reordering&&saveBar}
  </div>;
  if(!role)return null;
  const goBack=()=>{
    if(view!=="display"&&role.name!=="@everyone"){navigate("display");return}
    backToRoles();
  };
  const visiblePermissions=Object.entries(communityPermissionGroups)
    .map(([group,permissions])=>[group,permissions.filter(([,label])=>label.toLowerCase().includes(permissionQuery.trim().toLowerCase())||group.toLowerCase().startsWith(permissionQuery.trim().toLowerCase()))])
    .filter(([,permissions])=>permissions.length);
  return (
    <>
      <div ref={editorRef} className={`role-editor mooted-role-editor${mobile?" mobile-roles mobile-role-editor":""}`}>
        {!mobile&&<nav>
          <button onClick={create}>
            <Plus />
            Create role
          </button>
          {orderedRoles.map((item,index) => (
            <button
              className={`${item.id===selectedRole?'active ':''}server-role-sortable${roleIsLocked(item)?' role-row-locked':''}${draggedRole===item.id?' role-dragging':''}${roleDrop?.id===item.id?(roleDrop.after?' role-drop-after':' role-drop-before'):''}`}
              key={item.id}
              draggable={!saving&&item.name!=='@everyone'&&canMove(item)}
              title={item.name==='@everyone'?'Default role stays at the bottom':canMove(item)?'Drag to reorder · Alt + Arrow keys to move':'Read-only role'}
              onClick={()=>{setSelectedRole(item.id);setView('display')}}
              onDragStart={event=>{event.stopPropagation();setDraggedRole(item.id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/mooted-role',String(item.id))}}
              onDragOver={event=>{if(draggedRole===null||saving||(item.name!=="@everyone"&&!canMove(item)))return;event.preventDefault();event.dataTransfer.dropEffect='move';const box=event.currentTarget.getBoundingClientRect();setRoleDrop({id:item.id,after:item.name!=='@everyone'&&event.clientY>box.top+box.height/2})}}
              onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setRoleDrop(null)}}
              onDragEnd={()=>{setDraggedRole(null);setRoleDrop(null)}}
              onDrop={event=>{event.preventDefault();event.stopPropagation();const id=draggedRole;const box=event.currentTarget.getBoundingClientRect(),after=item.name!=='@everyone'&&event.clientY>box.top+box.height/2;setDraggedRole(null);setRoleDrop(null);if(id!==null)reorderRole(id,item.id,after)}}
              onKeyDown={event=>{if(!event.altKey||!['ArrowUp','ArrowDown'].includes(event.key)||item.name==='@everyone')return;event.preventDefault();const target=orderedRoles[index+(event.key==='ArrowUp'?-1:1)];if(target&&target.name!=='@everyone')reorderRole(item.id,target.id,event.key==='ArrowDown')}}
            >
              {item.name !== "@everyone" && <RoleMark role={item} colour={item.color}/>}{roleIsLocked(item)&&<LockKeyhole className="role-lock-icon" aria-label="Read-only role"/>}{item.name}
            </button>
          ))}
        </nav>}
        <section>
          {mobile?mobileHeader(role.name,goBack,null,view==="display"?"Role":view==="colour"?"Role colour":view==="members"?"Members":"Permissions"):<header className="role-editor-heading">
            <div>
              <h2>{canEditRole?"EDIT ROLE":"VIEW ROLE"} — {draft.name.toUpperCase()}</h2>
              <p>
                {isEveryone
                  ? "Set the default permissions for all server members."
                  : canEditRole ? "Change the role name and permissions, then save everything together." : "This role is at or above your highest role."}
              </p>
            </div>
          </header>}
          {!canEditRole ? <p className="role-read-only">Only the server owner or someone with a higher role and Manage Roles can edit, assign or delete this role.</p> : <>
          {!mobile&&<div className="role-editor-tabs">
            {!isEveryone && <button
              className={view === "display" ? "active" : ""}
              onClick={() => setView("display")}
            >
              Display
            </button>}
            <button
              className={view === "permissions" ? "active" : ""}
              onClick={() => setView("permissions")}
            >
              Permissions
            </button>
            {!isEveryone && <button
              className={view === "members" ? "active" : ""}
              onClick={() => setView("members")}
            >
              Manage Members (
              {
                detail.members.filter((member) =>
                  member.roleIds.includes(role.id),
                ).length
              }
              )
            </button>}
          </div>}
          {view === "display" && (
              <label className={mobile?"mobile-role-name":undefined}>
                ROLE NAME
                <input
                  value={draft.name}
                  disabled={role.name === "@everyone"}
                  onChange={(event) => update("name", event.target.value)}
                />
              </label>
          )}
          {((!mobile&&view==="display")||view==="colour")&&(
              <div className="role-colour-field">
                <span className="role-colour-label">Role colour</span>
                <small>Members use their highest role with a colour. Uncoloured roles are skipped.</small>
                <div className="role-color-palette"><button type="button" className={`role-no-color ${!draft.color ? "active" : ""}`} aria-label="No role colour" title="No colour — use default text" aria-pressed={!draft.color} onClick={()=>update("color", "")}><span aria-hidden="true" className="role-no-color-mark"/></button>
                  <input
                    aria-label="Custom solid role colour"
                    disabled={draft.color?.startsWith("linear-gradient")}
                    type="color"
                    value={draft.color?.match(/#[0-9a-f]{6}/i)?.[0] || "#99aab5"}
                    onChange={(event) => update("color", event.target.value)}
                  />
                  {palette.map((color) => (
                    <button
                      type="button"
                      aria-label={color}
                      className={
                        (draft.color || "").toLowerCase() === color ? "active" : ""
                      }
                      style={{ background: color }}
                      key={color}
                      onClick={() => update("color", color)}
                    />
                  ))}
                </div>
<RoleGradientPicker value={draft.color} name={draft.name} onChange={value=>update("color",value)}/>
              </div>
          )}
          {view==="display"&&<>
              {mobile&&<div className="mobile-role-card"><button type="button" className="mobile-role-link" onClick={()=>navigate("colour")}>
                <span>Role colour and style<small>{draft.color?.startsWith("linear-gradient")?"Gradient":draft.color||"Default"}</small></span>
                <i style={{background:draft.color||undefined}}/><ChevronRight/>
              </button></div>}
              <RoleIconField key={role.id} icon={draft.icon} disabled={saving} Picker={ServerEmojiPicker} onEmoji={emoji=>update("icon",emoji)} onFile={chooseIconFile} onRemove={()=>update("icon","")}/>
              <div className={mobile?"mobile-role-card mobile-role-toggles":undefined} style={mobile?undefined:{display:"contents"}}>
              <label className="role-toggle">
                <span>
                  <b>Display role members separately</b>
                  <small>
                    Show this role as its own group in the member list.
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.hoisted)}
                  onChange={(event) => update("hoisted", event.target.checked)}
                />
              </label>
              <label className="role-toggle">
                <span>
                  <b>Allow anyone to mention this role</b>
                  <small>Members can notify everyone assigned to it.</small>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.mentionable)}
                  onChange={(event) =>
                    update("mentionable", event.target.checked)
                  }
                />
              </label>
              </div>
              {mobile&&<div className="mobile-role-card">
                <button type="button" className="mobile-role-link" onClick={()=>navigate("permissions")}>Permissions<ChevronRight/></button>
                <button type="button" className="mobile-role-link" onClick={()=>navigate("members")}>Members<ChevronRight/></button>
              </div>}
              {!mobile && (detail.community.owner || detail.permissions?.administrator) && (
                <section className="role-view-as">
                  <div>
                    <b>View Server as Role</b>
                    <small>
                      Test which channels this role can see and which actions it can take. Only server owners and administrators can use this.
                    </small>
                  </div>
                  <button
                    type="button"
                    disabled={dirty}
                    title={dirty ? "Save or reset your changes before previewing this role" : undefined}
                    onClick={() => {
                      localStorage.setItem(`mooted:view-role:${detail.community.id}`, String(role.id));
                      window.dispatchEvent(new CustomEvent("mooted-view-as-role", { detail: { communityId: detail.community.id } }));
                    }}
                  >
                    View Server as Role <ArrowRight />
                  </button>
                </section>
              )}
              {role.name !== "@everyone" && (
                <button
                  className="role-delete"
                  onClick={() => {setError("");setDeleteOpen(true)}}
                >
                  <Trash2 />
                  Delete role
                </button>
              )}
          </>}
          {view==="permissions"&&<div className={mobile?undefined:"role-member-manager"}><label className={`${mobile?"mobile-role-search ":""}settings-search-field`}><Search/><input type="search" aria-label="Search permissions" placeholder="Search permissions" value={permissionQuery} onChange={event=>setPermissionQuery(event.target.value)}/></label></div>}
          {view==="permissions"&&!visiblePermissions.length&&<p role="status">No permissions match your search.</p>}
          {view === "permissions" &&
            visiblePermissions.map(
              ([group, permissions]) => (
                <div
                  className="permission-group role-permission-group"
                  key={group}
                >
                  <h3>{group}</h3>
                  {permissions.map(([id, label]) => (
                    <label key={id}>
                      <span>
                        <b>{label}</b>
                        <small>
                          {id === "viewChannel" ? "Allow this role to see channels. Other roles or channel overrides can also grant access." : `Allow members with this role to ${label.toLowerCase()}.`}
                        </small>
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(draft.permissions?.[id])}
                        onChange={(event) =>
                          update("permissions", {
                            ...draft.permissions,
                            [id]: event.target.checked,
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              ),
            )}
          {view === "members" && (
            <div className="role-member-manager">
              <label className="settings-search-field">
                <Search />
                <input
                  value={memberQuery}
                  onChange={(event) => setMemberQuery(event.target.value)}
                  placeholder="Search members"
                />
              </label>
              {members.map((member) => (
                <label key={member.id}>
                  <UserAvatar
                    user={member}
                    className="community-member-avatar"
                  />
                  <span>
                    <b>{member.displayName}</b>
                    <small>@{member.username}</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={member.roleIds.includes(role.id)}
                    disabled={role.name === "@everyone" || (isOwnBotRole(role, member) && member.roleIds.includes(role.id))}
                    title={isOwnBotRole(role, member) ? OWN_BOT_ROLE_HINT : undefined}
                    onChange={(event) =>
                      toggleMember(member, event.target.checked)
                    }
                  />
                </label>
              ))}
            </div>
          )}
          </>}
        </section>
      </div>
      {!deleteOpen&&!dirty&&error&&<p role="alert" className="role-editor-error">{error}</p>}
      {saveBar}
      {deleteOpen && canEditRole && !isEveryone && createPortal(
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && !saving && setDeleteOpen(false)
          }
        >
          <section className="delete-channel-dialog" role="dialog" aria-modal="true" aria-label="Delete role">
            <header>
              <h2>Delete role</h2>
              <button aria-label="Close" disabled={saving} onClick={() => setDeleteOpen(false)}>
                <X />
              </button>
            </header>
            <p>
              Are you sure you want to delete <b>{role.name}</b>? Members will
              immediately lose its permissions.
            </p>
            {error&&<p role="alert" className="role-editor-error">{error}</p>}
            <footer>
              <button disabled={saving} onClick={() => setDeleteOpen(false)}>Cancel</button>
              <button disabled={saving} onClick={remove}>{saving?"Deleting…":"Delete role"}</button>
            </footer>
          </section>
        </div>, document.body
      )}
    </>
  );
}

function CommunityImageCropModal({ file, type, onCancel, onDone, iconLabel="server icon" }) {
  const [preview,setPreview]=React.useState(null);
  const ready=preview?.file===file;
  const animated=ready&&preview.animated;
  const wide = type === "invite", banner = wide || type === "banner", bannerLabel = wide ? "invite background" : "banner",
    aspect = banner ? 16 / 9 : 1,
    outputWidth = wide ? 1920 : banner ? 960 : 512,
    outputHeight = wide ? 1080 : banner ? 540 : 512,
    canvasRef = React.useRef(null),
    imageRef = React.useRef(null),
    dragRef = React.useRef(null);
  const [zoom, setZoom] = React.useState(1),
    [offset, setOffset] = React.useState({ x: 0, y: 0 });
  React.useEffect(() => {
    const image = new window.Image(),
      url = URL.createObjectURL(file);
    let active = true;
    image.onload = async () => {
      const animated = file.type === "image/gif" ||
        (file.type === "image/webp" && hasWebpAnimation(await file.slice(0, 21).arrayBuffer().catch(() => null)));
      if (!active) return;
      imageRef.current = image;
      setPreview({file,url,animated});
    };
    image.src = url;
    return () => { active=false; URL.revokeObjectURL(url); };
  }, [file]);
  const cropRect = React.useCallback(() => {
    const image = imageRef.current;
    if (!image) return null;
    const imageAspect = image.naturalWidth / image.naturalHeight;
    let baseWidth, baseHeight;
    if (imageAspect > aspect) {
      baseHeight = image.naturalHeight;
      baseWidth = baseHeight * aspect;
    } else {
      baseWidth = image.naturalWidth;
      baseHeight = baseWidth / aspect;
    }
    const width = baseWidth / zoom,
      height = baseHeight / zoom,
      maxX = (image.naturalWidth - width) / 2,
      maxY = (image.naturalHeight - height) / 2;
    return {
      x: (image.naturalWidth - width) / 2 + offset.x * maxX,
      y: (image.naturalHeight - height) / 2 + offset.y * maxY,
      width,
      height,
    };
  }, [aspect, zoom, offset]);
  React.useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current,
      context = canvas?.getContext("2d"),
      rect = cropRect();
    if (!canvas || !context || !rect) return;
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    context.clearRect(0, 0, outputWidth, outputHeight);
    context.drawImage(
      imageRef.current,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      outputWidth,
      outputHeight,
    );
  }, [ready, cropRect, outputWidth, outputHeight]);
  const pointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, offset };
  };
  const pointerMove = (event) => {
    if (!dragRef.current) return;
    const bounds = event.currentTarget.getBoundingClientRect(),
      dx = (event.clientX - dragRef.current.x) / Math.max(1, bounds.width),
      dy = (event.clientY - dragRef.current.y) / Math.max(1, bounds.height);
    setOffset({
      x: Math.max(-1, Math.min(1, dragRef.current.offset.x - dx * 2)),
      y: Math.max(-1, Math.min(1, dragRef.current.offset.y - dy * 2)),
    });
  };
  const finish = () => {
    if(animated){onDone(file);return}
    canvasRef.current.toBlob(
      (blob) =>
        blob &&
        onDone(
          new File([blob], `${type}-${Date.now()}.webp`, {
            type: "image/webp",
          }),
        ),
      "image/webp",
      0.9,
    );
  };
  return (
    <div
      className="community-crop-shade"
      onMouseDown={(event) =>
        event.target === event.currentTarget && onCancel()
      }
    >
      <section className={`community-crop-modal${banner ? " banner" : ""}`}>
        <header>
          <h2>{animated?"Preview":"Crop"} {banner ? bannerLabel : iconLabel}</h2>
          <button type="button" onClick={onCancel}>
            <X />
          </button>
        </header>
        <p>
          {animated?"Your image stays animated and is fitted automatically when saved.":<>Drag to reposition your {banner ? bannerLabel : iconLabel} and use
          the controls to adjust the crop.</>}
        </p>
        <div
          className={`community-crop-stage${banner ? " banner" : ""}`}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        >
          <canvas ref={canvasRef} hidden={animated} style={animated?{display:"none"}:undefined} />
          {animated&&<img src={preview.url} alt="Animated image preview" draggable={false} style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>}
          {!ready && <span>Loading image…</span>}
        </div>
        <div className="community-crop-controls" hidden={animated} style={animated?{display:"none"}:undefined}>
          <label>
            <b>Zoom</b>
            <input
              type="range"
              min="1"
              max="3"
              step=".01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <label>
            <b>Height</b>
            <input
              type="range"
              min="-1"
              max="1"
              step=".01"
              value={offset.y}
              onChange={(event) =>
                setOffset((current) => ({
                  ...current,
                  y: Number(event.target.value),
                }))
              }
            />
          </label>
          <button
            type="button"
            title="Reset crop"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            ↻
          </button>
        </div>
        <footer>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            Reset
          </button>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={() => onDone(file)}>
            Skip cropping
          </button>
          <button
            type="button"
            className="primary"
            disabled={!ready}
            onClick={finish}
          >
            Save {banner ? bannerLabel : "icon"}
          </button>
        </footer>
      </section>
    </div>
  );
}

function CommunityOverview({ detail, save, saved, reload }) {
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

const autoModInitial = {enabled:false,common:{insults:false,sexual:false,profanity:false},keywords:[],allowList:[],spam:false,mentionSpam:false,mentionLimit:5,blockMessage:true,customMessage:"",alertChannelId:"",timeoutEnabled:false,timeoutMinutes:10,exemptRoleIds:[],exemptChannelIds:[]};
const autoModRuleInitial={id:"",name:"Block Custom Words",enabled:true,common:{insults:false,sexual:false,profanity:false},keywords:[],allowList:[],spam:false,mentionSpam:false,mentionLimit:5,blockMessage:true,customMessage:"",alertChannelId:"",timeoutEnabled:false,timeoutMinutes:10,exemptRoleIds:[],exemptChannelIds:[]};

function AutoModSettings({ detail, value, onSave }) {
  const hydrate = React.useCallback(() => ({...autoModInitial,...(value||{}),common:{...autoModInitial.common,...(value?.common||{})},keywords:value?.keywords||[],allowList:value?.allowList||[],exemptRoleIds:value?.exemptRoleIds||[],exemptChannelIds:value?.exemptChannelIds||[]}),[value]);
  const [draft,setDraft]=React.useState(hydrate);
  const [saved,setSaved]=React.useState("");
  const [advanced,setAdvanced]=React.useState(false);
  React.useEffect(()=>setDraft(hydrate()),[hydrate]);
  const set=(key,next)=>setDraft(current=>({...current,[key]:next}));
  const toggleList=(key,id)=>setDraft(current=>({...current,[key]:current[key].map(Number).includes(Number(id))?current[key].filter(item=>Number(item)!==Number(id)):[...current[key],Number(id)]}));
  const commit=async()=>{await onSave({...draft,mentionLimit:Math.min(50,Math.max(1,Number(draft.mentionLimit)||5)),timeoutMinutes:Math.min(10080,Math.max(1,Number(draft.timeoutMinutes)||10)),customMessage:draft.customMessage.slice(0,150)});setSaved("Saved");setTimeout(()=>setSaved(""),1800)};
  const textChannels=detail.channels.filter(channel=>channel.kind==="text");
  const level=draft.common?.sexual&&draft.common?.insults&&draft.common?.profanity&&draft.spam&&draft.mentionSpam?"strict":draft.common?.insults&&draft.common?.profanity&&draft.spam&&draft.mentionSpam?"balanced":!Object.values(draft.common||{}).some(Boolean)&&draft.spam&&draft.mentionSpam?"essential":"custom";
  const useLevel=next=>setDraft(current=>({...current,enabled:true,spam:true,mentionSpam:true,mentionLimit:next==="strict"?3:5,common:next==="strict"?{insults:true,sexual:true,profanity:true}:next==="balanced"?{insults:true,sexual:false,profanity:true}:{insults:false,sexual:false,profanity:false}}));
  return <section className="automod-settings">
    <header><div className="automod-mark"><ShieldCheck/></div><div><h2>AutoMod</h2><p>Stop harmful or disruptive messages before they are posted.</p></div><label className="server-switch"><input type="checkbox" checked={draft.enabled} onChange={e=>set("enabled",e.target.checked)}/><span/></label></header>
    <div className={!draft.enabled?"automod-body disabled":"automod-body"}>
      <article><h3>Choose a protection level</h3><p>You can start with one click and fine-tune it later.</p><div className="automod-levels">{[["essential","Essential","Blocks spam and mass mentions."],["balanced","Balanced","Recommended for most servers."],["strict","Strict","Filters every category with tighter limits."]].map(([key,title,help])=><button className={level===key?"active":""} onClick={()=>useLevel(key)} key={key}><span><b>{title}</b>{key==="balanced"&&<em>RECOMMENDED</em>}</span><small>{help}</small>{level===key&&<CircleCheck/>}</button>)}</div></article>
      <article><h3>Words you want to block</h3><p>Add one word or phrase per line. You can leave this empty and use the protection level alone.</p><textarea value={draft.keywords.join("\n")} onChange={e=>set("keywords",e.target.value.split(/\r?\n/).slice(0,1000))} placeholder={"Add blocked words or phrases…"}/></article>
      <article><h3>Where should alerts go?</h3><p>AutoMod can send moderators a copy of anything it blocks.</p><label className="automod-field"><MootedSelect value={draft.alertChannelId||""} onChange={e=>set("alertChannelId",Number(e.target.value)||"")}><option value="">Don't send alerts</option>{textChannels.map(channel=><option key={channel.id} value={channel.id}>#{channel.name}</option>)}</MootedSelect></label></article>
      <button type="button" className="automod-advanced-toggle" onClick={()=>setAdvanced(value=>!value)}>Advanced settings <ChevronDown className={advanced?"open":""}/></button>
      {advanced&&<article className="automod-advanced"><div className="automod-grid"><label className="automod-field"><span>MENTION LIMIT · {draft.mentionLimit}</span><input type="range" min="1" max="50" value={draft.mentionLimit} onChange={e=>set("mentionLimit",Number(e.target.value))}/></label><label className="automod-field"><span>TIMEOUT AFTER A MATCH</span><MootedSelect value={draft.timeoutEnabled?draft.timeoutMinutes:"off"} onChange={e=>e.target.value==="off"?set("timeoutEnabled",false):setDraft(current=>({...current,timeoutEnabled:true,timeoutMinutes:Number(e.target.value)}))}><option value="off">Do not timeout</option><option value="1">1 minute</option><option value="10">10 minutes</option><option value="60">1 hour</option><option value="1440">1 day</option></MootedSelect></label></div><label className="automod-field"><span>MESSAGE SHOWN WHEN BLOCKED</span><input value={draft.customMessage} maxLength="150" onChange={e=>set("customMessage",e.target.value)} placeholder="Your message was blocked by AutoMod."/></label><label className="automod-field"><span>ALLOWED WORDS</span><textarea value={draft.allowList.join("\n")} onChange={e=>set("allowList",e.target.value.split(/\r?\n/).slice(0,100))} placeholder="Words that should never be blocked"/></label><h3>Exemptions</h3><div className="automod-exempt"><div><b>ROLES</b>{detail.roles.filter(role=>role.name!=="@everyone").map(role=><label key={role.id}><input type="checkbox" checked={draft.exemptRoleIds.map(Number).includes(Number(role.id))} onChange={()=>toggleList("exemptRoleIds",role.id)}/><i style={{background:role.color||"#8d8994"}}/>{role.name}</label>)}</div><div><b>CHANNELS</b>{detail.channels.filter(channel=>["text","forum"].includes(channel.kind)).map(channel=><label key={channel.id}><input type="checkbox" checked={draft.exemptChannelIds.map(Number).includes(Number(channel.id))} onChange={()=>toggleList("exemptChannelIds",channel.id)}/><Hash/>{channel.name}</label>)}</div></div></article>}
    </div>
    <footer><span>{saved}</span><button onClick={commit}>Save AutoMod</button></footer>
  </section>
}

function AutoModRulesSettings({detail,value,onSave,onManageRoles}){
  const legacy=value&&!Array.isArray(value.rules)&&value.enabled&&(value.keywords?.length||value.spam||value.mentionSpam)?[{...autoModRuleInitial,...value,id:"legacy-rule",name:"AutoMod Protection"}]:[];
  const [rules,setRules]=React.useState(()=>value?.rules||legacy),[editing,setEditing]=React.useState(null),[saved,setSaved]=React.useState("");
  React.useEffect(()=>{if(!editing)setRules(value?.rules||legacy)},[value]);
  const textChannels=detail.channels.filter(channel=>channel.kind==="text");
  const saving=React.useRef(false);
  const persist=async next=>{
    if(saving.current)return false;
    saving.current=true;
    setSaved("Saving…");
    try{
      await onSave({enabled:true,rules:next});
      setRules(next);
      setSaved("Saved");
      return true;
    }catch(error){setSaved(error.message);return false}
    finally{saving.current=false}
  };
  const createRule=()=>setEditing({...autoModRuleInitial,id:`rule-${Date.now()}`});
  const saveRule=async()=>{
    if(!valid)return;
    const clean=items=>items.flatMap(item=>item.split(",")).map(item=>item.trim()).filter(Boolean);
    const rule={...editing,keywords:clean(editing.keywords),allowList:clean(editing.allowList)};
    const next=rules.some(item=>item.id===rule.id)?rules.map(item=>item.id===rule.id?rule:item):[...rules,rule];
    if(await persist(next))setEditing(current=>current?.id===rule.id?null:current);
  };
  const set=(key,next)=>setEditing(current=>({...current,[key]:next}));
  const toggleList=(key,id)=>setEditing(current=>({...current,[key]:current[key].map(Number).includes(Number(id))?current[key].filter(item=>Number(item)!==Number(id)):[...current[key],Number(id)]}));
  const openRule=rule=>setEditing({...autoModRuleInitial,...rule,common:{...autoModRuleInitial.common,...rule.common}});
  const ruleList=<section className="automod-rule-home"><header><div><h2>Rules</h2><p>Each rule blocks its own words, spam or mention limits. Use the switch to turn a rule on or off.</p></div>{onManageRoles&&<button className="automod-manage-roles" onClick={onManageRoles}>Manage roles</button>}<button onClick={createRule}><Plus/> Create Rule</button></header>{rules.length?<div className="automod-rule-list">{rules.map(rule=><article key={rule.id}><button className="automod-rule-copy" onClick={()=>openRule(rule)}><b>{rule.name}</b><small>{rule.keywords?.length||0} blocked phrase{rule.keywords?.length===1?"":"s"}{Object.values(rule.common||{}).some(Boolean)?" · common filters":""}{rule.spam?" · spam":""}{rule.mentionSpam?" · mentions":""}</small></button><button className="automod-rule-edit" onClick={()=>openRule(rule)}>Edit</button><label className="mooted-toggle" title={rule.enabled!==false?"Turn rule off":"Turn rule on"}><input type="checkbox" aria-label={`Enable ${rule.name}`} checked={rule.enabled!==false} onChange={e=>persist(rules.map(item=>item.id===rule.id?{...item,enabled:e.target.checked}:item))}/><span/></label><button className="automod-rule-delete" title="Delete rule" onClick={()=>persist(rules.filter(item=>item.id!==rule.id))}><Trash2/></button></article>)}</div>:<div className="automod-empty"><h3>No AutoMod rules yet</h3><p>Create a rule to start blocking unwanted messages.</p></div>}<footer role="status">{saved}</footer></section>;
  if(!editing)return ruleList;
  const valid=editing.name.trim()&&(editing.keywords.some(item=>item.trim())||editing.spam||editing.mentionSpam||Object.values(editing.common||{}).some(Boolean));
  return <>{ruleList}<section className="automod-rule-editor"><header><h3>{rules.some(rule=>rule.id===editing.id)?"Edit rule":"New rule"}</h3><div><label>RULE NAME<input value={editing.name} maxLength="80" onChange={e=>set("name",e.target.value)}/></label><label className="mooted-toggle"><input type="checkbox" checked={editing.enabled} onChange={e=>set("enabled",e.target.checked)}/><span/></label></div></header>
    <div className="automod-step"><b className="automod-step-number">1</b><section><h3>Choose what to block</h3><textarea value={editing.keywords.join("\n")} onChange={e=>set("keywords",e.target.value.split(/[\n,]/).map(item=>item.trim()).filter(Boolean).slice(0,1000))} placeholder="Enter words or phrases, one per line"/><small>Use <strong>*</strong> at the beginning or end for partial matching.</small><div className="automod-simple-options">{[["insults","Insults","Common insults and name-calling"],["sexual","Sexual content","Common explicit and sexual terms"],["profanity","Profanity","Common swear words"]].map(([key,label,help])=><label key={key}><input type="checkbox" checked={Boolean(editing.common?.[key])} onChange={e=>set("common",{...autoModRuleInitial.common,...editing.common,[key]:e.target.checked})}/><span><b>{label}</b><small>{help}</small></span></label>)}<label><input type="checkbox" checked={editing.spam} onChange={e=>set("spam",e.target.checked)}/><span><b>Spam content</b><small>Repeated text, links, invites, and scam patterns</small></span></label><label><input type="checkbox" checked={editing.mentionSpam} onChange={e=>set("mentionSpam",e.target.checked)}/><span><b>Mention spam</b><small>Block messages over {editing.mentionLimit} mentions</small></span></label></div><label className="automod-inline-field"><span>Mention limit · {editing.mentionLimit}<small>Used when mention spam is checked.</small></span><input type="range" min="1" max="50" value={editing.mentionLimit} onChange={e=>set("mentionLimit",Number(e.target.value))}/></label><label className="automod-inline-field"><span>Allowed words and phrases <small>(optional)</small></span><textarea value={editing.allowList.join("\n")} onChange={e=>set("allowList",e.target.value.split(/[\n,]/).map(item=>item.trim()).filter(Boolean).slice(0,100))} placeholder="Words that should never trigger this rule"/></label></section></div>
    <div className="automod-step"><b className="automod-step-number">2</b><section><h3>Choose a response</h3><label className="automod-response active"><ShieldCheck/><span><b>Block message</b><small>Stops matching messages from being posted.</small></span><CircleCheck/></label><div className="automod-response automod-response-select"><Hash/><span><b>Send alert</b><small>Send the flagged message to a moderator channel.</small></span><MootedSelect ariaLabel="Alert channel" value={editing.alertChannelId?String(editing.alertChannelId):""} onChange={e=>set("alertChannelId",e.target.value?Number(e.target.value):"")}><option value="">Don't send alerts</option>{textChannels.map(channel=><option value={String(channel.id)} key={channel.id}>#{channel.name}</option>)}</MootedSelect></div><div className="automod-response automod-response-select"><Clock3/><span><b>Time out member</b><small>Temporarily stop the member from messaging.</small></span><MootedSelect ariaLabel="Timeout length" value={editing.timeoutEnabled?String(editing.timeoutMinutes):"off"} onChange={e=>e.target.value==="off"?set("timeoutEnabled",false):setEditing(current=>({...current,timeoutEnabled:true,timeoutMinutes:Number(e.target.value)}))}><option value="off">Don't time out</option><option value="1">1 minute</option><option value="10">10 minutes</option><option value="60">1 hour</option><option value="1440">1 day</option></MootedSelect></div><label className="automod-inline-field"><span>Custom blocked message <small>(optional)</small></span><input value={editing.customMessage} maxLength="150" onChange={e=>set("customMessage",e.target.value)} placeholder="Your message was blocked by AutoMod."/></label></section></div>
    <div className="automod-step"><b className="automod-step-number">3</b><section><h3>Exempt roles or channels <small>(optional)</small></h3><p>Admins and members with Manage Server are always exempt.</p><div className="automod-exempt"><div><b>ROLES</b>{detail.roles.filter(role=>role.name!=="@everyone").map(role=><label key={role.id}><input type="checkbox" checked={editing.exemptRoleIds.map(Number).includes(Number(role.id))} onChange={()=>toggleList("exemptRoleIds",role.id)}/><i style={{background:role.color||"#8d8994"}}/>{role.name}</label>)}</div><div><b>CHANNELS</b>{detail.channels.filter(channel=>["text","forum"].includes(channel.kind)).map(channel=><label key={channel.id}><input type="checkbox" checked={editing.exemptChannelIds.map(Number).includes(Number(channel.id))} onChange={()=>toggleList("exemptChannelIds",channel.id)}/><Hash/>{channel.name}</label>)}</div></div></section></div>
    <footer><button onClick={()=>setEditing(null)}>Cancel</button><button disabled={!valid} onClick={saveRule}>Save Rule</button></footer>
  </section></>;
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

function CommunityEmojiPanel({ detail }) {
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

function CommunityFeaturePanel({ type, detail, saveCommunity }) {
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

function VoiceChannelConfig({ channel, onClose, onSaved }) {
  const [limit, setLimit] = React.useState(channel.voiceUserLimit || 0),
    [bitrate, setBitrate] = React.useState(channel.voiceBitrate || 96),
    [saving, setSaving] = React.useState(false),
    [error, setError] = React.useState("");
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch(`/api/channels/${channel.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voiceUserLimit: limit, voiceBitrate: bitrate }),
    });
    if (response.ok) {
      onSaved();
      return;
    }
    setError(
      (await response.json().catch(() => ({}))).error ||
        "Could not save voice settings.",
    );
    setSaving(false);
  };
  return (
    <div
      className="delete-channel-shade voice-config-shade"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <form className="server-dialog voice-config-dialog" onSubmit={save}>
        <header>
          <div>
            <small>VOICE CHANNEL</small>
            <h2>Limits &amp; quality</h2>
          </div>
          <button aria-label="Close" type="button" onClick={onClose}>
            <X />
          </button>
        </header>
        <p>Control room size and the audio bandwidth each peer can use.</p>
        <div className="voice-channel-settings-grid">
          <label>
            USER LIMIT
            <input
              type="number"
              min="0"
              max="99"
              value={limit}
              onChange={(event) =>
                setLimit(Math.max(0, Math.min(99, Number(event.target.value))))
              }
            />
            <small>
              0 means unlimited. Voice moderators can bypass a full room.
            </small>
          </label>
          <label>
            AUDIO BITRATE
            <MootedSelect
              value={bitrate}
              onChange={(event) => setBitrate(Number(event.target.value))}
            >
              <option value="32">32 kbps · Data saver</option>
              <option value="64">64 kbps · Clear</option>
              <option value="96">96 kbps · Balanced</option>
              <option value="128">128 kbps · High</option>
              <option value="256">256 kbps · Studio</option>
              <option value="384">384 kbps · Maximum</option>
            </MootedSelect>
            <small>
              Higher quality increases bandwidth for every P2P connection.
            </small>
          </label>
        </div>
        <div className="voice-config-features">
          <span>
            <ShieldCheck />
            Encrypted peer-to-peer transport
          </span>
          <span>
            <Mic />
            Staff mute and deafen permissions
          </span>
          <span>
            <Video />
            Camera and screen-share permission
          </span>
          <span>
            <Users />
            Move and disconnect member permission
          </span>
        </div>
        {error && <div className="server-dialog-error">{error}</div>}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </footer>
      </form>
    </div>
  );
}

// Welcome message posted when somebody joins: a random line with their name, in the same style as the poll and pin notices.
function JoinSystemMessage({message,user,idPrefix,onProfile,onDelete}){
  const name=message.displayName||message.username||'Someone',[before,after]=welcomeTemplate(message.system?.template).split('{user}');
  return <article id={`${idPrefix}-${message.id}`} className="poll-closed-notice">
    <ArrowRight className="poll-closed-icon" aria-hidden="true"/>
    <div>{before}<button type="button" onClick={event=>onProfile?.(event,{id:message.userId,displayName:message.displayName,username:message.username,avatarUrl:message.avatarUrl,bot:message.bot,botVerified:message.botVerified})}>{name}</button>{after}<time title={formatDateTime(message.createdAt)}>{noticeTime(message.createdAt,formatTime(message.createdAt))}</time></div>
    {onDelete&&<button type="button" className="poll-closed-delete" aria-label="Delete welcome message" title="Delete" onClick={onDelete}><Trash2/></button>}
  </article>;
}
const CommunityMessage=stableMessage(CommunityMessageContent,["reload","onProfile","onMarkUnread","onReply","onForward","onOpenPins"]);
function CommunityMessageContent({
  message,
  replyingToId=null,
  channelId=null,
  localOnly=false,
  apiBase="/api/community-messages",
  idPrefix="message",
  reportTarget=null,
  user,
  permissions,
  reload,
  onProfile,
  onMarkUnread,
  onReply,
  onForward,
  onOpenPins,
  communityId,
  communityIcon,
  customEmojis = [],
  members = [],
  channels = [],
  roles = [],
}) {
  const usableEmojis=customEmojis;
  customEmojis=useReactionEmojis(message,React.useMemo(()=>[...usableEmojis,...(message.customEmojis||[])],[usableEmojis,message.customEmojis]));
  const deleteLock=React.useRef(false),[deleting,setDeleting]=React.useState(false);
  const [pinConfirm,setPinConfirm]=React.useState(false);
  const [menu, setMenu] = React.useState(null),
    [editing, setEditing] = React.useState(false),
    [content, setContent] = React.useState(message.content),
    [reactionMenu, setReactionMenu] = React.useState(false),
    [emojiOpen, setEmojiOpen] = React.useState(false),
    [deleteOpen, setDeleteOpen] = React.useState(false),
    [reportOpen, setReportOpen] = React.useState(false),
    [imagePreview, setImagePreview] = React.useState(false),
    [imageMenu, setImageMenu] = React.useState(null),
    [reactionDetails, setReactionDetails] = React.useState(null),
    reactionMotion = null;
  const own = message.userId === user.id,
    mayDelete = own || canManageChatMessages(permissions),
    mayPin = canManageChatMessages(permissions),
    mayReact = permissions?.addReactions !== false;
  useEditableMessage({scope:'community:'+apiBase,message,enabled:own&&!localOnly&&!message.pending&&!message.failed&&!message.system&&!deleting,save:async value=>{await saveMessageEdit(`${apiBase}/${message.id}`,value);await reload?.()},start:()=>{setContent(message.content);setMenu(null);setEditing(true);requestAnimationFrame(()=>document.getElementById(`${idPrefix}-${message.id}`)?.scrollIntoView?.({block:'nearest'}))}});
  const mentioned =
    String(message.content || "").includes(`<@${user.publicId}>`) ||
    String(message.content || "").includes(`<@${user.id}>`) ||
    (Boolean(message.replyPing) && String(message.replyUserId) === String(user.id)) ||
    (String(message.content || "").includes("<@&") && (members.find((member) => String(member.id) === String(user.id))?.roleIds || []).some((id) => message.content.includes(`<@&${id}>`))) ||
    /(^|\s)@(everyone|here)\b/i.test(String(message.content || ""));
  React.useEffect(() => {
    if (!menu && !emojiOpen && !reactionMenu) return;
    const close = (event) => {
      if (
        !event.target.closest(
          ".server-context-menu,.server-message-emoji,.server-quick-reactions,.community-message-actions,.community-add-reaction",
        )
      ) {
        setMenu(null);
        setEmojiOpen(false);
        setReactionMenu(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu, emojiOpen, reactionMenu]);
  React.useEffect(() => {
    if (!imageMenu) return;
    const close = (event) => {
      if (!event.target.closest(".image-context-menu")) setImageMenu(null);
    };
    document.addEventListener("mousedown", close);
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("blur", close);
    };
  }, [imageMenu]);
  React.useEffect(() => {
    if (
      !message.announcement ||
      message.announcementSourceId ||
      message.publishedAt ||
      !canManageChatMessages(permissions) ||
      sessionStorage.getItem(`mooted:dismiss-publish:${message.id}`)
    )
      return;
    const article = document.getElementById(`message-${message.id}`),
      contentHost = article?.querySelector(
        ":scope > div:not(.community-message-actions)",
      );
    if (
      !contentHost ||
      contentHost.querySelector(".announcement-publish-prompt")
    )
      return;
    const prompt = document.createElement("div");
    prompt.className = "announcement-publish-prompt";
    prompt.innerHTML =
      '<span class="announcement-publish-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/></svg></span><b>Share with your followers</b><button type="button" class="publish">Publish</button><button type="button" class="dismiss" aria-label="Dismiss publish prompt">×</button>';
    prompt.querySelector(".dismiss").onclick = () => {
      sessionStorage.setItem(`mooted:dismiss-publish:${message.id}`, "1");
      prompt.remove();
    };
    prompt.querySelector(".publish").onclick = async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "Publishing…";
      const response = await fetch(
          `/api/community-messages/${message.id}/publish`,
          { method: "POST" },
        ),
        data = await response.json().catch(() => ({}));
      window.dispatchEvent(
        new CustomEvent("mooted-toast", {
          detail: {
            title: response.ok ? "Announcement published" : "Could not publish",
            message: response.ok
              ? `Delivered to ${data.deliveredCount} following server${data.deliveredCount === 1 ? "" : "s"}.`
              : data.error || "Try again later.",
          },
        }),
      );
      if (response.ok) {
        prompt.remove();
        await reload();
      } else {
        button.disabled = false;
        button.textContent = "Publish";
      }
    };
    contentHost.appendChild(prompt);
    return () => prompt.remove();
  }, [
    message.id,
    message.announcement,
    message.announcementSourceId,
    message.publishedAt,
    permissions?.manageMessages,
    reload,
  ]);
  const action=async(method,body)=>{if(method==='DELETE'&&deleteLock.current)return false;if(method==='DELETE'){deleteLock.current=true;setDeleting(true)}try{const response=await fetch(`${apiBase}/${message.id}`,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not update message.');if(method==='DELETE'&&apiBase==='/api/community-messages')window.dispatchEvent(new CustomEvent('mooted-message-deleted',{detail:{kind:'channel',id:message.id}}));await reload?.();return true}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message,tone:'warning'}}));return false}finally{if(method==='DELETE'){deleteLock.current=false;setDeleting(false)}}};
  const requestDelete=event=>{event?.preventDefault();event?.stopPropagation();setMenu(null);if(event?.shiftKey){event.currentTarget?.blur();void action('DELETE')}else setDeleteOpen(true)};
  const [reactions, react] = useInstantReactions(message.reactions, user, async (emoji) => {
    setReactionMenu(false);
    setEmojiOpen(false);
    const response = await fetch(
      `${apiBase}/${message.id}/reactions`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      },
    ).catch(() => null);
    if (response?.ok) await reload();
    else window.dispatchEvent(new CustomEvent("mooted-toast", { detail: { title: "Could not react", message: (await response?.json().catch(() => null))?.error || "Please try again.", tone: "warning" } }));
  });
  const openMenu = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if(localOnly)return;
    // Viewport coordinates; the menu is portalled. A button click hangs the menu off the button, a right-click opens it at the pointer.
    if (event.type === "click") {
      const rect = event.currentTarget.getBoundingClientRect();
      setMenu({ x: rect.right, y: rect.bottom, alignRight: true, flipY: rect.top });
    } else setMenu({ x: event.clientX, y: event.clientY });
  };
  const edited =
    localDate(message.updatedAt) - localDate(message.createdAt) > 1000;
  const publishedAnnouncement = Boolean(message.announcementSourceId),
    publishedName = publishedAnnouncement
      ? `${message.sourceCommunityName || "Server"}${message.sourceChannelName ? ` #${message.sourceChannelName}` : ""}`
      : message.displayName;
  // Only what the message says about its author: never start from the viewer, or their own profile fills the gaps.
  const author = {
    bot: message.bot,
    botVerified: message.botVerified,
    ...(message.webhook?message:{}),
    id: message.userId,
    displayName: publishedName,
    username: publishedAnnouncement ? "server" : message.username,
    avatarUrl: publishedAnnouncement
      ? message.sourceCommunityIconUrl
      : message.avatarUrl,
    decorations: publishedAnnouncement || message.webhook ? null : members.find(member=>String(member.id)===String(message.userId))?.decorations || null,
  };
  const authorRoleColor = memberRoleColour(roles,members.find(member=>member.id===message.userId));
  // The picker only offers emojis this person can use, not every emoji shown on the message.
  const customGroups = [];
  for (const emoji of usableEmojis) {
    let group = customGroups.find(
      (item) => item.communityId === emoji.communityId,
    );
    if (!group) {
      group = {
        communityId: emoji.communityId,
        communityName: emoji.communityName,
        communityIcon: emoji.communityIcon,
        emojis: [],
      };
      customGroups.push(group);
    }
    group.emojis.push(emoji);
  }
  if(message.system?.type==="pin")return <PinChatNotice message={message} id={idPrefix+"-"+message.id} targetId={message.system.targetId} scope="to this channel" onDelete={mayDelete&&!localOnly?()=>action("DELETE"):undefined} time={formatTime(message.createdAt)} onOpenPins={onOpenPins} onJump={id=>{
    const target=document.getElementById(idPrefix+"-"+id);
    if(target)target.scrollIntoView({block:"center"});else onOpenPins?.();
  }}/>;
  if(message.system?.type==="poll-closed")return <PollClosedNotice message={message} id={idPrefix+"-"+message.id} time={formatTime(message.createdAt)} onDelete={mayDelete&&!localOnly?()=>action("DELETE"):undefined} onJump={id=>{const list=document.getElementById(idPrefix+"-"+message.id)?.closest(".community-messages");let tries=0;const go=()=>{const target=document.getElementById(idPrefix+"-"+id);if(target){target.scrollIntoView({block:"center",behavior:"smooth"});target.classList.remove("reply-target-flash");void target.offsetWidth;target.classList.add("reply-target-flash");setTimeout(()=>target.classList.remove("reply-target-flash"),1400);return}/* Not loaded yet: scroll to the top so older history loads, then look again. */if(list&&++tries<40){list.scrollTop=0;setTimeout(go,250);return}window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Could not find this poll.",message:"It may have been deleted.",tone:"warning"}}))};go()}}/>;
  if (message.system?.type === "join")
    return <><JoinSystemMessage message={message} user={user} permissions={permissions} channelId={channelId} idPrefix={idPrefix} reload={reload} onProfile={onProfile} onDelete={mayDelete&&!localOnly?requestDelete:null}/>{deleteOpen&&<div className="delete-channel-shade" onMouseDown={event=>event.target===event.currentTarget&&setDeleteOpen(false)}><section className="delete-channel-dialog"><header><h2>Delete welcome message</h2><button onClick={()=>setDeleteOpen(false)}><X/></button></header><p>Remove this welcome message from the channel? This cannot be undone.</p><footer><button onClick={()=>setDeleteOpen(false)}>Cancel</button><button autoFocus onClick={async()=>{setDeleteOpen(false);await action("DELETE")}}>Delete message</button></footer></section></div>}</>;
  return (
    <article
      id={`${idPrefix}-${message.id}`}
      className={`community-message${String(replyingToId)===String(message.id)?" reply-target-active":""}${localOnly ? " chat-local-message" : ""}${message.grouped ? " grouped" : ""}${editing ? " editing-message" : ""}${mentioned ? " mentioned" : ""}${reactionMotion ? ` reaction-${reactionMotion.type}` : ""}`}
      onContextMenu={openMenu}
      onDoubleClick={event=>{if(!messageDoubleClicked(event)||editing||localOnly||message.pending||message.failed||deleting)return;getSelection()?.removeAllRanges();if(own){setContent(message.content);setEditing(true)}else onReply?.(message)}}
    >
      {message.grouped ? (
        <time className="grouped-message-time">
          {formatTime(message.createdAt)}
        </time>
      ) : (
        publishedAnnouncement ? (
          <span className="community-message-profile-button published-announcement-avatar">
            <UserAvatar user={author} className="community-message-avatar" />
          </span>
        ) : (
          <button
            className="community-message-profile-button"
            onClick={(event) => onProfile?.(event, author)}
            onContextMenu={(event) => openAuthorMenu(event, message)}
          >
            <UserAvatar user={author} className="community-message-avatar" />
          </button>
        )
      )}
      <div className="community-message-content">
        {message.replyToId && (
          <button
            className="community-message-reply-reference"
            onClick={() => {
              const target = document.getElementById(`${idPrefix}-${message.replyToId}`);
              target?.scrollIntoView({ behavior: "auto", block: "center" });
              target?.classList.add("reply-target-flash");
              setTimeout(() => target?.classList.remove("reply-target-flash"), 1100);
            }}
          >
            <UserAvatar className="reply-reference-avatar" user={{ displayName: message.replyDisplayName, username: message.replyUsername, avatarUrl: message.replyAvatarUrl }} />
            <b style={roleColourStyle(memberRoleColour(roles,members.find(member=>member.id===message.replyUserId)))}>{message.replyDisplayName || message.replyUsername || "Deleted message"}</b>
            <span><ReplyPreviewText text={String(message.replyContent || "").split(/\r?\n/).find((line) => line.trim())?.trim() || (message.replyImageUrl ? attachmentLabel(message.replyImageUrl) : "Original message unavailable")} members={members}/></span>
          </button>
        )}
        <UsedCommand message={message} members={members} onProfile={onProfile}/>
        {(message.forwardedFromId || message.forwardedAuthor) && (
          <div className="community-message-forwarded"><Forward /> Forwarded from <b>{message.forwardedAuthor || message.forwardedDisplayName || message.forwardedUsername || "a member"}</b></div>
        )}
        {!message.grouped && (
          <header>
            {publishedAnnouncement ? (
              <span className="community-message-author published-announcement-author">
                {publishedName}
              </span>
            ) : (
              <button
                className="community-message-author"
                onClick={(event) => onProfile?.(event, author)}
                onContextMenu={(event) => openAuthorMenu(event, message)}
              >
                <span className="message-author-name" style={roleColourStyle(authorRoleColor)}><NameText user={author} name={message.displayName} roleColour={authorRoleColor}/></span><MemberRoleIcon roles={roles} member={members.find(member=>member.id===message.userId)}/><ServerTag userId={message.userId} interactive/>
              </button>
            )}
            {Boolean(message.bot)&&<BotTag verified={!message.webhook&&message.botVerified}/>}
            {publishedAnnouncement && (
              <span className="published-announcement-badge">SERVER</span>
            )}
            <time title={formatDateTime(message.createdAt)}>{formatMessageTime(message.createdAt)}</time>
          </header>
        )}
        {editing ? (
          <MessageEditor className="community-message-edit" emojis={customEmojis} members={members} channels={channels} roles={roles} massMentions={Boolean(permissions?.mentionEveryone)} maxLength={messageLimitFor(user)} value={content} original={message.content||""} onChange={setContent} onCancel={()=>{setContent(message.content||"");setEditing(false)}} onSave={async value=>{await saveMessageEdit(`${apiBase}/${message.id}`,value);await reload();setEditing(false)}}/>
        ) : (
          <>
            {message.system?.type === "thinking" && !message.content && <ThinkingIndicator name={message.displayName} />}
            {message.poll ? (
              <PollCard messageId={message.id} poll={message.poll} canEnd={own || Boolean(permissions?.manageMessages || permissions?.administrator)} onChanged={reload}/>
            ) : message.content && (
              <MessageMarkdown channels={channels}
                text={visibleMessageText(message)}
                emojis={customEmojis}
                members={members}
                roles={roles}
                edited={edited}
                onMemberClick={onProfile}
              />
            )}
            <LinkPreviews
              text={visibleMessageText(message)}
              embeds={message.embeds}
              suppressed={message.suppressEmbeds}
              onRemove={own || mayPin ? () => action("PATCH", { suppressEmbeds: true }) : undefined}
              members={members} roles={roles} channels={channels} onMemberClick={onProfile} onImageClick={setImagePreview}
            />
            <MessageComponents message={message} source="channel" />
            {isSticker(message.imageUrl) && <MessageSticker src={message.imageUrl}/>}
            {message.imageUrl && !isSticker(message.imageUrl) && (
              <div className="chat-image-attachment">
                <EmbeddedGif
                  src={message.imageUrl}
                  onClick={(event) => {
                    event.stopPropagation();
                    setImagePreview(true);
                  }}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setMenu(null);
                    setImageMenu({
                      left: Math.max(
                        8,
                        Math.min(event.clientX, window.innerWidth - 222),
                      ),
                      top: Math.max(
                        8,
                        Math.min(event.clientY, window.innerHeight - 154),
                      ),
                    });
                  }}
                />
                {message.imageExpiresAt && (
                  <small className="chat-image-expiry">
                    Expires on{" "}
                    {new Date(message.imageExpiresAt).toLocaleDateString(
                      undefined,
                      { month: "short", day: "numeric", year: "numeric" },
                    )}
                  </small>
                )}
              </div>
            )}
            <ExtraMessageAttachments message={message} onPreview={setImagePreview}/>
            {!message.imageUrl && message.imageExpiresAt && <AttachmentExpired />}
          </>
        )}
        {reactions.length > 0 && (
          <div className="community-message-reactions">
            {reactions.map((reaction) => {
              const custom = customEmojis.find(
                  (emoji) =>
                    `:${emoji.communityId}_${emoji.name}:` === reaction.emoji,
                ),
                // A custom emoji that was deleted has no picture any more, so only its name is left.
                lost = custom ? "" : /^:(?:\d+_)?([a-z0-9_+-]+):$/i.exec(reaction.emoji)?.[1] || "",
                reactors = reaction.reactors || [],
                label = custom
                  ? custom.name
                  : lost || reactionEmojiName(reaction.emoji) || "emoji",
                names = reactors.map((item) => item.displayName);
              return (
                <button
                  className={reaction.reacted ? "active" : ""}
                  key={reaction.emoji}
                  onPointerEnter={event=>{
                    const button=event.currentTarget,card=button.querySelector('.reaction-hover-card');
                    if(!card)return;
                    const viewport=button.closest('.community-messages'),bounds=button.getBoundingClientRect();
                    const top=viewport?.getBoundingClientRect().top||0;
                    button.dataset.reactionPlacement=bounds.top-(card.getBoundingClientRect().height||90)-12<top?'below':'above';const box=viewport?.getBoundingClientRect(),width=card.getBoundingClientRect().width||card.offsetWidth||0,center=bounds.left+bounds.width/2;let shift=0;if(box&&width){const minLeft=box.left+8,maxLeft=box.right-8-width,left=center-width/2;shift=left<minLeft?minLeft-left:left>maxLeft?Math.max(minLeft,maxLeft)-left:0}button.style.setProperty('--reaction-shift',shift+'px');
                  }}
                  type="button"
                  aria-pressed={reaction.reacted}
                  onClick={() => react(reaction.emoji)}
                  onContextMenu={event=>{event.preventDefault();event.stopPropagation();setReactionDetails(reaction.emoji)}}
                >
                  {custom ? (
                    <EmojiImage
                      className="reaction-custom-emoji"
                      src={custom.imageUrl}
                      alt={`:${custom.name}:`}
                    />
                  ) : (
                    lost ? <span className="reaction-lost-emoji">:{lost}:</span> : <Twemoji>{reaction.emoji}</Twemoji>
                  )}
                  <small>{formatNumber(reaction.count)}</small>
                  <span
                    className={"reaction-hover-card" + (lost ? " no-picture" : "")}
                  >
                    <strong>
                      {custom ? (
                        <img src={custom.imageUrl} alt={`:${custom.name}:`} />
                      ) : (
                        !lost && <Twemoji>{reaction.emoji}</Twemoji>
                      )}
                    </strong>
                    <span>
                      <b>
                        :{label}: reacted by{" "}
                        {names.length
                          ? names.slice(0, 2).join(", ")
                          : `${formatNumber(reaction.count)} ${reaction.count === 1 ? "person" : "people"}`}
                      </b>
                      <em>Click to react · Right-click to view reactions</em>
                    </span>
                  </span>
                </button>
              );
            })}
            {mayReact && (
              <button
                className="community-add-reaction"
                title="Add reaction"
                onClick={() => setEmojiOpen((value) => !value)}
              >
                <Smile />
              </button>
            )}
          </div>
        )}
        {Boolean(message.pinned) && (
          <span className="community-message-pinned">
            <Pin />
            Pinned
          </span>
        )}
      </div>
      {!localOnly&&<MessageHoverBar className="community-message-actions" messageKey={`${idPrefix}-${message.id}`} own={own} open={Boolean(menu||emojiOpen)} pinned={Boolean(message.pinned)} deleting={deleting} customEmojis={customEmojis}
        onReact={mayReact?react:undefined}
        onPickReaction={mayReact?()=>{setReactionMenu(false);setEmojiOpen(value=>!value)}:undefined}
        onReply={onReply?()=>onReply(message):undefined}
        onEdit={()=>{setContent(message.content);setEditing(true)}}
        onForward={onForward?()=>onForward(message):undefined}
        onCopyId={developerMode()?()=>navigator.clipboard?.writeText(String(message.id)):undefined}
        onCopyLink={()=>navigator.clipboard?.writeText(`${location.origin}${location.pathname}${location.search}#${idPrefix}-${message.id}`)}
        onMarkUnread={onMarkUnread?()=>onMarkUnread(message):undefined}
        onPin={mayPin?event=>{if(event.shiftKey)void action("PATCH",{pinned:!message.pinned});else setPinConfirm(message.pinned?"unpin":"pin")}:undefined}
        onDelete={mayDelete?requestDelete:undefined}
        onMore={openMenu}
      />}
      {reactionMenu && (
        <div className="server-quick-reactions">
          <QuickReactions customEmojis={customEmojis} onPick={react}/>
          <button
            title="More emoji"
            onClick={() => {
              setReactionMenu(false);
              setEmojiOpen(true);
            }}
          >
            <Plus />
          </button>
        </div>
      )}
      {emojiOpen && (
        createPortal(<div className="community-mode message-reaction-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setEmojiOpen(false)}}><ServerEmojiPicker
          onClose={()=>setEmojiOpen(false)}
          className="server-message-emoji portal-message-emoji"
          groups={customGroups}
          communityId={communityId}
          communityIcon={communityIcon}
          onPick={(emoji, meta) => {
            setEmojiOpen(false);
            if (!meta?.gif) react(emoji);
          }}
        /></div>,document.body)
      )}
      {menu && (
        <MessageActionMenu
          onClose={() => setMenu(null)} onReact={mayReact ? react : undefined} reactions={reactions} customEmojis={customEmojis}
          className="server-context-menu message-context-menu"
          anchor={menu}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {mayReact && (
            <>
              <div className="context-quick-reactions">
                <QuickReactions customEmojis={customEmojis} onPick={react}/>
              </div>
              <button
                onClick={() => {
                  setEmojiOpen(true);
                  setMenu(null);
                }}
              >
                <Smile />
                Add reaction <ArrowRight />
              </button>
              <hr />
            </>
          )}
          {onMarkUnread&&<button
            onClick={() => {
              onMarkUnread(message);
              setMenu(null);
            }}
          >
            <MailOpen />
            Mark as unread
          </button>}
          <button
            onClick={() =>
              navigator.clipboard?.writeText(
                message.content || message.imageUrl,
              )
            }
          >
            <Copy />
            Copy text
          </button>
          <button
            onClick={() =>
              navigator.clipboard?.writeText(
                `${location.origin}${location.pathname}${location.search}#${idPrefix}-${message.id}`,
              )
            }
          >
            <Link2 />
            Copy message link
          </button>
          {own && (
            <button
              onClick={() => {
                setContent(message.content);
                setEditing(true);
                setMenu(null);
              }}
            >
              <Pencil />
              Edit message
            </button>
          )}
          {mayPin && (
            <button
              onClick={event => {setMenu(null);if(event.shiftKey)void action("PATCH",{pinned:!message.pinned});else setPinConfirm(message.pinned?"unpin":"pin")}}
            >
              <Pin />
              {message.pinned ? "Unpin message" : "Pin message"}
            </button>
          )}
          <button onClick={() => { setMenu(null); onReply?.(message); }}>
            <Reply />
            Reply
          </button>
          {onForward&&<button onClick={() => { setMenu(null); onForward(message); }}>
            <Forward />
            Forward
          </button>}
          <hr />
          {developerMode() && <button
            onClick={() => navigator.clipboard?.writeText(String(message.id))}
          >
            <Snowflake />
            Copy message ID
          </button>}
          <button
            className="danger"
            onClick={() => {
              setMenu(null);
              setReportOpen(true);
            }}
          >
            <Flag />
            Report message
          </button>
          {mayDelete && (
            <button className="danger" onClick={requestDelete}>
              <Trash2 />
              Delete message
            </button>
          )}
        </MessageActionMenu>
      )}
      {deleteOpen && (
        <div
          className="delete-channel-shade"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setDeleteOpen(false)
          }
        >
          <section className="delete-channel-dialog">
            <header>
              <h2>Delete message</h2>
              <button aria-label="Close" onClick={() => setDeleteOpen(false)}>
                <X />
              </button>
            </header>
            <p>
              Are you sure you want to delete this message? This cannot be
              undone.
            </p>
            <footer>
              <button onClick={() => setDeleteOpen(false)}>Cancel</button>
              <button
                autoFocus
                onClick={async () => {
                  setDeleteOpen(false);
                  await action("DELETE");
                }}
              >
                Delete message
              </button>
            </footer>
          </section>
        </div>
      )}
      {reportOpen && (
        <ReportDialog
          kind="message"
          target={{...(reportTarget||{messageId:message.id}),communityId}}
          person={message.webhook||message.system?null:{id:message.userId,name:message.displayName}}
          name={message.displayName}
          content={message.content ? <EmojiText text={message.content} emojis={customEmojis}/> : attachmentLabel(message.imageUrl)}
          avatar={message.avatarUrl}
          date={message.createdAt}
          onClose={() => setReportOpen(false)}
        />
      )}
      {reactionDetails && <ReactionSheet reactions={reactions} selected={reactionDetails} onSelect={setReactionDetails} userId={user.id} Avatar={UserAvatar} onRemove={react} onClose={() => setReactionDetails(null)} renderEmoji={(token) => { const custom = customEmojis.find((emoji) => `:${emoji.communityId}_${emoji.name}:` === token); return custom ? <img src={custom.imageUrl} alt={`:${custom.name}:`} /> : <Twemoji>{token}</Twemoji>; }} />}
      {imageMenu && (
        <ImageContextMenu
          src={message.imageUrl}
          position={imageMenu}
          onClose={() => setImageMenu(null)}
        />
      )}
      {imagePreview && (
        <ImageLightbox
          src={typeof imagePreview==='string'?imagePreview:message.imageUrl}
          onClose={() => setImagePreview(false)}
        />
      )}
    {pinConfirm&&<PinMessageDialog message={message} unpin={pinConfirm==="unpin"} onClose={()=>setPinConfirm(false)} onConfirm={()=>action("PATCH",{pinned:pinConfirm==="pin"})}/>}
    </article>
  );
}

async function openAnnouncementFollowModal(channel) {
  const response = await fetch(
      `/api/channels/${channel.id}/follow-destinations`,
    ),
    data = await response.json().catch(() => ({}));
  if (!response.ok) {
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: {
          title: "Could not follow channel",
          message: data.error || "Try again later.",
        },
      }),
    );
    return;
  }
  const shade = document.createElement("div");
  shade.className = "announcement-follow-shade";
  let community = null,
    targetChannel = null;
  shade.innerHTML = `<section class="announcement-follow-modal"><header><span class="announcement-source-icon"></span><span class="announcement-source-copy"><small>${String(data.source?.communityName || "Server").replace(/[<>&]/g, "")}</small><b><svg class="announcement-follow-megaphone" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>${channel.name.replace(/[<>&]/g, "")}</b></span></header><main><h2>Add this channel’s updates to your server</h2><p>Select a server and text channel for published updates.</p><label>SERVER<div class="announcement-follow-select server"><button type="button"><span>Select a server</span><svg class="announcement-follow-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div></div></div></label><label class="channel-label">CHANNEL<div class="announcement-follow-select channel"><button type="button" disabled><span>Select a channel</span><svg class="announcement-follow-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div></div></div></label><small>Only destinations where you have Manage Channels permission are shown.</small></main><footer><button type="button" class="cancel">Cancel</button><button type="button" class="follow" disabled>Follow</button></footer></section>`;
  document.body.appendChild(shade);
  const sourceIcon = shade.querySelector(".announcement-source-icon");
  if (data.source?.communityIconUrl) {
    const image = document.createElement("img");
    image.src = data.source.communityIconUrl;
    image.alt = "";
    sourceIcon.appendChild(image);
  } else
    sourceIcon.textContent = String(data.source?.communityName || "S")
      .slice(0, 2)
      .toUpperCase();
  const close = () => shade.remove(),
    serverSelect = shade.querySelector(".server"),
    channelSelect = shade.querySelector(".channel"),
    follow = shade.querySelector(".follow");
  const closeMenus = (except) =>
    shade
      .querySelectorAll(".announcement-follow-select")
      .forEach(
        (select) => select !== except && select.classList.remove("open"),
      );
  const renderChannels = () => {
    const menu = channelSelect.lastElementChild,
      button = channelSelect.firstElementChild;
    menu.innerHTML = "";
    button.disabled = !community;
    button.querySelector("span").textContent = targetChannel
      ? `# ${targetChannel.name}`
      : "Select a channel";
    for (const item of community?.channels || []) {
      const option = document.createElement("button");
      option.type = "button";
      option.innerHTML = `<span class="destination-channel-icon">#</span><span>${item.name.replace(/[<>&]/g, "")}</span>`;
      option.onclick = (event) => {
        event.stopPropagation();
        targetChannel = item;
        channelSelect.classList.remove("open");
        renderChannels();
        follow.disabled = false;
        requestAnimationFrame(() => channelSelect.classList.remove("open"));
      };
      menu.appendChild(option);
    }
  };
  const serverMenu = serverSelect.lastElementChild;
  for (const item of data.communities || []) {
    const option = document.createElement("button");
    option.type = "button";
    const icon = document.createElement("span");
    icon.className = "destination-server-icon";
    if (item.iconUrl) {
      const image = document.createElement("img");
      image.src = item.iconUrl;
      image.alt = "";
      icon.appendChild(image);
    } else icon.textContent = item.name.slice(0, 2).toUpperCase();
    const name = document.createElement("span");
    name.textContent = item.name;
    option.append(icon, name);
    option.onclick = (event) => {
      event.stopPropagation();
      community = item;
      targetChannel = null;
      serverSelect.firstElementChild.querySelector("span").textContent =
        item.name;
      serverSelect.classList.remove("open");
      follow.disabled = true;
      renderChannels();
      requestAnimationFrame(() => serverSelect.classList.remove("open"));
    };
    serverMenu.appendChild(option);
  }
  for (const select of shade.querySelectorAll(".announcement-follow-select"))
    select.firstElementChild.onclick = () => {
      if (select.firstElementChild.disabled) return;
      closeMenus(select);
      select.classList.toggle("open");
    };
  shade.querySelector(".cancel").onclick = close;
  shade.onclick = (event) => {
    if (event.target === shade) close();
    else if (!event.target.closest(".announcement-follow-select")) closeMenus();
  };
  follow.onclick = async () => {
    follow.disabled = true;
    follow.textContent = "Following…";
    const result = await fetch(`/api/channels/${channel.id}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetChannelId: targetChannel.id }),
      }),
      payload = await result.json().catch(() => ({}));
    if (result.ok) {
      close();
      window.dispatchEvent(
        new CustomEvent("mooted-toast", {
          detail: {
            title: "Announcement channel followed",
            message: `Updates will be sent to #${targetChannel.name} in ${community.name}.`,
          },
        }),
      );
    } else {
      follow.disabled = false;
      follow.textContent = "Follow";
      window.dispatchEvent(
        new CustomEvent("mooted-toast", {
          detail: {
            title: "Could not follow channel",
            message: payload.error || "Try again later.",
          },
        }),
      );
    }
  };
}

// Right-click on a name or picture in chat: the same menu as in the member list. On phones a hold still opens the message's options.
const openAuthorMenu = (event, message) => {
  if (message.webhook || !matchMedia("(pointer:fine)").matches) return;
  const opened = !window.dispatchEvent(new CustomEvent("mooted-member-menu", { cancelable: true, detail: { userId: message.userId, left: event.clientX, top: event.clientY } }));
  if (opened) { event.preventDefault(); event.stopPropagation(); }
};

function CommunityView({
  queuedTexts,
  setQueuedTexts,
  onMessageSent,
  detail: communityDetail,
  channelId,
  messages,
  messagesChannelId,
  reload,
  reloadCommunity,
  user,
  typers = [],
  messagePage = {},
  loadOlder,
  loadNewer,
  sendRealtime,
}) {
  const mobileSheet=useMobileAppSheet();
  // Memoized: a new `detail`/`permissions` object on every keystroke made every message re-render (typing lag).
  const detail=React.useMemo(()=>({...communityDetail,permissions:channelUiPermissions(communityDetail,channelId,user.id)}),[communityDetail,channelId,user.id]);
  const selfMember=React.useMemo(()=>communityDetail?.members?.find(member=>String(member.id)===String(user.id)),[communityDetail,user.id]);
  const ephemeralMessages=useEphemeralMessages({channelId});
  const blockedUsers=useBlockedUsers();
  // Typing must not redraw this whole view: only DraftScope, around the chat bar, follows every key.
  const draftStore = useChannelDraft(user.id,channelId), setDraft = draftStore.set;
  const [applicationCommands,setApplicationCommands]=React.useState([]),[selectedCommandApp,setSelectedCommandApp]=React.useState(null);
  const commandFields=React.useRef(null);
  const updateCommandFields=React.useCallback(payload=>{commandFields.current=payload},[]);
  // A fully typed, known slash command ("/ping" or "/ping args") switches the chat bar into command mode.
  const slashCommandIn=draft=>{const name=String(draft||'').match(/^\/([a-z0-9_-]+)(?:\s|$)/i)?.[1]?.toLowerCase();if(!name)return null;const matches=applicationCommands.filter(command=>command.name.toLowerCase()===name);return matchCommandDraft(applicationCommands,draft,selectedCommandApp)||matches.find(command=>command.applicationId===selectedCommandApp)||matches[0]||null};
  const commandMode=useDraft(draftStore,text=>text.startsWith('/'));
  React.useEffect(()=>{let active=true;if(!channelId)return;fetch('/api/channels/'+channelId+'/application-commands').then(response=>response.ok?response.json():{commands:[]}).then(data=>{if(active)setApplicationCommands(data.commands||[])}).catch(()=>{if(active)setApplicationCommands([])});return()=>{active=false}},[channelId,commandMode,detail.members.length]);
  const messagesRef = React.useRef(null);
  const composerRef = React.useRef(null);
  const stickMessagesToBottom = React.useRef(true);
  const [messagesListElement,setMessagesListElement]=React.useState(null);
  const attachMessagesList=React.useCallback(element=>{messagesRef.current=element;setMessagesListElement(element)},[]);
  const [memberProfile, setMemberProfile] = React.useState(null);
  const [memberContext, setMemberContext] = React.useState(null);
  const [membersOpen, setMembersOpen] = React.useState(()=>typeof window==='undefined'||!window.matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches);
  const [pinnedOpen, setPinnedOpen] = React.useState(false);
  const pinsPresent = usePinPopoutPresence(pinnedOpen,()=>setPinnedOpen(false));
  const [channelTopicOpen, setChannelTopicOpen] = React.useState(false);
  const [mobileMemberTab,setMobileMemberTab]=React.useState("members");
  const memberSheetDismiss=React.useRef(false);
  const dismissMemberSheet=()=>{
    if(memberSheetDismiss.current)return;
    const panel=document.querySelector('.mooted-app>.community-members');
    if(!panel||prefersReducedMotion()){setMembersOpen(false);return}
    memberSheetDismiss.current=true;
    const current=getComputedStyle(panel);
    const backdrop=document.querySelector('.mooted-app>.mobile-member-sheet-backdrop');
    backdrop?.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out',fill:'forwards'});
    const animation=panel.animate([{translate:current.translate==='none'?'0 0':current.translate,opacity:current.opacity},{translate:'0 100%',opacity:1}],{duration:220,easing:'cubic-bezier(.32,0,.67,0)',fill:'forwards'});
    // Keep the final frame until React removes the sheet; cancelling here
    // briefly restored its open position before the unmount was committed.
    animation.finished.catch(()=>{}).then(()=>{setMembersOpen(false);memberSheetDismiss.current=false});
  };
  const memberSheetDrag=useSheetDrag(".community-members",()=>setMembersOpen(false),{expandable:true});
  // Mobile: the channel details sheet closes on Escape and when you go back to the channel list (drawer).
  React.useEffect(()=>{
    if(!membersOpen||!mobileSheet)return;
    const escape=event=>{if(event.key==="Escape"&&!event.defaultPrevented&&!document.querySelector('[data-m3-open]:not([data-m3-ghost])'))dismissMemberSheet()};
    const drawer=new MutationObserver(()=>{if(document.body.classList.contains('mobile-drawer-open'))setMembersOpen(false)});
    window.addEventListener("keydown",escape);drawer.observe(document.body,{attributes:true,attributeFilter:['class']});
    return()=>{window.removeEventListener("keydown",escape);drawer.disconnect()};
  },[membersOpen,mobileSheet]);
  const membersBeforeSearch=React.useRef(true),submittedSearchRef=React.useRef('');
  const search=useServerSearch({communityId:detail.community.id,userId:user.id,
    onOpen:()=>{membersBeforeSearch.current=membersOpen;setMembersOpen(true)},
    onClose:()=>{if(submittedSearchRef.current)setMembersOpen(membersBeforeSearch.current)}});
  const submittedSearch=search.submitted;submittedSearchRef.current=submittedSearch;
  const [composerMenu, setComposerMenu] = React.useState(false);
  const [pollDialog, setPollDialog] = React.useState(false);
  const [emojiPicker, setEmojiPicker] = React.useState(false);
  const [emojiGroups, setEmojiGroups] = React.useState([]);
  const [uploading, setUploading] = React.useState(false);
  const [pendingImage, setPendingImage] = React.useState(null);
  const [pendingImagePreview, setPendingImagePreview] = React.useState(false);
  const [replyingTo, setReplyingTo, replyPing, setReplyPing] = useDraftReply(draftStore);
  React.useLayoutEffect(()=>{const list=messagesRef.current;if(replyingTo&&list&&stickMessagesToBottom.current)list.scrollTop=list.scrollHeight},[replyingTo?.id]);
  const [forwardingMessage, setForwardingMessage] = React.useState(null);
  const [forwardQuery, setForwardQuery] = React.useState("");
  const [forwardDestination, setForwardDestination] = React.useState(null);
  const [forwardDestinations, setForwardDestinations] = React.useState([]);
  const [forwardComment, setForwardComment] = React.useState("");
  const [mentionIndex, setMentionIndex] = React.useState(0);
  const [unreadSince, setUnreadSince] = React.useState(null);
  const [slowmodeRemaining, setSlowmodeRemaining] = React.useState(0);
  const [locallyTyping, setLocallyTyping] = React.useState(false);
  const typingTimer = React.useRef(null);
  const lastTypingSent = React.useRef(0);
  const readInitialised = React.useRef(null);
  const initialMessageScroll = React.useRef(null);
  const imageInput = React.useRef(null);
  const historyLoading = React.useRef(false);
  const [historyLoadingDirection, setHistoryLoadingDirection] = React.useState(null);
  const historyReadyAt = React.useRef(Date.now() + 700);
  React.useEffect(()=>{const update=event=>setMemberProfile(current=>String(current?.member?.id)===String(event.detail?.userId)?{...current,member:{...current.member,online:Boolean(event.detail.online),mobile:Boolean(event.detail.mobile)}}:current);window.addEventListener('mooted-presence-updated',update);return()=>window.removeEventListener('mooted-presence-updated',update)},[])
  useAttachmentCleanup(pendingImage);
  React.useEffect(()=>{const close=()=>setMemberProfile(null);window.addEventListener('mooted-close-mini-profiles',close);return()=>window.removeEventListener('mooted-close-mini-profiles',close)},[])
  React.useEffect(()=>{const dismiss=()=>{setMembersOpen(false);setMemberContext(null);setMemberProfile(null)};window.addEventListener('mooted-dismiss-mobile-overlays',dismiss);return()=>window.removeEventListener('mooted-dismiss-mobile-overlays',dismiss)},[])
  const scrollPaging=React.useRef({});
  scrollPaging.current={hasMoreBefore:messagePage.hasMoreBefore,hasMoreAfter:messagePage.hasMoreAfter,loadOlder,loadNewer};
  React.useEffect(() => {
    const list = messagesListElement;
    if (!list) return;
    let scrollFrame,height=list.scrollHeight,top=list.scrollTop,intentUntil=0;
    const intent=()=>{intentUntil=performance.now()+250};
    const keyIntent=event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))intent()};
    const remember = () => {
      const nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<16;
      // A picture that is still loading makes the list taller and scrolls it by itself. Only the reader scrolling up stops
      // the chat following the newest message (the same rule as in dm.jsx).
      const grew=list.scrollHeight!==height,movedUp=list.scrollTop<top-1;height=list.scrollHeight;top=list.scrollTop;
      if(scrollPaging.current.hasMoreAfter)stickMessagesToBottom.current=false;
      else if(!stickMessagesToBottom.current||movedUp&&(!grew||performance.now()<intentUntil))stickMessagesToBottom.current=nearBottom;
      if (historyLoading.current || Date.now() < historyReadyAt.current) return;
      if (list.scrollTop < Math.min(520, list.clientHeight) && scrollPaging.current.hasMoreBefore) {
        historyLoading.current = true;
        setHistoryLoadingDirection("older");
        const bounds=list.getBoundingClientRect();
        const anchor=[...list.querySelectorAll('[id^="message-"]')].find(item=>item.getBoundingClientRect().bottom>=bounds.top);
        const anchorTop=anchor?.getBoundingClientRect().top;
        Promise.resolve(scrollPaging.current.loadOlder?.()).finally(() => requestAnimationFrame(() => requestAnimationFrame(() => {
          if(messagesRef.current===list&&anchor?.isConnected)list.scrollTop+=anchor.getBoundingClientRect().top-anchorTop;
          historyLoading.current = false;
          setHistoryLoadingDirection(null);
        })));
      } else if (list.scrollHeight-list.scrollTop-list.clientHeight < 260 && scrollPaging.current.hasMoreAfter) {
        historyLoading.current = true;
        setHistoryLoadingDirection("newer");
        Promise.resolve(scrollPaging.current.loadNewer?.()).finally(() => {
          historyLoading.current = false;
          setHistoryLoadingDirection(null);
        });
      }
    };
    list.addEventListener("scroll", remember, { passive: true });
    for(const type of ["wheel","touchmove","pointerdown"])list.addEventListener(type,intent,{passive:true});
    list.addEventListener("keydown",keyIntent);
    const keepBottom = () => {
        if(!stickMessagesToBottom.current||messagesRef.current!==list)return;
        // Scroll now (ResizeObserver/MutationObserver run after the DOM changed) and once more on the next
        // frame, so late layout from images, GIFs and embeds never leaves the newest message half visible.
        list.scrollTop=list.scrollHeight;
        if(scrollFrame==null)scrollFrame=requestAnimationFrame(()=>{scrollFrame=null;if(messagesRef.current===list&&stickMessagesToBottom.current)list.scrollTop=list.scrollHeight});
      },
      resizeObserver = new ResizeObserver(keepBottom),
      observe = () =>
        Array.from(list.children).forEach((child) =>
          resizeObserver.observe(child),
        ),
      mutationObserver = new MutationObserver(() => {
        observe();
        keepBottom();
      });
    resizeObserver.observe(list);
    observe();
    mutationObserver.observe(list, { childList: true,subtree:true });
    list.addEventListener("load",keepBottom,true);
    list.addEventListener("loadedmetadata",keepBottom,true);
    keepBottom();
    return () => {
      cancelAnimationFrame(scrollFrame);list.removeEventListener("load",keepBottom,true);list.removeEventListener("loadedmetadata",keepBottom,true);
      list.removeEventListener("scroll", remember);
      for(const type of ["wheel","touchmove","pointerdown"])list.removeEventListener(type,intent);
      list.removeEventListener("keydown",keyIntent);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [messagesListElement, channelId]);
  React.useEffect(() => {
    historyReadyAt.current = Date.now() + 700;
    historyLoading.current = false;
  }, [channelId]);
  React.useEffect(() => {
    let frame;
    const scrollBottom=()=>{
      if(!stickMessagesToBottom.current||frame!=null)return;
      frame=requestAnimationFrame(()=>{
        frame=null;
        const list=messagesRef.current;
        if(list&&stickMessagesToBottom.current)list.scrollTop=list.scrollHeight;
      });
    };
    window.addEventListener("mooted-link-preview-loaded",scrollBottom);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("mooted-link-preview-loaded",scrollBottom)};
  }, []);
  React.useEffect(() => {
    const closePicker = (event) => {
      if (event.target.closest(".community-composer-rich")) {
        setEmojiPicker(false);
        setComposerMenu(false);
      }
    };
    document.addEventListener("focusin", closePicker);
    return () => document.removeEventListener("focusin", closePicker);
  }, []);

  const channel =
    detail.channels.find((item) => item.id === channelId) || detail.channels[0];
  React.useEffect(() => {
    setChannelTopicOpen(false);
  }, [channel?.id]);
  React.useEffect(() => {
    if (!channelTopicOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setChannelTopicOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [channelTopicOpen]);
  const immuneToSlowmode = Boolean(
    detail.community.owner ||
      detail.permissions?.administrator ||
      detail.permissions?.bypassSlowmode,
  );
  const stopTyping = React.useCallback(() => {
    clearTimeout(typingTimer.current);
    setLocallyTyping(false);
    if (channel?.id)
      sendRealtime?.({
        type: "community-typing",
        channelId: channel.id,
        active: false,
      });
    lastTypingSent.current = 0;
  }, [channel?.id, sendRealtime]);
  const updateDraft = React.useCallback(
    (value) => {
      const next = replaceEmojiShortcodes(
        encodeCustomEmojiShortcodes(
          value,
          emojiGroups.flatMap((group) => group.emojis),
        ),
      );
      setDraft(next);
      clearTimeout(typingTimer.current);
      if (!next.trim()) {
        stopTyping();
        return;
      }
      setLocallyTyping(true);
      const now = Date.now();
      if (now - lastTypingSent.current > 2500) {
        sendRealtime?.({
          type: "community-typing",
          channelId: channel?.id,
          active: true,
        });
        lastTypingSent.current = now;
      }
      typingTimer.current = setTimeout(stopTyping, 5000);
    },
    [channel?.id, emojiGroups, sendRealtime, setDraft, stopTyping],
  );
  React.useEffect(() => {
    setSlowmodeRemaining(0);
    setPendingImage(null);
    setPendingImagePreview(false);
    setForwardingMessage(null);
    return stopTyping;
  }, [channel?.id, stopTyping]);
  React.useEffect(() => {
    if (!slowmodeRemaining) return;
    const timer = setInterval(
      () => setSlowmodeRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [Boolean(slowmodeRemaining)]);
  React.useEffect(() => {
    if (!channel?.announcement) return;
    const header = document.querySelector(".community-channel-header"),
      nameGroup = header?.querySelector(":scope>b"),
      existing = header?.querySelector(".announcement-follow-button");
    if (!nameGroup || existing) return;
    const button = document.createElement("button");
    button.className = "announcement-follow-button";
    button.textContent = "Follow";
    button.title = "Follow this announcement channel";
    button.onclick = (event) => {
      event.stopPropagation();
      openAnnouncementFollowModal(channel);
    };
    nameGroup.appendChild(button);
    return () => button.remove();
  }, [channel?.id, channel?.announcement]);
  const readKey = channelReadKey(user.id,channelId);
  const manualUnreadKey = `${readKey}:manual`;
  const syncReadState = React.useCallback(
    (messageId, manual = false) =>
      fetch(`/api/channels/${channelId}/read`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, manual }),
      })
        .then((response) => {
          if (response.ok)
            window.dispatchEvent(new CustomEvent("mooted-reads-updated",{detail:{channelId,manual}}));
        })
        .catch(() => {}),
    [channelId],
  );
  const markRead = React.useCallback((latestMessage) => {
    const latest = latestMessage?.id?latestMessage:messages.at(-1);
    if (latest) {
      const boundary = Math.max(Number(latest.id), Number(localStorage.getItem(readKey)) || 0);
      localStorage.setItem(readKey, String(boundary));
      syncReadState(boundary);
    }
    localStorage.removeItem(manualUnreadKey);
    setUnreadSince(null);
    stickMessagesToBottom.current = true;
  }, [messages, readKey, manualUnreadKey, syncReadState]);
  React.useEffect(() => {
    const clear = (event) => {
      if (
        String(event.detail?.communityId) !== String(detail.community.id)
      )
        return;
      const latest = messages.at(-1);
      if (latest) localStorage.setItem(readKey, String(latest.id));
      localStorage.removeItem(manualUnreadKey);
      setUnreadSince(null);
    };
    window.addEventListener("mooted-community-marked-read", clear);
    return () =>
      window.removeEventListener("mooted-community-marked-read", clear);
  }, [detail.community.id, messages, readKey, manualUnreadKey]);
  // Read, or marked unread, on another device.
  React.useEffect(()=>{
    const follow=async({detail:read})=>{
      if(String(read?.channelId)!==String(channelId)||readInitialised.current!==String(channelId))return;
      if(read.manual){
        const unread=messages.filter(message=>Number(message.id)>Number(read.messageId));
        if(unread.length){stickMessagesToBottom.current=false;setUnreadSince({count:unread.length,time:unread[0].createdAt,firstId:unread[0].id,manual:true})}
        return;
      }
      if(!read.returned&&(!unreadSince||Number(messages.at(-1)?.id)>Number(read.messageId)))return;
      setUnreadSince(null);
      // Someone reading here right now keeps their place.
      if(!read.returned&&isLooking(document,true))return;
      const list=messagesRef.current;
      if(!read.returned&&messagePage.hasMoreAfter&&!await reload({latest:true}))return;
      if(!list||messagesRef.current!==list)return;
      stickMessagesToBottom.current=true;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{if(messagesRef.current===list)list.scrollTop=list.scrollHeight}));
    };
    window.addEventListener('mooted-channel-read',follow);
    return()=>window.removeEventListener('mooted-channel-read',follow);
  },[channelId,messages,unreadSince,messagePage.hasMoreAfter,reload]);
  // Messages that arrive while nobody is looking are read once someone is.
  React.useEffect(()=>{
    const back=()=>{
      if(!isLooking(document,stickMessagesToBottom.current)||unreadSince||messagePage.hasMoreAfter||String(messagesChannelId)!==String(channelId)||readInitialised.current!==String(channelId))return;
      if(Number(messages.at(-1)?.id)>Number(localStorage.getItem(readKey)||0))markRead();
    };
    window.addEventListener('focus',back);document.addEventListener('visibilitychange',back);
    return()=>{window.removeEventListener('focus',back);document.removeEventListener('visibilitychange',back)};
  },[channelId,messagesChannelId,messages,unreadSince,messagePage.hasMoreAfter,markRead,readKey]);
  const jumpToPresent=React.useCallback(async()=>{
    const list=messagesRef.current;
    const latest=messagePage.hasMoreAfter?await reload({latest:true}):null;
    if(messagesRef.current!==list||messagePage.hasMoreAfter&&!latest)return;
    markRead(latest?.messages?.at(-1));
    requestAnimationFrame(()=>{if(messagesRef.current===list&&list)list.scrollTop=list.scrollHeight});
  },[markRead,messagePage.hasMoreAfter,reload]);
  React.useEffect(()=>{
    const escape=event=>{
      if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||windowInFront(event)||document.querySelector('[aria-modal="true"],.message-action-menu,.mooted-message-menu,.server-context-menu'))return;
      event.preventDefault();
      void jumpToPresent();
    };
    window.addEventListener('keydown',escape);
    return()=>window.removeEventListener('keydown',escape);
  },[jumpToPresent]);
  const markUnread = React.useCallback(
    (message) => {
      const index = messages.findIndex(
        (item) => String(item.id) === String(message.id),
      );
      if (index < 0) return;
      const previous = messages[index - 1],
        boundary = previous?.id || 0;
      localStorage.setItem(readKey, String(boundary));
      localStorage.setItem(manualUnreadKey, "1");
      syncReadState(boundary, true);
      setUnreadSince({
        count: messages.length - index,
        time: message.createdAt,
        firstId: message.id,
        manual: true,
      });
      stickMessagesToBottom.current = false;
    },
    [messages, readKey, manualUnreadKey, syncReadState],
  );
  React.useLayoutEffect(() => {
    readInitialised.current = null;
    initialMessageScroll.current = null;
    stickMessagesToBottom.current = false;
    setUnreadSince(null);
  }, [channelId]);
  React.useEffect(() => {
    if (String(messagesChannelId) !== String(channelId)) return;
    const latest = messages.at(-1),
      storedValue = localStorage.getItem(readKey);
    if (readInitialised.current !== String(channelId)) {
      readInitialised.current = String(channelId);
      const manual = localStorage.getItem(manualUnreadKey) === "1";
      if (storedValue === null) {
        if (latest) {
          localStorage.setItem(readKey, String(latest.id));
          syncReadState(latest.id);
        }
        stickMessagesToBottom.current = true;
        setUnreadSince(null);
        return;
      }
      const unread = messages.filter(
        (message) =>
          Number(message.id) > Number(storedValue) &&
          (manual || message.userId !== user.id),
      );
      const next = unread.length
        ? {
            count: unread.length,
            time: unread[0].createdAt,
            firstId: unread[0].id,
            manual,
          }
        : null;
      setUnreadSince(next);
      stickMessagesToBottom.current = !next;
      if (!next && latest) {
        localStorage.setItem(readKey, String(latest.id));
        syncReadState(latest.id);
      }
      return;
    }
    setUnreadSince((current) => {
      const stored = Number(localStorage.getItem(readKey) || 0);
      if (!current) {
        if (stickMessagesToBottom.current) {
          if (latest && isLooking(document, true)) {
            localStorage.setItem(readKey, String(latest.id));
            syncReadState(latest.id);
          }
          return null;
        }
        const unread = messages.filter(
          (message) =>
            Number(message.id) > stored && message.userId !== user.id,
        );
        return unread.length
          ? {
              count: unread.length,
              time: unread[0].createdAt,
              firstId: unread[0].id,
              manual: false,
            }
          : null;
      }
      const unread = messages.filter(
        (message) =>
          Number(message.id) > stored &&
          (current.manual || message.userId !== user.id),
      );
      return unread.length
        ? {
            ...current,
            count: unread.length,
            time: unread[0].createdAt,
            firstId: unread[0].id,
          }
        : null;
    });
  }, [
    messages,
    messagesChannelId,
    channelId,
    readKey,
    manualUnreadKey,
    user.id,
    syncReadState,
  ]);
  React.useLayoutEffect(() => {
    if (
      String(messagesChannelId) !== String(channelId) ||
      readInitialised.current !== String(channelId) ||
      initialMessageScroll.current === String(channelId) ||
      !messagesRef.current
    )
      return;
    const list = messagesRef.current;
    const stored = Number(localStorage.getItem(readKey) || 0),
      manual = localStorage.getItem(manualUnreadKey) === "1",
      awaitingUnreadState =
        !unreadSince &&
        messages.some(
          (message) =>
            Number(message.id) > stored &&
            (manual || message.userId !== user.id),
        );
    if (awaitingUnreadState) return;
    initialMessageScroll.current = String(channelId);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!messagesRef.current) return;
        // Unless it turned out to be read on another device in the meantime.
        if (unreadSince?.firstId && Number(localStorage.getItem(readKey) || 0) < Number(unreadSince.firstId)) {
          const target = document.getElementById(
            `message-${unreadSince.firstId}`,
          );
          list.scrollTop = Math.max(
            0,
            (target?.offsetTop || 0) - list.offsetTop - 95,
          );
          stickMessagesToBottom.current = false;
        } else {
          list.scrollTop = list.scrollHeight;
          stickMessagesToBottom.current = true;
        }
      }),
    );
  }, [messagesChannelId, channelId, unreadSince?.firstId, messages, readKey, manualUnreadKey, user.id]);
  React.useEffect(() => {
    const list = messagesRef.current;
    if (!list || !unreadSince) return;
    const readAtBottom = () => {
      if (!messagePage.hasMoreAfter && list.scrollHeight - list.scrollTop - list.clientHeight < 18)
        markRead();
    };
    list.addEventListener("scroll", readAtBottom, { passive: true });
    return () => list.removeEventListener("scroll", readAtBottom);
  }, [unreadSince, markRead, messagePage.hasMoreAfter]);
  React.useEffect(() => {
    if (!unreadSince || unreadSince.manual || messagePage.hasMoreAfter || String(messagesChannelId) !== String(channelId)) return;
    const readWhileTyping = () => {
      const list = messagesRef.current;
      if (!list || document.hidden || !draftStore.read().trim()) return;
      if (list.scrollHeight - list.scrollTop - list.clientHeight < 18) markRead();
    };
    readWhileTyping();
    return draftStore.subscribe(readWhileTyping);
  }, [draftStore, unreadSince, markRead, messagePage.hasMoreAfter, messagesChannelId, channelId]);
  const encodeMemberMentions = (value) =>
    detail.members.reduce(
      (text, member) => {
        const names = [member.username, member.displayName]
          .filter(Boolean)
          .sort((a, b) => b.length - a.length);
        for (const name of names) {
          const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          text = text.replace(
            new RegExp(`@${escaped}(?=\\s|$|[.,!?;:])`, "gi"),
            `<@${member.publicId || member.id}>`,
          );
        }
        return text;
      },
      String(value || ""),
    );
  const submittedDraft=React.useRef(null);React.useEffect(()=>{const reset=()=>{submittedDraft.current=null};reset();return draftStore.subscribe(reset)},[draftStore,pendingImage]);
  const textRequests=React.useRef(new Set());
  const submitQueuedText=async entry=>{
    if(textRequests.current.has(entry.key))return;
    textRequests.current.add(entry.key);
    setQueuedTexts(current=>current.map(item=>item.key===entry.key?{...item,state:'sending',error:''}:item));
    try{
      const response=await fetch(`/api/channels/${entry.channelId}/messages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:entry.content,replyToId:entry.reply?.id,replyPing:entry.replyPing,clientMessageId:entry.key})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(result.error||'Could not send. Check your connection and retry.');
      if (result.id && readInitialised.current === String(entry.channelId) && !messagePage.hasMoreAfter) markRead(result);
      onMessageSent(entry.channelId,acknowledgedMessage(result,entry.content,user,entry.reply,entry.replyPing));
      setQueuedTexts(current=>current.filter(item=>item.key!==entry.key));
    }catch(error){
      setQueuedTexts(current=>current.map(item=>item.key===entry.key?{...item,state:'failed',error:error.message}:item));
    }finally{textRequests.current.delete(entry.key)}
  };
  const send = async (e) => {
    e.preventDefault();
    const draft = draftStore.read();
    if (pendingImage) {
      if(submittedDraft.current===pendingImage||e.repeat)return;submittedDraft.current=pendingImage;
      try{await uploadImage(pendingImage.file,pendingImage.name)}finally{submittedDraft.current=null}
      return;
    }
    const content = prepareOutgoing(encodeMemberMentions(
      replaceEmojiShortcodes(encodeCustomEmojiShortcodes(draft, customEmojis)),
    ).trim());
    if (!content || !channel || e.repeat || submittedDraft.current===draft) return;
    submittedDraft.current=draft;
    const commandMatch=content.match(/^\/([a-z][a-z0-9_-]*)(?:\s+([\s\S]*))?$/);
    const command=commandMatch&&applicationCommands.find(item=>item.name===commandMatch[1]&&(!selectedCommandApp||item.applicationId===selectedCommandApp))||commandMatch&&applicationCommands.find(item=>item.name===commandMatch[1]);
    if(!command&&content.length>messageLimitFor(user)){submittedDraft.current=null;messageLengthToast(messageLimitFor(user));return;}
    if(!command){
      const entry={key:clientId(),channelId:channel.id,content,reply:replyingTo,replyPing,createdAt:new Date().toISOString(),state:'sending'};
      stickMessagesToBottom.current=true;
      setQueuedTexts(current=>[...current,entry]);
      setDraft('');setReplyingTo(null);stopTyping();
      if(channel.slowmode&&!immuneToSlowmode)setSlowmodeRemaining(Number(channel.slowmode));
      void submitQueuedText(entry);
      return;
    }
    let response;
    try{response = await fetch(command?`/api/channels/${channel.id}/interactions`:`/api/channels/${channel.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(command?{applicationId:command.applicationId,name:command.name,arguments:commandFields.current?.applicationId===command.applicationId&&commandFields.current?.name===command.name?commandFields.current.arguments:commandMatch[2]||'',...(commandFields.current?.applicationId===command.applicationId&&commandFields.current?.name===command.name?{options:commandFields.current.options}:{})}:{ content, replyToId: replyingTo?.id, replyPing }),
    });
    }catch{
      submittedDraft.current=null;
      window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Command not sent',message:'Check your connection and try again.',tone:'warning'}}));
      return;
    }
    if (response.ok) {
      rememberApplicationCommand(user.id,command);
      setSelectedCommandApp(null);
      markRead();
      setDraft(current=>current===draft?"":current);
      setReplyingTo(null);
      stopTyping();
      if (channel.slowmode && !immuneToSlowmode)
        setSlowmodeRemaining(Number(channel.slowmode));
      const result=await response.json();
      if(!command&&result.id)onMessageSent(channel.id,acknowledgedMessage(result,content,user,replyingTo,replyPing));
      else await reload();
      return;
    }
    submittedDraft.current=null;
    const data = await response.json().catch(() => ({}));
    if (response.status === 429 && data.retryAfter)
      setSlowmodeRemaining(Number(data.retryAfter));
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: {
          title: "Message not sent",
          tone: "warning",
          message:
            data.error || "You do not have permission to send that message.",
        },
      }),
    );
  };
  const roleFor = (member) =>
    detail.roles
      .filter((role) => member.roleIds.includes(role.id))
      .sort((a, b) => b.position - a.position)[0];
  // Who can see the channel depends on people and their roles, not on who is online.
  const rosterKey=React.useMemo(()=>detail.members.map(member=>member.id+':'+(member.roleIds||[]).join('.')).sort().join(),[detail.members]);
  const [channelRoster,setChannelRoster]=React.useState({channelId:null,ids:[]});
  React.useEffect(()=>{
    if(!channel?.id)return;
    const controller=new AbortController();
    fetch(`/api/channels/${channel.id}/members`,{signal:controller.signal}).then(response=>response.ok?response.json():{memberIds:[]}).then(data=>{if(!controller.signal.aborted)setChannelRoster({channelId:channel.id,ids:data.memberIds||[]})}).catch(()=>{});
    return()=>controller.abort();
  },[channel?.id,rosterKey,detail.roles]);
  const channelMemberIds=React.useMemo(()=>new Set(channelRoster.ids.map(String)),[channelRoster]);
  const visibleChannelMembers=React.useMemo(()=>String(channelRoster.channelId)===String(channel?.id)?detail.members.filter(member=>channelMemberIds.has(String(member.id))):[],[channelRoster,channel?.id,detail.members,channelMemberIds]);
  // Engagement › Member list: a server can leave offline members out of the list.
  const hideOffline=Boolean(detail.community?.settings?.hideOfflineMembers);
  const groups = React.useMemo(()=>groupCommunityMembers(hideOffline ? visibleChannelMembers.filter((member) => member.online || String(member.id) === String(user.id)) : visibleChannelMembers, detail.roles),[visibleChannelMembers,detail.roles,hideOffline,user.id]);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (
        memberProfile &&
        !e.target.closest(".community-member-profile,.community-member-row,.mobile-profile-backdrop,.moderator-actions-shade,.member-table-role-menu")
      )
        setMemberProfile(null);
    };
    const escape = (e) => e.key === "Escape" && setMemberProfile(null);
    document.addEventListener("mousedown", dismiss);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      window.removeEventListener("keydown", escape);
    };
  }, [memberProfile]);
  React.useEffect(() => {
    const open = (event) => {
      const member = communityDetail?.members?.find((item) => String(item.id) === String(event.detail.userId));
      if (!member) return;
      event.preventDefault();
      setMemberContext({ member, left: event.detail.left, top: event.detail.top });
    };
    window.addEventListener("mooted-member-menu", open);
    return () => window.removeEventListener("mooted-member-menu", open);
  }, [communityDetail]);
  React.useEffect(() => {
    if (!memberContext) return;
    const dismiss = () => setMemberContext(null);
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [memberContext]);

  React.useEffect(() => {
    if (!composerMenu && !emojiPicker) return;
    const dismiss = (event) => {
      if (
        !event.target.closest(
          ".community-composer,.server-composer-menu,.server-composer-emoji,.emoji-favourite-menu",
        )
      ) {
        setComposerMenu(false);
        setEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [composerMenu, emojiPicker]);
  React.useEffect(() => {
    if (!pinnedOpen) return;
    const dismiss = (event) => {
      if (
        pinnedOpen &&
        !event.target.closest('.community-pins-panel,.pin-confirm-layer,[title="Pinned messages"]')
      )
        setPinnedOpen(false);
    };
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [pinnedOpen]);
  useLiveEffect(() => {
    fetch(`/api/communities/${detail.community.id}/emoji-picker`)
      .then((response) => response.json())
      .then((data) =>
        setEmojiGroups(
          (data.groups || []).map((group) =>
            group.communityId === detail.community.id
              ? {
                  ...group,
                  communityIcon:
                    detail.community.iconUrl || group.communityIcon,
                }
              : group,
          ),
        ),
      )
      .catch(() => setEmojiGroups([]));
  }, [detail.community.id, detail.community.iconUrl]);
  const openMember = (event, member) => {
    const box = event.currentTarget.getBoundingClientRect(),
      cardWidth = 300;
    setMemberProfile((current) =>
      current?.member.id === member.id
        ? null
        : {
            member,
            left: Math.max(12, box.left - cardWidth - 12),
            top: Math.max(12, Math.min(box.top - 35, window.innerHeight - 500)),
            anchorTop: box.top - 12,
          },
    );
  };
  const openMessageAuthor = (event, author) => {
    const member =
      detail.members.find((item) => item.id === author.id) || author;
    openMember(event, member);
  };
  const stageImage = (file) => {
    if (!file) return;
    const mediaError=chatMediaError(file,user);
    if(mediaError){window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Can't attach this file",message:mediaError,tone:"warning"}}));if(imageInput.current)imageInput.current.value="";return;}

    setPendingImage(current=>appendAttachment(current,file));
    setComposerMenu(false);
    setEmojiPicker(false);
  };
  const uploadImage = async (file, filename = file?.name) => {
    if (!file || !channel) return;
    const mediaError=chatMediaError(file,user);
    if(mediaError){window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Can't attach this file",message:mediaError,tone:"warning"}}));if(imageInput.current)imageInput.current.value="";return;}
    setUploading(true);
    const draft = draftStore.read(), body = new FormData();
    for(const item of attachmentItems(pendingImage))body.append("image",item.file,item.name);
    body.append("caption", encodeMemberMentions(draft));
    if (replyingTo?.id) body.append("replyToId", String(replyingTo.id));
    body.append("replyPing", String(replyPing));
    let response=null;
    try{
      response = await fetch(`/api/channels/${channel.id}/messages/image`, {
        method: "POST",
        body,
      });
    }catch{}finally{setUploading(false)}
    if (imageInput.current) imageInput.current.value = "";
    if (response?.ok) {
      stickMessagesToBottom.current=true;
      setDraft(current=>current===draft?"":current);
      setPendingImage(null);
      setPendingImagePreview(false);
      setReplyingTo(null);
      stopTyping();
      setComposerMenu(false);
      const sent = await response.json().catch(()=>null);
      if (sent?.id && readInitialised.current === String(channel.id) && !messagePage.hasMoreAfter) markRead(sent);
      await reload();
      return;
    }
    const reason=response?(await response.json().catch(()=>({}))).error:"";
    window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:response?.status===429?"Uploading too fast":"Could not upload attachment",message:response?.status===429?"Wait a few seconds, then try again. Your attachment is still here.":reason||"Check your connection and try again.",tone:"warning"}}));
  };
  const [voiceTarget, setVoiceTarget] = React.useState(null);
  const canSendVoice = Boolean(channel?.kind === "text" && detail.permissions?.sendMessages !== false && detail.permissions?.attachFiles !== false);
  const openVoiceRecorder = () => {
    if (!canSendVoice || !composerRef.current) return;
    setComposerMenu(false);
    setEmojiPicker(false);
    setVoiceTarget((current) => current || { id: channel.id, reply: replyingTo, replyPing });
  };
  useVoiceMessageShortcut(openVoiceRecorder);
  const sendVoice = async (file) => {
    const target = voiceTarget;
    const problem = await uploadVoiceMessage(`/api/channels/${target.id}/messages/image`, file, { replyToId: target.reply?.id, replyPing: target.replyPing });
    if (problem) return problem;
    setReplyingTo((current) => (current === target.reply ? null : current));
    stickMessagesToBottom.current = true;
    await reload();
    return "";
  };
  const sendGif = async (gif, sticker = null) => {
    if (!channel || (!gif?.url && !sticker)) return;
    setUploading(true);
    setEmojiPicker(false);
    const draft = draftStore.read();
    // A sticker is sent on its own; whatever is being typed stays in the box.
    const response = await fetch(`/api/channels/${channel.id}/messages/${sticker ? "sticker" : "gif"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(sticker ? { stickerId: sticker.id } : { url: gif.url, caption: encodeMemberMentions(draft) }),
        replyToId: replyingTo?.id,
        replyPing,
      }),
    });
    setUploading(false);
    if (!response.ok && sticker) window.dispatchEvent(new CustomEvent("mooted-toast",{detail:{title:"Can't send that sticker",message:(await response.json().catch(()=>({}))).error||"Please try again.",tone:"warning"}}));
    if (response.ok) {
      if (!sticker) setDraft(current=>current===draft?"":current);
      setReplyingTo(null);
      stopTyping();
      const sent = await response.json().catch(()=>null);
      if (sent?.id && readInitialised.current === String(channel.id) && !messagePage.hasMoreAfter) markRead(sent);
      await reload();
      const bottom = () => {
        if (messagesRef.current)
          messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
      };
      requestAnimationFrame(bottom);
      setTimeout(bottom, 150);
      setTimeout(bottom, 500);
    }
  };
  const messageDay = (value) =>
    localDate(value).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  messages.forEach((message, index) => {
    const previous = messages[index - 1],
      sameDay =
        previous &&
        localDate(previous.createdAt).toDateString() ===
          localDate(message.createdAt).toDateString();
    message.grouped = Boolean(
      previous &&
        !message.system &&
        !previous.system &&
        !message.replyToId &&
        !message.forwardedFromId &&
        !message.forwardedAuthor &&
        !message.interactionName &&
        sameDay &&
        previous.userId === message.userId &&
        (!message.webhook ||
          (previous.displayName === message.displayName &&
            previous.avatarUrl === message.avatarUrl)) &&
        (previous.announcementSourceId || null) ===
          (message.announcementSourceId || null) &&
        localDate(message.createdAt) - localDate(previous.createdAt) <
          5 * 60 * 1000,
    );
  });
  // Shows one message, loading the part of the channel around it first when it is not on screen.
  const showMessage=React.useCallback(async id=>{
    // Swapping the messages leaves the list at an edge for a moment, which must not load more or stick to the bottom.
    const hold=()=>{stickMessagesToBottom.current=false;historyReadyAt.current=Date.now()+900};
    hold();
    if(!document.getElementById('message-'+id)){
      const data=await reload({around:id});hold();
      if(!data?.messages?.some(message=>String(message.id)===String(id))){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Message not found',message:'It may have been deleted.',tone:'warning'}}));return}
    }
    flashMessage('message-'+id);
  },[reload]);
  const jumpToResult=message=>{
    if(message.kind==='dm'){
      setPendingJump({kind:'dm',placeId:message.conversationId,messageId:message.id});
      if(message.hidden&&message.peerId)window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:message.peerId}));
      else window.dispatchEvent(new CustomEvent('mooted-open-conversation',{detail:message.conversationId}));
      return;
    }
    if(String(message.channelId)===String(channelId)){void showMessage(message.id);return}
    setPendingJump({kind:'channel',placeId:message.channelId,messageId:message.id});
    if(String(message.communityId)===String(detail.community.id))window.dispatchEvent(new CustomEvent('mooted-open-channel',{detail:message.channelId}));
    else window.dispatchEvent(new CustomEvent('mooted-open-cross-server-channel',{detail:{communityId:message.communityId,id:message.channelId}}));
  };
  React.useEffect(()=>{
    if(String(messagesChannelId)!==String(channelId))return;
    const target=takePendingJump('channel',channelId);
    // Wait for the channel's own first scroll, which would otherwise move the message away again.
    if(target)setTimeout(()=>void showMessage(target.messageId),200);
  },[messagesChannelId,channelId,messages,showMessage]);
  const messageChannels=useChannelNames(detail.channels);
  const customEmojis = React.useMemo(()=>emojiGroups.flatMap((group) =>
    group.emojis.map((emoji) => ({
      ...emoji,
      communityName: group.communityName,
      communityIcon: group.communityIcon,
    })),
  ),[emojiGroups]);
  const mayPingEveryone = Boolean(detail.permissions?.mentionEveryone || detail.community.owner),
    mayPingAnyRole = Boolean(detail.permissions?.mentionRoles || detail.community.owner);
  const resetMentionIndex = React.useCallback(() => setMentionIndex(0), []);
  // What the chat bar shows for the text in it: the slash command, and the people and roles for an @.
  const composerParts = (draft, mentions) => {
  const activeSlashCommand = slashCommandIn(draft), mentionMatch = mentions.match,
    mentionQuery = (mentionMatch?.[1] || "").toLowerCase();
  const mentionOptions = mentionMatch
    ? [
        ...detail.members
          .filter((member) =>
            `${member.displayName} ${member.username}`
              .toLowerCase()
              .includes(mentionQuery),
          )
          .slice(0, 3)
          .map((member) => ({
            type: "member",
            id: member.id,
            label: member.displayName,
            username: member.username,
            member,
          })),
        ...(detail.roles || [])
          .filter((role) => role.name !== "@everyone" && (role.mentionable || mayPingAnyRole) && role.name.toLowerCase().includes(mentionQuery))
          .slice(0, 5)
          .map((role) => ({ type: "role", id: role.id, label: "@" + role.name, colour: role.color, description: "Notify everyone with this role." })),
        ...(mayPingEveryone
          ? [
              {
                type: "mass",
                id: "everyone",
                label: "@everyone",
                description: "Notify everyone who can view this channel.",
              },
              {
                type: "mass",
                id: "here",
                label: "@here",
                description:
                  "Notify everyone online who can view this channel.",
              },
            ].filter((item) => item.label.slice(1).includes(mentionQuery))
          : []),
      ]
    : [];
  const chooseMention = (option) => {
    if (!option) return;
    mentions.choose(option.type === "member" ? `<@${option.member.publicId || option.member.id}>` : option.type === "role" ? `<@&${option.id}>` : `@${option.id}`);
    setMentionIndex(0);
  };
  const mentionKeyDown = (event) => {
    if (!mentionOptions.length) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp")
      requestAnimationFrame(() => document.querySelector(".community-mention-picker > button.active")?.scrollIntoView({ block: "nearest" }));
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setMentionIndex((value) => (value + 1) % mentionOptions.length);
      return true;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setMentionIndex(
        (value) => (value - 1 + mentionOptions.length) % mentionOptions.length,
      );
      return true;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      chooseMention(mentionOptions[mentionIndex]);
      return true;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      mentions.cancel();
      return true;
    }
    return false;
  };
  return { activeSlashCommand, mentionOptions, chooseMention, mentionKeyDown };
  };
  if (
    channelId === "members" &&
    (detail.community.owner || detail.permissions?.manageCommunity)
  )
    return (
      <CommunityMembersPage
        detail={detail}
        user={user}
        reloadCommunity={reloadCommunity}
      />
    );
  return (
    <>
      {channelTopicOpen && channel?.topic && createPortal(
        <div
          className="channel-topic-shade"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setChannelTopicOpen(false);
          }}
        >
          <section
            className="channel-topic-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="channel-topic-title"
          >
            <header>
              <h2 id="channel-topic-title">#{channel.name}</h2>
              <button
                type="button"
                aria-label="Close channel description"
                onClick={() => setChannelTopicOpen(false)}
              >
                <X />
              </button>
            </header>
            <div className="channel-topic-content">
              <MessageMarkdown
                text={channel.topic}
                emojis={customEmojis}
                members={detail.members} channels={messageChannels}
              />
            </div>
          </section>
        </div>, document.body
      )}
      {pendingImagePreview && pendingImage && (
        <ImageLightbox
          src={typeof pendingImagePreview==='string'?pendingImagePreview:pendingImage.url}
          onClose={() => setPendingImagePreview(false)}
        />
      )}
      <section
        className={`community-view${membersOpen ? " members-open" : ""}${submittedSearch ? " dm-searching" : ""}`}
        style={{ gridColumn: membersOpen ? "3 / 4" : "3 / 5" }}
      >
        <header className="community-channel-header">
          <b>
            <span className="community-channel-icon community-channel-header-icon"><ChannelIcon channel={channel||{kind:"text"}} defaultIcon={<RulesChannelIcon/>} rules={Number(detail.community.settings?.rulesChannelId)===Number(channel?.id)}/>
              {channel?.private && (
                <i className="channel-private-lock" aria-label="Private channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M7 8V6a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1Zm2 0h6V6a3 3 0 0 0-6 0v2Z"/></svg></i>
              )}
            </span>
            {channel?.name || "general"}
          <button type="button" className="mobile-channel-members-trigger" aria-label={`Open member list for ${channel?.name || 'general'}`} aria-expanded={membersOpen} onClick={()=>{search.close();setMobileMemberTab('members');setMembersOpen(true)}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
          </b>
          {channel?.topic ? (
            <div
              role="button"
              tabIndex={0}
              className="channel-topic-trigger"
              title="View channel description"
              onClick={(event) => { if (!event.target.closest("a")) setChannelTopicOpen(true); }}
              onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) { event.preventDefault(); setChannelTopicOpen(true); } }}
            >
              <span className="channel-topic-separator" aria-hidden="true">•</span>
              <span className="channel-topic-text">
                <MessageMarkdown text={channel.topic.split(/\r?\n/).find((line) => line.trim()) || channel.topic} emojis={customEmojis} members={detail.members} channels={detail.channels || []} />
              </span>
            </div>
          ) : (
            <span className="channel-topic-spacer" aria-hidden="true" />
          )}
          <ChannelFavouriteStar channel={channel} onUpdated={reloadCommunity} /><ChannelNotificationBell channel={channel} communityId={detail.community.id} onUpdated={reloadCommunity} />
          <button
            type="button"
            title="Pinned messages"
            className={`channel-header-icon${pinnedOpen ? " active" : ""}`}
            onClick={() => {
              setPinnedOpen((value) => !value);
            }}
          >
            <Pin fill="currentColor" />
          </button>
          <button
            type="button"
            title="Member list"
            className={`channel-header-icon${membersOpen ? " active" : ""}`}
            onClick={() => setMembersOpen((value) => !value)}
          >
            <Users fill="currentColor" />
          </button>
          {mobileSheet?<button type="button" className="mobile-search-launch" aria-label="Search messages" onClick={()=>{search.close();setMobileMemberTab('search');setMembersOpen(true)}}><Search/></button>:
          <ServerSearchBox search={search} members={detail.members} channels={detail.channels||[]} userId={user.id} Avatar={UserAvatar} onFocus={()=>setPinnedOpen(false)}/>}
        </header>
        {(unreadSince||messagePage.hasMoreAfter)&&<div className="community-unread-banner">
          <b>{unreadSince?`${formatNumber(unreadSince.count)} new message${unreadSince.count===1?'':'s'}`:'You’re viewing older messages'}</b>
          <button type="button" onClick={jumpToPresent}>Jump to Present</button>
        </div>}
        {pinsPresent && (
          <div className="community-pins-panel pin-popout-fade" data-closing={pinnedOpen?undefined:true} inert={!pinnedOpen} role="dialog" aria-label="Pinned messages">
            <header>
              <Pin />
              <b>Pinned Messages</b>
              <button type="button" aria-label="Close pinned messages" onClick={() => setPinnedOpen(false)}><X /></button>
            </header>
            {messages.some((message) => message.pinned) ? (
              <div className="community-pinned-list">
                {messages
                  .filter((message) => message.pinned)
                  .map((message) => (
                    <PinnedMessageCard
                      key={message.id}
                      message={message}
                      emojis={customEmojis}
                      members={detail.members}
                      channels={detail.channels || []}
                      onJump={() => {
                        document.getElementById(`message-${message.id}`)?.scrollIntoView({ behavior: "auto", block: "center" });
                        setPinnedOpen(false);
                      }}
                      onUnpin={canManageChatMessages(detail.permissions) ? async (item) => {
                        const response = await fetch(`/api/community-messages/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pinned: false }) });
                        if (!response.ok) window.dispatchEvent(new CustomEvent("mooted-toast", { detail: { title: "Could not unpin this message.", tone: "warning" } }));
                        await reload();
                        return response.ok;
                      } : undefined}
                    />
                  ))}
              </div>
            ) : (
              <PinsEmpty where="channel" />
            )}
          </div>
        )}
        <div className="community-messages" ref={attachMessagesList}>
          {historyLoadingDirection === "older" && (
            <div className="community-history-loader" role="status" aria-label="Loading older messages">
              <i /><i /><i />
            </div>
          )}
          {!messagePage.hasMoreBefore && (
          <div className="community-welcome">
            <span className="channel-welcome-icon">
              <ChannelIcon channel={channel||{kind:"text"}} defaultIcon={<RulesChannelIcon/>} rules={Number(detail.community.settings?.rulesChannelId)===Number(channel?.id)}/>
            </span>
            <h1>Welcome to #{channel?.name || "general"}!</h1>
            <p>
              This is the start of the #{channel?.name || "general"} channel in{" "}
              {detail.community.name}.
            </p>
          </div>
          )}
          {withEphemeral(messages,ephemeralMessages).map((message, index, messages) => {
            if(message.ephemeral)return <EphemeralMessage key={`ephemeral-${message.id}`} message={message} members={detail.members} roles={detail.roles} channels={detail.channels||[]} customEmojis={customEmojis} onMemberClick={openMessageAuthor} ImageViewer={ImageLightbox}/>;
            if(blockedUsers.has(String(message.userId))){
              const previousMessage=messages[index-1];
              if(previousMessage&&blockedUsers.has(String(previousMessage.userId))&&localDate(previousMessage.createdAt).toDateString()===localDate(message.createdAt).toDateString())return null;
              const blocked=[];for(let i=index;i<messages.length&&blockedUsers.has(String(messages[i].userId))&&new Date(messages[i].createdAt).toDateString()===localDate(message.createdAt).toDateString();i++)blocked.push(messages[i]);
              return <BlockedMessages key={`blocked-${message.id}`} count={blocked.length}>{blocked.map(message=><React.Fragment key={message.id}><CommunityMessage
                  message={message}
                  onOpenPins={()=>setPinnedOpen(true)}
                  user={user}
                  permissions={detail.permissions}
                  reload={reload}
                  onProfile={openMessageAuthor}
                  onMarkUnread={markUnread}
                  onReply={(selected) => {
                    setReplyingTo(selected);
                    setReplyPing(String(selected.userId) !== String(user.id));
                    requestAnimationFrame(() =>
                      document.querySelector(".community-composer-rich")?.focus(),
                    );
                  }}
                  onForward={async (selected) => {
                    setForwardingMessage(selected);
                    setForwardDestination(null);
                    setForwardQuery("");
                    const response = await fetch("/api/forward-destinations"), data = await response.json().catch(() => ({}));
                    setForwardDestinations(data.destinations || []);
                  }}
                  communityId={detail.community.id}
                  communityIcon={detail.community.iconUrl}
                  customEmojis={customEmojis}
                  members={detail.members} channels={messageChannels}
                  roles={detail.roles}
                /></React.Fragment>)}</BlockedMessages>;
            }

            const previous = messages[index - 1],
              newDay =
                !previous ||
                localDate(previous.createdAt).toDateString() !==
                  localDate(message.createdAt).toDateString();
            return (
              <React.Fragment key={message.id}>
                {newDay && (
                  <div className="community-message-date">
                    <span />
                    {messageDay(message.createdAt)}
                    <span />
                  </div>
                )}
                <CommunityMessage
                  message={message}
                  replyingToId={replyingTo?.id}
                  channelId={channelId}
                  onOpenPins={()=>setPinnedOpen(true)}
                  user={user}
                  permissions={detail.permissions}
                  reload={reload}
                  onProfile={openMessageAuthor}
                  onMarkUnread={markUnread}
                  onReply={(selected) => {
                    setReplyingTo(selected);
                    setReplyPing(String(selected.userId) !== String(user.id));
                    requestAnimationFrame(() =>
                      document.querySelector(".community-composer-rich")?.focus(),
                    );
                  }}
                  onForward={async (selected) => {
                    setForwardingMessage(selected);
                    setForwardDestination(null);
                    setForwardQuery("");
                    const response = await fetch("/api/forward-destinations"), data = await response.json().catch(() => ({}));
                    setForwardDestinations(data.destinations || []);
                  }}
                  communityId={detail.community.id}
                  communityIcon={detail.community.iconUrl}
                  customEmojis={customEmojis}
                  members={detail.members} channels={messageChannels}
                  roles={detail.roles}
                />
              </React.Fragment>
            );
          })}
          {queuedTexts.filter(item=>String(item.channelId)===String(channelId)).map((item,index,queue)=>{
            const message=acknowledgedMessage({id:`local-${item.key}`,createdAt:item.createdAt},item.content,user,item.reply,item.replyPing);
            const previous=index?{...queue[index-1],userId:user.id}:messages.at(-1);
            message.grouped=Boolean(previous&&!previous.system&&!item.reply&&previous.userId===user.id&&!previous.announcementSourceId&&localDate(previous.createdAt).toDateString()===localDate(item.createdAt).toDateString()&&localDate(item.createdAt)-localDate(previous.createdAt)<300000);
            const line=<CommunityMessage localOnly message={message} user={user} permissions={detail.permissions} onProfile={openMessageAuthor} communityId={detail.community.id} customEmojis={customEmojis} members={detail.members} channels={detail.channels} roles={detail.roles}/>;
            if(item.state!=='failed')return <React.Fragment key={item.key}>{line}</React.Fragment>;
            const remove=()=>setQueuedTexts(current=>current.filter(entry=>entry.key!==item.key));
            // Not sent: shown like a bot's private reply, so it is clear nobody else has it.
            return <div className="bot-ephemeral-message chat-send-failed" key={item.key}>{line}
              <div className="chat-send-status"><p role="alert">{item.error}</p><p className="bot-ephemeral-note"><Eye aria-hidden="true"/>Only you can see this<span aria-hidden="true">·</span><button type="button" onClick={remove}>Dismiss message</button><button type="button" onClick={()=>submitQueuedText(item)}>Retry</button><button type="button" onClick={()=>{setDraft(current=>current?current+'\n'+item.content:item.content);remove()}}>Restore draft</button></p></div>
            </div>;
          })}
          {historyLoadingDirection === "newer" && (
            <div className="community-history-loader bottom" role="status" aria-label="Loading newer messages">
              <i /><i /><i />
            </div>
          )}
        </div>
        {detail.permissions?.sendMessages === false && (isTimedOut(selfMember)?<TimeoutNotice until={selfMember.timeoutUntil} onEnd={reloadCommunity}/>:<div className="community-send-denied" role="status" aria-disabled="true" onMouseDown={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>You do not have permission to send messages in this channel.</div>)}
        {detail.permissions?.sendMessages !== false && (
          <div className="community-composer-area">
          <div className="community-composer-status" aria-live="polite">
            <div className="community-typing-status">
              {typers.length > 0 && (
                <>
                  <span className="community-typing-dots" aria-hidden="true">
                    <i /><i /><i />
                  </span>
                  <span className="community-typing-avatars" aria-hidden="true">
                    {typers.slice(0, 2).map((typingUser) => (
                      <UserAvatar key={typingUser.id} user={typingUser} />
                    ))}
                  </span>
                  <span>
                    {typers.length === 1 ? (
                      <><b>{typers[0].displayName}</b> is typing…</>
                    ) : typers.length === 2 ? (
                      <><b>{typers[0].displayName}</b> and <b>{typers[1].displayName}</b> are typing…</>
                    ) : (
                      <><b>Several people</b> are typing…</>
                    )}
                  </span>
                </>
              )}
            </div>
            {Number(channel?.slowmode) > 0 && (
              <button
                type="button"
                className={`community-slowmode-status${slowmodeRemaining && !immuneToSlowmode ? " countdown" : ""}${immuneToSlowmode ? " immune" : ""}`}
              >
                <Clock3 />
                <span>
                  {immuneToSlowmode
                    ? "Immune to slowmode"
                    : slowmodeRemaining
                      ? `${slowmodeRemaining}s Left`
                      : "Slowmode is enabled"}
                </span>
                <span className="community-slowmode-popout" role="tooltip">
                  <b>Slowmode</b>
                  <span>
                    Members can send one message every {formatSlowmodeDuration(channel.slowmode)}.
                  </span>
                  <small>
                    {immuneToSlowmode
                      ? "You are immune to slowmode in this channel."
                      : slowmodeRemaining
                        ? `You can send again in ${formatSlowmodeDuration(slowmodeRemaining)}.`
                        : "You can send a message now."}
                  </small>
                </span>
              </button>
            )}
          </div>
          {pendingImage&&<AttachmentDrafts draft={pendingImage} onChange={setPendingImage} onPreview={setPendingImagePreview}/>}
          {replyingTo && (
            <div className="community-replying-bar">
              <span>Replying to <b style={roleColourStyle(memberRoleColour(detail.roles,detail.members.find(member=>member.id===replyingTo.userId)))}>{replyingTo.displayName}</b></span>
              <button type="button" className={`reply-ping-toggle${replyPing ? " active" : ""}`} aria-pressed={replyPing} aria-label="Mention them in this reply" onClick={() => setReplyPing((value) => !value)}><AtSign />{replyPing ? "On" : "Off"}</button>
              <button type="button" className="reply-cancel" aria-label="Cancel reply" onClick={() => setReplyingTo(null)}><X /></button>
            </div>
          )}
          <DraftScope store={draftStore} onMentionQuery={resetMentionIndex}>{(draft, mentions) => {
          const { activeSlashCommand, mentionOptions, chooseMention, mentionKeyDown } = composerParts(draft, mentions);
          return <>
          {activeSlashCommand && !(activeSlashCommand.displayName && activeSlashCommand.options?.length) && (
            <div className="slash-command-strip">
              <b>/{activeSlashCommand.displayName||activeSlashCommand.name}</b>
              {!activeSlashCommand.displayName&&activeSlashCommand.options?.length > 0 && <code className="slash-command-usage" translate="no">{activeSlashCommand.options.map(option => <i key={option.name} className={option.required ? "required" : ""} title={option.description}>{option.required ? `<${option.name}>` : `[${option.name}]`}</i>)}</code>}
              {activeSlashCommand.description && <span>{activeSlashCommand.description}</span>}
              <button type="button" aria-label="Clear command" title="Clear command" onClick={() => { updateDraft(""); requestAnimationFrame(() => composerRef.current?.focus()); }}><X /></button>
            </div>
          )}
          <form className={`community-composer${activeSlashCommand ? " slash-command-active" : ""}`} onSubmit={send}>
            {activeSlashCommand ? (
              <span className="slash-command-avatar" title={activeSlashCommand.applicationName || ""}>
                {activeSlashCommand.applicationIconUrl ? <img src={activeSlashCommand.applicationIconUrl} alt="" /> : <Slash />}
              </span>
            ) : (
            <button
              type="button"
              className="composer-attachment-trigger"
              title="Open attachments"
              aria-expanded={composerMenu}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setComposerMenu((value) => !value);
                setEmojiPicker(false);
              }}
            >
              <Plus />
            </button>
            )}
            <CommunityComposerInput
              inputRef={composerRef}
              value={draft}
              commands={applicationCommands} commandUserId={user.id} selectedCommandApp={selectedCommandApp} onCommandFieldsChange={updateCommandFields} suggestUrl={channel?.id?`/api/channels/${channel.id}/autocomplete`:undefined} onCommandSelect={command=>setSelectedCommandApp(command.applicationId)}
              onChange={updateDraft}
              autoFocusKey={channel?.id}
              onVoice={canSendVoice && !pendingImage && !activeSlashCommand ? openVoiceRecorder : undefined}
              placeholder={
                uploading
                  ? "Uploading attachment…"
                  : `Message #${channel?.name || "general"}`
              }
              disabled={uploading}
              emojis={customEmojis}
              members={detail.members} channels={messageChannels} massMentions={mayPingEveryone} Avatar={UserAvatar}
              onMentionKeyDown={mentionKeyDown} mentions={mentions}
              onPasteImage={stageImage}
              onEditLast={()=>editLastMessage('community:/api/community-messages')}
              onEscape={()=>{if(!replyingTo)return false;setReplyingTo(null);return true}}
              onSubstitute={command=>substituteLastMessage('community:/api/community-messages',command)}
            />
            {!activeSlashCommand && <ComposerLengthCounter value={draft} limit={messageLimitFor(user)} />}
            {mentionOptions.length > 0 && (
              <div className="community-mention-picker">
                {mentionOptions.map((option, index) => (
                  <React.Fragment key={option.type + "-" + option.id}>
                  {(option.type === "member") !== (mentionOptions[index - 1]?.type === "member") || index === 0 ? <header>{option.type === "member" ? "MEMBERS" : "ROLES"}</header> : null}
                  <button
                    type="button"
                    className={index === mentionIndex ? "active" : ""}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setMentionIndex(index)}
                    onClick={() => chooseMention(option)}
                  >
                    {option.type === "member" ? (
                      <UserAvatar
                        user={option.member}
                        className="mention-picker-avatar"
                        presence
                      />
                    ) : (
                      <span className="mention-picker-symbol" style={option.colour ? { color: option.colour } : undefined}>@</span>
                    )}
                    <span>
                      <b>{option.label}</b>
                      <small>
                        {option.type === "member"
                          ? "@" + option.username
                          : option.description}
                      </small>
                    </span>
                  </button>
                  </React.Fragment>
                ))}
              </div>
            )}
            <input
              ref={imageInput}
              hidden
              type="file"
              accept={CHAT_MEDIA_ACCEPT}
              multiple onChange={event=>{Array.from(event.target.files||[]).forEach(stageImage);event.target.value=""}}
            />
            {!activeSlashCommand&&<TimestampButton editorRef={composerRef} value={draft} onChange={updateDraft} disabled={uploading} onOpen={()=>setEmojiPicker(false)}/>}
            <button
              type="button"
              className={`composer-gif-button${emojiPicker === "gifs" ? " composer-picker-active" : ""}`}
              aria-pressed={emojiPicker === "gifs"}
              aria-label="GIFs" data-composer-tooltip="GIFs"
              onClick={() => {
                setEmojiPicker((value) => (value === "gifs" ? false : "gifs"));
                setComposerMenu(false);
              }}
            ><ComposerGifIcon/></button>
            <button
              type="button"
              className={`composer-gif-button composer-sticker-button${emojiPicker === "stickers" ? " composer-picker-active" : ""}`}
              aria-pressed={emojiPicker === "stickers"}
              aria-label="Stickers" data-composer-tooltip="Stickers"
              onClick={() => {
                setEmojiPicker((value) => (value === "stickers" ? false : "stickers"));
                setComposerMenu(false);
              }}
            ><ComposerStickerIcon/></button>
            <button
              type="button"
              aria-label="Emoji" data-composer-tooltip="Emoji"
              className={`composer-emoji-button${emojiPicker === "emoji" ? " composer-picker-active" : ""}`}
              aria-pressed={emojiPicker === "emoji"}
              onClick={() => {
                setEmojiPicker((value) =>
                  value === "emoji" ? false : "emoji",
                );
                setComposerMenu(false);
              }}
            >
              <ComposerEmojiIcon/>
            </button>
            {composerMenu && (
              <div className="server-composer-menu">
                {detail.permissions?.attachFiles !== false && (
                  <button
                    type="button"
                    onClick={() => imageInput.current?.click()}
                  >
                    <ComposerImageIcon/>
                    Upload file
                  </button>
                )}
                {canSendVoice && <VoiceMessageMenuItem user={user} onClick={openVoiceRecorder}/>}
                {!activeSlashCommand && <TimestampMenuItem editorRef={composerRef} onClick={()=>setComposerMenu(false)}/>}
                {(detail.community?.owner || detail.permissions?.administrator || detail.permissions?.createPolls) && channel?.id && (
                  <button
                    type="button"
                    onClick={() => { setComposerMenu(false); setPollDialog(true); }}
                  >
                    <PollMenuIcon/>
                    Create poll
                  </button>
                )}
                <button
                  type="button"
                  disabled
                  title="Gifts are not available yet"
                >
                  <Crown />
                  Send a gift
                </button>
              </div>
            )}
          </form>
          </>}}</DraftScope>
          {voiceTarget && <VoiceMessageRecorder user={user} onSend={sendVoice} onClose={() => setVoiceTarget(null)}/>}
          {pollDialog && channel?.id && <CreatePollDialog key={channel.id} channelId={channel.id} channelName={channel.name} EmojiPicker={ServerEmojiPicker} onClose={() => setPollDialog(false)}/>}
          {emojiPicker && (
            <ServerEmojiPicker
              initialTab={emojiPicker}
              onTabChange={setEmojiPicker}
              onClose={()=>setEmojiPicker(false)}
              className="server-composer-emoji"
              groups={emojiGroups}
              communityId={detail.community.id}
              communityIcon={detail.community.iconUrl}
              stickers
              channelId={channel?.id}
              onPick={(emoji, meta) => {
                setEmojiPicker(false);
                if (meta?.sticker) sendGif(null, meta.sticker);
                else if (meta?.gif) sendGif(meta.gif);
                else if (!insertIntoCommand(emoji) && !insertIntoComposer(composerRef.current,emoji)) setDraft((value) => `${value}${emoji}`);
              }}
            />
          )}
          </div>
        )}
      </section>
      {membersOpen&&<button type="button" className="mobile-member-sheet-backdrop" aria-label="Close channel panel" onClick={dismissMemberSheet}/>}
      {membersOpen && (
        <aside
          className={`community-members${submittedSearch ? " dm-search-results" : ""}${mobileMemberTab==="pins" ? " mobile-show-pins" : ""}${mobileMemberTab==="search" ? " mobile-show-search" : ""}`}
        >
          {!submittedSearch && <div className="mobile-channel-member-heading">
            <div className="mobile-member-grip" {...memberSheetDrag}><span/></div>
            <header><span className="mobile-member-channel-icon"><Hash/></span><div><h2><Hash/>{channel?.name || "general"}</h2><p>Text channel</p></div><button aria-label="Close member list" onClick={dismissMemberSheet}><X/></button></header>
            {channel?.topic && <button type="button" className="mobile-member-description" aria-haspopup="dialog" onClick={()=>setChannelTopicOpen(true)}><span>{channel.topic}</span><ChevronDown/></button>}
            <div className="mobile-member-quick-actions"><button onClick={()=>{search.close();setMobileMemberTab("search")}}><Search/>Search</button><button onClick={()=>setMobileMemberTab("pins")}><Pin/>Pins</button><button aria-haspopup="dialog" onClick={()=>{setMembersOpen(false);window.dispatchEvent(new CustomEvent('mooted-mobile-channel-actions',{detail:{communityId:detail.community.id,channelId:channel.id}}))}}><MoreHorizontal/>More</button></div>

            <nav aria-label="Channel details tabs"><button className={mobileMemberTab==="search"?"active":""} onClick={()=>setMobileMemberTab("search")}><Search/>Search</button><button className={mobileMemberTab==="members"?"active":""} onClick={()=>setMobileMemberTab("members")}><Users/>Members</button><button className={mobileMemberTab==="pins"?"active":""} onClick={()=>setMobileMemberTab("pins")}><Pin/>Pins</button></nav>
          </div>}
          {!submittedSearch&&mobileMemberTab==="search"&&<MobileChannelSearch communityId={detail.community.id} channel={channel} user={user} members={detail.members}/> }
          {!submittedSearch&&mobileMemberTab==="pins"&&<div className="mobile-member-pins">{messages.filter(message=>message.pinned).length?messages.filter(message=>message.pinned).map(message=><button key={message.id} onClick={()=>{setMembersOpen(false);requestAnimationFrame(()=>document.getElementById(`message-${message.id}`)?.scrollIntoView({block:"center"}))}}><b>{message.displayName}</b><p>{message.content?<EmojiText text={message.content}/>:attachmentLabel(message.imageUrl)}</p></button>):<div><Pin/><h3>No pinned messages</h3><p>Pinned messages show up here.</p></div>}</div>}
          {submittedSearch ? (
            <ServerSearchResults search={search} Avatar={UserAvatar} onJump={jumpToResult} renderText={message=>{const here=String(message.communityId)===String(detail.community.id);return <MessageMarkdown text={replaceEmojiShortcodes(message.content)} emojis={customEmojis} members={here?detail.members:[]} channels={here?detail.channels||[]:[]} roles={here?detail.roles||[]:[]} onMemberClick={here?openMessageAuthor:undefined}/>}}/>
          ) : (
            <>
              <GrowingGroups key={`${detail.community.id}:${channel?.id}`} groups={groups} scroller=".community-members">{(group) => (
                <section key={group.key}>
                  <header className="member-group-header">
                    {group.icon&&<RoleMark role={group}/>}{group.label}{"—"}{group.total.toLocaleString('en-GB')}
                  </header>
                  <MemberRows members={group.members} scroller=".community-members">{(member) => {
                    const role = roleFor(member);
                    const memberTyping =
                      (locallyTyping && String(member.id) === String(user.id)) ||
                      typers.some(
                        (typingUser) => String(typingUser.id) === String(member.id),
                      );
                    return (
                      <div className="community-member-list-item" key={member.id}>
                      <button
                        type="button"
                        className={`community-member-row${member.online || memberTyping ? "" : " offline"}${memberTyping ? " typing" : ""}${nameplateClass(member)}`}
                        onClick={(event) => openMember(event, member)}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setMemberContext({
                            member,
                            left: event.clientX,
                            top: event.clientY,
                          });
                        }}
                      >
                        <Nameplate id={member.decorations?.nameplate} />
                        <UserAvatar
                          user={member}
                          className="community-member-avatar"
                          presence
                          typing={memberTyping}
                        />
                        <span>
                          <b>
                            <span style={roleColourStyle(memberRoleColour(detail.roles,member))}><NameText user={member} roleColour={memberRoleColour(detail.roles,member)}/></span><ServerTag userId={member.id}/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}
                            {member.role === "owner" && <OwnerCrown />}
                            <TimeoutIcon member={member}/>
                          </b>
                          <ActivityLine userId={member.id} customStatus={member.customStatus} visible={canShowStatus(member)}>
                          {canShowStatus(member) && member.customStatus && (
                            <small title={member.customStatus}>
                              <StatusText text={member.customStatus}/>
                            </small>
                          )}
                          </ActivityLine>
                        </span>
                      </button>
                      </div>
                    );
                  }}</MemberRows>
                </section>
              )}</GrowingGroups>
            </>
          )}
        </aside>
      )}
      {memberProfile && (
        <CommunityMemberProfile
          member={{...memberProfile.member,...detail.members.find(member=>String(member.id)===String(memberProfile.member.id))}}
          allRoles={detail.roles}
          community={detail.community}
          permissions={detail.permissions}
          currentUser={user}
          position={memberProfile}
          reloadCommunity={reloadCommunity}
          close={() => setMemberProfile(null)}
        />
      )}
      {memberContext&&<MemberContextMenu key={memberContext.member.id} context={memberContext} detail={{...detail,permissions:communityDetail.permissions}} user={user} onClose={()=>setMemberContext(null)} onProfile={()=>setMemberProfile({member:memberContext.member,left:Math.max(12,memberContext.left-312),top:Math.max(12,memberContext.top-70)})} onMention={()=>{setDraft(value=>value+(value&&!value.endsWith(' ')?' ':'')+'<@'+(memberContext.member.publicId||memberContext.member.id)+'> ');requestAnimationFrame(()=>composerRef.current?.focus())}} onSearch={filter=>{const query=filter+': '+memberContext.member.username;setSearchQuery(query);setSearchOpen(true);runSearch(query)}}/>}
      {forwardingMessage && createPortal((
        <div className="community-forward-shade" onMouseDown={(event) => event.target === event.currentTarget && setForwardingMessage(null)}>
          <section className="community-forward-dialog forward-to-dialog">
            <header>
              <span><b>Forward To</b></span>
              <button type="button" aria-label="Close" onClick={() => setForwardingMessage(null)}><X /></button>
            </header>
            <p>Select where you want to share this message.</p>
            <label className="forward-destination-search"><Search /><input autoFocus value={forwardQuery} onChange={(event) => setForwardQuery(event.target.value)} placeholder="Search" /></label>
            <div className="community-forward-channels forward-destination-list">
              {forwardDestinations.filter((item) => `${item.name} ${item.communityName || item.subtitle || ""}`.toLowerCase().includes(forwardQuery.trim().toLowerCase())).map((destination) => (
                <button type="button" className={forwardDestination?.type === destination.type && String(forwardDestination?.id) === String(destination.id) ? "selected" : ""} key={`${destination.type}-${destination.id}`} onClick={() => setForwardDestination(destination)}>
                  <span className="forward-destination-icon">{destination.iconUrl ? <img src={destination.iconUrl} alt="" /> : destination.type === "dm" ? <MessageCircle /> : <Hash />}</span>
                  <span><b>{destination.name}</b><small>{destination.type === "dm" ? destination.subtitle : destination.communityName}</small></span>
                  <i>{forwardDestination?.type === destination.type && String(forwardDestination?.id) === String(destination.id) ? "✓" : ""}</i>
                </button>
              ))}
            </div>
            <div className="forward-message-preview">
              <UserAvatar user={forwardingMessage} className="forward-preview-avatar" />
              <div>
                <header><b>{forwardingMessage.displayName}</b><time>{localDate(forwardingMessage.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric",
                hour12: typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "12" ? true : typeof document !== "undefined" && document.documentElement.dataset.timeFormat === "24" ? false : undefined, minute: "2-digit" })}</time></header>
                {forwardingMessage.content && <p><EmojiText text={forwardingMessage.content} emojis={forwardingMessage.customEmojis}/></p>}
                {forwardingMessage.imageUrl && knownGifHost(forwardingMessage.imageUrl) && <img src={forwardingMessage.imageUrl} alt="Forwarded attachment" />}
              </div>
            </div>
            <footer className="forward-send-row">
              <input value={forwardComment} onChange={(event) => setForwardComment(event.target.value)} placeholder="Add an optional message…" maxLength="1000" />
              <button type="button" disabled={!forwardDestination} onClick={async () => {
                  const destination = forwardDestination;
                  const response = await fetch(`/api/community-messages/${forwardingMessage.id}/forward`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(destination.type === "dm" ? { destinationType: "dm", conversationId: destination.id, comment: forwardComment } : { destinationType: "channel", channelId: destination.id, comment: forwardComment }),
                  });
                  const data = await response.json().catch(() => ({}));
                  if (response.ok) { setForwardingMessage(null); setForwardDestination(null); setForwardQuery(""); setForwardComment(""); }
                  window.dispatchEvent(new CustomEvent("mooted-toast", { detail: {
                    title: response.ok ? "Message forwarded" : "Could not forward message",
                    tone: response.ok ? "success" : "warning",
                    message: response.ok ? `Sent to ${destination.type === "dm" ? destination.name : `#${destination.name}`}` : data.error || "Try again later.",
                  }}));
                  if (response.ok && destination.type === "channel" && String(destination.id) === String(channel.id)) await reload();
                }}>Send <Forward /></button>
            </footer>
          </section>
        </div>
      ), document.body)}
    </>
  );
}

function CommunityMembersPage({ detail, user, reloadCommunity }) {
  const [query, setQuery] = React.useState(""),
    [sort, setSort] = React.useState("joined"),
    [joinFilter, setJoinFilter] = React.useState("all"),
    [roleFilter, setRoleFilter] = React.useState("all"),
    [menu, setMenu] = React.useState(null),
    [pageSize, setPageSize] = React.useState(25),
    [page, setPage] = React.useState(0),
    [pruning, setPruning] = React.useState(false),
    [profile, setProfile] = React.useState(null);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (
        profile &&
        !e.target.closest(
          ".community-member-profile,.community-members-table-row,.mobile-profile-backdrop,.moderator-actions-shade,.members-popover",
        )
      )
        setProfile(null);
    };
    const escape = (e) => e.key === "Escape" && setProfile(null);
    document.addEventListener("mousedown", dismiss);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      window.removeEventListener("keydown", escape);
    };
  }, [profile]);
  React.useEffect(() => setPage(0), [query, sort, joinFilter, roleFilter, pageSize]);
  const joinMethod = (member) => (member.role === "owner" ? "creator" : "invite");
  const members = detail.members
    .filter((member) =>
      `${member.displayName} ${member.username} ${member.publicId}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .filter((member) => joinFilter === "all" || joinMethod(member) === joinFilter)
    .filter((member) => roleFilter === "all" || (member.roleIds || []).some((id) => String(id) === String(roleFilter)))
    .sort((a, b) =>
      sort === "name-asc"
        ? a.displayName.localeCompare(b.displayName)
        : sort === "name-desc"
          ? b.displayName.localeCompare(a.displayName)
          : sort === "joined-old"
            ? localDate(a.joinedAt) - localDate(b.joinedAt)
            : sort === "mooted-new"
              ? localDate(b.createdAt) - localDate(a.createdAt)
              : sort === "mooted-old"
                ? localDate(a.createdAt) - localDate(b.createdAt)
                : localDate(b.joinedAt) - localDate(a.joinedAt),
    );
  const pages = Math.max(1, Math.ceil(members.length / pageSize));
  const visible = members.slice(page * pageSize, page * pageSize + pageSize);
  const relative = (value) => {
    const days = Math.max(0, Math.floor((Date.now() - localDate(value)) / 864e5));
    const unit = (count, word) => `${count} ${word}${count === 1 ? "" : "s"} ago`;
    return days < 1
      ? "Today"
      : days < 7
        ? unit(days, "day")
        : days < 30
          ? unit(Math.floor(days / 7), "week")
          : days < 365
            ? unit(Math.max(1, Math.floor(days / 30.44)), "month")
            : unit(Math.floor(days / 365.25), "year");
  };
  const fullDate = (value) =>
    localDate(value).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const open = (event, member, anchor) => {
    const box = (anchor || event.currentTarget).getBoundingClientRect();
    setProfile((current) =>
      current?.member.id === member.id && !anchor
        ? null
        : {
            member,
            left: anchor ? Math.max(12, Math.min(window.innerWidth - 312, box.left - 312)) : Math.min(window.innerWidth - 312, box.left + 44),
            top: Math.max(12, Math.min(anchor ? box.top : box.bottom + 8, window.innerHeight - 500)),
          },
    );
  };
  const openMenu = (event, type) => {
    event.stopPropagation();
    const anchor = event.currentTarget;
    setMenu((current) => (current?.type === type ? null : { type, anchor }));
  };
  const closeMenu = React.useCallback(() => setMenu(null), []);
  const roles = (detail.roles || []).filter((role) => role.name !== "@everyone").sort((a, b) => b.position - a.position);
  const sortOptions = [
    ["joined", "Member since (newest)"],
    ["joined-old", "Member since (oldest)"],
    ["mooted-new", "Joined Mooted (newest)"],
    ["mooted-old", "Joined Mooted (oldest)"],
    ["name-asc", "Name A–Z"],
    ["name-desc", "Name Z–A"],
  ];
  const headButton = (label, type, active) => (
    <button type="button" className={`members-head-filter${active ? " active" : ""}${menu?.type === type ? " open" : ""}`} onClick={(event) => openMenu(event, type)}>
      {label}
      <ListFilter />
    </button>
  );
  const menuOption = (label, selected, choose) => (
    <button type="button" role="menuitemradio" aria-checked={selected} className={selected ? "selected" : ""} onClick={() => { choose(); setMenu(null); }}>
      <span>{label}</span>
      {selected && <Check />}
    </button>
  );
  return (
    <section className="community-members-page members-page-v2">
      <header>
        <b>
          <Users />
          Members
        </b>
        <InboxButton/>
      </header>
      <main>
        <div className="community-members-toolbar">
          <div>
            <h2>Recent members</h2>
            <span>
              Showing {formatNumber(members.length)} of {formatNumber(detail.members.length)} total member
              {detail.members.length === 1 ? "" : "s"}
            </span>
          </div>
          <label>
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username or ID"
            />
          </label>
          <button type="button" className={`members-sort-button${menu?.type === "sort" ? " open" : ""}`} aria-haspopup="menu" aria-expanded={menu?.type === "sort"} onClick={(event) => openMenu(event, "sort")}>
            <ArrowDownWideNarrow />
            Sort
          </button>
          {(detail.community.owner || (detail.permissions?.kickMembers && detail.permissions?.manageCommunity)) && <button type="button" className="members-sort-button members-prune-button" onClick={() => setPruning(true)}>Prune</button>}
        </div>
        {pruning && <PruneMembers community={detail.community} roles={roles} onClose={() => setPruning(false)} onDone={() => { setPruning(false); void reloadCommunity(); }}/>}
        <div className="community-members-table">
          <div className="community-members-table-head">
            <b>Name</b>
            {headButton("Member since", "joined", sort === "joined-old")}
            {headButton("Joined Mooted", "mooted", sort === "mooted-new" || sort === "mooted-old")}
            {headButton("Join method", "join", joinFilter !== "all")}
            {headButton("Roles", "roles", roleFilter !== "all")}
            <b />
          </div>
          <div className="community-members-table-body">
            {visible.map((member) => (
              <div
                className="community-members-table-row"
                key={member.id}
                role="button"
                tabIndex={0}
                onKeyDown={event=>{if(event.target===event.currentTarget&&["Enter"," "].includes(event.key)){event.preventDefault();open(event,member)}}}
                onClick={(event) => open(event, member)}
              >
                <span className="member-table-name">
                  <UserAvatar
                    user={member}
                    className="community-member-avatar"
                    presence
                  />
                  <span>
                    <strong>
                      {member.displayName}
                      {member.role === "owner" && <OwnerCrown />}
                    </strong>
                    <small>@{member.username}</small>
                  </span>
                </span>
                <span data-mobile-label="Member since" title={fullDate(member.joinedAt)}>{relative(member.joinedAt)}</span>
                <span data-mobile-label="Joined Mooted" title={fullDate(member.createdAt)}>{relative(member.createdAt)}</span>
                <span>
                  <em>
                    {member.role === "owner" ? "Community creator" : "Invite"}
                  </em>
                </span>
                <span className="member-table-roles">
                  {(() => {
                    // Read-only pills; roles are edited from the row's ⋯ → Roles menu.
                    const memberRoles = roles.filter((role) => (member.roleIds || []).some((id) => String(id) === String(role.id)));
                    if (!memberRoles.length) return <span className="member-role-none">No roles</span>;
                    return <>
                      {memberRoles.slice(0, 2).map((role) => <span className="member-role-pill" key={role.id} title={role.name}><i style={{background:role.color && role.color !== "#ffffff" ? role.color : "#b9b5c0"}} /><b>{role.name}</b><RoleIcon role={role}/></span>)}
                      {memberRoles.length > 2 && <span className="member-role-pill more" title={memberRoles.slice(2).map((role) => role.name).join(", ")}>+{memberRoles.length - 2}</span>}
                    </>;
                  })()}
                </span>
                <span className="member-table-actions" onClick={(event) => event.stopPropagation()}>
                  <MemberRowMenu member={member} roles={detail.roles} community={detail.community} permissions={detail.permissions} currentUserId={user.id} reload={reloadCommunity} onViewProfile={(event, anchor) => open(event, member, anchor)}/>
                </span>
              </div>
            ))}
            {!visible.length && <p className="members-table-empty">No members match these filters.</p>}
          </div>
        </div>
        <footer>
          <span>Rows per page</span>
          <button type="button" className={`members-page-size${menu?.type === "size" ? " open" : ""}`} aria-haspopup="menu" aria-expanded={menu?.type === "size"} onClick={(event) => openMenu(event, "size")}>
            {pageSize} <ChevronDown />
          </button>
          {pages > 1 && (
            <span className="members-pagination">
              <span>{page + 1} / {pages}</span>
              <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}><ChevronLeft /></button>
              <button type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage((value) => Math.min(pages - 1, value + 1))}><ChevronRight /></button>
            </span>
          )}
        </footer>
      </main>
      {menu && (
        <AnchoredMenu anchor={menu.anchor} onClose={closeMenu} align={menu.type === "sort" ? "right" : "left"} width={menu.type === "size" ? 120 : 230}>
          {menu.type === "sort" && sortOptions.map(([value, label]) => <React.Fragment key={value}>{menuOption(label, sort === value, () => setSort(value))}</React.Fragment>)}
          {menu.type === "joined" && <>{menuOption("Newest first", sort === "joined", () => setSort("joined"))}{menuOption("Oldest first", sort === "joined-old", () => setSort("joined-old"))}</>}
          {menu.type === "mooted" && <>{menuOption("Newest first", sort === "mooted-new", () => setSort("mooted-new"))}{menuOption("Oldest first", sort === "mooted-old", () => setSort("mooted-old"))}</>}
          {menu.type === "join" && <>{menuOption("All join methods", joinFilter === "all", () => setJoinFilter("all"))}{menuOption("Community creator", joinFilter === "creator", () => setJoinFilter("creator"))}{menuOption("Invite", joinFilter === "invite", () => setJoinFilter("invite"))}</>}
          {menu.type === "roles" && <>{menuOption("All roles", roleFilter === "all", () => setRoleFilter("all"))}{roles.map((role) => <React.Fragment key={role.id}>{menuOption(<><i className="members-role-dot" style={{ background: role.color || "#99aab5" }} />{role.name}</>, String(roleFilter) === String(role.id), () => setRoleFilter(role.id))}</React.Fragment>)}</>}
          {menu.type === "size" && [10, 25, 50, 100].map((size) => <React.Fragment key={size}>{menuOption(String(size), pageSize === size, () => setPageSize(size))}</React.Fragment>)}
        </AnchoredMenu>
      )}
      {profile && (
        <CommunityMemberProfile
          member={{...profile.member,...detail.members.find(member=>String(member.id)===String(profile.member.id))}}
          allRoles={detail.roles}
          community={detail.community}
          permissions={detail.permissions}
          currentUser={user}
          position={profile}
          reloadCommunity={reloadCommunity}
          close={() => setProfile(null)}
        />
      )}
    </section>
  );
}

function useLiveProfileMember(original){const [patch,setPatch]=React.useState(null);React.useEffect(()=>{setPatch(null);const changed=event=>{if(String(event.detail?.id)===String(original.id))setPatch(event.detail)};window.addEventListener('mooted-profile-updated',changed);return()=>window.removeEventListener('mooted-profile-updated',changed)},[original.id]);return patch?{...original,...patch,settings:{...original.settings,...patch.settings}}:original}
// Somebody who wrote here but isn't in the server (they left, say) is not in its member list, so their profile is loaded.
function useProfileOutsideServer(member){
  const outside=!member.webhook&&!member.deleted&&!member.joinedAt,[loaded,setLoaded]=React.useState(null);
  React.useEffect(()=>{
    setLoaded(null);if(!outside)return;
    let active=true;fetch(`/api/users/${encodeURIComponent(member.id)}/profile`).then(response=>response.ok?response.json():null).then(data=>{if(active)setLoaded(data?.user||{id:member.id,profileLimited:true,stranger:true})}).catch(()=>{});
    return()=>{active=false};
  },[member.id,outside]);
  if(!outside||String(loaded?.id)!==String(member.id))return member;
  const known=Object.fromEntries(Object.entries(member).filter(([,value])=>value!==undefined&&value!==null&&value!==''));
  return {...loaded,...known,settings:{...loaded.settings,...member.settings}};
}
function CommunityMemberProfile({
  member: originalMember,
  allRoles,
  community,
  permissions,
  currentUser,
  position,
  reloadCommunity,
  close,
}) {
  const member=useProfileOutsideServer(useLiveProfileMember(originalMember)),inServer=Boolean(member.joinedAt);
  const [moderatorActions,setModeratorActions]=React.useState(false);
  const accent = profileThemeStyle(member.settings?.profileTheme)["--profile-accent"]||safeHex(member.settings?.accentColor, "#7168f5"),
    self = member.id === currentUser.id;
  const roles=(allRoles||[]).filter(role=>(member.roleIds||[]).some(id=>String(id)===String(role.id))&&role.name!=="@everyone");
  const date = (value) =>
    localDate(value).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if(member.webhook)return <WebhookCard member={member} position={position} onClose={close} Avatar={UserAvatar} onOpen={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles:[]}}))}/>;
  return (
    <MobileProfileSheet onClose={close}><div
      className={"note-author-card community-member-profile"+frameClass(member)}
      style={{
        "--profile-accent": accent,...profileThemeStyle(member.settings?.profileTheme),
        "--profile-left": `${position.left}px`,
        "--profile-top": `${position.top}px`,
      }}
    >
      {!member.deleted&&<><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/></>}
      {member.deleted?<DeletedProfile formatDate={date}/>:<>
      <HoverBackground className="note-author-banner" src={member.bannerUrl} playAnimation style={url=>({ background: url ? `url(${url}) center/cover` : accent })} />
      <UserAvatar user={member} className="note-author-avatar profile-full-trigger" playAnimation presence={inServer||member.online!==undefined} decorationLive onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}/>
      <ProfileLimitedNotice member={member}/>
      <h2 className="profile-full-trigger" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}</h2>
      <div className="note-author-username">
        <div className="mini-username-row"><span>{member.username}</span><ProfileBadges user={member}/></div>{member.pronouns && <span className="mini-profile-pronouns">{member.pronouns}</span>}
      </div>
      {member.customStatus && <ProfileStatusBubble user={member} text={member.customStatus}/>}
      <ActivityCard userId={member.id} visible={canShowStatus(member)}/>
      <MutualServers userId={member.id} member={member} community={community} roles={roles} self={self}/>
      <section>
        {member.settings?.aboutMe && (
          <>
            <b className="mini-profile-about-heading">About me</b>
            <ProfileBio text={member.settings.aboutMe} onView={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}/>
          </>
        )}
        <ProfileLocalTime user={member}/>{(member.createdAt||inServer)&&<><b>Member since</b>
        <div className="community-member-since">
          {member.createdAt&&<span>
            <ProfileSinceIcon className="mooted-member-icon" label="Mooted">
              <img src="/mooted-profile-logo.png" alt="Mooted" />
            </ProfileSinceIcon>
            {date(member.createdAt)}
          </span>}
          {inServer&&<span>
            <ProfileSinceIcon className="community-member-icon" label={community.name}>
              {community.iconUrl ? (
                <img src={community.iconUrl} alt={community.name} />
              ) : (
                community.name.slice(0, 2).toUpperCase()
              )}
            </ProfileSinceIcon>
            {date(member.joinedAt)}
          </span>}
        </div></>}
        <BotCreator member={member}/>
        {!inServer&&<p className="community-profile-outside">Not in this server</p>}
        {inServer&&<>
        <div className="community-profile-role-heading">
          <b>Roles</b>
          <span className="desktop-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles||[]} communityId={community.id} canManage={Boolean(community.owner||permissions?.manageRoles)} reload={reloadCommunity}/></span>

        </div>
        <ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage={Boolean(community.owner||permissions?.manageRoles)} reload={reloadCommunity}/>
        </>}
        {inServer&&(community.owner||permissions?.manageRoles||permissions?.manageNicknames||permissions?.moderateMembers)&&<button type="button" className="mobile-moderator-actions-button" onClick={()=>setModeratorActions(true)}><Settings/>Moderator actions<ChevronRight/></button>}
        {moderatorActions&&<ModeratorActions member={member} community={community} onClose={()=>setModeratorActions(false)} onUpdated={reloadCommunity}/>}

      </section>
      <footer>
        {self ? (
          <button
            className="note-edit-profile"
            onClick={() => {
              openProfileEditorFromSheet(close);
            }}
          >
            <Pencil />
            Edit profile
          </button>
        ) : (
          <MiniProfileMessage member={member} onClose={close} EmojiPanel={ServerEmojiPicker} communityId={community.id}/>
        )}
      </footer>
          </>}
</div></MobileProfileSheet>
  );
}

// A conversation you can call, with its name; not one with a deleted person or the official Mooted account.
const shareableDm=(conversation,userId)=>{
  const others=conversation?.members.filter(member=>member.id!==userId)||[];
  if(!others.length||!conversation.group&&(others[0].deleted||others[0].bot))return null;
  return {id:conversation.id,title:conversation.name||others.map(member=>member.displayName).join(', ')};
};

function BottomAccountPanel({
  user,
  saveProfile,
  logout,
  openSettings,
  openVoiceSettings,
  onUser,
  voiceActive = false,
  voiceState = {},
}) {
  const playing=Boolean(useActivity(user.id))&&!voiceActive&&canShowStatus(user);
  const [open, setOpen] = React.useState(false);
  const [statusOpen, setStatusOpen] = React.useState(false);
  const [accountFlyout,setAccountFlyout]=React.useState(false);
  const saveVoiceSettings=async changes=>{const response=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)});if(!response.ok)throw Error('Could not save settings.');onUser((await response.json()).user)};
  const statusTrigger=React.useRef(null),statusPopup=React.useRef(null),accountTrigger=React.useRef(null),accountPopup=React.useRef(null);
  const statusHover=useHoverPopout({open:statusOpen,onClose:()=>setStatusOpen(false),triggerRef:statusTrigger,popupRef:statusPopup,extraSelector:'.presence-duration-menu'});
  const accountHover=useHoverPopout({open:accountFlyout,onClose:()=>setAccountFlyout(false),triggerRef:accountTrigger,popupRef:accountPopup});

  const [manageOpen, setManageOpen] = React.useState(false);
  const [customStatusOpen, setCustomStatusOpen] = React.useState(false);
  const [statusEmojiOpen, setStatusEmojiOpen] = React.useState(false);
  const [statusEmojiGroups,setStatusEmojiGroups]=React.useState([]);
  const statusFormRef=React.useRef(null),manageDialogRef=React.useRef(null);
  React.useEffect(()=>{
    if(!customStatusOpen&&!manageOpen)return;
    const previous=document.activeElement;
    const roots=Array.from(document.querySelectorAll('.mooted-app'));
    const states=roots.map(root=>root.inert);roots.forEach(root=>{root.inert=true});
    const frame=requestAnimationFrame(()=>{const dialog=manageOpen?manageDialogRef.current:statusFormRef.current;dialog?.querySelector(manageOpen?'button':'input')?.focus()});
    return()=>{cancelAnimationFrame(frame);roots.forEach((root,index)=>{root.inert=states[index]});if(previous?.isConnected)previous.focus?.({preventScroll:true})};
  },[customStatusOpen,manageOpen]);
  const [statusPickerPosition,setStatusPickerPosition]=React.useState({left:12,top:12});
  React.useLayoutEffect(()=>{if(!statusEmojiOpen)return;const position=()=>{const box=statusFormRef.current?.getBoundingClientRect();if(!box)return;const width=Math.min(360,innerWidth-24),height=Math.min(480,innerHeight-24);setStatusPickerPosition({left:Math.max(12,box.left-width-12),top:Math.max(12,Math.min(box.top,innerHeight-height-12))})};position();window.addEventListener('resize',position);return()=>window.removeEventListener('resize',position)},[statusEmojiOpen]);
  React.useEffect(()=>{if(!customStatusOpen)return;let active=true;fetch("/api/emoji-picker").then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(active)setStatusEmojiGroups(d.groups||[])}).catch(()=>{});return()=>{active=false}},[customStatusOpen]);
  const [statusDraft, setStatusDraft] = React.useState(()=>splitStatus(user.customStatus).text);
  const [statusEmoji,setStatusEmoji]=React.useState(()=>splitStatus(user.customStatus).emoji);
  const statusEmojiImage=statusEmojiGroups.flatMap(group=>group.emojis||[]).find(emoji=>`:${emoji.communityId}_${emoji.name}:`===statusEmoji);
  const [accountActionsOpen, setAccountActionsOpen] = React.useState(false);
  const root = React.useRef(null);
  // The profile card fades out before it unmounts (it fades in through CSS).
  const closeProfileCard = React.useCallback(() => {
    setStatusOpen(false);
    const card = root.current?.querySelector(".moot-user-card");
    if (!card || card.classList.contains("profile-card-closing") || prefersReducedMotion()) {
      if (!card?.classList.contains("profile-card-closing")) setOpen(false);
      return;
    }
    card.classList.add("profile-card-closing");
    let done = false;
    const finish = () => { if (!done) { done = true; setOpen(false); } };
    card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" })
      .finished.then(finish, finish);
    setTimeout(finish, 260); // never leave the card stuck if animations are paused
  }, [setOpen]);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (open && !root.current?.contains(e.target)) closeProfileCard();
    };
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [open]);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (
        statusEmojiOpen &&
        !e.target.closest?.('.status-emoji-popout,[aria-label="Choose emoji"]')
      )
        setStatusEmojiOpen(false);
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [statusEmojiOpen]);
  React.useEffect(() => {
    const escape = (e) => {
      if (e.key !== "Escape") return;
      if (statusEmojiOpen) setStatusEmojiOpen(false);
      else if (customStatusOpen) setCustomStatusOpen(false);
      else if (manageOpen) setManageOpen(false);
      else if (open) closeProfileCard();
      else setStatusOpen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [manageOpen, customStatusOpen, statusEmojiOpen, open, closeProfileCard]);
  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(String(value));
    } catch {}
  };
  const statusLabel =
    user.status === "dnd"
      ? "Do not disturb"
      : user.status[0].toUpperCase() + user.status.slice(1);
  return (
    <div className={"account-strip"+(nameplateClass(user)?" has-account-nameplate":"")} ref={root} style={{ "--account-accent": safeHex(user.settings?.accentColor, "#625bea") }}>
      {nameplateClass(user) && <span className="account-nameplate has-mdec-np" aria-hidden="true"><Nameplate id={user.decorations?.nameplate}/></span>}
      <button
        className="account-identity"
        aria-label={`Open user menu for ${user.displayName}`}
        aria-expanded={open}
        onClick={() => {
          if (open) closeProfileCard();
          else {
            setOpen(true);
            setStatusOpen(false);
          }
        }}
      >
        <UserAvatar user={user} presence />
        <div className="account-name">
          <div className="account-display-name"><b><NameText user={user}/></b><ServerTag userId={user.id}/></div>
          <AccountStatusRoll username={user.username}>{playing?<span className="account-playing"><Gamepad2 aria-hidden="true"/><span><StatusText text={user.customStatus||statusLabel}/></span></span>:<ActivityLine userId={user.id} customStatus={user.customStatus} visible={canShowStatus(user)} className="account-activity"><span><StatusText text={(canShowStatus(user)&&user.customStatus) || statusLabel}/></span></ActivityLine>}</AccountStatusRoll>
        </div>
      </button>
      <button
        className={voiceState.muted ? "voice-control-active" : ""}
        aria-label={voiceState.muted ? "Unmute microphone" : "Mute microphone"}
        onClick={() => window.dispatchEvent(new Event("mooted-voice-mute"))}
      >
        <AccountMicIcon muted={voiceState.muted}/>
        <AccountTooltip label={voiceState.muted ? "Unmute microphone" : "Mute microphone"} shortcut="mute" bindings={user?.settings?.shortcuts}/>
      </button>
      <AccountVoiceMenu kind="input" active={voiceState.muted} settings={user.settings} onSave={saveVoiceSettings} onOpenSettings={openVoiceSettings}/>
      <button
        className={voiceState.deafened ? "voice-control-active" : ""}
        aria-label={voiceState.deafened ? "Undeafen" : "Deafen"}
        onClick={() => window.dispatchEvent(new Event("mooted-voice-deafen"))}
      >
        <AccountSpeakerIcon deafened={voiceState.deafened}/>
        <AccountTooltip label={voiceState.deafened ? "Undeafen" : "Deafen"} shortcut="deafen" bindings={user?.settings?.shortcuts}/>
      </button>
      <AccountVoiceMenu kind="output" active={voiceState.deafened} settings={user.settings} onSave={saveVoiceSettings} onOpenSettings={openVoiceSettings}/>
      <button aria-label="User settings" onClick={openSettings}>
        <AccountSettingsIcon/>
        <AccountTooltip label="User settings" shortcut="settings" bindings={user?.settings?.shortcuts}/>
      </button>
      {open && (
        <div role="dialog" aria-label="Your profile and account" className={"moot-user-card"+frameClass(user)} style={{ "--profile-accent": safeHex(user.settings?.accentColor, "#625bea"),...profileThemeStyle(user.settings?.profileTheme) }}>
          <ProfileEffect id={user.decorations?.effect}/><ProfileFrame id={user.decorations?.frame}/>
          <HoverBackground className={`moot-user-banner${user.bannerUrl ? " has-banner" : ""}`} src={user.bannerUrl} playAnimation style={url=>url ? { "--account-banner": `url("${url}")` } : undefined}/>
          <UserAvatar user={user} className="moot-user-avatar profile-full-trigger" playAnimation presence decorationLive role="button" tabIndex={0} aria-label="View your full profile" onClick={()=>{setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}}}/>
            <button
              className={`account-status-bubble${user.customStatus ? " has-status" : ""}`}
              aria-label={user.customStatus ? "Edit your status" : "Set your status"}
              onClick={() => {
                setStatusDraft(splitStatus(user.customStatus).text);
                setStatusEmoji(splitStatus(user.customStatus).emoji);
                setCustomStatusOpen(true);
                setOpen(false);
              }}
            >
              <span>{!user.customStatus&&<Pencil className="account-status-pencil" aria-hidden="true"/>}<StatusText text={user.customStatus || "What are you currently obsessed with?"}/></span>
            </button>
            {user.customStatus&&<div ref={anchorStatusToolbar} className="account-status-toolbar" role="group" aria-label="Status actions">
              <button type="button" aria-label="Edit status" title="Edit status" onClick={()=>{setStatusDraft(splitStatus(user.customStatus).text);setStatusEmoji(splitStatus(user.customStatus).emoji);setCustomStatusOpen(true);setOpen(false)}}><Pencil size={17}/></button>
              <button type="button" aria-label="Clear status" title="Clear status" onClick={async()=>{await saveProfile({customStatus:''});setStatusDraft('');setStatusEmoji('')}}><Trash2 size={17}/></button>
            </div>}
          <div className="moot-user-content">
            <h2 className="moot-user-name"><span><NameText user={user}/></span><ServerTag userId={user.id} interactive/></h2>
            <div className="moot-username mini-username-row">
              <span>{user.username}</span><ProfileBadges user={user}/>
            </div>
            {user.pronouns&&<p className="moot-pronouns">{user.pronouns}</p>}
            <ActivityCard userId={user.id} visible={canShowStatus(user)}/>

            {user.settings.aboutMe && (
              <section className="moot-about">
                <ProfileBio text={user.settings.aboutMe} onView={()=>{setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}}/>
              </section>
            )}
            <div className="moot-action-group">
              <button ref={statusTrigger} aria-haspopup="menu" aria-expanded={statusOpen} onMouseEnter={()=>{if(!accountHover.isPinned())statusHover.hover(()=>{setStatusOpen(true);setAccountFlyout(false)})}} onFocus={()=>{if(!accountHover.isPinned())statusHover.hover(()=>{setStatusOpen(true);setAccountFlyout(false)})}} onClick={()=>statusHover.pin(()=>{setStatusOpen(true);setAccountFlyout(false)})}>
                <i className={`presence-dot status-${user.status}`} />
                <span>{statusLabel}</span>
                <ArrowRight />
              </button>
              <button
                ref={accountTrigger} aria-haspopup="dialog" aria-expanded={accountFlyout}
                onMouseEnter={()=>{if(!statusHover.isPinned())accountHover.hover(()=>{setAccountFlyout(true);setStatusOpen(false)})}}
                onFocus={()=>{if(!statusHover.isPinned())accountHover.hover(()=>{setAccountFlyout(true);setStatusOpen(false)})}}
                onClick={()=>accountHover.pin(()=>{setAccountFlyout(true);setStatusOpen(false)})}
              >
                <Users />
                <span>Switch accounts</span>
                <ArrowRight />
              </button>
              <button onMouseEnter={()=>{if(!statusHover.isPinned())setStatusOpen(false);if(!accountHover.isPinned())setAccountFlyout(false)}} onClick={() => copy(user.publicId, "User ID copied")}>
                <FileText />
                <span>Copy user ID</span>
              </button>
            </div>
            <button
              className="moot-edit-profile"
              onClick={() => {
                openSettings();
                setOpen(false);
              }}
            >
              <Pencil />
              Edit profile
            </button>
          </div>
          {accountFlyout&&<div ref={accountPopup} className="account-switch-hover-menu" role="dialog" aria-label="Switch accounts" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();setAccountFlyout(false)}}}><AccountSwitcher user={user} compact onManage={()=>{setAccountFlyout(false);setManageOpen(true);setOpen(false);setStatusOpen(false)}}/></div>}
          {statusOpen&&<PresenceStatusMenu menuRef={statusPopup} saveProfile={saveProfile} onClose={()=>setStatusOpen(false)}/>}
        </div>
      )}
      {manageOpen && createPortal(
        <div
          className="manage-accounts-shade manage-accounts-layer"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setManageOpen(false);
              setAccountActionsOpen(false);
            }
          }}
        >
          <div ref={manageDialogRef} className="manage-accounts-modal" role="dialog" aria-modal="true" aria-labelledby="manage-accounts-title">
            <header>
              <h3 id="manage-accounts-title">Manage accounts</h3>
              <button type="button" aria-label="Close manage accounts" onClick={() => setManageOpen(false)}>
                <X />
              </button>
            </header>
            <AccountSwitcher user={user}/>
          </div>
        </div>
      ,document.body)}
      {customStatusOpen && createPortal(
        <div
          className="status-editor-shade status-editor-layer"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setCustomStatusOpen(false)
          }
        >
          <form
            ref={statusFormRef} className="status-editor-modal" role="dialog" aria-modal="true" aria-label="Set your status"
            onSubmit={async (e) => {
              e.preventDefault();
              await saveProfile({ customStatus: joinStatus(statusEmoji,statusDraft) });
              setStatusEmojiOpen(false);
              setCustomStatusOpen(false);
            }}
          >
            <header>
              <h2>Set your status</h2>
              <button
                type="button"
                onClick={() => {
                  setStatusEmojiOpen(false);
                  setCustomStatusOpen(false);
                }}
              >
                <X />
              </button>
            </header>
            <div className="status-profile-preview" style={{ "--status-accent": safeHex(user.settings?.accentColor, "#7168f5") }}>
              <div className="status-preview-banner" style={user.bannerUrl ? { backgroundImage: "url(" + user.bannerUrl + ")" } : undefined} />
              <UserAvatar user={user} className="status-preview-avatar" presence />
              <div className="status-preview-identity">
                <h3>{user.displayName}<ServerTag userId={user.id} /></h3>
                <ProfileBadges user={user} />
              </div>
              <span>{user.username}{user.pronouns && <> {"\u00b7"} {user.pronouns}</>}</span>
              {(statusEmoji || statusDraft) && (
                <p className="status-preview-live">
                  {statusEmoji && (
                    <span className="status-selected-emoji">
                      {statusEmojiImage ? <img src={statusEmojiImage.imageUrl} alt={":" + statusEmojiImage.name + ":"} /> : statusEmoji.startsWith(":") ? <Smile size={18} /> : statusEmoji}
                    </span>
                  )}
                  {statusDraft}
                </p>
              )}
            </div>
            <div className="status-field-heading"><label htmlFor="custom-status-text">Status</label><span className="status-count">{joinStatus(statusEmoji,statusDraft).length}/128</span></div>
            <label className="status-input">
              <button
                type="button"
                aria-label="Choose emoji"
                onClick={() => setStatusEmojiOpen((value) => !value)}
              >
                {statusEmojiImage?<img className="status-selected-image" src={statusEmojiImage.imageUrl} alt={`:${statusEmojiImage.name}:`}/>:statusEmoji&&!statusEmoji.startsWith(":")?statusEmoji:<Smile size={24}/>}
              </button>
              <input
                autoFocus
                id="custom-status-text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-ms-editor="false"
                maxLength="128"
                value={statusDraft}
                onChange={(e) => {const parts=splitStatus(e.target.value);if(parts.emoji)setStatusEmoji(parts.emoji);setStatusDraft(parts.text)}}
                placeholder="What’s happening?"
              />
            </label>
            {statusEmoji&&<button type="button" className="status-remove-emoji" onClick={()=>setStatusEmoji('')}>Remove emoji</button>}
            {statusEmojiOpen && createPortal(<div className="status-emoji-picker status-emoji-popout" style={statusPickerPosition} role="dialog" aria-label="Choose status emoji"><ServerEmojiPicker onClose={()=>setStatusEmojiOpen(false)} groups={statusEmojiGroups} emojiOnly onPick={emoji=>{setStatusEmoji(emoji);setStatusEmojiOpen(false)}}/></div>,document.body)}
            <footer className="status-editor-footer"><label className="status-clear">
              <span>Clear after</span>
              <MootedSelect aria-label="Clear status after" defaultValue="24 hours">
                <option>24 hours</option>
                <option>4 hours</option>
                <option>1 hour</option>
                <option>Never</option>
              </MootedSelect>
            </label>
            <button type="submit" className="status-update">Save</button></footer>
          </form>
        </div>
      ,document.body)}
    </div>
  );
}

function SettingsModal({ user, tab, setTab, onClose, onSave, onUser }) {
  const [saved, setSaved] = React.useState("");
  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    await onSave(values);
    setSaved("Changes saved.");
    setTimeout(() => setSaved(""), 1800);
  };
  const groups = [
    [
      "Your account",
      [
        ["profile", "Profile", UserRound],
        ["account", "Account", Shield],
        ["privacy", "Privacy", EyeOff],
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
        ["appearance", "Appearance", Sparkles],
        ["notifications", "Notifications", Activity],
        ["chat", "Chat", MessageCircle],
        ["voice", "Voice & video", Mic],
        ["streamer", "Streamer mode", RadioTower],
        ["accessibility", "Accessibility", CircleCheck],
        ["language", timeTabLabel, LANGUAGE_CHOICE?Globe2:Clock3],
        ["shortcuts", "Shortcuts", Settings],
      ],
    ],
  ];
  const labels = Object.fromEntries(
    groups.flatMap(([, items]) => items.map(([id, label]) => [id, label])),
  );
  return (
    <div className="settings-overlay">
      <aside className="settings-sidebar">
        <div className="settings-search settings-search-field">
          <Search />
          <input placeholder="Search settings…" />
        </div>
        <button className="settings-user">
          <div className="tiny-avatar">
            {user.displayName[0]}
          </div>
          <span>{user.displayName}</span>
        </button>
        {groups.map(([group, items]) => (
          <React.Fragment key={group}>
            <b>{group}</b>
            {items.map(([id, label, Icon]) => (
              <button
                className={tab === id ? "active" : ""}
                key={id}
                onClick={() => setTab(id)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </React.Fragment>
        ))}
      </aside>
      <section className="settings-content">
        <button className="settings-close" onClick={onClose}>
          <X />
        </button>
        <header className="settings-title">
          <h1>{tab === "language" ? timeTabLabel : tab === "gifts" ? "Gift Inventory" : labels[tab]}</h1>
          {tab === "profile" && <span>↗</span>}
        </header>
        {tab === "profile" && (
          <div className="profile-settings">
            <div className="profile-settings-grid">
              <form className="settings-form" onSubmit={submit}>
                <label>
                  DISPLAY NAME
                  <input name="displayName" defaultValue={user.displayName} />
                </label>
                <label>
                  PRONOUNS
                  <input
                    name="pronouns"
                    defaultValue={user.pronouns}
                    placeholder="Optional"
                  />
                </label>
                <label>
                  CUSTOM STATUS
                  <input
                    name="customStatus"
                    defaultValue={user.customStatus}
                    placeholder="What are you up to?"
                  />
                </label>
                <ServerTagPicker/>
                <button>Save changes</button>
                {saved && <span>{saved}</span>}
              </form>
              <div>
                <b>Profile preview</b>
                <div className="settings-profile-preview">
                  <div />
                  <i>{user.displayName[0]}</i>
                  <h2>{user.displayName}</h2>
                  <span>
                    {user.username}
                    {user.pronouns && <> · {user.pronouns}</>}
                  </span>
                  <ProfileStatusBubble user={user} text={user.customStatus}/>
                  <b>Mooted member since</b>
                  <small>
                    {localDate(user.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </small>
                </div>
              </div>
            </div>
          </div>
        )}
        {tab === "account" && (
          <div className="account-card">
            <div className="settings-banner" />
            <div className="settings-avatar">{user.displayName[0]}</div>
            <h2>{user.displayName}</h2>
            <span>@{user.username}</span>
            <dl>
              <div>
                <dt>EMAIL</dt>
                <dd data-private="">{user.email}</dd>
              </div>
              <div>
                <dt>USERNAME</dt>
                <dd>{user.username}</dd>
              </div>
            </dl>
          </div>
        )}
        {THEMES_ENABLED && tab === "appearance" && (
          <>
            <p>Choose how Mooted looks on this device.</p>
            <div className="theme-grid">
              <button
                className={user.theme === "dark" ? "active" : ""}
                onClick={() => onSave({ theme: "dark" })}
              >
                <i className="theme-preview dark" />
                Dark
              </button>
              <button
                className={user.theme === "midnight" ? "active" : ""}
                onClick={() => onSave({ theme: "midnight" })}
              >
                <i className="theme-preview midnight" />
                Midnight
              </button>
              <button
                className={user.theme === "light" ? "active" : ""}
                onClick={() => onSave({ theme: "light" })}
              >
                <i className="theme-preview light" />
                Light
              </button>
            </div>
          </>
        )}
        {!["profile", "account", "appearance"].includes(tab) && (
          <SettingsNotice
            title={labels[tab]}
            text={`${labels[tab]} preferences are saved for your Mooted account. These controls are ready for the corresponding app features.`}
          />
        )}
      </section>
    </div>
  );
}
const SettingsNotice = () => null;

const PrivacySwitch = ({title, description, checked, disabled = false, onChange}) => (
  <label className="privacy-switch-row">
    <span><b>{title}</b><small>{description}</small></span>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)}/>
  </label>
);
function ToggleRow({ title, description, value, onChange }) {
  return (
    <label className="toggle-row">
      <span>
        <b>{title}</b>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i />
    </label>
  );
}

function StaffCommunityUpdates() {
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

function StaffDiscoveryApplications() {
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

function AppearanceSlider({label, values, value, defaultValue, unit = "px", onPreview, onCommit, onReset}) {
  const pending = React.useRef(null);
  const id = React.useId();
  const index = values.reduce((closest, stop, i) =>
    Math.abs(stop - value) < Math.abs(values[closest] - value) ? i : closest, 0);
  const commit = () => {
    if (pending.current === null) return;
    const next = pending.current;
    pending.current = null;
    onCommit(next);
  };
  return (
    <div className="appearance-slider" style={{"--slider-progress": index / (values.length - 1) * 100 + "%"}}>
      <div className="appearance-slider-heading">
        <label htmlFor={id}><b>{label}</b></label>
        {value !== defaultValue && <button type="button" aria-label={`Reset ${label.toLowerCase()} to default`} title="Reset to default" onClick={onReset}><RotateCcw size={14} aria-hidden="true"/></button>}
      </div>
        <div className="appearance-slider-control">
          <div className="appearance-slider-track" aria-hidden="true"><span className="appearance-slider-fill"/></div>
          <input id={id} type="range" min={0} max={values.length - 1} step={1} value={index}
        aria-valuetext={value + (unit === "%" ? " percent" : " pixels")}
        onChange={event => {
          const next = values[event.currentTarget.valueAsNumber];
          pending.current = next;
          onPreview(next);
        }}
        onPointerUp={commit} onPointerCancel={commit}
        onKeyUp={commit} onBlur={commit}
          />
        </div>
      <div className="appearance-slider-ticks" aria-hidden="true">
          {values.map((tick, i) => <span key={tick} data-selected={i === index}>
            {(i === index || i === 0 || i === values.length - 1) && <small>{i === index ? value : tick}{unit}</small>}
          </span>)}
      </div>
    </div>
  );
}

function FullSettingsModal({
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
    return()=>{window.removeEventListener('popstate',back);mobileHistory.current.marker=null;const state=history.state;if(state?.mootedMobileSettings===marker)history.go(state.mootedSettingsPage?-2:-1)};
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
        tab==="profile"&&dirty&&!profileCrop&&!(mobile&&mobileSettingsMenu)&&(
          <footer className="profile-save-dock">
            <SaveBar className="profile-unsaved-bar" error={profileSaveError} busy={profileSaving} onUndo={resetDraft} onSave={saveProfile}/>
          </footer>
        )
      }>
        <header className="settings-title"><button className="mobile-settings-back" onClick={backToMobileMenu} aria-label="Back to settings"><ArrowLeft/></button>
          {tab==='standing'&&<button type="button" aria-label="Back to Account" onClick={()=>setTab("account")}><ArrowLeft/></button>}<h1>{tab==='standing'?'Account / Account Standing':PROFILE_DECORATIONS_ENABLED&&tab==='profile'&&profileSection==='profile-decorations'?'Profile / Decorations':tab === "language" ? timeTabLabel : labels[tab]}</h1>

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
                <PrivacySwitch title="Everyone" description="Anyone who finds you can send a request. Turn this off to pick groups below." checked={requestsFromEveryone} onChange={value => updateSetting({friendRequests: value ? "everyone" : "friends of friends and community members"})}/>
                <PrivacySwitch title="Friends of friends" description="People who share at least one friend with you." checked={requestsFromEveryone || requestsFromMutuals} disabled={requestsFromEveryone} onChange={value => setFriendRequestGroups(value, requestsFromCommunity)}/>
                <PrivacySwitch title="Community members" description="People who share a community with you." checked={requestsFromEveryone || requestsFromCommunity} disabled={requestsFromEveryone} onChange={value => setFriendRequestGroups(requestsFromMutuals, value)}/>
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
const SettingSelect = ({ label, value, onChange, options, description }) => (
  <label className="setting-select">
    <span>
      <b>{label}</b>
      {description && <small>{description}</small>}
    </span>
    <MootedSelect value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </MootedSelect>
  </label>
);
const SettingSection = ({ title, text }) => (
  <div className="setting-section">
    <h2>{title}</h2>
    {text && <p>{text}</p>}
  </div>
);
// Records the key (or mouse side button) used for push to talk.
const pushToTalkLabel = (code) => code === "Mouse4" ? "Mouse button 4" : code === "Mouse5" ? "Mouse button 5" : code === "Backquote" ? "` (backquote)" : code === "Space" ? "Space" : String(code || "").replace(/^Key/, "").replace(/^Digit/, "").replace(/^Numpad/, "Numpad ").replace(/(Left|Right)$/, " ($1)");
function PushToTalkKeySetting({ value, onChange }) {
  const [recording, setRecording] = React.useState(false);
  React.useEffect(() => {
    if (!recording) return;
    const key = (event) => { event.preventDefault(); event.stopPropagation(); if (event.code !== "Escape") onChange(event.code); setRecording(false); };
    const mouse = (event) => { if (event.button === 3 || event.button === 4) { event.preventDefault(); onChange(event.button === 3 ? "Mouse4" : "Mouse5"); setRecording(false); } };
    window.addEventListener("keydown", key, true);
    window.addEventListener("mousedown", mouse, true);
    return () => { window.removeEventListener("keydown", key, true); window.removeEventListener("mousedown", mouse, true); };
  }, [recording, onChange]);
  return (
    <div className="setting-action setting-push-to-talk-key">
      <span>
        <b>Push to talk key</b>
        <small>{recording ? "Press a key or a mouse side button… (Esc to cancel)" : `Hold ${pushToTalkLabel(value)} to talk. Works while the Mooted window is focused.`}</small>
      </span>
      <button type="button" className={recording ? "recording" : ""} onClick={() => setRecording((current) => !current)}>
        {recording ? "Listening…" : pushToTalkLabel(value)}
      </button>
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
const SettingsSection = ({ id, title, children }) => (
  <section className="settings-page-section" id={`settings-${id}`}>
    <header>
      <h2>{title}</h2>

    </header>
    {children}
  </section>
);
const SettingAction = ({ title, text, action, danger, onClick }) => (
  <div
    className={`setting-action setting-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
  >
    <span>
      <b>{title}</b>
      <small>{text}</small>
    </span>
    <button
      className={danger ? "danger" : ""}
      onClick={
        onClick ||
        (() =>
          window.dispatchEvent(
            new CustomEvent("mooted-setting-action", {
              detail: { action, title },
            }),
          ))
      }
    >
      {action}
    </button>
  </div>
);

function AuthPage({ mode, invite = null }) {
  const pendingGift=sessionStorage.getItem('mooted:pending-gift');
  const developerNext=new URLSearchParams(location.search).get('next');
  const installNext=developerNext?.startsWith('/channels/@me?')&&pendingBotInstall(new URLSearchParams(developerNext.split('?')[1]));
  const destination=invite?'/channels/@me':pendingGift&&/^(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(pendingGift)?'/gift/'+pendingGift:developerNext&&(/^\/(?:developers|support|bugs)(?:[/?]|$)/.test(developerNext)||/^\/template\/[\w-]+$/.test(developerNext))?developerNext:installNext?developerNext:'/channels/@me';
  const addingAccount=new URLSearchParams(location.search).get('addAccount')==='1';
  const register = mode === "register";
  const [recoveryOpen,setRecoveryOpen]=React.useState(false);
  const [verification,setVerification]=React.useState(null);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = React.useState(false);
  // Invite page: a signed-in visitor (already, or just now) gets the invite card with a Join button
  // instead of being sent into the app, so opening an invite link never joins by itself.
  const [checkingSession,setCheckingSession]=React.useState(Boolean(invite));
  const [inviteSignedIn,setInviteSignedIn]=React.useState(false);
  const finish=()=>{if(invite){setVerification(null);setRequiresTwoFactor(false);setInviteSignedIn(true);setCheckingSession(false);return}goTo(destination)};
  const inviteInvalid=Boolean(invite?.preview?.error);
  React.useEffect(() => {
    if(register)fetch('/api/register/verification').then(async response=>{if(response.status===200)setVerification(await response.json())}).catch(()=>{});
    fetch("/api/me")
      .then((r) => {
        if (r.ok&&!addingAccount) finish();
        else setCheckingSession(false);
      })
      .catch(() => setCheckingSession(false));
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if ("birthday" in values && !values.birthday) return setMessage("Choose your full date of birth.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/${register ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => {
        throw new Error('The login service is unavailable. Please try again shortly.');
      });
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if(data.requiresEmailVerification){setVerification(data);return}
      if (data.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        return;
      }
      if (!data.user) throw new Error('The login service returned an incomplete response. Please try again.');
      notifyAccountChange();
      finish();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };
  if(verification){const step=<EmailVerification verification={verification} onVerified={()=>{notifyAccountChange();finish()}} onRestart={()=>{setVerification(null);setMessage('')}}/>;return invite?<div className="invite-auth-verification" style={inviteBannerStyle(invite.preview)}>{step}</div>:step}
  return (
    <main className={`auth-page ${register ? "register-page" : ""}${invite ? " invite-auth-page" : ""}`} style={invite ? inviteBannerStyle(invite.preview) : undefined}>
      <AuthBackdrop/>
      <SiteLink className="auth-brand" href="/">
        <img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></SiteLink>
      <section className="auth-card">
        {requiresTwoFactor ? <><h1>Two-factor authentication</h1><p>Enter the 6-digit code from your authenticator app, or one of your backup codes.</p></> : invite ? <InviteHeader preview={invite.preview}/> : <>
        <div className="auth-logo">
          <Logo large />
        </div>
        <h1>{register ? authCopy["create_your_account"] : addingAccount ? authCopy["add_an_account"] : authCopy["welcome_back"]}</h1>
        <p>
          {register
            ? authCopy["a_quieter_place_to_talk_is_just"]
            : authCopy["we_re_so_glad_to_see_you"]}
        </p>
        </>}
        {invite && inviteSignedIn ? <InviteAccept code={invite.code} preview={invite.preview} Link={SiteLink} onJoined={()=>goTo("/channels/@me")}/> : invite && (checkingSession || inviteInvalid) ? (inviteInvalid && !checkingSession ? <SiteLink className="auth-submit invite-auth-continue" href="/login">Continue to Mooted</SiteLink> : null) : <>
        <form onSubmit={submit}>
          <div className="auth-fields" hidden={requiresTwoFactor}>
          <AuthField
            label={register ? authCopy["email"] : "Email or username"}
            type={register ? "email" : "text"}
            name="email"
            placeholder={register ? authCopy.you_example_com : "you@example.com or username"}
            icon={Mail}
            autoComplete={register ? "email" : "username"}
          />
          {register && (
            <>
              <AuthField
                label="Display name"
                name="displayName"
                placeholder={authCopy.how_people_will_see_you}
                icon={UserRound}
                autoComplete="name"
              />
              <AuthField
                label="Username"
                name="username"
                placeholder={authCopy.your_unique_username}
                icon={Hash}
                autoComplete="username"
              />
            </>
          )}
          <div className="auth-password">
          <AuthField
            label={authCopy["password"]}
            type="password"
            name="password"
            placeholder={
              register ? authCopy["at_least_8_characters"] : authCopy["enter_your_password"]
            }
            icon={LockKeyhole}
            autoComplete={register ? "new-password" : "current-password"}
          />
          {!register && (
            <a
              className="forgot"
              href="/forgot-password"
              onClick={event=>{event.preventDefault();if(invite)rememberPendingInvite(invite.code);goTo("/forgot-password")}}
            >{authCopy.forgot_your_password}</a>
          )}
          </div>
          {register && (
            <BirthDate/>
          )}
          </div>
          {!register && requiresTwoFactor && (
            <AuthField
              label="Authentication or backup code"
              name="totpCode"
              placeholder="000000 or xxxxx-xxxxx"
              icon={ShieldCheck}
              autoComplete="one-time-code"
              autoFocus
              maxLength="12"
            />
          )}
          {register && (
            <label className="auth-check">
              <input type="checkbox" required />
              <span>{authCopy.i_agree_to_mooted_s}<SiteLink href="/terms">{authCopy.terms}</SiteLink>{authCopy.and_acknowledge_the}{" "}
                <SiteLink href="/privacy">{authCopy.privacy_policy}</SiteLink>{authCopy.text}</span>
            </label>
          )}
          {message && (
            <div className="auth-message auth-error" role="alert">
              <X /> {message}
            </div>
          )}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy
              ? authCopy["please_wait"]
              : register
                ? authCopy["create_account"]
                : requiresTwoFactor
                  ? authCopy["verify_and_log_in"]
                  : authCopy["log_in"]}
          </button>
          {requiresTwoFactor && <button type="button" className="auth-back" onClick={()=>{setRequiresTwoFactor(false);setMessage("")}}>Back</button>}
        </form>
        {!register && !requiresTwoFactor && <PasskeySignIn disabled={busy} onError={setMessage} onSignedIn={()=>{notifyAccountChange();finish()}}/>}
        {!requiresTwoFactor && <div className="auth-switch">
          {register ? authCopy["already_have_an_account"] : authCopy["need_an_account"]}{" "}
          {invite ? <button type="button" className="invite-auth-switch" onClick={invite.switchMode}>{register ? authCopy["log_in"] : authCopy["register"]}</button> : <SiteLink href={register ? "/login" : "/register"}>
            {register ? authCopy["log_in"] : authCopy["register"]}
          </SiteLink>}
        </div>}
        </>}
      </section>
      {recoveryOpen&&<AccountVerificationDialog flow="recovery" onClose={()=>setRecoveryOpen(false)}/>}
      <div className="auth-corner">
        <SiteLink href="/terms">{authCopy.terms}</SiteLink>
        <SiteLink href="/privacy">{authCopy.privacy}</SiteLink>
        <a href="/help" target="_blank" rel="noopener noreferrer">{authCopy.help}</a>
      </div>
    </main>
  );
}

function CommunityTemplatePage({ code, withApp = true, onClose }) {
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

const isPage=(route,base)=>route===base||route.startsWith(base+'/');
function Router() {
  React.useEffect(()=>watchAccountChanges(),[]);

  const [route, setRoute] = React.useState(
    window.location.pathname.replace(/\/$/, ""),
  );
  const [templatePopup, setTemplatePopup] = React.useState("");
  React.useLayoutEffect(()=>{if(route!=='/developers/authorize')return;const target=botInstallChatUrl(location.href,location.origin);history.replaceState(history.state,'',target);setRoute('/channels/@me')},[route]);
  React.useLayoutEffect(() => {
    if (route !== "/company") return;
    window.history.replaceState(window.history.state, "", "/about" + location.search + location.hash);
    setRoute("/about");
  }, [route]);
  React.useLayoutEffect(()=>{if(/^\/developers\/docs\/?$/.test(route))location.replace('/docs/'+location.search+location.hash)},[route]);
  // Retired website pages land on the home page (the server redirects them too).
  React.useLayoutEffect(()=>{if(route==='/moderator'){history.replaceState(null,'','/moderators'+location.search+location.hash);setRoute('/moderators')}},[route]);
  React.useLayoutEffect(()=>{if(/^\/(?:roadmap|changelog|blog|press|partners)$/.test(route)){history.replaceState(null,'','/');setRoute('')}},[route]);
  React.useEffect(() => {
    // A phone's Back inside Mooted (src/mobile-history.js) stays in the open app. Changing the route here would restart it all.
    const inApp = (path) => /^\/channels(?:\/|$)/.test(path);
    const onRoute = (event) => { const next = window.location.pathname.replace(/\/$/, ""); setRoute(current => event.isTrusted && event.state?.mootedMobile && inApp(next) && inApp(current) ? current : next); };
    window.addEventListener("popstate", onRoute);
    return () => window.removeEventListener("popstate", onRoute);
  }, []);
  React.useEffect(() => {
    const open = (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      let url;
      try {
        url = new URL(anchor.href, location.href);
      } catch {
        return;
      }
      const themeMatch=THEMES_ENABLED&&url.origin===location.origin&&url.pathname.match(/^\/theme\/([a-f0-9]{12})$/);
      if(themeMatch&&document.querySelector('.mooted-app')){event.preventDefault();fetch('/api/themes/shared/'+themeMatch[1]).then(r=>r.ok?r.json():null).then(d=>{if(d?.theme)window.dispatchEvent(new CustomEvent('mooted-open-colour-editor',{detail:{value:{...d.theme,id:'custom-'+clientId()}}}))}).catch(()=>{});return}
      const match =
        url.origin === location.origin &&
        url.pathname.match(/^\/template\/([A-Za-z0-9_-]+)$/);
      if (!match) return;
      event.preventDefault();
      setTemplatePopup(match[1]);
    };
    document.addEventListener("click", open, true);
    return () => document.removeEventListener("click", open, true);
  }, []);
  React.useEffect(() => {
    const data = pageData[route];
    let current = true;
    const titled = isPage(route,"/support") ? supportTitle : isPage(route,"/bugs") ? bugsTitle : isPage(route,"/safety") ? safetyTitle : null;
    titled?.(route).then(title => { if (current) document.title = title; }, () => {});
    document.title = isPage(route,"/support") ? "Support | Mooted" : isPage(route,"/bugs") ? "Bug Reports | Mooted" : route === "/moderators" ? "Verified Moderators | Mooted" : isPage(route,"/safety") ? "Safety Library | Mooted" : route === "/status" ? "Service Status | Mooted" : route === "/webhooks" ? "Webhook Sender | Mooted" : route.startsWith("/mootedstaff/") ? "Staff Dashboard | Mooted" : route.startsWith("/developers") ? "Developer Portal | Mooted" : route.startsWith("/channels")
      ? "Mooted | My Friends"
      : route === "/login"
        ? "Log In | Mooted"
        : route === "/register"
          ? "Create an Account | Mooted"
          : route === "/forgot-password" || route === "/reset-password"
            ? "Reset Password | Mooted"
          : route === "/terms"
            ? "Terms of Service | Mooted"
            : route === "/privacy"
              ? "Privacy Policy | Mooted"
              : data
                ? (/\bMooted\s*$/i.test(data.title) ? data.title : `${data.title} | Mooted`)
                : "Mooted | Messaging, voice and communities";
    return () => { current = false; };
  }, [route]);
  const content = pageData[route];
  const templateMatch = route.match(/^\/template\/([A-Za-z0-9_-]+)$/);
  return (
    <div className="route-shell" key={route}>
      <BadgeWindow/>
      { route==="/moderators"?<ModeratorsPage Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/support")?<SupportPage path={route} Link={SiteLink} go={goTo} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/bugs")?<BugsPage path={route} Link={SiteLink} go={goTo} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/safety")?<SafetyLibrary path={route} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : route==="/status"?<StatusPage Link={SiteLink}/> : route==="/download"?<DownloadPage Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : route==="/webhooks"?<WebhookSender Link={SiteLink}/> : /^\/mootedstaff\/dashboard\/[^/]+$/.test(route) ? <StaffDashboard accountId={route.split('/').at(-1)} Avatar={UserAvatar} renderPanel={(tab,staff)=>({discovery:<StaffDiscoveryApplications/>,bots:<StaffBotVerifications/>,updates:<StaffCommunityUpdates/>,status:<StaffStatusPanel/>,desktop:<StaffDesktopReleases/>,gifts:<GiftInventory user={{...staff,badges:[...(staff.badges||[]),'staff']}} onUser={()=>{}} staffPage/>})[tab]}/> : THEMES_ENABLED && /^\/theme\/[a-f0-9]{12}$/.test(route) ? <SharedThemePage code={route.split("/").at(-1)}/> : /^\/developers(?:\/|$)/.test(route) ? <DeveloperPortal path={route} onNavigate={goTo}/> : /^\/gift\/(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(route) ? <GiftClaimPage code={route.split("/").at(-1)}/> : route.startsWith("/channels") ? (
        <MootedApp />
      ) : templateMatch ? (
        <CommunityTemplatePage code={templateMatch[1]} />
      ) : /^\/invite\/[A-Za-z0-9_-]{1,100}$/.test(route) ? (
        <InvitePage code={route.split("/").at(-1)} Auth={AuthPage} />
      ) : route === "/login" ? (
        <AuthPage mode="login" />
      ) : route === "/register" ? (
        <AuthPage mode="register" />
      ) : route === "/forgot-password" ? (
        <PasswordRecoveryPage mode="request" />
      ) : route === "/reset-password" ? (
        <PasswordRecoveryPage mode="reset" />
      ) : route === "/terms" ? (
        <LegalPage type="terms" />
      ) : route === "/privacy" ? (
        <LegalPage type="privacy" />
      ) : route === "/guidelines" || route === "/security" || route === "/getting-started" ? (
        <LegalPage type={route.slice(1)} />
      ) : route === "/about" ? (
        <CompanyPage data={content} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>
      ) : route === "/donate" ? (
        <DonationsPage data={content} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>
      ) : route === "/help" ? (
        <HelpPage data={content} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>
      ) : content ? (
        <ContentPage data={content} path={route} />
      ) : (
        <App />
      )}
      {templatePopup && (
        <CommunityTemplatePage
          code={templatePopup}
          withApp={false}
          onClose={() => setTemplatePopup("")}
        />
      )}
    </div>
  );
}
// Opened from anywhere with the mooted-report-target event.
function ReportTargetDialog(){
  const [target,setTarget]=React.useState(null);
  React.useEffect(()=>{const open=event=>setTarget(event.detail);window.addEventListener('mooted-report-target',open);return()=>window.removeEventListener('mooted-report-target',open)},[]);
  if(!target)return null;
  const {reportedUserId,directMessageId,themeId,profilePostId,eventId,targetName,targetContent,targetAvatar,targetDate}=target;
  return <ReportDialog kind={directMessageId?'message':themeId?'theme':profilePostId?'post':eventId?'event':'profile'} privateChat={Boolean(directMessageId)} target={{reportedUserId,directMessageId,themeId,profilePostId,eventId}} person={reportedUserId?{id:reportedUserId,name:targetName}:null} name={targetName} content={targetContent} avatar={targetAvatar} date={targetDate} onClose={()=>setTarget(null)}/>;
}
function CommunityReportDialog(){
  const [community,setCommunity]=React.useState(null);
  React.useEffect(()=>{const open=event=>setCommunity(event.detail);window.addEventListener('mooted-report-community',open);return()=>window.removeEventListener('mooted-report-community',open)},[]);
  return community&&<ReportDialog kind="server" target={{communityId:community.id}} name={community.name} content={community.description} avatar={community.iconUrl} onClose={()=>setCommunity(null)}/>;
}
const appRoot=import.meta.hot?.data.appRoot||createRoot(document.getElementById("root"));
if(import.meta.hot)import.meta.hot.data.appRoot=appRoot;
installTranslationGuard();
appRoot.render(<AppBoundary><Router/><CommunityReportDialog/><ReportTargetDialog/></AppBoundary>);

// The web fonts download alongside the app instead of holding up the first screen.
{const fonts=document.getElementById('web-fonts');if(fonts)fonts.rel='stylesheet'}
if(import.meta.env.PROD&&'serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));}
