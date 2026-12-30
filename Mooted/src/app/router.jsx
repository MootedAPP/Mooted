import {isMootedUrl} from '../mooted-links.js';
import {openRecoveryLink} from '../private-recovery-link.js';
// Chooses the page for the address, and the report windows that can open on any page.
import React from 'react';
import {botInstallChatUrl} from '../bot-install-links.js';
import {
  AuthPage, BugsPage, CommunityTemplatePage, DeveloperPortal, DownloadPage, GiftClaimPage, InvitePage, ModeratorsPage, MootedApp,
  PasswordRecoveryPage, ReportDialog, SafetyLibrary, SharedThemePage, StaffPage, StatusPage, SupportPage, WebhookSender, WebsitePage,
  bugsTitle, safetyTitle, supportTitle, websiteTitle,
} from '../lazy-parts.jsx';
import {clientId} from '../client-id.js';
import {watchAccountChanges} from '../account-changes.js';
import {THEMES_ENABLED} from '../features.js';
import {BadgeWindow} from '../badge-window.jsx';
import {SiteLink, goTo} from './navigation.jsx';
import {SiteFooter, homepageFooterDescription} from './site-footer.jsx';

const isPage=(route,base)=>route===base||route.startsWith(base+'/');

export function Router() {
  React.useEffect(()=>watchAccountChanges(),[]);

  const [route, setRoute] = React.useState(
    window.location.pathname.replace(/\/$/, ""),
  );
  const [templatePopup, setTemplatePopup] = React.useState("");
  React.useLayoutEffect(()=>{if(route!=='/developers/authorize')return;const target=botInstallChatUrl(location.href,location.origin);history.replaceState(history.state,'',target);setRoute('/channels/@me')},[route]);
  React.useLayoutEffect(() => {
    if (route !== "/company") return;
    window.history.replaceState(window.history.state, "", "/about" + location.search + location.hash);
    setRoute("/about");
  }, [route]);
  React.useLayoutEffect(()=>{if(/^\/developers\/docs\/?$/.test(route))location.replace('/docs/'+location.search+location.hash)},[route]);
  // Retired website pages land on the home page (the server redirects them too).
  React.useLayoutEffect(()=>{if(route==='/moderator'){history.replaceState(null,'','/moderators'+location.search+location.hash);setRoute('/moderators')}},[route]);
  React.useLayoutEffect(()=>{if(/^\/(?:roadmap|changelog|blog|press|partners)$/.test(route)){history.replaceState(null,'','/');setRoute('')}},[route]);
  React.useEffect(() => {
    // A phone's Back inside Mooted (src/mobile-history.js) stays in the open app. Changing the route here would restart it all.
    const inApp = (path) => /^\/channels(?:\/|$)/.test(path);
    const onRoute = (event) => { const next = window.location.pathname.replace(/\/$/, ""); setRoute(current => event.isTrusted && event.state?.mootedMobile && inApp(next) && inApp(current) ? current : next); };
    window.addEventListener("popstate", onRoute);
    return () => window.removeEventListener("popstate", onRoute);
  }, []);
  React.useEffect(() => {
    const open = (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      let url;
      try {
        url = new URL(anchor.href, location.href);
      } catch {
        return;
      }
      const chat=isMootedUrl(url,location.origin)&&url.pathname==='/channels/@me'&&/^\d+$/.test(url.searchParams.get('pushDm')||'')&&url.searchParams.get('pushDm');
      if(chat&&document.querySelector('.mooted-app')){event.preventDefault();event.stopPropagation();if(url.searchParams.has('recovery'))openRecoveryLink(chat,url.searchParams.get('recovery'));window.dispatchEvent(new CustomEvent('mooted-open-conversation',{detail:chat}));window.dispatchEvent(new Event('mooted-mobile-open-chat'));return}
      const themeMatch=THEMES_ENABLED&&url.origin===location.origin&&url.pathname.match(/^\/theme\/([a-f0-9]{12})$/);
      if(themeMatch&&document.querySelector('.mooted-app')){event.preventDefault();fetch('/api/themes/shared/'+themeMatch[1]).then(r=>r.ok?r.json():null).then(d=>{if(d?.theme)window.dispatchEvent(new CustomEvent('mooted-open-colour-editor',{detail:{value:{...d.theme,id:'custom-'+clientId()}}}))}).catch(()=>{});return}
      const match =
        url.origin === location.origin &&
        url.pathname.match(/^\/template\/([A-Za-z0-9_-]+)$/);
      if (!match) return;
      event.preventDefault();
      setTemplatePopup(match[1]);
    };
    document.addEventListener("click", open, true);
    return () => document.removeEventListener("click", open, true);
  }, []);
  React.useEffect(() => {
    let current = true;
    const inApp = /^\/(channels|login|register|forgot-password|reset-password|status|webhooks|moderators|developers|mootedstaff|invite|template|theme|gift)(\/|$)/.test(route);
    const titled = isPage(route,"/support") ? supportTitle : isPage(route,"/bugs") ? bugsTitle : isPage(route,"/safety") ? safetyTitle : inApp ? null : websiteTitle;
    titled?.(route).then(title => { if (current && title) document.title = title; }, () => {});
    document.title = isPage(route,"/support") ? "Support | Mooted" : isPage(route,"/bugs") ? "Bug Reports | Mooted" : route === "/moderators" ? "Verified Moderators | Mooted" : isPage(route,"/safety") ? "Safety Library | Mooted" : route === "/status" ? "Service Status | Mooted" : route === "/webhooks" ? "Webhook Sender | Mooted" : route.startsWith("/mootedstaff/") ? "Staff Dashboard | Mooted" : route.startsWith("/developers") ? "Developer Portal | Mooted" : route.startsWith("/channels")
      ? "Mooted | My Friends"
      : route === "/login"
        ? "Log In | Mooted"
        : route === "/register"
          ? "Create an Account | Mooted"
          : route === "/forgot-password" || route === "/reset-password"
            ? "Reset Password | Mooted"
          : route === "/terms"
            ? "Terms of Service | Mooted"
            : route === "/privacy"
              ? "Privacy Policy | Mooted"
              : "Mooted | Messaging, voice and communities";
    return () => { current = false; };
  }, [route]);
  const templateMatch = route.match(/^\/template\/([A-Za-z0-9_-]+)$/);
  return (
    <div className="route-shell" key={route}>
      <BadgeWindow/>
      { route==="/moderators"?<ModeratorsPage Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/support")?<SupportPage path={route} Link={SiteLink} go={goTo} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/bugs")?<BugsPage path={route} Link={SiteLink} go={goTo} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : isPage(route,"/safety")?<SafetyLibrary path={route} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : route==="/status"?<StatusPage Link={SiteLink}/> : route==="/download"?<DownloadPage Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/> : route==="/webhooks"?<WebhookSender Link={SiteLink}/> : /^\/mootedstaff\/dashboard\/[^/]+$/.test(route) ? <StaffPage accountId={route.split('/').at(-1)}/> : THEMES_ENABLED && /^\/theme\/[a-f0-9]{12}$/.test(route) ? <SharedThemePage code={route.split("/").at(-1)}/> : /^\/developers(?:\/|$)/.test(route) ? <DeveloperPortal path={route} onNavigate={goTo}/> : /^\/gift\/(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(route) ? <GiftClaimPage code={route.split("/").at(-1)}/> : route.startsWith("/channels") ? (
        <MootedApp />
      ) : templateMatch ? (
        <CommunityTemplatePage code={templateMatch[1]} />
      ) : /^\/invite\/[A-Za-z0-9_-]{1,100}$/.test(route) ? (
        <InvitePage code={route.split("/").at(-1)} Auth={AuthPage} />
      ) : route === "/login" ? (
        <AuthPage mode="login" />
      ) : route === "/register" ? (
        <AuthPage mode="register" />
      ) : route === "/forgot-password" ? (
        <PasswordRecoveryPage mode="request" />
      ) : route === "/reset-password" ? (
        <PasswordRecoveryPage mode="reset" />
      ) : (
        <WebsitePage route={route} />
      )}
      {templatePopup && (
        <CommunityTemplatePage
          code={templatePopup}
          withApp={false}
          onClose={() => setTemplatePopup("")}
        />
      )}
    </div>
  );
}

