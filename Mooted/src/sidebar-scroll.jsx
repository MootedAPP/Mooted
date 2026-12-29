import React from 'react'
import {scrollbarMetrics} from './scrollbar-metrics.js'

export const SidebarScroll=React.forwardRef(function SidebarScroll({children,footer,className="",label="Server channels"},forwardedRef){
  const viewport=React.useRef(null),content=React.useRef(null),track=React.useRef(null),drag=React.useRef(null)
  const [metrics,setMetrics]=React.useState({height:0,top:0,max:0,scroll:0})
  React.useImperativeHandle(forwardedRef,()=>viewport.current,[])
  const measure=React.useCallback(()=>{
    const view=viewport.current,rail=track.current
    if(!view||!rail)return
    setMetrics(current=>{const next=scrollbarMetrics(view.clientHeight,view.scrollHeight,rail.clientHeight,view.scrollTop);return Object.keys(next).every(key=>next[key]===current[key])?current:next})
  },[])
  React.useEffect(()=>{
    const observer=new ResizeObserver(measure)
    observer.observe(viewport.current);observer.observe(content.current);observer.observe(track.current)
    measure()
    return()=>observer.disconnect()
  },[measure])
  const move=event=>{
    if(!drag.current)return
    const {distance,max,scroll,y}=drag.current
    if(distance>0)viewport.current.scrollTop=scroll+(event.clientY-y)*max/distance
  }
  return <div className={`community-sidebar-scroll-shell ${className}${footer?' has-scroll-footer':''}`}>
    <div ref={viewport} className="community-sidebar-scroll" onScroll={measure}><div ref={content}>{children}</div></div>
    <div ref={track} className="community-sidebar-scroll-track" onPointerDown={event=>{
      if(event.target!==event.currentTarget||!metrics.max)return
      const rect=event.currentTarget.getBoundingClientRect(),distance=rect.height-metrics.height
      if(distance>0)viewport.current.scrollTop=(event.clientY-rect.top-metrics.height/2)/distance*metrics.max
    }}>
      {metrics.max>0&&<div className="community-sidebar-scroll-thumb" role="scrollbar" aria-label={label} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={Math.round(metrics.max)} aria-valuenow={Math.round(metrics.scroll)} tabIndex={0} style={{height:metrics.height,transform:`translateY(${metrics.top}px)`}}
        onPointerDown={event=>{event.preventDefault();event.stopPropagation();drag.current={y:event.clientY,scroll:viewport.current.scrollTop,distance:track.current.clientHeight-metrics.height,max:metrics.max};event.currentTarget.setPointerCapture(event.pointerId)}}
        onPointerMove={move} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}
        onKeyDown={event=>{const view=viewport.current;if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key)){event.preventDefault();if(event.key==='Home')view.scrollTop=0;else if(event.key==='End')view.scrollTop=metrics.max;else view.scrollTop+=(event.key.endsWith('Down')?1:-1)*(event.key.startsWith('Page')?view.clientHeight:40)}}}/>}
    </div>
    {footer}
  </div>
})
