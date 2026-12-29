// Why something can be reported. Shared by the report window, the server and the staff queue.
// `priority` decides the order staff see reports in. A detail can raise it. `for` limits a reason to some kinds of target.
export const REPORT_REASONS=[
 {id:'spam',label:'Spam or a scam',hint:'Adverts, fake giveaways or suspicious links',priority:'normal',details:[
  {id:'phishing',label:'Trying to steal an account',priority:'high'},{id:'money',label:'Trying to get money',priority:'high'},{id:'adverts',label:'Unwanted adverts'},{id:'flood',label:'Sending the same thing again and again'}]},
 {id:'harassment',label:'Bullying or harassment',hint:'Insults, threats or not leaving someone alone',priority:'high',details:[
  {id:'threats',label:'Threats',priority:'urgent'},{id:'targeted',label:'Insults or bullying'},{id:'sexual',label:'Unwanted sexual messages'},{id:'evading',label:'Still contacting me after I blocked them',for:['message','profile']}]},
 {id:'hate',label:'Hate or extremism',hint:'Attacking people for who they are',priority:'high',details:[
  {id:'slurs',label:'Slurs or hateful words'},{id:'symbols',label:'Hateful names, pictures or symbols'},{id:'extremism',label:'Supporting violent groups',priority:'urgent'}]},
 {id:'danger',label:'Someone may be in danger',hint:'Self-harm, suicide or plans to hurt someone',priority:'urgent',details:[
  {id:'self-harm',label:'Self-harm or suicide'},{id:'violence',label:'Plans to hurt someone'},{id:'encouraging',label:'Encouraging others to hurt themselves'}]},
 {id:'child-safety',label:'A child is at risk',hint:'Sexual or harmful contact with someone under 18',priority:'urgent'},
 {id:'adult',label:'Sexual or graphic content',hint:'Shown where it shouldn’t be, or without consent',priority:'high',details:[
  {id:'no-consent',label:'Private pictures shared without consent',priority:'urgent'},{id:'unlabelled',label:'Adult content in the wrong place'},{id:'gore',label:'Graphic violence'}]},
 {id:'privacy',label:'Sharing private information',hint:'Addresses, phone numbers or real names',priority:'high'},
 {id:'impersonation',label:'Pretending to be someone else',hint:'Copying a person, a brand or Mooted staff',priority:'normal',details:[
  {id:'me',label:'Pretending to be me'},{id:'someone',label:'Pretending to be someone I know'},{id:'staff',label:'Pretending to be Mooted staff',priority:'high'}]},
 {id:'illegal',label:'Something illegal',hint:'Drugs, weapons, stolen accounts or hacking',priority:'high'},
 {id:'underage',label:'Too young to use Mooted',hint:'They say or show that they are under 13',priority:'normal',for:['message','profile']},
 {id:'other',label:'Something else',hint:'It breaks the rules in another way',priority:'normal'},
];
// What the report window shows: a few categories, each opening into its own list. An item is 'reason' or 'reason/detail' from above.
export const REPORT_GROUPS=[
 {id:'danger',label:'Someone is in danger',hint:'Self-harm, violence or a child at risk',urgent:true,items:['child-safety','danger/self-harm','danger/encouraging','danger/violence']},
 {id:'abuse',label:'Bullying, threats or hate',hint:'Insults, harassment, slurs or extremism',items:['harassment/targeted','harassment/threats','harassment/sexual','harassment/evading','hate/slurs','hate/symbols','hate/extremism']},
 {id:'content',label:'Sexual, graphic or private content',hint:'Things that shouldn’t have been shared',items:['adult/unlabelled','adult/no-consent','adult/gore','privacy']},
 {id:'fake',label:'Spam, scams or fake accounts',hint:'Adverts, stolen accounts or pretending to be someone',items:['spam/phishing','spam/money','spam/adverts','spam/flood','impersonation/me','impersonation/someone','impersonation/staff']},
 {id:'more',label:'Something else',hint:'Illegal activity, age or anything not listed',items:['illegal','underage','other']},
];
export function reportChoices(group,kind){
 return REPORT_GROUPS.find(item=>item.id===group).items.map(key=>{
  const [category,detail='']=key.split('/'),reason=reportReason(category),exact=reportDetail(category,detail);
  return {key,category,detail,label:(exact||reason).label,hint:exact?'':reason.hint,only:exact?.for||reason.for};
 }).filter(item=>!item.only||item.only.includes(kind));
}
export const REPORT_PRIORITIES=['urgent','high','normal'];
export const reportReason=id=>REPORT_REASONS.find(reason=>reason.id===id);
export const reportDetail=(reason,id)=>reportReason(reason)?.details?.find(detail=>detail.id===id);
export const reportPriority=(reason,detail)=>{
 const levels=[reportReason(reason)?.priority,reportDetail(reason,detail)?.priority].map(value=>REPORT_PRIORITIES.indexOf(value)).filter(index=>index>=0);
 return REPORT_PRIORITIES[Math.min(...levels,2)];
};
// "resolved" means staff acted, "dismissed" that nothing broke the rules. These are the words the person who reported sees.
export const REPORT_OUTCOMES={open:'Waiting for review',resolved:'We took action',dismissed:'No rules broken'};
