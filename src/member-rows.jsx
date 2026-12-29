import React from 'react';
import './member-rows.css';
import {visibleRows,WINDOW_FROM,ROW_BLOCK} from './row-window.js';

// Draws member rows in blocks of 50 around what is on screen, so a server with thousands of people scrolls like a small one.
export function MemberRows({members,scroller,children}){
  const windowed=members.length>WINDOW_FROM,top=React.useRef(null),rowHeight=React.useRef(45);
  const [range,setRange]=React.useState([0,ROW_BLOCK]);
  const total=members.length;
  React.useLayoutEffect(()=>{
    if(!windowed)return;
    const box=top.current?.closest(scroller);if(!box)return;
    let frame=0;
    const measure=()=>{
      frame=0;const start=top.current;if(!start)return;
      const first=start.nextElementSibling,second=first?.nextElementSibling;
      const height=second&&!second.hasAttribute('data-row-space')?second.offsetTop-first.offsetTop:0;
      if(height>10)rowHeight.current=height;
      const next=visibleRows({offset:box.getBoundingClientRect().top-start.getBoundingClientRect().top,view:box.clientHeight,rowHeight:rowHeight.current,total});
      setRange(current=>current[0]===next[0]&&current[1]===next[1]?current:next);
    };
    const queue=()=>{frame||=requestAnimationFrame(measure)};
    measure();
    box.addEventListener('scroll',queue,{passive:true});
    const watcher=new ResizeObserver(queue);watcher.observe(box);
    return()=>{cancelAnimationFrame(frame);box.removeEventListener('scroll',queue);watcher.disconnect()};
  });
  if(!windowed)return members.map(children);
  const start=Math.min(range[0],Math.max(0,total-1)),end=Math.min(range[1],total);
  return <>
    <div ref={top} data-row-space="" aria-hidden="true" style={{height:start*rowHeight.current}}/>
    {members.slice(start,end).map(children)}
    {end<total&&<div data-row-space="" aria-hidden="true" style={{height:(total-end)*rowHeight.current}}/>}
  </>;
}

// The list starts with 50 people across all groups and grows by 50 each time you reach the end of it.
export function GrowingGroups({groups,scroller,children}){
  const [shown,setShown]=React.useState(ROW_BLOCK),end=React.useRef(null);
  const total=groups.reduce((sum,group)=>sum+group.members.length,0),more=shown<total;
  React.useEffect(()=>{
    const box=end.current?.closest(scroller);if(!more||!box)return;
    const watcher=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))setShown(count=>count+ROW_BLOCK)},{root:box});
    watcher.observe(end.current);return()=>watcher.disconnect();
  },[more,shown,scroller]);
  let left=shown;
  return <>
    {groups.map(group=>{if(left<=0)return null;const members=group.members.length>left?group.members.slice(0,left):group.members;left-=members.length;return children({...group,members,total:group.members.length})})}
    {more&&<div ref={end} className="member-list-more" role="status" aria-label="Loading more members"><i/><i/><i/></div>}
  </>;
}
