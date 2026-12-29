import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {defaultAvatars,defaultAvatarUrl,installDefaultAvatars} from '../src/default-avatars.js';
const db=new Database(':memory:');
db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,avatar_url TEXT DEFAULT ''); INSERT INTO users(id) VALUES(1); INSERT INTO users VALUES(2,'/uploads/existing.png');");
installDefaultAvatars(db);
assert.equal(db.prepare('SELECT avatar_url FROM users WHERE id=1').get().avatar_url,defaultAvatarUrl(1));
assert.equal(db.prepare('SELECT avatar_url FROM users WHERE id=2').get().avatar_url,'/uploads/existing.png');
for(let id=3;id<9;id++){
 db.prepare('INSERT INTO users(id) VALUES(?)').run(id);
 const read=()=>db.prepare('SELECT avatar_url FROM users WHERE id=?').get(id).avatar_url;
 assert.equal(read(),defaultAvatarUrl(id));
 db.prepare('UPDATE users SET avatar_url=? WHERE id=?').run('/uploads/custom.png',id);assert.equal(read(),'/uploads/custom.png');
 db.prepare("UPDATE users SET avatar_url='' WHERE id=?").run(id);assert.equal(read(),defaultAvatarUrl(id));
 db.prepare("UPDATE users SET avatar_url='' WHERE id=?").run(id);assert.equal(read(),defaultAvatarUrl(id));
}
assert.equal(new Set(db.prepare('SELECT avatar_url FROM users WHERE id>=3').all().map(r=>r.avatar_url)).size,defaultAvatars.length);
installDefaultAvatars(db);db.close();
console.log('Default avatars: existing blank accounts, new accounts, custom uploads, removal, stable colour and repeated migrations pass.');
