// Regression tests for signing up, signing in and account recovery. Self-contained: starts its own servers from this checkout
// on loopback addresses with temporary data directories, captures outgoing mail locally and removes everything
// afterwards. No request leaves the machine.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import Database from 'better-sqlite3';
import {WebSocket} from 'ws';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();

const root = path.resolve(import.meta.dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mooted-audit-auth-'));
const basePort = Number(process.env.AUDIT_AUTH_TEST_PORT) || 20000 + Math.floor(Math.random() * 20000);
const only = process.argv.slice(2);
const servers = new Set();
let serverCount = 0;

// Preloaded into each test server: records mail handed to the provider and refuses any non-loopback request.
const mailHook = path.join(temp, 'mail-hook.mjs');
fs.writeFileSync(mailHook, `import fs from 'node:fs';
const real=globalThis.fetch,out=process.env.AUDIT_MAIL_FILE;
globalThis.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url);
  if(url.hostname==='api.resend.com'){fs.appendFileSync(out,String(init.body||'')+'\\n');return new Response('{"id":"local"}',{status:200,headers:{'Content-Type':'application/json'}})}
  if(!['127.0.0.1','127.0.0.2','localhost','[::1]'].includes(url.hostname))throw new Error('test harness: external request blocked');
  return real(input,init);
};`);

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// host 127.0.0.1 behaves like local development (registration signs in at once); 127.0.0.2 is still loopback but
// switches the server to mailed verification codes and password recovery, as in production.
async function startServer(options = {}) {
  // Some ports are reserved on Windows (EACCES) or taken; try a few before giving up.
  for (let attempt = 0; ; attempt++) {
    try { return await startServerOnce(options); }
    catch (error) { if (attempt >= 4 || !/EACCES|EADDRINUSE/.test(String(error.message))) throw error; }
  }
}
async function startServerOnce({host = '127.0.0.1', env = {}, dataDir: existing} = {}) {
  const index = serverCount++, port = basePort + index * 7, dataDir = existing || path.join(temp, 'data-' + index), mailFile = path.join(temp, `mail-${index}.jsonl`);
  const child = spawn(process.execPath, ['server.js'], {cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: {
    ...process.env, NODE_ENV: 'test', PORT: String(port), MOOTED_HOST: host, MOOTED_DATA_DIR: dataDir, MOOTED_ADMIN_IDS: '', TRUST_PROXY: 'loopback',
    RESEND_API_KEY: 'local-test-only', AUDIT_MAIL_FILE: mailFile, NODE_OPTIONS: '--import=' + pathToFileURL(mailHook).href, KLIPY_API_KEY: '', STATUS_PUBLISH_KEY: '', ...env,
  }});
  let log = ''; child.stdout.on('data', data => log += data); child.stderr.on('data', data => log += data);
  const origin = `http://${host}:${port}`;
  const server = {origin, port, host, dataDir, child, log: () => log,
    mails: () => fs.existsSync(mailFile) ? fs.readFileSync(mailFile, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [],
    mailsTo: address => server.mails().filter(mail => mail.to[0] === address),
    stop: async () => { servers.delete(server); if (child.exitCode === null && child.signalCode === null) { const exited = new Promise(resolve => child.once('exit', resolve)); child.kill(); await exited; } }};
  servers.add(server);
  for (let attempt = 0; ; attempt++) {
    if (child.exitCode !== null) { servers.delete(server); throw Error('Test server exited:\n' + log.slice(-3000)); }
    try { if ((await fetch(origin + '/api/health', {signal: AbortSignal.timeout(1000)})).ok) break; } catch {}
    if (attempt > 150) throw Error('Test server did not start:\n' + log.slice(-3000));
    await sleep(150);
  }
  return server;
}

// A browser-like client: keeps cookies, sends the same-origin Origin header, and can claim a client address
// (the test servers trust X-Forwarded-For from loopback, as they would behind the reverse proxy).
class Client {
  constructor(server, {ip} = {}) { this.origin = server.origin; this.jar = new Map(); this.ip = ip; }
  async request(method, url, body, extra = {}) {
    const headers = {Origin: this.origin, ...extra};
    if (this.ip) headers['X-Forwarded-For'] = this.ip;
    if (this.jar.size) headers.Cookie = [...this.jar].map(([key, value]) => `${key}=${value}`).join('; ');
    let payload;
    if (body instanceof FormData) payload = body; else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const started = performance.now();
    const response = await fetch(this.origin + url, {method, headers, body: payload, redirect: 'manual'});
    for (const cookie of response.headers.getSetCookie()) { const pair = cookie.split(';')[0], at = pair.indexOf('='), key = pair.slice(0, at), value = pair.slice(at + 1); if (value === '' || /expires=Thu, 01 Jan 1970/i.test(cookie)) this.jar.delete(key); else this.jar.set(key, value); }
    const buffer = Buffer.from(await response.arrayBuffer()), text = buffer.toString('utf8'); let json = null; try { json = JSON.parse(text); } catch {}
    return {status: response.status, json, text, buffer, headers: response.headers, ms: performance.now() - started};
  }
  get(url, headers) { return this.request('GET', url, undefined, headers); }
  post(url, body = {}, headers) { return this.request('POST', url, body, headers); }
  patch(url, body = {}, headers) { return this.request('PATCH', url, body, headers); }
  delete(url, body, headers) { return this.request('DELETE', url, body, headers); }
}
const password = 'Correct-Horse-9!';
let addressCounter = 0;
const nextAddress = () => `198.51.${100 + (addressCounter >> 8) % 100}.${1 + addressCounter++ % 250}`;
const registration = name => ({email: `${name}@example.test`, username: name, displayName: name, password, birthday: '1990-01-01'});
async function register(server, name) {
  const client = new Client(server, {ip: nextAddress()}), response = await client.post('/api/register', registration(name));
  assert.equal(response.status, 201, 'register ' + name + ': ' + response.text);
  return Object.assign(client, {user: response.json.user, email: `${name}@example.test`, name});
}
const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function totp(secret, step = 0) {
  let bits = ''; for (const char of secret) bits += base32.indexOf(char).toString(2).padStart(5, '0');
  const key = Buffer.from((bits.match(/.{8}/g) || []).map(byte => parseInt(byte, 2))), counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + step));
  const digest = crypto.createHmac('sha1', key).update(counter).digest(), offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0');
}
// Tests use the codes of steps -1, 0 and +1; wait when a step boundary is close so they all stay acceptable.
const steadyStep = async (margin = 12000) => { const left = 30000 - Date.now() % 30000; if (left < margin) await sleep(left + 300); };
async function enableTwoFactor(client) {
  await steadyStep();
  const setup = await client.post('/api/account/2fa/setup', {password});
  assert.equal(setup.status, 200, setup.text);
  const enabled = await client.post('/api/account/2fa/enable', {code: totp(setup.json.secret, -1)});
  assert.equal(enabled.status, 200, enabled.text);
  return {secret: setup.json.secret, backupCodes: enabled.json.backupCodes};
}
const wrongCode = (secret, seed) => { for (let n = seed; ; n++) { const code = String(n % 1000000).padStart(6, '0'); if (![-1, 0, 1].some(step => totp(secret, step) === code)) return code; } };

