// "Streaming on Twitch" and streamer mode, against a stand-in for Twitch: connecting, who sees a stream, the preview
// picture, turning sharing off, and when streamer mode is on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import Database from 'better-sqlite3';

process.env.TWITCH_CLIENT_ID = 'test-id'; process.env.TWITCH_CLIENT_SECRET = 'test-secret';
const {registerTwitchConnections} = await import('../src/twitch-connections-api.js');
const db = new Database(':memory:');
db.pragma('foreign_keys = ON');
db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY, deleted_at TEXT); INSERT INTO users(id) VALUES(1),(2),(3)");
const online = new Set([1, 2, 3]), hidden = new Set(), sent = [], calls = [];
let live = [], down = false;
const answer = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {'content-type': 'application/json'}});
async function request(url, options = {}) {
  const {hostname, pathname, searchParams} = new URL(url), body = options.body;
  calls.push(hostname + pathname);
  if (down) throw Error('offline');
  if (pathname === '/oauth2/token') return body.get('grant_type') === 'client_credentials' ? answer({access_token: 'app', expires_in: 5000}) : body.get('code') === 'bad' ? answer({}, 400) : answer({access_token: 'user-' + body.get('code')});
  if (pathname === '/oauth2/revoke') return answer({});
  if (pathname === '/helix/users') return answer({data: [{id: options.headers.Authorization.split('-').pop(), login: 'Star_Cat', display_name: 'Star_Cat'}]});
  if (pathname === '/helix/streams') { assert.equal(options.headers.Authorization, 'Bearer app'); return answer({data: live.filter(row => searchParams.getAll('user_id').includes(row.user_id))}); }
  if (hostname === 'static-cdn.jtvnw.net') return new Response(Buffer.from('jpeg'), {headers: {'content-type': 'image/jpeg'}});
  throw Error('unexpected ' + url);
}
const app = express();
app.use(express.json());
const twitch = registerTwitchConnections({
  app, db, request, siteOrigin: 'http://localhost:5173', sessionKey: req => 's' + req.get('x-user'),
  requireUser: (req, res, next) => { req.user = {id: Number(req.get('x-user'))}; next(); },
  audience: id => id === 3 ? [3] : [1, 2], isOnline: id => online.has(id), isInvisible: id => hidden.has(id),
  notifyUsers: (ids, payload) => sent.push([ids, payload.stream]),
});
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const go = async (user, method, path, body) => {
  const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {method, redirect: 'manual', headers: {'x-user': user, 'content-type': 'application/json'}, body: body && JSON.stringify(body)});
  return {status: response.status, to: response.headers.get('location'), json: await response.json().catch(() => null)};
};
const route = '/api/connections/twitch';
const begin = async user => new URL((await go(user, 'POST', route + '/start', {})).json.url);
const finish = async (user, code, state) => (await go(user, 'GET', `${route}/callback?state=${state}&code=${code}`)).to.split('=').pop();
const settle = () => new Promise(resolve => setTimeout(resolve, 30));
const stream = {id: '900', user_id: '77', user_login: 'star_cat', user_name: 'Star_Cat', type: 'live', title: 'Tokens!\u202e  Go  any amount', game_name: 'Fortnite', started_at: '2026-12-26T10:00:00Z', is_mature: false};
try {
  const url = await begin(1);
  assert.equal(url.origin + url.pathname, 'https://id.twitch.tv/oauth2/authorize');
  assert.deepEqual([url.searchParams.get('scope'), url.searchParams.get('redirect_uri'), url.searchParams.get('client_id')], ['', 'http://localhost:5173/api/connections/twitch/callback', 'test-id']);
  assert.equal(await finish(1, '77', 'wrong'), 'twitch-expired');
  assert.equal(await finish(2, '77', url.searchParams.get('state')), 'twitch-expired', 'only for the person who started it');
  assert.equal(await finish(1, '77', url.searchParams.get('state')), 'twitch-linked');
  assert.ok(calls.includes('id.twitch.tv/oauth2/revoke'), 'the sign-in is not kept');
  assert.equal(await finish(1, '77', url.searchParams.get('state')), 'twitch-expired', 'works once');
  assert.equal(await finish(2, '77', (await begin(2)).searchParams.get('state')), 'twitch-in-use');
  assert.equal(await finish(2, 'bad', (await begin(2)).searchParams.get('state')), 'twitch-failed');
  assert.deepEqual(twitch.profile(1), {login: 'star_cat', name: 'Star_Cat'});
  await settle(); assert.equal(twitch.streamFor(1), null);

  live = [stream]; await twitch.tick();
  const shown = twitch.streamFor(1);
  assert.deepEqual([shown.title, shown.game, shown.url], ['Tokens! Go any amount', 'Fortnite', 'https://www.twitch.tv/star_cat']);
  assert.deepEqual(sent.map(([ids]) => ids), [[1], [2]]); sent.length = 0;
  await twitch.tick(); assert.equal(sent.length, 0, 'says nothing while nothing changes');
  assert.equal((await go(2, 'GET', shown.art)).status, 200);
  assert.equal((await go(3, 'GET', shown.art)).status, 404, 'strangers get no picture');
  assert.equal((await go(2, 'GET', '/api/stream-art/2.jpg')).status, 404);

  hidden.add(1); assert.equal(twitch.streamFor(1), null, 'invisible'); assert.ok(twitch.streamFor(1, true)); hidden.clear();
  assert.equal((await go(1, 'PATCH', route, {shareLive: 'no'})).status, 400);
  await go(1, 'PATCH', route, {shareLive: false});
  assert.equal(twitch.streamFor(1), null); assert.equal(twitch.streamFor(1, true).shared, false);
  assert.deepEqual(sent.at(-1), [[2], null], 'others stop seeing it');
  await go(1, 'PATCH', route, {shareLive: true, visible: false}); assert.equal(twitch.profile(1), null); assert.ok(twitch.streamFor(1));

  live = [{...stream, is_mature: true}]; await twitch.tick(); assert.equal(twitch.streamFor(1).art, null, 'no picture of a mature stream');
  down = true; await twitch.tick(); assert.ok(twitch.streamFor(1), 'a short Twitch outage changes nothing'); down = false;
  online.delete(1); await twitch.tick(); assert.equal(twitch.streamFor(1), null, 'offline in Mooted'); online.add(1);
  await twitch.tick(); assert.ok(twitch.streamFor(1));
  await go(1, 'DELETE', route); assert.equal(twitch.streamFor(1), null); assert.equal((await go(1, 'GET', route)).json.connection, null);
} finally { server.close(); }

