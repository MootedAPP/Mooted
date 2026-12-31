import {formatNumber} from './numbers.js';
import {GroupMemberRemoveDialog} from './group-member-remove-dialog.jsx';
import {useDmCommands} from './use-dm-commands.jsx';
import {appendAttachment,attachmentItems,AttachmentDrafts,useAttachmentCleanup,ExtraMessageAttachments} from './message-attachments.jsx';
import {PinChatNotice,PinMessageDialog,usePinPopoutPresence} from './pin-message.jsx';
import {setPendingJump,takePendingJump} from './message-jump.js';
import {useQuickReply} from './quick-reply.js';
import {windowInFront} from './window-in-front.js';
import {useServerSearch,ServerSearchBox,ServerSearchResults} from './server-search.jsx';
import './dm-leave-menu.css';
import {createRefreshQueue} from './chat-loading.js';
import {safeHex} from './safe-colour.js';
import {DmCallPanel,DmCallMessage} from './dm-calls.jsx';
import {dmPreview,shortAge} from './dm-preview.js';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import {blurComposerKeyboard,closeKeyboardBeforePicker} from './mobile-picker-handoff.js';
import {DeletedProfile} from './deleted-profile.jsx';
import {Twemoji} from './twemoji.jsx';
import {canMarkDmRead} from './dm-read-state.js';
import {focusForReply} from './message-touch.js';
import {dmAtBottom} from './dm-scroll-follow.js';
import './composer-stack.css';
import {clientId} from './client-id.js';
import {ReplyPreviewText} from './reply-preview.jsx';
import {EmojiText,useReactionEmojis} from './emoji-text.jsx';
import {deviceChats,reconcileChatMessages,fetchDeviceChat} from './device-chat-cache.js';
import {keepEmojisPrivate} from './custom-emoji-lookup.js';
import {revealedAround,saveEdit,searchPrivateChat,sendPrivately,useOpenedMessages,usePrivateCare,usePrivateChat} from './private-chats.js';
import {PrivateChatBar,PrivateChatButton,PrivateFiles} from './private-chat-ui.jsx';
import {PRIVATE_PLACEHOLDER} from './private-chat-format.js';
import {stableMessage} from './stable-message.jsx';
import {DmProfileDetails} from './dm-profile-details.jsx';
import {ProfileLimitedNotice} from './profile-limited-notice.jsx';
import {DmProfilePanel,ProfilePanelIcon,useDmProfilePanel} from './dm-profile-panel.jsx';
import {localDate} from './local-date.js';
import {formatMessageTime} from './message-time.js';
import {formatDateTime, formatTime} from './date-format.js';
import {MessageEditor} from './message-editor.jsx';
import {SidebarScroll} from './sidebar-scroll.jsx';
import {useDmFolders} from './dm-folders.jsx';
import {useEditableMessage,wantsEditLastMessage,editLastMessage,substituteLastMessage} from './edit-last-message.js';
import {saveMessageEdit} from './message-edit.js';
import {openProfileEditorFromSheet} from './mobile-sheet-dismiss.js';
import {canShowStatus} from './status-value.js';
import {ProfileStatusBubble} from './profile-status-bubble.jsx';
import {StatusText} from './status-text.jsx';
import {ActivityLine,ActivityCard} from './rich-presence.jsx';
import {CHAT_MEDIA_ACCEPT,chatMediaError} from './chat-media.js';
import {ChatMedia} from './chat-video.jsx';
import {AvatarImage,HoverBackground} from './animated-media.jsx';
import {ReactionSheet,useInstantReactions} from './reactions.jsx';
import {insertIntoCommand} from './command-fields.jsx';
import {ProfileBlock} from './profile-block.jsx';
import {confirmDeletion} from './channel-delete-confirm.jsx';
import {messageDoubleClicked,prepareOutgoing,useChatPref} from './chat-prefs.js';
import {useBlockedUsers,BlockedMessages,BlockedDmComposer} from './blocked-messages.jsx';
import {DmDeliveryNotice} from './dm-delivery-notice.jsx';
import {DmIntroActions} from './dm-intro-actions.jsx';
import {DmTyping,useGroupMemberTyping} from './dm-typing.jsx';
import {MiniProfileMessage} from './mini-profile-message.jsx';
import {InboxButton} from './notification-inbox.jsx';
import {MutualServers} from './mutual-servers.jsx';
import {ServerTag} from './server-tags.jsx';
import {BotTag} from './bot-verification.jsx';
import {OfficialDmWelcome,OfficialDmNotice,openOfficialLink} from './official-dm.jsx';
import {profileThemeStyle,profileThemeClass} from './colour-themes.js';
import {TimestampButton,TimestampMenuItem} from './timestamp-editor.jsx';
import {CommunityComposerInput,DraftScope,insertIntoComposer} from './community-composer-input.jsx';
import {useChannelDraft,useDraftReply} from './channel-draft.js';
import {AttachmentExpired,ComposerLengthCounter,messageLengthToast} from './plus-ui.jsx';
import {messageLimitFor} from './plus-perks.js';
import {ComposerStickerIcon,MessageSticker} from './sticker-ui.jsx';
import {isSticker} from './stickers.js';
import {ComposerTextarea,ComposerGifIcon,ComposerEmojiIcon,ComposerImageIcon} from './composer-controls.jsx';
import { MessageActionMenu, QuickReactions } from './message-action-menu.jsx';
import {MobileProfileSheet} from './mobile-profile-sheet.jsx';
import {VoiceMessageMenuItem,VoiceMessageRecorder,uploadVoiceMessage,useVoiceMessageShortcut} from './voice-message.jsx';
import {attachmentLabel} from './voice-message-format.js';
import {AvatarDecoration,Nameplate,ProfileEffect,ProfileFrame,avatarDecorationClass,frameClass,nameplateClass} from './decorations.jsx';
import {ProfileBadges as DmProfileBadges} from './profile-badge.jsx';
import {Send,RotateCcw,AtSign} from "lucide-react";
import {ProfileLocalTime} from './profile-local-time.jsx'
import {useLiveEffect} from './live-updates.js'
import {NameText} from './name-style.jsx'
import {encodeDmMentions} from './dm-mentions.js'
import React from 'react'
import {loadGifFavourites,subscribeGifFavourites,setGifFavouriteLocally,isGifFavourite} from './gif-favourites.js';
import {createPortal} from 'react-dom'
import {FolderPlus,SquarePen,Search,Plus,X,Smile,Image,MoreHorizontal,Pin,PinOff,Trash2,Pencil,Users,Phone,Video,Inbox,BellOff,LogOut,UserPlus,Check,Copy,Reply,Forward,Crown,Languages,Link2,Volume2,Snowflake,MessageCircle,Hash,UserRound,UserMinus,ShieldBan,Heart,Flag,ChevronRight} from 'lucide-react'
import {MessageHoverBar} from './message-hover-bar.jsx'
import {DmDetailsSheet} from './dm-details-sheet.jsx'
import './dm.css'
import './dm-rich.css'
import './group-chat.css'
import {DmPins} from './dm-pins.jsx';
import LinkPreviews from './link-preview.jsx'
import {MessageComponents,EphemeralMessage,ThinkingIndicator,UsedCommand,useEphemeralMessages,withEphemeral} from './bot-interactions.jsx'
import {visibleMessageText,knownGifHost} from './gif-message.js'
import {acknowledgedMessage} from './chat-loading.js'
import OwnerCrown from './owner-crown.jsx'
import MessageMarkdown from './message-markdown.jsx'
import AttachmentDraft from './attachment-draft.jsx'
import {developerMode} from './developer-mode.js'
import {mobileBadgeClass} from './mobile-presence.js'

const presenceLabel=user=>!user?.online||user.status==='invisible'?'Offline':user.status==='dnd'?'Do Not Disturb':user.status==='idle'?'Idle':'Online';
const Avatar=({user,className='',typing=false,playAnimation=false,decorationLive=false})=><span className={`dm-avatar ${className}${avatarDecorationClass(user)}`} style={{'--dm-accent':safeHex(user?.accentColor,'#6c63ff')}}>{user?.avatarUrl?<AvatarImage src={user.avatarUrl} alt="" playAnimation={playAnimation}/>:(user?.displayName||user?.username||'?')[0].toUpperCase()}{user?.decorations?.avatar&&<AvatarDecoration id={user.decorations.avatar} live={decorationLive}/>}{typing?<i className={`status-typing status-${user?.status||"online"}`} aria-label={`Typing · ${user?.status||"online"}`}><span/><span/><span/></i>:user?.online!==undefined&&user.botVerified!==2&&<i className={user.online&&user.status!=='invisible'?`online status-${['idle','dnd'].includes(user.status)?user.status:'online'}${mobileBadgeClass(user,['idle','dnd'].includes(user.status)?user.status:'online')}`: 'status-offline'}/>}</span>

const titleFor=(conversation,userId)=>conversation.name||conversation.members.filter(member=>member.id!==userId).map(member=>member.displayName).join(', ')||'Direct message'
const GroupAvatar=({conversation,className=''})=>conversation.avatarUrl?<span className={`dm-avatar dm-group-picture ${className}`}><img src={conversation.avatarUrl} alt=""/></span>:<span className={`dm-avatar dm-group-default-picture ${className}`} aria-hidden="true"><Users/></span>
const gifFavouriteId=url=>{let hash=2166136261;for(const character of String(url)){hash^=character.charCodeAt(0);hash=Math.imul(hash,16777619)}return `embed-${(hash>>>0).toString(36)}`}
const useLiveDmProfile=setProfile=>React.useEffect(()=>{const update=e=>setProfile(current=>current?.member&&String(current.member.id)===String(e.detail?.id)?{...current,member:{...current.member,...e.detail,settings:{...current.member.settings,...e.detail.settings}}}:current);window.addEventListener('mooted-profile-updated',update);return()=>window.removeEventListener('mooted-profile-updated',update)},[setProfile]);
const useCloseMiniProfile=close=>React.useEffect(()=>{window.addEventListener('mooted-close-mini-profiles',close);return()=>window.removeEventListener('mooted-close-mini-profiles',close)},[close])
async function sendDmReaction(id,emoji){
  const response=await fetch(`/api/dm-messages/${id}/reactions`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({emoji})}).catch(()=>null);
  if(!response?.ok)window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not react',message:(await response?.json().catch(()=>null))?.error||'Please try again.',tone:'warning'}}));
}
function DmEmbeddedGif({src,locked=false,onClick,onContextMenu}){const [favourite,setFavourite]=React.useState(false),isGif=!locked&&(/(^|\.)klipy\.com\//i.test(src)||!src.startsWith('blob:')&&/\.gif(?:$|[?#])/i.test(src));React.useEffect(()=>{if(!isGif)return;const apply=list=>setFavourite(isGifFavourite(list,src));const unsubscribe=subscribeGifFavourites(apply);loadGifFavourites().then(apply);return unsubscribe},[src,isGif]);const toggle=async event=>{event.preventDefault();event.stopPropagation();const next=!favourite;setFavourite(next);setGifFavouriteLocally({title:'Saved GIF',url:src,previewUrl:src},next);const response=await fetch(`/api/gifs/favourites/${gifFavouriteId(src)}`,{method:next?'PUT':'DELETE',headers:{'Content-Type':'application/json'},body:next?JSON.stringify({title:'Saved GIF',url:src,previewUrl:src}):undefined});if(!response.ok){setFavourite(!next);setGifFavouriteLocally({title:'Saved GIF',url:src,previewUrl:src},!next)}};return <figure className={`dm-image-frame message-gif-embed${isGif?' is-gif':''}`}><ChatMedia className="community-message-image" src={src} alt="GIF attachment" onClick={onClick} onContextMenu={onContextMenu}/>{isGif&&<button type="button" className={`message-gif-heart${favourite?' favourite':''}`} title={favourite?'Remove from favourites':'Add to favourites'} onClick={toggle}><Heart fill={favourite?'currentColor':'none'}/></button>}</figure>}

function GroupLeaveModal({onCancel,onLeave}){
  const [silent,setSilent]=React.useState(false),[busy,setBusy]=React.useState(false),[closing,setClosing]=React.useState(false);
  const timer=React.useRef(null),dialog=React.useRef(null),locked=React.useRef(false);
  const dismiss=React.useCallback(()=>{if(locked.current)return;locked.current=true;setClosing(true);timer.current=setTimeout(onCancel,160)},[onCancel]);
  React.useEffect(()=>{const previous=document.activeElement;dialog.current?.focus();return()=>{clearTimeout(timer.current);if(previous?.isConnected)previous.focus()}},[]);
  const leave=async()=>{if(locked.current)return;locked.current=true;setBusy(true);setClosing(true);timer.current=setTimeout(async()=>{try{await onLeave(silent)}catch{locked.current=false;setBusy(false);setClosing(false)}},160)};
  return createPortal(<div className={`dm-modal-shade dm-leave-shade${closing?' is-closing':''}`} onMouseDown={event=>event.target===event.currentTarget&&dismiss()} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();dismiss()}if(event.key==='Tab'){const buttons=[...dialog.current.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}}}><section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dm-leave-title" aria-describedby="dm-leave-description" className="dm-leave-modal"><header><h2 id="dm-leave-title">Leave group</h2><button disabled={busy} aria-label="Close" onClick={dismiss}><X/></button></header><p id="dm-leave-description">Leave this group? You won't see its messages any more.</p><div className="dm-leave-option"><span><b>Leave silently</b><small>Skip the system leave notice. Nobody gets pinged.</small></span><button type="button" role="switch" aria-label="Leave silently" aria-checked={silent} disabled={busy||closing} onClick={()=>setSilent(value=>!value)} className="dm-leave-toggle"><span>{silent?<Check/>:<X/>}</span></button></div><footer><button disabled={busy} onClick={dismiss}>Cancel</button><button disabled={busy||closing} onClick={leave}>{busy?'Leaving…':'Leave group'}</button></footer></section></div>,document.body)
}

function GroupInviteModal({conversation,onClose,onInvited}) {
  const [friends,setFriends]=React.useState([]);
  useLiveEffect(()=>{
    const controller=new AbortController();
    fetch('/api/friends',{signal:controller.signal}).then(response=>response.ok?response.json():null)
      .then(data=>{if(data&&!controller.signal.aborted)setFriends(data.friends||[])}).catch(()=>{});
    return ()=>controller.abort();
  },[conversation.id]);
  const eligible=friends.filter(friend=>!conversation.members.some(member=>String(member.id)===String(friend.id)));
  const limit=Math.max(0,15-conversation.members.length);
  const invite=async userIds=>{
    const failedIds=[];
    let error='';
    for(const userId of userIds){
      try {
        const response=await fetch(`/api/dms/${conversation.id}/members`,{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId}),
        });
        if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not invite that person.');
      } catch(failure) {
        failedIds.push(userId);
        error ||= failure.message;
      }
    }
    if(failedIds.length!==userIds.length)await onInvited().catch(()=>{});
    if(failedIds.length)return {failedIds,error};
  };
  return <DmFriendPicker friends={eligible} onClose={onClose} onSubmit={invite} inviteLimit={limit}/>;
}

