// Names and images for profile badges (used by the badge row and the badge settings).
export const badgeDetails=[
 {id:'staff',src:'/staff-badge.svg',name:'Mooted Staff'},
 {id:'plus',src:'/plus-badge.png',name:'Mooted Plus'},
 {id:'moderator',src:'/moderator-badge.svg',name:'Verified Moderator'},
 {id:'bug-hunter-green',src:'/bug-hunter-green.png',name:'Bug Hunter'},
 {id:'bot-developer',src:'/bot-developer-badge.svg',name:'Verified Bot Developer'},
];
export const badgeDetailFor=id=>badgeDetails.find(b=>b.id===id);
