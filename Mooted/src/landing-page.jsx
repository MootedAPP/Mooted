import {LandingDecor,LandingHeader} from './landing-header.jsx';
import React from 'react';
import {ArrowDownToLine,Check} from 'lucide-react';
import './landing-page.css';
import './home-theme.css';

const homepageThemeKey='mooted:homepage-theme';
export function useHomepageTheme(){
  const [theme,setTheme]=React.useState(()=>{
    try {
      const value=localStorage.getItem(homepageThemeKey);
      if(value==='light'||value==='dark')return value;
    }catch{}
    return 'system';
  });
  const [systemLight,setSystemLight]=React.useState(()=>matchMedia('(prefers-color-scheme: light)').matches);
  React.useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: light)');
    const update=()=>setSystemLight(media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);
  const changeTheme=value=>{
    setTheme(value);
    try{localStorage.setItem(homepageThemeKey,value)}catch{}
  };
  return {theme,changeTheme,appearance:theme==='system'?(systemLight?'light':'dark'):theme};
}

const features=[
 ['Conversations that stay organised','Message a friend directly, create a group chat or keep a server conversation in its own channel. Share files, react with emoji and find earlier messages with search.',['Direct messages and group chats','Text channels, attachments and reactions','Message editing and deletion']],
 ['Build a server that works for your people','Separate topics into channels and categories, invite members and assign roles. Set permissions for who can see a channel and what they can do there.',['Roles and channel permissions','Invites and member management','Moderation and audit history']],
 ['Make Mooted feel like yours','Choose your colours, build a custom theme and share it with a link. Add an avatar, banner, bio and status to your profile, and bring your server’s own emoji into conversations.',['Custom themes and shareable previews','Profiles, banners and custom status','Server emoji and reactions']]
];
const screenshots=[
{src:'/landing-screenshots/feature-conversations.webp',alt:'A server conversation in Mooted with replies, reactions and the member list',width:1400,height:966},
{src:'/landing-screenshots/feature-roles.webp',alt:'Mooted server settings showing roles, role colours and role options',width:1400,height:851},
{src:'/landing-screenshots/feature-themes.webp',alt:'Mooted Theme settings showing base and colour themes',width:1400,height:855}
];
const extras=[
 ['Switch between accounts','Stay signed into multiple accounts and switch without entering your password each time.'],
 ['Find the conversation','Search messages instead of scrolling back through a busy chat.'],
 ['Choose when you’re available','Set your presence and a custom status so friends know whether you’re around.'],
 ['Keep your account secure','Use two-factor authentication and review your signed-in sessions.'],
 ['Report something that isn’t right','Report messages, profiles or servers.'],
 ['Keep your favourite expressions close','Use emoji and reactions to respond quickly, including your community’s custom emoji.']
];
const featureIds=['conversations','communities','personalisation'];

export function LandingPage({Link,Footer,footerDescription,download}){
  const {theme,changeTheme,appearance}=useHomepageTheme();
  const actions=<div className="hm-actions">
    <a className="hm-button" href={download.id?`/download?platform=${download.id}`:'/download'}><ArrowDownToLine size={19} aria-hidden="true"/>{download.name?`Download for ${download.name}`:'Download Mooted'}</a>
    <Link className="hm-button hm-quiet" href="/login">Open in browser</Link>
  </div>;
  return <div className="lp-home hm-home hm-smaller" data-appearance={appearance}>
    <div className="lp-masthead">
      <LandingDecor/>
      <LandingHeader Link={Link} theme={theme} onThemeChange={changeTheme} simple/>
      <section className="hm-hero">
        <h1>Chatting just got easier</h1>
        <p>Mooted is a free chat app for your friends, groups and communities.</p>
        {actions}
        {/* Real screenshots of Mooted, taken from a demo server with made-up people. */}
        <div className="hm-devices">
          <div className="hm-window"><img src="/landing-screenshots/app-desktop.webp" alt="A server conversation in Mooted on a computer" width="1600" height="989" fetchPriority="high"/></div>
          <div className="hm-phone"><img src="/landing-screenshots/app-phone.webp" alt="The same conversation in Mooted on a phone" width="480" height="1039"/></div>
        </div>
      </section>
    </div>
    <main>
      <section className="hm-section" id="features">
        <h2>Room for everyone you talk to</h2>
        <div className="hm-panels">{features.map(([title,description,points],i)=><article className="hm-panel" id={featureIds[i]} key={title}>
          <div><h3>{title}</h3><p>{description}</p><ul>{points.map(point=><li key={point}><Check size={18} strokeWidth={2.6} aria-hidden="true"/>{point}</li>)}</ul></div>
          <figure><img {...screenshots[i]} loading="lazy"/></figure>
        </article>)}</div>
      </section>
      <section className="hm-section hm-extras">
        <h2>The little things matter, too.</h2>
        <div>{extras.map(([title,description])=><article key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>
      <section className="hm-join"><svg className="hm-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52C150 8 300 0 470 34S760 92 960 58 1270 2 1440 34V90H0Z"/></svg><h2>Bring your friends along</h2><p>Make a free account, start a server and send them an invite.</p>{actions}</section>
    </main>
    <Footer description={footerDescription} homepage/>
  </div>;
}
