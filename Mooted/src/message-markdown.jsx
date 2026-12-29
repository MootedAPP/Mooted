import {pageTranslated} from './crash-guard.jsx';
import {renderEmojiShortcodes} from './emoji-shortcodes.js';
import {channelLink} from './mooted-links.js';
import {MessageTimestamp} from './message-timestamp.jsx';
import {CrossServerMention} from './cross-server-mention.jsx';
import {LookedUpUserMention} from './user-mention.jsx';
import {Twemoji} from './twemoji.jsx';
import {parse as parseEmoji} from '@twemoji/parser';
import React from 'react'
import {useCustomEmojiLookup} from './custom-emoji-lookup.js'
import {ExpressionPopout,useEmojiPopout} from './emoji-popout.jsx'
import {Copy,Check} from 'lucide-react'
import {HoverGif} from './gif-hover.jsx'
import {spoilersOpen,useChatPref} from './chat-prefs.js'
import './code-block-copy.css'

function CodeBlock({text,language,children}){
  const [state,setState]=React.useState('idle'),timer=React.useRef(null)
  React.useEffect(()=>()=>clearTimeout(timer.current),[])
  const copy=async event=>{
    event.stopPropagation()
    try{await navigator.clipboard.writeText(text);setState('copied')}catch{setState('failed')}
    clearTimeout(timer.current);timer.current=setTimeout(()=>setState('idle'),2000)
  }
  return <pre className="md-code-block md-copyable-code">{language&&<span>{language}</span>}<button type="button" className="md-code-copy" aria-label={state==='copied'?'Code copied':state==='failed'?'Copy failed, try again':'Copy code'} title={state==='copied'?'Copied!':state==='failed'?'Could not copy — try again':'Copy code'} onClick={copy}>{state==='copied'?<Check/>:<Copy/>}</button><code>{text}</code><span className="md-copy-status" role="status">{state==='copied'?'Copied!':state==='failed'?'Could not copy. Try again.':''}</span>{children}</pre>
}

function Spoiler({children}){
  const display=useChatPref('spoilers'),moderating=useChatPref('moderating'),open=spoilersOpen(display,moderating)
  const [toggled,setShown]=React.useState(null),shown=toggled??open
  return <button type="button" className={`md-spoiler${shown?' revealed':''}`} aria-label={shown?'Hide spoiler':'Reveal spoiler'} onClick={()=>setShown(!shown)}>{children}</button>
}

// Animated emoji keep still until hovered when "Animate emoji" is off.
export function EmojiImage(props){
  const animate=useChatPref('animateEmoji')
  return animate?<img {...props}/>:<HoverGif paused {...props}/>
}

function CustomEmoji({emoji}){
  const {popup,open,onKeyDown}=useEmojiPopout(340,218),[source,setSource]=React.useState(null),[failed,setFailed]=React.useState(false)
  const known=Boolean(emoji.communityName||emoji.communityPrivate)
  // Emojis from bios, DMs or other servers may arrive without their community's details; look them up on open.
  React.useEffect(()=>{
    if(!popup||known||source||failed)return
    if(!emoji.communityId){setFailed(true);return}
    let live=true
    fetch('/api/custom-emojis/lookup?keys='+encodeURIComponent(`:${emoji.communityId}_${emoji.name}:`)).then(response=>response.ok?response.json():{emojis:[]}).then(data=>{if(!live)return;if(data.emojis?.[0])setSource(data.emojis[0]);else setFailed(true)}).catch(()=>{if(live)setFailed(true)})
    return()=>{live=false}
  },[popup,emoji.communityId,emoji.name,known,source,failed])
  const info=known?emoji:{...emoji,...(source||{}),imageUrl:emoji.imageUrl}
  // Private or unavailable: the viewer isn't a member of a community that isn't public, or the lookup failed.
  // The server leaves out a private community's name and icon for non-members.
  const hidden=failed||info.communityPrivate||(info.communityMember===false&&!info.communityDiscoverable)
  const loading=!known&&!source&&!failed
  return <>
    <EmojiImage className="inline-custom-emoji" src={emoji.imageUrl} alt={`:${emoji.name}:`} title={`:${emoji.name}:`} role="button" tabIndex="0" aria-haspopup="dialog" aria-expanded={Boolean(popup)} onClick={open} onKeyDown={onKeyDown}/>
    <ExpressionPopout kind="emoji" popup={popup} name={`:${emoji.name}:`} imageUrl={emoji.imageUrl} info={info} hidden={hidden} loading={loading} canUse={emoji.canUse!==false}/>
  </>
}

