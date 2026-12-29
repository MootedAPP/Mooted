import React from 'react';
import {Empty} from './staff-shared.jsx';

export const shortDay=date=>new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
// How this period compares with the one before it. Neutral on purpose: more reports is not "good" and fewer is not "bad".
export function Change({now,before}){
 if(!before)return now?<em className="staff-change">None before</em>:null;
 const percent=Math.round((now-before)/before*100);
 return <em className="staff-change">{percent===0?'No change':`${percent>0?'▲':'▼'} ${Math.abs(percent).toLocaleString('en-GB')}%`}</em>;
}
export function TrendChart({label,values,total=values.reduce((sum,item)=>sum+item.value,0),note='in total',before}){
 const [active,setActive]=React.useState(null),peak=Math.max(...values.map(item=>item.value)),top=peak||1,shown=active===null?null:values[active],place=shown?(active+.5)/values.length:0;
 const keys=event=>{const move={ArrowLeft:-1,ArrowRight:1}[event.key];if(!move)return;event.preventDefault();setActive(current=>Math.max(0,Math.min(values.length-1,(current??(move>0?-1:values.length))+move)))};
 return <figure className="staff-chart"><figcaption><span>{label}</span><b>{total.toLocaleString('en-GB')}</b>{before===undefined?<small>{note}</small>:<Change now={total} before={before}/>}</figcaption>
  <div className="staff-chart-plot" tabIndex={0} role="img" aria-label={`${label}. ${total.toLocaleString('en-GB')} ${note}, ${peak.toLocaleString('en-GB')} at the busiest.${shown?` ${shown.date}: ${shown.value.toLocaleString('en-GB')}.`:''}`} onKeyDown={keys} onBlur={()=>setActive(null)} onMouseLeave={()=>setActive(null)}>
   <i className="grid"/><small className="peak">{peak.toLocaleString('en-GB')}</small>
   {values.map((item,index)=><span key={item.date} className={active===index?'active':''} onMouseEnter={()=>setActive(index)}><i className="staff-chart-bar" style={{height:item.value?`max(3px,${item.value/top*100}%)`:0}}/></span>)}
   {shown&&<div className="staff-chart-tip" style={{left:`${place*100}%`,transform:`translateX(${place<.2?'-20%':place>.8?'-80%':'-50%'})`}}><b>{shown.value.toLocaleString('en-GB')}</b><small>{shown.date}</small></div>}
  </div>
  <div className="staff-chart-axis" aria-hidden="true"><span>{values[0].date}</span><span>{values.at(-1).date}</span></div>
 </figure>;
}
// Named amounts side by side. "of" turns the numbers into shares of a whole.
export function BarList({title,note,items,of,empty='Nothing in this period'}){
 const top=of||Math.max(1,...items.map(item=>item.value));
 return <figure className="staff-chart staff-bars"><figcaption><span>{title}</span>{note&&<small>{note}</small>}</figcaption>
  {items.some(item=>item.value)?<ul>{items.map(item=><li key={item.label}><span>{item.label}</span><b>{item.value.toLocaleString('en-GB')}{of?<small> {Math.round(item.value/of*100)}%</small>:null}</b><i><i style={{width:item.value?`max(3px,${item.value/top*100}%)`:0}}/></i></li>)}</ul>:<Empty title={empty}/>}
 </figure>;
}
const dayNames=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],clock=hour=>String(hour%24).padStart(2,'0')+':00';
// The server counts in UTC with Sunday first; this moves every hour to the viewer's own time with Monday first.
function localWeek(week){
 const shift=-Math.round(new Date().getTimezoneOffset()/60),grid=Array.from({length:7},()=>Array(24).fill(0));
 week.forEach((hours,weekday)=>hours.forEach((count,hour)=>{const at=(weekday*24+hour+shift+168)%168;grid[(Math.floor(at/24)+6)%7][at%24]+=count}));
 return grid;
}
export function WeekMap({week}){
 const [active,setActive]=React.useState(null),grid=React.useMemo(()=>localWeek(week),[week]),top=Math.max(1,...grid.flat()),busiest=grid.flat().indexOf(top),level=count=>count?Math.min(5,Math.ceil(count/top*5)):0;
 const say=at=>`${dayNames[Math.floor(at/24)]} ${clock(at%24)} to ${clock(at%24+1)}: ${plainMessages(grid[Math.floor(at/24)][at%24])}`;
 const keys=event=>{const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-24,ArrowDown:24}[event.key];if(!move)return;event.preventDefault();setActive(current=>{const next=(current??busiest)+move;return next<0||next>167?current??0:next})};
 return <figure className="staff-chart staff-week"><figcaption><span>When people talk</span><small>your time</small></figcaption>
  {busiest<0?<Empty title="No messages in this period"/>:<>
   <div className="staff-week-grid" tabIndex={0} role="img" aria-label={active===null?`Busiest: ${say(busiest)}`:say(active)} onKeyDown={keys} onBlur={()=>setActive(null)} onMouseLeave={()=>setActive(null)}>
    {grid.map((hours,row)=><React.Fragment key={row}><small>{dayNames[row].slice(0,3)}</small>{hours.map((count,hour)=><i key={hour} data-level={level(count)} className={active===row*24+hour?'active':''} onMouseEnter={()=>setActive(row*24+hour)}/>)}</React.Fragment>)}
    <small/>{[0,6,12,18].map(hour=><small key={hour} className="hour">{clock(hour)}</small>)}
   </div>
   <p>{active===null?<>Busiest: {say(busiest)}</>:say(active)}</p><div className="staff-week-key" aria-hidden="true"><small>Quiet</small>{[0,1,2,3,4,5].map(step=><i key={step} data-level={step}/>)}<small>Busy</small></div></>}
 </figure>;
}
const plainMessages=count=>`${count.toLocaleString('en-GB')} ${count===1?'message':'messages'}`;
