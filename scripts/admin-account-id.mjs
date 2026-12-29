import Database from 'better-sqlite3';
import path from 'node:path';
try{process.loadEnvFile?.()}catch{}
const email=process.argv[2];
if(!email)throw Error('Usage: node scripts/admin-account-id.mjs you@example.com (run on the production host after registering your account)');
const db=new Database(path.resolve(process.env.MOOTED_DATA_DIR||'data','mooted.db'),{readonly:true});
const user=db.prepare('SELECT public_id FROM users WHERE email=? COLLATE NOCASE AND is_bot=0').get(email);
if(!user)throw Error('Account not found in this database. Register your own account first.');
console.log('Set this environment variable on the server, then restart it:');
console.log('MOOTED_PURPLE='+user.public_id);
db.close();
