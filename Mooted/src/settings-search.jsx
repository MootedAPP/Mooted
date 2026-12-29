import React from 'react';
import {ChevronRight} from 'lucide-react';
import {prefersReducedMotion} from './motion-preference.js';
import {SettingsNavIcon} from './settings-nav-icon.jsx';
import './settings-search.css';

// Every setting the search can find: page id, the setting's name exactly as its page shows it, other words people may
// type, and (when the name in the results should say more) a longer name. Add a line here when a page gains a setting.
export const SETTINGS=[
 ['profile','Username','name handle change'],
 ['profile','Display name','nickname'],
 ['profile','Pronouns',''],
 ['profile','Profile local time','time zone timezone clock'],
 ['profile','Nameplate','decoration member list'],
 ['profile','Avatar decoration','profile picture ring'],
 ['profile','Profile effect','decoration frame animation'],
 ['profile','Name style','font lettering display name effect'],
 ['profile','Avatar','profile picture photo pfp icon'],
 ['profile','Banner','profile picture cover background'],
 ['profile','Customise your badges','badge order hide'],
 ['profile','Profile tabs','board activity blog order reorder'],
 ['profile','Profile theme','colour color gradient accent'],
 ['profile','About me','bio description emoji links markdown'],
 ['account','Email address','mail change'],
 ['account','Password','change login sign in'],
 ['account','Account Standing','warnings ban strikes'],
 ['account','Two-factor authentication','2fa authenticator backup codes security'],
 ['account','Passkeys','passkey fingerprint face login sign in security'],
 ['account','Devices','sessions logged in sign out security'],
 ['account','Disable account','deactivate'],
 ['account','Delete account','remove close'],
 ['account','Blocked users','block unblock people'],
 ['account','Your reports','report reported safety outcome'],
 ['privacy','Who can see your full profile','limit hide private'],
 ['privacy','Who can see mutual friends on your profile?','hide private'],
 ['privacy','Friend requests','who can add'],
 ['privacy','Direct messages','dms who can message','Who can send you direct messages'],
 ['privacy','Incoming calls','who can call ring'],
 ['privacy','Group chats','who can add groups'],
 ['privacy','Message requests','strangers dms'],
 ['privacy','Share voice activity with friends','active now calls'],
 ['privacy','Usage analytics','data tracking'],
 ['privacy','Filter sensitive media','nsfw blur images safety'],
 ['privacy','Filter spam','safety scam'],
 ['privacy','Download your data','export request gdpr'],
 ['connections','Connections','github twitch website link accounts streaming'],
 ['subscriptions','Your membership','plus cancel renew billing'],
 ['subscriptions','Gift credit','plus time saved'],
 ['subscriptions','Payments','card billing payment information'],
 ['gifts','Redeem a gift','code plus'],
 ['gifts','Your gift links','send plus'],
 ['appearance','Chat font size','text bigger smaller zoom'],
 ['appearance','Space between message groups','spacing gap'],
 ['appearance','Message density','compact comfy dense'],
 ['appearance','Channel list typing indicators','avatars'],
 ['appearance','Show profile banners in direct messages','dms faded'],
 ['appearance','Show tab bar','tabs top'],
 ['appearance','Sidebar buttons','favourites plus get the app hide'],
 ['appearance','Show Active now on the home screen','friends activity'],
 ['appearance','App font','system font text'],
 ['appearance','Streaming privacy','streamer mode hide email invites'],
 ['theme','Base theme','dark light mode system appearance'],
 ['theme','Colour themes','color gradient background appearance'],
 ['theme','Your themes','custom create theme colour'],
 ['notifications','Desktop notifications','alerts push popup'],
 ['notifications','Unread count on the icon','badge number tab title'],
 ['notifications','Quiet mode','do not disturb mute dnd'],
 ['notifications','Notification sound','custom tone ringtone'],
 ['notifications','Volume','sound loud quiet','Notification volume'],
 ['notifications','Mentions','ping','Notify me about mentions'],
 ['notifications','Direct messages','dms','Notify me about direct messages'],
 ['notifications','Reactions','emoji','Notify me about reactions'],
 ['notifications','Friend requests','','Notify me about friend requests'],
 ['notifications','Events','','Notify me about events'],
 ['notifications','Email notifications','mail'],
 ['chat','Show embeds and link previews','website preview'],
 ['chat','Show reactions','emoji'],
 ['chat','Animate emoji','animated emojis moving'],
 ['chat','Automatically play GIFs','autoplay animated'],
 ['chat','Hide messages from blocked users','block'],
 ['chat','Show spoiler text','hidden reveal'],
 ['chat','Turn text smileys into emoji','emoticon convert :)'],
 ['chat','Remove tracking from links','privacy url'],
 ['chat','Double-click a message to edit or reply','double click'],
 ['chat','Timestamp','message box button date time','Timestamp button'],
 ['chat','GIFs','message box button','GIF button'],
 ['chat','Stickers','message box button','Sticker button'],
 ['chat','Emoji','message box button picker','Emoji button'],
 ['voice','Input device','microphone mic'],
 ['voice','Output device','speaker headphones'],
 ['voice','Input volume','microphone mic loud'],
 ['voice','Output volume','speaker headphones loud'],
 ['voice','Noise cancellation','microphone suppression background'],
 ['voice','Echo cancellation','microphone'],
 ['voice','Automatic gain control','microphone agc'],
 ['voice','Push-to-talk','push to talk ptt key talk controls'],
 ['voice','Mic test','microphone check'],
 ['voice','Camera','webcam video'],
 ['voice','Camera quality','webcam video resolution'],
 ['voice','Screen share quality','streaming resolution'],
 ['voice','Frame rate','fps screen share'],
 ['voice','Confirm before joining voice channels','ask'],
 ['voice','Confirm before starting calls','ask'],
 ['accessibility','Chat media saturation','colour images'],
 ['accessibility','Always underline message links',''],
 ['accessibility','Dim strikethrough text',''],
 ['accessibility','High contrast','colours'],
 ['accessibility','Message previews','direct messages list'],
 ['accessibility','Announce message notifications','screen reader'],
 ['accessibility','Show a focus ring on the message box','keyboard outline'],
 ['accessibility','Automatically play GIFs','autoplay animation'],
 ['accessibility','Reduce motion','animations'],
 ['language','Time format','24 hour 12 clock'],
 ['language','Date format','day month year iso'],
 ['language','Check spelling as you type','spellcheck spell checker'],
 ['shortcuts','Navigation','keyboard hotkeys keybinds','Navigation shortcuts'],
 ['shortcuts','Messaging','keyboard hotkeys keybinds','Messaging shortcuts'],
 ['shortcuts','Voice & video','keyboard hotkeys keybinds mute','Voice & video shortcuts'],
 ['privacy','Show recently played games','game activity history rich presence'],
 ['streamer','Turn on streamer mode','streaming privacy twitch obs hide'],
 ['streamer','Turn on by itself when I stream','streamer twitch obs automatic'],
 ['streamer','Hide personal details','streamer email private'],
 ['streamer','Hide invite links','streamer blur'],
 ['rich-presence','Share what you\'re playing','game activity rich presence'],
 ['overlay','Turn on the game overlay','in-game overlay voice speaking'],
 ['overlay','Use the overlay','game overlay shortcut hotkey keybind'],
 ['overlay','Show new messages','game overlay notifications'],
 ['overlay','Visibility','game overlay opacity transparent'],
 ['windows','Start minimised','tray startup'],
 ['windows','Minimise to tray','close button'],
 ['windows','Hardware acceleration','graphics gpu'],
 ['windows','Push-to-talk works in other apps','push to talk ptt global'],
 ['windows','Check for updates','version update'],
 ['advanced','Trust all external links','link warning'],
 ['advanced','Developer mode','copy id ids bots'],
 ['advanced','Hardware acceleration','graphics gpu'],
 ['advanced','Usage analytics','data tracking'],
].map(([page,label,words='',name=label])=>({page,label,words,name}));

