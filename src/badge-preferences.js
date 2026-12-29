// Badges staff add by hand. They are saved on the account.
export const givenBadges=['moderator','bug-hunter-green'];
// Real staff always wear the staff badge. Administrators can also give it to anybody just for show: it is saved under this
// name and never opens anything (src/admin-access.js decides access and does not read badges). A plain 'staff' in the
// database is left over from when the badge did give access, and still counts for nothing.
export const staffBadgeForShow='staff-badge';
export const badgeIds=['staff','plus','moderator','bug-hunter-green','bot-developer'];
export function normaliseBadgePreferences(value){
 const clean=items=>Array.isArray(items)?[...new Set(items.filter(id=>badgeIds.includes(id)))]:[];
 return {order:clean(value?.order),hidden:clean(value?.hidden)};
}
export function orderedBadges(earned,preferences,includeHidden=false){
 const prefs=normaliseBadgePreferences(preferences),owned=new Set(Array.isArray(earned)?earned:[]);
 return [...new Set([...prefs.order,...badgeIds])].filter(id=>owned.has(id)&&(includeHidden||!prefs.hidden.includes(id)));
}
