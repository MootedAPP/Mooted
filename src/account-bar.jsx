// Pieces of the bottom-left account bar: solid control icons, shortcut tooltips and the status line that
// rolls over to the username on hover. Styles: account-bar.css.
import React from 'react';
import {shortcutHint} from './shortcuts.js';
import './account-bar.css';

const Icon=({slashed,children})=>{
  const mask='acct-'+React.useId().replace(/[^\w-]/g,'');
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {slashed&&<mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M5.6 2.4 21 19.2" stroke="#000" strokeWidth="2.4"/></mask>}
    <g mask={slashed?`url(#${mask})`:undefined}>{children}</g>
    {slashed&&<path d="M4 3.6 19.6 20.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>}
  </svg>;
};
export const AccountMicIcon=({muted})=><Icon slashed={muted}>
  <rect x="7.5" y="1.5" width="9" height="14.5" rx="4.5"/>
  <path d="M4.5 11.5a7.5 7.5 0 0 0 15 0M12 19v3.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
</Icon>;
export const AccountSpeakerIcon=({deafened})=><Icon slashed={deafened}>
  <path d="M12.5 4v16a1 1 0 0 1-1.65.76L6 16.75H3A1.5 1.5 0 0 1 1.5 15.25v-6.5A1.5 1.5 0 0 1 3 7.25h3l4.85-4.01A1 1 0 0 1 12.5 4Z"/>
  <path d="M16 9.2a4.4 4.4 0 0 1 0 5.6M19.2 6.4a8.6 8.6 0 0 1 0 11.2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>
</Icon>;
// Eight-tooth gear with a round hole.
const gear=Array.from({length:8},(_,tooth)=>[[-15,7.4],[-9,10],[9,10],[15,7.4]].map(([offset,radius])=>{
  const angle=(tooth*45+offset)*Math.PI/180;
  return (12+radius*Math.sin(angle)).toFixed(2)+' '+(12-radius*Math.cos(angle)).toFixed(2);
})).flat().join('L');
export const AccountSettingsIcon=()=><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fillRule="evenodd" aria-hidden="true">
  <path d={`M${gear}ZM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z`}/>
</svg>;

// Visual only: each button carries the same words in its aria-label.
export function AccountTooltip({label,shortcut,bindings}){
  const hint=shortcutHint(shortcut,bindings),keys=hint&&hint!=='Disabled'?hint.split(' + '):[];
  return <span className="account-tooltip" aria-hidden="true"><span>{label}</span>{keys.length>0&&<span className="account-tooltip-keys">{keys.map(key=><kbd key={key}>{key}</kbd>)}</span>}</span>;
}

export const AccountStatusRoll=({username,children})=><div className="account-status-roll">
  <div className="account-status-now">{children}</div>
  <div className="account-status-username" aria-hidden="true" translate="no">{username}</div>
</div>;
