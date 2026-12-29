// The Safety Library at /safety: six categories, the guides in each one, and a search. The guides are in /content/safety.
import React from 'react';
import {ArrowLeft,ArrowRight,Search,X} from 'lucide-react';
import {LandingMasthead} from './landing-header.jsx';
import {useHomepageTheme} from './landing-page.jsx';
import {Body} from './public-sections.jsx';
import {SafetyObject} from './safety-objects.jsx';
import {safetyPictures} from './safety-media.js';
import {findSafetyGuides,guidesIn,readingMinutes,safetyGuidePath,safetyPage,safetyTopics} from './safety-content.js';

const colours=topic=>topic&&{'--from':topic.from,'--to':topic.to};
const count=number=>`${number} guide${number===1?'':'s'}`;
// The three things people need in a hurry.
const urgent=[['Report a message','/safety/reporting/report-messages'],['I’ve been hacked','/safety/account-security/unexpected-account-access'],['Someone’s in danger','/safety/reporting/urgent-safety-concerns']];

const Guides=({guides,Link})=><ul className="sl-guides">{guides.map(guide=><li key={guide.slug} style={colours(safetyTopics.find(topic=>topic.id===guide.topic))}>
  <Link href={safetyGuidePath(guide)}><span><b>{guide.title}</b><small>{guide.description}</small></span><i><ArrowRight aria-hidden="true"/></i></Link>
</li>)}</ul>;

const Topics=({Link,except,small})=><nav className={small?'sl-topics sl-small':'sl-topics'} aria-label="Safety categories">{safetyTopics.filter(topic=>topic!==except).map(topic=><Link key={topic.id} href={`/safety/${topic.id}`} style={colours(topic)}>
  <span><b>{topic.name}</b>{!small&&<><span>{topic.description}</span><small>{count(guidesIn(topic).length)}</small></>}</span>
  <SafetyObject topic={topic}/>
</Link>)}</nav>;

function Guide({guide,Link}){
  const pictures=safetyPictures.filter(item=>item.slug===guide.slug);
  return <article className="sl-article">{guide.sections.map(([heading,text],index)=><section key={heading}>
    <h2>{heading}</h2>
    <Body text={text} Link={Link}/>
    {pictures.filter(item=>item.section===index).map(({src,alt,width,height})=><img key={src} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async"/>)}
  </section>)}</article>;
}

export function SafetyLibrary({path,Link,footer}){
  const {theme,changeTheme,appearance}=useHomepageTheme(),{topic,guide,missing}=safetyPage(path);
  const [query,setQuery]=React.useState(''),home=!topic,search=home&&query.trim(),results=search?findSafetyGuides(search):[];
  const more=guide&&guidesIn(topic).filter(item=>item!==guide);
  return <div className={`lp-home safety-library ${guide?'sl-reading':topic?'sl-topic':'sl-home'}`} data-appearance={appearance} style={colours(topic)}>
    <LandingMasthead Link={Link} theme={theme} onThemeChange={changeTheme} dark>
      <div className="sl-hero">
        <div>
          {topic&&<Link className="sl-back" href={guide?`/safety/${topic.id}`:'/safety'}><ArrowLeft aria-hidden="true"/>{guide?topic.name:'Safety Library'}</Link>}
          <h1>{missing?'We couldn’t find that guide':guide?.title||topic?.name||'Safety Library'}</h1>
          <p>{missing?'It may have moved. Search for it or pick a category.':guide?.description||topic?.description||'What do you need help with?'}</p>
          {guide&&<small>{readingMinutes(guide)} min read</small>}
          {home&&<>
            <label className="sl-search"><Search aria-hidden="true"/><input type="search" aria-label="Search safety guides" placeholder="Search for anything" value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X/></button>}</label>
            <nav className="sl-urgent" aria-label="Urgent help">{urgent.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}</nav>
          </>}
        </div>
        {topic&&<SafetyObject topic={topic}/>}
      </div>
    </LandingMasthead>
    <main>
      {home&&(search?<section className="sl-list"><h2 role="status">{results.length?count(results.length):'No guides found'}</h2>{results.length?<Guides guides={results} Link={Link}/>:<p>Try fewer words, or <Link href="/support">ask our support team</Link>.</p>}</section>:<Topics Link={Link}/>)}
      {topic&&!guide&&<section className="sl-list" aria-label="Guides"><Guides guides={guidesIn(topic)} Link={Link}/></section>}
      {guide&&<Guide guide={guide} Link={Link}/>}
      {guide&&more.length>0&&<section className="sl-list sl-more"><h2>More in {topic.name.replace(/^(Your|For|Running)/,word=>word.toLowerCase())}</h2><Guides guides={more.slice(0,3)} Link={Link}/></section>}
      {topic&&!guide&&<section className="sl-other"><h2>Something else?</h2><Topics Link={Link} except={topic} small/></section>}
    </main>
    {footer}
  </div>;
}
