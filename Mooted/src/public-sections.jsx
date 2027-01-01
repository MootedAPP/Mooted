import React from 'react';
import {ArrowUpRight,ArrowRight,Search,ChevronDown,Sun,Moon,Menu,X,BookOpen,MessageCircle,ShieldCheck,Mail,Clock,Info,Printer,ListTree,CalendarClock,Building2,Heart,Download,Rocket,Users,LifeBuoy,Newspaper,Milestone,Lock,Activity,Scale,FileText,RefreshCw,CircleCheck,CircleAlert} from 'lucide-react';
import './public-sections.css';
import {LandingMasthead} from './landing-header.jsx';
import {useHomepageTheme} from './landing-page.jsx';
import './company-page.css';
import './donations-page.css';
import './policy-page.css';
import './help-page.css';

// Page text lives in /content. This file only decides how that text is laid out.
const groups=[['Mooted',[['Download','/download']]],['Resources',[['Help centre','/help'],['Getting started','/getting-started'],['Webhook sender','/webhooks']]],['Company',[['About us','/about'],['Donate','/donate']]],['Policies',[['Terms of Service','/terms'],['Privacy Policy','/privacy'],['Community guidelines','/guidelines'],['Security','/security'],['Funding','/funding']]]];
const pageIcons={book:BookOpen,history:CalendarClock,company:Building2,heart:Heart,download:Download,rocket:Rocket,guidelines:Users,help:LifeBuoy,press:Newspaper,map:Milestone,safety:ShieldCheck,security:Lock,activity:Activity,terms:Scale,privacy:FileText};
const slug=(s,i)=>'section-'+i+'-'+s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const pathOnly=href=>href.split(/[?#]/)[0];
const isFile=href=>href.startsWith('/')&&/\.[a-z0-9]+$/i.test(pathOnly(href));
const isInternal=href=>href.startsWith('/')&&!href.startsWith('//')&&!/^\/(docs|api)(\/|$)/.test(href)&&!isFile(href);

function SmartLink({href,Link,children,...props}){
 if(isInternal(href))return <Link href={href} {...props}>{children}</Link>;
 return <a href={href} {...props} {...(isFile(href)?{download:''}:{})}>{children}</a>;
}

// Inline Markdown: [label](/link), **bold**, [placeholder text] and @mooted.app addresses.
const inlinePattern=/\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|\[([^\]]+)\](?!\()|\b([a-z0-9._%+-]+@mooted\.app)\b/gi;
function Inline({text,Link}){
 const out=[],re=new RegExp(inlinePattern.source,'gi');let last=0,match,key=0;
 while((match=re.exec(text))){
  if(match.index>last)out.push(text.slice(last,match.index));
  if(match[1])out.push(<SmartLink key={key++} href={match[2]} Link={Link} className="ps-inline-link">{match[1]}</SmartLink>);
  else if(match[3])out.push(<strong key={key++}>{match[3]}</strong>);
  else if(match[4])out.push(<mark key={key++} className="ps-placeholder" title="Placeholder: the owner still needs to fill this in">[{match[4]}]</mark>);
  else out.push(<a key={key++} className="ps-inline-link" href={'mailto:'+match[5]}>{match[5]}</a>);
  last=re.lastIndex;
 }
 if(last<text.length)out.push(text.slice(last));
 return out;
}

// A button with a real destination, a print action, or a disabled "coming soon" placeholder.
function Action({label,href,Link,primary=false}){
 const className='ps-btn'+(primary?' ps-btn-primary':'');
 if(!href||href==='soon')return <button type="button" className="ps-btn ps-btn-soon" disabled aria-disabled="true" title="Not available yet">{label}<em>Coming soon</em></button>;
 if(href==='print')return <button type="button" className={className} onClick={()=>window.print()}><Printer size={15} aria-hidden="true"/>{label}</button>;
 const Icon=href.startsWith('mailto:')?Mail:isFile(href)?Download:isInternal(href)?ArrowRight:ArrowUpRight;
 return <SmartLink href={href} Link={Link} className={className}>{label}<Icon size={15} aria-hidden="true"/></SmartLink>;
}
const parseAction=line=>{const [label,href='soon']=line.split('|').map(part=>part.trim());return [label,href]};

// Section bodies: paragraphs, "- " lists, "Note:" callouts and "Button: Label | /destination" lines.
function blocksFrom(text){
 const blocks=[];let paragraph=[];
 const flush=()=>{if(paragraph.length)blocks.push({type:'p',text:paragraph.join(' ')});paragraph=[]};
 for(const raw of text.split('\n')){
  const line=raw.trim(),previous=blocks[blocks.length-1];
  if(!line){flush();continue}
  if(/^[-*] /.test(line)){flush();if(previous?.type==='list')previous.items.push(line.slice(2));else blocks.push({type:'list',items:[line.slice(2)]});continue}
  if(/^Button: /i.test(line)){flush();const action=parseAction(line.slice(8));if(previous?.type==='actions')previous.items.push(action);else blocks.push({type:'actions',items:[action]});continue}
  if(/^Note: /i.test(line)){flush();blocks.push({type:'note',text:line.slice(6)});continue}
  paragraph.push(line);
 }
 flush();return blocks;
}
export function Body({text,Link}){
 return blocksFrom(text).map((block,i)=>block.type==='list'?<ul key={i}>{block.items.map((item,j)=><li key={j}><Inline text={item} Link={Link}/></li>)}</ul>
  :block.type==='actions'?<div key={i} className="ps-actions">{block.items.map(([label,href],j)=><Action key={label} label={label} href={href} Link={Link} primary={j===0}/>)}</div>
  :block.type==='note'?<p key={i} className="ps-note"><Info size={16} aria-hidden="true"/><span><Inline text={block.text} Link={Link}/></span></p>
  :<p key={i}><Inline text={block.text} Link={Link}/></p>);
}

export function CompanyPage({data,Link,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme();
 return <div className="lp-home company-page" data-appearance={appearance}>
   <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>
     <div className="company-intro">
       <div>
         <h1>{data.title}</h1>
         <p>{data.intro}</p>
       </div>
       <img src="/landing-screenshots/app-chat.webp" alt="A conversation in Mooted" width="840" height="473" fetchPriority="high"/>
     </div>
   </LandingMasthead>
   <main className="company-content">
     {data.sections.map(([title,text],index)=><section key={title} id={slug(title,index)} className="company-section">
       <h2>{title}</h2>
       <div className="company-section-copy"><Body text={text} Link={Link}/></div>
     </section>)}
     <nav className="company-links" aria-label="More about Mooted">
       {data.links.map(([label,href])=><Link key={href} href={href}>{label}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}
     </nav>
   </main>
   {footer}
 </div>;
}

export function DonationsPage({data,Link,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme();
 const [[donationTitle,donationText],...sections]=data.sections;
 return <div className="lp-home company-page donations-page" data-appearance={appearance}>
   <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>
     <div className="company-intro donations-intro">
       <div>
         <h1>{data.title}</h1>
         <p>{data.intro}</p>
       </div>
       <section className="donations-card" aria-labelledby="donations-card-title">
         <header className="donations-card-heading">
           <Heart size={21} aria-hidden="true"/>
           <h2 id="donations-card-title">{donationTitle}</h2>
         </header>
         <Body text={donationText} Link={Link}/>
       </section>
     </div>
   </LandingMasthead>
   <main className="company-content">
     {sections.map(([title,text])=><section key={title} className="company-section">
       <h2>{title}</h2>
       <div className="company-section-copy"><Body text={text} Link={Link}/></div>
     </section>)}
     <nav className="company-links" aria-label="More about Mooted">
       {data.links.map(([label,href])=><Link key={href} href={href}>{label}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}
     </nav>
   </main>
   {footer}
 </div>;
}

// Status only: a real, point-in-time check of the API health endpoint from the visitor's browser.
function HealthCheck(){
 const [state,setState]=React.useState('idle');
 const check=React.useCallback(()=>{setState('checking');fetch('/api/health',{cache:'no-store'}).then(r=>r.json().then(d=>setState(r.ok&&d.ok?'ok':'down'))).catch(()=>setState('down'))},[]);
 React.useEffect(()=>{check()},[check]);
 const copy={idle:['Checking Mooted…','We’re asking the Mooted service whether it can respond.'],checking:['Checking Mooted…','We’re asking the Mooted service whether it can respond.'],ok:['Mooted is responding','Your browser reached the Mooted service just now. If something still isn’t working, try the checks below.'],down:['We couldn’t reach Mooted','Your browser couldn’t get a healthy response just now. This could be our service or your connection.']}[state];
 return <div className={'ps-health ps-health-'+state} role="status"><span className="ps-health-icon">{state==='ok'?<CircleCheck/>:state==='down'?<CircleAlert/>:<RefreshCw/>}</span><div><b>{copy[0]}</b><p>{copy[1]}</p></div><button type="button" className="ps-btn" onClick={check} disabled={state==='checking'}><RefreshCw size={15} aria-hidden="true"/>Check again</button></div>;
}

const policyLinks=[
 ['/terms','Terms of Service'],
 ['/privacy','Privacy Policy'],
 ['/guidelines','Community Guidelines'],
 ['/security','Security'],
 ['/funding','Funding Policy'],
];

export function HelpPage({data,Link,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme();
 const [query,setQuery]=React.useState('');
 const search=query.trim().toLowerCase();
 const groups=[['Browse by topic',data.sections],['Common questions',data.guides]];
 const hasMatches=groups.some(([,items])=>items.some(item=>item.join(' ').toLowerCase().includes(search)));
 return <div className="lp-home help-page" data-appearance={appearance}>
   <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>
     <div className="help-intro">
       <h1>Help centre</h1>
       <p>{data.intro}</p>
       <label className="help-search">
         <Search size={21} aria-hidden="true"/>
         <input type="search" aria-label="Search help articles" placeholder="Search help articles…" value={query} onChange={event=>setQuery(event.target.value)}/>
       </label>
     </div>
   </LandingMasthead>
   <main className="help-main">
     {!search&&<nav className="help-shortcuts" aria-label="Help shortcuts">
       {[[Rocket,'Getting started','/getting-started'],[Download,'Install Mooted','/download'],[Activity,'Service status','https://status.mooted.app']].map(([Icon,label,href])=>
         <SmartLink key={href} href={href} Link={Link}><Icon size={20} aria-hidden="true"/>{label}<ArrowRight size={16} aria-hidden="true"/></SmartLink>)}
     </nav>}
     {!hasMatches&&<p role="status">No help articles match “{query.trim()}”. Try a different search or <Link href="/support/new">contact support</Link>.</p>}
     {groups.map(([heading,items])=>{
       const results=items.filter(item=>item.join(' ').toLowerCase().includes(search));
       return results.length>0&&<section className={heading==='Common questions'?'help-topics help-faq':'help-topics'} key={heading} aria-label={heading}>
         <h2>{heading}</h2>
         <div className="help-topic-grid">
           {results.map(([title,text])=><details key={title} open={search?true:undefined}>
             <summary>{title}<ChevronDown size={18} aria-hidden="true"/></summary>
             <div className="help-topic-answer"><Body text={text} Link={Link}/></div>
           </details>)}
         </div>
       </section>;
     })}
     <nav className="company-links" aria-label="Related help pages">
       {data.links.map(([label,href])=><SmartLink key={href} href={href} Link={Link}>{label}<ArrowUpRight size={16} aria-hidden="true"/></SmartLink>)}
       <Link href="/support/new">Contact support<ArrowRight size={16} aria-hidden="true"/></Link>
     </nav>
   </main>
   {footer}
 </div>;
}

export function PolicyPage({data,path,Link,footer}){
 const {theme,changeTheme,appearance}=useHomepageTheme();
 const sections=data.sections.map(([title,text],index)=>({title,text,id:slug(title,index)}));
 React.useEffect(()=>{
  const id=window.location.hash.slice(1);
  if(id)document.getElementById(id)?.scrollIntoView();
 },[path]);
 return <div className="lp-home policy-page" data-appearance={appearance}>
   <a className="ps-skip" href="#policy-document">Skip to document</a>
   <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>
     <div className="policy-intro">
       {path==='/getting-started'?<nav className="policy-nav" aria-label="Help centre">
         <Link href="/help">← Back to Help centre</Link>
       </nav>:<nav className="policy-nav" aria-label="Mooted policies">
         {policyLinks.map(([href,label])=><Link key={href} href={href} aria-current={href===path?'page':undefined}>{label}</Link>)}
       </nav>}
       <h1>{data.title}</h1>
       {data.updated&&<p className="policy-date">Last updated {data.updated}</p>}
       <p className="policy-lead">{data.intro}</p>
       {data.actions?.length>0&&<div className="ps-actions">{data.actions.map(([label,href])=><Action key={label} label={label} href={href} Link={Link}/>)}</div>}
     </div>
   </LandingMasthead>
   <main className="policy-layout" id="policy-document">
     <nav className="policy-contents" aria-label="Contents">
       <h2>Contents</h2>
       <ol>{sections.map(({id,title})=><li key={id}><a href={'#'+id}>{title}</a></li>)}</ol>
     </nav>
     <article className="policy-article" aria-label={data.title}>
       {data.plain&&<p className="policy-summary"><Inline text={data.plain} Link={Link}/></p>}
       {sections.map(({id,title,text},index)=><section key={id} id={id}>
         <h2>{index+1}. {title}</h2>
         <Body text={text} Link={Link}/>
       </section>)}
       {data.links?.length>0&&<nav className="company-links policy-related" aria-label="Related pages">
         {data.links.map(([label,href])=><SmartLink key={href} href={href} Link={Link}>{label}<ArrowUpRight size={16} aria-hidden="true"/></SmartLink>)}
       </nav>}
     </article>
   </main>
   {footer}
 </div>;
}

export function PublicSection({data,path,Link,Footer,legal=false}){
 const [query,setQuery]=React.useState(''),[menu,setMenu]=React.useState(false),[active,setActive]=React.useState(''),[dark,setDark]=React.useState(()=>{try{return localStorage.getItem('mooted-public-dark')!=='false'}catch{return true}});
 React.useEffect(()=>{setQuery('');setMenu(false);window.scrollTo(0,0)},[path]);
 const isLegal=legal||Boolean(data.legal),guides=data.guides||[],sections=data.sections||[],cards=data.cards||[],contacts=data.contacts||[];
 const matches=value=>value.join(' ').toLowerCase().includes(query.toLowerCase()),filtered=sections.filter(matches);
 const category=groups.find(([,items])=>items.some(([,url])=>url===path))?.[0]||'Mooted',PageIcon=pageIcons[data.icon]||BookOpen;
 const words=[data.intro,...sections.flat(),...guides.flat()].join(' ').split(/\s+/).length,minutes=Math.max(1,Math.round(words/220));
 React.useEffect(()=>{
  if(typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];if(visible)setActive(visible.target.id)},{rootMargin:'-20% 0px -65% 0px'});
  document.querySelectorAll('.ps-section-card[id]').forEach(el=>observer.observe(el));
  return ()=>observer.disconnect();
 },[path,query]);
 const toc=sections.map(([title],i)=><a key={title} href={'#'+slug(title,i)} className={active===slug(title,i)?'active':''}>{isLegal&&<span>{i+1}.</span>}{title}</a>);
 const layout=data.layout||(isLegal?'legal':'cards');
 return <div className={'public-section ps-layout-'+layout+(dark?' ps-dark':'')} style={data.accent?{'--ps-page-accent':data.accent,'--ps-page-accent-rgb':data.accentRgb}:undefined}>
 <a className="ps-skip" href="#ps-main">Skip to content</a>
 <header className="ps-header"><Link href="/" className="ps-brand"><img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></Link><nav aria-label="Main navigation"><Link href="/download">Download</Link><Link href="/help">Resources</Link><Link href="/about">Company</Link><a href="/docs/">Developers <ArrowUpRight size={13}/></a></nav><Link href="/login" className="ps-open">Open Mooted <ArrowUpRight size={15}/></Link><button className="ps-mode" aria-label={dark?'Use light appearance':'Use dark appearance'} onClick={()=>setDark(v=>{try{localStorage.setItem('mooted-public-dark',String(!v))}catch{}return !v})}>{dark?<Sun/>:<Moon/>}</button><button className="ps-menu-toggle" aria-label="Toggle page navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></header>
 <div className="ps-crumb"><Link href="/">Home</Link><span>/</span><span>{category}</span><span>/</span><b>{data.tag||data.eyebrow||data.title}</b></div>
 <main id="ps-main">
 <section className="ps-hero"><span className="ps-hero-icon" aria-hidden="true"><PageIcon/></span>{(data.tag||data.eyebrow)&&<span className="ps-eyebrow">{data.tag||data.eyebrow}</span>}<h1>{data.title}</h1><p>{data.intro}</p>
  {(isLegal||data.updated)&&<div className="ps-meta">{data.updated&&<span><CalendarClock size={14} aria-hidden="true"/>Last updated {data.updated}</span>}<span><Clock size={14} aria-hidden="true"/>{minutes} min read</span></div>}
  {data.notice&&<div className="ps-notice"><span/>{data.notice}</div>}
  {data.actions?.length>0&&<div className="ps-actions ps-hero-actions">{data.actions.map(([label,href],i)=><Action key={label} label={label} href={href} Link={Link} primary={i===0}/>)}</div>}
  {path==='/help'&&<label className="ps-search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search help topics…" aria-label="Search help topics"/><kbd>Search</kbd></label>}
 </section>
 <div className="ps-layout"><aside className={menu?'ps-sidebar expanded':'ps-sidebar'} aria-label="Explore Mooted">{groups.map(([label,items])=><section key={label}><h2>{label}</h2>{items.map(([name,url])=><Link key={url} href={url} className={url===path?'active':''} aria-current={url===path?'page':undefined}>{name}{url===path&&<ArrowRight size={14}/>}</Link>)}</section>)}</aside>
 <div className="ps-body">
 {data.plain&&<aside className="ps-plain"><Info size={18} aria-hidden="true"/><div><b>Plain-language document</b><p><Inline text={data.plain} Link={Link}/></p></div></aside>}
 {data.health&&<HealthCheck/>}
 {isLegal&&sections.length>2&&<details className="ps-toc-inline"><summary><ListTree size={16} aria-hidden="true"/>Contents<ChevronDown size={16} aria-hidden="true"/></summary><nav aria-label="Contents">{toc}</nav></details>}
 {data.brand&&<section className="ps-brand-kit" aria-label="Brand assets"><div className="ps-brand-previews"><figure><span className="ps-brand-tile dark"><img src="/mooted-icon-original.png" alt="Mooted symbol on a dark background"/></span><figcaption>Symbol · PNG<a href="/mooted-icon-original.png" download>Download <Download size={14}/></a></figcaption></figure><figure><span className="ps-brand-tile light"><img src="/mooted-logo-original.png" alt="Mooted logo on a light background"/></span><figcaption>Logo · PNG<a href="/mooted-logo-original.png" download>Download <Download size={14}/></a></figcaption></figure><figure><span className="ps-brand-tile accent"><img src="/mooted-white-symbol.svg" alt="White Mooted M on a purple background"/></span><figcaption>White M · SVG<a href="/mooted-white-symbol.svg" download>Download <Download size={14}/></a></figcaption></figure></div></section>}
 {sections.length>0&&<section className="ps-sections" aria-label="Page sections">{filtered.map(([title,text])=>{const index=sections.findIndex(s=>s[0]===title);return <article id={slug(title,index)} key={title} className="ps-section-card"><header><span className="ps-section-number">{layout==='legal'?index+1:String(index+1).padStart(2,'0')}</span><h2>{title}</h2></header><div className="ps-section-body"><Body text={text} Link={Link}/></div></article>})}{query&&!filtered.length&&<p className="ps-empty">No topics match “{query}”. Try another word, or browse the questions below.</p>}</section>}
 {cards.length>0&&<section className="ps-journal" aria-label="Posts">{cards.map(([date,title,text])=><article key={title}><small>{date}</small><h2>{title}</h2><p>{text}</p></article>)}</section>}
 {guides.length>0&&<section className="ps-guides"><div className="ps-section-heading"><span>{path==='/help'?'COMMON QUESTIONS':'GOOD TO KNOW'}</span><h2>{path==='/help'?'Quick answers.':'Questions people ask.'}</h2></div>{guides.filter(matches).map(([title,text])=><details key={title} open={query?true:undefined}><summary><span>{title}</span><ChevronDown size={18}/></summary><div><Body text={text} Link={Link}/></div></details>)}{query&&!guides.some(matches)&&<p className="ps-empty">No questions match your search.</p>}</section>}
 {contacts.length>0&&<section className="ps-contacts" aria-label="Contact"><div className="ps-section-heading"><span>GET IN TOUCH</span><h2>Talk to a person.</h2></div><div className="ps-contact-grid">{contacts.map(c=><a key={c.email} href={'mailto:'+c.email} className="ps-contact-card"><Mail size={18} aria-hidden="true"/><b>{c.label}</b><span>{c.email}</span><small>{c.text}</small></a>)}</div></section>}
 {data.links?.length>0&&<section className="ps-related"><span>KEEP EXPLORING</span><div>{data.links.map(([label,href])=><SmartLink key={label} href={href} Link={Link}>{label}<ArrowUpRight size={18}/></SmartLink>)}</div></section>}
 </div><aside className="ps-on-page" aria-label="On this page"><span>ON THIS PAGE</span>{toc}<div><MessageCircle size={20}/><b>Need a hand?</b><p>Browse the help centre or email contact@mooted.app.</p><Link href="/help">Visit the help centre <ArrowRight size={14}/></Link></div></aside></div>
 <section className="ps-endcap"><ShieldCheck/><div><h2>Ready when you are.</h2><p>Mooted runs in your browser. No download needed.</p></div><div className="ps-actions"><Action label="Create an account" href="/register" Link={Link} primary/><Action label="Log in" href="/login" Link={Link}/></div></section></main><Footer/></div>
}
