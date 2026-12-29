import {THEMES_ENABLED} from './features.js';
// Single source of truth for Mooted Plus perks. The server enforces these limits and every
// perk list in the app (Plus page, upsells, Gifts) renders PLUS_PERKS, so they never drift apart.
export const PLUS_LIMITS={
 free:{mediaUploadMB:5,imageRetentionDays:7,maxBioLength:150,maxCommunities:10,maxMessageLength:1500},
 plus:{mediaUploadMB:20,imageRetentionDays:14,maxBioLength:300,maxCommunities:20,maxMessageLength:4000},
};
export const plusLimits=active=>active?PLUS_LIMITS.plus:PLUS_LIMITS.free;
// Bots and applications keep their own (separate) message limits.
export const BOT_MESSAGE_LENGTH=4000;
export const BILLING_GIFT_DAYS=5;
export const messageLimitFor=user=>user?.bot?BOT_MESSAGE_LENGTH:user?.entitlements?.maxMessageLength||plusLimits(Boolean(user?.entitlements?.active)).maxMessageLength;

// [title, Free, Mooted Plus]
export const PLUS_PERKS=[
 ['Images kept for','7 days','14 days'],
 ['Videos kept for','3 days','5 days'],
 ['Image and video upload size','5 MB','20 MB'],
 ['About Me length','150 characters','300 characters'],
 ...(THEMES_ENABLED ? [['Themes','Default themes','Custom themes']] : []),
 ['Servers','Up to 10','Up to 20'],
 ['Message length','Up to 1,500 characters','Up to 4,000 characters'],
 ['Gift links','Not included','A free 5-day Plus gift link every billing date'],
];
