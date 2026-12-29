import React from 'react';
import './profile-limited-notice.css';

// Shown when the server has held back someone's details: they limited their profile, or they and the viewer are strangers.
export function ProfileLimitedNotice({member}) {
  if (!member?.profileLimited) return null;
  return <div className="profile-limited-notice" role="note">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M10.3 3.4a2 2 0 0 1 3.4 0l8.6 14.7a2 2 0 0 1-1.7 3H3.4a2 2 0 0 1-1.7-3L10.3 3.4ZM12 8.2a1.1 1.1 0 0 0-1.1 1.2l.3 4.2a.8.8 0 0 0 1.6 0l.3-4.2A1.1 1.1 0 0 0 12 8.2Zm0 7.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/></svg>
    <p>{member.stranger?'You aren’t friends and don’t share a server, so some of this profile is hidden.':'This user has limited their profile. Some details are hidden from people who aren’t their friends.'}</p>
  </div>;
}