// On a mail-mode server registration is confirmed with the mailed six-digit code.
async function registerVerified(server, name) {
  const client = new Client(server, {ip: nextAddress()}), email = `${name}@example.test`, started = await client.post('/api/register', registration(name));
  assert.equal(started.status, 202, 'register ' + name + ': ' + started.text);
  const verified = await client.post('/api/register/verify', {code: server.mailsTo(email).at(-1).text.match(/verification code is (\d{6})\./)[1]});
  assert.equal(verified.status, 201, verified.text);
  return Object.assign(client, {user: verified.json.user, email, name});
}
async function waitForMail(server, address, count) {
  for (let attempt = 0; attempt < 40 && server.mailsTo(address).length < count; attempt++) await sleep(50);
  return server.mailsTo(address);
}
const resetMail = mail => ({typed: mail.text.match(/verification code is ([A-Z0-9]{4}-[A-Z0-9]{4})\./)?.[1], link: mail.text.match(/reset-password#token=([\w-]{43})&code=(\d{6})/)});

const sections = [];
const section = (title, run) => sections.push({title, run});

section('second-factor guesses are limited per account and codes are single use', async () => {
  const server = await startServer();
  try {
    const victim = await register(server, 'factor_victim'), {secret} = await enableTwoFactor(victim);
    const signIn = (extra, ip = nextAddress()) => new Client(server, {ip}).post('/api/login', {identifier: victim.name, password, ...extra});
    assert.equal((await signIn({})).status, 202);
    for (let guess = 0; guess < 5; guess++) assert.equal((await signIn({totpCode: wrongCode(secret, 1000 + guess)})).status, 401, 'guess ' + (guess + 1));
    const sixth = await signIn({totpCode: totp(secret)});
    assert.equal(sixth.status, 429, 'The sixth guess is refused from a new address, even with the right code');
    assert.ok(Number(sixth.headers.get('retry-after')) > 0);
    assert.equal((await signIn({backupCode: 'aaaaa-aaaaa'})).status, 429, 'Backup codes share the lock');
    assert.equal((await victim.post('/api/account/2fa/disable', {password, code: totp(secret)})).status, 429, 'Disabling 2FA shares the lock');
    assert.equal((await victim.post('/api/account/2fa/backup-codes', {code: totp(secret)})).status, 429, 'Backup-code regeneration shares the lock');
    assert.equal((await victim.get('/api/me')).json.user.twoFactorEnabled, true);
    await sleep(300);
    assert.equal(server.mailsTo(victim.email).filter(mail => /Two-factor sign-in was locked/.test(mail.subject)).length, 1, 'The owner is told about the lock');

    const second = await register(server, 'factor_replay'), other = await enableTwoFactor(second);
    const login = (code, ip = nextAddress()) => new Client(server, {ip}).post('/api/login', {identifier: second.name, password, totpCode: code});
    assert.equal((await login(totp(other.secret, -1))).status, 401, 'The enrolment code cannot be replayed');
    const code = totp(other.secret);
    assert.equal((await login(code)).status, 200);
    assert.equal((await login(code)).status, 401, 'An accepted code cannot be replayed from another client');
    assert.equal((await login(totp(other.secret, 1))).status, 200, 'A later code still works');
    assert.equal((await login(code)).status, 401, 'An older code is refused after a newer one was used');
    assert.equal((await second.post('/api/account/2fa/disable', {password, code: totp(other.secret, 1)})).status, 400, 'Replay is refused when disabling 2FA');
    assert.equal((await second.post('/api/account/2fa/disable', {password, code: other.backupCodes[0]})).status, 200, 'A success in between clears the failure count');
  } finally { await server.stop(); }
});

section('password recovery: strong typed code, private link token, per-account failure budget', async () => {
  const server = await startServer({host: '127.0.0.2', env: {PUBLIC_ORIGIN: 'http://127.0.0.2'}});
  try {
    const victim = await registerVerified(server, 'reset_victim');
    const anonymous = () => new Client(server, {ip: nextAddress()});
    const start = async client => { const before = server.mailsTo(victim.email).length, response = await client.post('/api/account/recovery/start', {email: victim.email}); assert.equal(response.status, 200); const mails = await waitForMail(server, victim.email, before + 1); return {token: response.json.token, mail: mails.length > before ? resetMail(mails.at(-1)) : null}; };
    const verify = (client, token, code) => client.post('/api/account/recovery/verify', {token, code});

    const attacker = anonymous(), first = await start(attacker);
    assert.match(first.mail.typed, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/, 'The typed code has eight symbols');
    assert.ok(first.mail.link, 'The mail carries a reset link');
    assert.notEqual(first.mail.link[1], first.token, 'The link token is not the token given to the requester');
    assert.equal((await verify(attacker, first.token, first.mail.link[2])).status, 400, 'The link code does not work with the requester token');
    assert.equal((await verify(attacker, first.mail.link[1], first.mail.typed)).status, 400, 'The typed code does not work with the link token');
    for (let guess = 0; guess < 4; guess++) assert.equal((await verify(attacker, first.token, 'AAAA-AAA' + 'BCDEFGH'[guess])).status, 400);
    assert.equal((await verify(attacker, first.token, first.mail.typed)).status, 400, 'Five attempts end a challenge');

    // Six more wrong codes over two fresh challenges reach ten failures for the account.
    const second = await start(anonymous());
    for (let guess = 0; guess < 5; guess++) assert.equal((await verify(anonymous(), second.token, 'BBBB-BBB' + 'BCDEFGH'[guess])).status, 400);
    const third = await start(anonymous());
    assert.equal((await verify(anonymous(), third.token, 'CCCC-CCCC')).status, 400);
    const fourth = await start(anonymous());
    assert.equal((await verify(anonymous(), fourth.token, fourth.mail.typed)).status, 400, 'After ten wrong codes a fresh token with the right typed code is refused');

    // The signed-in owner still gets codes: anonymous starts no longer use the budget of authenticated flows.
    const repeater = anonymous();
    for (let round = 0; round < 3; round++) assert.ok((await start(repeater)).mail, 'One address gets three reset mails an hour');
    const silent = await start(repeater);
    assert.equal(silent.mail, null, 'A fourth start from the same address sends nothing');
    assert.match(silent.token, /^[\w-]{43}$/);
    const fifth = await start(anonymous());
    assert.ok(fifth.mail, 'Someone else (the owner) still gets a reset mail: eighth of eight in the hour');
    assert.equal((await start(anonymous())).mail, null, 'The mailbox receives at most eight reset mails an hour');
    const before = server.mailsTo(victim.email).length;
    assert.equal((await victim.post('/api/account/email/start', {})).status, 200, 'Owner can still start an e-mail change');
    assert.equal(server.mailsTo(victim.email).length, before + 1);

    // The mailed link is unaffected by the typed-code budget and resets the password.
    const linked = await verify(anonymous(), fifth.mail.link[1], fifth.mail.link[2]);
    assert.equal(linked.status, 200, linked.text);
    assert.equal((await verify(anonymous(), fourth.mail.link[1], fourth.mail.link[2])).status, 400, 'Using one link ends the other outstanding links');
    const finisher = anonymous();
    assert.equal((await finisher.post('/api/account/recovery/finish', {token: linked.json.token, password: 'A-New-Password-77'})).status, 204);
    assert.equal((await victim.get('/api/me')).status, 401, 'Old sessions end');
    assert.equal((await anonymous().post('/api/login', {identifier: victim.name, password: 'A-New-Password-77'})).status, 200);
    assert.equal((await waitForMail(server, victim.email, 0)).filter(mail => mail.subject === 'Your Mooted password was reset').length, 1, 'The owner is told about the reset');

    // A typed code works for someone who has not used up the budget; case and separators are ignored.
    const other = await registerVerified(server, 'reset_typist'), typist = anonymous();
    const begun = await typist.post('/api/account/recovery/start', {email: other.email});
    const typed = resetMail((await waitForMail(server, other.email, 2)).at(-1)).typed;
    assert.equal((await verify(typist, begun.json.token, typed.toLowerCase().replace('-', ' '))).status, 200);
    // Unknown addresses look the same and send nothing.
    const unknown = await anonymous().post('/api/account/recovery/start', {email: 'nobody-here@example.test'});
    assert.equal(unknown.status, 200); assert.match(unknown.json.token, /^[\w-]{43}$/);
    assert.equal(server.mailsTo('nobody-here@example.test').length, 0);
  } finally { await server.stop(); }
});

section('account-switcher vault: a planted key never receives later sign-ins', async () => {
  const server = await startServer();
  try {
    const vaultCookie = 'mooted_session_accounts', accounts = async client => (await client.get('/api/account-switch')).json.accounts.map(account => account.username);
    const victimSetup = await register(server, 'vault_victim'); await victimSetup.post('/api/logout');
    const attacker = await register(server, 'vault_attacker'), planted = attacker.jar.get(vaultCookie);
    assert.match(planted, /^[\w-]{43}$/);

    // The victim's browser holds only the planted key, then signs in.
    const victim = new Client(server); victim.jar.set(vaultCookie, planted);
    assert.equal((await victim.post('/api/login', {identifier: 'vault_victim', password})).status, 200);
    assert.notEqual(victim.jar.get(vaultCookie), planted, 'Signing in issues a new vault key');
    const thief = new Client(server); thief.jar.set(vaultCookie, planted);
    assert.ok(!(await accounts(thief)).includes('vault_victim'), 'The planted key does not list the victim');
    assert.equal((await thief.post('/api/account-switch/switch', {userId: victimSetup.user.id})).status, 403);
    assert.deepEqual(await accounts(victim), ['vault_victim']);

    // A key planted while the victim is already signed in is ignored and replaced, never merged into.
    const second = await register(server, 'vault_second'), secondKey = second.jar.get(vaultCookie);
    victim.jar.set(vaultCookie, secondKey);
    assert.deepEqual(await accounts(victim), ['vault_victim'], 'A foreign vault is not listed next to the signed-in account');
    assert.notEqual(victim.jar.get(vaultCookie), secondKey);
    assert.equal((await victim.post('/api/account-switch/switch', {userId: second.user.id})).status, 403, 'Accounts of a foreign vault cannot be switched to');
    victim.jar.set(vaultCookie, secondKey);
    assert.equal((await victim.post('/api/login', {identifier: 'vault_victim', password})).status, 200);
    assert.deepEqual(await accounts(second), ['vault_second'], 'The foreign vault did not receive the new session');
    const spy = new Client(server); spy.jar.set(vaultCookie, secondKey);
    assert.ok(!(await accounts(spy)).includes('vault_victim'));

    // Presenting unusable vault keys over and over leaves one vault for the session, not one per request.
    for (let round = 0; round < 5; round++) { victim.jar.set(vaultCookie, crypto.randomBytes(32).toString('base64url')); assert.deepEqual(await accounts(victim), ['vault_victim']); }
    { const db = new Database(path.join(server.dataDir, 'mooted.db'), {readonly: true}); try { assert.equal(db.prepare('SELECT COUNT(*) AS n FROM browser_session_accounts a JOIN sessions s ON s.id=a.session_id WHERE s.token_hash=?').get(crypto.createHash('sha256').update(victim.jar.get('mooted_session')).digest('hex')).n, 1); } finally { db.close(); } }
    // The switcher still works for a browser that adds accounts while signed in.
    const browser = new Client(server);
    assert.equal((await browser.post('/api/login', {identifier: 'vault_victim', password})).status, 200);
    const firstKey = browser.jar.get(vaultCookie);
    assert.equal((await browser.post('/api/login', {identifier: 'vault_second', password})).status, 200);
    assert.notEqual(browser.jar.get(vaultCookie), firstKey, 'Every sign-in rotates the key');
    assert.deepEqual((await accounts(browser)).sort(), ['vault_second', 'vault_victim']);
    const stale = new Client(server); stale.jar.set(vaultCookie, firstKey);
    assert.deepEqual(await accounts(stale), [], 'The previous key is dead');
    const beforeSwitch = browser.jar.get(vaultCookie);
    assert.equal((await browser.post('/api/account-switch/switch', {userId: victimSetup.user.id})).status, 200);
    assert.equal((await browser.get('/api/me')).json.user.username, 'vault_victim');
    assert.notEqual(browser.jar.get(vaultCookie), beforeSwitch, 'Switching rotates the key');
    assert.deepEqual((await accounts(browser)).sort(), ['vault_second', 'vault_victim']);
    // Signed out with saved accounts: they can still be listed and switched to; signing out removes only that account.
    await browser.post('/api/logout');
    assert.deepEqual(await accounts(browser), ['vault_second']);
    assert.equal((await browser.post('/api/account-switch/switch', {userId: second.user.id})).status, 200);
    assert.equal((await browser.get('/api/me')).json.user.username, 'vault_second');
  } finally { await server.stop(); }
});

section('address limits: one bucket per IPv6 /64 (eviction when full is covered by test-api-protection.mjs)', async () => {
  const server = await startServer();
  try {
    const attempt = ip => new Client(server, {ip}).post('/api/login', {identifier: 'nobody-' + ip.replace(/[^a-z0-9]/gi, '-') + '@example.test', password: 'x'});
    for (let n = 1; n <= 20; n++) assert.equal((await attempt(`2001:db8:aa:1::${n.toString(16)}`)).status, 401);
    assert.equal((await attempt('2001:db8:aa:1:ffff:ffff:ffff:ffff')).status, 429, 'A new address in the same /64 shares the sign-in budget');
    assert.equal((await attempt('2001:db8:aa:2::1')).status, 401, 'Another /64 has its own budget');
    assert.equal((await attempt('203.0.113.77')).status, 401);
  } finally { await server.stop(); }
});

section('bcrypt runs in a bounded worker pool; failed sign-ins are throttled per identifier', async () => {
  // The pool itself: results are correct, and a full queue rejects at once instead of growing.
  const {createPasswordHasher, passwordQueueFull} = await import('../src/password-hashing.js');
  const pool = createPasswordHasher({size: 1, maxQueue: 2});
  try {
    const jobs = [1, 2, 3, 4].map(n => pool.hash('pool-password-' + n, 6).then(hash => ({hash}), error => ({error})));
    const results = await Promise.all(jobs);
    assert.equal(results.filter(result => result.hash).length, 3, 'One running and two waiting jobs are accepted');
    assert.ok(passwordQueueFull(results[3].error), 'The job beyond the queue limit is rejected immediately');
    assert.equal(await pool.compare('pool-password-1', results[0].hash), true);
    assert.equal(await pool.compare('pool-password-2', results[0].hash), false);
    assert.equal(await pool.compare('anything', ''), false, 'A stored value that is not a bcrypt hash never matches');
  } finally { await pool.close(); }

  const server = await startServer();
  try {
    const owner = await register(server, 'pool_owner');
    const health = async () => { const started = performance.now(); assert.equal((await fetch(server.origin + '/api/health')).status, 200); return performance.now() - started; };
    // A burst of sign-ins and registrations from many addresses: the event loop stays responsive and the surplus is refused.
    const burst = Array.from({length: 90}, (_, n) => new Client(server, {ip: `203.0.${113 + (n >> 7)}.${1 + n % 120}`})).map((client, n) => n % 3 === 2
      ? client.post('/api/register', registration('pool_burst_' + n))
      : client.post('/api/login', {identifier: 'pool_burst_missing_' + n, password: 'wrong-password'}));
    const latencies = []; let done = false; const all = Promise.all(burst).then(results => { done = true; return results; });
    while (!done) { latencies.push(await health()); await sleep(20); }
    const results = await all, statuses = results.map(result => result.status), busy = results.filter(result => result.status === 503);
    assert.ok(statuses.every(status => [201, 401, 503].includes(status)), 'Unexpected statuses: ' + [...new Set(statuses)]);
    assert.ok(busy.length > 0, 'Requests beyond the queue limit get 503');
    assert.ok(busy.every(result => Number(result.headers.get('retry-after')) > 0 && result.json.error));
    assert.ok(statuses.includes(401) && statuses.includes(201), 'Work inside the limit is still done');
    latencies.sort((a, b) => a - b);
    assert.ok(latencies.length >= 5, 'Health was polled during the burst');
    assert.ok(latencies[Math.floor(latencies.length / 2)] < 150, `Median health latency during the burst was ${latencies[Math.floor(latencies.length / 2)].toFixed(0)} ms`);

    // A registration that cannot succeed is refused without hashing.
    const duplicate = await new Client(server, {ip: nextAddress()}).post('/api/register', {...registration('pool_owner'), email: 'someone-else@example.test'});
    assert.equal(duplicate.status, 409);

    // Unknown and known identifiers take about as long (one comparison each).
    const timed = async identifier => { const times = []; for (let n = 0; n < 3; n++) times.push((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier, password: 'wrong-password'})).ms); return times.sort((a, b) => a - b)[1]; };
    const known = await timed('pool_timing@example.test'.replace('pool_timing', 'pool_burst_2')), unknown = await timed('nobody-at-all@example.test');
    assert.ok(unknown > known * 0.5 && unknown < known * 2, `Unknown identifier ${unknown.toFixed(0)} ms, known ${known.toFixed(0)} ms`);

    // Ten wrong passwords for one identifier pause sign-in with it, from any address, for known and unknown identifiers alike.
    for (const identifier of ['pool_owner', 'pool_nobody']) {
      for (let n = 0; n < 10; n++) assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier, password: 'wrong-' + n})).status, 401);
      const eleventh = await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier, password});
      assert.equal(eleventh.status, 429, identifier + ': the eleventh attempt is refused even with the right password');
      assert.ok(Number(eleventh.headers.get('retry-after')) > 0);
    }
    // The owner's own browser (it completed a sign-in before) is not locked out by those strangers.
    await owner.post('/api/logout');
    assert.equal((await owner.post('/api/login', {identifier: 'pool_owner', password: 'not-the-password'})).status, 401);
    const back = await new Client(server, {ip: nextAddress()});
    back.jar = new Map(owner.jar);
    assert.equal((await back.post('/api/login', {identifier: 'pool_owner', password})).status, 200, 'A known browser can still sign in');
    // The other identifier of the account (its e-mail address) has its own count.
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: owner.email, password})).status, 200);

    // Password confirmation inside a session has a per-account budget too.
    const session = await register(server, 'pool_session');
    for (let n = 0; n < 10; n++) assert.equal((await session.post('/api/account/disable', {password: 'wrong-' + n})).status, 403);
    assert.equal((await session.post('/api/account/disable', {password})).status, 429, 'A stolen session cannot keep guessing the password');
    assert.equal((await session.get('/api/me')).status, 200);
  } finally { await server.stop(); }
});

