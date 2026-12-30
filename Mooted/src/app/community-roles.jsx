// Server settings: roles and their permissions.
import React from 'react';
import {createPortal} from 'react-dom';
import {GripVertical, ArrowRight, ChevronRight, ArrowLeft, X, Users, Shield, LockKeyhole, Search, Plus, Trash2} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {SaveBar} from '../save-bar.jsx';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {usePointerReorder} from '../use-pointer-reorder.js';
import {RoleGradientPicker} from '../role-gradient-picker.jsx';
import {RoleIconField, RoleMark} from '../role-icon.jsx';
import {isOwnBotRole, OWN_BOT_ROLE_HINT} from '../own-bot-role.js';
import {UserAvatar} from './user-avatar.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';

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

export function CommunityRoleEditor({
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
