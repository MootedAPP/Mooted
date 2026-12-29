import React from 'react';
import {AlertTriangle} from 'lucide-react';
import {localDate} from './local-date.js';
import './deleted-profile.css';

// Deleted accounts show as a regular-looking profile: the orange Mooted logo as the avatar and an
// Armistice Day (11 Nov 1918) "member since" date as a small easter egg.
export const DELETED_USER_AVATAR='/default-avatars/orange.webp';
export const DELETED_USER_ACCENT='#dca144';
export const DELETED_USER_CREATED_AT=new Date(1918,10,11,12);
// Same formatting regular profiles use for their creation date (follows the date format setting).
const profileDate=value=>localDate(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

export function DeletedProfileNotice(){
  return <p className="deleted-profile-notice" role="note"><AlertTriangle size={17} aria-hidden="true"/> This profile is unavailable</p>;
}

export function DeletedProfile({formatDate=profileDate}){
  return <div className="deleted-profile" style={{'--profile-accent':DELETED_USER_ACCENT}}>
    <div className="deleted-profile-banner"/>
    <img src={DELETED_USER_AVATAR} alt="" className="deleted-profile-avatar"/>
    <div className="deleted-profile-body">
      <h2>Deleted User</h2>
      <span className="deleted-profile-username">Deleted User#0000</span>
      <DeletedProfileNotice/>
      <section className="deleted-profile-since"><b>Member since</b><p>{formatDate(DELETED_USER_CREATED_AT)}</p></section>
    </div>
  </div>;
}