section('PATCH /api/settings validates every key; accent colours are served as hex only', async () => {
  let server = await startServer();
  try {
    const attacker = await register(server, 'settings_attacker'), viewer = await register(server, 'settings_viewer');
    const beacon = 'url(http://127.0.0.1:9/track.gif?viewer)';
    const rejected = [
      {accentColor: beacon, accentColorMode: 'manual'}, {accentColor: 'red'}, {accentColor: '#12345'}, {accentColor: ['#123456']},
      {language: {nested: ['any', 'json']}}, {language: 'x'.repeat(41)}, {language: ''}, {shortcuts: {x: 'y'.repeat(20000)}}, {shortcuts: {search: 5}}, {shortcuts: ['Mod+K']},
      JSON.parse('{"shortcuts":{"__proto__":"Mod+K"}}'), {shortcuts: Object.fromEntries(Array.from({length: 81}, (_, n) => ['action' + n, 'Mod+K']))},
      {compactMode: 'yes'}, {notifyDMs: 1}, {telemetry: null}, {friendRequests: 'everybody'}, {directMessages: {}}, {timeFormat: '25'}, {inputMode: 'always'},
      {pushToTalkKey: 'Key A'}, {pushToTalkKey: 'x'.repeat(33)}, {inputDevice: 'x'.repeat(129)}, {outputDevice: {id: 1}}, {cameraQuality: '<b>'}, {screenShareQuality: 1080},
      {screenShareFrameRate: 30}, {screenShareFrameRate: '1000'}, {accentColorMode: 'sometimes'}, {aboutMe: {html: '<img>'}}, {profileTimeZone: {}}, {profileTheme: {enabled: true, primary: beacon, secondary: '#000000'}},
      {chatFontSize: '16'}, {messageGroupSpacing: 5}, {chatMediaSaturation: 60}, {channelTypingDisplay: 'none'}, {groupInvites: 'everyone'}, {dateFormat: 'yyyy'},
      {colourTheme: {id: 'x', name: 'x', colours: [beacon, '#000000'], angle: 1, intensity: 1}}, {customColourThemes: 'none'},
    ];
    for (const body of rejected) assert.equal((await attacker.patch('/api/settings', body)).status, 400, 'should reject ' + JSON.stringify(body).slice(0, 80));
    // Everything the settings screens send is still accepted.
    const accepted = [
      {friendRequests: 'everyone'}, {friendRequests: 'friends of friends'}, {friendRequests: 'community members'}, {friendRequests: 'friends of friends and community members'}, {friendRequests: 'nobody'},
      {groupInvites: 'nobody'}, {directMessages: 'friends'}, {directMessages: 'everyone'}, {showActivity: false}, {showMutualFriends: false}, {notifyMentions: false}, {notifyDMs: true},
      {desktopNotifications: false}, {notificationSounds: true}, {quietHours: true}, {emailNotifications: true}, {compactMode: true}, {messageGroupSpacing: null}, {messageGroupSpacing: 16},
      {channelTypingDisplay: 'dots'}, {showActiveNow: false}, {reducedMotion: true}, {followSystemMotion: false}, {composerFocusRing: true}, {announceMessageNotifications: true},
      {chatMediaSaturation: 75}, {chatFontSize: 0}, {chatFontSize: 18}, {highContrast: true}, {underlineMessageLinks: true}, {dimStrikethrough: true},
      {language: 'Português (Portugal)'}, {language: '中文（简体）'}, {language: 'العربية'}, {timeFormat: '12'}, {timeFormat: 'auto'}, {dateFormat: 'dayFirst'},
      {inputMode: 'push-to-talk'}, {pushToTalkKey: 'Backquote'}, {pushToTalkKey: 'Mouse4'}, {pushToTalkKey: ''}, {inputDevice: 'Built-in microphone'}, {outputDevice: 'Default'},
      {noiseCancellation: false}, {echoCancellation: false}, {autoGainControl: false}, {cameraQuality: '1440p'}, {screenShareQuality: '4K'}, {screenShareFrameRate: '120'}, {mirrorCamera: false},
      {developerMode: true}, {hardwareAcceleration: false}, {telemetry: true}, {showTabBar: false}, {sensitiveMedia: false}, {spamFilter: false}, {messageRequests: false},
      {renderEmbeds: false}, {gifAutoplay: true}, {emojiAnimations: false}, {colourTheme: null},
      {colourTheme: {id: 'mint', name: 'Mint sky', colours: ['#80c9b7', '#b6cda5'], angle: 135, intensity: 70, appearance: 'light'}},
      {customColourThemes: [{id: 'custom-0b1e5a52-93a6-4b0e-9d1c-2f1f0a6f8f11', name: 'Mine', colours: ['#112233', '#AABBCC', '#445566'], angle: 90, intensity: 55, appearance: 'dark'}]},
      {shortcuts: {}}, {shortcuts: {switcher: 'Mod+K', mute: '', mutePrevious: 'Mod+Shift+M', settings: 'Mod+,', plus: 'Mod++', nextChannel: 'Alt+ArrowDown', notes: 'Mod+ ', search: 'Mod+É'}},
      {accentColor: '#A1b2C3', accentColorMode: 'manual'}, {accentColorMode: 'auto'}, {aboutMe: 'Hello there'}, {profileTimeZone: 'Europe/Amsterdam', profileTimeEnabled: true}, {profileTimeZone: ''},
      {profileTheme: {enabled: true, primary: '#7168f5', secondary: '#30214f'}},
    ];
    for (const body of accepted) {
      const response = await attacker.patch('/api/settings', body);
      // Custom colour themes are a Plus feature and new accounts no longer get Plus: a well-formed list passes
      // validation and is then refused for the entitlement, not for its shape.
      if (body.customColourThemes && response.status === 403) { assert.match(response.text, /Plus/, 'refused for the entitlement only: ' + response.text); continue; }
      assert.equal(response.status, 200, 'should accept ' + JSON.stringify(body) + ': ' + response.text);
    }
    const saved = (await attacker.get('/api/me')).json.user.settings;
    assert.equal(saved.shortcuts.plus, 'Mod++'); assert.equal(saved.language, 'العربية'); assert.equal(saved.screenShareFrameRate, '120');

    // Values stored before the checks existed never reach another user, and the stored rows are cleaned at start-up.
    assert.equal((await attacker.post('/api/friends/request', {username: 'settings_viewer'})).status < 300, true);
    const plant = () => { const db = new Database(path.join(server.dataDir, 'mooted.db')); try { const row = db.prepare('SELECT settings_json FROM users WHERE id=?').get(attacker.user.id), settings = JSON.parse(row.settings_json); db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify({...settings, accentColor: beacon, accentColorMode: 'manual', language: {a: 1}, shortcuts: {x: 'y'.repeat(5000)}, timeFormat: 'legacy-option', profileBannerUrl: '/community-uploads/kept.webp'}), attacker.user.id); db.prepare("DELETE FROM app_migrations WHERE name='settings-shape-audit-l1'").run(); } finally { db.close(); } };
    plant();
    const profile = await viewer.get(`/api/users/${attacker.user.id}/profile`);
    assert.equal(profile.status, 200, profile.text);
    assert.ok(!profile.text.includes('track.gif'), 'A stored CSS value is not served in a profile');
    assert.match(profile.json.user.accentColor, /^#[0-9a-f]{6}$/i); assert.match(profile.json.user.settings.accentColor, /^#[0-9a-f]{6}$/i);
    const dataDir = server.dataDir; await server.stop();
    server = await startServer({dataDir});
    { const db = new Database(path.join(dataDir, 'mooted.db'), {readonly: true}); const stored = JSON.parse(db.prepare('SELECT settings_json FROM users WHERE id=?').get(attacker.user.id).settings_json); db.close();
      assert.ok(!('language' in stored) && !('shortcuts' in stored), 'Malformed stored values are removed once'); assert.ok(!JSON.stringify(stored).includes('track.gif'));
      assert.equal(stored.timeFormat, 'legacy-option', 'An older option value of the right type is left alone'); assert.equal(stored.profileBannerUrl, '/community-uploads/kept.webp'); assert.equal(stored.compactMode, true); }
  } finally { await server.stop(); }
});

