import {SaveBar} from './save-bar.jsx';
import React from 'react';
import {CommunityBadge} from './verified-badge.jsx';
import {createPortal} from 'react-dom';
import {ChevronDown,Check,Search} from 'lucide-react';
import './server-tags.css';
import {SERVER_TAGS_ENABLED} from './features.js';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
const icons={"gem":"Diamond","crown":"Crown","leaf":"Leaf","bolt":"Lightning bolt","snail":"Snail","bee":"Bee","flower":"Flower","star":"Star","heart":"Heart","skull":"Skull","clover":"Clover","frog":"Frog","dog":"Dog"};
const badgeColors={"gem":"#86d3ec","crown":"#e9c56a","leaf":"#97bf59","bolt":"#e7c75e","snail":"#c99060","bee":"#edc563","flower":"#de91c5","star":"#e6c269","heart":"#ec99bd","skull":"#bec4d1","clover":"#7bbe77","frog":"#8ebc75","dog":"#c99a68","sword":"#b1bccb","flame":"#e28a56","drop":"#58acd0","moon":"#a991d2","mushroom":"#d9758a"};
const readCache=new Map();
function cachedTagData(url){return readCache.get(url)?.data}
async function api(url,body){if(!body){const cached=readCache.get(url);if(cached&&Date.now()-cached.time<120000)return cached.promise;const entry={time:Date.now(),data:cached?.data};entry.promise=fetch(url).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Could not load server tag.');entry.data=d;return d}).catch(error=>{readCache.delete(url);throw error});readCache.set(url,entry);while(readCache.size>600)readCache.delete(readCache.keys().next().value);return entry.promise}const r=await fetch(url,body?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);const d=await r.json();if(!r.ok)throw Error(d.error||'Could not save server tag.');readCache.clear();return d}
// Everyone who appears at the same moment is looked up in one request.
let waiting=[];
function flushTags(){
 const all=waiting;waiting=[];
 for(let at=0;at<all.length;at+=100){const part=all.slice(at,at+100);fetch('/api/server-tags/users?ids='+part.map(([id])=>id).join(',')).then(async r=>{if(!r.ok)throw Error('Could not load server tags.');const {tags}=await r.json();for(const [id,entry] of part)entry.resolve({tag:tags[id]||null})}).catch(error=>{for(const [,entry] of part)entry.reject(error)})}
}
function loadUserTag(userId){
 const key='/api/server-tags/users/'+userId,cached=readCache.get(key);if(cached&&Date.now()-cached.time<120000)return cached.promise;
 const entry={time:Date.now(),data:cached?.data};let ask;entry.promise=new Promise((resolve,reject)=>{ask={resolve,reject}}).then(data=>{entry.data=data;return data}).catch(error=>{if(readCache.get(key)===entry)readCache.delete(key);throw error});
 readCache.set(key,entry);while(readCache.size>600)readCache.delete(readCache.keys().next().value);
 if(!waiting.length)setTimeout(flushTags,20);waiting.push([userId,ask]);return entry.promise;
}
function TagBadge({badge}){const name=Object.hasOwn(badgeColors,badge)?badge:'leaf';return <img className="server-tag-art" src={'/server-tag-badges/'+name+'.svg'} alt="" aria-hidden="true" draggable={false}/>}
function ServerTagCommunityCard({tag,onClose}){
 const [community,setCommunity]=React.useState(()=>cachedTagData('/api/server-tags/communities/'+tag.communityId)?.community||null),[error,setError]=React.useState(''),[joining,setJoining]=React.useState(false),[joinError,setJoinError]=React.useState('');
 const open=()=>{window.dispatchEvent(new CustomEvent('mooted-open-community',{detail:community.id}));onClose()};
 const join=async()=>{
  if(joining)return;setJoining(true);setJoinError('');
  try{const response=await fetch('/api/discovery/'+community.id+'/join',{method:'POST'}),data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Could not join this community.');readCache.clear();open()}
  catch(problem){setJoinError(problem.message);setJoining(false)}
 };
 const canJoin=Boolean(community?.discoverable&&!community.invitesPaused),reason=!community||community.joined?'':community.invitesPaused?'This community has paused new joins.':community.discoverable?'':'You need an invitation to join this community.';
 React.useEffect(()=>{let active=true;api('/api/server-tags/communities/'+tag.communityId).then(d=>{if(active)setCommunity(d.community)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[tag.communityId]);
 const created=community?.createdAt?new Date(community.createdAt.replace(' ','T')+(community.createdAt.includes('Z')?'':'Z')):null;
 return <><div className="server-tag-community-banner" style={{'--tag-color':badgeColors[tag.badge]||badgeColors.leaf,...(community?.bannerUrl?{backgroundImage:'url('+JSON.stringify(community.bannerUrl)+')'}:{})}}/><div className="server-tag-community-identity"><span className="server-tag-community-icon">{(community?.iconUrl||tag.iconUrl)?<img src={community?.iconUrl||tag.iconUrl} alt=""/>:(community?.name||tag.communityName)?.slice(0,2)}</span><div><h3>{community?.name||tag.communityName}{community?.verified?<CommunityBadge className="server-tag-verified"/>:community?.discoverable?<CommunityBadge kind="discoverable" className="server-tag-verified"/>:null}<TagChip tag={tag}/></h3>{community?<p className="server-tag-community-counts"><span><i/>{community.onlineCount.toLocaleString('en-GB')} Online</span><span><i/>{community.memberCount.toLocaleString('en-GB')} {community.memberCount===1?'Member':'Members'}</span></p>:<p role="status">{error||<><span className="community-loading-spinner" aria-hidden="true"/>Loading community…</>}</p>}{created&&!Number.isNaN(created.getTime())&&<small>Est. {created.toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</small>}{community?.description&&<p className="server-tag-community-description">{community.description}</p>}</div></div><footer className="server-tag-community-footer"><button type="button" disabled={!community||joining||!community.joined&&!canJoin} onClick={community?.joined?open:join}>{!community||community.joined?'Go to community':joining?'Joining…':'Join Community'}</button>{(joinError||reason)&&<small role={joinError?'alert':undefined}>{joinError||reason}</small>}</footer></>;

}
export function TagChip(props){return SERVER_TAGS_ENABLED?<TagChipPanel {...props}/>:null}
function TagChipPanel({tag,interactive=false}){
 const [anchor,setAnchor]=React.useState(null),root=React.useRef(null),popup=React.useRef(null);
 React.useEffect(()=>{if(!anchor)return;const close=e=>{if(!root.current?.contains(e.target)&&!popup.current?.contains(e.target))setAnchor(null)};const key=e=>{if(e.key==='Escape'){e.stopPropagation();setAnchor(null);root.current?.focus()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key,true);const dismiss=e=>{if(popup.current?.contains(e.target))return;setAnchor(null)};window.addEventListener('scroll',dismiss,true);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key,true);window.removeEventListener('scroll',dismiss,true)}},[anchor]);
 if(!tag)return null;const toggle=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();setAnchor(anchor?null:{left:Math.max(12,Math.min(r.left,window.innerWidth-Math.min(300,window.innerWidth-24)-12)),top:Math.max(12,Math.min(r.bottom+8,window.innerHeight-390))})};
 return <><span ref={root} className={'server-tag-chip'+(interactive?' interactive':'')} style={{'--tag-color':badgeColors[tag.badge]||badgeColors.leaf}} title={tag.communityName||'Server tag'} role={interactive?'button':undefined} tabIndex={interactive?0:undefined} aria-expanded={interactive?Boolean(anchor):undefined} onClick={interactive?toggle:undefined} onKeyDown={interactive?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(e)}}:undefined}><TagBadge badge={tag.badge}/>{tag.name}</span>{anchor&&createPortal(<div ref={popup} className="server-tag-popover" role="dialog" aria-label="Server tag details" style={anchor} onPointerDown={e=>e.stopPropagation()} onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}><ServerTagCommunityCard tag={tag} onClose={()=>setAnchor(null)}/></div>,document.body)}</>;
}
let lastTagEvent;
export function ServerTag(props){return SERVER_TAGS_ENABLED?<ServerTagPanel {...props}/>:null}
function ServerTagPanel({userId,interactive=false,initialTag}){
 const [tag,setTag]=React.useState(()=>initialTag!==undefined?initialTag:cachedTagData('/api/server-tags/users/'+userId)?.tag||null);
 React.useEffect(()=>{if(!userId)return;let active=true;const load=()=>loadUserTag(userId).then(data=>{if(active)setTag(data.tag)}).catch(()=>{});if(initialTag!==undefined)setTag(initialTag);else load();const refresh=event=>{if(lastTagEvent!==event){lastTagEvent=event;readCache.clear()}load()};window.addEventListener('mooted-server-tag-updated',refresh);return()=>{active=false;window.removeEventListener('mooted-server-tag-updated',refresh)}},[userId,initialTag]);
 return <TagChip tag={tag} interactive={interactive}/>;
}
export function ServerTagPicker(props){return SERVER_TAGS_ENABLED?<ServerTagPickerPanel {...props}/>:null}
function ServerTagPickerPanel({value,onChange,disabled=false,compact=false}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[open,setOpen]=React.useState(false),[query,setQuery]=React.useState('');
 const phone=useMobileAppSheet(),root=React.useRef(null),trigger=React.useRef(null),search=React.useRef(null),menuRef=React.useRef(null),id=React.useId();
 React.useEffect(()=>{let active=true;const load=()=>api('/api/server-tags').then(d=>{if(active)setData(d)}).catch(e=>{if(active)setError(e.message)});load();window.addEventListener('mooted-server-tag-updated',load);return()=>{active=false;window.removeEventListener('mooted-server-tag-updated',load)}},[]);
 React.useEffect(()=>{if(!open)return;if(!phone)(search.current||menuRef.current?.querySelector('[data-tag-option][aria-pressed=true]')||root.current?.querySelector('[data-tag-option][aria-pressed=true]'))?.focus({preventScroll:true});const outside=e=>{if(!root.current?.contains(e.target)&&!menuRef.current?.contains(e.target))setOpen(false)};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)},[open,phone]);
 const choose=async communityId=>{if(onChange){const tag=data.tags.find(t=>t.community_id===communityId);onChange(tag?{...tag,communityId:tag.community_id}:null);setOpen(false);trigger.current?.focus();return}setBusy(true);setError('');try{const result=await api('/api/server-tags/selected',{communityId});setData(d=>({...d,selected:result.tag}));setOpen(false);trigger.current?.focus();window.dispatchEvent(new Event('mooted-server-tag-updated'))}catch(e){setError(e.message)}finally{setBusy(false)}};
 const selectedTag=value===undefined?data?.selected:value; const selected=data?.tags.find(t=>t.community_id===selectedTag?.communityId),visible=data?.tags.filter(t=>(t.communityName+' '+t.name).toLowerCase().includes(query.trim().toLowerCase()))||[];
 const serverIcon=tag=><span className="server-tag-server-icon">{tag.iconUrl?<img src={tag.iconUrl} alt=""/>:tag.communityName.slice(0,2).toUpperCase()}</span>;
 const menu=open&&<div ref={menuRef} className="server-tag-menu" id={id} role="dialog" aria-label="Choose a server tag" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus()}if(phone&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const items=[search.current,...(menuRef.current?.querySelectorAll('[data-tag-option]:not(:disabled)')||[])].filter(Boolean),index=items.indexOf(document.activeElement);items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}}}>{(!compact||data.tags.length>7)&&<div className="server-tag-search"><Search/><input ref={search} aria-label="Search servers" placeholder="Search servers" value={query} onChange={e=>setQuery(e.target.value)}/></div>}<div className="server-tag-options"><button type="button" data-tag-option disabled={busy||disabled} className="server-tag-none" aria-pressed={!selectedTag} onClick={()=>choose(null)}><span>{compact?'None':'No server tag'}</span>{!compact&&!selectedTag&&<Check/>}</button>{visible.map(t=><button type="button" data-tag-option key={t.community_id} disabled={busy||disabled} aria-pressed={selectedTag?.communityId===t.community_id} onClick={()=>choose(t.community_id)}>{serverIcon(t)}<span className="server-tag-server-name">{t.communityName}</span><TagChip tag={t}/>{!compact&&selectedTag?.communityId===t.community_id&&<Check/>}</button>)}{!visible.length&&<p className="server-tag-no-results">{data.tags.length?'No matching servers.':'Join a server with a tag to wear it here.'}</p>}</div></div>;
 return <section className="server-tag-picker"><h3>Server tag</h3><p>Represent one of your communities beside your name.</p><div className="server-tag-dropdown" ref={root} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus()}if(open&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const items=[search.current,...(menuRef.current||root.current).querySelectorAll('[data-tag-option]:not(:disabled)')].filter(Boolean),index=items.indexOf(document.activeElement);items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}}}>
 <button type="button" className={'server-tag-trigger'+(compact&&selectedTag?' has-tag':'')} ref={trigger} aria-label="Your server tag" aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} disabled={!data||busy||disabled} onClick={()=>{setQuery('');setOpen(v=>!v)}}>{compact?selectedTag?<TagChip tag={selectedTag}/>:<span>Server tag</span>:selected?<>{serverIcon(selected)}<span>{selected.communityName}</span><TagChip tag={selectedTag}/></>:<span>{data?'No server tag':'Loading server tags…'}</span>}<ChevronDown/></button>
 {menu&&(phone?createPortal(menu,document.body):menu)}
 </div>{error&&<p role="alert">{error}</p>}</section>
}
export function ServerTagSettings(props){return SERVER_TAGS_ENABLED?<ServerTagSettingsPanel {...props}/>:null}
function ServerTagSettingsPanel({ community }) {
  const defaultTag = { name: "", badge: "bolt", color: badgeColors.bolt };
  const [draft, setDraft] = React.useState(defaultTag);
  const [initial, setInitial] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const endpoint = "/api/communities/" + community.id + "/server-tag";
  const nameId = React.useId();

  React.useEffect(() => {
    let active = true;
    setInitial(null);
    setNotice("");
    api(endpoint).then(({ tag }) => {
      if (!active) return;
      const value = tag ? { name: tag.name, badge: tag.badge, color: tag.color } : defaultTag;
      setDraft(value);
      setInitial(value);
    }).catch((error) => {
      if (active) setNotice(error.message);
    });
    return () => { active = false; };
  }, [endpoint]);

  const dirty = Boolean(initial && (draft.name !== initial.name || draft.badge !== initial.badge));
  const badgeColor = badgeColors[draft.badge] || badgeColors.leaf;
  const previewTag = { ...draft, name: draft.name || "MOOT", color: badgeColor };
  const save = async (event) => {
    event.preventDefault();
    if (!dirty || busy) return;
    const snapshot = { ...draft, color: badgeColor };
    setBusy(true);
    setNotice("");
    try {
      await api(endpoint, snapshot);
      setInitial(snapshot);
      setNotice(snapshot.name ? "Server tag saved." : "Server tag disabled.");
      window.dispatchEvent(new Event("mooted-server-tag-updated"));
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="server-tag-studio">
      <p>Give members a badge they can wear next to their name. They can choose it in Profile Settings.</p>
      <form className="tag-studio-layout" onSubmit={save}>
        <div className="tag-studio-editor">
          <label htmlFor={nameId}>Tag name</label>
          <div className="tag-studio-name">
            <input
              id={nameId}
              disabled={!initial || busy}
              value={draft.name}
              maxLength={4}
              placeholder="MOOT"
              autoComplete="off"
              aria-describedby={nameId + "-hint"}
              onChange={(event) => {
                const name = event.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase();
                setDraft((current) => ({ ...current, name }));
              }}
            />
            <span aria-hidden="true">{draft.name.length}/4</span>
          </div>
          <p id={nameId + "-hint"}>Use up to four letters or numbers. Clear the name to disable the tag.</p>
          <fieldset className="tag-studio-badges">
            <legend>Badge</legend>
            <div>
              {Object.entries(icons).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={draft.badge === key}
                  disabled={!initial || busy}
                  onClick={() => setDraft((current) => ({ ...current, badge: key }))}
                >
                  <TagBadge badge={key} />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <section className="tag-studio-preview" aria-label="Live chat preview">
          <header><h2>Chat preview</h2></header>
          <div className="tag-studio-thread">
            <ol aria-label="Example chat messages">
              {[
                { name: "Jamie", avatar: "blue", message: "Anyone up for a game later?" },
                { name: "Sam", avatar: "pink", message: "I'm in." },
                { name: "Alex", avatar: "orange", message: "I'll start a room.", featured: true },
                { name: "Riley", avatar: "blue", message: "Give me five minutes." },
                { name: "Taylor", avatar: "pink", message: "See you there!" },
              ].map(({ name, avatar, message, featured }) => (
                <li key={name} className="tag-studio-message">
                  <img className="tag-studio-chat-avatar" src={"/default-avatars/" + avatar + ".webp"} alt="" />
                  <div>
                    <div className="server-tag-preview-identity">
                      <b>{name}</b>
                      {featured && <TagChip tag={{ ...previewTag, communityName: community.name }} />}
                    </div>
                    <p>{message}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <p className="tag-studio-note">Renaming a tag means members have to choose it again. Changing the badge keeps it applied.</p>
        {notice && <p className="tag-studio-notice" role="status">{notice}</p>}
        {dirty && (
          <SaveBar className="channel-unsaved-bar server-tag-savebar" busy={busy} onUndo={() => { setDraft(initial); setNotice(""); }}/>
        )}
      </form>
    </div>
  );
}