const plain=value=>String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
const singular=word=>word.length>3?word.replace(/s$/,''):word;

// `groups` is the settings menu, so pages this person or device doesn't have are never offered.
// Every typed word has to appear. Settings whose own name matches come before ones found by a related word.
export function searchSettings(query,groups){
 const words=plain(query).split(/\s+/).filter(Boolean).map(singular);if(!words.length)return [];
 const has=text=>words.every(word=>text.includes(word)),results=[];
 for(const [,items] of groups)for(const [id,title,Icon] of items){
  const found=SETTINGS.filter(setting=>setting.page===id&&has(plain(setting.name+' '+setting.words))).map(setting=>({...setting,rank:has(plain(setting.name))?0:1})).sort((a,b)=>a.rank-b.rank);
  const page=has(plain(title));if(page||found.length)results.push({id,title,Icon,settings:found,rank:page?0:1+(found[0]?.rank??0)});
 }
 return results.sort((a,b)=>a.rank-b.rank);
}

// Waits for the page to be drawn, then scrolls to the setting and lights it up for a moment.
let looking=0;
export function showSetting(label){
 const turn=++looking,wanted=plain(label),until=Date.now()+3000;
 const look=()=>{
  if(turn!==looking)return;
  const content=document.querySelector('.ps-window')||document.querySelector('.settings-content'),busy=document.querySelector('.mobile-settings-animating');
  const target=!busy&&content&&([...content.querySelectorAll('[data-setting]')].find(node=>node.offsetParent&&plain(node.dataset.setting)===wanted)||[...content.querySelectorAll('b,h2,h3,h4,legend,label,strong,button,span')].find(node=>node.offsetParent&&!node.closest('.settings-title,.profile-preview-column')&&plain([...node.childNodes].filter(child=>child.nodeType===3).map(child=>child.textContent).join('').trim())===wanted));
  if(!target){if(Date.now()<until)setTimeout(look,60);return}
  const row=[target.closest('.toggle-row,.setting-select,.setting-action,.privacy-switch-row,.privacy-visibility'),target.closest('label'),target].find(node=>node&&node.offsetHeight<220)||target;
  row.scrollIntoView({block:'center',behavior:'auto'});
  row.animate?.([{boxShadow:'0 0 0 6px #7a73ff59',backgroundColor:'#7a73ff59',borderRadius:'4px'},{boxShadow:'0 0 0 6px #7a73ff59',backgroundColor:'#7a73ff59',borderRadius:'4px',offset:.6},{boxShadow:'0 0 0 6px #7a73ff00',backgroundColor:'#7a73ff00',borderRadius:'4px'}],{duration:prefersReducedMotion()?1200:1700,easing:'ease-out'});
 };
 setTimeout(look,60);
}