// Streamer mode. The rest of the file needs React and a page, so only its deciding function is taken from it.
const source = fs.readFileSync(new URL('../src/streamer-mode.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const start = source.indexOf('export function readStreamerMode'), read = Function(source.slice(start, source.indexOf('\n}\n', start) + 2).replace('export function', 'return function'))();
// The Windows app can report streaming software before anybody is signed in or loaded. That used to crash the app.
for (const nobody of [undefined, null]) assert.equal(read(nobody, {software: true, live: true}).on, false);
assert.equal(read({}).on, false); assert.equal(read(undefined).on, false);
assert.deepEqual(read({streamingPrivacy: true}), {on: true, why: 'manual', hideDetails: true, hideInvites: true, muteSounds: true, quiet: true});
assert.equal(read({}, {live: true}).why, 'live'); assert.equal(read({}, {software: true}).why, 'software');
assert.equal(read({}, {live: true, dismissed: true}).on, false, 'turned off for this stream');
assert.equal(read({streamingAuto: false}, {live: true}).on, false);
assert.deepEqual([read({streamingPrivacy: true, streamingMuteSounds: false}).muteSounds, read({streamingPrivacy: true, streamingQuiet: false}).quiet], [false, false]);
console.log('Streaming: Twitch connection, live status, privacy and streamer mode passed');
process.exit(0);
