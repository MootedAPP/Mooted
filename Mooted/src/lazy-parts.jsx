// Pages and panels most visits never open. Each one downloads the first time it is shown, so the chat app itself
// starts sooner (this matters most on phones). Their styles stay in the main stylesheet, imported in main.jsx,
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

function lazyPart(load,name){
  const Part=React.lazy(()=>fetchPart(load).then(module=>({default:module[name]})));
  return function LazyPart(props){return <PartBoundary><React.Suspense fallback={<div className="lazy-part-state" role="status" aria-label="Loading"><i/></div>}><Part {...props}/></React.Suspense></PartBoundary>};
}

const support=()=>import('./support-page.jsx'),bugs=()=>import('./bugs-page.jsx'),status=()=>import('../status/status-page.jsx');
const games=()=>import('./activities/ActivityViews.jsx');
const developer=()=>import('./developer-portal.jsx'),pages=()=>import('./public-sections.jsx');

export const SupportPage=lazyPart(support,'SupportPage');
export const BugsPage=lazyPart(bugs,'BugsPage');
export const ModeratorsPage=lazyPart(()=>import('./moderators-page.jsx'),'ModeratorsPage');
export const StatusPage=lazyPart(status,'StatusPage');
export const StaffStatusPanel=lazyPart(status,'StaffStatusPanel');
export const StaffDashboard=lazyPart(()=>import('./staff-dashboard.jsx'),'StaffDashboard');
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

// Titles that depend on the page's own content.
export const supportTitle=route=>support().then(module=>module.supportTitle(route));
export const bugsTitle=route=>bugs().then(module=>module.bugsTitle(route));
export const safetyTitle=route=>import('./safety-content.js').then(module=>module.safetyTitle(route));
