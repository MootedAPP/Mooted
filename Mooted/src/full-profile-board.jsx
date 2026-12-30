// The big profile on a computer: the person on the left, tabs and cards on the right.
// Phones and small windows keep the single column in app/full-profile.jsx (FullProfileModal).
import React from 'react';
import {Sparkles} from 'lucide-react';
import {ProfileWidgets} from './profile-widgets.jsx';
import {useActivity} from './rich-presence.jsx';
import './full-profile-board.css';

const WIDE='(min-width:1024px) and (min-height:520px),(min-width:860px) and (min-height:520px) and (pointer:fine)';
export function useWideProfile(){
 return React.useSyncExternalStore(change=>{const query=window.matchMedia(WIDE);query.addEventListener('change',change);return()=>query.removeEventListener('change',change)},()=>window.matchMedia(WIDE).matches,()=>false);
}

// Mutual friends and servers stay in their own tabs; the board is for what its owner adds.
export function ProfileBoard({member,showActivity,activity,widgets}){
 const playing=Boolean(useActivity(member.id))&&showActivity;
 if(!playing&&!widgets.widgets.length&&!member.self)return widgets.loading?null:<div className="fpb-empty"><Sparkles aria-hidden="true"/><b>Nothing here yet</b><p>{`Widgets ${member.displayName} adds to their board show up here.`}</p></div>;
 return <>
  {activity}
  <ProfileWidgets member={member} state={widgets}/>
 </>;
}
