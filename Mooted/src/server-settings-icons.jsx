import React from 'react';

// Solid silhouettes for the server settings menu, matching the user settings menu (settings-nav-icon.jsx).
const shapes={
 overview:'M10.3 1h3.4l.6 2.7 1.9.8 2.3-1.5 2.4 2.4-1.5 2.3.8 1.9 2.7.6v3.4l-2.7.6-.8 1.9 1.5 2.3-2.4 2.4-2.3-1.5-1.9.8-.6 2.7h-3.4l-.6-2.7-1.9-.8-2.3 1.5-2.4-2.4 1.5-2.3-.8-1.9L1 13.7v-3.4l2.7-.6.8-1.9L3 5.5 5.4 3.1l2.3 1.5 1.9-.8.7-2.8ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
 'community-setup':'M12 1l2.6 6.4L21 10l-6.4 2.6L12 19l-2.6-6.4L3 10l6.4-2.6L12 1Zm7 13 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z',
 'server-tag':'M2 3a1 1 0 0 1 1-1h8l11 11-9 9L2 11V3Zm5 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
 discovery:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm5 6-3 7-7 3 3-7 7-3Zm-5 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
 emoji:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22ZM8.5 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM6 13h12a6 6 0 0 1-12 0Z',
 stickers:'M6 2h12a4 4 0 0 1 4 4v7h-5a4 4 0 0 0-4 4v5H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Zm2.300 6a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Zm7.400 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600ZM15 21.900V17a2 2 0 0 1 2-2h4.900L15 21.900Z',
 members:'M9 2a5 5 0 1 0 0 10A5 5 0 0 0 9 2ZM0 22v-2a8 7 0 0 1 18 0v2H0Zm16.5-19.6a5 5 0 0 1 0 9.2A6.5 6.5 0 0 0 16.5 2.4ZM19 13.6c3 1.1 5 3.4 5 6.4v2h-4v-2c0-2.6-.4-4.6-1-6.4Z',
 roles:'M12 1 3 4v7c0 6 4 10 9 12 5-2 9-6 9-12V4l-9-3Z',
 invites:'M2 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a3 3 0 0 0 0 6v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a3 3 0 0 0 0-6V5Zm7 3v2h2V8H9Zm0 3v2h2v-2H9Zm0 3v2h2v-2H9Z',
 bans:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 3a8 8 0 0 1 6.3 12.9L7.1 5.7A8 8 0 0 1 12 4ZM5.7 7.1l11.2 11.2A8 8 0 0 1 5.7 7.1Z',
 moderation:'M14 1l6 6-3 3-1-1-3 3 1 1-3 3-6-6 3-3 1 1 3-3-1-1 3-3ZM6 15l3 3-6 6-3-3 6-6Zm8 5h9v3h-9v-3Z',
 automod:'M10 1h4v3h3a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h3V1ZM8.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM9 14v2h6v-2H9ZM0 9h2v5H0V9Zm22 0h2v5h-2V9ZM7 21h10v2H7v-2Z',
 audit:'M3 3c0-1 1-2 2-2h5c1 0 2 .5 2 1.5.1-1 1-1.5 2-1.5h5c1 0 2 1 2 2v16h-7c-1 0-2 1-2 2 0-1-1-2-2-2H3V3Z',
 templates:'M5 1h9l6 6v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Zm8 1.5V8h5.5L13 2.5ZM7 12v2h10v-2H7Zm0 4v2h7v-2H7Z',
};
export function ServerSettingsIcon({id,fallback:Fallback}){
 return shapes[id]?<svg className="settings-nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" clipRule="evenodd" d={shapes[id]}/></svg>:<Fallback className="settings-nav-icon" strokeWidth={2.5} aria-hidden="true"/>;
}
