import React from 'react';
import {StatusText} from './status-text.jsx';
import {canShowStatus} from './status-value.js';
import './profile-status-bubble.css';
export function ProfileStatusBubble({text,user,onClick,label}){
  if(!text?.trim()||user&&!canShowStatus(user))return null;
  const content=<span><StatusText text={text}/></span>;
  if(onClick)return <button type="button" className="profile-status-bubble is-editable" title={label||text} aria-label={label?`${label}: ${text}`:undefined} onClick={onClick}>{content}</button>;
  return <div className="profile-status-bubble" title={text}>{content}</div>;
}
