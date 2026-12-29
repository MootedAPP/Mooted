import React from 'react';
import {Menu,Monitor,Moon,Sun,X} from 'lucide-react';
import './landing-page.css';
const themeIcons={system:Monitor,light:Sun,dark:Moon};
const nextTheme={system:'dark',dark:'light',light:'system'};

export function LandingDecor(){
  return <div className="lp-hero-decor" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>;
}

export function LandingMasthead({Link,theme,onThemeChange,dark,children}){
  return <div className={dark?'lp-masthead lp-masthead-dark':'lp-masthead'}>
    <LandingDecor/>
    <LandingHeader Link={Link} theme={theme} onThemeChange={onThemeChange}/>
    {children}
  </div>;
}

export function LandingHeader({Link,theme,onThemeChange,simple}){
  const [open,setOpen]=React.useState(false);
  const ThemeIcon=themeIcons[theme];
  const openMooted=<Link href="/login" className="lp-open">Open Mooted</Link>;
  return <header className="lp-nav">
    <Link href="/" className="lp-brand"><img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></Link>
    <button className="lp-menu" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav className={open?'is-open':''}>
      <a href="/#features" onClick={()=>setOpen(false)}>Features</a>
      <Link href="/download">Download</Link>
      <Link href="/safety">Safety</Link>
      <Link href="/support">Support</Link>
      {!simple&&<a href="/help" target="_blank" rel="noopener noreferrer">Help centre</a>}
      <a href="/docs/">Docs</a>
      {!simple&&<a href="https://status.mooted.app">Status</a>}
      <Link href="/about">About us</Link>
      <a href="https://github.com/MootedAPP/Mooted" target="_blank" rel="noopener noreferrer">Open source</a>
    </nav>
    {ThemeIcon?<div className="lp-nav-actions">
      <button type="button" className="lp-theme-select" onClick={()=>onThemeChange(nextTheme[theme])}
        aria-label={`Homepage theme: ${theme}. Switch to ${nextTheme[theme]}.`}
        title={`Homepage theme: ${theme}`}>
        <ThemeIcon size={17} aria-hidden="true"/>
      </button>
      {openMooted}
    </div>:openMooted}
  </header>;
}