section('cookie values that are not plain strings are treated as absent', async () => {
  const server = await startServer();
  try {
    const call = (url, cookie, method = 'GET') => fetch(server.origin + url, {method, headers: {Cookie: cookie, Origin: server.origin}});
    for (const cookie of ['mooted_session=j:{"a":1}', 'mooted_session=j:["x"]', 'mooted_session=j:5']) assert.equal((await call('/api/me', cookie)).status, 401, cookie);
    assert.equal((await call('/api/account-switch', 'mooted_session_accounts=j:{"length":9}; mooted_session=j:{"a":1}')).status, 200);
    assert.equal((await call('/api/logout', 'mooted_session=j:{"a":1}; mooted_session_accounts=j:[1]', 'POST')).status, 204);
    assert.equal((await call('/api/register/verification', 'mooted_registration=j:{"a":1}')).status, 204);
    assert.ok(!/TypeError|must be of type/i.test(server.log()), 'No type error was logged');
  } finally { await server.stop(); }
});

section('sign-out closes that session\'s sockets; disabling the account closes all of them', async () => {
  const server = await startServer();
  try {
    const open = client => new Promise((resolve, reject) => {
      const socket = new WebSocket(server.origin.replace('http', 'ws') + '/ws', {headers: {Cookie: [...client.jar].map(([key, value]) => `${key}=${value}`).join('; '), Origin: server.origin}});
      const state = {socket, closed: null, done: new Promise(done => socket.on('close', (code, reason) => { state.closed = {code, reason: String(reason)}; done(); }))};
      socket.on('open', () => resolve(state)); socket.on('error', reject);
    });
    const closedWithin = (state, ms) => Promise.race([state.done.then(() => true), sleep(ms).then(() => false)]);
    const first = await register(server, 'socket_owner');
    const second = new Client(server, {ip: nextAddress()});
    assert.equal((await second.post('/api/login', {identifier: 'socket_owner', password})).status, 200);
    const leaving = await open(first), staying = await open(second);
    await sleep(200);
    assert.equal((await first.post('/api/logout')).status, 204);
    assert.equal(await closedWithin(leaving, 2000), true, 'The socket of the signed-out session is closed');
    assert.equal(leaving.closed.code, 1008);
    assert.equal(await closedWithin(staying, 400), false, 'Another session of the same account stays connected');
    const third = new Client(server, {ip: nextAddress()});
    assert.equal((await third.post('/api/login', {identifier: 'socket_owner', password})).status, 200);
    const other = await open(third);
    await sleep(200);
    assert.equal((await second.post('/api/account/disable', {password})).status, 204);
    assert.equal(await closedWithin(staying, 2000), true); assert.equal(await closedWithin(other, 2000), true, 'Disabling the account closes every socket');
    assert.equal(other.closed.code, 1008);
  } finally { await server.stop(); }
});

