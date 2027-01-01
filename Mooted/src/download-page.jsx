import {useWebAppInstall} from './install-app.jsx';
import {webAppInstall} from './web-app-install.js';
import downloadCopy from '../content/download.json';
import {LandingDecor,LandingMasthead} from './landing-header.jsx';
import React from 'react';
import {ArrowRight,ArrowUpRight,Minus,Plus,Monitor,Globe,Download} from 'lucide-react';
import {downloadPlatform} from './download-platform.js';
import './download-page.css';
const platforms=[{id:'windows',name:downloadCopy.windows,label:downloadCopy.for_your_pc,description:downloadCopy.your_communities_conversations_and_calls_together_on},{id:'macos',name:downloadCopy.macos,label:downloadCopy.for_your_mac,description:downloadCopy.keep_your_conversations_close_while_you_work},{id:'linux',name:downloadCopy.linux,label:downloadCopy.for_your_workspace,description:downloadCopy.join_your_friends_from_your_favourite_desktop}];
function PlatformIcon({id}){return id==='windows'?<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="m2 4 9-1v8H2Zm11-1 9-1v9h-9ZM2 13h9v8l-9-1Zm11 0h9v9l-9-1Z"/></svg>:id==='macos'?<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.6 2c.1 1.5-.5 2.6-1.2 3.4-.8.9-2 1.5-3.1 1.4-.2-1.4.4-2.5 1.2-3.3.8-.9 2-1.5 3.1-1.5ZM20.5 17.5c-.5 1.2-.8 1.7-1.5 2.7-.9 1.3-2.1 2.9-3.6 2.9-1.3 0-1.7-.8-3.4-.8-1.7 0-2.2.8-3.5.8-1.5 0-2.6-1.4-3.5-2.7-2.4-3.4-2.7-7.5-1.2-9.8 1.1-1.7 2.8-2.7 4.4-2.7 1.6 0 2.6.8 3.9.8 1.2 0 1.9-.8 3.8-.8 1.4 0 2.8.8 3.8 2.1-3.3 1.8-2.7 6.6.8 7.5Z"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2C9 2 7.7 4.4 7.7 7.5c0 2.2-.9 3.5-2.1 5.2-1.1 1.5-1.7 3.2-1.2 4.6-1.2.7-2 1.6-1.5 2.6.5 1.1 3.7 1.3 5.9.4 1.9.9 4.5.9 6.4 0 2.2.9 5.4.7 5.9-.4.5-1-.3-1.9-1.5-2.6.5-1.4-.1-3.1-1.2-4.6-1.2-1.7-2.1-3-2.1-5.2C16.3 4.4 15 2 12 2Zm-1.4 4.1a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Zm2.8 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6ZM12 8.3l2 .9-2 1.2-2-1.2Zm0 3.1c2 0 3.7 2 3.7 4.4s-1.7 3.7-3.7 3.7-3.7-1.3-3.7-3.7 1.7-4.4 3.7-4.4Z"/></svg>}
const WINDOWS_DOWNLOAD='/desktop/download',LINUX_DOWNLOAD='/desktop/download?platform=linux',ANDROID_DOWNLOAD='/desktop/download?platform=android';
// Each app's update feed (served from <data dir>/desktop by server.js) says which version is published.
function useDesktopRelease(feed){
 const [release,setRelease]=React.useState(null);
 React.useEffect(()=>{
  let live=true;
  fetch('/desktop/'+feed,{cache:'no-store'}).then(res=>res.ok?res.text():'').then(text=>{
   const version=feed.endsWith('.json')?JSON.parse(text||'{}').version:(text.match(/^version:\s*['"]?([0-9][0-9A-Za-z.+-]*)['"]?\s*$/m)||[])[1];
   if(live&&version)setRelease({version});
  }).catch(()=>{});
  return()=>{live=false};
 },[feed]);
 return release;
}
function WindowsDownload({version}){return <div className="md-windows-download">
 <a className="md-primary" href={WINDOWS_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_windows}</a>
 <div className="md-release-state ready"><span/>{downloadCopy.version} {version} · {downloadCopy.windows_10_and_11}</div>
 <a className="md-msi" href={WINDOWS_DOWNLOAD+'?format=msi'}>{downloadCopy.msi_installer}<ArrowRight aria-hidden="true"/></a>
</div>}
function LinuxDownload({version}){return <div className="md-windows-download">
 <a className="md-primary" href={LINUX_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_linux}</a>
 <div className="md-release-state ready"><span/>{downloadCopy.version} {version} · {downloadCopy.works_on_most_64_bit_linux}</div>
 <a className="md-msi" href={LINUX_DOWNLOAD+'&format=deb'}>{downloadCopy.prefer_a_deb}<ArrowRight aria-hidden="true"/></a>
 <small className="md-appimage-help">{downloadCopy.linux_appimage_help}</small>
</div>}
// Real screenshots of Mooted, taken from a demo server with made-up people.
const AppPicture=()=><div className="product-wrap">
 <div className="app-window"><img src="/landing-screenshots/app-desktop.webp" alt="A server conversation in Mooted on a computer" width="1600" height="989" fetchPriority="high"/></div>
 <div className="phone"><img src="/landing-screenshots/app-phone.webp" alt="The same conversation in Mooted on a phone" width="480" height="1039"/></div>
</div>;
export function DownloadPage({Link,footer}){
 const [detected]=React.useState(()=>downloadPlatform(typeof navigator==='undefined'?{}:navigator)),state=useWebAppInstall(),install=state.available&&!state.installed,installing=state.busy;
 const windowsRelease=useDesktopRelease('latest.yml'),windowsReady=Boolean(windowsRelease),linuxRelease=useDesktopRelease('latest-linux.yml'),linuxReady=Boolean(linuxRelease),androidRelease=useDesktopRelease('latest-android.json'),androidReady=Boolean(androidRelease);
 const installApp=()=>webAppInstall.prompt();
 const installForLinux=async()=>{
  if(detected.id==='linux' && install && await installApp())return;
  const instructions=document.getElementById('install-desktop');
  if(instructions){
   instructions.open=true;
   instructions.scrollIntoView({block:'center'});
   instructions.querySelector('summary')?.focus({preventScroll:true});
  }
 };
 const downloadApp=async()=>{if(!await installApp())document.getElementById('browser')?.scrollIntoView()};
 return <div className="md-download"><LandingMasthead Link={Link} dark><section className="md-hero lp-original-hero"><div><h1>{downloadCopy.take_mooted}<br/><em>{downloadCopy.with_you}</em></h1><p>{downloadCopy.messages_voice_and_your_favourite_communities}<br/>{downloadCopy.make_room_for_all_of_them_on}</p><div className="md-actions">
   {windowsReady&&detected.id==='windows'?<a className="md-primary md-hero-download" href={WINDOWS_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_windows}</a>:linuxReady&&detected.id==='linux'?<a className="md-primary md-hero-download" href={LINUX_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_linux}</a>:androidReady&&detected.id==='android'?<a className="md-primary md-hero-download" href={ANDROID_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_android}</a>:install||installing?<button type="button" className="md-primary md-hero-download" disabled={installing} onClick={downloadApp}><Download aria-hidden="true"/>{installing?'Opening installer…':'Download Mooted'}</button>:<a className="md-primary md-hero-download" href="#browser"><Download aria-hidden="true"/>Download Mooted</a>}
 </div>
 <nav className="md-hero-platforms" aria-label="Download by platform">
   {platforms.map(platform=>platform.id==='linux'&&!linuxReady?<button key={platform.id} type="button" aria-label={platform.name} title={platform.name} disabled={installing} onClick={installForLinux}><PlatformIcon id={platform.id}/></button>:<a key={platform.id} href={'#download-'+platform.id} aria-label={platform.name} title={platform.name}><PlatformIcon id={platform.id}/></a>)}
 </nav></div><AppPicture/></section></LandingMasthead><main><section className="md-platforms" id="desktop"><div className="md-section-heading"><h2>{downloadCopy.mooted_on_your_desktop}</h2><p>{downloadCopy.choose_your_platform_use_mooted_in_your}</p></div><div className="md-platform-grid">{platforms.map(platform=><article key={platform.id} id={'download-'+platform.id} className={detected.id===platform.id?'recommended':''}><div className="md-platform-top"><PlatformIcon id={platform.id}/>{detected.id===platform.id&&<span>{downloadCopy.your_device}</span>}</div><small>{platform.label}</small><h3>{platform.name}</h3><p>{platform.description}</p>{platform.id==='windows'&&windowsReady?<WindowsDownload version={windowsRelease.version}/>:platform.id==='linux'&&linuxReady?<LinuxDownload version={linuxRelease.version}/>:<div className="md-release-state"><span/>{downloadCopy.native_app_coming_later}</div>}<Link href="/login">{downloadCopy.use_in_browser}<ArrowUpRight/></Link></article>)}</div><p className="md-release-note"><Download/>{windowsReady&&linuxReady?downloadCopy.linux_app_is_out_mac_later:windowsReady?downloadCopy.windows_app_is_out_mac_and_linux_later:downloadCopy.native_installers_are_not_published_yet_official}</p></section><section className="md-mobile" id="mobile" aria-labelledby="download-mobile-title">
   <LandingDecor/>
   <div className="md-mobile-copy">
     <h2 id="download-mobile-title">{downloadCopy.a_little_more} {downloadCopy.pocket_sized}</h2>
     <p>{downloadCopy.open_mooted_from_your_phone_s_browser}</p>
     <div className="md-actions">
       {androidReady&&detected.id!=='ios'?<a className="md-primary md-hero-download" href={ANDROID_DOWNLOAD}><Download aria-hidden="true"/>{downloadCopy.download_for_android}</a>:<a className="md-primary md-hero-download" href="#browser"><Download aria-hidden="true"/>Installation instructions</a>}
       <Link href="/login" className="md-secondary">{downloadCopy.open_in_browser}</Link>
     </div>
     {androidReady&&detected.id!=='ios'&&<p className="md-android-help">{downloadCopy.version} {androidRelease.version} · {downloadCopy.android_7_or_newer}<br/>{downloadCopy.android_install_help}</p>}
   </div>
 </section><section className="md-questions" id="browser" aria-labelledby="download-questions-title">
   <div className="md-questions-intro">
     <h2 id="download-questions-title">Questions</h2>
     <Link href="/help">{downloadCopy.need_a_hand_visit_the_help_centre}<ArrowUpRight aria-hidden="true"/></Link>
   </div>
   <div className="md-question-list">
     {[
       ['Do I need to download Mooted?', downloadCopy.no_download_needed_open_mooted_in_your],
       ['Can I install Mooted on my computer?', downloadCopy.open_mooted_in_your_browser_if_your, 'install-desktop'],
       ['Can I add Mooted to my iPhone or iPad?', downloadCopy.open_mooted_in_safari_tap_share_then],
       ['Can I install Mooted on my Android phone?', androidReady?downloadCopy.android_app_answer:'Open Mooted in your browser, then look for Install app or Add to Home screen in the browser menu.'],
       ['Do I need a different account on my phone?', downloadCopy.open_mooted_from_your_phone_s_browser],
     ].map(([question, answer, id], index)=><details key={question} id={id} open={index===0}>
       <summary>{question}<Plus className="md-question-plus" aria-hidden="true"/><Minus className="md-question-minus" aria-hidden="true"/></summary>
       <p>{answer}</p>
       {index===0&&<Link href="/login">{downloadCopy.open_in_browser}<ArrowRight aria-hidden="true"/></Link>}
       {id&& (install||installing)&&<button type="button" className="md-secondary" disabled={installing} onClick={installApp}><Download aria-hidden="true"/>{installing?'Opening installer…':'Install browser app'}</button>}
     </details>)}
   </div>
 </section></main>{footer}</div>;
}
