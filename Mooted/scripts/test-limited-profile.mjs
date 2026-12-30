// Limited profiles: strangers get no About me, connections or local time from any route or live update; friends still do.
import {freePort} from './start-test-server.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import WebSocket from 'ws';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mooted-limited-')), port = await freePort(), origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['server.js'], {env: {...process.env, PORT: String(port), MOOTED_HOST: '127.0.0.1', MOOTED_DATA_DIR: dataDir, NODE_ENV: '', RESEND_API_KEY: '', KLIPY_API_KEY: '', PUBLIC_ORIGIN: '', MOOTED_ADMIN_IDS: ''}, stdio: 'ignore'});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let db;
class Client {
  events = [];
  async req(method, url, body) {
    const form = body instanceof FormData;
    const response = await fetch(origin + url, {method, headers: {Origin: origin, Cookie: this.cookie || '', ...(body && !form ? {'Content-Type': 'application/json'} : {})}, body: form ? body : body && JSON.stringify(body)});
    for (const cookie of response.headers.getSetCookie()) if (cookie.startsWith('mooted_session=')) this.cookie = cookie.split(';')[0];
    const text = await response.text();
    assert.ok(response.ok, `${method} ${url} ${response.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
  }
  async join(name) {
    await this.req('POST', '/api/register', {email: name + '@example.test', username: name, displayName: name, password: 'test-' + crypto.randomUUID(), birthday: '1990-01-01'});
    this.id = (await this.req('GET', '/api/me')).user.id; this.name = name;
    this.socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, {headers: {Cookie: this.cookie, Origin: origin}});
    this.socket.on('message', data => this.events.push(JSON.parse(data)));
    await new Promise((resolve, reject) => { this.socket.once('open', resolve); this.socket.once('error', reject); });
    return this;
  }
  async lastProfile(id, action) {
    this.events.length = 0; await action();
    for (let i = 0; i < 40; i++) { const event = this.events.findLast(item => item.type === 'profile-updated' && item.userId === id && item.user); if (event) return event.user; await sleep(50); }
    throw Error('No profile update arrived.');
  }
}
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin + '/api/health')).ok) break; } catch {} await sleep(150); }
  const [owner, friend, stranger] = [await new Client().join('owner'), await new Client().join('friend'), await new Client().join('stranger')];
  db = new Database(path.join(dataDir, 'mooted.db'));
  const form = new FormData(); form.append('name', 'Test server');
  const community = (await owner.req('POST', '/api/communities', form)).community.id;
  const invite = (await owner.req('POST', `/api/communities/${community}/invite`, {expiresDays: 0})).code;
  for (const person of [friend, stranger]) await person.req('POST', '/api/communities/join', {invite});
  await friend.req('POST', '/api/friends/request', {username: 'owner'});
  await owner.req('POST', '/api/friends/request', {username: 'friend'});
  await owner.req('PATCH', '/api/settings', {aboutMe: 'secret bio', profileTimeEnabled: true, profileTimeZone: 'Asia/Tokyo'});
  db.prepare('INSERT INTO github_connections(user_id,github_id,login) VALUES(?,?,?)').run(owner.id, '1', 'octo');
  const conversation = Number(db.prepare("INSERT INTO direct_conversations(name) VALUES('')").run().lastInsertRowid);
  for (const person of [owner, stranger]) db.prepare("INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,'accepted')").run(conversation, person.id);

  const same = item => item.id === owner.id;
  const views = async viewer => ({
    profile: (await viewer.req('GET', `/api/users/${owner.id}/profile`)).user,
    mention: (await viewer.req('GET', `/api/user-mentions/${owner.id}`)).user,
    member: (await viewer.req('GET', `/api/communities/${community}`)).members.find(same),
    dm: (await viewer.req('GET', '/api/dms')).conversations.flatMap(item => item.members).find(same),
    friend: (await viewer.req('GET', '/api/friends')).friends.find(same),
  });
  const open = (all, label) => { for (const [key, user] of Object.entries(all)) if (user) { assert.equal(user.settings.aboutMe, 'secret bio', `${label} ${key}`); assert.equal(user.profileLimited, false); assert.equal(user.localTimeOffset, 540); } assert.ok(all.profile.githubConnection?.length ?? all.profile.githubConnection, label + ' connections'); };
  const limited = (all, label) => { for (const [key, user] of Object.entries(all)) if (user) { assert.doesNotMatch(JSON.stringify(user), /secret bio|octo|Tokyo/, `${label} ${key}`); assert.equal(user.profileLimited, true, `${label} ${key}`); assert.equal(user.localTimeOffset, null); assert.ok(user.settings.profileTheme !== undefined && 'bannerUrl' in user); } assert.equal(all.profile.githubConnection, null); assert.equal(all.profile.websiteConnection, null); };

  open(await views(stranger), 'before');
  const [seenByStranger, seenByFriend] = await Promise.all([stranger.lastProfile(owner.id, () => sleep(100)), friend.lastProfile(owner.id, () => sleep(50)), sleep(300).then(() => owner.req('PATCH', '/api/settings', {profileVisibility: 'friends'}))]);
  assert.equal(seenByStranger.profileLimited, true); assert.doesNotMatch(JSON.stringify(seenByStranger), /secret bio/);
  assert.equal(seenByFriend.settings.aboutMe, 'secret bio'); assert.equal(seenByFriend.profileLimited, false);
  const strangerViews = await views(stranger); assert.ok(strangerViews.dm && strangerViews.member); limited(strangerViews, 'stranger');
  const friendViews = await views(friend); assert.ok(friendViews.friend); open(friendViews, 'friend');
  open(await views(owner), 'self');
  assert.equal((await owner.req('GET', '/api/me')).user.settings.aboutMe, 'secret bio');

  // Every later profile change keeps the details back too.
  const renamed = await stranger.lastProfile(owner.id, () => owner.req('PATCH', '/api/me', {customStatus: 'hello'}));
  assert.equal(renamed.customStatus, 'hello'); assert.doesNotMatch(JSON.stringify(renamed), /secret bio/);

  // Ending or starting a friendship refreshes what each side sees straight away.
  assert.equal((await friend.lastProfile(owner.id, () => friend.req('DELETE', `/api/friends/${owner.id}`))).profileLimited, true);
  limited(await views(friend), 'former friend');
  await friend.req('POST', '/api/friends/request', {username: 'owner'});
  limited(await views(friend), 'pending friend');
  assert.equal((await friend.lastProfile(owner.id, () => owner.req('POST', '/api/friends/request', {username: 'friend'}))).settings.aboutMe, 'secret bio');

  // Small communities: open to members of this one until it passes 200 people.
  assert.equal((await stranger.lastProfile(owner.id, () => owner.req('PATCH', '/api/settings', {profileVisibility: 'small-communities'}))).settings.aboutMe, 'secret bio');
  open(await views(stranger), 'small community');
  const base = db.prepare('SELECT * FROM users WHERE id=?').get(stranger.id), columns = Object.keys(base).filter(key => key !== 'id');
  const addUser = db.prepare(`INSERT INTO users(${columns.join(',')}) VALUES(${columns.map(() => '?').join(',')})`), addMember = db.prepare('INSERT INTO community_members(community_id,user_id) VALUES(?,?)');
  const fill = count => db.transaction(() => { for (let i = 0; i < count; i++) { const n = 'extra' + db.prepare('SELECT count(*) AS n FROM users').get().n; addMember.run(community, addUser.run(...columns.map(key => ({username: n, email: n + '@example.test', public_id: '9' + n.slice(5).padStart(12, '0')})[key] ?? base[key])).lastInsertRowid); } })();
  fill(200 - db.prepare('SELECT count(*) AS n FROM community_members WHERE community_id=?').get(community).n);
  open(await views(stranger), 'exactly 200');
  fill(1);
  limited(await views(stranger), '201 members');
  open(await views(friend), 'friend in a big community');
  assert.equal((await stranger.lastProfile(owner.id, () => owner.req('PATCH', '/api/me', {customStatus: 'big'}))).profileLimited, true);
  await owner.req('PATCH', '/api/settings', {profileVisibility: 'communities'});
  open(await views(stranger), 'all communities');
  // Someone who shares no community, only a conversation.
  db.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(community, stranger.id);
  assert.equal((await stranger.req('GET', `/api/users/${owner.id}/profile`)).user.profileLimited, true);
  // A stranger known only from a message they left behind: limited, and no word on whether they are online.
  db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=?').run(conversation);
  const look = () => fetch(`${origin}/api/users/${stranger.id}/profile`, {headers: {Cookie: owner.cookie}});
  db.prepare('DELETE FROM community_messages WHERE user_id=?').run(stranger.id); // The welcome message.
  assert.equal((await look()).status, 404, 'nothing links them');
  await stranger.req('PATCH', '/api/settings', {aboutMe: 'secret bio'});
  const channel = db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text'").get(community).id;
  db.prepare("INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,'hi')").run(channel, stranger.id);
  const left = (await (await look()).json()).user;
  assert.equal(left.profileLimited, true); assert.equal(left.stranger, true); assert.equal(left.online, false); assert.equal(left.settings.aboutMe, ''); assert.equal(left.githubConnection, null);
  assert.equal((await fetch(`${origin}/api/users/${owner.id}/profile`, {headers: {Cookie: stranger.cookie}})).status, 404, 'not the other way round');
  const bad = await fetch(origin + '/api/settings', {method: 'PATCH', headers: {Origin: origin, Cookie: owner.cookie, 'Content-Type': 'application/json'}, body: '{"profileVisibility":"nobody"}'});
  assert.equal(bad.status, 400);
  for (const person of [owner, friend, stranger]) person.socket.close();
  console.log('Limited profile checks passed.');
} finally {
  db?.close(); server.kill(); await sleep(400);
  fs.rmSync(dataDir, {recursive: true, force: true, maxRetries: 5});
}
