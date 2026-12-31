import {useChatPref} from './chat-prefs.js';
import {useDraft} from './channel-draft.js';
import {lookupMentionedUser} from './user-mention.jsx';
import {CommandFields} from './command-fields.jsx';
import {expandCommands,matchCommandDraft} from './command-structure.js';
import {emojiSuggestions,replaceComposerEmojiShortcodes,chooseEmojiSuggestion} from './composer-emoji.js';
import {wantsEditLastMessage,parseSubstitution} from './edit-last-message.js';
import {Twemoji} from './twemoji.jsx';
import './composer-emoji.css';
import {useTypeToFocus} from './use-type-to-focus.js';
import {acceptChatFiles} from './chat-file-drop.js';
import {clipboardText} from './clipboard-text.js';
import {composerText,pastedLines,returnStartsLine} from './composer-text.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {Mic,Send,Volume2,MessageCircle,Hash,Clock3,Slash} from 'lucide-react';
import {decorateComposer,caretOffset,caretPoint} from './composer-formatting.js';
import {twemojifyComposer} from './composer-twemoji.js';
import {composerFormatShortcut,resizeRichComposer} from './composer-controls.jsx';
import {ComposerScrollbar} from './composer-scrollbar.jsx';
import {formatTimestamp,parseTimestampToken} from './message-timestamp.js';
const composerInserts=new WeakMap();
// Puts text, such as a picked emoji, where the cursor is or last was in this message box. False when it can't.
export const insertIntoComposer=(editor,text)=>{const insert=composerInserts.get(editor);if(!insert)return false;insert(text);return true};
const EMPTY_COMMANDS=[];
const commandKey=command=>command.applicationId+':'+(command.displayName||command.name);
const historyKey=userId=>'mooted-command-history:'+userId;
function commandHistory(userId){
  if(!userId)return [];
  try{
    const saved=JSON.parse(localStorage.getItem(historyKey(userId)));
    return Array.isArray(saved)?saved:[];
  }catch{return []}
}
export function rememberApplicationCommand(userId,command){
  if(!userId)return;
  const key=commandKey(command),history=commandHistory(userId);
  const entry={key,count:(history.find(item=>item?.key===key)?.count||0)+1};
  try{localStorage.setItem(historyKey(userId),JSON.stringify([entry,...history.filter(item=>item?.key!==key)].slice(0,80)))}catch{}
}
function CommandIcon({command}){
  return <span className="application-command-icon" aria-hidden="true">{command.applicationIconUrl?<img src={command.applicationIconUrl} alt=""/>:<Slash/>}</span>;
}
const EMPTY_ITEMS=[];
// What is typed up to the cursor, and a way to change it. Pass the result to the message box as `mentions`.
export function useMentionCaret(draft){
  const [caret,setCaretState]=React.useState(null),replace=React.useRef(null),text=React.useRef('');text.current=String(draft||'');
  // The cursor only matters for an @, so without one it doesn't redraw anything.
  const setCaret=React.useCallback(next=>setCaretState(text.current.includes('@')?next:null),[]),before=String(draft||'').slice(0,caret??undefined);
  return {before,match:before.match(/(?:^|\s)@([^\s@]*)$/),setCaret,replace,
    choose:token=>replace.current?.(before.replace(/(^|\s)@[^\s@]*$/,(_,space)=>space+token+' ')),
    cancel:()=>replace.current?.(before.replace(/@([^\s@]*)$/,'$1'))};
}

// Follows every key for what is inside it, so the chat around it doesn't have to. children(draft, mentions)
export function DraftScope({store,onMentionQuery,children}){
  const draft=useDraft(store),mentions=useMentionCaret(draft),query=(mentions.match?.[1]||'').toLowerCase();
  React.useEffect(()=>onMentionQuery?.(query),[query,onMentionQuery]);
  return children(draft,mentions);
}