export function SettingsSearchResults({results,tab,onOpen}){
 if(!results.length)return <nav aria-label="Search results"><p className="settings-search-empty">No settings found</p></nav>;
 return <nav className="settings-search-results" aria-label="Search results">{results.map(({id,title,Icon,settings})=><section key={id}>
  <button type="button" className={tab===id?'active':''} onClick={()=>onOpen(id)}><SettingsNavIcon id={id} fallback={Icon}/><span>{title}</span></button>
  {settings.map(setting=><button type="button" className="settings-search-hit" key={setting.name} onClick={()=>onOpen(id,setting.label)}><span>{setting.name}</span></button>)}
 </section>)}</nav>;
}

export function MobileSettingsResults({results,onOpen}){
 if(!results.length)return <p className="mobile-settings-no-results">No settings found</p>;
 return results.map(({id,title,Icon,settings})=><section key={id}><div className="mobile-settings-group">
  <button type="button" onClick={()=>onOpen(id)}><span className="mobile-settings-row-icon"><Icon aria-hidden="true"/></span><span className="mobile-settings-row-label">{title}</span><ChevronRight className="mobile-settings-row-chevron" aria-hidden="true"/></button>
  {settings.map(setting=><button type="button" key={setting.name} onClick={()=>onOpen(id,setting.label)}><span className="mobile-settings-row-icon"/><span className="mobile-settings-row-label">{setting.name}</span></button>)}
 </div></section>);
}
