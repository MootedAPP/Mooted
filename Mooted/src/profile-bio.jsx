import React from 'react';
import MessageMarkdown from './message-markdown.jsx';
import './profile-bio.css';

// A bio on a small profile (the pop-up cards and the DM sidebar): up to 5 lines, then "View full bio",
// which opens the big profile, where the whole bio is shown.
export function ProfileBio({text,member,onView}){
  const box=React.useRef(null),[long,setLong]=React.useState(false),bio=String(text||'').trim();
  React.useLayoutEffect(()=>{
    const element=box.current;if(!element)return;
    const measure=()=>setLong(element.scrollHeight>element.clientHeight+2);
    measure();
    // Emoji pictures, fonts and a resized window can all change how many lines it takes.
    const observer=new ResizeObserver(measure);observer.observe(element);for(const child of element.children)observer.observe(child);
    return()=>observer.disconnect();
  },[bio]);
  if(!bio)return null;
  const view=onView||(()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member}})));
  return <div className="profile-bio">
    <div className="profile-bio-text" ref={box}><MessageMarkdown text={bio}/></div>
    {long&&<button type="button" className="profile-bio-more" onClick={event=>{event.stopPropagation();view()}}>View full bio</button>}
  </div>;
}
