// Pictures of Mooted for the safety guides, taken from a demo server with made-up people.
const phone=(name,alt)=>({src:`/safety-screenshots/library-${name}.webp`,alt,width:752,height:1164});
// Each picture is shown under one section (counted from 0) of its guide.
export const safetyPictures=[
  {slug:'control-contact',section:3,...phone('privacy','Mooted’s Privacy settings on a phone, with choices for friend requests and direct messages')},
  {slug:'secure-your-account',section:1,...phone('security','Mooted’s Account settings on a phone, with two-factor authentication and passkeys')},
  {slug:'report-messages',section:1,...phone('report','Mooted’s report window on a phone, with a list of reasons')},
  {slug:'stop-a-raid',section:0,...phone('invites','A server’s Invites page in Mooted on a phone, with invites paused')},
  {slug:'set-up-automod',section:0,...phone('automod','AutoMod in a Mooted server’s settings on a phone')},
  {slug:'hide-details-while-streaming',section:2,...phone('streamer','Mooted’s Streamer mode settings on a phone')},
];
