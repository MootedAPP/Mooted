import React from 'react';
import {createPortal} from 'react-dom';
import {Search,X,Plus,Hash,Trash2,Clock3,ListFilter,AtSign,Users,MessageCircle,MessagesSquare,Globe,ChevronLeft,ChevronRight,Check,ChartColumnBig,ArrowDownWideNarrow,ArrowUpNarrowWide,Sparkles,FileText} from 'lucide-react';
import {parseMessageSearch,searchAttachmentKind,searchDateRange,serverSearchFilters,serverSearchValues} from './message-search.js';
import {matchesSearchMember} from './search-member.js';
import {isVoiceMessage} from './voice-message-format.js';
import {knownGifHost} from './gif-message.js';
import {localDate} from './local-date.js';
import {windowInFront} from './window-in-front.js';
import './server-search.css';

const RECENT_LIMIT=8;
const filterNames=serverSearchFilters.map(([name])=>name.slice(0,-1)).join('|');
const lastFilter=new RegExp(`(^|\\s)(${filterNames}):[ \\t]*("[^"]*|[^\\s"]*)$`,'i');
const emptyFilter=new RegExp(`(?:^|\\s)(?:${filterNames}):$`,'i');
const startsWithFilter=new RegExp(`^(?:${filterNames}):`,'i');
const filterChips=new RegExp(`((?:^|(?<=\\s))(?:${filterNames}):[ \\t]*(?:"[^"]*"?|(?!(?:${filterNames}):)\\S*))`,'gi');
const dateFilters=['before','after','on','during'];
const pad=value=>String(value).padStart(2,'0');
const day=date=>`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const quote=value=>/\s/.test(value)?`"${value}"`:value;
const nothing={messages:[],total:0,page:1,pages:1};

const scopesFor=conversation=>[
 conversation?['conversation','This conversation',MessageCircle]:['community','Current community',Hash],['communities','All communities',Globe],
 ['dms','All DMs only',MessagesSquare],['open-dms','Open DMs only',MessageCircle],
 ['everything','All DMs + communities',Users],['open-everything','Open DMs + communities',AtSign],
];
const sorts=[['newest','Newest',ArrowDownWideNarrow],['oldest','Oldest',ArrowUpNarrowWide],['relevance','Most relevant',Sparkles]];

const noChannels=[];
const readRecent=key=>{try{const list=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(list)?list.filter(item=>typeof item==='string').slice(0,RECENT_LIMIT):[]}catch{return []}};

// Everything the search box and the results panel share.
export function useServerSearch({communityId,conversationId,userId,onOpen,onClose,searchHere}){
 const here=conversationId?'conversation':'community',place=conversationId||communityId;
 const [query,setQuery]=React.useState(''),[submitted,setSubmitted]=React.useState(''),[open,setOpen]=React.useState(false);
 const [scope,setScope]=React.useState(here),[sort,setSort]=React.useState('newest');
 const [result,setResult]=React.useState(nothing),[loading,setLoading]=React.useState(false),[error,setError]=React.useState('');
 const recentKey=`mooted:recent-searches:${userId}`,[recent,setRecent]=React.useState(()=>readRecent(recentKey));
 const request=React.useRef(null),callbacks=React.useRef({});callbacks.current={onOpen,onClose};
 const saveRecent=list=>{setRecent(list);try{if(list.length)localStorage.setItem(recentKey,JSON.stringify(list));else localStorage.removeItem(recentKey)}catch{}};
 const close=React.useCallback(()=>{request.current?.abort();setQuery('');setSubmitted('');setOpen(false);setLoading(false);setError('');callbacks.current.onClose?.()},[]);
 const load=async(text,{scope:nextScope=scope,sort:nextSort=sort,page=1}={})=>{
  request.current?.abort();const controller=new AbortController();request.current=controller;
  setError('');setLoading(true);
  const range=searchDateRange(parseMessageSearch(text).values);
  if(!range){setResult(nothing);setLoading(false);setError('That date is not valid. Try 2026-12-25, 2026-12 or 2026-12-01..2026-12-25.');return}
  const params=new URLSearchParams({q:text,scope:nextScope,[here+'Id']:String(place),sort:nextSort,page:String(page)});
  if(Number.isFinite(range.since))params.set('since',String(range.since));
  if(Number.isFinite(range.until))params.set('until',String(range.until));
  try{
   // A private chat is searched on this device, so what is typed here stays here.
   if(nextScope===here&&searchHere){const data=await searchHere(text,{range,sort:nextSort,page});if(!controller.signal.aborted)setResult(data);return}
   const response=await fetch('/api/search/messages?'+params,{signal:controller.signal}),data=await response.json().catch(()=>({}));
   if(controller.signal.aborted)return;
   if(!response.ok)throw Error(data.error||'Could not search messages. Try again.');
   setResult(data);
  }catch(problem){if(!controller.signal.aborted){setResult(nothing);setError(problem.message||'Could not search messages. Try again.')}}
  finally{if(!controller.signal.aborted)setLoading(false)}
 };
 // Returns true when a search started, false while a filter still needs a value.
 const run=text=>{
  const clean=String(text??query).trim();if(!clean)return false;
  if(emptyFilter.test(clean)){setOpen(true);return false}
  const {values}=parseMessageSearch(clean),typed=values.sort==='relevance'?'relevance':values.order==='asc'?'oldest':values.order==='desc'||values.sort==='timestamp'?'newest':sort;
  if(!submitted)callbacks.current.onOpen?.();
  setSort(typed);setSubmitted(clean);setOpen(false);setResult(nothing);
  saveRecent([clean,...recent.filter(item=>item!==clean)].slice(0,RECENT_LIMIT));
  void load(clean,{sort:typed});return true;
 };
 // In another server or conversation the results on screen no longer belong to the current one.
 const lastPlace=React.useRef(place);
 React.useEffect(()=>{if(lastPlace.current===place)return;lastPlace.current=place;if(submitted&&scope===here)close()},[place]);
 React.useEffect(()=>()=>request.current?.abort(),[]);
 // A message deleted in the chat leaves the open results too.
 React.useEffect(()=>{const gone=({detail})=>setResult(current=>{const messages=current.messages.filter(message=>!((message.kind==='dm')===(detail.kind==='dm')&&String(message.id)===String(detail.id)));return messages.length===current.messages.length?current:{...current,messages,total:Math.max(0,current.total-1)}});window.addEventListener('mooted-message-deleted',gone);return()=>window.removeEventListener('mooted-message-deleted',gone)},[]);
 return {conversation:Boolean(conversationId),query,setQuery,submitted,open,setOpen,scope,sort,result,loading,error,recent,clearRecent:()=>saveRecent([]),run,close,
  changeScope:value=>{setScope(value);void load(submitted,{scope:value})},changeSort:value=>{setSort(value);void load(submitted,{sort:value})},
  changePage:page=>void load(submitted,{page}),retry:()=>void load(submitted,{page:result.page})};
}

// What to offer for the end of the text: values for the filter being typed, or the filters themselves.
function suggestionsFor(query,{members,channels,userId,recent,conversation}){
 const available=conversation?serverSearchFilters.filter(([name])=>name!=='in:'):serverSearchFilters;
 const filter=query.match(lastFilter);
 if(filter){
  const name=filter[2].toLowerCase(),typed=filter[3].replace(/^"/,'').toLowerCase();
  const pick=value=>query.slice(0,filter.index)+filter[1]+`${name}: ${quote(value)}`;
  if(name==='from'||name==='mentions')return {title:'Users',icon:Search,select:true,items:members.filter(member=>matchesSearchMember(member,typed,userId)).sort((a,b)=>starts(b,typed)-starts(a,typed)).slice(0,10).map(member=>({key:member.id,member,run:pick(member.username||member.displayName)}))};
  if(name==='in')return {title:'Channels',icon:Search,select:true,items:channels.filter(channel=>channel.kind==='text'&&channel.name.toLowerCase().includes(typed.replace(/^#/,''))).slice(0,12).map(channel=>({key:channel.id,channel,run:pick(channel.name)}))};
  if(dateFilters.includes(name)){
   const now=new Date(),back=days=>new Date(now.getFullYear(),now.getMonth(),now.getDate()-days);
   const options=[['Today',day(now)],['Yesterday',day(back(1))],...(name==='during'||name==='on'?[['Last 7 days',`${day(back(6))}..${day(now)}`],['This month',day(now).slice(0,7)]]:[['now',`${day(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`]])];
   return {title:'Date options',icon:Search,select:true,items:options.filter(([label,value])=>label.toLowerCase().includes(typed)||value.startsWith(typed)&&value!==typed).map(([label,value])=>({key:label,date:label,hint:value,run:pick(value)}))};
  }
  const values=serverSearchValues[name];
  return values?{title:'Values',icon:ListFilter,select:true,items:values.filter(([value])=>value.startsWith(typed)).map(([value,hint])=>({key:value,chip:value,hint,run:pick(value),tall:true}))}:{items:[]};
 }
 const word=query.match(/(\S*)$/)[1].toLowerCase(),starting=word?available.filter(([name])=>name.startsWith(word)):[];
 const filters=!query.trim()?available:starting.length?starting:available.filter(([name])=>['from:','in:','has:','mentions:'].includes(name));
 const base=starting.length?query.slice(0,query.length-word.length):query&&!/\s$/.test(query)?query+' ':query;
 return {title:'Search filters',icon:ListFilter,items:filters.map(([name,hint])=>({key:name,chip:name,hint,insert:base+name})),recent:query.trim()?[]:recent.map(text=>({key:'recent:'+text,text,run:text}))};
}

const starts=(member,typed)=>String(member.displayName||'').toLowerCase().startsWith(typed)?2:String(member.username||'').toLowerCase().startsWith(typed)?1:0;
function Chips({text}){return String(text).split(filterChips).filter(Boolean).map((part,index)=>startsWithFilter.test(part)?<mark key={index}>{part}</mark>:<span key={index}>{part}</span>)}

export function ServerSearchBox({search,members,channels=noChannels,userId,Avatar,onFocus,autoFocus=false}){
 const {query,setQuery,open,setOpen}=search,input=React.useRef(null),chips=React.useRef(null),wrap=React.useRef(null),list=React.useId();
 const suggestions=React.useMemo(()=>suggestionsFor(query,{members,channels,userId,recent:search.recent,conversation:search.conversation}),[query,members,channels,userId,search.recent,search.conversation,open]);
 const items=[...suggestions.items,...(suggestions.recent||[])];
 const [active,setActive]=React.useState(-1);
 React.useLayoutEffect(()=>setActive(suggestions.select&&suggestions.items.length?0:-1),[query,open]);
 React.useEffect(()=>{if(!open)return;const dismiss=event=>{if(!wrap.current?.contains(event.target))setOpen(false)};document.addEventListener('mousedown',dismiss);return()=>document.removeEventListener('mousedown',dismiss)},[open,setOpen]);
 React.useEffect(()=>{if(active>=0)document.getElementById(`${list}-${active}`)?.scrollIntoView({block:'nearest'})},[active,list]);
 const follow=()=>{if(chips.current&&input.current)chips.current.scrollLeft=input.current.scrollLeft};
 // Reading the scroll position measures the whole page, so an empty box (every chat that opens) skips it.
 React.useLayoutEffect(()=>{if(query)follow()},[query]);
 const choose=item=>{
  if(item.insert){
   setQuery(item.insert);setOpen(true);
   requestAnimationFrame(()=>{const box=input.current;if(!box)return;box.focus();box.setSelectionRange(box.value.length,box.value.length);box.scrollLeft=box.scrollWidth;follow()});
   return;
  }
  setQuery(item.run);if(search.run(item.run))input.current?.blur();
 };
 const keyDown=event=>{
  if(event.nativeEvent.isComposing)return;
  if((event.key==='ArrowDown'||event.key==='ArrowUp')&&items.length){
   event.preventDefault();if(!open){setOpen(true);return}
   setActive(current=>event.key==='ArrowDown'?(current+1)%items.length:current<=0?items.length-1:current-1);
  }else if(event.key==='Tab'&&!event.shiftKey&&open&&items[active]){event.preventDefault();choose(items[active])}
  else if(event.key==='Enter'){event.preventDefault();if(open&&items[active])choose(items[active]);else if(search.run())input.current?.blur()}
  else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(open&&search.submitted)setOpen(false);else{search.close();input.current?.blur()}}
 };
 const Icon=suggestions.icon||Search;
 const row=(item,index)=><button type="button" role="option" id={`${list}-${index}`} aria-selected={index===active} tabIndex={-1} key={item.key} className={`srv-search-option${index===active?' active':''}${item.tall?' tall':''}`}
  onMouseMove={()=>{if(active!==index)setActive(index)}} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(item)}>
  {item.member?<><Avatar user={item.member} className="srv-search-face"/><strong>{item.member.displayName}</strong><small>@{item.member.username}</small></>
   :item.channel?<><Hash className="srv-search-hash"/><strong>{item.channel.name}</strong></>
   :item.date?<><strong className="srv-search-date">{item.date}</strong><small>{item.hint}</small></>
   :item.text!==undefined?<span className="srv-search-recent-text"><Chips text={item.text}/></span>
   :<><kbd>{item.chip}</kbd><small>{item.hint}</small></>}
  <Plus className="srv-search-plus" aria-hidden="true"/>
 </button>;
 return <div ref={wrap} className={`community-search-wrap srv-search${open?' open':''}`} role="search">
  <Search className="srv-search-glass" aria-hidden="true" onMouseDown={event=>{event.preventDefault();input.current?.focus()}}/>
  <div className="srv-search-field">
   <div className="srv-search-chips" ref={chips} aria-hidden="true"><Chips text={query}/></div>
   <input ref={input} type="text" role="combobox" aria-label="Search messages" aria-expanded={open&&items.length>0} aria-controls={list} aria-autocomplete="list" aria-activedescendant={open&&active>=0?`${list}-${active}`:undefined}
    autoFocus={autoFocus} autoComplete="off" spellCheck={false} maxLength={1000} placeholder="Search messages" value={query} onScroll={follow} onKeyUp={follow} onSelect={follow}
    onFocus={()=>{setOpen(true);onFocus?.()}} onClick={()=>setOpen(true)} onChange={event=>{setQuery(event.target.value);setOpen(true)}} onKeyDown={keyDown}/>
  </div>
  {query&&<button type="button" className="srv-search-clear" aria-label="Clear search" title="Clear search" onClick={()=>{search.close();input.current?.focus()}}><X/></button>}
  {open&&items.length>0&&<div className="srv-search-panel" id={list} role="listbox" aria-label={suggestions.title}>
   {suggestions.items.length>0&&<header><Icon aria-hidden="true"/><span>{suggestions.title}</span></header>}
   {suggestions.items.map(row)}
   {suggestions.recent?.length>0&&<><header className="srv-search-recent"><Clock3 aria-hidden="true"/><span>Recent searches</span><button type="button" tabIndex={-1} onMouseDown={event=>event.preventDefault()} onClick={search.clearRecent}><Trash2 aria-hidden="true"/>Clear</button></header>
    {suggestions.recent.map((item,index)=>row(item,index+suggestions.items.length))}</>}
  </div>}
 </div>;
}

function PickMenu({label,options,value,onChange}){
 const [place,setPlace]=React.useState(null),button=React.useRef(null),menu=React.useRef(null),current=options.find(([id])=>id===value)||options[0],Icon=current[2];
 const shut=focus=>{setPlace(null);if(focus)button.current?.focus()};
 React.useEffect(()=>{
  if(!place)return;
  menu.current?.querySelector('[aria-checked=true]')?.focus();
  const away=event=>{if(!menu.current?.contains(event.target)&&!button.current?.contains(event.target))setPlace(null)},resize=()=>setPlace(null);
  document.addEventListener('mousedown',away);window.addEventListener('resize',resize);
  return()=>{document.removeEventListener('mousedown',away);window.removeEventListener('resize',resize)};
 },[place]);
 const keys=event=>{
  const all=[...menu.current.querySelectorAll('button')],at=all.indexOf(document.activeElement);
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();shut(true)}
  else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();all[(at+(event.key==='ArrowDown'?1:-1)+all.length)%all.length].focus()}
  else if(event.key==='Tab')shut(false);
 };
 return <><button type="button" ref={button} className="srv-results-tool" aria-haspopup="menu" aria-expanded={Boolean(place)} aria-label={`${label}: ${current[1]}`} title={`${label}: ${current[1]}`}
  onClick={()=>{if(place)return shut(false);const box=button.current.getBoundingClientRect();setPlace({top:box.bottom+6,right:Math.max(8,innerWidth-box.right)})}}><Icon aria-hidden="true"/></button>
  {place&&createPortal(<div ref={menu} role="menu" aria-label={label} className="srv-results-menu" style={place} onKeyDown={keys}>
   {options.map(([id,name,Glyph])=><button type="button" role="menuitemradio" aria-checked={id===value} key={id} onClick={()=>{shut(true);if(id!==value)onChange(id)}}><Glyph aria-hidden="true"/><span>{name}</span>{id===value&&<Check className="picked" aria-hidden="true"/>}</button>)}
  </div>,document.body)}</>;
}

const attachmentNames={video:'Video',audio:'Audio file',file:'File',image:'Image',gif:'GIF'};
const attachmentsOf=message=>{let list=[];try{list=JSON.parse(message.attachmentsJson||'[]')}catch{}return [...new Set([message.imageUrl,...(Array.isArray(list)?list:[])].filter(url=>typeof url==='string'&&url))]};
function ResultAttachment({url,mature}){
 const [failed,setFailed]=React.useState(false),kind=searchAttachmentKind({imageUrl:url}),own=/^\/(?!\/)/.test(url);
 if(!failed&&!mature&&(kind==='image'||kind==='gif')&&(own||knownGifHost(url)))return <img className="srv-result-image" src={url} alt={attachmentNames[kind]} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>;
 return <span className="srv-result-file"><FileText aria-hidden="true"/><span>{isVoiceMessage(url)?'Voice message':attachmentNames[kind]||'File'}</span></span>;
}
const stamp=value=>{const mode=document.documentElement.dataset.timeFormat;return localDate(value).toLocaleString(undefined,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:mode==='12'?true:mode==='24'?false:undefined})};

// Marks the searched words without touching the message's own markup.
function useWordMarks(root,submitted,messages){
 React.useEffect(()=>{
  if(!root.current||typeof Highlight==='undefined'||!CSS.highlights)return;
  const {text,phrases}=parseMessageSearch(submitted),words=[text,...phrases].filter(Boolean),ranges=[];
  if(words.length)for(const body of root.current.querySelectorAll('.srv-result-text')){
   const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
   for(let node=walker.nextNode();node;node=walker.nextNode()){
    const value=node.data.toLowerCase();if(value.length!==node.data.length)continue;
    for(const word of words)for(let at=value.indexOf(word);at>=0&&ranges.length<2000;at=value.indexOf(word,at+word.length)){const range=new Range();range.setStart(node,at);range.setEnd(node,at+word.length);ranges.push(range)}
   }
  }
  CSS.highlights.set('srv-search',new Highlight(...ranges));
  return()=>{CSS.highlights.delete('srv-search')};
 },[root,submitted,messages]);
}

export function ServerSearchResults({search,Avatar,renderText,onJump}){
 const {result,loading,error,submitted,close}=search,list=React.useRef(null);
 useWordMarks(list,submitted,result.messages);
 React.useEffect(()=>{if(list.current)list.current.scrollTop=0},[submitted,search.scope,search.sort,result.page]);
 React.useEffect(()=>{
  const escape=event=>{if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||event.target?.closest?.('.srv-search')||windowInFront(event)||document.querySelector('[aria-modal="true"],.mooted-emoji-picker,.community-pins-panel:not([data-closing]),.channel-bell-menu,.notification-inbox,.message-action-menu,.mooted-message-menu,.server-context-menu,.srv-results-menu'))return;event.preventDefault();event.stopPropagation();close()};
  window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true);
 },[close]);
 // A heading each time the channel changes, so results stay in the order that was asked for.
 const groups=[];
 for(const message of result.messages){const key=`${message.kind}:${message.channelId||message.conversationId}`;if(groups.at(-1)?.key!==key)groups.push({key,first:message,messages:[]});groups.at(-1).messages.push(message)}
 return <div className="community-search-results-rail srv-results" aria-busy={loading}>
  <header><b role="status">{loading?'Searching…':error?'Search':`${result.total.toLocaleString('en-GB')} ${result.total===1?'result':'results'}`}</b>
   <PickMenu label="Search scope" options={scopesFor(search.conversation)} value={search.scope} onChange={search.changeScope}/><PickMenu label="Sort mode" options={sorts} value={search.sort} onChange={search.changeSort}/></header>
  <div className="srv-results-list" ref={list}>
   {error?<div className="srv-results-empty"><Search aria-hidden="true"/><b>{error}</b><button type="button" onClick={search.retry}>Try again</button></div>
    :!result.messages.length?!loading&&<div className="srv-results-empty"><Search aria-hidden="true"/><b>No results found</b><p>Check the spelling, remove a filter, or search in more places.</p></div>
    :groups.map(group=><section key={group.key+group.first.id}>
     <h3>{group.first.kind==='dm'?group.first.group?<Users aria-hidden="true"/>:<AtSign aria-hidden="true"/>:<Hash aria-hidden="true"/>}<span>{group.first.channelName}</span>{group.first.kind==='community'&&search.scope!=='community'&&<small>{group.first.communityName}</small>}</h3>
     {group.messages.map(message=>{const attachments=attachmentsOf(message);return <article key={message.id} className="srv-result">
      <Avatar user={{displayName:message.displayName,avatarUrl:message.avatarUrl}} className="srv-result-face"/>
      <div className="srv-result-body"><header><strong>{message.displayName}</strong>{message.bot&&<em>BOT</em>}<time>{stamp(message.createdAt)}</time></header>
       {message.poll&&<span className="srv-result-poll"><ChartColumnBig aria-hidden="true"/>Poll</span>}
       {message.content&&<div className="srv-result-text">{renderText(message)}</div>}
       {attachments.slice(0,4).map(url=><ResultAttachment key={url} url={url} mature={message.mature}/>)}
       {!message.content&&!attachments.length&&message.embeds?.length>0&&<div className="srv-result-text">{message.embeds[0].title||message.embeds[0].description||'Embed'}</div>}
      </div>
      <button type="button" className="srv-result-jump" aria-label={`Jump to message from ${message.displayName}`} onClick={()=>onJump(message)}>Jump</button>
     </article>})}
    </section>)}
   {result.limited&&!loading&&<p className="srv-results-note">Only the newest 25,000 messages were searched. Add a word to look further back.</p>}
  </div>
  {result.pages>1&&!error&&<footer><button type="button" disabled={loading||result.page===1} aria-label="Previous page" onClick={()=>search.changePage(result.page-1)}><ChevronLeft/></button><span>Page {result.page} of {result.pages}</span><button type="button" disabled={loading||result.page===result.pages} aria-label="Next page" onClick={()=>search.changePage(result.page+1)}><ChevronRight/></button></footer>}
 </div>;
}