// Opened from anywhere with the mooted-report-target event.
export function ReportTargetDialog(){
  const [target,setTarget]=React.useState(null);
  React.useEffect(()=>{const open=event=>setTarget(event.detail);window.addEventListener('mooted-report-target',open);return()=>window.removeEventListener('mooted-report-target',open)},[]);
  if(!target)return null;
  const {revealed,reportedUserId,directMessageId,themeId,profilePostId,eventId,targetName,targetContent,targetAvatar,targetDate}=target;
  return <ReportDialog kind={directMessageId?'message':themeId?'theme':profilePostId?'post':eventId?'event':'profile'} privateChat={Boolean(directMessageId)} target={{reportedUserId,directMessageId,themeId,profilePostId,eventId,revealed}} person={reportedUserId?{id:reportedUserId,name:targetName}:null} name={targetName} content={targetContent} avatar={targetAvatar} date={targetDate} onClose={()=>setTarget(null)}/>;
}

export function CommunityReportDialog(){
  const [community,setCommunity]=React.useState(null);
  React.useEffect(()=>{const open=event=>setCommunity(event.detail);window.addEventListener('mooted-report-community',open);return()=>window.removeEventListener('mooted-report-community',open)},[]);
  return community&&<ReportDialog kind="server" target={{communityId:community.id}} name={community.name} content={community.description} avatar={community.iconUrl} onClose={()=>setCommunity(null)}/>;
}