section('the owner is mailed when the password or two-factor setting changes', async () => {
  const server = await startServer();
  try {
    const owner = await register(server, 'notice_owner'), subjects = async count => { for (let attempt = 0; attempt < 40 && server.mailsTo(owner.email).length < count; attempt++) await sleep(50); return server.mailsTo(owner.email).map(mail => mail.subject); };
    const {backupCodes} = await enableTwoFactor(owner);
    assert.deepEqual(await subjects(1), ['Two-factor authentication was turned on for your Mooted account']);
    assert.equal((await owner.post('/api/account/2fa/disable', {password, code: backupCodes[0]})).status, 200);
    assert.equal((await subjects(2))[1], 'Two-factor authentication was turned off for your Mooted account');
    assert.equal((await owner.patch('/api/account/password', {currentPassword: 'wrong-password', newPassword: 'Another-Password-5'})).status, 403);
    assert.equal((await owner.patch('/api/account/password', {currentPassword: password, newPassword: 'Another-Password-5'})).status, 204);
    const all = await subjects(3);
    assert.equal(all.length, 3, 'A failed attempt sends nothing'); assert.equal(all[2], 'Your Mooted password was changed');
    const text = server.mailsTo(owner.email).map(mail => mail.text).join('\n');
    assert.ok(!text.includes('Another-Password-5') && !text.includes(password), 'Notices never contain the password');
    // Without a mail provider the notices are skipped and the action still succeeds.
    const quiet = await startServer({env: {RESEND_API_KEY: ''}});
    try {
      const user = await register(quiet, 'notice_quiet');
      assert.equal((await user.patch('/api/account/password', {currentPassword: password, newPassword: 'Another-Password-5'})).status, 204);
      assert.equal(quiet.mails().length, 0);
    } finally { await quiet.stop(); }
  } finally { await server.stop(); }
});

section('shared theme links are capped per account and expire when unused', async () => {
  let server = await startServer();
  try {
    const sharer = await register(server, 'theme_sharer'), theme = angle => ({id: 'custom-test', name: 'Shared', colours: ['#112233', '#445566'], angle, intensity: 50, appearance: 'dark'});
    const codes = [];
    for (let angle = 0; angle <= 50; angle++) { const response = await sharer.post('/api/themes/share', {theme: theme(angle)}); assert.equal(response.status, 200, response.text); codes.push(response.json.code); await sleep(3); }
    assert.equal(new Set(codes).size, 51);
    const open = code => fetch(server.origin + '/api/themes/shared/' + code);
    assert.equal((await open(codes[0])).status, 404, 'The 51st link replaces the least recently used one');
    assert.equal((await open(codes[1])).status, 200); assert.equal((await open(codes[50])).status, 200);
    assert.equal((await sharer.post('/api/themes/share', {theme: theme(50)})).json.code, codes[50], 'Sharing the same theme again reuses its link');
    assert.equal((await open(codes[1])).status, 200, 'Re-sharing an existing theme removes nothing');
    // Another account has its own allowance; links unused for 180 days go at the next sweep (run at start-up).
    const other = await register(server, 'theme_other'), kept = (await other.post('/api/themes/share', {theme: theme(77)})).json.code;
    const dataDir = server.dataDir; await server.stop();
    { const db = new Database(path.join(dataDir, 'mooted.db')); assert.equal(db.prepare('SELECT COUNT(*) AS n FROM shared_colour_themes WHERE user_id=?').get(sharer.user.id).n, 50);
      db.prepare('UPDATE shared_colour_themes SET used_at=? WHERE code=?').run(Date.now() - 181 * 864e5, codes[1]); db.prepare('UPDATE shared_colour_themes SET used_at=0,user_id=NULL WHERE code=?').run(codes[2]); db.close(); }
    server = await startServer({dataDir});
    assert.equal((await fetch(server.origin + '/api/themes/shared/' + codes[1])).status, 404, 'An idle link expired');
    assert.equal((await fetch(server.origin + '/api/themes/shared/' + codes[2])).status, 200, 'A row from before the change is kept and dated at start-up');
    assert.equal((await fetch(server.origin + '/api/themes/shared/' + kept)).status, 200);
  } finally { await server.stop(); }
});

