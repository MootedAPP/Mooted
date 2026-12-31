// A text channel: its messages, composer, search and member list.
import React from 'react';
import {createPortal} from 'react-dom';
import {Slash, AtSign, ChevronDown, Hash, X, Users, MessageCircle, Search, Eye, Plus, MoreHorizontal, Crown, Pin, Forward, Clock3} from 'lucide-react';
import {CommunityMembersPage} from '../lazy-parts.jsx';
import {formatNumber} from '../numbers.js';
import {matchCommandDraft} from '../command-structure.js';
import {appendAttachment, attachmentItems, AttachmentDrafts, useAttachmentCleanup} from '../message-attachments.jsx';
import {windowInFront} from '../window-in-front.js';
import {useServerSearch, ServerSearchBox, ServerSearchResults} from '../server-search.jsx';
import {setPendingJump, takePendingJump, flashMessage} from '../message-jump.js';
import {useQuickReply} from '../quick-reply.js';
import {prepareOutgoing} from '../chat-prefs.js';
import {MobileAppSheet, useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {blurComposerKeyboard, closeKeyboardBeforePicker} from '../mobile-picker-handoff.js';
import {useChannelDraft, useDraft, useDraftReply} from '../channel-draft.js';
import {EmojiText} from '../emoji-text.jsx';
import {localDate} from '../local-date.js';
import {clientId} from '../client-id.js';
import {MobileChannelSearch} from '../mobile-channel-search.jsx';
import {canShowStatus} from '../status-value.js';
import {StatusText} from '../status-text.jsx';
import {ChannelNotificationBell, ChannelFavouriteStar} from '../channel-header-actions.jsx';
import {CreatePollDialog, PollMenuIcon} from '../poll.jsx';
import {ChannelIcon} from '../channel-icon.jsx';
import {useBlockedUsers, BlockedMessages} from '../blocked-messages.jsx';
import {useChannelNames} from '../channel-names.js';
import {NameText} from '../name-style.jsx';
import {ActivityLine} from '../rich-presence.jsx';
import {channelReadKey} from '../channel-reads.js';
import {canMarkDmRead as isLooking} from '../dm-read-state.js';
import {focusForReply} from '../message-touch.js';
import {memberRoleColour, roleColourStyle} from '../role-colour.js';
import {insertIntoCommand} from '../command-fields.jsx';
import {RoleMark} from '../role-icon.jsx';
import {usePinPopoutPresence} from '../pin-message.jsx';
import {PinnedMessageCard, PinsEmpty} from '../pinned-messages.jsx';
import {editLastMessage, substituteLastMessage} from '../edit-last-message.js';
import {ServerTag} from '../server-tags.jsx';
import {BotTag} from '../bot-verification.jsx';
import {MemberContextMenu} from '../member-context-menu.jsx';
import {TimeoutIcon, TimeoutNotice, isTimedOut} from '../timeout-member.jsx';
import {CHAT_MEDIA_ACCEPT, chatMediaError} from '../chat-media.js';
import {CommunityComposerInput, DraftScope, insertIntoComposer, rememberApplicationCommand} from '../community-composer-input.jsx';
import {channelUiPermissions, canManageChatMessages} from '../channel-ui-permissions.js';
import {ComposerStickerIcon} from '../sticker-ui.jsx';
import {ComposerGifIcon, ComposerEmojiIcon, ComposerImageIcon} from '../composer-controls.jsx';
import {useSheetDrag} from '../use-sheet-drag.js';
import {TimestampButton, TimestampMenuItem} from '../timestamp-editor.jsx';
import {VoiceMessageMenuItem, VoiceMessageRecorder, uploadVoiceMessage, useVoiceMessageShortcut} from '../voice-message.jsx';
import {attachmentLabel} from '../voice-message-format.js';
import {ComposerLengthCounter, messageLengthToast} from '../plus-ui.jsx';
import {messageLimitFor} from '../plus-perks.js';
import {useLiveEffect} from '../live-updates.js';
import {groupCommunityMembers} from '../member-groups.js';
import {MemberRows, GrowingGroups} from '../member-rows.jsx';
import {EphemeralMessage, useEphemeralMessages, withEphemeral} from '../bot-interactions.jsx';
import {knownGifHost} from '../gif-message.js';
import {acknowledgedMessage} from '../chat-loading.js';
import OwnerCrown from '../owner-crown.jsx';
import MessageMarkdown from '../message-markdown.jsx';
import {prefersReducedMotion} from '../motion-preference.js';
import {Nameplate, nameplateClass} from '../decorations.jsx';
import {RulesChannelIcon, formatSlowmodeDuration} from './common.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {ImageLightbox} from './images.jsx';
import {replaceEmojiShortcodes, encodeCustomEmojiShortcodes} from './emoji.js';
import {ServerEmojiPicker} from './emoji-picker.jsx';
import {CommunityMessage} from './community-message.jsx';
import {CommunityMemberProfile} from './member-profile.jsx';
import {resolveCommunityProfile} from '../community-profile.js';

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

export function CommunityView({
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
  const pickerRequest = React.useRef(0);
  const toggleComposerPicker = (tab) => {
    if (emojiPicker === tab) {
      pickerRequest.current++;
      setEmojiPicker(false);
      return;
    }
    const request = ++pickerRequest.current;
    setComposerMenu(false);
    closeKeyboardBeforePicker(() => {
      if (pickerRequest.current === request) setEmojiPicker(tab);
    });
  };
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
    window.addEventListener('focus',back);document.addEventListener('visibilitychange',back);window.addEventListener('mooted-mobile-view-change',back);
    return()=>{window.removeEventListener('focus',back);document.removeEventListener('visibilitychange',back);window.removeEventListener('mooted-mobile-view-change',back)};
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
        // Do not mark a channel read on first load while it is hidden behind the phone's channel list.
        // It is marked read by the view-change listener once the chat comes to the front.
        if (latest && isLooking(document, true)) {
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
          ".community-composer,.server-composer-menu,.server-composer-emoji,.emoji-favourite-menu,.mobile-picker-dock",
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
        !event.target.closest('.community-pins-panel,.mobile-app-sheet-pins,.pin-confirm-layer,[title="Pinned messages"]')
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
  const mobileProfileOpen = () => window.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches;
  const openFullProfile = (member) => window.dispatchEvent(new CustomEvent('mooted-open-full-profile', {detail: resolveCommunityProfile(detail, {...member, self: String(member.id) === String(user.id)})}));
  const openMember = (event, member) => {
    if (mobileProfileOpen()) { openFullProfile(member); return; }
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
  useQuickReply({messages,replyingTo,elementId:message=>'message-'+message.id,skip:message=>blockedUsers.has(String(message.userId)),ready:()=>Boolean(composerRef.current),onClear:()=>setReplyingTo(null),onReply:message=>{setReplyingTo(message);setReplyPing(String(message.userId)!==String(user.id));composerRef.current?.focus({preventScroll:true})}});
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
            <span className="community-channel-header-name">{channel?.name || "general"}</span>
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
          <MobileAppSheet title="Pinned messages" kind="pins" header={false} onClose={()=>setPinnedOpen(false)}><div className="community-pins-panel pin-popout-fade" data-closing={pinnedOpen?undefined:true} inert={!pinnedOpen} role="dialog" aria-label="Pinned messages">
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
          </div></MobileAppSheet>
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
                      focusForReply(document.querySelector(".community-composer-rich")),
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
                      focusForReply(document.querySelector(".community-composer-rich")),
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
              onPointerDown={blurComposerKeyboard}
              onClick={() => toggleComposerPicker("gifs")}
            ><ComposerGifIcon/></button>
            <button
              type="button"
              className={`composer-gif-button composer-sticker-button${emojiPicker === "stickers" ? " composer-picker-active" : ""}`}
              aria-pressed={emojiPicker === "stickers"}
              aria-label="Stickers" data-composer-tooltip="Stickers"
              onPointerDown={blurComposerKeyboard}
              onClick={() => toggleComposerPicker("stickers")}
            ><ComposerStickerIcon/></button>
            <button
              type="button"
              aria-label="Emoji" data-composer-tooltip="Emoji"
              className={`composer-emoji-button${emojiPicker === "emoji" ? " composer-picker-active" : ""}`}
              aria-pressed={emojiPicker === "emoji"}
              onPointerDown={blurComposerKeyboard}
              onClick={() => toggleComposerPicker("emoji")}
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
      {memberContext&&<MemberContextMenu key={memberContext.member.id} context={memberContext} detail={{...detail,permissions:communityDetail.permissions}} user={user} onClose={()=>setMemberContext(null)} onProfile={()=>{if(mobileProfileOpen())openFullProfile(memberContext.member);else setMemberProfile({member:memberContext.member,left:Math.max(12,memberContext.left-312),top:Math.max(12,memberContext.top-70)})}} onMention={()=>{setDraft(value=>value+(value&&!value.endsWith(' ')?' ':'')+'<@'+(memberContext.member.publicId||memberContext.member.id)+'> ');requestAnimationFrame(()=>composerRef.current?.focus())}}/>}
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
