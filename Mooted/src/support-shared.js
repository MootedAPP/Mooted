// Support request definitions shared by the server and the website.
export const SUPPORT_CATEGORIES=[
 {id:'account',label:'Account and sign-in',hint:'Passwords, email address, two-factor codes, username',guides:'account'},
 {id:'security',label:'Hacked account or security issue',hint:'Someone else has access, or you found a vulnerability',guides:'account',priority:'high'},
 {id:'safety',label:'Report a person, server or something unsafe',hint:'Goes straight to our safety team',guides:'safety'},
 {id:'appeal',label:'Appeal an account action',hint:'Your account was suspended or restricted',guides:'safety'},
 {id:'billing',label:'Plus, gifts and billing',hint:'Subscriptions, gift links, payments',guides:'plus'},
 {id:'technical',label:'Something isn’t working',hint:'Messages, calls, notifications, the desktop app',guides:'calls'},
 {id:'community',label:'Servers and communities',hint:'Ownership, roles, channels, Discovery',guides:'communities'},
 {id:'developer',label:'Bots and developer platform',hint:'API, bot verification, OAuth',guides:'communities'},
 {id:'privacy',label:'Privacy and data requests',hint:'Your data, deletion, privacy questions',guides:'safety'},
 {id:'other',label:'Something else',hint:'Anything that doesn’t fit above',guides:'basics'},
];
export const SUPPORT_CATEGORY_IDS=SUPPORT_CATEGORIES.map(category=>category.id);
export const supportCategory=id=>SUPPORT_CATEGORIES.find(category=>category.id===id);

// "open" waits for staff, "pending" waits for the person who asked.
export const SUPPORT_STATUSES={open:'Waiting for support',pending:'Waiting for you',solved:'Solved',closed:'Closed'};
export const STAFF_STATUSES={open:'Open',pending:'Pending',solved:'Solved',closed:'Closed'};
export const SUPPORT_PRIORITIES=['urgent','high','normal','low'];
export const SUPPORT_LIMITS={subject:120,body:6000,files:5,openPerAccount:5,dailyPerAccount:10,guestDailyPerEmail:3,emailsPerHour:200,ratingComment:500,reportTarget:200,macroTitle:80,macros:200};
// Pending requests are solved after this many quiet days; solved ones close for good after theirs.
export const SUPPORT_TIMERS={pendingDays:14,solvedDays:7,unconfirmedDays:3,guestLinkDays:30};
