// The emoji, GIF and sticker picker.
import React from 'react';
import {ChevronDown, Search} from 'lucide-react';
import {MobileAppSheet,useMobileAppSheet} from '../mobile-app-sheet.jsx';
import MobilePickerDock from '../mobile-picker-dock.jsx';
import {EmojiFavouriteMenu} from '../emoji-favourite-menu.jsx';
import {useEmojiFavourites} from '../emoji-favourites.js';
import {Twemoji} from '../twemoji.jsx';
import {currentComposer} from '../message-navigation.js';
import {navigatePicker} from '../picker-navigation.js';
import {StickerBrowser} from '../sticker-ui.jsx';
import {GifBrowser} from '../gif-browser.jsx';
import {EmojiSectionIcon, randomPreviewHand, rememberPickedEmoji, useFrequentEmojis} from '../emoji-picker-rail.jsx';
import {savedEmojiSkinTone, mootedEmojiSections, applyEmojiSkinTone, emojiSkinTones} from './emoji.js';

export function ServerEmojiPicker({
  groups = [],
  onPick,
  onClose,
  className = "",
  communityId = null,
  communityIcon = "",
  initialTab = "emoji",
  emojiOnly = false,
  stickers = false,
  channelId = null,
  onTabChange,
}) {
  const startTab = initialTab === "gifs" || (stickers && initialTab === "stickers") ? initialTab : "emoji";
  const [query, setQuery] = React.useState(""),
    [tab, setTab] = React.useState(startTab),
    [preview, setPreview] = React.useState({
      emoji: "😊",
      name: "What's Your Mood?",
    }),
    [activeCategory, setActiveCategory] = React.useState(null),
    [collapsedServers, setCollapsedServers] = React.useState(() => new Set()),
    [collapsedSections, setCollapsedSections] = React.useState(() => new Set()),
    [skinTone, setSkinTone] = React.useState(savedEmojiSkinTone),
    [skinMenu, setSkinMenu] = React.useState(false),
    [previewHand] = React.useState(randomPreviewHand);
  const scrollRef = React.useRef(null),
    sections = React.useRef({}),
    jumpedTo = React.useRef(null);
  // The composer buttons switch the open picker's tab without remounting it.
  React.useEffect(() => { setTab(startTab); }, [startTab]);
  const selectTab = (next) => { setTab(next); onTabChange?.(next); };
  const mobile=useMobileAppSheet();
  const docked=Boolean(mobile&&onClose&&/(?:^|\s)(?:dm-composer-emoji|server-composer-emoji)(?:\s|$)/.test(className));
  const [emojiLimit,setEmojiLimit]=React.useState(160);
  const [favourites,toggleFavourite]=useEmojiFavourites();
  const frequent=useFrequentEmojis();
  const [emojiMenu,setEmojiMenu]=React.useState(null);
  // Escape closes the small menus first, then the picker, and nothing behind it.
  const escapePicker=React.useRef(null);escapePicker.current=emojiMenu||!skinMenu&&!onClose?null:()=>skinMenu?setSkinMenu(false):onClose();
  React.useEffect(()=>{const escape=event=>{if(event.key!=='Escape'||event.isComposing||event.defaultPrevented||!escapePicker.current)return;event.preventDefault();event.stopPropagation();escapePicker.current();requestAnimationFrame(()=>{if(document.activeElement===document.body)currentComposer()?.querySelector('.community-composer-rich')?.focus({preventScroll:true})})};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true)},[]);
  const openEmojiMenu=(event,item)=>{event.preventDefault();event.stopPropagation();setEmojiMenu({item,x:event.clientX,y:event.clientY})};
  const closeEmojiMenu=()=>{setEmojiMenu(null);requestAnimationFrame(()=>scrollRef.current?.closest('.mooted-emoji-picker')?.querySelector('input')?.focus({preventScroll:true}))};
  const customEmojis=groups.flatMap(group=>group.emojis.map(emoji=>({...emoji,communityId:emoji.communityId??group.communityId})));
  const resolveListed=item=>item.kind==='custom'?({...item,custom:customEmojis.find(emoji=>String(emoji.id)===item.key.slice(7))}):item;
  const visibleFavourites=favourites.map(resolveListed).filter(item=>item.kind!=='custom'||item.custom);
  const search = query.trim().toLowerCase();
  const visibleFrequent=search?[]:frequent.map(resolveListed).filter(item=>item.kind!=='custom'||item.custom);
  const filtered = mootedEmojiSections.map((section) => ({
    ...{ id: section[0], name: section[1], icon: section[2] },
    emojis: section[3].filter(
      (item) =>
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.shortcode.includes(search) ||
        item.aliases.some((alias) => alias.includes(search)),
    ),
  }));
  // While searching, community emoji groups with no matches are left out entirely (no empty headers).
  const searchedGroups=groups.map(group=>({...group,emojis:group.emojis.filter(emoji=>!search||emoji.name.toLowerCase().includes(search))})).filter(group=>!search||group.emojis.length>0);
  // On the phone dock, add emoji sections in chunks so opening the picker stays fast.
  const totalFiltered=filtered.reduce((count,section)=>count+section.emojis.length,0);
  let remainingEmojis=docked?emojiLimit:Infinity;
  const sectionRows=filtered.map(section=>{
    if(!Number.isFinite(remainingEmojis))return {...section,visible:section.emojis};
    if(remainingEmojis<=0||!section.emojis.length)return {...section,visible:[]};
    const visible=section.emojis.slice(0,remainingEmojis);
    remainingEmojis-=visible.length;
    return {...section,visible};
  });
  const railIds=[...(visibleFrequent.length?["recent"]:[]),...(visibleFavourites.length?["favourites"]:[]),...searchedGroups.map(group=>`custom-${group.communityId}`),...filtered.map(section=>section.id)];
  const currentCategory=railIds.includes(activeCategory)?activeCategory:railIds[0];
  const choose = (emoji, name) => {
    rememberPickedEmoji({kind:"unicode",key:"unicode:"+emoji,token:emoji,name:String(name||"").replace(/^:|:$/g,"")});
    onPick(emoji);
    setPreview({ emoji, name });
  };
  const chooseCustom = (emoji) => {
    const label = `:${emoji.name}:`, token = `:${emoji.communityId}_${emoji.name}:`;
    rememberPickedEmoji({kind:"custom",key:"custom:"+emoji.id,token,name:emoji.name});
    onPick(token, { text: label });
    setPreview({ emoji: <img src={emoji.imageUrl} alt="" />, name: label });
  };
  const chooseSkinTone = (tone) => {
    setSkinTone(tone);
    localStorage.setItem("mooted-emoji-skin-tone", tone);
    setSkinMenu(false);
  };
  const toggleSection = (id) =>
    setCollapsedSections((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleServer = (id) =>
    setCollapsedServers((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const expand = (setter, id) => setter((current) => { if (!current.has(id)) return current; const next = new Set(current); next.delete(id); return next; });
  const scrollTo = (id) => {
    setTab("emoji");
    setActiveCategory(id);
    jumpedTo.current = Date.now();
    if (id.startsWith("custom-")) expand(setCollapsedServers, Number(id.slice(7)) || id.slice(7));
    else expand(setCollapsedSections, id);
    const unicodeIndex = docked ? filtered.findIndex((section) => section.id === id) : -1;
    if (unicodeIndex >= 0) {
      let needed = 0;
      for (let index = 0; index < unicodeIndex; index++) needed += filtered[index].emojis.length;
      const target = needed + Math.min(filtered[unicodeIndex].emojis.length, 120);
      setEmojiLimit((current) => Math.max(current, target));
      requestAnimationFrame(() => requestAnimationFrame(() => sections.current[id]?.scrollIntoView({ behavior: "auto", block: "start" })));
      return;
    }
    sections.current[id]?.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  };
  // Highlight the rail icon of the section at the top of the list while scrolling.
  const trackScroll = () => {
    const main = scrollRef.current;
    if (!main) return;
    if (docked && main.scrollHeight - main.scrollTop - main.clientHeight < 420) {
      setEmojiLimit((limit) => (limit < totalFiltered ? Math.min(totalFiltered, limit + 180) : limit));
    }
    // Don't let the jump from a rail click re-pick a neighbouring section (e.g. a short one at the end).
    if (Date.now() - (jumpedTo.current || 0) < 120) return;
    const top = main.getBoundingClientRect().top + 12;
    let id = null;
    for (const node of main.querySelectorAll(":scope>section[data-section]")) {
      if (node.getBoundingClientRect().top <= top) id = node.dataset.section;
      else break;
    }
    if (id && id !== activeCategory) setActiveCategory(id);
  };
  const sectionHeading = (id, label, icon, collapsed, onToggle) => (
    <h3>
      <button type="button" aria-expanded={!collapsed} onClick={onToggle}>
        {icon}
        <span>{label}</span>
        <ChevronDown className={collapsed ? "collapsed" : ""} />
      </button>
    </h3>
  );
  const listedButton = (item) => (
    <button type="button" key={item.key} title={item.name} aria-label={item.name} onContextMenu={event=>openEmojiMenu(event,item)} onClick={()=>item.kind==='custom'?chooseCustom(item.custom):choose(item.token,item.name)} onMouseEnter={()=>setPreview({emoji:item.kind==='custom'?<img src={item.custom.imageUrl} alt=""/>:item.token,name:item.kind==='custom'?`:${item.custom.name}:`:`:${String(item.name||"").replace(/^:|:$/g,"")}:`})}>{item.kind==='custom'?<img src={item.custom.imageUrl} alt={item.name}/>:<Twemoji>{item.token}</Twemoji>}</button>
  );
  const groupIcon = (group) => {
    const src = group.communityIcon || (group.communityId === communityId && communityIcon);
    return src ? <img src={src} alt="" /> : <span>{group.communityName.slice(0, 2).toUpperCase()}</span>;
  };
  const title=stickers?"Emojis, GIFs and stickers":"Emojis and GIFs";
  const picker=(
    <div
      className={`mooted-emoji-picker ${className}`}
      data-picker-tab={tab}
      onKeyDown={event=>navigatePicker(event,tab)}
      onMouseDown={(event) => {
        if (skinMenu && !event.target.closest(".mooted-skin-tone"))
          setSkinMenu(false);
      }}
    >
      <header role="tablist">
        {!emojiOnly && <button
          type="button"
          role="tab"
          aria-selected={tab === "gifs"}
          className={tab === "gifs" ? "active" : ""}
          onClick={() => selectTab("gifs")}
        >
          GIFs
        </button>}
        {stickers && <button
          type="button"
          role="tab"
          aria-selected={tab === "stickers"}
          className={tab === "stickers" ? "active" : ""}
          onClick={() => selectTab("stickers")}
        >
          Stickers
        </button>}
        <button
          type="button"
          role="tab"
          aria-selected={tab === "emoji"}
          className={tab === "emoji" ? "active" : ""}
          onClick={() => selectTab("emoji")}
        >
          Emojis
        </button>
      </header>
      {tab === "emoji" ? (
        <>
          <div className="mooted-emoji-search">
            <label>
              <Search />
              <input
                value={query}
                onChange={(event) => { setEmojiLimit(160); setQuery(event.target.value); }}
                autoFocus={!window.matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches}
                placeholder="Find the emoji of your dreams"
              />
            </label>
            <div className="mooted-skin-tone">
              <button
                type="button"
                aria-label="Choose emoji skin tone"
                title="Choose emoji skin tone"
                aria-expanded={skinMenu}
                onClick={() => setSkinMenu((value) => !value)}
              >
                <Twemoji>{applyEmojiSkinTone(previewHand, skinTone)}</Twemoji>
              </button>
              {skinMenu && (
                <div>
                  {emojiSkinTones.map((tone) => (
                    <button
                      type="button"
                      className={tone === skinTone ? "active" : ""}
                      aria-label={
                        tone ? "Choose skin tone" : "Use default skin tone"
                      }
                      key={tone || "default"}
                      onClick={() => chooseSkinTone(tone)}
                    >
                      <Twemoji>{applyEmojiSkinTone(previewHand, tone)}</Twemoji>
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>

          <div className="mooted-emoji-browser">
            <nav aria-label="Emoji categories">
              {visibleFrequent.length>0&&<button type="button" title="Frequently used" aria-label="Frequently used" className={currentCategory==='recent'?'active':''} onClick={()=>scrollTo('recent')}><EmojiSectionIcon id="recent"/></button>}
              {visibleFavourites.length>0&&<button type="button" title="Favourites" aria-label="Favourite emojis" className={currentCategory==='favourites'?'active':''} onClick={()=>scrollTo('favourites')}><EmojiSectionIcon id="favourites"/></button>}
              {searchedGroups.map((group) => (
                <button
                  type="button"
                  className={`emoji-rail-community${currentCategory === `custom-${group.communityId}` ? " active" : ""}`}
                  key={group.communityId}
                  title={group.communityName}
                  aria-label={group.communityName}
                  onClick={() => scrollTo(`custom-${group.communityId}`)}
                >
                  {groupIcon(group)}
                </button>
              ))}
              {filtered.map((section) => (
                <button
                  type="button"
                  className={currentCategory === section.id ? "active" : ""}
                  key={section.id}
                  title={section.name}
                  aria-label={section.name}
                  onClick={() => scrollTo(section.id)}
                >
                  <EmojiSectionIcon id={section.id} />
                </button>
              ))}
            </nav>
            <main ref={scrollRef} onScroll={trackScroll}>
              {visibleFrequent.length>0&&<section data-section="recent" ref={element=>{sections.current.recent=element}} className="mooted-emoji-frequent">{sectionHeading("recent","Frequently used",<EmojiSectionIcon id="recent"/>,collapsedSections.has("recent"),()=>toggleSection("recent"))}{!collapsedSections.has("recent")&&<div role="group" aria-label="Frequently used emojis">{visibleFrequent.map(listedButton)}</div>}</section>}
              {visibleFavourites.length>0&&<section data-section="favourites" ref={element=>{sections.current.favourites=element}} className="mooted-emoji-favourites">{sectionHeading("favourites","Favourites",<EmojiSectionIcon id="favourites"/>,collapsedSections.has("favourites"),()=>toggleSection("favourites"))}{!collapsedSections.has("favourites")&&<div className="emoji-favourites-grid" role="group" aria-label="Favourite emojis">{visibleFavourites.map(listedButton)}</div>}</section>}
              {searchedGroups.map((group) => (
                <section
                  key={group.communityId}
                  data-section={`custom-${group.communityId}`}
                  ref={(node) =>
                    (sections.current[`custom-${group.communityId}`] = node)
                  }
                >
                  {sectionHeading(`custom-${group.communityId}`, group.communityName, <i className="emoji-section-community">{groupIcon(group)}</i>, collapsedServers.has(group.communityId), () => toggleServer(group.communityId))}
                  {!collapsedServers.has(group.communityId) && (
                    <div>
                      {group.emojis
                        .map((emoji) => (
                          <button
                            type="button"
                            key={emoji.id}
                            title={`:${emoji.name}: · Right-click to favourite`}
                            onContextMenu={event=>openEmojiMenu(event,{kind:"custom",key:"custom:"+emoji.id,token:`:${emoji.communityId??group.communityId}_${emoji.name}:`,name:emoji.name})}
                            onMouseEnter={() =>
                              setPreview({
                                emoji: <img src={emoji.imageUrl} alt="" />,
                                name: `:${emoji.name}:`,
                              })
                            }
                            onClick={() => chooseCustom({...emoji,communityId:emoji.communityId??group.communityId})}
                          >
                            <img src={emoji.imageUrl} alt={`:${emoji.name}:`} />
                          </button>
                        ))}
                    </div>
                  )}
                </section>
              ))}
              {sectionRows.map(
                (section) =>
                  section.visible.length > 0 && (
                    <section
                      key={section.id}
                      data-section={section.id}
                      ref={(node) => (sections.current[section.id] = node)}
                    >
                      {sectionHeading(section.id, section.name, <EmojiSectionIcon id={section.id} />, collapsedSections.has(section.id), () => toggleSection(section.id))}
                      {!collapsedSections.has(section.id) && (
                        <div>
                          {section.visible.map((item, index) => (
                            <button
                              type="button"
                              key={`${section.id}-${index}`}
                              title={`:${item.shortcode}: · Right-click to favourite`}
                              onContextMenu={event=>{const token=applyEmojiSkinTone(item.emoji,skinTone);openEmojiMenu(event,{kind:"unicode",key:"unicode:"+token,token,name:item.shortcode})}}
                              onMouseEnter={() =>
                                setPreview({
                                  emoji: applyEmojiSkinTone(
                                    item.emoji,
                                    skinTone,
                                  ),
                                  name: `:${item.shortcode}:`,
                                })
                              }
                              onClick={() =>
                                choose(
                                  applyEmojiSkinTone(item.emoji, skinTone),
                                  `:${item.shortcode}:`,
                                )
                              }
                            >
                              {<Twemoji>{applyEmojiSkinTone(item.emoji, skinTone)}</Twemoji>}
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  ),
              )}
            </main>
          </div>
          {emojiMenu&&<EmojiFavouriteMenu menu={emojiMenu} favourite={favourites.some(item=>item.key===emojiMenu.item.key)} onClose={closeEmojiMenu} onToggle={event=>{toggleFavourite(event,emojiMenu.item);closeEmojiMenu()}}/>}
          <footer>
            <strong>{typeof preview.emoji==='string'?<Twemoji>{preview.emoji}</Twemoji>:preview.emoji}</strong>
            <span>{preview.name}</span>
          </footer>
        </>
      ) : tab === "stickers" ? (
        <StickerBrowser communityId={communityId} channelId={channelId} onPick={(sticker) => onPick("", { sticker })} />
      ) : (
        <GifBrowser onPick={(gif) => onPick("", { gif })} />
      )}
    </div>
  );
  // In a phone chat the picker replaces the keyboard instead of covering the chat as a popup.
  if(docked){
    return <MobilePickerDock title={title} onClose={onClose}>{picker}</MobilePickerDock>;
  }
  return <MobileAppSheet title={title} kind="emoji" onClose={onClose}>{picker}</MobileAppSheet>;
}