section('erasing an account keeps its staff-audit rows, without the erased identity', async () => {
  let server = await startServer();
  try {
    const actor = await register(server, 'audit_actor'), target = await register(server, 'audit_target'), witness = await register(server, 'audit_witness');
    const dataDir = server.dataDir, file = path.join(dataDir, 'mooted.db');
    { const db = new Database(file); db.prepare(`UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id IN (?,?)`).run(actor.user.id, witness.user.id); db.close(); }
    assert.equal((await actor.get(`/api/staff/users/${target.user.id}/account`)).status, 200);
    assert.equal((await actor.get(`/api/staff/users/${witness.user.id}/account`)).status, 200);
    assert.equal((await witness.get(`/api/staff/users/${target.user.id}/account`)).status, 200);
    assert.equal((await target.get('/api/me')).status, 200);
    await sleep(200); await server.stop();
    const db = new Database(file);
    try {
      const before = db.prepare("SELECT COUNT(*) AS n FROM platform_audit_log WHERE route='/api/staff/users/:id/account'").get().n;
      assert.equal(before, 3);
      const insert = db.prepare('INSERT INTO scheduled_account_deletions VALUES(?,?)'); insert.run(actor.user.id, Date.now() - 1000); insert.run(target.user.id, Date.now() - 1000);
      db.close();
      server = await startServer({dataDir});   // the deletion sweep runs at start-up
      witness.origin = server.origin;
      for (let attempt = 0; attempt < 40 && (await witness.get('/api/me')).status !== 200; attempt++) await sleep(100);
      await sleep(500);
      const check = new Database(file, {readonly: true});
      try {
        assert.equal(check.prepare('SELECT COUNT(*) AS n FROM users WHERE id IN (?,?)').get(actor.user.id, target.user.id).n, 0, 'Both accounts were erased');
        const rows = check.prepare("SELECT actor_id,details FROM platform_audit_log WHERE route='/api/staff/users/:id/account' ORDER BY id").all().map(row => ({actor: row.actor_id, details: JSON.parse(row.details)}));
        assert.equal(rows.length, 3, 'No staff-audit row was deleted');
        const placeholder = check.prepare("SELECT id FROM users WHERE email='placeholder@deleted.invalid'").get().id;
        assert.equal(rows[0].actor, placeholder); assert.equal(rows[1].actor, placeholder);
        assert.match(rows[0].details.erasedActor, /^[0-9a-f]{12}$/); assert.equal(rows[0].details.erasedActor, rows[1].details.erasedActor, 'One erased actor keeps one tag');
        assert.equal(rows[0].details.erasedTarget, true); assert.ok(!('target' in rows[0].details), 'The erased target is not named');
        assert.equal(String(rows[1].details.target), String(witness.user.id), 'Rows about other accounts keep their details');
        assert.equal(rows[2].actor, witness.user.id); assert.equal(rows[2].details.erasedTarget, true); assert.ok(!('erasedActor' in rows[2].details));
        assert.equal(check.prepare('SELECT COUNT(*) AS n FROM platform_audit_log WHERE actor_id IN (?,?)').get(actor.user.id, target.user.id).n, 0, 'No row still points at an erased account');
        assert.equal(check.prepare("SELECT COUNT(*) AS n FROM sqlite_schema WHERE type='trigger' AND name IN ('platform_audit_no_delete','platform_audit_no_update')").get().n, 2, 'The immutability triggers are back');
      } finally { check.close(); }
    } finally { if (db.open) db.close(); }
  } finally { await server.stop(); }
});

section('deleted-account sign-in notices expire; TOTP secrets are encrypted when MOOTED_TOTP_KEY is set', async () => {
  const key = crypto.randomBytes(36).toString('base64');
  let server = await startServer();
  try {
    const plainUser = await register(server, 'totp_plain'), plain = await enableTwoFactor(plainUser);
    const dataDir = server.dataDir, file = path.join(dataDir, 'mooted.db');
    await server.stop();
    const digest = identifier => crypto.createHash('sha256').update('deleted-account-signin:' + identifier).digest('hex');
    { const db = new Database(file);
      assert.equal(db.prepare('SELECT totp_secret FROM users WHERE id=?').get(plainUser.user.id).totp_secret, plain.secret, 'Without a key the secret is stored as before');
      const insert = db.prepare('INSERT INTO deleted_account_signins(email_digest,username_digest,password_hash,expires) VALUES(?,?,?,?)'), hash = bcrypt.hashSync(password, 6);
      insert.run(digest('gone_recent@example.test'), digest('gone_recent'), hash, 0);                 // row from before the expiry column
      insert.run(digest('gone_old@example.test'), digest('gone_old'), hash, Date.now() - 1000);        // expired
      db.close(); }

    // Start with a key: plaintext rows are encrypted once, sign-in keeps working, new enrolments are stored encrypted.
    server = await startServer({dataDir, env: {MOOTED_TOTP_KEY: key}});
    assert.match(server.log(), /Encrypted 1 stored two-factor secret/);
    const stored = () => { const db = new Database(file, {readonly: true}); try { return db.prepare("SELECT username,totp_secret FROM users WHERE totp_secret<>''").all(); } finally { db.close(); } };
    for (const row of stored()) { assert.match(row.totp_secret, /^enc:v1:[\w-]+$/); assert.ok(!row.totp_secret.includes(plain.secret)); }
    await steadyStep();
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: 'totp_plain', password, totpCode: totp(plain.secret)})).status, 200, 'A migrated secret still verifies');
    const sealedUser = await register(server, 'totp_sealed'), sealed = await enableTwoFactor(sealedUser);
    assert.equal(stored().length, 2); assert.ok(stored().every(row => row.totp_secret.startsWith('enc:v1:') && !row.totp_secret.includes(sealed.secret)));
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: 'totp_sealed', password, totpCode: totp(sealed.secret)})).status, 200);
    // Deleted-account notices: the expired row is gone, the old row got 30 days and still answers once.
    { const db = new Database(file, {readonly: true}); const rows = db.prepare('SELECT username_digest,expires FROM deleted_account_signins').all(); db.close();
      assert.equal(rows.length, 1); assert.equal(rows[0].username_digest, digest('gone_recent')); assert.ok(rows[0].expires > Date.now() + 29 * 864e5 && rows[0].expires < Date.now() + 31 * 864e5); }
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: 'gone_old', password})).status, 401);
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: 'gone_recent', password})).status, 410);
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: 'gone_recent', password})).status, 401, 'The notice is shown once');
    await server.stop();

    // Without the key, or with another one, the server refuses to start instead of locking 2FA users out.
    const refuses = async env => { const child = spawn(process.execPath, ['server.js'], {cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, NODE_ENV: 'test', PORT: String(basePort + 900 + serverCount++), MOOTED_HOST: '127.0.0.1', MOOTED_DATA_DIR: dataDir, MOOTED_ADMIN_IDS: '', RESEND_API_KEY: '', MOOTED_TOTP_KEY: '', ...env}}); let log = ''; child.stderr.on('data', data => log += data); child.stdout.on('data', data => log += data);
      const code = await Promise.race([new Promise(resolve => child.once('exit', resolve)), sleep(15000).then(() => 'still running')]); if (code === 'still running') { child.kill(); } return {code, log}; };
    const missing = await refuses({});
    assert.ok(missing.code !== 0 && missing.code !== 'still running', 'Start-up fails without the key'); assert.match(missing.log, /MOOTED_TOTP_KEY is not set/);
    const wrong = await refuses({MOOTED_TOTP_KEY: crypto.randomBytes(36).toString('base64')});
    assert.ok(wrong.code !== 0 && wrong.code !== 'still running'); assert.match(wrong.log, /does not match/);
    const short = await refuses({MOOTED_TOTP_KEY: 'too-short'});
    assert.ok(short.code !== 0 && short.code !== 'still running'); assert.match(short.log, /at least 32 characters/);
    // Production without the variable starts, with a clear warning.
    const production = await startServer({env: {NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://mooted.example', MOOTED_TOTP_KEY: ''}});
    try { assert.match(production.log(), /MOOTED_TOTP_KEY is not set: two-factor secrets are stored unencrypted/); } finally { await production.stop(); }
  } finally { await server.stop(); }
});

