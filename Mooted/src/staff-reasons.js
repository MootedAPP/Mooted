// Quick reasons on the staff confirm box. Each action names the list that fits it; an action without one shows none.
const rules=['Spam or unwanted messages','Harassment or bullying','Hate speech','Unsafe or illegal content','Impersonation','Scam or phishing'];
export const staffReasons={
 rules:[...rules,'Trying to get around a ban'],
 lift:['Appeal accepted','Done by mistake','Issue sorted out'],
 profile:['Offensive or hateful','Impersonation','Spam or advertising','Private information','They asked for it'],
 remove:[...rules,'Under the age limit','They asked for it']
};
export const moderationReasons=action=>action==='clear'||action.startsWith('unrestrict')?'lift':'rules';
