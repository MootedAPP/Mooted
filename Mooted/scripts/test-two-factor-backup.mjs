// Live checks for 2FA backup codes (single use at login, hashed at rest, regeneration) and the passkey 2FA gate.
import {freePort} from './start-test-server.mjs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mooted-2fa-'));
const port = await freePort(), origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['server.js'], {env: {...process.env, NODE_ENV: 'test', PORT: String(port), MOOTED_DATA_DIR: directory, MOOTED_ADMIN_IDS: ''}, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']});
let diagnostics = '';
server.stderr.on('data', data => diagnostics += data);

const base32Decode = value => { const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const char of value.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, '0'); const bytes = []; for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(bytes); };
// Authenticator codes are single use, so each check below uses the code of a later 30-second step.
const totp = (secret, step = 0) => { const buffer = Buffer.alloc(8); buffer.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + step)); const digest = crypto.createHmac('sha1', base32Decode(secret)).update(buffer).digest(), offset = digest[digest.length - 1] & 15; return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0'); };

try {
  await new Promise((resolve, reject) => { const timer = setTimeout(() => reject(Error('Startup timeout: ' + diagnostics)), 20000); server.once('exit', code => { clearTimeout(timer); reject(Error('Server exited ' + code + ': ' + diagnostics)); }); server.stdout.on('data', data => { if (String(data).includes('server listening')) { clearTimeout(timer); resolve(); } }); });
  const request = (url, {method = 'GET', body, cookie} = {}) => fetch(origin + url, {method, redirect: 'manual', headers: {...(body ? {'Content-Type': 'application/json'} : {}), ...(cookie ? {Cookie: cookie} : {})}, body: body ? JSON.stringify(body) : undefined});
  const password = 'Backup-code-test-123!';
  const login = (email, extra = {}) => request('/api/login', {method: 'POST', body: {email, password, ...extra}});
  const cookieFrom = response => response.headers.getSetCookie().find(value => value.startsWith('mooted_session=')).split(';')[0];
  async function account(username) {
    const db = new Database(path.join(directory, 'mooted.db')), columns = new Set(db.prepare('PRAGMA table_info(users)').all().map(column => column.name));
    const row = {email: username + '@example.test', username, display_name: username, password_hash: bcrypt.hashSync(password, 10), birthday: '2000-01-01'};
    if (columns.has('public_id')) row.public_id = String(100000000000 + crypto.randomInt(1, 899999999999));
    if (columns.has('email_verified_at')) row.email_verified_at = new Date().toISOString();
    db.prepare(`INSERT INTO users(${Object.keys(row).join(',')}) VALUES(${Object.keys(row).map(() => '?').join(',')})`).run(...Object.values(row)); db.close();
    const response = await login(row.email); assert.equal(response.status, 200, await response.clone().text());
    return {email: row.email, cookie: cookieFrom(response), user: (await response.json()).user};
  }
  const alice = await account('backupalice');

  // Passkeys are refused until 2FA is on.
  const lockedPasskey = await request('/api/account/passkeys/register/options', {method: 'POST', cookie: alice.cookie});
  assert.equal(lockedPasskey.status, 403); assert.equal((await lockedPasskey.json()).code, 'TWO_FACTOR_REQUIRED');
  assert.deepEqual(await (await request('/api/account/2fa/backup-codes', {cookie: alice.cookie})).json(), {enabled: false, remaining: 0, total: 10});
  assert.equal((await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {password}})).status, 400, 'No backup codes without 2FA');

  // Enabling 2FA returns ten unique codes once; only salted hashes are stored.
  if (Date.now() % 30000 > 22000) await new Promise(resolve => setTimeout(resolve, 30500 - Date.now() % 30000)); // keep the three steps used below inside the accepted window
  const {secret} = await (await request('/api/account/2fa/setup', {method: 'POST', cookie: alice.cookie, body: {password}})).json();
  const enabled = await request('/api/account/2fa/enable', {method: 'POST', cookie: alice.cookie, body: {code: totp(secret, -1)}});
  assert.equal(enabled.status, 200, await enabled.clone().text());
  const {backupCodes: codes, user} = await enabled.json();
  assert.equal(user.twoFactorEnabled, true); assert.equal(codes.length, 10); assert.equal(new Set(codes).size, 10);
  for (const code of codes) assert.match(code, /^[a-z0-9]{5}-[a-z0-9]{5}$/);
  {
    const db = new Database(path.join(directory, 'mooted.db'), {readonly: true});
    const rows = db.prepare('SELECT salt,code_hash FROM two_factor_backup_codes WHERE user_id=?').all(alice.user.id); db.close();
    assert.equal(rows.length, 10); assert.equal(new Set(rows.map(row => row.salt)).size, 10, 'Each code has its own salt');
    const stored = JSON.stringify(rows); for (const code of codes) { assert.ok(!stored.includes(code) && !stored.includes(code.replace('-', '')), 'Plaintext codes are never stored'); }
  }
  { const open = await request('/api/account/passkeys/register/options', {method: 'POST', cookie: alice.cookie}); assert.equal(open.status, 403); assert.notEqual((await open.json()).code, 'TWO_FACTOR_REQUIRED', 'Passkey gate opens once 2FA is on, and asks for the password'); }

  // A backup code replaces the TOTP code at login exactly once.
  assert.equal((await login(alice.email)).status, 202);
  assert.equal((await login(alice.email, {totpCode: codes[0]})).status, 200, 'Backup code signs in');
  assert.equal((await login(alice.email, {totpCode: codes[0]})).status, 401, 'Backup code cannot be reused');
  assert.equal((await login(alice.email, {backupCode: codes[1].toUpperCase().replace('-', ' ')})).status, 200, 'Formatting and case are ignored');
  assert.equal((await login(alice.email, {totpCode: 'aaaaa-aaaaa'})).status, 401);
  assert.equal((await login(alice.email, {totpCode: totp(secret, -1)})).status, 401, 'The code that enabled 2FA cannot be replayed');
  assert.equal((await login(alice.email, {totpCode: totp(secret)})).status, 200, 'Authenticator codes still work');
  assert.equal((await login(alice.email, {totpCode: totp(secret)})).status, 401, 'An authenticator code works once');
  assert.equal((await (await request('/api/account/2fa/backup-codes', {cookie: alice.cookie})).json()).remaining, 8);

  // Each used backup code (and nothing else) brings an official message, in one chat that cannot be answered, called or blocked.
  {
    const dms = (await (await request('/api/dms', {cookie: alice.cookie})).json()).conversations;
    assert.equal(dms.length, 1); assert.equal(dms[0].unreadCount, 2);
    const mooted = dms[0].members.find(member => member.id !== alice.user.id), chat = '/api/dms/' + dms[0].id;
    assert.deepEqual([mooted.displayName, mooted.bot, mooted.botVerified, mooted.bannerUrl, mooted.createdAt.slice(0, 10)], ['Mooted', true, 2, '', '1918-11-11']);
    assert.deepEqual(mooted.badges, ['staff']);
    const {messages} = await (await request(chat + '/messages', {cookie: alice.cookie})).json();
    assert.match(messages[0].content, /\*\*9\*\* backup codes left/); assert.match(messages[1].content, /\*\*8\*\* backup codes left/);
    assert.match(messages[0].content, /\/channels\/@me\?settings=account/); assert.match(messages[0].content, /\/forgot-password/);
    const post = (url, body = {}) => request(url, {method: 'POST', cookie: alice.cookie, body});
    assert.equal((await post(chat + '/messages', {content: 'hello'})).status, 403);
    assert.equal((await post(chat + '/messages/gif', {url: 'https://static.klipy.com/a.gif'})).status, 403);
    assert.equal((await post(chat + '/interactions', {applicationId: '1', name: 'x'})).status, 403);
    assert.equal((await request(chat + '/call', {cookie: alice.cookie})).status, 404);
    assert.equal((await post('/api/users/' + mooted.id + '/block')).status, 400);
    assert.equal((await post('/api/friends/request', {username: mooted.username})).status, 400);
    assert.equal((await post('/api/dms', {userIds: [mooted.id], group: true})).status, 403);
    assert.deepEqual(await (await post('/api/dms', {userId: mooted.id})).json(), {id: dms[0].id}, 'Its profile opens the existing chat');
    const bob = await account('backupbob');
    assert.equal((await request('/api/dms', {method: 'POST', cookie: bob.cookie, body: {userId: mooted.id}})).status, 403);
    assert.equal((await request('/api/users/' + mooted.id + '/profile', {cookie: bob.cookie})).status, 404);
    const db = new Database(path.join(directory, 'mooted.db'), {readonly: true});
    const row = db.prepare('SELECT email,badges_json FROM users WHERE id=?').get(mooted.id); db.close();
    assert.doesNotMatch(row.badges_json || '', /staff/, 'The badge is only shown, so the account has no staff access');
    assert.equal((await login(row.email)).status, 401, 'Nobody can sign in as Mooted');
  }

  // Regeneration needs the password or an authenticator code and invalidates the old set.
  assert.equal((await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {password: 'wrong-password'}})).status, 403);
  assert.equal((await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {code: '000000'}})).status, 403);
  assert.equal((await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {}})).status, 403);
  const regenerated = await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {password}});
  assert.equal(regenerated.status, 200); const fresh = (await regenerated.json()).backupCodes; assert.equal(fresh.length, 10);
  assert.equal((await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {code: totp(secret, 1)}})).status, 200, 'Authenticator code also confirms regeneration');
  assert.equal((await login(alice.email, {totpCode: codes[2]})).status, 401, 'Old codes stop working after regeneration');
  assert.equal((await login(alice.email, {totpCode: fresh[0]})).status, 401, 'Codes from a replaced set stop working');

  // A backup code can confirm turning 2FA off; codes are then removed.
  const latest = await (await request('/api/account/2fa/backup-codes', {method: 'POST', cookie: alice.cookie, body: {password}})).json();
  assert.equal((await request('/api/account/2fa/disable', {method: 'POST', cookie: alice.cookie, body: {password, code: latest.backupCodes[0]}})).status, 200);
  { const db = new Database(path.join(directory, 'mooted.db'), {readonly: true}); assert.equal(db.prepare('SELECT COUNT(*) AS n FROM two_factor_backup_codes WHERE user_id=?').get(alice.user.id).n, 0); db.close(); }
  assert.equal((await request('/api/account/passkeys/register/options', {method: 'POST', cookie: alice.cookie})).status, 403, 'Passkeys lock again when 2FA is turned off');

  console.log('2FA backup codes (hashed, single-use, regeneration), and passkey 2FA gate checks passed.');
} finally {
  if (server.exitCode === null) { const exited = new Promise(resolve => server.once('exit', resolve)); server.kill(); await exited; }
  await fs.rm(directory, {recursive: true, force: true}).catch(() => {});
}
