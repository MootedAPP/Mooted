// One message in a server channel.
import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight, X, Heart, Plus, Pin, Trash2, Pencil, Smile, Reply, Forward, Copy, MailOpen, Link2, Snowflake, Flag} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {ExtraMessageAttachments} from '../message-attachments.jsx';
import {welcomeTemplate} from '../welcome-messages.js';
import {messageDoubleClicked} from '../chat-prefs.js';
import MessageMarkdown, {EmojiImage} from '../message-markdown.jsx';
import {ReplyPreviewText} from '../reply-preview.jsx';
import {EmojiText, useReactionEmojis} from '../emoji-text.jsx';
import {stableMessage} from '../stable-message.jsx';
import {MessageHoverBar} from '../message-hover-bar.jsx';
import {localDate} from '../local-date.js';
import {MessageEditor} from '../message-editor.jsx';
import {saveMessageEdit} from '../message-edit.js';
import {PollCard, PollClosedNotice} from '../poll.jsx';
import {NameText} from '../name-style.jsx';
import {memberRoleColour, roleColourStyle} from '../role-colour.js';
import {MemberRoleIcon} from '../role-icon.jsx';
import {formatMessageTime} from '../message-time.js';
import {developerMode} from '../developer-mode.js';
import {formatDateTime, formatTime} from '../date-format.js';
import {noticeTime, PinChatNotice, PinMessageDialog} from '../pin-message.jsx';
import {useEditableMessage} from '../edit-last-message.js';
import {ReportDialog} from '../report-dialog.jsx';
import {ServerTag} from '../server-tags.jsx';
import {BotTag} from '../bot-verification.jsx';
import {Twemoji} from '../twemoji.jsx';
import {reactionEmojiName} from '../reaction-emoji.js';
import {ChatMedia} from '../chat-video.jsx';
import {canManageChatMessages} from '../channel-ui-permissions.js';
import {MessageSticker} from '../sticker-ui.jsx';
import {isSticker} from '../stickers.js';
import {MessageActionMenu, QuickReactions} from '../message-action-menu.jsx';
import {ReactionSheet, useInstantReactions} from '../reactions.jsx';
import {attachmentLabel} from '../voice-message-format.js';
import {AttachmentExpired} from '../plus-ui.jsx';
import {messageLimitFor} from '../plus-perks.js';
import {loadGifFavourites, subscribeGifFavourites, setGifFavouriteLocally, isGifFavourite} from '../gif-favourites.js';
import LinkPreviews from '../link-preview.jsx';
import {MessageComponents, ThinkingIndicator, UsedCommand} from '../bot-interactions.jsx';
import {visibleMessageText} from '../gif-message.js';
import {UserAvatar} from './user-avatar.jsx';
import {ImageContextMenu, ImageLightbox} from './images.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';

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

// Welcome message posted when somebody joins: a random line with their name, in the same style as the poll and pin notices.
function JoinSystemMessage({message,user,idPrefix,onProfile,onDelete}){
  const name=message.displayName||message.username||'Someone',[before,after]=welcomeTemplate(message.system?.template).split('{user}');
  return <article id={`${idPrefix}-${message.id}`} className="poll-closed-notice">
    <ArrowRight className="poll-closed-icon" aria-hidden="true"/>
    <div>{before}<button type="button" onClick={event=>onProfile?.(event,{id:message.userId,displayName:message.displayName,username:message.username,avatarUrl:message.avatarUrl,bot:message.bot,botVerified:message.botVerified})}>{name}</button>{after}<time title={formatDateTime(message.createdAt)}>{noticeTime(message.createdAt,formatTime(message.createdAt))}</time></div>
    {onDelete&&<button type="button" className="poll-closed-delete" aria-label="Delete welcome message" title="Delete" onClick={onDelete}><Trash2/></button>}
  </article>;
}
export const CommunityMessage=stableMessage(CommunityMessageContent,["reload","onProfile","onMarkUnread","onReply","onForward","onOpenPins"]);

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
  const moveEdit=useEditableMessage({scope:'community:'+apiBase,message,enabled:own&&!localOnly&&!message.pending&&!message.failed&&!message.system&&!deleting,save:async value=>{await saveMessageEdit(`${apiBase}/${message.id}`,value);await reload?.()},start:()=>{setContent(message.content);setMenu(null);setEditing(true);requestAnimationFrame(()=>document.getElementById(`${idPrefix}-${message.id}`)?.scrollIntoView?.({block:'nearest'}))}});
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
  React.useEffect(()=>{if(!deleteOpen)return;const escape=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setDeleteOpen(false)}};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true)},[deleteOpen]);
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
          <MessageEditor onMove={moveEdit} className="community-message-edit" emojis={customEmojis} members={members} channels={channels} roles={roles} massMentions={Boolean(permissions?.mentionEveryone)} maxLength={messageLimitFor(user)} value={content} original={message.content||""} onChange={setContent} onCancel={()=>{setContent(message.content||"");setEditing(false)}} onSave={async value=>{await saveMessageEdit(`${apiBase}/${message.id}`,value);await reload();setEditing(false)}}/>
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
      {!localOnly&&<MessageHoverBar copyText={message.content||message.imageUrl} className="community-message-actions" messageKey={`${idPrefix}-${message.id}`} own={own} open={Boolean(menu||emojiOpen)} pinned={Boolean(message.pinned)} deleting={deleting} customEmojis={customEmojis}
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

// Right-click on a name or picture in chat: the same menu as in the member list. On phones a hold still opens the message's options.
const openAuthorMenu = (event, message) => {
  if (message.webhook || !matchMedia("(pointer:fine)").matches) return;
  const opened = !window.dispatchEvent(new CustomEvent("mooted-member-menu", { cancelable: true, detail: { userId: message.userId, left: event.clientX, top: event.clientY } }));
  if (opened) { event.preventDefault(); event.stopPropagation(); }
};