export function DirectMessagesSidebar({conversations,userId,selectedId,onSelect,onCreate,onClose,EmojiPanel,onRefresh,previews,folders}){
  const phone=useMobileAppSheet(),shownPreviews=previews||(phone?'all':'none');
  const showPreview=conversation=>conversation.lastMessage&&(shownPreviews==='all'||shownPreviews==='unread'&&conversation.unreadCount>0);
  const foldered=useDmFolders({conversations,saved:folders,userId,selectedId,reload:onRefresh,phone,nameOf:conversation=>titleFor(conversation,userId)});
  const [context,setContext]=React.useState(null),[profile,setProfile]=React.useState(null),[leaveTarget,setLeaveTarget]=React.useState(null)
  const [typingPeople,setTypingPeople]=React.useState({});
  React.useEffect(()=>{
    const receive=event=>{const data=event.detail;if(!data?.conversationId||!data.user?.id||String(data.user.id)===String(userId))return;const key=data.conversationId+':'+data.user.id;setTypingPeople(current=>{const next={...current};if(data.active)next[key]=Date.now()+6500;else delete next[key];return next})};
    window.addEventListener('mooted-dm-typing',receive);
    const timer=setInterval(()=>setTypingPeople(current=>{const next=Object.fromEntries(Object.entries(current).filter(([,until])=>until>Date.now()));return Object.keys(next).length===Object.keys(current).length?current:next}),500);
    return()=>{window.removeEventListener('mooted-dm-typing',receive);clearInterval(timer)};
  },[userId]);
  useLiveDmProfile(setProfile)
  useCloseMiniProfile(React.useCallback(()=>setProfile(null),[]))
  React.useEffect(()=>{if(!context&&!profile)return;const dismiss=event=>{if(!event.target.closest('.dm-sidebar-context,.dm-sidebar-profile,.server-tag-popover,.verified-badge-tooltip')){setContext(null);setProfile(null)}};document.addEventListener('mousedown',dismiss);window.addEventListener('blur',dismiss);return()=>{document.removeEventListener('mousedown',dismiss);window.removeEventListener('blur',dismiss)}},[context,profile])
  const contextMenuRef=React.useRef(null);
  React.useLayoutEffect(()=>{const menu=contextMenuRef.current;if(!context||!menu)return;const rect=menu.getBoundingClientRect(),gap=4,x=context.x??context.left,y=context.y??context.top;const left=x+gap+rect.width<=innerWidth-8?x+gap:x-rect.width-gap,top=y+gap+rect.height<=innerHeight-8?y+gap:Math.max(8,innerHeight-rect.height-8);const next={left:Math.max(8,left),top:Math.max(8,top)};if(next.left!==context.left||next.top!==context.top)setContext(value=>value&&{...value,...next})},[context]);
  // Touch screens: press and hold a conversation to open its menu (edit group, mute, leave...).
  const pressTimer=React.useRef(0),pressStart=React.useRef(null),pressOpened=React.useRef(false);
  const longPress=(conversation,member)=>({
    onTouchStart:event=>{const touch=event.touches[0];pressOpened.current=false;clearTimeout(pressTimer.current);pressStart.current={x:touch.clientX,y:touch.clientY};pressTimer.current=setTimeout(()=>{pressOpened.current=true;navigator.vibrate?.(10);openContext({clientX:pressStart.current.x,clientY:pressStart.current.y,preventDefault(){},stopPropagation(){}},conversation,member)},500)},
    onTouchMove:event=>{const touch=event.touches[0],start=pressStart.current;if(start&&Math.hypot(touch.clientX-start.x,touch.clientY-start.y)>10)clearTimeout(pressTimer.current)},
    onTouchEnd:event=>{clearTimeout(pressTimer.current);if(pressOpened.current&&event.cancelable)event.preventDefault()},
    onTouchCancel:()=>clearTimeout(pressTimer.current),
    onClickCapture:event=>{if(pressOpened.current){event.preventDefault();event.stopPropagation();pressOpened.current=false}},
  });
  const openContext=(event,conversation,member)=>{if(!conversation.group&&!member)return;event.preventDefault();event.stopPropagation();const width=218,height=conversation.group?248:264,gap=4,left=event.clientX+gap+width<=innerWidth-8?event.clientX+gap:event.clientX-width-gap,top=event.clientY+gap+height<=innerHeight-8?event.clientY+gap:event.clientY-height-gap;setProfile(null);setContext({conversation,member,x:event.clientX,y:event.clientY,left:Math.max(8,left),top:Math.max(8,top)})}
  const mute=async()=>{await fetch(`/api/dms/${context.conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({muted:!context.conversation.muted})});setContext(null)}
  const pin=async()=>{const {id,pinnedAt}=context.conversation;setContext(null);const response=await fetch(`/api/dms/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({pinned:!pinnedAt})}).catch(()=>null);if(!response?.ok)window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:pinnedAt?'Could not unpin this conversation':'Could not pin this conversation',message:'Check your connection and try again.',tone:'warning'}}))}
  const removeFriend=async()=>{const member=context.member;setContext(null);if(!await confirmDeletion({title:'Remove friend',text:<>Are you sure you want to remove <b>{member.displayName}</b> from your friends?</>}))return;await fetch(`/api/friends/${member.id}`,{method:'DELETE'})}
  return <><div className="dm-heading"><span>Direct messages</span><button type="button" className="dm-new-folder" title="New folder" aria-label="New folder" onClick={()=>foldered.create()}><FolderPlus/></button><button title="Create DM" onClick={onCreate}><Plus/></button></div><SidebarScroll className="dm-conversation-scroll" label="Direct messages"><div ref={foldered.list} className="dm-conversation-list">{phone&&!foldered.many&&conversations.length>0&&<div className="dm-folder-head"><span className="dm-folder-title">Chats</span><button type="button" className="dm-folder-more" aria-label="New folder" onClick={()=>foldered.create()}><FolderPlus/></button></div>}{conversations.length||foldered.many?foldered.items.map(conversation=>{
    if(conversation.heading!==undefined)return foldered.heading(conversation);
    const others=conversation.members.filter(member=>member.id!==userId),title=titleFor(conversation,userId),memberCount=conversation.members.length,status=conversation.group?`${memberCount} ${memberCount===1?'member':'members'}`:canShowStatus(others[0])?others[0]?.customStatus?.trim():''
    const plate=!conversation.group&&nameplateClass(others[0])?others[0].decorations.nameplate:null
    return <button className={(String(selectedId)===String(conversation.id)?'active ':'')+(conversation.unreadCount>0?'has-unread':'')+(plate?' dm-list-has-np':'')} key={conversation.id} {...foldered.rowProps(conversation)} onClick={()=>{onSelect(conversation.id);window.dispatchEvent(new Event("mooted-mobile-open-chat"))}} onContextMenu={event=>openContext(event,conversation,others[0])} {...foldered.many?{}:longPress(conversation,others[0])}>
      {plate&&<span className="dm-list-nameplate has-mdec-np" aria-hidden="true"><Nameplate id={plate}/></span>}
      {conversation.group&&conversation.avatarUrl?<span className="dm-list-group-avatar"><img src={conversation.avatarUrl} alt=""/></span>:<span className="dm-list-avatar-stack">{conversation.group&&!others.length?<GroupAvatar conversation={conversation}/>:others.slice(0,2).map(member=><Avatar user={member} key={member.id} typing={typingPeople[conversation.id+':'+member.id]>Date.now()}/>)}</span>}
      <span><span className="dm-list-identity"><b>{conversation.group?title:<NameText user={others[0]} name={title}/>}</b>{!conversation.group&&others[0]&&<ServerTag userId={others[0].id} initialTag={others[0].serverTag}/>}{!conversation.group&&Boolean(others[0]?.bot)&&<BotTag verified={others[0].botVerified}/>}</span>{showPreview(conversation)?<small className={'dm-list-preview'+(others.some(member=>typingPeople[conversation.id+':'+member.id]>Date.now())?' is-typing':'')}>{others.some(member=>typingPeople[conversation.id+':'+member.id]>Date.now())?'Typing…':<EmojiText text={dmPreview(conversation,userId)}/>}</small>:<ActivityLine userId={!conversation.group?others[0]?.id:null} customStatus={others[0]?.customStatus} visible={!conversation.group&&canShowStatus(others[0])}>{status&&<small><StatusText text={status}/></small>}</ActivityLine>}</span>{phone&&conversation.lastMessage&&<time className="dm-list-time" dateTime={conversation.lastMessage.createdAt}>{shortAge(conversation.lastMessage.createdAt)}</time>}{conversation.muted&&<BellOff/>}{conversation.pinnedAt&&<span className="dm-pinned" role="img" aria-label="Pinned"><Pin/></span>}{conversation.unreadCount>0&&<em className="dm-unread-badge" aria-label={`${conversation.unreadCount} unread messages`}>{conversation.unreadCount>99?'99+':conversation.unreadCount}</em>}<i className="dm-close" title={conversation.group?'Leave group':'Close DM'} onClick={event=>{event.stopPropagation();if(conversation.group)setLeaveTarget(conversation);else onClose(conversation.id)}}><X/></i>
    </button>
  }):<div className="empty-dms"><Users/><p>Your conversations<br/>will appear here.</p></div>}</div></SidebarScroll>{foldered.layers}{phone&&<button type="button" className="mobile-compose-dm" aria-label="New message" onClick={onCreate}><SquarePen/></button>}{context&&createPortal(<div ref={contextMenuRef} className="server-context-menu dm-sidebar-context" style={{left:context.left,top:context.top}} onMouseDown={event=>event.stopPropagation()}>{context.conversation.group?<><button onClick={async()=>{await fetch(`/api/dms/${context.conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({read:true})});setContext(null)}}><Check/>Mark as read</button>{context.conversation.ownerId===userId&&<button onClick={()=>{onSelect(context.conversation.id);setContext(null);setTimeout(()=>window.dispatchEvent(new CustomEvent('mooted-edit-group',{detail:context.conversation.id})),0)}}><Pencil/>Edit group</button>}<button onClick={pin}>{context.conversation.pinnedAt?<PinOff/>:<Pin/>}{context.conversation.pinnedAt?'Unpin':'Pin'} conversation</button><button onClick={mute}><BellOff/>{context.conversation.muted?'Unmute':'Mute'} conversation</button>{foldered.choices(context.conversation,()=>setContext(null))}<hr/>{developerMode()&&<button onClick={()=>{navigator.clipboard?.writeText(String(context.conversation.id));setContext(null)}}><Copy/>Copy group ID</button>}<button className="danger" onClick={()=>{setLeaveTarget(context.conversation);setContext(null)}}><LogOut/>Leave group</button></>:<><button onClick={()=>{const member=context.member;setContext(null);if(phone){window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...member,self:String(member.id)===String(userId)}}}));return}setProfile({member,left:Math.max(8,context.left-310),top:Math.max(8,Math.min(context.top,innerHeight-470))})}}><UserRound/>View profile</button><button onClick={()=>{onSelect(context.conversation.id);setContext(null)}}><MessageCircle/>Message</button><button onClick={pin}>{context.conversation.pinnedAt?<PinOff/>:<Pin/>}{context.conversation.pinnedAt?'Unpin':'Pin'} conversation</button><button onClick={mute}><BellOff/>{context.conversation.muted?'Unmute':'Mute'} conversation</button>{foldered.choices(context.conversation,()=>setContext(null))}{developerMode()&&<button onClick={()=>{navigator.clipboard?.writeText(String(context.member.publicId||context.member.id));setContext(null)}}><Copy/>Copy user ID</button>}<hr/><button className="danger" onClick={removeFriend}><UserMinus/>Remove friend</button><button className="dm-report-action" onClick={()=>{window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{reportedUserId:context.member.id,targetName:context.member.displayName,title:"Report profile"}}));setContext(null)}}><Flag/>Report profile</button><ProfileBlock key={context.member.id} member={context.member} onChanged={()=>setContext(null)}/><button className="danger" onClick={()=>{onClose(context.conversation.id);setContext(null)}}><X/>Close DM</button></>}</div>,document.body)}{profile&&createPortal(<MobileProfileSheet onClose={()=>setProfile(null)}><aside className={"dm-sidebar-profile dm-member-profile-card"+frameClass(profile.member)} style={{left:profile.left,top:profile.top,'--profile-accent':safeHex(profile.member.accentColor,'#625bea'),...profileThemeStyle(profile.member.settings?.profileTheme)}}><ProfileEffect id={profile.member.decorations?.effect}/><ProfileFrame id={profile.member.decorations?.frame}/><HoverBackground className="dm-member-profile-banner" src={profile.member.bannerUrl} playAnimation style={url=>url?{background:`url(${url}) center/cover`}:undefined}/><Avatar user={profile.member} decorationLive playAnimation/><button aria-label="Close profile" onClick={()=>setProfile(null)}><X/></button><h2 className="profile-display-name">{profile.member.displayName}<ServerTag userId={profile.member.id} initialTag={profile.member.serverTag} interactive/>{Boolean(profile.member.bot)&&<BotTag verified={profile.member.botVerified}/>}<DmProfileBadges user={profile.member}/></h2><span>{profile.member.username}{profile.member.pronouns&&` · ${profile.member.pronouns}`}</span>{profile.member.customStatus&&<ProfileStatusBubble user={profile.member} text={profile.member.customStatus}/>}<button type="button" className="dm-report-profile" aria-label="Report profile" title="Report profile" onClick={()=>window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{reportedUserId:profile.member.id,targetName:profile.member.displayName,title:"Report profile"}}))}><Flag/></button><ActivityCard userId={profile.member.id} visible={canShowStatus(profile.member)}/><MutualServers userId={profile.member.id} member={profile.member} self={String(profile.member.id)===String(userId)}/><DmProfileDetails member={profile.member}/><MiniProfileMessage member={profile.member} onClose={()=>setProfile(null)} EmojiPanel={EmojiPanel}/></aside></MobileProfileSheet>,document.body)}{leaveTarget&&<GroupLeaveModal conversation={leaveTarget} userId={userId} onCancel={()=>setLeaveTarget(null)} onLeave={async silent=>{await onClose(leaveTarget.id,{silent});setLeaveTarget(null)}}/>}</>
}

export function CreateDirectMessageModal({friends,onClose,onCreate,initialSelected}) {
  return <DmFriendPicker friends={friends} initialSelected={initialSelected} onClose={onClose}
    onSubmit={(ids,group)=>onCreate(ids,'',null,group)}/>;
}

function DmFriendPicker({friends,onClose,onSubmit,initialSelected=[],inviteLimit}) {
  const inviting=inviteLimit!==undefined;
  const limit=inviteLimit??14;
  const [query,setQuery]=React.useState('');
  const [selected,setSelected]=React.useState(()=>friends.filter(friend=>initialSelected.some(id=>String(id)===String(friend.id))).map(friend=>friend.id));
  const [busy,setBusy]=React.useState(false);
  const [closing,setClosing]=React.useState(false);
  const [error,setError]=React.useState('');
  const mobile=useMobileAppSheet();
  const dialog=React.useRef(null),submitLock=React.useRef(false),closeTimer=React.useRef(null);
  React.useLayoutEffect(()=>{
    if(mobile)return;
    const panel=dialog.current;
    panel.showModal();
    return ()=>{clearTimeout(closeTimer.current);panel.close()};
  },[mobile]);
  const close=()=>{
    if(closing||closeTimer.current!==null)return;
    if(mobile||matchMedia('(prefers-reduced-motion: reduce)').matches){onClose();return;}
    setClosing(true);
    closeTimer.current=setTimeout(onClose,160);
  };
  const dismiss=()=>{if(busy||closing)return;onClose()};
  const submit=async (event)=>{
    event.preventDefault();
    if(submitLock.current||closing)return;
    const group=event.nativeEvent.submitter?.value!=='direct';
    const selectedIds=selected.filter(id=>friends.some(friend=>friend.id===id)).slice(0,limit);
    if(inviting&&!selectedIds.length)return;
    submitLock.current=true;
    setBusy(true);
    setError('');
    try {
      const result=await onSubmit(selectedIds,group);
      if(result?.failedIds?.length){
        setSelected(result.failedIds);
        setError(result.error);
        return;
      }
      close();
    } catch(error) {
      setError(error.message);
    } finally {
      submitLock.current=false;
      setBusy(false);
    }
  };
  const filtered=friends.filter(friend=>`${friend.displayName} ${friend.username}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>a.displayName.localeCompare(b.displayName));
  const sections=new Map();
  for(const friend of filtered){
    const letter=friend.displayName.trim().charAt(0).toLocaleUpperCase()||'#';
    if(!sections.has(letter))sections.set(letter,[]);
    sections.get(letter).push(friend);
  }
  const form=<form className="dm-friend-dialog-form" onSubmit={submit}>
    <header>
      <h2 id="dm-friend-dialog-title">{inviting?"Add group members":"Select friends"}</h2>
      <p>{inviting?(limit?"Choose friends to add to this group.":"This group has reached its 15-member limit."):"Pick people to add, or create a group just for you."}</p>
      <button type="button" className="dm-friend-dialog-close" aria-label="Close" onClick={close} disabled={busy||closing}><X/></button>
    </header>
    <label className="dm-friend-dialog-search"><Search/><input autoFocus={!mobile} type="search" aria-label="Search friends" placeholder="Search friends" value={query} onChange={event=>setQuery(event.target.value)}/></label>
    <div className="dm-friend-dialog-list">
      {[...sections].map(([letter,members])=><section key={letter}><h3>{letter}</h3>
        {members.map(friend=>{
          const checked=selected.includes(friend.id);
          return <label key={friend.id} className="dm-friend-dialog-row">
            <Avatar user={friend}/><span>{friend.displayName}</span>
            <input type="checkbox" checked={checked} disabled={busy||closing||(!checked&&selected.length>=limit)}
              onChange={()=>setSelected(ids=>checked?ids.filter(id=>id!==friend.id):[...ids,friend.id])}/>
          </label>;
        })}
      </section>)}
      {!filtered.length&&<p>{query.trim()?'No matching friends.':inviting?'No friends available to add.':'You can create a group and invite friends later.'}</p>}
    </div>
    {error&&<p className="dm-error" role="alert">{error}</p>}
    <footer>
      <button type="button" onClick={close} disabled={busy||closing}>Cancel</button>
      <button type="submit" value="group" className="dm-friend-create-group" disabled={busy||closing||(inviting&&(!limit||!selected.some(id=>friends.some(friend=>friend.id===id))))}>{inviting?(busy?'Adding…':'Add members'):(busy?'Creating…':'Create group DM')}</button>
      {!inviting&&selected.length===1&&<button type="submit" value="direct" disabled={busy||closing}>Message friend</button>}
    </footer>
  </form>;
  if(mobile) return (
    <MobileAppSheet title={inviting?"Add group members":"New message"} kind="dm-create" header={false} onClose={dismiss} onEscape={dismiss}>
      {form}
    </MobileAppSheet>
  );
  return createPortal(
    <dialog ref={dialog} className="dm-friend-dialog" data-closing={closing||undefined} aria-modal="true" aria-labelledby="dm-friend-dialog-title"
      onCancel={event=>{event.preventDefault();if(!busy)close()}}
      onClick={event=>{if(event.target===event.currentTarget&&!busy)close()}}>
      {form}
    </dialog>,document.body);
}

function GroupEditModal({conversation,onClose,onSaved}){
  const [name,setName]=React.useState(conversation.name||''),[avatar,setAvatar]=React.useState(null),[preview,setPreview]=React.useState(conversation.avatarUrl||''),[removeAvatar,setRemoveAvatar]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('')
  const choose=file=>{if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>3*1024*1024){setError('Choose a JPG, PNG, WebP, or GIF image no larger than 3 MB.');return}setAvatar(file);setRemoveAvatar(false);setPreview(URL.createObjectURL(file));setError('')}
  const clearPicture=()=>{setAvatar(null);setPreview('');setRemoveAvatar(Boolean(conversation.avatarUrl));setError('')}
  const save=async event=>{event.preventDefault();setBusy(true);setError('');try{const renamed=await fetch(`/api/dms/${conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})});if(!renamed.ok)throw new Error((await renamed.json()).error||'Could not update this group.');if(removeAvatar&&!avatar){const removed=await fetch(`/api/dms/${conversation.id}/avatar`,{method:'DELETE'});if(!removed.ok)throw new Error((await removed.json().catch(()=>({}))).error||'Could not remove the group picture.')}if(avatar){const body=new FormData();body.append('avatar',avatar);const uploaded=await fetch(`/api/dms/${conversation.id}/avatar`,{method:'POST',body});if(!uploaded.ok)throw new Error((await uploaded.json()).error||'Could not update the group picture.')}await onSaved();onClose()}catch(saveError){setError(saveError.message)}finally{setBusy(false)}}
  const fileInput=React.useRef(null);
  React.useEffect(()=>()=>{if(preview.startsWith('blob:'))URL.revokeObjectURL(preview)},[preview]);
  const dismiss=()=>{if(!busy)onClose()};
  return createPortal(
    <MobileAppSheet title="Edit group" kind="group" header={false} onClose={dismiss}>
      <div className="dm-modal-shade dm-group-edit-shade" onMouseDown={event=>{if(event.target===event.currentTarget)dismiss()}}>
        <form className="dm-group-edit-modal" onSubmit={save} aria-labelledby="dm-group-edit-title">
          <header>
            <h2 id="dm-group-edit-title">Edit group</h2>
            <button type="button" aria-label="Close" disabled={busy} onClick={dismiss}><X/></button>
          </header>
          <fieldset className="dm-group-icon-field">
            <legend>Group icon</legend>
            <div>
              <button type="button" className="dm-group-edit-avatar" aria-label="Choose group icon" disabled={busy} onClick={()=>fileInput.current?.click()}>
                {preview?<img src={preview} alt="Current group icon"/>:<Plus aria-hidden="true"/>}
              </button>
              <input ref={fileInput} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event=>{choose(event.target.files[0]);event.target.value=''}}/>
              <button type="button" className="dm-group-upload-icon" disabled={busy} onClick={()=>fileInput.current?.click()}>Upload icon</button>
              {preview&&<button type="button" className="dm-group-remove-avatar" disabled={busy} onClick={clearPicture}>Remove</button>}
            </div>
          </fieldset>
          <label className="dm-group-name-field"><b>Group name</b><input value={name} maxLength={50} onChange={event=>setName(event.target.value)} placeholder="Group name"/></label>
          {error&&<p className="dm-error" role="alert">{error}</p>}
          <footer><button type="submit" disabled={busy}>{busy?'Saving…':'Save'}</button></footer>
        </form>
      </div>
    </MobileAppSheet>,document.body);
}

function DmMessage({message,userId,reload}){
  const own=message.userId===userId,[menu,setMenu]=React.useState(false),[editing,setEditing]=React.useState(false),[text,setText]=React.useState(message.content),[emoji,setEmoji]=React.useState(false),[preview,setPreview]=React.useState(false),motion=''
  const action=async(method,body)=>{await fetch(`/api/dm-messages/${message.id}`,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});await reload()}
  const react=async value=>{const removing=message.reactions?.find(item=>item.emoji===value)?.reacted;await sendDmReaction(message.id,value);await reload();setEmoji(false)}
  return <article className={`dm-message${motion?` reaction-${motion}`:''}`}><Avatar user={{displayName:message.displayName,avatarUrl:message.avatarUrl}}/><div><header><b>{message.displayName}</b><ServerTag userId={message.userId} interactive/><time title={formatDateTime(message.createdAt)}>{formatMessageTime(message.createdAt)}</time>{message.pinned&&<Pin/>}</header>{editing?<MessageEditor className="dm-edit-form" value={text} original={message.content||""} onChange={setText} onCancel={()=>{setText(message.content||"");setEditing(false)}} onSave={async value=>{await saveMessageEdit(`/api/dm-messages/${message.id}`,value);await reload();setEditing(false)}}/>:<>{message.content&&<MessageMarkdown text={visibleMessageText(message)} edited={localDate(message.updatedAt)-localDate(message.createdAt)>1000}/>}{message.imageUrl&&<ChatMedia className="dm-image" src={message.imageUrl} alt="Attachment" onClick={()=>setPreview(true)}/>}</>}{message.reactions?.length>0&&<div className="dm-reactions">{message.reactions.map(reaction=><button className={reaction.reacted?'active':''} onClick={()=>react(reaction.emoji)} key={reaction.emoji}>{reaction.emoji}<small>{formatNumber(reaction.count)}</small></button>)}</div>}</div><nav><button title="Add reaction" onClick={()=>setEmoji(value=>!value)}><Smile/></button>{own&&<button title="Edit" onClick={()=>setEditing(true)}><Pencil/></button>}<button title="More" onClick={()=>setMenu(value=>!value)}><MoreHorizontal/></button></nav>{emoji&&<div className="dm-quick-emoji">{['👍','❤️','😂','🎉','😮','😢','🙏','🔥'].map(value=><button key={value} onClick={()=>react(value)}>{value}</button>)}</div>}{menu&&<div className="dm-message-menu"><button onClick={()=>navigator.clipboard?.writeText(message.content||message.imageUrl)}><Copy/>Copy text</button><button><Reply/>Reply</button><button><Forward/>Forward</button><button onClick={()=>action('PATCH',{pinned:!message.pinned})}><Pin/>{message.pinned?'Unpin':'Pin'} message</button>{own&&<><button onClick={()=>{setEditing(true);setMenu(false)}}><Pencil/>Edit message</button><button className="danger" onClick={()=>action('DELETE')}><Trash2/>Delete message</button></>}</div>}{preview&&<div className="dm-image-preview" onMouseDown={event=>event.target===event.currentTarget&&setPreview(false)}><img src={message.imageUrl}/><button onClick={()=>setPreview(false)}><X/></button></div>}</article>
}

const noReply=()=>{};
// A private message only shows the emojis that came inside it. Loading one from the server would hint at what it says.
const noEmojis=[];
const RichDmMessage=stableMessage(RichDmMessageContent,["onReload","onReply","onForward","onOpenPins","onJumpToPin"]);
function RichDmMessageContent({message,replyingToId=null,member,members=[],user,onReload,onReply,onForward,onOpenPins,onJumpToPin,EmojiPanel,emojiGroups,grouped,ImageViewer,ImageMenu,failedActions}){
  const deleteLock=React.useRef(false),[deleting,setDeleting]=React.useState(false);
  const [pinConfirm,setPinConfirm]=React.useState(false);
  const pin=event=>{setMenu(false);if(event.shiftKey)void action("PATCH",{pinned:!message.pinned});else setPinConfirm(message.pinned?"unpin":"pin")};
  const own=message.userId===user.id
  const [menu,setMenu]=React.useState(false),[editing,setEditing]=React.useState(false),[text,setText]=React.useState(message.content||''),[picker,setPicker]=React.useState(false),[preview,setPreview]=React.useState(false),[imageMenu,setImageMenu]=React.useState(null),[confirmDelete,setConfirmDelete]=React.useState(false),motion='',[profile,setProfile]=React.useState(null),articleRef=React.useRef(null)
  useLiveDmProfile(setProfile)
  useCloseMiniProfile(React.useCallback(()=>setProfile(null),[]))
  const moveEdit=useEditableMessage({scope:'dm',message,enabled:own&&!message.locked&&!message.pinTargetId&&!message.pending&&!message.failed&&!message.system&&!deleting,save:async value=>{await saveEdit(`/api/dm-messages/${message.id}`,message,value,{account:user.id,members});await onReload?.()},start:()=>{setText(message.content||'');setMenu(false);setEditing(true);requestAnimationFrame(()=>articleRef.current?.scrollIntoView?.({block:'nearest'}))}})
  const action=async(method,body)=>{if(method==='DELETE'&&deleteLock.current)return false;if(method==='DELETE'){deleteLock.current=true;setDeleting(true)}try{const response=await fetch(`/api/dm-messages/${message.id}`,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not update message.');if(method==='DELETE')window.dispatchEvent(new CustomEvent('mooted-message-deleted',{detail:{kind:'dm',id:message.id}}));await onReload();return true}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message,tone:'warning'}}));return false}finally{if(method==='DELETE'){deleteLock.current=false;setDeleting(false)}}}
  const [reactions,react]=useInstantReactions(message.reactions,user,async emoji=>{setPicker(false);await sendDmReaction(message.id,emoji);await onReload()}),[reactors,setReactors]=React.useState(null),phone=useMobileAppSheet();
  const copy=async()=>{await navigator.clipboard?.writeText(message.content||message.imageUrl||'');setMenu(false)}
  const toggleProfile=(event,target=member)=>{if(message.deleted)target={id:message.userId,deleted:true};if(phone){window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...target,self:String(target?.id)===String(user.id)}}}));return}const rect=event.currentTarget.getBoundingClientRect();setProfile(current=>current?.member?.id===target?.id?null:{member:target,left:Math.min(rect.right+10,innerWidth-312),top:Math.max(12,Math.min(rect.top-70,innerHeight-430))})}
  const listedEmojis=React.useMemo(()=>[...(message.encrypted?message.customEmojis||[]:[]),...emojiGroups.flatMap(group=>group.emojis),...(message.customEmojis||[])],[emojiGroups,message.customEmojis,message.encrypted]),customEmojis=useReactionEmojis(message,listedEmojis),renderEmoji=emoji=>{const custom=customEmojis.find(item=>emoji===`:${item.communityId}_${item.name}:`);return custom?<img src={custom.imageUrl} alt={`:${custom.name}:`}/>:emoji},renderContent=text=>String(text).split(/(:\d+_[a-z0-9_]+:|https?:\/\/[^\s]+)/gi).map((part,index)=>{const custom=customEmojis.find(item=>part===`:${item.communityId}_${item.name}:`);return custom?<img className="inline-custom-emoji" src={custom.imageUrl} alt={`:${custom.name}:`} key={index}/>: /^https?:\/\//i.test(part)?<a className="message-link" href={part} target="_blank" rel="noreferrer" key={index}>{part}</a>:<React.Fragment key={index}>{part}</React.Fragment>})
  React.useEffect(()=>{if(!menu&&!picker&&!confirmDelete&&!preview)return;const close=event=>{if(event.key==='Escape'){setMenu(false);setPicker(false);setConfirmDelete(false);setPreview(false)}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[menu,picker,confirmDelete,preview])
  React.useEffect(()=>{if(!menu&&!picker&&!profile)return;const dismiss=event=>{if(!articleRef.current?.contains(event.target)){setMenu(false);setPicker(false);setProfile(false)}};document.addEventListener('mousedown',dismiss);return()=>document.removeEventListener('mousedown',dismiss)},[menu,picker,profile])
  React.useLayoutEffect(()=>{if(!profile)return;const frame=requestAnimationFrame(()=>{const card=articleRef.current?.querySelector('.dm-profile-card');if(!card)return;card.style.translate='';const rect=card.getBoundingClientRect(),app=document.querySelector('.mooted-app'),scale=app&&app.offsetWidth?app.getBoundingClientRect().width/app.offsetWidth:1,margin=8;let x=0,y=0;if(rect.right>innerWidth-margin)x=innerWidth-margin-rect.right;if(rect.left<margin)x+=margin-rect.left;if(rect.bottom>innerHeight-margin)y=innerHeight-margin-rect.bottom;if(rect.top<margin)y+=margin-rect.top;if(x||y)card.style.translate=`${x/scale}px ${y/scale}px`});return()=>cancelAnimationFrame(frame)},[profile])
  if(message.pinTargetId)return <PinChatNotice message={message} id={"dm-message-"+message.id} targetId={message.pinTargetId} scope="in this conversation" onDelete={own?()=>action("DELETE"):undefined} time={formatTime(message.createdAt)} onOpenPins={onOpenPins} onJump={id=>onJumpToPin?.({id})}/>;
  return <article onContextMenu={event=>{event.preventDefault();event.stopPropagation();if(failedActions||message.pending)return;setMenu({x:event.clientX,y:event.clientY});setPicker(false)}} onDoubleClick={event=>{if(!messageDoubleClicked(event)||editing||message.pending||message.failed||failedActions||message.system||deleting)return;getSelection()?.removeAllRanges();if(own){setText(message.content||'');setEditing(true)}else onReply?.(message)}} ref={articleRef} id={`dm-message-${message.id}`} data-time={formatTime(message.createdAt)} className={`dm-message dm-message-rich${String(replyingToId)===String(message.id)?" reply-target-active":""}${failedActions?' dm-failed-local':''}${grouped?' grouped':''}${editing?' editing-message':''}${motion?` reaction-${motion}`:''}`}>
    <button className="dm-profile-trigger dm-avatar-trigger" title={`View ${message.displayName}'s profile`} onClick={toggleProfile}><Avatar user={member||{displayName:message.displayName,avatarUrl:message.avatarUrl}}/></button>
    <div className="dm-message-content">{message.replyToId&&<button className="community-message-reply-reference" onClick={()=>document.getElementById(`dm-message-${message.replyToId}`)?.scrollIntoView({behavior:'auto',block:'center'})}><Avatar className="reply-reference-avatar" user={{displayName:message.replyDisplayName,username:message.replyUsername,avatarUrl:message.replyAvatarUrl}}/><b>{message.replyDisplayName||message.replyUsername||'Deleted message'}</b><span><ReplyPreviewText text={String(message.replyContent||'').split(/\r?\n/).find(line=>line.trim())?.trim()||(message.replyImageUrl?attachmentLabel(message.replyImageUrl):'Original message unavailable')} members={members}/></span></button>}<UsedCommand message={message} members={members} onProfile={toggleProfile}/>{message.forwardedDisplayName&&<div className="community-message-forwarded"><Forward/> Forwarded from <b>{message.forwardedDisplayName}</b></div>}<header><button className="dm-profile-trigger dm-name-trigger" onClick={toggleProfile}><NameText user={member} name={message.displayName}/></button>{Boolean(message.bot||member?.bot)&&<BotTag verified={message.botVerified||member?.botVerified}/>}<ServerTag userId={message.userId} initialTag={member?.serverTag} interactive/><time title={formatDateTime(message.createdAt)}>{formatMessageTime(message.createdAt)}</time>{message.pinned&&<Pin/>}</header>
      {editing?<MessageEditor onMove={moveEdit} className="dm-edit-form" emojis={customEmojis} members={members} maxLength={messageLimitFor(user)} value={text} original={message.content||""} onChange={setText} onCancel={()=>{setText(message.content||"");setEditing(false)}} onSave={async value=>{await saveEdit(`/api/dm-messages/${message.id}`,message,value,{account:user.id,members});await onReload();setEditing(false)}}/>:<>{message.thinking&&!message.content&&<ThinkingIndicator name={message.displayName}/>}{message.content&&<MessageMarkdown text={visibleMessageText(message)} emojis={message.encrypted?message.customEmojis||noEmojis:customEmojis} members={members} edited={localDate(message.updatedAt)-localDate(message.createdAt)>1000} onMemberClick={toggleProfile}/>}<LinkPreviews text={visibleMessageText(message)} embeds={message.embeds||[]} members={members} onMemberClick={toggleProfile} onImageClick={setPreview} suppressed={message.suppressEmbeds} onRemove={()=>action('PATCH',{suppressEmbeds:true})}/><MessageComponents message={message} source="dm"/>{message.lockedFiles&&<PrivateFiles files={message.lockedFiles} account={user.id}/>}{isSticker(message.imageUrl)&&<MessageSticker src={message.imageUrl}/>}{message.imageUrl&&!isSticker(message.imageUrl)&&<div className="chat-image-attachment"><DmEmbeddedGif locked={Boolean(message.encrypted)} src={message.imageUrl} onClick={event=>{event.stopPropagation();setPreview(true)}} onContextMenu={event=>{event.preventDefault();event.stopPropagation();setMenu(false);setImageMenu({left:Math.max(8,Math.min(event.clientX,window.innerWidth-222)),top:Math.max(8,Math.min(event.clientY,window.innerHeight-154))})}}/>{message.imageExpiresAt&&<small className="chat-image-expiry">Expires on {new Date(message.imageExpiresAt).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</small>}</div>}<ExtraMessageAttachments message={message} onPreview={setPreview}/>{!message.imageUrl&&message.imageExpiresAt&&<AttachmentExpired/>}</>}
      {reactions.length>0&&<div className="dm-reactions">{reactions.map(reaction=><button type="button" aria-pressed={reaction.reacted} className={reaction.reacted?'active':''} onClick={()=>react(reaction.emoji)} onContextMenu={event=>{event.preventDefault();event.stopPropagation();setReactors(reaction.emoji)}} key={reaction.emoji}>{renderEmoji(reaction.emoji)}<small>{formatNumber(reaction.count)}</small></button>)}{!failedActions&&<button type="button" className="dm-add-reaction" aria-label="Add reaction" onClick={()=>{setPicker(true);setMenu(false)}}><Smile/></button>}</div>}
      {reactors&&<ReactionSheet reactions={reactions} selected={reactors} onSelect={setReactors} renderEmoji={renderEmoji} Avatar={Avatar} userId={user.id} onRemove={react} onClose={()=>setReactors(null)}/>}
    </div>
    {failedActions||(!message.pending&&<MessageHoverBar copyText={message.content||message.imageUrl} as="nav" className="dm-hover-actions" messageKey={`dm-message-${message.id}`} own={own} open={Boolean(menu||picker)} pinned={Boolean(message.pinned)} deleting={deleting} customEmojis={customEmojis} onReact={react} onPickReaction={()=>{setPicker(value=>!value);setMenu(false)}} onReply={()=>onReply(message)} onEdit={()=>{setEditing(true);setMenu(false)}} onForward={()=>onForward(message)} onCopyId={developerMode()?()=>navigator.clipboard?.writeText(String(message.id)):undefined} onCopyLink={()=>navigator.clipboard?.writeText(`${location.origin}${location.pathname}#dm-message-${message.id}`)} onPin={pin} onMore={event=>{const rect=event.currentTarget.getBoundingClientRect();setMenu(value=>value?false:{x:rect.right,y:rect.bottom,alignRight:true,flipY:rect.top});setPicker(false)}} onDelete={own?event=>{setMenu(false);if(event.shiftKey){event.preventDefault();event.stopPropagation();event.currentTarget.blur();void action("DELETE")}else setConfirmDelete(true)}:undefined}/>)}
    {picker&&<EmojiPanel onClose={()=>setPicker(false)} className="dm-message-emoji-picker" groups={emojiGroups} onPick={(emoji,meta)=>{setPicker(false);if(!meta?.gif)react(emoji)}}/>}
    {menu&&<MessageActionMenu anchor={typeof menu==="object"?menu:undefined} className="server-context-menu message-context-menu" onClose={()=>setMenu(false)} onReact={react} reactions={reactions} customEmojis={customEmojis}><div className="context-quick-reactions"><QuickReactions customEmojis={customEmojis} onPick={emoji=>{react(emoji);setMenu(false)}}/></div><button onClick={()=>{setPicker(true);setMenu(false)}}><Smile/>Add reaction</button><hr/>{own&&<button onClick={()=>{setEditing(true);setMenu(false)}}><Pencil/>Edit message</button>}<button onClick={()=>{onReply(message);setMenu(false)}}><Reply/>Reply</button><button onClick={()=>{onForward(message);setMenu(false)}}><Forward/>Forward</button><hr/><button onClick={copy}><Copy/>Copy text</button><button onClick={pin}><Pin/>{message.pinned?'Unpin message':'Pin message'}</button><button onClick={()=>navigator.clipboard?.writeText(`${location.origin}${location.pathname}#dm-message-${message.id}`)}><Link2/>Copy message link</button><button onClick={()=>{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(message.content||attachmentLabel(message.imageUrl)));setMenu(false)}}><Volume2/>Speak message</button>{own&&<><hr/><button className="danger" onClick={()=>{setConfirmDelete(true);setMenu(false)}}><Trash2/>Delete message</button></>}<hr/><button className="danger" onClick={()=>{setMenu(false);window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{directMessageId:message.id,reportedUserId:message.userId,targetName:message.displayName,targetAvatar:message.avatarUrl,targetDate:message.createdAt,targetContent:message.content||'Attachment',revealed:revealedAround(message),title:"Report direct message"}}))}}><Flag/>Report message</button>{developerMode()&&<button onClick={()=>navigator.clipboard?.writeText(String(message.id))}><Snowflake/>Copy message ID</button>}</MessageActionMenu>}
    {profile?.member&&<MobileProfileSheet onClose={()=>setProfile(null)}><aside className={"dm-profile-card"+frameClass(profile.member)+profileThemeClass(profile.member.settings?.profileTheme)} style={{'--profile-accent':safeHex(profile.member.accentColor,'#6c63ff'),...profileThemeStyle(profile.member.settings?.profileTheme),left:profile.left,top:profile.top}}><ProfileEffect id={profile.member.decorations?.effect}/><ProfileFrame id={profile.member.decorations?.frame}/>{profile.member.deleted?<DeletedProfile/>:<><HoverBackground className="dm-profile-banner" src={profile.member.bannerUrl} playAnimation style={url=>url?{background:`url(${url}) center/cover`}:undefined}/><Avatar user={profile.member} decorationLive playAnimation/><ProfileLimitedNotice member={profile.member}/><h2 className="profile-display-name"><span><NameText user={profile.member}/></span><ServerTag userId={profile.member.id} interactive/>{profile.member.bot&&<BotTag verified={profile.member.botVerified}/>}</h2><span className="mini-username-row"><span>{profile.member.username}{profile.member.pronouns&&<> · {profile.member.pronouns}</>}</span><DmProfileBadges user={profile.member}/></span>{profile.member.customStatus&&<ProfileStatusBubble user={profile.member} text={profile.member.customStatus}/>}<ActivityCard userId={profile.member.id} visible={canShowStatus(profile.member)}/><MutualServers userId={profile.member.id} member={profile.member} self={String(profile.member.id)===String(user?.id)}/><DmProfileDetails member={profile.member}/>{profile.member.id===user.id?<button onClick={()=>{openProfileEditorFromSheet(()=>setProfile(null))}}><Pencil/>Edit profile</button>:<MiniProfileMessage member={profile.member} onClose={()=>setProfile(null)} EmojiPanel={EmojiPanel}/>}</>}</aside></MobileProfileSheet>}
    {confirmDelete&&<div className="delete-message-shade" onMouseDown={event=>event.target===event.currentTarget&&setConfirmDelete(false)}><div className="delete-message-modal"><header><h2>Delete message</h2><button onClick={()=>setConfirmDelete(false)}><X/></button></header><p>Delete this message? This can’t be undone.</p><div className="delete-message-preview"><Avatar user={user}/><span><b>{message.displayName}</b><time>{localDate(message.createdAt).toLocaleString()}</time><small>{message.content?<EmojiText text={message.content} emojis={customEmojis}/>:attachmentLabel(message.imageUrl)}</small></span></div><footer><button onClick={()=>setConfirmDelete(false)}>Cancel</button><button autoFocus onClick={async()=>{await action('DELETE');setConfirmDelete(false)}}>Delete</button></footer></div></div>}
    {imageMenu&&<ImageMenu src={message.imageUrl} position={imageMenu} onClose={()=>setImageMenu(null)}/>}
    {preview&&<ImageViewer src={typeof preview==='string'?preview:message.imageUrl} onClose={()=>setPreview(false)}/>}
    {pinConfirm&&<PinMessageDialog message={message} unpin={pinConfirm==="unpin"} onClose={()=>setPinConfirm(false)} onConfirm={()=>action("PATCH",{pinned:pinConfirm==="pin"})}/>}
  </article>
}

const DM_HISTORY_BATCH_SIZE=60,NO_COMMANDS=[];
export function DirectMessageView({socketRef,conversation,user,refreshKey,reloadConversations,onCall,inCall=false,liveCall,sharingInCall=false,onClose,onNewGroup,EmojiPanel,ImageViewer,ImageMenu}){
  const ephemeralMessages=useEphemeralMessages({conversationId:conversation.id});
  const [historyLimit,setHistoryLimit]=React.useState(DM_HISTORY_BATCH_SIZE);
  const historyAnchor=React.useRef(null),historyRequest=React.useRef(null),olderBoundary=React.useRef(null);
  const mobileSheet=useMobileAppSheet();
  const blockedUsers=useBlockedUsers();
  const pendingTexts=React.useRef(new Map()),cacheValidated=React.useRef(null),sendLock=React.useRef(false),loadRevision=React.useRef(0),activeConversation=React.useRef(conversation.id),lastRead=React.useRef(null);activeConversation.current=conversation.id;
  const [storedMessages,setMessages]=React.useState(()=>deviceChats.peek(user.id,'dm:'+conversation.id)?.messages||[]),[searchSheet,setSearchSheet]=React.useState(false),[details,setDetails]=React.useState(false),[editGroup,setEditGroup]=React.useState(false),[inviteOpen,setInviteOpen]=React.useState(false),[leaveConfirm,setLeaveConfirm]=React.useState(false),[memberContext,setMemberContext]=React.useState(null),[memberProfile,setMemberProfile]=React.useState(null),[uploading,setUploading]=React.useState(false),[pendingImage,setPendingImage]=React.useState(null),[pendingImagePreview,setPendingImagePreview]=React.useState(false),[error,setError]=React.useState(''),[composerMenu,setComposerMenu]=React.useState(false),[emojiPicker,setEmojiPicker]=React.useState(false),[mentionIndex,setMentionIndex]=React.useState(0),[forwarding,setForwarding]=React.useState(null),[forwardDestinations,setForwardDestinations]=React.useState([]),[forwardChannels,setForwardChannels]=React.useState([]),[forwardQuery,setForwardQuery]=React.useState('')
  const pickerRequest=React.useRef(0);
  const toggleComposerPicker=tab=>{
    if(emojiPicker===tab){pickerRequest.current++;setEmojiPicker(false);return}
    const request=++pickerRequest.current;
    setComposerMenu(false);
    closeKeyboardBeforePicker(()=>{if(pickerRequest.current===request)setEmojiPicker(tab)});
  };
  // Private messages stay locked in state and in this device's cache; only what is shown is opened.
  const messages=useOpenedMessages(storedMessages,user.id),privateChat=usePrivateChat(conversation,user.id),privateCare=usePrivateCare(conversation,user.id,privateChat.on);
  const refusePrivate=()=>{if(!privateChat.turnedOff)return false;setComposerMenu(false);setEmojiPicker(false);setError('Private chat was turned off. Press OK first if you want to send normal messages.');return true};
  const privately=(conversationId,parts)=>sendPrivately({account:user.id,conversationId,peerId:conversation.members.find(member=>member.id!==user.id)?.id,emojis:emojiGroups.flatMap(group=>group.emojis||[]),...parts,clientMessageId:parts.clientMessageId||clientId()});
  const [removingMember,setRemovingMember]=React.useState(null);
  const closeRemoveMember=React.useCallback(()=>setRemovingMember(null),[]);
  React.useEffect(()=>setRemovingMember(null),[conversation.id]);
  // Typing must not redraw the whole conversation: only DraftScope, around the chat bar, follows every key.
  const draftStore=useChannelDraft(user.id,'dm:'+conversation.id),setDraft=draftStore.set;
  const [replyingTo,setReplyingTo,replyPing,setReplyPing]=useDraftReply(draftStore);
  const dmCommands=useDmCommands(conversation.id,user.id,draftStore);
  const commandFields=React.useRef(null);
  const updateCommandFields=React.useCallback(payload=>{commandFields.current=payload},[]);
  const [unreadCount,setUnreadCount]=React.useState(0),latestReceived=React.useRef(0);
  const listRef=React.useRef(null),fileRef=React.useRef(null),composerRef=React.useRef(null),initialScroll=React.useRef(null),stickToBottomRef=React.useRef(true)
  React.useLayoutEffect(()=>{const id=conversation.id,account=user.id;let cancelled=false;const controller=new AbortController();historyRequest.current=controller;historyAnchor.current=null;setHistoryLimit(DM_HISTORY_BATCH_SIZE);latestReceived.current=0;stickToBottomRef.current=true;initialScroll.current=null;setUnreadCount(0);cacheValidated.current=null;pendingTexts.current.clear();sendLock.current=false;setMessages(deviceChats.peek(account,'dm:'+id)?.messages||[]);void deviceChats.read(account,'dm:'+id).then(saved=>{if(!cancelled&&saved&&cacheValidated.current!==id)setMessages(current=>current.length?current:saved.messages)});return()=>{cancelled=true;controller.abort();++loadRevision.current}},[conversation.id,user.id]);
  const viewedMessages=React.useRef(messages);viewedMessages.current=messages;
  const groupTyping=useGroupMemberTyping(conversation.id,user.id,draftStore);
  React.useEffect(()=>{if(conversation.group)setDetails(!matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches)},[conversation.id,conversation.group]);
  const [pinsOpen,setPinsOpen]=React.useState(false);const pinsPresent=usePinPopoutPresence(pinsOpen,()=>setPinsOpen(false));const pinsAnchor=React.useRef(null);const [detailsSheet,setDetailsSheet]=React.useState(false);React.useEffect(()=>setDetailsSheet(false),[conversation.id]);
  React.useEffect(()=>setPinsOpen(false),[conversation.id]);
  const [deliveryFailure,setDeliveryFailure]=React.useState(null),[deliveryDismissed,setDeliveryDismissed]=React.useState(false),[resending,setResending]=React.useState(false); const resendLock=React.useRef(false);
  const deliveryFailed=(reason,content=draftStore.read(),payload={kind:"text",content,replyToId:replyingTo?.id,replyPing})=>{setDraft(current=>current===content?'':current);setDeliveryDismissed(false);setDeliveryFailure({reason,content,payload,time:Date.now(),conversationId:conversation.id});requestAnimationFrame(()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight})};
  const [emojiGroups,setEmojiGroups]=React.useState([])
  useAttachmentCleanup(pendingImage)
  useLiveDmProfile(setMemberProfile)
  useCloseMiniProfile(React.useCallback(()=>setMemberProfile(null),[]))
  React.useEffect(()=>{fetch('/api/emoji-picker').then(response=>response.json()).then(data=>setEmojiGroups(data.groups||[])).catch(()=>setEmojiGroups([]))},[])
  const markVisibleRead=React.useCallback(async(items)=>{if(!canMarkDmRead(document,dmAtBottom(listRef.current)))return;const last=(items||viewedMessages.current).findLast(item=>!item.pending)?.id||0,key=conversation.id+':'+last;if(lastRead.current===key)return;lastRead.current=key;try{const response=await fetch(`/api/dms/${conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({read:true,lastReadMessageId:last})});if(!response.ok)lastRead.current=null;else if(socketRef?.current?.readyState!==1)void reloadConversations()}catch{lastRead.current=null}},[conversation.id,reloadConversations,socketRef]);
  const queueLoad=React.useMemo(()=>createRefreshQueue(),[conversation.id,user.id]);
  const load=React.useCallback(()=>{const signal=historyRequest.current?.signal;return queueLoad(async()=>{if(signal?.aborted)return;const revision=++loadRevision.current,id=conversation.id;try{const response=await fetchDeviceChat(`/api/dms/${id}/messages`,user.id,'dm:'+id,{signal}),data=await response.json();if(revision!==loadRevision.current||String(activeConversation.current)!==String(id))return;if(!response.ok){if([401,403,404].includes(response.status)){cacheValidated.current=id;void deviceChats.delete(user.id,'dm:'+id);setMessages([])}return}cacheValidated.current=id;
    const received=data.messages||[],latest=Number(received.at(-1)?.id||0);
    const cached=deviceChats.peek(user.id,'dm:'+id)?.messages;
    if(!cached||cached.length!==received.length||cached.some((item,index)=>item!==received[index]))void deviceChats.set(user.id,'dm:'+id,data);
    if(latestReceived.current&&!stickToBottomRef.current){
      const count=received.filter(item=>Number(item.id)>latestReceived.current&&String(item.userId)!==String(user.id)).length;
      if(count)setUnreadCount(current=>current+count);
    }
    latestReceived.current=Math.max(latestReceived.current,latest);
    setMessages(current=>{const ids=new Set(received.map(item=>item.clientMessageId).filter(Boolean)),first=Number(received[0]?.id||0);const retained=!stickToBottomRef.current&&first?current.filter(item=>!item.pending&&Number(item.id)<first):[];return reconcileChatMessages(current,[...retained,...received,...[...pendingTexts.current.values()].filter(item=>!ids.has(item.clientMessageId))])});void markVisibleRead(received);}catch{}})},[conversation.id,user.id,queueLoad,markVisibleRead])
  useLiveEffect(() => { load(); }, [load,refreshKey])
  React.useEffect(()=>{const focus=()=>{if(document.visibilityState!=='hidden')void load()};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);return()=>{window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)}},[load]);
  // Coming back from the drawer or another full-screen view: read the messages at the bottom, if still there.
  React.useEffect(()=>{const back=()=>{const list=listRef.current;if(list&&canMarkDmRead(document,dmAtBottom(list))){setUnreadCount(0);void markVisibleRead()}};window.addEventListener('mooted-mobile-view-change',back);return()=>window.removeEventListener('mooted-mobile-view-change',back)},[markVisibleRead]);
  React.useEffect(()=>{initialScroll.current=null;setPendingImage(null);setPendingImagePreview(false);setForwarding(null)},[conversation.id])
  React.useEffect(()=>{if(matchMedia('(max-width: 767px), (max-width: 1023px) and (pointer: coarse)').matches)return;const frame=requestAnimationFrame(()=>composerRef.current?.focus({preventScroll:true}));return()=>cancelAnimationFrame(frame)},[conversation.id])
  React.useEffect(()=>{const list=listRef.current;if(!list)return;let height=list.scrollHeight,top=list.scrollTop,intentUntil=0;
    const intent=()=>{intentUntil=performance.now()+250};
    const keyIntent=event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))intent()};
    const rememberPosition=()=>{
      const grew=list.scrollHeight!==height,movedUp=list.scrollTop<top-1;height=list.scrollHeight;top=list.scrollTop;
      // Content loading can itself generate scroll events before our resize
      // observer pins the bottom. Only user scrolling may detach in that case.
      if(!stickToBottomRef.current||movedUp&&(!grew||performance.now()<intentUntil))stickToBottomRef.current=dmAtBottom(list);
      if(dmAtBottom(list)){setUnreadCount(0);void markVisibleRead()}
    };
    list.addEventListener('scroll',rememberPosition,{passive:true});
    for(const type of ['wheel','touchmove','pointerdown'])list.addEventListener(type,intent,{passive:true});
    list.addEventListener('keydown',keyIntent);
    return()=>{list.removeEventListener('scroll',rememberPosition);for(const type of ['wheel','touchmove','pointerdown'])list.removeEventListener(type,intent);list.removeEventListener('keydown',keyIntent)};
  },[conversation.id,markVisibleRead])
  React.useEffect(()=>{const list=listRef.current;if(!list||typeof ResizeObserver==='undefined')return;let frame;const keepBottom=()=>{if(!stickToBottomRef.current||listRef.current!==list||frame!=null)return;frame=requestAnimationFrame(()=>{frame=null;if(listRef.current===list&&stickToBottomRef.current)list.scrollTop=list.scrollHeight})},resizeObserver=new ResizeObserver(keepBottom),mutationObserver=new MutationObserver(records=>{for(const record of records){for(const node of record.removedNodes)if(node.nodeType===1)resizeObserver.unobserve(node);for(const node of record.addedNodes)if(node.nodeType===1)resizeObserver.observe(node)}keepBottom()});resizeObserver.observe(list);Array.from(list.children).forEach(child=>resizeObserver.observe(child));mutationObserver.observe(list,{childList:true});list.addEventListener('load',keepBottom,true);list.addEventListener('loadedmetadata',keepBottom,true);return()=>{list.removeEventListener('load',keepBottom,true);list.removeEventListener('loadedmetadata',keepBottom,true);cancelAnimationFrame(frame);resizeObserver.disconnect();mutationObserver.disconnect()}},[conversation.id])
  React.useLayoutEffect(()=>{const list=listRef.current;if(!list||(!stickToBottomRef.current&&initialScroll.current===conversation.id))return;list.scrollTop=list.scrollHeight;initialScroll.current=conversation.id},[messages.length,messages.at(-1)?.id,conversation.id])
  React.useEffect(()=>{let frame;const scrollBottom=()=>{if(!stickToBottomRef.current||frame!=null)return;frame=requestAnimationFrame(()=>{frame=null;if(listRef.current&&stickToBottomRef.current)listRef.current.scrollTop=listRef.current.scrollHeight})};window.addEventListener('mooted-link-preview-loaded',scrollBottom);return()=>{cancelAnimationFrame(frame);window.removeEventListener('mooted-link-preview-loaded',scrollBottom)}},[])
  React.useEffect(()=>{const dismiss=event=>{if(!event.target.closest('.dm-composer,.dm-composer-popover,.dm-composer-emoji,.emoji-favourite-menu,.mobile-picker-dock')){setComposerMenu(false);setEmojiPicker(false)}};document.addEventListener('mousedown',dismiss);return()=>document.removeEventListener('mousedown',dismiss)},[])
  React.useEffect(()=>{const closePicker=event=>{if(event.target.closest('.dm-composer textarea,.dm-composer .community-composer-rich')){setEmojiPicker(false);setComposerMenu(false)}};document.addEventListener('focusin',closePicker);return()=>document.removeEventListener('focusin',closePicker)},[])
  React.useEffect(()=>{const edit=event=>{if(String(event.detail)===String(conversation.id)&&conversation.ownerId===user.id)setEditGroup(true)};window.addEventListener('mooted-edit-group',edit);return()=>window.removeEventListener('mooted-edit-group',edit)},[conversation.id,conversation.ownerId,user.id])
  React.useEffect(()=>{if(!memberContext&&!memberProfile)return;const dismiss=event=>{if(!event.target.closest('.dm-member-context,.dm-sidebar-profile,.server-tag-popover')){setMemberContext(null);setMemberProfile(null)}};document.addEventListener('mousedown',dismiss);return()=>document.removeEventListener('mousedown',dismiss)},[memberContext,memberProfile])
  React.useEffect(()=>{const update=event=>setMemberProfile(current=>String(current?.member?.id)===String(event.detail?.userId)?{...current,member:{...current.member,online:Boolean(event.detail.online),mobile:Boolean(event.detail.mobile)}}:current);window.addEventListener('mooted-presence-updated',update);return()=>window.removeEventListener('mooted-presence-updated',update)},[])
  React.useEffect(()=>{const escape=event=>{if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||windowInFront(event)||document.querySelector('[aria-modal="true"],.mooted-message-menu,.server-context-menu'))return;event.preventDefault();search.close();stickToBottomRef.current=true;requestAnimationFrame(()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight});const last=messages.filter(item=>!item.pending).at(-1)?.id||0;void fetch(`/api/dms/${conversation.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({read:true,lastReadMessageId:last})}).then(response=>{if(response.ok)reloadConversations()}).catch(()=>{})};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[conversation.id,messages,reloadConversations]);
  const encodeMentions=value=>encodeDmMentions(value,conversation.members)
  // Sends text, locked first in a private chat. If locking fails nothing is sent.
  const postText=async(conversationId,payload)=>{
   const post=body=>fetch(`/api/dms/${conversationId}/messages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(privateChat.turnedOff)throw Error('Private chat was turned off. Press OK first if you want to send normal messages.');
   if(!privateChat.on)return post(payload);
   return privately(conversationId,{clientMessageId:payload.clientMessageId,text:payload.content,replyToId:payload.replyToId});
  };
  const send=async event=>{
   event.preventDefault();if(sendLock.current||event.repeat)return;if(refusePrivate())return;if(dmCommands.command){if(privateChat.on){setError('App commands don’t work in private chats.');return}if(pendingImage){setError('Send attachments separately from app commands.');return}sendLock.current=true;const sentDraft=draftStore.read();try{await dmCommands.run(commandFields.current);if(String(activeConversation.current)===String(conversation.id)){setDraft(current=>current===sentDraft?'':current);setReplyingTo(null);setError('')}}catch(error){if(String(activeConversation.current)===String(conversation.id))setError(error.message)}finally{sendLock.current=false}return}if(pendingImage){sendLock.current=true;try{await upload(pendingImage.file,pendingImage.name)}finally{sendLock.current=false}return}
   const content=prepareOutgoing(encodeMentions(draftStore.read()).trim());if(!content)return;if(content.length>messageLimitFor(user)){messageLengthToast(messageLimitFor(user));return}const key=clientId(),reply=replyingTo,payload={kind:'text',content,clientMessageId:key,replyToId:reply?.id,replyPing},local={...acknowledgedMessage({id:'local-'+key,clientMessageId:key},content,user,reply,replyPing),pending:true};
   // On screen before it is locked: its links and emojis must not be looked up on the server either.
   if(privateChat.on){local.suppressEmbeds=true;keepEmojisPrivate(content)}
   sendLock.current=key;pendingTexts.current.set(key,local);stickToBottomRef.current=true;setMessages(current=>[...current,local]);setDraft('');setReplyingTo(null);setError('');
   try{const response=await postText(conversation.id,payload);const result=await response.json();if(String(activeConversation.current)!==String(conversation.id))return;if(!response.ok)throw Error(result.error||'Please try again in a moment.');++loadRevision.current;pendingTexts.current.delete(key);const plain=acknowledgedMessage({...result,clientMessageId:key},content,user,reply,payload.replyPing),confirmed=result.encrypted?{...plain,content:PRIVATE_PLACEHOLDER,encrypted:result.encrypted,conversationId:conversation.id,replyContent:reply?.encrypted?PRIVATE_PLACEHOLDER:plain.replyContent,replyEncrypted:reply?.encrypted,replyUserId:reply?.userId,replyClientMessageId:reply?.clientMessageId}:plain;setMessages(current=>{let found=false;const next=current.map(item=>{if(item.clientMessageId!==key&&item.id!==result.id)return item;found=true;return item.pending?confirmed:item});return found?next:[...next,confirmed]});const cached=deviceChats.peek(user.id,'dm:'+conversation.id);if(cached&&!cached.messages.some(item=>item.id===result.id))deviceChats.set(user.id,'dm:'+conversation.id,{...cached,messages:[...cached.messages,confirmed]});setDeliveryFailure(null)}catch(error){if(String(activeConversation.current)===String(conversation.id)){pendingTexts.current.delete(key);setMessages(current=>current.filter(item=>item.clientMessageId!==key||!item.pending));deliveryFailed(error.message||'Check your connection and try again.',content,payload)}}finally{if(sendLock.current===key)sendLock.current=false}
  }

  const resendFailed=async()=>{
    if(!deliveryFailure||resendLock.current)return;resendLock.current=true;setResending(true);
    const failed=deliveryFailure,payload=failed.payload||{kind:'text',content:failed.content};
    try{let options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},suffix='';
      if(payload.kind==='image'){const body=new FormData();for(const item of payload.items||[{file:payload.file,name:payload.filename||payload.file.name}])body.append('image',item.file,item.name);body.append('caption',payload.caption||'');if(payload.replyToId)body.append('replyToId',payload.replyToId);options={method:'POST',body};suffix='/image'}
      if(refusePrivate())return;
      const response=payload.kind==='image'?privateChat.on?await privately(failed.conversationId,{clientMessageId:payload.clientMessageId,text:payload.caption,items:payload.items,replyToId:payload.replyToId}):await fetch(`/api/dms/${failed.conversationId}/messages${suffix}`,options):await postText(failed.conversationId,payload);
      if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||'Please try again in a moment.')}
      setDeliveryFailure(current=>current===failed?null:current);if(payload.kind==='image'){setPendingImage(null);setPendingImagePreview(false)}await load();
    }catch(e){setDeliveryFailure(current=>current===failed?{...current,reason:e.message}:current);setDeliveryDismissed(false)}finally{resendLock.current=false;setResending(false)}
  };
  const stageImage=file=>{if(!file||refusePrivate())return;const mediaError=chatMediaError(file,user);if(mediaError){setError(mediaError);return}setPendingImage(current=>appendAttachment(current,file));setComposerMenu(false);setEmojiPicker(false);setError('')}
  const upload=async(file,filename=file?.name)=>{if(!file||refusePrivate())return;setUploading(true);const draft=draftStore.read(),body=new FormData();for(const item of attachmentItems(pendingImage))body.append('image',item.file,item.name);body.append('caption',encodeMentions(draft));if(replyingTo?.id)body.append('replyToId',String(replyingTo.id));let response=null,problem='';const privateId=clientId(),items=attachmentItems(pendingImage);try{response=privateChat.on?await privately(conversation.id,{clientMessageId:privateId,text:encodeMentions(draft),items,replyToId:replyingTo?.id}):await fetch(`/api/dms/${conversation.id}/messages/image`,{method:'POST',body})}catch(error){if(privateChat.on)problem=error.message}setUploading(false);if(fileRef.current)fileRef.current.value='';if(response?.ok){setDeliveryFailure(null);setDraft('');setReplyingTo(null);setPendingImage(null);setPendingImagePreview(false);await load()}else deliveryFailed((response&&(await response.json().catch(()=>({}))).error)||problem||'Please try uploading the image again.',draft||filename||'Image attachment',{kind:'image',file,filename,items,clientMessageId:privateId,caption:encodeMentions(draft),replyToId:replyingTo?.id})}
  const sendGif=async(gif,sticker=null)=>{if(!gif?.url&&!sticker||refusePrivate())return;setUploading(true);setEmojiPicker(false);const draft=draftStore.read();let response;try{response=privateChat.on?await privately(conversation.id,{...(sticker?{sticker}:{gif:gif.url,text:encodeMentions(draft)}),replyToId:replyingTo?.id}):await fetch(`/api/dms/${conversation.id}/messages/${sticker?'sticker':'gif'}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...(sticker?{stickerId:sticker.id}:{url:gif.url,caption:encodeMentions(draft)}),replyToId:replyingTo?.id})})}catch(error){setUploading(false);setError(error.message||'Check your connection and try again.');return}setUploading(false);if(response.ok){setDeliveryFailure(null);if(!sticker)setDraft('');setReplyingTo(null);await load();const bottom=()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight};requestAnimationFrame(bottom);setTimeout(bottom,150);setTimeout(bottom,500)}else setError((await response.json()).error||(sticker?'Could not send that sticker.':'Could not send GIF.'))}
  const reply=React.useCallback(message=>{setReplyingTo(message);setReplyPing(String(message.userId)!==String(user.id));requestAnimationFrame(()=>focusForReply(composerRef.current))},[user.id,setReplyingTo,setReplyPing]);
  useQuickReply({messages,replyingTo,elementId:message=>'dm-message-'+message.id,skip:message=>blockedUsers.has(String(message.userId)),ready:()=>Boolean(composerRef.current),onReply:reply,onClear:()=>setReplyingTo(null)});
  const openForward=React.useCallback(async message=>{if(message.encrypted){setError('Private messages can’t be forwarded.');return}setForwarding(message);setForwardQuery('');const [dms,targets]=await Promise.all([fetch('/api/dms').then(r=>r.json()).catch(()=>({})),fetch('/api/forward-destinations').then(r=>r.json()).catch(()=>({}))]);setForwardDestinations(dms.conversations||[]);setForwardChannels((targets.destinations||[]).filter(item=>item.type==='channel'))},[]);
  const others=conversation.members.filter(member=>member.id!==user.id),title=titleFor(conversation,user.id)
  const deletedPeer=!conversation.group&&others.some(member=>member.deleted);
  const official=!conversation.group&&others[0]?.botVerified===2,notes=Boolean(conversation.notes);
  const profilePanel=useDmProfilePanel(),dmBanners=useChatPref('dmBanners');
  // Notes show your own banner, or your picture when you have none.
  const welcomeBanner=dmBanners&&(notes?user.bannerUrl||user.avatarUrl:!conversation.group&&others[0]?.bannerUrl)||'';
  const welcomeBannerView=welcomeBanner&&<HoverBackground className={`dm-welcome-banner${notes&&!user.bannerUrl?' from-picture':''}`} src={welcomeBanner} playAnimation style={url=>url?{backgroundImage:`url(${JSON.stringify(url)})`}:undefined}/>;
  const profileButton=profilePanel.fits&&!mobileSheet&&!conversation.group&&!deletedPeer&&Boolean(others[0]);
  const [voiceTarget,setVoiceTarget]=React.useState(null);
  const canSendVoice=!official&&!privateChat.turnedOff&&!(!conversation.group&&others[0]&&(others[0].deleted||blockedUsers.has(String(others[0].id))));
  const openVoiceRecorder=()=>{if(!canSendVoice)return;setComposerMenu(false);setEmojiPicker(false);setVoiceTarget(current=>current||{id:conversation.id,reply:replyingTo})};
  useVoiceMessageShortcut(openVoiceRecorder);
  const sendVoice=async file=>{const target=voiceTarget;let problem='';if(privateChat.on)try{const response=await privately(target.id,{items:[{file,name:file.name}],replyToId:target.reply?.id});if(!response.ok)problem=(await response.json().catch(()=>({}))).error||'Could not send your voice message. Try again.'}catch(error){problem=error.message||'Check your connection and try again.'}else problem=await uploadVoiceMessage(`/api/dms/${target.id}/messages/image`,file,{replyToId:target.reply?.id});if(problem)return problem;if(String(activeConversation.current)===String(target.id)){setReplyingTo(current=>current===target.reply?null:current);stickToBottomRef.current=true;await load()}return ''};
  const resetMentionIndex=React.useCallback(()=>setMentionIndex(0),[]),composerEmojis=React.useMemo(()=>emojiGroups.flatMap(group=>group.emojis||[]),[emojiGroups]);
  const composerParts=mentions=>{
  const mentionMatch=mentions.match,mentionQuery=(mentionMatch?.[1]||'').toLowerCase(),mentionOptions=mentionMatch?conversation.members.filter(member=>`${member.displayName} ${member.username}`.toLowerCase().includes(mentionQuery)).slice(0,3):[]
  const chooseMention=member=>{if(!member)return;mentions.choose(`<@${member.publicId||member.id}>`);setMentionIndex(0)}
  const mentionKeyDown=event=>{if(!mentionOptions.length)return false;if(event.key==='ArrowDown'){event.preventDefault();setMentionIndex(value=>(value+1)%mentionOptions.length);return true}if(event.key==='ArrowUp'){event.preventDefault();setMentionIndex(value=>(value-1+mentionOptions.length)%mentionOptions.length);return true}if(event.key==='Enter'||event.key==='Tab'){event.preventDefault();chooseMention(mentionOptions[mentionIndex]);return true}if(event.key==='Escape'){event.preventDefault();mentions.cancel();return true}return false}
  return {mentionOptions,chooseMention,mentionKeyDown};
  };
  const showMentionNames=value=>String(value||'').replace(/<@(\d+)>/g,(token,id)=>{const member=conversation.members.find(item=>String(item.publicId||item.id)===id||String(item.id)===id);return member?`@${member.username}`:token})
  // The same search as in servers, starting with this conversation.
  const search=useServerSearch({conversationId:conversation.id,userId:user.id,searchHere:privateChat.on||storedMessages.some(message=>message.encrypted)?(text,options)=>searchPrivateChat(conversation,user,title,text,options):undefined});
  const submittedSearch=search.submitted;
  const showProfile=profileButton&&profilePanel.open&&!submittedSearch;
  const closeSearchSheet=()=>{search.close();setSearchSheet(false)};
  const jumpToResult=message=>{
    setSearchSheet(false);
    if(message.kind==='dm'&&String(message.conversationId)===String(conversation.id)){void jumpToPin(message);return}
    setPendingJump(message.kind==='dm'?{kind:'dm',placeId:message.conversationId,messageId:message.id}:{kind:'channel',placeId:message.channelId,messageId:message.id});
    if(message.kind!=='dm')window.dispatchEvent(new CustomEvent('mooted-open-cross-server-channel',{detail:{communityId:message.communityId,id:message.channelId}}));
    else if(message.hidden&&message.peerId)window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:message.peerId}));
    else window.dispatchEvent(new CustomEvent('mooted-open-conversation',{detail:message.conversationId}));
  };
  const searchResults=submittedSearch&&<ServerSearchResults search={search} Avatar={Avatar} onJump={jumpToResult} renderText={message=><MessageMarkdown text={message.content} emojis={emojiGroups.flatMap(group=>group.emojis||[])} members={String(message.conversationId)===String(conversation.id)?conversation.members:[]}/>}/>;
  const jumpToPin=async message=>{setHistoryLimit(Infinity);setPinsOpen(false);stickToBottomRef.current=false;let element=document.getElementById('dm-message-'+message.id);if(!element){try{const response=await fetch('/api/dms/'+conversation.id+'/messages?around='+message.id),data=await response.json();if(!response.ok)throw Error(data.error||'Could not load that message.');setMessages(data.messages||[])}catch(error){setError(error.message);return}}const jump=()=>{const target=document.getElementById('dm-message-'+message.id);target?.scrollIntoView({behavior:'auto',block:'center'});target?.classList.add('inbox-jump-highlight');setTimeout(()=>target?.classList.remove('inbox-jump-highlight'),1800)};requestAnimationFrame(()=>requestAnimationFrame(jump));};
  React.useEffect(()=>{const target=takePendingJump('dm',conversation.id);if(target)setTimeout(()=>void jumpToPin({id:target.messageId}),350)},[conversation.id]);
  const hasOlderMessages=messages.length>historyLimit;
  React.useEffect(()=>{
    const list=listRef.current,boundary=olderBoundary.current;
    if(!hasOlderMessages||!list||!boundary)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting||stickToBottomRef.current)return;
      const firstRow=list.querySelector('.dm-message-rich,.blocked-message-group');
      historyAnchor.current=firstRow&&{element:firstRow,top:firstRow.getBoundingClientRect().top};
      observer.disconnect();
      setHistoryLimit(limit=>limit+DM_HISTORY_BATCH_SIZE);
    },{root:list,rootMargin:'80px 0px 0px'});
    observer.observe(boundary);
    return ()=>observer.disconnect();
  },[conversation.id,hasOlderMessages,historyLimit]);
  React.useLayoutEffect(()=>{
    const list=listRef.current,anchor=historyAnchor.current;
    if(list&&anchor?.element.isConnected)list.scrollTop+=anchor.element.getBoundingClientRect().top-anchor.top;
    historyAnchor.current=null;
  },[historyLimit]);
  const callRef=React.useRef(onCall);
  callRef.current=onCall;
  const joinCall=React.useCallback(()=>callRef.current?.('voice'),[]);
  const membersById=React.useMemo(()=>new Map(conversation.members.map(member=>[member.id,member])),[conversation.members]);
  const messageRows=React.useMemo(()=>{
    const history=withEphemeral(messages.slice(-historyLimit),ephemeralMessages);
    const messageProps={replyingToId:replyingTo?.id,members:conversation.members,user,onReload:load,onReply:official?noReply:reply,onForward:openForward,onOpenPins:()=>setPinsOpen(true),onJumpToPin:jumpToPin,EmojiPanel,emojiGroups,ImageViewer,ImageMenu};
    const isBlocked=message=>Boolean(message&&blockedUsers.has(String(message.userId)));
    const dayOf=message=>localDate(message.createdAt).toDateString();
    return history.map((message,index)=>{
      if(message.ephemeral)return <EphemeralMessage key={'ephemeral-'+message.id} message={message} members={conversation.members} ImageViewer={ImageViewer} onMemberClick={(event,member)=>mobileSheet?window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...member,self:String(member.id)===String(user.id)}}})):setMemberProfile({member,left:Math.max(8,Math.min(event.clientX||8,innerWidth-320)),top:Math.max(8,Math.min(event.clientY||8,innerHeight-390))})}/>;
      if(message.call)return <DmCallMessage key={message.id} message={message} onJoin={joinCall}/>;
      const previous=history[index-1],day=dayOf(message),newDay=!previous||dayOf(previous)!==day;
      if(isBlocked(message)){
        if(isBlocked(previous)&&!newDay)return null;
        const blocked=[];
        for(let i=index;isBlocked(history[i])&&dayOf(history[i])===day;i++)blocked.push(history[i]);
        return <BlockedMessages key={'blocked-'+message.id} count={blocked.length}>
          {blocked.map(item=><RichDmMessage key={item.id} {...messageProps} message={item} member={membersById.get(item.userId)}/>)}
        </BlockedMessages>;
      }
      const grouped=!newDay&&!previous.call&&!previous.ephemeral&&!previous.pinTargetId&&!message.replyToId&&!message.forwardedDisplayName&&!message.interactionName&&
        previous.userId===message.userId&&localDate(message.createdAt)-localDate(previous.createdAt)<300_000;
      return <React.Fragment key={message.clientMessageId||message.id}>
        {newDay&&<div className="dm-message-date"><span/>{localDate(message.createdAt).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}<span/></div>}
        <RichDmMessage {...messageProps} message={message} member={membersById.get(message.userId)} grouped={grouped}/>
      </React.Fragment>;
    });
  },[official,replyingTo?.id,historyLimit,messages,ephemeralMessages,blockedUsers,conversation.members,membersById,user,load,reply,openForward,joinCall,EmojiPanel,emojiGroups,ImageViewer,ImageMenu]);
  return <section className={`dm-view dm-view-rich${conversation.group?' group-chat-view':''}${notes?' personal-notes-view':''}${official?' official-dm':''}${submittedSearch?' dm-searching':''}${details&&!submittedSearch&&conversation.group?' members-open':''}${showProfile?' profile-panel-open':''}`}><header>{notes?null:conversation.group?<GroupAvatar conversation={conversation} className="dm-header-group-picture"/>:<span className="dm-header-avatars" role={!conversation.group?'button':undefined} tabIndex={!conversation.group?0:undefined} aria-label={!conversation.group?'View '+title+' profile':undefined} onClick={()=>{if(mobileSheet){setDetailsSheet(true);return}if(!conversation.group&&others[0])window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:others[0]}}))}} onKeyDown={event=>{if(!conversation.group&&others[0]&&(event.key==='Enter'||event.key===' ')){event.preventDefault();if(mobileSheet){setDetailsSheet(true);return}window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:others[0]}}))}}}>{others.slice(0,2).map(member=><Avatar user={member} key={member.id}/>)}</span>}{conversation.group?<button className="dm-group-title" title={mobileSheet?undefined:"Edit group"} onClick={()=>mobileSheet?setDetailsSheet(true):setEditGroup(true)}>{mobileSheet?<span>{title}</span>:title}{mobileSheet&&<ChevronRight className="dm-header-name-chevron" aria-hidden="true"/>}</button>:<button className="dm-header-profile-name" onClick={()=>mobileSheet?setDetailsSheet(true):!conversation.group&&others[0]&&window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:others[0]}}))}>{mobileSheet?<span>{title}</span>:title}{mobileSheet&&<ChevronRight className="dm-header-name-chevron" aria-hidden="true"/>}</button>}{!conversation.group&&Boolean(others[0]?.bot)&&<BotTag verified={others[0].botVerified}/>}<i/>{!deletedPeer&&!official&&!notes&&<><button className="dm-header-icon" title="Start voice call" aria-label="Start voice call" onClick={()=>onCall?.('voice')}><Phone fill="currentColor"/></button><button className="dm-header-icon" title="Start video call" aria-label="Start video call" onClick={()=>onCall?.('video')}><Video fill="currentColor"/></button></>}{privateChat.available&&!deletedPeer&&!official&&others[0]&&!others[0].bot&&<PrivateChatButton care={privateCare} chat={privateChat} conversation={conversation} account={user.id} name={title} onChanged={reloadConversations}/>}<button ref={pinsAnchor} type="button" title="Pinned messages" aria-label="Pinned messages" aria-expanded={pinsOpen} className={`dm-header-icon dm-header-pin${pinsOpen?' active':''}`} onClick={()=>setPinsOpen(value=>!value)}><Pin fill="currentColor"/></button>{!conversation.group&&!deletedPeer&&!mobileSheet&&onNewGroup&&others[0]&&!others[0].bot&&<button type="button" className="dm-header-icon" title="Create group DM" aria-label="Create group DM" onClick={()=>onNewGroup(others[0].id)}><UserPlus fill="currentColor"/></button>}{conversation.group&&<button type="button" className="dm-header-icon" title="Add people" aria-label="Add people to group" onClick={()=>setInviteOpen(true)}><UserPlus fill="currentColor"/></button>}{conversation.group&&<button title="Members" className={`dm-header-icon${details?' active':''}`} onClick={()=>setDetails(value=>!value)}><Users fill="currentColor"/></button>}{profileButton&&<button type="button" title={profilePanel.open?'Hide user profile':'Show user profile'} aria-label={profilePanel.open?'Hide user profile':'Show user profile'} aria-pressed={profilePanel.open} className={`dm-header-icon${profilePanel.open?' active':''}`} onClick={profilePanel.toggle}><ProfilePanelIcon/></button>}{mobileSheet?<button type="button" className="mobile-search-launch" aria-label="Search messages" onClick={()=>setSearchSheet(true)}><Search size={20}/></button>:<ServerSearchBox search={search} members={conversation.members} userId={user.id} Avatar={Avatar} onFocus={()=>setPinsOpen(false)}/>}<InboxButton/></header>{!notes&&<DmCallPanel conversation={conversation} onJoin={()=>onCall?.('voice')} inCall={inCall} liveCall={liveCall} sharing={sharingInCall}/>}{pinsPresent&&<DmPins account={user.id} closing={!pinsOpen} conversationId={conversation.id} anchor={pinsAnchor.current} refreshKey={messages.filter(message=>message.pinned).map(message=>message.id).join(',')} onClose={()=>setPinsOpen(false)} onJump={jumpToPin}/>}
    {unreadCount>0&&<div className="community-unread-banner dm-unread-banner">
      <b>{unreadCount} new message{unreadCount===1?'':'s'}</b>
      <button type="button" onClick={()=>{
        stickToBottomRef.current=true;
        if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight;
        setUnreadCount(0);
        void markVisibleRead();
      }}>Jump to Present</button>
    </div>}
    <div className="dm-messages" ref={listRef} onClickCapture={official?openOfficialLink:undefined}>{!hasOlderMessages&&(conversation.group ? <div className={`dm-welcome group-welcome${messages.length ? '' : ' group-welcome-empty'}`}>
      <GroupAvatar conversation={conversation}/>
      <h1>{title}</h1>
      <p>Welcome to <strong>{title}</strong>. {messages.length ? 'This is the start of your group conversation.' : 'Add friends to get the conversation going.'}</p>
      <div className="group-welcome-actions">
        {conversation.ownerId===user.id&&<button type="button" onClick={()=>setEditGroup(true)}><Pencil/>Edit group</button>}
        <button type="button" className="group-welcome-invite" onClick={()=>setInviteOpen(true)}><UserPlus/>Add friends</button>
      </div>
    </div> :notes?<div className={`dm-welcome notes-welcome${welcomeBanner?' has-banner':''}`}>{welcomeBannerView}<Avatar user={{...user,online:undefined}} playAnimation/><h1>{title}</h1><p>A private place to keep reminders, links and files. Only you can see what you write here.</p></div>:official?<OfficialDmWelcome member={others[0]} Avatar={Avatar}/>:<div className={`dm-welcome${welcomeBanner?' has-banner':''}`}>{welcomeBannerView}<Avatar user={others[0]||user}/><h1>{title}{!conversation.group&&Boolean(others[0]?.bot)&&<BotTag verified={others[0].botVerified}/>}</h1>{!conversation.group&&others[0]&&<span className="dm-intro-username">{others[0].username}</span>}<p>{conversation.group?`This is the beginning of the ${title} group.`:<>Your chat with <strong>{title}</strong> starts here.</>}</p>{!conversation.group&&others[0]&&<DmIntroActions key={others[0].id} member={others[0]} conversationId={conversation.id}/>}</div> )}{hasOlderMessages&&<div ref={olderBoundary} className="dm-history-boundary" aria-hidden="true"/>}{messageRows}{deliveryFailure&&deliveryFailure.conversationId===conversation.id&&<RichDmMessage message={{id:`failed-${deliveryFailure.time}`,userId:user.id,displayName:user.displayName,avatarUrl:user.avatarUrl,content:deliveryFailure.content||'Attachment',suppressEmbeds:privateChat.on||privateChat.turnedOff,createdAt:new Date(deliveryFailure.time).toISOString()}} member={conversation.members.find(item=>item.id===user.id)||user} members={conversation.members} user={user} onReload={load} onReply={reply} onForward={openForward} EmojiPanel={EmojiPanel} emojiGroups={emojiGroups} ImageViewer={ImageViewer} ImageMenu={ImageMenu} failedActions={<nav className="dm-failed-actions"><button type="button" disabled={resending} title="Resend message" aria-label="Resend message" onClick={resendFailed}><RotateCcw/></button><button type="button" disabled={resending} title="Delete failed message" aria-label="Delete failed message" onClick={()=>setDeliveryFailure(null)}><Trash2/></button></nav>}/>}{deliveryFailure&&deliveryFailure.conversationId===conversation.id&&!deliveryDismissed&&<DmDeliveryNotice failure={deliveryFailure} user={user} onDismiss={()=>setDeliveryDismissed(true)}/>}</div>
    {mobileSheet?searchSheet&&<MobileAppSheet title="Search messages" kind="search" onClose={closeSearchSheet}><ServerSearchBox search={search} members={conversation.members} userId={user.id} Avatar={Avatar} autoFocus/>{!search.open&&searchResults}</MobileAppSheet>:searchResults&&<aside className="dm-search-results" aria-label="Search results">{searchResults}</aside>}

    {error&&<div className="dm-send-error">{error}<button onClick={()=>setError('')}><X/></button></div>}
    {notes?<div className="community-composer-status dm-typing-status" aria-hidden="true"/>:<DmTyping key={`typing-${conversation.id}`} conversationId={conversation.id} userId={user.id} draftStore={draftStore} socketRef={socketRef} Avatar={Avatar}/>}
    {privateChat.available&&<PrivateChatBar care={privateCare} key={`private-${conversation.id}`} chat={privateChat} conversation={conversation} account={user.id} name={title} onChanged={reloadConversations}/>}
    {pendingImage&&<AttachmentDrafts draft={pendingImage} onChange={setPendingImage} onPreview={setPendingImagePreview}/>}
    {replyingTo&&<div className="community-replying-bar dm-replying-bar"><span>Replying to <b>{replyingTo.displayName}</b></span>{!notes&&<button type="button" className={`reply-ping-toggle${replyPing?' active':''}`} aria-pressed={replyPing} aria-label="Mention them in this reply" onClick={()=>setReplyPing(value=>!value)}><AtSign/>{replyPing?'On':'Off'}</button>}<button type="button" className="reply-cancel" aria-label="Cancel reply" onClick={()=>setReplyingTo(null)}><X/></button></div>}
    {official?<OfficialDmNotice/>:deletedPeer?<div className="blocked-dm-composer">You can no longer message this account.</div>:!conversation.group&&others[0]&&blockedUsers.has(String(others[0].id))?<BlockedDmComposer member={others[0]}/>:<DraftScope store={draftStore} onMentionQuery={resetMentionIndex}>{(draft,mentions)=>{const {mentionOptions,chooseMention,mentionKeyDown}=composerParts(mentions);return <form className="community-composer dm-composer notes-composer" onSubmit={send}><button type="button" className="composer-attachment-trigger" title="Open menu" aria-label="Open attachments" aria-expanded={composerMenu} onMouseDown={event=>event.preventDefault()} onClick={()=>{setComposerMenu(value=>!value);setEmojiPicker(false)}}><Plus/></button><CommunityComposerInput inputRef={composerRef} value={draft} commands={privateChat.on?NO_COMMANDS:dmCommands.commands} commandUserId={user.id} selectedCommandApp={dmCommands.selected} onCommandFieldsChange={updateCommandFields} suggestUrl={conversation?.id?`/api/dms/${conversation.id}/autocomplete`:undefined} onCommandSelect={dmCommands.select} onEditLast={()=>editLastMessage('dm')} onEscape={()=>{if(!replyingTo)return false;setReplyingTo(null);return true}} onSubstitute={command=>substituteLastMessage('dm',command)} onChange={value=>{const list=listRef.current;stickToBottomRef.current=!list||list.scrollHeight-list.scrollTop-list.clientHeight<48;setDraft(value)}} placeholder={uploading?'Uploading attachment…':notes?'Write a note':privateChat.on?`Private message to ${title}`:`Message ${title}`} onVoice={canSendVoice&&!pendingImage?openVoiceRecorder:undefined} disabled={uploading} autoFocusKey={conversation.id} members={conversation.members} Avatar={Avatar} emojis={composerEmojis} onMentionKeyDown={mentionKeyDown} mentions={mentions} onPasteImage={stageImage}/><ComposerLengthCounter value={draft} limit={messageLimitFor(user)}/>{mentionOptions.length>0&&<div className="dm-mention-picker"><header>MEMBERS</header>{mentionOptions.map((member,index)=><button type="button" className={index===mentionIndex?'active':''} key={member.id} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setMentionIndex(index)} onClick={()=>chooseMention(member)}><Avatar user={member} className="mention-picker-avatar"/><span><b>{member.displayName}</b><small>@{member.username}</small></span></button>)}</div>}<input ref={fileRef} hidden type="file" accept={CHAT_MEDIA_ACCEPT} multiple onChange={event=>{Array.from(event.target.files||[]).forEach(stageImage);event.target.value=""}}/><TimestampButton editorRef={composerRef} value={draft} onChange={setDraft} disabled={uploading} onOpen={()=>{setEmojiPicker(false);setComposerMenu(false)}}/><button type="button" className={`composer-gif-button${emojiPicker==='gifs'?' composer-picker-active':''}`} aria-pressed={emojiPicker==='gifs'} aria-label="GIFs" data-composer-tooltip="GIFs" onPointerDown={blurComposerKeyboard} onClick={()=>toggleComposerPicker('gifs')}><ComposerGifIcon/></button><button type="button" className={`composer-gif-button composer-sticker-button${emojiPicker==='stickers'?' composer-picker-active':''}`} aria-pressed={emojiPicker==='stickers'} aria-label="Stickers" data-composer-tooltip="Stickers" onPointerDown={blurComposerKeyboard} onClick={()=>toggleComposerPicker('stickers')}><ComposerStickerIcon/></button><button type="button" className={`composer-emoji-button${emojiPicker==='emoji'?' composer-picker-active':''}`} aria-pressed={emojiPicker==='emoji'} aria-label="Emoji" data-composer-tooltip="Emoji" onPointerDown={blurComposerKeyboard} onClick={()=>toggleComposerPicker('emoji')}><ComposerEmojiIcon/></button>{composerMenu&&<div className="notes-plus-menu dm-composer-popover"><button type="button" onClick={()=>{fileRef.current?.click();setComposerMenu(false)}}><ComposerImageIcon/>Upload file</button><VoiceMessageMenuItem user={user} onClick={openVoiceRecorder}/><TimestampMenuItem editorRef={composerRef} onClick={()=>setComposerMenu(false)}/><button type="button" disabled title="Gifts are not available yet"><Crown/>Send a gift</button></div>}</form>}}</DraftScope>}
    {voiceTarget&&<VoiceMessageRecorder user={user} onSend={sendVoice} onClose={()=>setVoiceTarget(null)}/>}
    {emojiPicker&&<EmojiPanel onClose={()=>setEmojiPicker(false)} initialTab={emojiPicker} onTabChange={setEmojiPicker} className="dm-composer-emoji" stickers groups={emojiGroups} onPick={(emoji,meta)=>{if(meta?.sticker)return sendGif(null,meta.sticker);if(meta?.gif)return sendGif(meta.gif);if(insertIntoCommand(emoji))return setEmojiPicker(false);if(!insertIntoComposer(composerRef.current,emoji))setDraft(value=>`${value}${emoji}`);setEmojiPicker(false)}}/>}
    {showProfile&&<DmProfilePanel key={`profile-${others[0].id}`} member={others[0]} Avatar={Avatar}/>}
    {details&&!submittedSearch&&conversation.group&&<aside className="dm-details dm-group-members-panel"><div className="dm-group-member-list">{[true,false].map(online=>{const members=conversation.members.filter(member=>Boolean(member.online)===online).sort((a,b)=>a.displayName.localeCompare(b.displayName));return members.length>0&&<section key={String(online)}><h3>{online?"Online":"Offline"} — {members.length}</h3>{members.map(member=><div className={`dm-detail-member${member.online?'':' member-offline'}${nameplateClass(member)}`} role="button" tabIndex={0} onKeyDown={event=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();event.currentTarget.click()}}} key={member.id} onClick={event=>{const rect=event.currentTarget.getBoundingClientRect();setMemberContext(null);if(mobileSheet){window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...member,self:String(member.id)===String(user.id)}}}));return}setMemberProfile({member,left:Math.max(8,rect.left-310),top:Math.max(8,Math.min(rect.top,innerHeight-390))})}} onContextMenu={event=>{event.preventDefault();event.stopPropagation();const width=218,height=member.id===user.id?80:conversation.ownerId===user.id?188:112,gap=4,left=event.clientX+gap+width<=innerWidth-8?event.clientX+gap:event.clientX-width-gap,top=event.clientY+gap+height<=innerHeight-8?event.clientY+gap:event.clientY-height-gap;setMemberContext({member,left:Math.max(8,left),top:Math.max(8,top)})}}><Nameplate id={member.decorations?.nameplate}/><Avatar user={member} typing={groupTyping[member.id]>Date.now()}/><span><b><span className="gc-member-name"><NameText user={member}/></span><ServerTag userId={member.id}/>{member.id===conversation.ownerId&&<OwnerCrown type="group"/>}</b>{canShowStatus(member)&&member.customStatus&&<small title={member.customStatus}><StatusText text={member.customStatus}/></small>}</span></div>)}</section>})}</div><button className="dm-invite-group-button" onClick={()=>setInviteOpen(true)}><UserPlus/>Invite to Group DM</button></aside>}
    {memberProfile&&<MobileProfileSheet onClose={()=>setMemberProfile(null)}><aside className={"dm-sidebar-profile dm-member-profile-card"+frameClass(memberProfile.member)+profileThemeClass(memberProfile.member.settings?.profileTheme)} style={{left:memberProfile.left,top:memberProfile.top,'--profile-accent':safeHex(memberProfile.member.accentColor,'#625bea'),...profileThemeStyle(memberProfile.member.settings?.profileTheme)}}><ProfileEffect id={memberProfile.member.decorations?.effect}/><ProfileFrame id={memberProfile.member.decorations?.frame}/>{memberProfile.member.deleted?<DeletedProfile/>:<><HoverBackground className="dm-member-profile-banner" src={memberProfile.member.bannerUrl} playAnimation style={url=>url?{background:`url(${url}) center/cover`}:undefined}/><Avatar user={memberProfile.member} decorationLive playAnimation/><button aria-label="Close profile" onClick={()=>setMemberProfile(null)}><X/></button><ProfileLimitedNotice member={memberProfile.member}/><h2 className="profile-display-name"><span><NameText user={memberProfile.member}/></span><ServerTag userId={memberProfile.member.id} initialTag={memberProfile.member.serverTag} interactive/>{Boolean(memberProfile.member.bot)&&<BotTag verified={memberProfile.member.botVerified}/>}</h2><span className="mini-username-row"><span>{conversation.group?'':'@'}{memberProfile.member.username}{memberProfile.member.pronouns&&` · ${memberProfile.member.pronouns}`}</span><DmProfileBadges user={memberProfile.member}/></span>{memberProfile.member.customStatus&&<ProfileStatusBubble user={memberProfile.member} text={memberProfile.member.customStatus}/>}<ActivityCard userId={memberProfile.member.id} visible={canShowStatus(memberProfile.member)}/><MutualServers userId={memberProfile.member.id} member={memberProfile.member} self={String(memberProfile.member.id)===String(user?.id)}/><DmProfileDetails member={memberProfile.member}/>{memberProfile.member.id===user.id?<button className="dm-sidebar-message" onClick={()=>{openProfileEditorFromSheet(()=>setMemberProfile(null))}}><Pencil/>Edit profile</button>:<MiniProfileMessage member={memberProfile.member} onClose={()=>setMemberProfile(null)} EmojiPanel={EmojiPanel}/>}</>}</aside></MobileProfileSheet>}
    {removingMember&&String(removingMember.conversationId)===String(conversation.id)&&<GroupMemberRemoveDialog member={removingMember.member} groupName={conversation.name} onClose={closeRemoveMember} onRemove={async()=>{const response=await fetch(`/api/dms/${removingMember.conversationId}/members/${removingMember.member.id}`,{method:'DELETE'});if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||'Could not remove this person. Please try again.')}void reloadConversations()}}/>}
    {memberContext&&<div className="server-context-menu dm-member-context" style={{left:memberContext.left,top:memberContext.top}} onMouseDown={event=>event.stopPropagation()}><button onClick={()=>{const member=memberContext.member;setMemberContext(null);if(mobileSheet){window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...member,self:String(member.id)===String(user.id)}}}));return}setMemberProfile({member,left:Math.max(8,memberContext.left-310),top:Math.max(8,Math.min(memberContext.top,innerHeight-390))})}}><UserRound/>View profile</button>{developerMode()&&<button onClick={()=>{navigator.clipboard?.writeText(String(memberContext.member.publicId||memberContext.member.id));setMemberContext(null)}}><Copy/>Copy user ID</button>}{!memberContext.member.deleted&&memberContext.member.id!==user.id&&<button onClick={()=>{window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:memberContext.member.id}));setMemberContext(null)}}><MessageCircle/>Message</button>}{conversation.ownerId===user.id&&memberContext.member.id!==user.id&&<><hr/><button onClick={async()=>{if(!await confirmDeletion({title:'Transfer ownership',text:<>Are you sure you want to make <b>{memberContext.member.displayName}</b> the owner of this group? You can’t undo this yourself.</>}))return;const response=await fetch(`/api/dms/${conversation.id}/owner`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:memberContext.member.id})});if(response.ok){setMemberContext(null);await reloadConversations()}}}><Crown/>Transfer ownership</button><button className="danger" onClick={()=>{setRemovingMember({member:memberContext.member,conversationId:conversation.id});setMemberContext(null)}}><UserMinus/>Remove from group</button></>}</div>}
    {detailsSheet&&mobileSheet&&<DmDetailsSheet conversation={conversation} user={user} title={title} Avatar={Avatar} GroupAvatar={GroupAvatar} refreshKey={messages.filter(message=>message.pinned).map(message=>message.id).join(',')} reloadConversations={reloadConversations} onClose={()=>setDetailsSheet(false)} onSearch={()=>setSearchSheet(true)} onJumpToPin={jumpToPin} onEditGroup={()=>setEditGroup(true)} onInvite={()=>setInviteOpen(true)} onLeaveGroup={()=>setLeaveConfirm(true)} onCloseDm={()=>onClose?.()}/>}{leaveConfirm&&<GroupLeaveModal conversation={conversation} userId={user.id} onCancel={()=>setLeaveConfirm(false)} onLeave={async silent=>{await onClose({silent});setLeaveConfirm(false)}}/>}
    {inviteOpen&&<GroupInviteModal conversation={conversation} onClose={()=>setInviteOpen(false)} onInvited={reloadConversations}/>}
    {editGroup&&conversation.group&&<GroupEditModal conversation={conversation} onClose={()=>setEditGroup(false)} onSaved={reloadConversations}/>}
    {forwarding&&createPortal(<div className="community-forward-shade" onMouseDown={event=>event.target===event.currentTarget&&setForwarding(null)}><section className="community-forward-dialog"><header><span><Forward/><b>Forward message</b></span><button onClick={()=>setForwarding(null)}><X/></button></header><p>Choose where to send this message.</p>{forwardChannels.length>0&&<label className="forward-destination-search"><Search/><input autoFocus value={forwardQuery} onChange={event=>setForwardQuery(event.target.value)} placeholder="Search servers and channels"/></label>}<div className="community-forward-preview"><Avatar user={forwarding}/><span><b>{forwarding.displayName}</b><small>{forwarding.content?<EmojiText text={forwarding.content} emojis={forwarding.customEmojis}/>:(forwarding.imageUrl?attachmentLabel(forwarding.imageUrl):'Message')}</small></span></div><div className="community-forward-channels">{forwardDestinations.map(destination=><button key={destination.id} onClick={async()=>{const response=await fetch(`/api/dm-messages/${forwarding.id}/forward`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({conversationId:destination.id})});setForwarding(null);window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:response.ok?'Message forwarded':'Could not forward message',tone:response.ok?'success':'warning',message:response.ok?`Sent to ${titleFor(destination,user.id)}`:'Try again later.'}}));if(response.ok&&String(destination.id)===String(conversation.id))await load()}}><MessageCircle/><span><b>{titleFor(destination,user.id)}</b></span><small>Forward</small></button>)}{forwardChannels.filter(channel=>!forwardQuery.trim()||`${channel.name} ${channel.communityName}`.toLowerCase().includes(forwardQuery.trim().toLowerCase())).map(channel=><button key={'channel-'+channel.id} onClick={async()=>{const response=await fetch(`/api/dm-messages/${forwarding.id}/forward`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({destinationType:'channel',channelId:channel.id})});const data=response.ok?null:await response.json().catch(()=>({}));setForwarding(null);window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:response.ok?'Message forwarded':'Could not forward message',tone:response.ok?'success':'warning',message:response.ok?`Sent to #${channel.name} in ${channel.communityName}`:data?.error||'Try again later.'}}))}}><span className="forward-destination-icon">{channel.iconUrl?<img src={channel.iconUrl} alt=""/>:<Hash/>}</span><span><b>#{channel.name}</b><small>{channel.communityName}</small></span><small>Forward</small></button>)}</div></section></div>,document.body)}
    {pendingImagePreview&&pendingImage&&<ImageViewer src={typeof pendingImagePreview==='string'?pendingImagePreview:pendingImage.url} onClose={()=>setPendingImagePreview(false)}/>}
  </section>
}
