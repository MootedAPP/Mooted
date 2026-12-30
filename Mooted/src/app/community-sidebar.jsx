// The channel list of a server.
import React from 'react';
import {GripVertical, MicOff, HeadphoneOff, ChevronDown, Hash, Settings, Users, EyeOff, CalendarDays, Folder, FolderPlus, Plus, UserPlus, MoreHorizontal, Trash2, Pencil, Copy} from 'lucide-react';
import {CommunityCreateModal, CommunityInviteModal, CommunityPreferenceModal, MootedCommunityEventsModal, CommunitySettingsModal} from '../lazy-parts.jsx';
import {formatNumber} from '../numbers.js';
import {ServerStatusBadge} from '../server-status-badge.jsx';
import {StageSidebarCard, StageRowStatus, StageRowPeople} from '../stage.jsx';
import {deleteCategory} from '../channel-delete-confirm.jsx';
import {openVoiceMemberMenu} from '../voice-participant-menu.jsx';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {usePointerReorder} from '../use-pointer-reorder.js';
import {ChannelExtraOptions} from '../channel-extra-options.jsx';
import {DuplicateChannelModal} from '../duplicate-channel.jsx';
import {ChannelIcon} from '../channel-icon.jsx';
import {developerMode} from '../developer-mode.js';
import {communityStatus} from '../community-status.jsx';
import {HoverBannerVar} from '../animated-media.jsx';
import {ChannelActionMenu} from '../channel-action-menu.jsx';
import {CommunityMenu, MenuIcon} from '../community-menu.jsx';
import {CategorySettings} from '../category-settings.jsx';
import {categoryItems, categoryTree} from '../category-tree.js';
import {ChannelSettings} from '../channel-settings.jsx';
import {useTicker, formatElapsed} from '../voice-activity.js';
import {activityLabel} from '../activities/VoiceActivityShelf.jsx';
import {ChannelTypingIndicator} from '../channel-typing.jsx';
import {SidebarScroll} from '../sidebar-scroll.jsx';
import {MootedSelect} from '../mooted-select.jsx';
import {openExternalLink} from '../external-link-guard.jsx';
import {RulesChannelIcon} from './common.jsx';
import {UserAvatar} from './user-avatar.jsx';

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

function useMobileChannelActions(detail,setContext){
  React.useEffect(()=>{const open=event=>{if(String(event.detail?.communityId)!==String(detail.community.id))return;const channel=detail.channels.find(item=>String(item.id)===String(event.detail.channelId));if(channel)setContext({channel,left:0,top:0})};const dismiss=()=>setContext(null);window.addEventListener('mooted-dismiss-mobile-overlays',dismiss);window.addEventListener('mooted-mobile-channel-actions',open);return()=>{window.removeEventListener('mooted-dismiss-mobile-overlays',dismiss);window.removeEventListener('mooted-mobile-channel-actions',open)}},[detail.community.id,detail.channels]);
}

// A server context-menu action waiting for that server's sidebar to mount (set when right-clicking a server that is not open).
const queuedCommunityAction={current:null};
export const queueCommunityAction=action=>{queuedCommunityAction.current=action};

export function CommunitySidebar({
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
    const queued = queuedCommunityAction.current;
    if (!queued || queued.id !== String(detail.community.id)) return;
    queuedCommunityAction.current = null;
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