section('profile pictures are re-encoded: no metadata, real format, images only', async () => {
  const server = await startServer();
  try {
    const user = await register(server, 'avatar_owner'), uploads = path.join(server.dataDir, 'uploads');
    const upload = (bytes, type, name) => { const form = new FormData(); form.append('avatar', new Blob([bytes], {type}), name); return user.request('POST', '/api/me/avatar', form); };
    const jpeg = await sharp({create: {width: 96, height: 64, channels: 3, background: '#336699'}}).jpeg().withExif({IFD0: {Copyright: 'AUDIT-EXIF-MARKER', Make: 'AuditCam'}, IFD3: {GPSLatitudeRef: 'N', GPSLatitude: '52/1 22/1 12/1', GPSLongitudeRef: 'E', GPSLongitude: '4/1 53/1 24/1'}}).toBuffer();
    assert.ok(jpeg.includes('AUDIT-EXIF-MARKER'));
    const first = await upload(jpeg, 'image/jpeg', 'me.jpg');
    assert.equal(first.status, 200, first.text);
    assert.match(first.json.user.avatarUrl, /^\/uploads\/[\w-]+\.jpg$/);
    const served = Buffer.from(await (await fetch(server.origin + first.json.user.avatarUrl)).arrayBuffer()), meta = await sharp(served).metadata();
    assert.equal(meta.format, 'jpeg'); assert.equal(meta.width, 96); assert.equal(meta.exif, undefined, 'EXIF is gone');
    assert.ok(!served.includes('AUDIT-EXIF-MARKER') && !served.includes('AuditCam'), 'No metadata bytes survive');

    // The stored format follows the real content, not the declared type.
    const png = await sharp({create: {width: 40, height: 40, channels: 4, background: {r: 200, g: 20, b: 20, alpha: 0.5}}}).png().toBuffer();
    const disguised = await upload(png, 'image/jpeg', 'me.jpg');
    assert.equal(disguised.status, 200); assert.match(disguised.json.user.avatarUrl, /\.png$/);
    // Animation is kept.
    const strip = Buffer.alloc(16 * 48 * 4);
    for (let pixel = 0; pixel < 16 * 48; pixel++) strip.set([[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255]][Math.floor(pixel / (16 * 16))], pixel * 4);   // three frames: red, green, blue
    const gif = await sharp(strip, {raw: {width: 16, height: 48, channels: 4, pageHeight: 16}}).gif({delay: [80, 80, 80], loop: 0}).toBuffer();
    assert.equal((await sharp(gif, {animated: true}).metadata()).pages, 3);
    const moving = await upload(gif, 'image/gif', 'me.gif');
    assert.equal(moving.status, 200, moving.text); assert.match(moving.json.user.avatarUrl, /\.gif$/);
    assert.equal((await sharp(Buffer.from(await (await fetch(server.origin + moving.json.user.avatarUrl)).arrayBuffer()), {animated: true}).metadata()).pages, 3);
    // Not an image: refused, nothing kept, the previous picture stays.
    const before = fs.readdirSync(uploads).sort();
    for (const [bytes, type] of [['<html><script>alert(1)</script>not an image', 'image/png'], [Buffer.concat([Buffer.from('GIF89a'), crypto.randomBytes(200)]), 'image/gif'], ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'image/png']]) {
      const refused = await upload(bytes, type, 'x.png');
      assert.equal(refused.status, 400, String(bytes).slice(0, 20));
    }
    await sleep(200);
    assert.deepEqual(fs.readdirSync(uploads).sort(), before, 'Rejected uploads leave no file behind');
    assert.equal((await user.get('/api/me')).json.user.avatarUrl, moving.json.user.avatarUrl);
    assert.equal(before.length, 1, 'Replaced pictures and upload originals are removed');
  } finally { await server.stop(); }
});

section('registration and e-mail change do not reveal whether an address has an account; mails carry no user text', async () => {
  const server = await startServer({host: '127.0.0.2', env: {PUBLIC_ORIGIN: 'http://127.0.0.2'}});
  try {
    const owner = await registerVerified(server, 'enum_owner');
    assert.ok(!server.mailsTo(owner.email)[0].text.includes('enum_owner'), 'The verification mail does not repeat the display name');
    // Same answer for a taken and a free address; the owner of the taken one gets a notice without a code.
    const probe = new Client(server, {ip: nextAddress()}), fresh = new Client(server, {ip: nextAddress()});
    const taken = await probe.post('/api/register', {...registration('enum_probe'), email: owner.email, displayName: 'Visit evil.example now'});
    const free = await fresh.post('/api/register', {...registration('enum_fresh'), displayName: 'Visit evil.example now'});
    assert.equal(taken.status, 202, taken.text); assert.equal(free.status, 202);
    assert.deepEqual(Object.keys(taken.json).sort(), Object.keys(free.json).sort());
    assert.ok(probe.jar.has('mooted_registration') && fresh.jar.has('mooted_registration'));
    const notice = server.mailsTo(owner.email).at(-1), code = server.mailsTo('enum_fresh@example.test').at(-1);
    assert.equal(notice.subject, 'Someone tried to sign up with your email address'); assert.doesNotMatch(notice.text, /\d{6}/, 'No code is sent for a taken address');
    for (const mail of [notice, code]) assert.ok(!/evil\.example|enum_probe|enum_fresh/.test(mail.text + mail.html + mail.subject), 'No attacker-chosen text in pre-verification mail');
    assert.equal((await probe.get('/api/register/verification')).status, 200);
    assert.equal((await probe.post('/api/register/verify', {code: '123456'})).status, 400);
    assert.equal((await fresh.post('/api/register/verify', {code: code.text.match(/verification code is (\d{6})\./)[1]})).status, 201);
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/login', {identifier: owner.email, password})).status, 200, 'The existing account is untouched');
    // A taken username is still reported: usernames are public.
    assert.equal((await new Client(server, {ip: nextAddress()}).post('/api/register', {...registration('enum_owner'), email: 'another@example.test'})).status, 409);

    // E-mail change: asking for an address that has an account looks like asking for a free one.
    const changer = await registerVerified(server, 'enum_changer');
    const approve = async () => { const before = server.mailsTo(changer.email).length, started = await changer.post('/api/account/email/start', {}); assert.equal(started.status, 200, started.text);
      const current = server.mailsTo(changer.email).at(-1).text.match(/verification code is (\d{6})\./)[1]; assert.equal(server.mailsTo(changer.email).length, before + 1);
      const approved = await changer.post('/api/account/email/verify-old', {token: started.json.token, code: current}); assert.equal(approved.status, 200); return approved.json.token; };
    const noticesBefore = server.mailsTo(owner.email).length;
    const hidden = await changer.post('/api/account/email/send-new', {token: await approve(), email: owner.email});
    assert.equal(hidden.status, 200, 'No 409 for an address that has an account'); assert.match(hidden.json.token, /^[\w-]{43}$/);
    const told = server.mailsTo(owner.email).slice(noticesBefore);
    assert.equal(told.length, 1); assert.equal(told[0].subject, 'Someone tried to use your email address on Mooted'); assert.doesNotMatch(told[0].text, /\d{6}/);
    assert.equal((await changer.post('/api/account/email/finish', {token: hidden.json.token, code: '123456'})).status, 400);
    assert.equal((await changer.get('/api/me')).json.user.email, changer.email);
    const real = await changer.post('/api/account/email/send-new', {token: await approve(), email: 'enum_new@example.test'});
    assert.equal(real.status, 200); assert.deepEqual(Object.keys(real.json), Object.keys(hidden.json));
    const done = await changer.post('/api/account/email/finish', {token: real.json.token, code: server.mailsTo('enum_new@example.test').at(-1).text.match(/verification code is (\d{6})\./)[1]});
    assert.equal(done.status, 200, done.text); assert.equal(done.json.user.email, 'enum_new@example.test');
  } finally { await server.stop(); }
});