export function CommunityComposerInput({
  inputRef,
  commands = EMPTY_COMMANDS,
  onCommandSelect,
  onCommandFieldsChange,
  suggestUrl, // where a command option asks the bot for suggestions
  selectedCommandApp,
  roles = EMPTY_ITEMS,
  massMentions = true, // false when this person may not ping @everyone here, so it stays plain text
  commandUserId,
  value,
  onChange,
  placeholder,
  disabled,
  autoFocusKey,
  emojis = EMPTY_ITEMS,
  members = EMPTY_ITEMS,
  channels = EMPTY_ITEMS,
  onMentionKeyDown,
  mentions, // from useMentionCaret: where the cursor is, so an @ in the middle of a sentence works too
  onPasteImage,
  onEditLast,
  onEscape,
  onSubstitute,
  Avatar, // draws people in the slash command picker
  onVoice, // phones: with nothing typed, the send button records a voice message instead
}) {
  const spellcheck=useChatPref('spellcheck');
  const localRef = React.useRef(null), ref = inputRef || localRef,
    lastInput = React.useRef(null),
    pendingCaret = React.useRef(null),
    byName = React.useMemo(()=>new Map(emojis.map((emoji) => [emoji.name.toLowerCase(), emoji])),[emojis]),
    byToken = React.useMemo(()=>new Map(
      emojis.map((emoji) => [`:${emoji.communityId}_${emoji.name}:`, emoji]),
    ),[emojis]),
    membersByToken = React.useMemo(()=>new Map(
      members.flatMap((member) => [
        [`<@${member.publicId || member.id}>`, member],
        [`<@${member.id}>`, member],
      ]),
    ),[members]),
    rolesByToken = React.useMemo(()=>new Map(roles.filter(role=>role.name!=='@everyone').map(role=>[`<@&${role.id}>`,role])),[roles]);
  useTypeToFocus(ref);
  // Files dropped anywhere on this chat attach the same way as pasted ones.
  const fileDrop=React.useRef(null),takesFiles=Boolean(onPasteImage);
  React.useLayoutEffect(()=>{fileDrop.current={node:ref.current,disabled,add:onPasteImage}});
  React.useEffect(()=>takesFiles?acceptChatFiles(fileDrop):undefined,[takesFiles]);
  // A typed <@id> for someone outside this member list.
  const [resolvedUsers,setResolvedUsers]=React.useState(()=>new Map()),userRequests=React.useRef(new Set());
  React.useEffect(()=>{for(const [token,id] of String(value||'').matchAll(/<@(\d+)>/g)){if(membersByToken.has(token)||userRequests.current.has(id))continue;userRequests.current.add(id);lookupMentionedUser(id).then(found=>{lastInput.current=null;setResolvedUsers(current=>new Map(current).set(token,found||{username:'unknown-user',displayName:'unknown-user',unavailable:true}))})}},[value,membersByToken]);
  const [resolvedChannels,setResolvedChannels]=React.useState([]),channelRequests=React.useRef(new Set());
  React.useEffect(()=>{const ids=[...String(value||'').matchAll(/<#(\d+)>/g)].map(m=>m[1]);for(const id of ids){if(channels.some(c=>String(c.id)===id||String(c.publicId)===id)||channelRequests.current.has(id))continue;channelRequests.current.add(id);fetch('/api/channel-mentions/'+id).then(r=>r.ok?r.json():null).then(d=>{lastInput.current=null;setResolvedChannels(current=>[...current.filter(c=>c.tokenId!==id),d?.channel?{...d.channel,tokenId:id}:{tokenId:id,name:'unknown-channel',unavailable:true}])}).catch(()=>{})}},[value,channels]);
  React.useLayoutEffect(()=>{resizeRichComposer(ref.current)},[value]);
  React.useEffect(()=>{const element=ref.current;if(!element)return;let width=element.clientWidth;const observer=new ResizeObserver(()=>{if(width!==element.clientWidth){width=element.clientWidth;resizeRichComposer(element)}});observer.observe(element);return()=>observer.disconnect()},[]);
  const emojiMenuRef=React.useRef(null),emojiMenuId=React.useId();
  const [emojiIndex,setEmojiIndex]=React.useState(0),[emojiBox,setEmojiBox]=React.useState(null),[dismissedEmoji,setDismissedEmoji]=React.useState(null);
  const emojiOptions=React.useMemo(()=>dismissedEmoji===value?[]:emojiSuggestions(value,emojis),[value,emojis,dismissedEmoji]);
  React.useLayoutEffect(()=>{setEmojiIndex(0);if(!emojiOptions.length||!ref.current){setEmojiBox(null);return}const rect=ref.current.closest('form')?.getBoundingClientRect();if(rect)setEmojiBox({left:Math.max(8,rect.left),bottom:innerHeight-rect.top+6,width:Math.min(rect.width,innerWidth-16)})},[value,emojiOptions.length]);
  React.useLayoutEffect(()=>{emojiMenuRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest',behavior:'auto'})},[emojiIndex,emojiBox]);
  const pickEmoji=item=>{lastInput.current=null;onChange(chooseEmojiSuggestion(value,item));setEmojiBox(null);requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}))};
  const [commandIndex,setCommandIndex]=React.useState(0),[commandBox,setCommandBox]=React.useState(null);
  const commandList=React.useRef(null),revealCommand=React.useRef(true);
  const slash=String(value||'').match(/^\/([a-z0-9_ -]*)$/i);
  const expanded=React.useMemo(()=>expandCommands(commands),[commands]);
  const structured=React.useMemo(()=>matchCommandDraft(commands,value,selectedCommandApp),[commands,value,selectedCommandApp]);
  const matching=slash?expanded.filter(command=>command.displayName.startsWith(slash[1].toLowerCase())):[];
  const byApp=new Map();
  for(const command of matching){
    if(!byApp.has(command.applicationId))byApp.set(command.applicationId,[]);
    byApp.get(command.applicationId).push(command);
  }
  const history=slash?commandHistory(commandUserId):[];
  const byKey=new Map(matching.map(command=>[commandKey(command),command]));
  const frequent=history.filter(item=>byKey.has(item?.key)).sort((a,b)=>b.count-a.count).slice(0,5).map(item=>byKey.get(item.key));
  const groups=[...(frequent.length?[{key:'frequent',label:'Frequently used',items:frequent}]:[]),
    ...Array.from(byApp,([key,items])=>({key,label:items[0].applicationName,items}))];
  const commandOptions=[];
  for(const group of groups){group.offset=commandOptions.length;commandOptions.push(...group.items)}
  React.useLayoutEffect(()=>{
    if(!revealCommand.current)return;
    revealCommand.current=false;
    const list=commandList.current,option=list?.querySelector('[aria-selected="true"]');
    if(!option)return;
    const bounds=list.getBoundingClientRect(),row=option.getBoundingClientRect();
    if(row.top<bounds.top)list.scrollTop-=bounds.top-row.top;
    else if(row.bottom>bounds.bottom)list.scrollTop+=row.bottom-bounds.bottom;
  },[commandIndex,commandBox]);
  React.useLayoutEffect(()=>{revealCommand.current=true;setCommandIndex(0);if(!slash||!commands.length||!ref.current){setCommandBox(null);return}const rect=ref.current.closest('form')?.getBoundingClientRect();if(!rect)return;setCommandBox({left:Math.max(8,rect.left),bottom:innerHeight-rect.top+7,width:Math.min(rect.width,innerWidth-16),height:Math.max(80,Math.min(440,rect.top-16))})},[value,commands]);
  const chooseCommand=command=>{
    const next='/'+(command.displayName||command.name)+' ';
    // Command selection inserts text rather than preserving the old typed caret.
    lastInput.current=null;
    pendingCaret.current=next.length;
    setChannelCaret(next.length);
    onCommandSelect?.(command);
    onChange(next);
    setCommandBox(null);
    requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}));
  };
  const [channelCaret,setChannelCaret]=React.useState(null);
  const [channelIndex,setChannelIndex]=React.useState(0),[channelBox,setChannelBox]=React.useState(null);
  const channelPrefix=String(value||'').slice(0,channelCaret??String(value||'').length);
  const channelMatch=channelPrefix.match(/(?:^|\s)#([^\s#]*)$/),channelQuery=(channelMatch?.[1]||'').toLowerCase();
  const channelOptions=channelMatch?channels.filter(channel=>channel.kind!=='category'&&channel.name.toLowerCase().includes(channelQuery)).slice(0,5):[];
  React.useLayoutEffect(()=>{setChannelIndex(0);if(!channelMatch||!ref.current){setChannelBox(null);return}const box=(ref.current.closest("form")||ref.current).getBoundingClientRect();setChannelBox({left:Math.max(8,box.left),bottom:window.innerHeight-box.top+7,width:Math.min(box.width,window.innerWidth-16)})},[value,channelCaret]);
  React.useLayoutEffect(()=>{mentions?.setCaret(channelCaret)},[channelCaret,String(value||'').includes('@')]);
  if(mentions)mentions.replace.current=before=>{
    const after=String(value||'').slice(channelPrefix.length);
    lastInput.current=null;
    pendingCaret.current=before.length;
    setChannelCaret(before.length);
    onChange(before+(/\s$/.test(before)?after.replace(/^ /,''):after));
    requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}));
  };
  const chooseChannel=channel=>{
    if(!channel)return;
    const token='<#'+(channel.publicId||channel.id)+'> ';
    const prefix=channelPrefix.replace(/(^|\s)#[^\s#]*$/,(_,space)=>space+token);
    const next=prefix+String(value).slice(channelPrefix.length);
    lastInput.current=null;
    pendingCaret.current=prefix.length;
    setChannelCaret(prefix.length);
    onChange(next);
    setChannelBox(null);
    requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}));
  };
  React.useLayoutEffect(()=>{
    const editor=ref.current;if(!editor)return;
    composerInserts.set(editor,text=>{
      const current=String(value||''),at=Math.min(channelCaret??current.length,current.length);
      lastInput.current=null;
      pendingCaret.current=at+text.length;
      setChannelCaret(at+text.length);
      onChange(current.slice(0,at)+text+current.slice(at));
      requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}));
    });
    return()=>{composerInserts.delete(editor)};
  });
  // Another chat's draft starts with the cursor at its end.
  React.useLayoutEffect(()=>setChannelCaret(null),[autoFocusKey]);
  const highlightLinks = React.useCallback(() => {
    if (!ref.current || !window.CSS?.highlights || !window.Highlight) return;
    const ranges = [],
      walker = document.createTreeWalker(ref.current, NodeFilter.SHOW_TEXT),
      pattern = /(?:https?:\/\/|www\.)[^\s<]+/gi;
    let node;
    while ((node = walker.nextNode())) {
      for (const match of node.textContent.matchAll(pattern)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        ranges.push(range);
      }
    }
    if (ranges.length)
      CSS.highlights.set("mooted-composer-links", new Highlight(...ranges));
    else CSS.highlights.delete("mooted-composer-links");
  }, []);
  const read = (node) => composerText(node, node === ref.current);
  const rememberChannelCaret=()=>{
    const selection=window.getSelection(),editor=ref.current;
    if(!editor||!selection?.rangeCount||!editor.contains(selection.focusNode))return;
    const range=document.createRange();range.selectNodeContents(editor);range.setEnd(selection.focusNode,selection.focusOffset);
    setChannelCaret(read(range.cloneContents()).length);
  };
  const deletePreviousMention=event=>{
    const editor=ref.current,selection=window.getSelection();
    if(!editor||!selection?.isCollapsed||!selection.rangeCount||!editor.contains(selection.focusNode))return false;
    const before=document.createRange();before.selectNodeContents(editor);before.setEnd(selection.focusNode,selection.focusOffset);
    const prefix=read(before.cloneContents()),match=prefix.match(/<(?:@&?\d+|#\d+|t:-?\d+(?::[tTdDfFRsS])?)>$/);
    if(!match)return false;
    // Mentions are non-editable chips. Delete the whole token ourselves rather
    // than relying on browsers to move backwards across contenteditable=false.
    event.preventDefault();
    const start=prefix.length-match[0].length,raw=read(editor);
    pendingCaret.current=start;
    lastInput.current=null;
    setChannelCaret(start);
    onChange(raw.slice(0,start)+raw.slice(prefix.length));
    return true;
  };
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    if (!String(value || '')) { ref.current.replaceChildren(); lastInput.current=''; resizeRichComposer(ref.current); return; }
    if (String(value || "") === lastInput.current) return;
    const hadFocus=document.activeElement===ref.current;
    const previousSelection=window.getSelection();
    const savedCaret=hadFocus&&previousSelection?.rangeCount&&ref.current.contains(previousSelection.anchorNode)&&ref.current.contains(previousSelection.focusNode)
      ? [caretOffset(ref.current,previousSelection.anchorNode,previousSelection.anchorOffset),caretOffset(ref.current,previousSelection.focusNode,previousSelection.focusOffset)] : null;
    const insertionCaret=pendingCaret.current;
    pendingCaret.current=null;
    const parts = String(value || "").split(/(<t:-?\d+(?::[a-z])?>|:[a-z0-9_]+:|<@&?\d+>|<#\d+>)/gi),
      nodes = [];
    for (const part of parts) {
      const match = part.match(/^:([a-z0-9_]+):$/i),
        emoji = byToken.get(part) || (match && byName.get(match[1].toLowerCase())),
        mentionedMember = membersByToken.get(part) || resolvedUsers.get(part),mentionedChannel=[...channels,...resolvedChannels].find(channel=>part===`<#${channel.tokenId}>`||part===`<#${channel.publicId||channel.id}>`||part===`<#${channel.id}>`);
      const timestamp = parseTimestampToken(part);
      if (timestamp) {
        const chip = document.createElement("span");
        chip.className = "composer-timestamp";
        chip.contentEditable = "false";
        chip.dataset.token = part;
        chip.title = "Edit timestamp";
        chip.textContent = formatTimestamp(timestamp.seconds, timestamp.style);
        nodes.push(chip);
      } else if (emoji) {
        const image = document.createElement("img");
        image.src = emoji.imageUrl;
        image.alt = `:${emoji.name}:`;
        image.dataset.token = `:${emoji.communityId}_${emoji.name}:`;
        image.title = `:${emoji.name}:`;
        image.contentEditable = "false";
        image.draggable = false;
        nodes.push(image);
      } else if (mentionedMember) {
        const mention = document.createElement("span");
        mention.className = "composer-user-mention";
        mention.contentEditable = "false";
        mention.dataset.token = mentionedMember.unavailable ? part : `<@${mentionedMember.publicId || mentionedMember.id}>`;
        mention.title = `@${mentionedMember.username}`;
        mention.textContent = `@${mentionedMember.displayName}`;
        nodes.push(mention);
      } else if (rolesByToken.has(part)) {
        const role = rolesByToken.get(part), mention = document.createElement("span");
        mention.className = "composer-role-mention";
        mention.contentEditable = "false";
        mention.dataset.token = part;
        mention.title = mention.textContent = `@${role.name}`;
        if (/^#[0-9a-f]{6}$/i.test(role.color || "") && role.color.toLowerCase() !== "#ffffff") mention.style.setProperty("--role-mention-colour", role.color);
        nodes.push(mention);
      } else if(mentionedChannel){const mention=document.createElement("span");mention.className="composer-user-mention composer-channel-mention";mention.contentEditable="false";mention.dataset.token=part;if(mentionedChannel.kind==='voice'){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2');svg.setAttribute('aria-hidden','true');svg.classList.add('channel-mention-voice-icon');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M11 5 6 9H3v6h3l5 4V5Z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14');svg.append(path);mention.append(svg,document.createTextNode(mentionedChannel.name));}else mention.textContent='#'+mentionedChannel.name;if(mentionedChannel.communityName){const label=document.createElement('span');label.className='composer-channel-server-name';label.textContent=mentionedChannel.communityName+' › ';mention.prepend(label);if(mentionedChannel.communityIcon){const image=document.createElement('img');image.className='composer-channel-server-icon';image.src=mentionedChannel.communityIcon;image.alt='';image.draggable=false;mention.prepend(image)}else{const initial=document.createElement('span');initial.className='composer-channel-server-icon composer-channel-server-initial';initial.textContent=mentionedChannel.communityName.slice(0,1);mention.prepend(initial)}}nodes.push(mention);
      } else if (/^<#\d+>$/.test(part)){const mention=document.createElement('span');mention.className='composer-user-mention composer-channel-mention unavailable';mention.contentEditable='false';mention.dataset.token=part;mention.textContent='#unknown-channel';nodes.push(mention);} else if (part) nodes.push(document.createTextNode(part));
    }
    ref.current.replaceChildren(...nodes);
    decorateComposer(ref.current);
    twemojifyComposer(ref.current);
    // Safari needs an editable text position after a terminal emoji or mention.
    if (ref.current.lastChild?.dataset?.token) ref.current.append(document.createTextNode('\u200b'));
    lastInput.current = String(value || "");
    if(!hadFocus&&insertionCaret==null){highlightLinks();return;}
    const range = document.createRange(),
      selection = window.getSelection();
    ref.current.focus({ preventScroll: true });
    if(insertionCaret!=null){
      const point=caretPoint(ref.current,insertionCaret,true);
      range.setStart(...point);range.collapse(true);
      selection.removeAllRanges();selection.addRange(range);
    }else if(savedCaret){
      selection.setBaseAndExtent(...caretPoint(ref.current,savedCaret[0]),...caretPoint(ref.current,savedCaret[1]));
    }else{
      range.selectNodeContents(ref.current);range.collapse(false);
      selection.removeAllRanges();selection.addRange(range);
    }
    rememberChannelCaret();
    highlightLinks();
  }, [value, emojis, members, channels, rolesByToken, resolvedChannels, resolvedUsers]);
  React.useEffect(
    () => () => CSS.highlights?.delete("mooted-composer-links"),
    [],
  );
  React.useEffect(() => {
    if (disabled||matchMedia('(max-width: 767px), (max-width: 1023px) and (pointer: coarse)').matches) return undefined;
    const frame = requestAnimationFrame(() => {
      if (!ref.current) return;
      ref.current.focus({ preventScroll: true });
      const range = document.createRange(),
        selection = window.getSelection();
      range.selectNodeContents(ref.current);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    });
    return () => cancelAnimationFrame(frame);
  }, [autoFocusKey, disabled]);
  // Clicking the composer's padding (a wrapper around the editor, up to its form) focuses the editor.
  React.useEffect(() => {
    const editor = ref.current, host = editor?.closest("form") || editor?.parentElement;
    if (!editor || !host) return undefined;
    const down = (event) => {
      if (disabled || event.button !== 0 || editor.contains(event.target) || !event.target.contains?.(editor)) return;
      event.preventDefault();
      if (document.activeElement === editor) return;
      editor.focus({ preventScroll: true });
      const range = document.createRange(), selection = window.getSelection();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    };
    host.addEventListener("mousedown", down);
    return () => host.removeEventListener("mousedown", down);
  }, [disabled]);
  React.useLayoutEffect(()=>{if(!structured?.options?.length)onCommandFieldsChange?.(null)},[structured,onCommandFieldsChange]);
  if(structured?.options?.length&&onCommandFieldsChange)return <CommandFields key={commandKey(structured)} command={structured} draft={value} members={members} channels={channels} roles={roles} Avatar={Avatar} disabled={disabled} suggestUrl={suggestUrl} onPayload={onCommandFieldsChange} onCancel={()=>{onChange('');requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}))}}/>;
  return (
    <> <div
      ref={ref}
      className={`community-composer-rich${disabled ? " disabled" : ""}`}
      contentEditable={!disabled}
      suppressContentEditableWarning
      spellCheck={spellcheck}
      role="textbox"
      aria-autocomplete="list"
      aria-expanded={Boolean(emojiBox&&emojiOptions.length)}
      aria-controls={emojiBox&&emojiOptions.length?emojiMenuId:undefined}
      aria-activedescendant={emojiBox&&emojiOptions.length?emojiMenuId+'-'+emojiIndex:undefined}
      aria-label={placeholder}
      data-mass-mentions={massMentions || undefined}
      data-placeholder={placeholder}
      onKeyUp={rememberChannelCaret}
      onMouseUp={rememberChannelCaret}
      onBlur={rememberChannelCaret}
      onBeforeInput={event=>{if(event.nativeEvent.inputType==='deleteContentBackward'&&!event.nativeEvent.isComposing)deletePreviousMention(event)}}
      onInput={(event) => {
        rememberChannelCaret();
        const raw = read(event.currentTarget);
        const next = /[^\n]/.test(raw) ? (event.nativeEvent.isComposing?raw:replaceComposerEmojiShortcodes(raw,emojis)) : '';
        if (!next && !event.nativeEvent.isComposing) event.currentTarget.replaceChildren();
        const tokens=[...next.matchAll(/<(?:@&?\d+|#\d+|t:-?\d+(?::[tTdDfFRsS])?)>/g)].map(match=>match[0]).filter(token=>!token.startsWith('<@&')||rolesByToken.has(token));
        const rendered=new Set(Array.from(event.currentTarget.querySelectorAll('[data-token]'),node=>node.dataset.token));
        lastInput.current = next!==raw||tokens.some(token=>!rendered.has(token))&&!event.nativeEvent.isComposing ? null : next;
        onChange(next);
        if (!event.nativeEvent.isComposing) { decorateComposer(event.currentTarget); twemojifyComposer(event.currentTarget); }
        resizeRichComposer(event.currentTarget);
        highlightLinks();
      }}
      onCompositionEnd={event => { decorateComposer(event.currentTarget); twemojifyComposer(event.currentTarget); resizeRichComposer(event.currentTarget); highlightLinks(); }}
      onFocus={highlightLinks}
      onPaste={(event) => {
        const images=Array.from(event.clipboardData?.files||[]).filter(file=>/^(image|video)\//.test(file.type)||file.type==='application/pdf');
        if(images.length){event.preventDefault();images.forEach(file=>onPasteImage?.(file));return}
        const image =
          Array.from(event.clipboardData?.items || [])
            .find(
              (item) => item.kind === "file" && (/^(image|video)\//.test(item.type)||item.type==='application/pdf'),
            )
            ?.getAsFile() ||
          Array.from(event.clipboardData?.files || []).find((file) =>
            /^(image|video)\//.test(file.type)||file.type==='application/pdf',
          );
        if (!image) {const text=clipboardText(event.clipboardData);if(text){event.preventDefault();if(/[\r\n]/.test(text))document.execCommand("insertHTML",false,pastedLines(text));else document.execCommand("insertText",false,text)}return;}
        event.preventDefault();
        onPasteImage?.(image);
      }}
      onKeyDown={(event) => {
        const newLine=event.key==='Enter'&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey&&returnStartsLine(event.currentTarget);
        if(event.key==='Enter'&&event.repeat&&!event.shiftKey&&!newLine){event.preventDefault();return}
        if(composerFormatShortcut(event))return;
        if(event.nativeEvent.isComposing)return;
        if(event.key==='Backspace'&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&deletePreviousMention(event))return;
        if(event.key==='Enter'&&event.shiftKey){
          event.preventDefault();
          document.execCommand('insertLineBreak');
          return;
        }
        if(commandOptions.length&&commandBox&&['ArrowDown','ArrowUp','Enter','Tab','Escape'].includes(event.key)){revealCommand.current=true;event.preventDefault();event.stopPropagation();if(event.key==='ArrowDown')setCommandIndex(index=>(index+1)%commandOptions.length);else if(event.key==='ArrowUp')setCommandIndex(index=>(index-1+commandOptions.length)%commandOptions.length);else if(event.key==='Escape')setCommandBox(null);else chooseCommand(commandOptions[commandIndex]||commandOptions[0]);return}
        if(channelOptions.length){if(['ArrowDown','ArrowUp','Enter','Tab','Escape'].includes(event.key)){event.preventDefault();event.stopPropagation();if(event.key==='ArrowDown')setChannelIndex(index=>(index+1)%channelOptions.length);else if(event.key==='ArrowUp')setChannelIndex(index=>(index-1+channelOptions.length)%channelOptions.length);else if(event.key==='Escape'){setChannelBox(null);onChange(String(value).replace(/#([^\s#]*)$/,'$1'))}else chooseChannel(channelOptions[channelIndex]);return}}
        if(emojiBox&&emojiOptions.length&&['ArrowUp','ArrowDown','Enter','Tab','Escape'].includes(event.key)){event.preventDefault();event.stopPropagation();if(event.key==='ArrowDown')setEmojiIndex(index=>(index+1)%emojiOptions.length);else if(event.key==='ArrowUp')setEmojiIndex(index=>(index-1+emojiOptions.length)%emojiOptions.length);else if(event.key==='Escape'){setDismissedEmoji(value);setEmojiBox(null)}else pickEmoji(emojiOptions[emojiIndex]||emojiOptions[0]);return}
        if (onMentionKeyDown?.(event)) return;
        if (onEditLast && wantsEditLastMessage(event, value) && onEditLast()) { event.preventDefault(); return; }
        if (event.key === "Escape" && !event.shiftKey && onEscape?.()) { event.preventDefault(); event.stopPropagation(); return; }
        if (newLine) { event.preventDefault(); document.execCommand('insertLineBreak'); return; }
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          const form = event.currentTarget.closest("form");
          // "s/find/replace" edits your latest message; if nothing matches it is sent as normal text.
          const command = onSubstitute ? parseSubstitution(value) : null;
          if (command) {
            Promise.resolve(onSubstitute(command)).then((done) => { if (done) onChange(""); else form?.requestSubmit(); }).catch(() => form?.requestSubmit());
            return;
          }
          form?.requestSubmit();
        }
      }}
    />{emojiBox&&emojiOptions.length>0&&createPortal(<div ref={emojiMenuRef} id={emojiMenuId} className="composer-emoji-suggestions" role="listbox" aria-label="Matching emojis" style={emojiBox}><header>Emoji matching {String(value).match(/:[^\s:]*$/)?.[0]}</header>{emojiOptions.map((item,index)=><button type="button" role="option" aria-selected={index===emojiIndex} className={index===emojiIndex?'active':''} id={emojiMenuId+'-'+index} key={item.kind+':'+(item.id||item.emoji||item.name)} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setEmojiIndex(index)} onClick={()=>pickEmoji(item)}><span className="composer-suggestion-icon">{item.kind==='custom'?<img src={item.imageUrl} alt=""/>:<Twemoji>{item.emoji}</Twemoji>}</span><span>:{item.name}:</span>{item.communityName&&<small>{item.communityName}</small>}</button>)}</div>,document.body)}{commandBox&&commandOptions.length>0&&createPortal(<div className="application-command-picker" style={commandBox}>
      <nav aria-label="Command groups">{groups.map(group=><button type="button" key={group.key} title={group.label} aria-label={group.label} onMouseDown={event=>event.preventDefault()} onClick={()=>{revealCommand.current=true;setCommandIndex(group.offset)}}>{group.key==='frequent'?<Clock3/>:<CommandIcon command={group.items[0]}/>}</button>)}</nav>
      <div className="application-command-list" ref={commandList} role="listbox" aria-label="Bot commands">{groups.map(group=><section role="group" aria-label={group.label} key={group.key}>
        <header>{group.key==='frequent'?<Clock3/>:<CommandIcon command={group.items[0]}/>} {group.label}</header>
        {group.items.map((command,index)=>{
          const optionIndex=group.offset+index;
          return <button type="button" role="option" aria-selected={commandIndex===optionIndex} key={commandKey(command)} onMouseDown={event=>event.preventDefault()} onPointerMove={()=>{revealCommand.current=false;setCommandIndex(optionIndex)}} onClick={()=>chooseCommand(command)}><CommandIcon command={command}/><div><b>/{command.displayName||command.name}{command.options?.length>0&&<code className="command-usage" translate="no">{' '+command.usage.split(' ').slice(1).join(' ')}</code>}</b><small>{command.description}</small></div><em>{command.applicationName}</em></button>;
        })}
      </section>)}</div>
    </div>,document.body)}<ComposerScrollbar editorRef={ref} value={value}/>{onVoice&&!disabled&&!String(value||'').trim()?<button type="button" key="voice" className="mobile-send-message mobile-voice-message" aria-label="Record a voice message" onClick={onVoice}><Mic/></button>:<button
      key="send"
      type="submit"
      className="mobile-send-message"
      aria-label="Send message"
      disabled={disabled}
      onPointerDown={event=>{
        // Keep the keyboard from moving the composer before the tap submits.
        if(document.activeElement===ref.current)event.preventDefault();
      }}
    ><Send/></button>}{channelBox&&channelOptions.length>0&&createPortal(<div className="community-mention-picker channel-mention-picker" role="listbox" aria-label="Channels" style={channelBox}><header>CHANNELS</header>{channelOptions.map((channel,index)=><button type="button" role="option" aria-selected={index===channelIndex} className={index===channelIndex?"active":""} key={channel.id} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setChannelIndex(index)} onClick={()=>chooseChannel(channel)}><span className="mention-picker-symbol">{channel.kind==="voice"?<Volume2/>:channel.kind==="forum"?<MessageCircle/>:<Hash/>}</span><span><b>{channel.name}</b><small>{channel.kind==='voice'?'Voice channel':channel.kind==='forum'?'Forum':'Text channel'}</small></span></button>)}</div>,document.body)}</>
  );
}
