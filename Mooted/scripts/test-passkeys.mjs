// Live checks for passkeys with a software authenticator: adding, signing in, renaming, removing, and what must be refused.
import {freePort} from './start-test-server.mjs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import {verifyNewPasskey} from '../src/passkeys.js';

const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mooted-passkeys-'));
const port = await freePort(), origin = `http://localhost:${port}`;
const server = spawn(process.execPath, ['server.js'], {env: {...process.env, NODE_ENV: 'test', PORT: String(port), MOOTED_DATA_DIR: directory, MOOTED_ADMIN_IDS: ''}, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']});
let diagnostics = '';
server.stderr.on('data', data => diagnostics += data);

const base32Decode = value => { let bits = ''; for (const char of value.replace(/=+$/, '')) bits += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(char).toString(2).padStart(5, '0'); return Buffer.from(bits.match(/.{8}/g).map(byte => parseInt(byte, 2))); };
const totp = (secret, step = 0) => { const buffer = Buffer.alloc(8); buffer.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + step)); const digest = crypto.createHmac('sha1', base32Decode(secret)).update(buffer).digest(), offset = digest.at(-1) & 15; return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0'); };
const sha256 = value => crypto.createHash('sha256').update(value).digest();

// CBOR writer for the few shapes an authenticator produces.
const head = (major, n) => n < 24 ? Buffer.from([major << 5 | n]) : n < 256 ? Buffer.from([major << 5 | 24, n]) : Buffer.from([major << 5 | 25, n >> 8, n & 255]);
const cbor = value => typeof value === 'number' ? value < 0 ? head(1, -1 - value) : head(0, value) : Buffer.isBuffer(value) ? Buffer.concat([head(2, value.length), value]) : typeof value === 'string' ? Buffer.concat([head(3, value.length), Buffer.from(value)]) : Buffer.concat([head(5, value.size), ...[...value].flatMap(([k, v]) => [cbor(k), cbor(v)])]);

class Authenticator {
  constructor(alg) {
    this.alg = alg; this.id = crypto.randomBytes(32); this.counter = 0;
    this.keys = alg === -7 ? crypto.generateKeyPairSync('ec', {namedCurve: 'P-256'}) : alg === -8 ? crypto.generateKeyPairSync('ed25519') : crypto.generateKeyPairSync('rsa', {modulusLength: 2048});
  }
  data({flags, rpId, extra = Buffer.alloc(0)}) { const counter = Buffer.alloc(4); counter.writeUInt32BE(this.counter); return Buffer.concat([sha256(rpId), Buffer.from([flags]), counter, extra]); }
  client(type, challenge, from) { return Buffer.from(JSON.stringify({type, challenge, origin: from, crossOrigin: false})); }
  create(options, {flags = 69, from = origin, type = 'webauthn.create'} = {}) {
    this.handle = options.user.id;
    const jwk = this.keys.publicKey.export({format: 'jwk'}), b = key => Buffer.from(jwk[key], 'base64url');
    const cose = this.alg === -7 ? [[1, 2], [3, -7], [-1, 1], [-2, b('x')], [-3, b('y')]] : this.alg === -8 ? [[1, 1], [3, -8], [-1, 6], [-2, b('x')]] : [[1, 3], [3, -257], [-1, b('n')], [-2, b('e')]];
    const extra = Buffer.concat([Buffer.alloc(16), Buffer.from([0, this.id.length]), this.id, cbor(new Map(cose))]);
    const attestation = cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', this.data({flags, rpId: options.rp.id, extra})]]));
    return {id: this.id.toString('base64url'), type: 'public-key', response: {clientDataJSON: this.client(type, options.challenge, from).toString('base64url'), attestationObject: attestation.toString('base64url'), transports: ['internal', '<script>']}};
  }
  get(options, {flags = 5, from = origin, rpId = options.rpId, handle = this.handle, tamper = false} = {}) {
    const client = this.client('webauthn.get', options.challenge, from), data = this.data({flags, rpId}), signed = Buffer.concat([data, sha256(client)]);
    if (tamper) signed[40] ^= 1;
    return {id: this.id.toString('base64url'), type: 'public-key', response: {clientDataJSON: client.toString('base64url'), authenticatorData: data.toString('base64url'), signature: crypto.sign(this.alg === -8 ? null : 'sha256', signed, this.keys.privateKey).toString('base64url'), userHandle: handle}};
  }
}

try {
  await new Promise((resolve, reject) => { const timer = setTimeout(() => reject(Error('Startup timeout: ' + diagnostics)), 20000); server.once('exit', code => { clearTimeout(timer); reject(Error('Server exited ' + code + ': ' + diagnostics)); }); server.stdout.on('data', data => { if (String(data).includes('server listening')) { clearTimeout(timer); resolve(); } }); });
  const file = path.join(directory, 'mooted.db'), password = 'Passkey-test-123!';
  const withDb = run => { const db = new Database(file); try { return run(db); } finally { db.close(); } };
  const request = async (url, {method = 'GET', body, cookie, base = origin, headers = {}} = {}) => {
    const response = await fetch(base + url, {method, headers: {...(body ? {'Content-Type': 'application/json'} : {}), ...(cookie ? {Cookie: cookie} : {}), ...headers}, body: body ? JSON.stringify(body) : undefined});
    return {status: response.status, data: await response.json().catch(() => ({})), cookie: response.headers.getSetCookie().find(value => value.startsWith('mooted_session='))?.split(';')[0]};
  };
  const account = async (username) => {
    withDb(db => db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,email_verified_at) VALUES(?,?,?,?,?,?,?)').run(username + '@example.test', username, username, bcrypt.hashSync(password, 10), '2000-01-01', String(100000000000 + crypto.randomInt(1, 899999999999)), new Date().toISOString()));
    const {cookie, data} = await request('/api/login', {method: 'POST', body: {email: username + '@example.test', password}});
    return {cookie, id: data.user.id};
  };
  const [alice, bob] = [await account('passkeyalice'), await account('passkeybob')];
  const options = (body, cookie = alice.cookie, extra) => request('/api/account/passkeys/register/options', {method: 'POST', cookie, body, ...extra});
  const save = (credential, cookie = alice.cookie) => request('/api/account/passkeys', {method: 'POST', cookie, body: {credential}});

  assert.equal((await request('/api/account/passkeys')).status, 401);
  assert.equal((await options({password})).data.code, 'TWO_FACTOR_REQUIRED');
  if (Date.now() % 30000 > 20000) await new Promise(resolve => setTimeout(resolve, 30500 - Date.now() % 30000));
  const {data: {secret}} = await request('/api/account/2fa/setup', {method: 'POST', cookie: alice.cookie, body: {password}});
  const {data: {backupCodes: codes}} = await request('/api/account/2fa/enable', {method: 'POST', cookie: alice.cookie, body: {code: totp(secret, -1)}});
  assert.equal(codes.length, 10);

  // Adding one needs the password and a second factor again.
  assert.equal((await options({})).status, 403);
  assert.equal((await options({password: 'wrong'})).status, 403);
  assert.equal((await options({password})).data.requiresTwoFactor, true);
  const {status, data: {publicKey: first}} = await options({password, code: codes.pop()});
  assert.equal(status, 200); assert.equal(first.rp.id, 'localhost'); assert.equal(first.authenticatorSelection.userVerification, 'required'); assert.ok(!JSON.stringify(first.user.id).includes('alice'));
  const [ec, ed, rsa] = [-7, -8, -257].map(alg => new Authenticator(alg));
  assert.equal((await save(ec.create(first), bob.cookie)).status, 403, 'no 2FA, no passkey');
  withDb(db => db.prepare('UPDATE users SET totp_enabled=1,totp_secret=? WHERE id=?').run(secret, bob.id));
  assert.equal((await save(ec.create(first), bob.cookie)).status, 400, 'a challenge belongs to one account');
  let saved = await save(ec.create(first));
  assert.equal(saved.status, 201, JSON.stringify(saved.data)); assert.equal(saved.data.passkeys.length, 1);
  assert.deepEqual(Object.keys(saved.data.passkeys[0]), ['id', 'name', 'synced', 'createdAt', 'lastUsedAt'], 'keys are never sent back');
  assert.equal(withDb(db => db.prepare('SELECT transports FROM user_passkeys').get()).transports, '["internal"]');
  assert.equal((await save(ec.create(first))).status, 400, 'challenges work once');
  const next = async () => (await options({password, code: codes.pop()})).data.publicKey;
  const direct = answer => verifyNewPasskey(new Authenticator(-7).create({...first, rp: {id: answer.rpId || 'localhost'}}, answer), {origin, rpId: 'localhost', takeChallenge: () => true});
  assert.equal(direct({}).algorithm, -7);
  for (const wrong of [{flags: 65}, {flags: 68}, {flags: 5}, {from: 'https://example.com'}, {type: 'webauthn.get'}, {rpId: 'example.com'}]) assert.throws(() => direct(wrong), JSON.stringify(wrong));
  for (const device of [ed, rsa]) { const made = await save(device.create(await next())); assert.equal(made.status, 201, 'algorithm ' + device.alg + ' ' + JSON.stringify(made.data)); }
  { const challenge = await next(); assert.equal(challenge.excludeCredentials.length, 3); assert.equal((await save(new Authenticator(-7).create(challenge, {flags: 65}))).status, 400, 'the device must verify the person'); }
  assert.equal((await options({password, code: codes.pop()}, alice.cookie, {base: `http://127.0.0.1:${port}`})).status, 400, 'IP addresses cannot have passkeys');

  // Signing in: no password, no code, a normal session.
  const loginOptions = async () => (await request('/api/login/passkey/options', {method: 'POST', body: {}})).data.publicKey;
  const signIn = (credential, headers) => request('/api/login/passkey', {method: 'POST', body: {credential}, headers});
  for (const device of [ec, ed, rsa]) {
    const signed = await signIn(device.get(await loginOptions()));
    assert.equal(signed.status, 200, JSON.stringify(signed.data)); assert.equal(signed.data.user.id, alice.id);
    assert.equal((await request('/api/me', {cookie: signed.cookie})).data.user.id, alice.id);
  }
  { const used = ec.get(await loginOptions()); assert.equal((await signIn(used)).status, 200); assert.equal((await signIn(used)).status, 401, 'an answer works once'); }
  for (const [why, wrong] of Object.entries({tampered: {tamper: true}, 'not verified': {flags: 1}, 'other site': {from: 'https://example.com'}, 'other site id': {rpId: 'example.com'}, 'other account': {handle: 'AAAA'}}))
    assert.equal((await signIn(ec.get(await loginOptions(), wrong))).status, 401, why);
  assert.equal((await signIn(ec.get({challenge: crypto.randomBytes(32).toString('base64url'), rpId: 'localhost'}))).status, 401, 'made-up challenge');
  assert.equal((await signIn(ec.get({...(await next()), rpId: 'localhost'}))).status, 401, 'an adding challenge cannot sign in');
  for (const junk of [undefined, {}, {id: 5}, {id: ec.id.toString('base64url')}, {id: ec.id.toString('base64url'), response: {userHandle: ec.handle, clientDataJSON: 'bnVsbA'}}]) assert.equal((await signIn(junk)).status, 401);
  assert.equal((await signIn(ec.get({challenge: 'x', rpId: 'localhost'}), {Origin: 'https://example.com'})).status, 403, 'other sites cannot start a sign-in');
  // A counter that goes backwards means a copied key.
  withDb(db => db.prepare("UPDATE users SET disabled=1 WHERE id=?").run(alice.id));
  withDb(db => db.prepare('DELETE FROM auth_failures').run());
  ec.counter = 7; assert.equal((await signIn(ec.get(await loginOptions()))).status, 200);
  assert.equal(withDb(db => db.prepare('SELECT disabled FROM users WHERE id=?').get(alice.id)).disabled, 0, 'signing in reactivates a disabled account');
  assert.equal(withDb(db => db.prepare('SELECT counter FROM user_passkeys WHERE algorithm=-7').get()).counter, 7);

  // Managing them.
  const {data: {passkeys: list}} = await request('/api/account/passkeys', {cookie: alice.cookie}), url = '/api/account/passkeys/' + list[0].id;
  assert.ok(list[0].lastUsedAt); assert.equal((await request('/api/account/passkeys', {cookie: bob.cookie})).data.passkeys.length, 0);
  assert.equal((await request(url, {method: 'PATCH', cookie: bob.cookie, body: {name: 'Mine'}})).status, 404);
  assert.equal((await request(url, {method: 'DELETE', cookie: bob.cookie, body: {password}})).status, 404);
  assert.equal((await request(url, {method: 'PATCH', cookie: alice.cookie, body: {name: ' '}})).status, 400);
  assert.equal((await request(url, {method: 'PATCH', cookie: alice.cookie, body: {name: '  My \n laptop '}})).data.passkeys[0].name, 'My laptop');
  assert.equal((await request(url, {method: 'DELETE', cookie: alice.cookie, body: {password: 'wrong'}})).status, 403);
  assert.equal((await request(url, {method: 'DELETE', cookie: alice.cookie, body: {password}})).data.passkeys.length, 2);
  console.log('Passkey checks passed: adding (three key types), signing in, replays, wrong sites, accounts and devices, renaming and removing.');
} finally {
  server.kill(); await new Promise(resolve => server.exitCode === null ? server.once('exit', resolve) : resolve());
  await fs.rm(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 200}).catch(() => {});
}
