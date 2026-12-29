import React from 'react';
import {ProfileBio} from './profile-bio.jsx';
import {ProfileLocalTime} from './profile-local-time.jsx';
import {localDate} from './local-date.js';
import {BotCreator} from './bot-creator.jsx';
import './dm-profile-details.css';
export function DmProfileDetails({member,about=true,friendsSince}) {
 if(member.botVerified===2)return null; // the official Mooted account shows only its name, tag and badge
 return <section className="dm-profile-details">
  {about&&member.settings?.aboutMe?.trim()&&<div className="dm-profile-detail"><b>About me</b><ProfileBio text={member.settings.aboutMe} member={member}/></div>}
  <ProfileLocalTime user={member}/>
  <div className="dm-profile-detail"><b>Member since</b><div className="dm-profile-since"><span>{member.createdAt?localDate(member.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Unknown'}</span></div></div>
  <BotCreator member={member}/>
  {friendsSince&&<div className="dm-profile-detail"><b>Friends since</b><div className="dm-profile-since"><span>{localDate(friendsSince).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</span></div></div>}
 </section>;
}