const inlinePatternSource='`([^`\\n]+)`|\\[([^\\]\\n]+)\\]\\((https?:\\/\\/[^\\s)]+)\\)|(https?:\\/\\/[^\\s<]+)|(:\\d+_[a-z0-9_]+:)|\\|\\|(.+?)\\|\\||__\\*\\*\\*(.+?)\\*\\*\\*__|__\\*\\*(.+?)\\*\\*__|__\\*(.+?)\\*__|\\*\\*\\*(.+?)\\*\\*\\*|\\*\\*(.+?)\\*\\*|__(.+?)__|~~(.+?)~~|\\*([^*\\n]+)\\*|_([^_\\n]+)_|(@everyone|@here)|<@(&?\\d+)>|<#(\\d+)>'

function inlineNodes(value,emojis,keyPrefix='i',members=new Map(),onMemberClick,channels=new Map()){
  const text=String(value||'').replace(/<(https?:\/\/[^\s<>]+)>/gi,'$1'),nodes=[],inlinePattern=new RegExp(/\\[\\\x60*_[\]()>#~|+-]/.source+'|'+inlinePatternSource+'|'+/<t:(-?\d+)(?::([tTdDfFRsS]))?>/.source,'gi');let cursor=0,index=0,match
  while((match=inlinePattern.exec(text))){
    if(match.index>cursor)nodes.push(<Twemoji interactive key={keyPrefix+"-text-"+cursor}>{renderEmojiShortcodes(text.slice(cursor,match.index))}</Twemoji>)
    const key=`${keyPrefix}-${index++}`
    if(match[0].startsWith('\\'))nodes.push(match[0].slice(1))
    else if(match[1]!=null)nodes.push(<code className="md-inline-code" key={key}>{match[1]}</code>)
    else if(match[2]!=null){const link=channelLink(match[3]);nodes.push(link?<CrossServerMention key={key} channelId={link.channelId} messageId={link.messageId}/>:<a className="message-link md-masked-link" href={match[3]} target="_blank" rel="noreferrer" key={key}>{inlineNodes(match[2],emojis,key,members,onMemberClick,channels)}</a>)}
    else if(match[4]!=null){const link=channelLink(match[4]);nodes.push(link?<CrossServerMention key={key} channelId={link.channelId} messageId={link.messageId}/>:<a className="message-link" href={match[4]} target="_blank" rel="noreferrer" key={key}>{match[4]}</a>)}
    else if(match[5]!=null){const emoji=emojis.get(match[5]);nodes.push(emoji?<CustomEmoji emoji={emoji} key={key}/>:match[5])}
    else if(match[6]!=null)nodes.push(<Spoiler key={key}>{inlineNodes(match[6],emojis,key,members,onMemberClick,channels)}</Spoiler>)
    else if(match[7]!=null)nodes.push(<u key={key}><strong><em>{inlineNodes(match[7],emojis,key,members,onMemberClick,channels)}</em></strong></u>)
    else if(match[8]!=null)nodes.push(<u key={key}><strong>{inlineNodes(match[8],emojis,key,members,onMemberClick,channels)}</strong></u>)
    else if(match[9]!=null)nodes.push(<u key={key}><em>{inlineNodes(match[9],emojis,key,members,onMemberClick,channels)}</em></u>)
    else if(match[10]!=null)nodes.push(<strong key={key}><em>{inlineNodes(match[10],emojis,key,members,onMemberClick,channels)}</em></strong>)
    else if(match[11]!=null)nodes.push(<strong key={key}>{inlineNodes(match[11],emojis,key,members,onMemberClick,channels)}</strong>)
    else if(match[12]!=null)nodes.push(<u key={key}>{inlineNodes(match[12],emojis,key,members,onMemberClick,channels)}</u>)
    else if(match[13]!=null)nodes.push(<s key={key}>{inlineNodes(match[13],emojis,key,members,onMemberClick,channels)}</s>)
    else if(match[14]!=null)nodes.push(<em key={key}>{inlineNodes(match[14],emojis,key,members,onMemberClick,channels)}</em>)
    else if(match[15]!=null)nodes.push(<em key={key}>{inlineNodes(match[15],emojis,key,members,onMemberClick,channels)}</em>)
    else if(match[16]!=null)nodes.push(<span className="message-mass-mention" key={key}>{match[16]}</span>)
    else if(match[17]!=null&&match[17].startsWith('&')){const role=members.get(match[17]);nodes.push(role?<span data-role-id={role.id} data-role-name={role.name} className="message-role-mention" style={/^#[0-9a-f]{6}$/i.test(role.color||'')&&role.color.toLowerCase()!=='#ffffff'?{'--role-mention-colour':role.color}:undefined} title={`@${role.name}`} key={key}>@{role.name}</span>:`<@${match[17]}>`)}
    else if(match[17]!=null){const member=members.get(match[17]);nodes.push(member?<span className={`message-user-mention${onMemberClick?' clickable':''}`} role={onMemberClick?'button':undefined} tabIndex={onMemberClick?0:undefined} title={`@${member.username}`} onClick={event=>onMemberClick?.(event,member)} onKeyDown={event=>{if(onMemberClick&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onMemberClick(event,member)}}} key={key}>@{member.displayName}</span>:<LookedUpUserMention userId={match[17]} key={key}/>)}
    else if(match[18]!=null){const channel=channels.get(match[18]);nodes.push(channel?<button type="button" className="message-channel-mention" key={key} onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-channel',{detail:channel.id}))} aria-label={channel.kind==='voice'?'Join voice channel '+channel.name:'Open channel '+channel.name}><span className="channel-ping-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{channel.kind==='voice'?<><path d="m11 5-6 4H2v6h3l6 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></>:channel.announcement?<><path d="m3 11 18-5v12L3 14v-3Z"/><path d="M7 15v5H4v-6M21 6v12"/></>:channel.kind==='forum'?<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/>:<><path d="M4 9h16M3 15h16M10 3 8 21M16 3l-2 18"/></>}</svg>{channel.private&&<svg className="channel-ping-lock" viewBox="0 0 12 12" aria-label="Private channel"><rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor"/><path d="M4 5V3a2 2 0 0 1 4 0v2" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>}</span>{channel.name}</button>:<CrossServerMention channelId={match[18]} key={key}/>)}
    else if(match[19]!=null){const style=match[20]||'f';nodes.push('tTdDfFRsS'.includes(style)?<MessageTimestamp key={key} seconds={match[19]} style={style}/>:match[0])}
    cursor=match.index+match[0].length
  }
  if(cursor<text.length)nodes.push(<Twemoji interactive key={keyPrefix+"-text-"+cursor}>{renderEmojiShortcodes(text.slice(cursor))}</Twemoji>)
  return nodes
}

const specialLine=line=>/^```|^>>>\s?|^>\s|^#{1,3}\s|^-#\s|^(?:\s{0,6})(?:[-*]|\d+\.)\s/.test(line)

// Messages made only of emoji (up to 27) and whitespace show the emoji larger.
function emojiOnly(text){
  const value=String(text||'').trim();
  if(!value||value.length>400)return false;
  const custom=value.match(/:\d+_[a-z0-9_]+:/gi)||[],rest=value.replace(/:\d+_[a-z0-9_]+:/gi,' ');
  const unicode=parseEmoji(rest);
  let leftover=rest;for(const entity of unicode)leftover=leftover.split(entity.text).join(' ');
  return !leftover.replace(/[\s‍️]/g,'')&&custom.length+unicode.length>0&&custom.length+unicode.length<=27;
}
function renderMessageMarkdown({text='',emojis=[],members=[],roles=[],channels=[],edited=false,onMemberClick}){
  const channelMap=new Map(channels.flatMap(channel=>[[String(channel.id),channel],...(channel.publicId!=null?[[String(channel.publicId),channel]]:[])]));
  const emojiMap=new Map(emojis.map(emoji=>[`:${emoji.communityId}_${emoji.name}:`,emoji])),memberMap=new Map([...members.flatMap(member=>[[String(member.id),member],...(member.publicId!=null?[[String(member.publicId),member]]:[])]),...roles.filter(role=>role.name!=='@everyone').map(role=>['&'+role.id,role])]),lines=String(text).replace(/\r\n?/g,'\n').split('\n'),blocks=[]
  for(let i=0;i<lines.length;){
    const line=lines[i]
    if(line.startsWith('```')){
      if(line.length>=6&&line.endsWith('```')){blocks.push(<CodeBlock key={`b-${blocks.length}`} text={line.slice(3,-3)}/>);i++;continue}
      const closingIndex=lines.findIndex((candidate,index)=>index>i&&candidate==='```')
      if(closingIndex<0){blocks.push(<div className="md-lines" key={`b-${blocks.length}`}>{inlineNodes(line,emojiMap,`p${i}`,memberMap,onMemberClick,channelMap)}</div>);i++;continue}
      const language=line.slice(3).trim(),body=[];i++;while(i<lines.length&&lines[i]!=='```')body.push(lines[i++]);if(i<lines.length)i++;blocks.push(<CodeBlock key={`b-${blocks.length}`} text={body.join('\n')} language={language}/>);continue
    }
    if(line.startsWith('>>>')){const quote=[line.replace(/^>>>\s?/,''),...lines.slice(i+1)];blocks.push(<blockquote className="md-blockquote md-blockquote-multi" key={`b-${blocks.length}`}>{quote.map((item,q)=><React.Fragment key={q}>{q>0&&<br/>}{inlineNodes(item,emojiMap,`q${q}`,memberMap,onMemberClick,channelMap)}</React.Fragment>)}</blockquote>);break}
    if(/^>\s/.test(line)){const quote=[];while(i<lines.length&&/^>\s/.test(lines[i]))quote.push(lines[i++].replace(/^>\s/,''));blocks.push(<blockquote className="md-blockquote" key={`b-${blocks.length}`}>{quote.map((item,q)=><React.Fragment key={q}>{q>0&&<br/>}{inlineNodes(item,emojiMap,`q${q}`,memberMap,onMemberClick,channelMap)}</React.Fragment>)}</blockquote>);continue}
    const heading=line.match(/^(#{1,3})\s(.+)$/);if(heading){const level=heading[1].length,Tag=`h${level+1}`;blocks.push(<Tag className={`md-heading md-heading-${level}`} key={`b-${blocks.length}`}>{inlineNodes(heading[2],emojiMap,`h${i}`,memberMap,onMemberClick,channelMap)}</Tag>);i++;continue}
    if(line.startsWith('-# ')){blocks.push(<small className="md-subtext" key={`b-${blocks.length}`}>{inlineNodes(line.slice(3),emojiMap,`s${i}`,memberMap,onMemberClick,channelMap)}</small>);i++;continue}
    if(/^(?:\s{0,6})(?:[-*]|\d+\.)\s/.test(line)){const items=[];while(i<lines.length){const item=lines[i].match(/^(\s{0,6})([-*]|\d+\.)\s(.+)$/);if(!item)break;items.push({depth:Math.min(3,Math.floor(item[1].length/2)),marker:/\d/.test(item[2])?item[2]:'•',text:item[3]});i++}blocks.push(<div className="md-list" key={`b-${blocks.length}`}>{items.map((item,n)=><div className="md-list-item" style={{'--md-depth':item.depth}} key={n}><span>{item.marker}</span>{' '}{inlineNodes(item.text,emojiMap,`l${n}`,memberMap,onMemberClick,channelMap)}</div>)}</div>);continue}
    const normal=[];while(i<lines.length&&!specialLine(lines[i]))normal.push(lines[i++]);blocks.push(<div className="md-lines" key={`b-${blocks.length}`}>{normal.map((item,n)=><React.Fragment key={n}>{n>0&&<br/>}{inlineNodes(item,emojiMap,`p${n}`,memberMap,onMemberClick,channelMap)}</React.Fragment>)}</div>)
  }
  if(edited&&blocks.length){const index=blocks.length-1,last=blocks[index];blocks[index]=React.cloneElement(last,{key:last.key},last.props.children,<small className="edited-label"> (edited)</small>)}
  return <div key={pageTranslated()?text:undefined} translate="yes" className={`message-markdown${emojiOnly(text)?" message-jumbo-emoji":""}`}>{blocks}</div>
}

const EMPTY_ITEMS=[];
export default function MessageMarkdown({text='',emojis=EMPTY_ITEMS,members=EMPTY_ITEMS,roles=EMPTY_ITEMS,channels=EMPTY_ITEMS,edited=false,onMemberClick}){
  const memberClick=React.useRef(onMemberClick);memberClick.current=onMemberClick;
  const handleMemberClick=React.useCallback((...args)=>memberClick.current?.(...args),[]);
  const interactive=!!onMemberClick;
  emojis=useCustomEmojiLookup(text,emojis);
  return React.useMemo(()=>renderMessageMarkdown({text,emojis,members,roles,channels,edited,onMemberClick:interactive?handleMemberClick:undefined}),[text,emojis,members,roles,channels,edited,interactive,handleMemberClick]);
}
