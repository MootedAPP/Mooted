// Who may use the staff dashboard and every staff route: only the accounts listed in MOOTED_PURPLE in the server's own
// environment, by the public ID the server gave them. Nothing in the database counts, so no badge, request or stolen
// staff account can make anyone staff. Usernames and display names are editable and must never grant access.
let staffAccountIds=new Set();
/** Reads MOOTED_PURPLE ("1231313123123,4564564564564"). Returns the entries that are not account IDs; those give nobody access. */
export function configureStaffAccounts(ids){
 const values=String(ids||'').split(/[\s,]+/).filter(Boolean),valid=values.filter(value=>/^\d{10,20}$/.test(value));
 staffAccountIds=new Set(valid);
 return values.filter(value=>!valid.includes(value));
}
// Administrators may also set passwords, delete accounts and act on other staff. They must be in MOOTED_PURPLE as well:
// being named in MOOTED_ADMIN_IDS gives nothing by itself.
let adminAccountIds=new Set();
export function configureAdminAccounts(ids){
 const values=String(ids||'').split(',').map(value=>value.trim()).filter(Boolean);
 if(values.some(value=>!/^\d{10,20}$/.test(value)))throw new Error('MOOTED_ADMIN_IDS must contain comma-separated account public IDs.');
 adminAccountIds=new Set(values);
}
const accountId=user=>String(user?.public_id??user?.publicId??'');
export const hasStaffAccess=user=>Boolean(user)&&!user.is_bot&&staffAccountIds.has(accountId(user));
export const isMootedAdmin=user=>hasStaffAccess(user)&&adminAccountIds.has(accountId(user));
// Downloading the whole data folder is for one account, named in MOOTED_BACKUP_OWNER_ID, not for administrators in general.
// Without that setting nobody can. The account must be in MOOTED_PURPLE as well.
let backupOwnerId='';
export function configureBackupOwner(id){const value=String(id||'').trim();backupOwnerId=/^\d{10,20}$/.test(value)?value:''}
export const ownsBackups=user=>Boolean(backupOwnerId)&&hasStaffAccess(user)&&accountId(user)===backupOwnerId;
