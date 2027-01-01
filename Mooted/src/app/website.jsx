// The public website: landing, content and legal pages.
import React from 'react';
import {Sparkles, ShieldCheck, Download, Map as MapIcon, History, LifeBuoy, Rocket, BookOpen, Activity, Newspaper, Heart, Building2, Users, Shield, LockKeyhole, MessageCircle, Zap, Globe2, FileText, Search, CircleCheck} from 'lucide-react';
import {PolicyPage, PublicSection, CompanyPage, DonationsPage, HelpPage} from '../lazy-parts.jsx';
import {LandingPage} from '../landing-page.jsx';
import {downloadPlatform} from '../download-platform.js';
import {pageData as editablePageData, legalPages as editableLegalPages} from '../page-content/index.js';
import {SiteLink} from './navigation.jsx';
import {SiteFooter, homepageFooterDescription} from './site-footer.jsx';

const visitorDownload=downloadPlatform(typeof navigator==='undefined'?{}:navigator);
const pageData = editablePageData;
const legalPages = editableLegalPages;
const pageIcons = {
  download: Download,
  map: MapIcon,
  history: History,
  help: LifeBuoy,
  rocket: Rocket,
  book: BookOpen,
  activity: Activity,
  press: Newspaper,
  heart: Heart,
  company: Building2,
  guidelines: Users,
  safety: Shield,
  security: LockKeyhole,
};
const detailIcons = [
  MessageCircle,
  ShieldCheck,
  Zap,
  Globe2,
  FileText,
  Search,
  CircleCheck,
];
const Feature = ({ icon, title, children }) => (
  <article className="feature">
    <div className="feature-icon">{icon}</div>
    <h3>{title}</h3>
    <p>{children}</p>
  </article>
);
function App() { return <LandingPage Link={SiteLink} Footer={SiteFooter} footerDescription={homepageFooterDescription} download={visitorDownload}/>; }

function PageArtwork({ data }) {
  const Icon = pageIcons[data.icon] || Sparkles;
  return (
    <div
      className={`page-art art-${data.visual || "orbit"}`}
      aria-hidden="true"
    >
      <div className="art-grid" />
      <div className="art-ring ring-a" />
      <div className="art-ring ring-b" />
      <div className="art-card card-a">
        <span />
        <span />
        <span />
      </div>
      <div className="art-card card-b">
        <span />
        <span />
      </div>
      <div className="art-icon">
        <Icon />
      </div>
      <div className="art-dot dot-a" />
      <div className="art-dot dot-b" />
    </div>
  );
}

function ContentPage({data,path}){return <PublicSection key={path} data={data} path={path} Link={SiteLink} Footer={SiteFooter}/>;}

function LegalPage({type}){
  const path='/'+type;
  return <PolicyPage data={legalPages[type]||pageData[path]} path={path} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>;
}

const policies = {'/terms': 'terms', '/privacy': 'privacy', '/guidelines': 'guidelines', '/security': 'security', '/funding': 'funding', '/getting-started': 'getting-started'};
const ownPages = {'/about': CompanyPage, '/donate': DonationsPage, '/help': HelpPage};
/** The website page for an address. Unknown addresses show the landing page. */
export function WebsitePage({route}){
  const data = pageData[route], Page = ownPages[route];
  if (policies[route]) return <LegalPage type={policies[route]}/>;
  if (Page) return <Page data={data} Link={SiteLink} footer={<SiteFooter description={homepageFooterDescription} homepage/>}/>;
  return data ? <ContentPage data={data} path={route}/> : <App/>;
}
/** The title of a page whose text is in content/, or nothing. */
export const websiteTitle = route => { const title = pageData[route]?.title; return title && (/\bMooted\s*$/i.test(title) ? title : `${title} | Mooted`); };
