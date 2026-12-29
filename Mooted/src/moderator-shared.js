// The moderator application (/moderators): its steps and questions. Used by the server and the page.
// The quiz and the practice cases are in moderator-questions.js, which only the server reads.
export const STEPS=[['about','About you'],['quiz','Quiz'],['cases','Practice cases'],['written','In your words'],['send','Check and send']];
export const RULES={quizQuestions:12,quizPass:9,quizRetryHours:24,cases:3,reapplyDays:14,writtenMin:100,writtenMax:1500,backgroundMin:40,backgroundMax:800,reasonMin:40,reasonMax:600,messageMax:2000};
export const HOURS=[['1-3','1 to 3 hours'],['4-7','4 to 7 hours'],['8-14','8 to 14 hours'],['15+','15 hours or more']];
export const EXPERIENCE=[['none','I haven’t moderated before'],['some','Less than a year'],['good','1 to 3 years'],['long','More than 3 years']];
export const ACTIONS=[['none','Do nothing'],['warn','Remove it and warn them'],['timeout','Remove it and time them out'],['ban','Remove it and ban them'],['report','Remove it, ban them and report it to Mooted']];
export const WRITTEN=[
 ['why','Why do you want to be a Verified Moderator?','What would you like to change or look after?'],
 ['hard','Tell us about a hard decision you made with other people involved.','What happened, and what would you do differently now? It doesn’t have to be about moderating.'],
 ['friend','A friend of yours breaks a rule in a server you moderate. What do you do?','Your friend says it was only a joke.'],
 ['team','You think another moderator is being unfair to someone. How do you handle it?','Include what you would say, and to whom.'],
];
const long=(value,min)=>String(value||'').trim().length>=min;
// What is still missing in each step, as a sentence. An empty string means the step is done.
export function missing(step,data,dealt={}){
 const about=data.about||{};
 if(step==='about')return !about.age?'Confirm that you are 14 or older.':!about.hours?'Choose how much time you have.':!String(about.timezone||'').trim()?'Tell us your time zone.':!String(about.languages||'').trim()?'Tell us which languages you speak.':!about.experience?'Choose how much experience you have.':about.experience!=='none'&&!long(about.background,RULES.backgroundMin)?`Tell us a little more about where you moderated (at least ${RULES.backgroundMin} characters).`:'';
 if(step==='quiz')return dealt.quizPassed?'':'Pass the quiz.';
 if(step==='cases'){const at=(dealt.cases||[]).findIndex(item=>{const answer=data.cases?.[item.id];return !answer?.action||!long(answer.reason,RULES.reasonMin)});return !dealt.cases?.length?'Answer the practice cases.':at<0?'':`Case ${at+1} needs a decision and a reason of at least ${RULES.reasonMin} characters.`}
 if(step==='written'){const at=WRITTEN.findIndex(([id])=>!long(data.written?.[id],RULES.writtenMin));return at<0?'':`Question ${at+1} needs at least ${RULES.writtenMin} characters.`}
 return '';
}
