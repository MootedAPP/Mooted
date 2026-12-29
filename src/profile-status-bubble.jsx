import React from 'react';
import {StatusText} from './status-text.jsx';
import {canShowStatus} from './status-value.js';
import './profile-status-bubble.css';
export function ProfileStatusBubble({text,user}){
  if(!text?.trim()||user&&!canShowStatus(user))return null;
  return <div className="profile-status-bubble" title={text}><span><StatusText text={text}/></span></div>;
}