section('two-factor enrolment, deletion scheduling and the data export need the password (and second factor)', async () => {
  const server = await startServer();
  try {
    const user = await register(server, 'reauth_owner');
    // 2FA enrolment
    assert.equal((await user.post('/api/account/2fa/setup', {})).status, 403, 'A bare session cannot start enrolment');
    assert.equal((await user.post('/api/account/2fa/setup', {password: 'wrong-password'})).status, 403);
    assert.equal((await user.get('/api/me')).json.user.twoFactorEnabled, false);
    // Deletion: "delayed" no longer works with a bare session.
    assert.equal((await user.post('/api/account/deletion', {method: 'delayed'})).status, 403);
    assert.equal((await user.post('/api/account/deletion', {method: 'delayed', password: 'wrong-password'})).status, 403);
    assert.equal((await user.get('/api/account/deletion')).json.dueAt, null);
    // Export: the old link is refused, POST needs the password.
    assert.equal((await user.get('/api/me/data.pdf?include=account')).status, 403);
    assert.equal((await user.post('/api/me/data.pdf', {include: 'account'})).status, 403);
    assert.equal((await user.post('/api/me/data.pdf', {include: 'account', password: 'wrong-password'})).status, 403);
    assert.equal((await user.post('/api/me/data.pdf', {include: 'nonsense', password})).status, 400);
    const exported = await user.post('/api/me/data.pdf', {include: 'account,settings', password});
    assert.equal(exported.status, 200, exported.text.slice(0, 200)); assert.equal(exported.headers.get('content-type'), 'application/pdf'); assert.equal(exported.buffer.subarray(0, 5).toString(), '%PDF-');
    for (let attempt = 0; attempt < 40 && !server.mailsTo(user.email).some(mail => mail.subject === 'Your Mooted account data was exported'); attempt++) await sleep(50);
    assert.equal(server.mailsTo(user.email).filter(mail => mail.subject === 'Your Mooted account data was exported').length, 1, 'Only the successful export is announced');

    // With two-factor authentication on, the password alone is not enough. (A second account: exports are limited to five a minute.)
    const guarded = await register(server, 'reauth_guarded'), {secret, backupCodes} = await enableTwoFactor(guarded);
    const withoutCode = await guarded.post('/api/me/data.pdf', {include: 'account', password});
    assert.equal(withoutCode.status, 403); assert.equal(withoutCode.json.requiresTwoFactor, true);
    assert.equal((await guarded.post('/api/me/data.pdf', {include: 'account', password, code: wrongCode(secret, 4321)})).status, 403);
    assert.equal((await guarded.post('/api/me/data.pdf', {include: 'account', password, code: totp(secret)})).status, 200);
    assert.equal((await guarded.post('/api/account/deletion', {method: 'password', password})).status, 403, 'Password deletion also needs the second factor');
    assert.equal((await guarded.post('/api/account/deletion', {method: 'delayed', password, code: totp(secret)})).status, 403, 'A used code is not accepted again');
    const scheduled = await guarded.post('/api/account/deletion', {method: 'delayed', password, code: backupCodes[0]});
    assert.equal(scheduled.status, 200, scheduled.text); assert.ok(scheduled.json.dueAt > Date.now() + 29 * 864e5);
    assert.equal((await guarded.delete('/api/account/deletion')).status, 204);
    const second = await register(server, 'reauth_second');
    const sooner = await second.post('/api/account/deletion', {method: 'password', password});
    assert.equal(sooner.status, 200); assert.ok(sooner.json.dueAt < Date.now() + 8 * 864e5);
  } finally { await server.stop(); }
});

section('the data export embeds attachments up to a fixed budget without stalling the event loop', async () => {
  const {sendAccountData} = await import('../src/account-data.js');
  const directory = path.join(temp, 'export-files'), uploads = path.join(directory, 'community-uploads');
  fs.mkdirSync(uploads, {recursive: true});
  const db = new Database(':memory:');
  try {
    for (const table of ['community_messages', 'direct_messages', 'community_forum_posts', 'community_forum_replies']) db.exec(`CREATE TABLE ${table}(id INTEGER PRIMARY KEY,user_id INTEGER,content TEXT,image_url TEXT,created_at TEXT,updated_at TEXT)`);
    const sizes = [6, 6, 6, 6, 6, 9, 1], megabyte = 1024 * 1024, insert = db.prepare("INSERT INTO community_messages(user_id,content,image_url,created_at) VALUES(7,'file',?,?)");
    sizes.forEach((size, index) => { fs.writeFileSync(path.join(uploads, `file-${index}.bin`), crypto.randomBytes(size * megabyte)); insert.run(`/community-uploads/file-${index}.bin`, `2026-01-0${index + 1}`); });
    insert.run('/community-uploads/missing.bin', '2026-01-09');
    const chunks = []; let bytes = 0, destroyed = null;
    const {Writable} = await import('node:stream');
    const response = Object.assign(new Writable({write(chunk, _encoding, done) { chunks.push(chunk); bytes += chunk.length; done(); }}), {headers: {}, set(values) { Object.assign(this.headers, values); return this; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; }});
    response.on('error', error => { destroyed = error; });
    let longest = 0, last = performance.now(); const timer = setInterval(() => { const now = performance.now(); longest = Math.max(longest, now - last - 5); last = now; }, 5);
    const finished = new Promise(resolve => response.on('finish', resolve));
    const before = process.memoryUsage().rss;
    const sent = await sendAccountData(db, {id: 7, username: 'exporter', settings_json: '{}'}, {uploads: path.join(directory, 'uploads'), 'note-uploads': path.join(directory, 'note-uploads'), 'community-uploads': uploads}, response, 'https://mooted.example', 'messages');
    await finished; clearInterval(timer);
    assert.equal(sent, true); assert.equal(destroyed, null); assert.equal(response.headers['Content-Type'], 'application/pdf');
    const pdf = Buffer.concat(chunks);
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    const embedded = pdf.toString('latin1').split('/Type /EmbeddedFile').length - 1;
    assert.equal(embedded, 5, 'The JSON copy plus four 6 MB files fit the 24 MB budget; a fifth, the 9 MB file and later files are linked only');
    assert.ok(bytes < 26 * megabyte, `The PDF is ${(bytes / megabyte).toFixed(1)} MB although ${sizes.reduce((a, b) => a + b)} MB of files exist`);
    assert.ok(longest < 1000, `Longest event-loop stall during the export: ${longest.toFixed(0)} ms`);
    assert.ok(process.memoryUsage().rss - before < 160 * megabyte, 'Memory stays bounded by the embed budget');
    const refused = {status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; }};
    assert.equal(await sendAccountData(db, {id: 7, username: 'exporter', settings_json: '{}'}, {}, refused, 'https://mooted.example', 'everything'), false); assert.equal(refused.statusCode, 400);
  } finally { db.close(); }
});

let failed = 0;
try {
  for (const {title, run} of sections) {
    if (only.length && !only.some(word => title.includes(word))) continue;
    const started = Date.now();
    try { await run(); console.log(`ok   ${title} (${((Date.now() - started) / 1000).toFixed(1)} s)`); }
    catch (error) { failed++; console.error(`FAIL ${title}\n${error.stack || error}`); }
  }
} finally {
  for (const server of [...servers]) await server.stop();
  await sleep(200);
  fs.rmSync(temp, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
}
if (failed) { console.error(`${failed} audit auth section(s) failed.`); process.exit(1); }
console.log('Audit auth regression tests passed.');
