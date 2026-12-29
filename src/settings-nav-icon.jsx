import React from 'react';
import './settings-nav-icon.css';
import {LANGUAGE_CHOICE} from './i18n.js';

// Solid silhouettes with transparent cutouts keep their detail on every theme.
const shapes={
 profile:'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM3 22v-2a9 7 0 0 1 18 0v2H3Z',
 account:'M3 2h18v7c0 6-4 10-9 13C7 19 3 15 3 9V2Z',
 devices:'M3 3h13v3h-2V5H4v11h8v2H9v2h3v2H5v-2h2v-2H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm12 5h7v14h-9V10a2 2 0 0 1 2-2Zm0 2v9h5v-9h-5Zm2 10v1h1v-1h-1Z',
 privacy:'M3 1 1.5 2.5 5 6C2.5 8 1 11 0 12c2.5 5 6.5 8 12 8 2 0 4-.4 5.5-1.2l4 4L23 21 3 1Zm9 3c5.5 0 9.5 3 12 8a21 21 0 0 1-4 5l-4-4a4 4 0 0 0-5-5L7.5 4.5A17 17 0 0 1 12 4Zm-4 7 5 5a4 4 0 0 1-5-5Z',
 connections:'M7 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM0 20v-2a7 7 0 0 1 14 0v2H0ZM15 4h9v2h-9V4Zm0 5h9v2h-9V9Zm2 5h7v2h-7v-2Z',
 plus:'M6.5 5C2.5 5 0 8 0 12s2.5 7 6.5 7c2.5 0 4.1-1.6 5.5-3.5 1.4 1.9 3 3.5 5.5 3.5 4 0 6.5-3 6.5-7s-2.5-7-6.5-7C15 5 13.4 6.6 12 8.5 10.6 6.6 9 5 6.5 5Zm0 3c1.4 0 2.6 1.5 3.7 4-1.1 2.5-2.3 4-3.7 4C4 16 3 14 3 12s1-4 3.5-4Zm11 0C20 8 21 10 21 12s-1 4-3.5 4c-1.4 0-2.6-1.5-3.7-4 1.1-2.5 2.3-4 3.7-4Z',
 subscriptions:'M4 3h16a3 3 0 0 1 3 3v2H1V6a3 3 0 0 1 3-3ZM1 11h22v7a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-7Zm3 5v2h6v-2H4Zm12-2v4h4v-4h-4Z',
 gifts:'M8 1a4 4 0 0 1 4 3 4 4 0 1 1 4 3h6v6h-2v9H4v-9H2V7h6a3 3 0 0 1 0-6Zm0 2a1 1 0 0 0 0 2h3c-1-2-2-2-3-2Zm8 0c-1 0-2 0-3 2h3a1 1 0 0 0 0-2ZM4 9v2h7V9H4Zm9 0v11h2V9h-2Zm4 0v2h3V9h-3Z',
 appearance:'M19 1c3-2 5 1 3 3L12 14l-4-4L19 1ZM7 12l4 4c0 5-4 7-10 6 3-2 1-8 6-10Z',
 theme:'M4 2h7v18a3.5 3.5 0 0 1-7 0V2Zm3 16a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm6-9 6-3 3 7-9 4V9Zm0 10 9-4v7H11a5 5 0 0 0 2-3Z',
 notifications:'M12 1a2 2 0 0 0-2 2 7 7 0 0 0-5 7v5l-3 4v1h20v-1l-3-4v-5a7 7 0 0 0-5-7 2 2 0 0 0-2-2ZM9 22a3 3 0 0 0 6 0H9Z',
 chat:'M12 2C5 2 1 6 1 11c0 3 1 5 3 7l-2 5 6-3 4 1c7 0 11-4 11-10S19 2 12 2Z',
 voice:'M12 1a4 4 0 0 0-4 4v7a4 4 0 0 0 8 0V5a4 4 0 0 0-4-4ZM5 10H3v2a9 9 0 0 0 8 9v3h2v-3a9 9 0 0 0 8-9v-2h-2v2a7 7 0 0 1-14 0v-2Z',
 accessibility:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-7 5h14v2h-6v3l4 5-2 1-3-4-3 4-2-1 4-5v-3H5V9Z',
 language:LANGUAGE_CHOICE?'M5 1h3v3h7v2h-2a18 18 0 0 1-4 7l3 2-1 2-4-2-5 4-2-2 5-4a18 18 0 0 1-3-5h3l2 3 3-5H0V4h5V1Zm12 9h3l5 14h-3l-1-3h-5l-1 3h-3l5-14Zm1.5 4L17 18h3l-1.5-4Z':'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-1.5 5h3v5.4l4 2.3-1.5 2.6-5.5-3.2V6Z',
 shortcuts:'M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 4v2h3V7H4Zm5 0v2h3V7H9Zm5 0v2h3V7h-3Zm5 0v2h2V7h-2ZM4 11v2h3v-2H4Zm5 0v2h3v-2H9Zm5 0v2h3v-2h-3Zm5 0v2h2v-2h-2ZM4 15v2h3v-2H4Zm5 0v2h8v-2H9Zm10 0v2h2v-2h-2Z',
 advanced:'m10 0-1 3-2 1-3-1-3 5 2 2v3l-2 2 3 5 3-1 2 1 1 3h6l1-3 2-1 3 1 3-5-2-2v-3l2-2-3-5-3 1-2-1-1-3h-6Zm3 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
 windows:'M1 4l9-1v8H1V4Zm11-1 11-2v10H12V3ZM1 13h9v8l-9-1v-7Zm11 0h11v10l-11-2v-8Z',
 streamer:'M3 4h12a2 2 0 0 1 2 2v3l5-3v12l-5-3v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
 overlay:'M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v14h18V5H3Zm2 2h7v3H5V7Zm0 5h5v2H5v-2Zm9 1h5v4h-5v-4Z',
 'rich-presence':'M7 5h10c4 0 5 4 6 11s-4 8-7 2H8c-3 6-8 5-7-2S3 5 7 5Zm-2 5v2H3v2h2v2h2v-2h2v-2H7v-2H5Zm12 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm3 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
 applications:'M3 2h7v8H2V3a1 1 0 0 1 1-1Zm11 0h7a1 1 0 0 1 1 1v7h-8V2ZM2 14h8v8H3a1 1 0 0 1-1-1v-7Zm12 0h8v7a1 1 0 0 1-1 1h-7v-8Z',
 moderator:'M12 1 21 4.5V11c0 6-4 10-9 12-5-2-9-6-9-12V4.5L12 1Zm-1.4 15.2L17.6 9.2 16 7.6 10.6 13 8 10.4 6.4 12l4.2 4.2Z',
 'staff-dashboard':'M3 2h8v12H2V3a1 1 0 0 1 1-1Zm12 0h6a1 1 0 0 1 1 1v5h-7V2ZM2 18h9v4H3a1 1 0 0 1-1-1v-3Zm13-6h7v9a1 1 0 0 1-1 1h-6v-10Z',
};
export function SettingsNavIcon({id,fallback:Fallback}){
 return shapes[id]?<svg className="settings-nav-icon" viewBox={id==='advanced'?'0 0 26 24':'0 0 24 24'} fill="currentColor" aria-hidden="true"><path fillRule="evenodd" clipRule="evenodd" d={shapes[id]}/></svg>:<Fallback className="settings-nav-icon" strokeWidth={2.5} aria-hidden="true"/>;
}
