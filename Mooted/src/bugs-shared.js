// Bug board definitions shared by the server and the website.
export const BUG_STATUSES=[
 {id:'triage',label:'Needs triage',open:true},
 {id:'info',label:'Needs info',open:true},
 {id:'confirmed',label:'Confirmed',open:true},
 {id:'progress',label:'In progress',open:true},
 {id:'pending',label:'Fix pending',open:true},
 {id:'awaiting',label:'Awaiting confirmation',open:true},
 {id:'fixed',label:'Fixed',open:false},
 {id:'answered',label:'Answered',open:false},
 {id:'wontfix',label:'Won’t fix',open:false},
 {id:'norepro',label:'Can’t reproduce',open:false},
 {id:'invalid',label:'Invalid',open:false},
 {id:'duplicate',label:'Duplicate',open:false},
];
export const bugStatus=id=>BUG_STATUSES.find(status=>status.id===id);
export const OPEN_BUG_STATUSES=BUG_STATUSES.filter(status=>status.open).map(status=>status.id);
export const CLOSED_BUG_STATUSES=BUG_STATUSES.filter(status=>!status.open).map(status=>status.id);
export const BUG_PRIORITIES=[['p0','P0: Critical'],['p1','P1: High'],['p2','P2: Medium'],['p3','P3: Low']];
export const BUG_PLATFORMS=[['web','Web browser'],['windows','Windows app'],['macos','macOS'],['linux','Linux'],['ios','iPhone and iPad'],['android','Android'],['api','Bot API']];
export const BUG_TAGS=['accessibility','account','appearance','bots','calls','channels','communities','direct messages','docs','emoji','forums','friends','gifts and plus','language','media','messages','mobile','moderation','notifications','performance','profiles','roles','search','settings','sign-in','website'];
export const BUG_SORTS=[['hot','Hot'],['new','New'],['top','Top'],['active','Active']];
// Three full sections in any script must fit the 32 KB request limit in server.js.
export const BUG_LIMITS={title:140,section:3000,build:600,comment:4000,tags:5,files:5,commentsPerHour:40,flagsPerDay:20,reason:300,pageSize:25,commentPage:30};
export const bugSlug=title=>String(title||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
export const bugPath=bug=>`/bugs/${bug.id}${bugSlug(bug.title)?'/'+bugSlug(bug.title):''}`;
