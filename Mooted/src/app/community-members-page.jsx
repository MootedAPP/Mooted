// The Members page of a server.
import React from 'react';
import {Check, ListFilter, ArrowDownWideNarrow, ChevronLeft, ChevronDown, ChevronRight, Users, Search} from 'lucide-react';
import {formatNumber} from '../numbers.js';
import {localDate} from '../local-date.js';
import {InboxButton} from '../notification-inbox.jsx';
import {RoleIcon} from '../role-icon.jsx';
import {PruneMembers} from '../prune-members.jsx';
import {MemberRowMenu, AnchoredMenu} from '../member-row-menu.jsx';
import OwnerCrown from '../owner-crown.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {CommunityMemberProfile} from './member-profile.jsx';
import {resolveCommunityProfile} from '../community-profile.js';

export function CommunityMembersPage({ detail, user, reloadCommunity }) {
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
    if (window.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches) { window.dispatchEvent(new CustomEvent('mooted-open-full-profile', {detail: resolveCommunityProfile(detail, {...member, self: String(member.id) === String(user.id)})})); return; }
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
