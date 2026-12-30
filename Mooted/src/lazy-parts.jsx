// Pages and panels most visits never open. Each one downloads the first time it is shown, so the chat app itself
// starts sooner (this matters most on phones). Their styles stay in the main stylesheet, see stylesheets.js,
// because the order of the stylesheets decides which rule wins.
import React from 'react';
import "./lazy-parts.css";

const RELOADED='mooted-part-reload';

// After an update the old files are gone. One reload picks up the new version; a second failure is shown.
async function fetchPart(load){
  try{const part=await load();try{sessionStorage.removeItem(RELOADED)}catch{}return part}
  catch(error){
    let reload=false;
    try{reload=navigator.onLine!==false&&!sessionStorage.getItem(RELOADED);if(reload)sessionStorage.setItem(RELOADED,'1')}catch{}
    if(!reload)throw error;
    location.reload();
    return new Promise(()=>{});
  }
}

class PartBoundary extends React.Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children;
    return <div className="lazy-part-state" role="alert"><p>This page could not load. Check your connection and try again.</p><button type="button" onClick={()=>location.reload()}>Try again</button></div>;
  }
}

const spinner=<div className="lazy-part-state" role="status" aria-label="Loading"><i/></div>;
// `waiting` is shown until the part is there. Windows that open over the app pass null.
export function lazyPart(load,name,waiting=spinner){
  const Part=React.lazy(()=>fetchPart(load).then(module=>({default:module[name]})));
  return function LazyPart(props){return <PartBoundary><React.Suspense fallback={waiting}><Part {...props}/></React.Suspense></PartBoundary>};
}
// Downloads parts ahead of time, once the browser has nothing better to do, so opening them does not wait.
export function preloadParts(loads){
  const start=()=>loads.reduce((before,load)=>before.then(load).catch(()=>{}),Promise.resolve());
  const wait=setTimeout(()=>typeof requestIdleCallback==='function'?requestIdleCallback(start,{timeout:4000}):start(),2500);
  return ()=>clearTimeout(wait);
}

const support=()=>import('./support-page.jsx'),bugs=()=>import('./bugs-page.jsx'),status=()=>import('../status/status-page.jsx');
const games=()=>import('./activities/ActivityViews.jsx');
const developer=()=>import('./developer-portal.jsx'),pages=()=>import('./public-sections.jsx');

export const SupportPage=lazyPart(support,'SupportPage');
export const BugsPage=lazyPart(bugs,'BugsPage');
export const ModeratorsPage=lazyPart(()=>import('./moderators-page.jsx'),'ModeratorsPage');
export const StatusPage=lazyPart(status,'StatusPage');
export const StaffPage=lazyPart(()=>import('./app/staff-page.jsx'),'StaffPage');
export const DeveloperPortal=lazyPart(developer,'DeveloperPortal');
export const OAuthConnections=lazyPart(()=>import('./developer-oauth.jsx'),'OAuthConnections');
export const WebhookSender=lazyPart(()=>import('./webhook-sender.jsx'),'WebhookSender');
export const PlusPage=lazyPart(()=>import('./plus-page.jsx'),'PlusPage');
export const CompanyPage=lazyPart(pages,'CompanyPage');
export const DonationsPage=lazyPart(pages,'DonationsPage');
export const HelpPage=lazyPart(pages,'HelpPage');
export const PolicyPage=lazyPart(pages,'PolicyPage');
export const ActivityPicker=lazyPart(games,'ActivityPicker');
export const ActivityStage=lazyPart(games,'ActivityStage');
export const SafetyLibrary=lazyPart(()=>import('./safety-library.jsx'),'SafetyLibrary');
export const PublicSection=lazyPart(pages,'PublicSection');

// The chat app, and the pages that open without it.
const chat=()=>import('./app/mooted-app.jsx'),auth=()=>import('./app/auth.jsx'),website=()=>import('./app/website.jsx');
const opening=<div className="app-loading"><span className="mark large"><img src="/mooted-icon-original.png" alt=""/></span><span>Opening Mooted…</span></div>;
export const MootedApp=lazyPart(chat,'MootedApp',opening);
export const AuthPage=lazyPart(auth,'AuthPage');
export const PasswordRecoveryPage=lazyPart(auth,'PasswordRecoveryPage');
export const WebsitePage=lazyPart(website,'WebsitePage');
export const InvitePage=lazyPart(()=>import('./invite-page.jsx'),'InvitePage');
export const DownloadPage=lazyPart(()=>import('./download-page.jsx'),'DownloadPage');
export const SharedThemePage=lazyPart(()=>import('./shared-theme-page.jsx'),'SharedThemePage');
export const GiftClaimPage=lazyPart(()=>import('./gift-embed.jsx'),'GiftClaimPage');
export const CommunityTemplatePage=lazyPart(()=>import('./app/template-page.jsx'),'CommunityTemplatePage');
export const ReportDialog=lazyPart(()=>import('./report-dialog.jsx'),'ReportDialog',null);
// Asks for the part this address needs while the page is still starting.
export const startLoading=path=>void (path.startsWith('/channels')?chat:/^\/(login|register|forgot-password|reset-password)\b/.test(path)?auth:path==='/'?website:async()=>{})().catch(()=>{});

// Windows and pages inside the chat app that are not needed to show the first messages.
const settings=()=>import('./app/settings.jsx'),serverSettings=()=>import('./app/community-settings.jsx'),profile=()=>import('./app/full-profile.jsx');
const discovery=()=>import('./app/discovery.jsx'),events=()=>import('./app/community-events.jsx'),members=()=>import('./app/community-members-page.jsx');
const forum=()=>import('./app/forum.jsx'),windows=()=>import('./app/community-modals.jsx'),switcher=()=>import('./app/quick-switcher.jsx');
export const FullSettingsModal=lazyPart(settings,'FullSettingsModal',null);
export const CommunitySettingsModal=lazyPart(serverSettings,'CommunitySettingsModal',null);
export const FullProfileModal=lazyPart(profile,'FullProfileModal',null);
export const DiscoveryView=lazyPart(discovery,'DiscoveryView');
export const DiscoverySidebar=lazyPart(discovery,'DiscoverySidebar');
export const MootedCommunityEventsModal=lazyPart(events,'MootedCommunityEventsModal',null);
export const CommunityMembersPage=lazyPart(members,'CommunityMembersPage');
export const ForumChannelView=lazyPart(forum,'ForumChannelView');
export const CommunityModal=lazyPart(windows,'CommunityModal',null);
export const CommunityCreateModal=lazyPart(windows,'CommunityCreateModal',null);
export const CommunityInviteModal=lazyPart(windows,'CommunityInviteModal',null);
export const CommunityPreferenceModal=lazyPart(windows,'CommunityPreferenceModal',null);
export const QuickSwitcher=lazyPart(switcher,'QuickSwitcher',null);
export const preloadChatParts=()=>preloadParts([profile,switcher,settings,windows,forum,serverSettings,events,members,discovery]);

// Titles that depend on the page's own content.
export const supportTitle=route=>support().then(module=>module.supportTitle(route));
export const bugsTitle=route=>bugs().then(module=>module.bugsTitle(route));
export const websiteTitle=route=>website().then(module=>module.websiteTitle(route));
export const safetyTitle=route=>import('./safety-content.js').then(module=>module.safetyTitle(route));
