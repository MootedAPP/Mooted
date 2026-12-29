// Profile widgets: what is stored, who sees it, and GitHub numbers that need the owner's permission.
import assert from 'node:assert/strict';
import express from 'express';
import Database from 'better-sqlite3';
process.env.GITHUB_CONNECTION_CLIENT_ID = 'id';
process.env.GITHUB_CONNECTION_CLIENT_SECRET = 'secret';
process.env.IGDB_CLIENT_ID = 'igdb';
process.env.IGDB_CLIENT_SECRET = 'igdb-secret';
const {registerIgdb} = await import('../src/igdb-api.js');
const {registerGitHubConnections} = await import('../src/github-connections-api.js');
const {registerProfileWidgets, cleanWidget, WIDGET_LIMIT} = await import('../src/profile-widgets-api.js');
const db = new Database(':memory:'); db.pragma('foreign_keys=ON');
db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY);INSERT INTO users VALUES(1),(2),(3);
  CREATE TABLE sessions(token_hash TEXT,user_id INTEGER,expires_at TEXT);INSERT INTO sessions VALUES('s1',1,'2999-01-01'),('s2',2,'2999-01-01'),('s3',3,'2999-01-01');`);
const app = express(); app.use(express.json());
const requireUser = (req, res, next) => { req.user = {id: Number(req.headers['x-user'])}; next(); };
const github = registerGitHubConnections({app, db, requireUser, sessionKey: req => 's' + req.user.id, siteOrigin: 'http://localhost'});
registerProfileWidgets({app, db, requireUser, upload: {single: () => (req, res, next) => next()}, purge() {}, mayView: (viewer, id) => viewer === 2 && id === 1, github, games: registerIgdb({app, requireUser, recentNames: id => id === 1 ? ['OneShot™', 'Notepad'] : []})});
const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
const origin = 'http://127.0.0.1:' + server.address().port, real = globalThis.fetch;
let igdbStatus = 200; const shelf = [{id: 21, name: 'OneShot: World Machine', cover: {image_id: 'co2'}}, {id: 20, name: 'OneShot', cover: {image_id: 'co1'}, first_release_date: 1481241600, platforms: [6, 48, 34, 130]}, {id: 22, name: 'OneShot DLC', game_type: 1}, {id: 23, name: 'OneShot Deluxe', version_parent: 20}, {id: 24, name: 'OneShot Adult', themes: [42]}, {id: 25, name: 'OneShot Fan', cover: {image_id: '../x'}}];
let scope = 'read:user', status = 200, calls = [];
const days = Array.from({length: 371}, (_, index) => ({date: new Date(Date.UTC(2026, 0, 4 + index)).toISOString().slice(0, 10), contributionCount: index % 5, contributionLevel: ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'][index % 5]}));
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith(origin)) return real(url, options);
  calls.push({url: String(url), method: options.method || 'GET', body: String(options.body || '')});
  const json = (body, code = 200) => new Response(JSON.stringify(body), {status: code});
  if (url === 'https://id.twitch.tv/oauth2/token') return json({access_token: 'app-token', expires_in: 5000000});
  if (url === 'https://api.igdb.com/v4/popularity_primitives') return json([{game_id: 21}, {game_id: 24}, {game_id: 20}]);
  if (url === 'https://api.igdb.com/v4/games') { if (igdbStatus !== 200) { const code = igdbStatus; igdbStatus = 200; return json({}, code); } return json(calls.at(-1).body.startsWith('search') ? shelf : shelf.filter(game => calls.at(-1).body.includes(String(game.id)))); }
  if (url.startsWith('https://images.igdb.com/')) return new Response('jpeg', {headers: {'content-type': 'image/jpeg'}});
  if (url.endsWith('/access_token')) return json({access_token: 'gho_secret', scope});
  if (url.endsWith('/graphql')) return json({data: {viewer: {databaseId: 10, contributionsCollection: {contributionCalendar: {totalContributions: 742, weeks: [{contributionDays: days}]}}}}}, status);
  return json({id: 10, login: 'octo', created_at: '2011-01-25T18:44:36Z', public_repos: 8, followers: 3, owned_private_repos: 5}, status);
};
const call = async (user, method, path, body) => { const response = await real(origin + path, {method, redirect: 'manual', headers: {'x-user': String(user), 'Content-Type': 'application/json'}, body: body && JSON.stringify(body)}); return {status: response.status, location: response.headers.get('location'), body: await response.json().catch(() => null)}; };
const connect = async stats => { const url = new URL((await call(1, 'POST', '/api/connections/github/start', {stats})).body.url); return {asked: url.searchParams.get('scope'), result: (await call(1, 'GET', `/api/connections/github/callback?code=x&state=${url.searchParams.get('state')}`)).location.split('=').pop()}; };
const put = widgets => call(1, 'PUT', '/api/me/widgets', {widgets}), seen = async user => (await call(user, 'GET', '/api/users/1/widgets')).body;
try {
  // Only known fields are kept, and unsafe links are refused.
  const custom = cleanWidget({type: 'custom', title: ' Hi\u202e ', text: 'a\n\n\n\nb', rows: [{label: 'GPU', value: '4070', x: 1}, {label: '', value: 'z'}], links: [{label: '', url: 'https://example.com/a'}], evil: 1});
  assert.deepEqual({...custom, id: 0}, {id: 0, type: 'custom', title: 'Hi', text: 'a\n\nb', rows: [{label: 'GPU', value: '4070'}], links: [{label: 'example.com', url: 'https://example.com/a'}]});
  assert.equal(cleanWidget({type: 'custom', image: 'new'}).title, '', 'a custom widget can be just a picture');
  for (const url of ['javascript:alert(1)', 'http://example.com', 'https://a:b@example.com', 'nope']) assert.equal((await put([{type: 'custom', title: 'x', links: [{label: 'x', url}]}])).status, 400, url);
  for (const bad of [{type: 'other'}, {type: 'custom', title: 'x'}, {type: 'custom'}, {type: 'countdown', date: '2027-01-01'}, {type: 'countdown', title: 'x', date: '2026-02-31'}, {type: 'github', githubId: '10'}, null]) assert.equal((await put([bad])).status, 400, JSON.stringify(bad));
  assert.equal((await put(Array(WIDGET_LIMIT + 1).fill({type: 'games'}))).status, 400); assert.equal((await put('x')).status, 400);
  assert.equal((await put([{type: 'countdown', title: 'New Year', date: '2027-01-01', colour: 'red;x'}])).body.widgets[0].colour, undefined);
  assert.equal((await seen(2)).widgets.length, 1); assert.deepEqual(await seen(3), {widgets: []}, 'people who cannot see the profile see no widgets'); assert.equal((await seen(2)).github, undefined);

  // Games: search is tidied, names and covers come from IGDB, and a cancelled sign-in is renewed.
  const search = async q => (await call(1, 'GET', '/api/games/search?q=' + encodeURIComponent(q))).body.games;
  assert.deepEqual(await search('One-Shot"; fields *;'), await search('one shot fields'), 'only plain words are sent');
  assert.ok(!calls.some(item => item.body.includes('fields *'))); igdbStatus = 401;
  assert.deepEqual((await search('oneshot')).map(game => [game.id, game.cover, game.year]), [[20, 'co1', 2016], [21, 'co2', null], [25, null, null]]);
  await search('Pokémon'); assert.ok(calls.at(-1).body.startsWith('search "pokemon"'), 'accents do not split words');
  const asked = calls.length; await search('OneShot'); assert.equal(calls.length, asked, 'the same search is kept'); assert.deepEqual(await search('o'), []);
  const suggested = async user => (await call(user, 'GET', '/api/games/suggested')).body.games.map(game => game.id);
  assert.deepEqual(await suggested(1), [20, 21], 'games you played come first'); assert.deepEqual(await suggested(2), [21, 20]); assert.deepEqual((await search('oneshot'))[0].on, ['computer', 'phone', 'console']);
  const favourite = {type: 'favourite', games: [{id: 20, name: 'Fake name', cover: 'evil'}], note: 'its peak', level: 'casual', feeling: 'nope'};
  let shown = (await put([favourite, {type: 'gamelist', list: 'rotation', games: [{id: 20}, {id: 21}, {id: 20}]}])).body.widgets;
  assert.deepEqual({...shown[0], id: 0}, {id: 0, type: 'favourite', games: [{id: 20, name: 'OneShot', cover: 'co1'}], note: 'its peak', level: 'casual', feeling: ''}); assert.deepEqual([shown[1].list, shown[1].games.map(game => game.id)], ['rotation', [20, 21]]);
  assert.deepEqual((await seen(2)).widgets.length, 2); assert.equal((await seen(1)).games, true);
  for (const bad of [[], [{id: 'x'}], [{id: 20}, {id: 21}], [{id: 999}]]) assert.equal((await put([{...favourite, games: bad}])).status, 400, JSON.stringify(bad));
  assert.equal((await put([{type: 'gamelist', games: Array.from({length: 21}, (_, index) => ({id: index + 1}))}])).status, 400);
  // One of each kind, and one of each named list.
  const like = {type: 'gamelist', list: 'like', games: [{id: 20}]}, day = {type: 'countdown', title: 'x', date: '2027-01-01'};
  assert.equal((await put([like, like])).status, 400); assert.equal((await put([day, day])).status, 400); assert.equal((await put([{type: 'games'}, {type: 'games'}])).status, 400);
  let both = await put([like, {...like, list: 'want'}, day]); assert.equal(both.status, 200); both = both.body.widgets;
  assert.equal((await put([both[0], {...both[1], list: 'like'}])).status, 400, 'a list cannot be renamed into a double');
  assert.equal((await put([both[2], both[1], both[0]])).status, 200, 'moving is fine');
  const old = (id, title) => ({id, type: 'countdown', title, date: '2027-01-01'});
  db.prepare('UPDATE profile_widgets SET widgets_json=?').run(JSON.stringify([{id: 'aaaaaaaa', type: 'gamelist', list: 'like', games: [{id: 20, name: 'OneShot', cover: 'co1'}]}, {id: 'bbbbbbbb', type: 'gamelist', list: 'like', games: [{id: 20, name: 'OneShot', cover: 'co1'}, {id: 21, name: 'W', cover: null}]}, old('cccccccc', 'one'), old('dddddddd', 'two')]));
  const merged = (await seen(1)).widgets; assert.deepEqual(merged.map(item => item.id), ['aaaaaaaa', 'cccccccc', 'dddddddd']); assert.deepEqual(merged[0].games.map(game => game.id), [20, 21], 'doubled lists are joined');
  assert.equal((await put([merged[2], merged[1], merged[0]])).status, 200, 'old doubles can still be moved'); assert.equal((await put([...merged, day])).status, 400);
  assert.equal((await call(1, 'GET', '/api/game-covers/co1.jpg')).status, 200); assert.equal((await call(1, 'GET', '/api/game-covers/..%2fx.jpg')).status, 404);
  assert.ok(calls.filter(item => item.url.includes('igdb')).every(item => !item.url.includes('..')));

  // An ordinary connection asks for nothing extra and keeps no token.
  assert.deepEqual(await connect(false), {asked: '', result: 'linked'}); // GitHub may return an earlier permission
  const row = () => db.prepare('SELECT * FROM github_connections').get(); assert.equal(row().token_sealed, null);
  const widget = {type: 'github', githubId: '10', showPrivate: true, showContributions: true};
  assert.equal((await put([widget])).status, 200);
  assert.deepEqual((await seen(2)).widgets[0].data, {login: 'octo', repos: 8, followers: 3});
  // With permission: private count and contributions, and the token is not readable in the database.
  scope = ''; assert.equal((await connect(true)).result, 'failed', 'permission refused'); scope = 'repo'; assert.equal((await connect(false)).result, 'failed', 'more than asked for is refused');
  scope = 'read:user'; assert.deepEqual(await connect(true), {asked: 'read:user', result: 'stats'});
  assert.ok(row().token_sealed && !row().token_sealed.includes('gho_secret'));
  let data = (await seen(2)).widgets[0].data;
  assert.deepEqual([data.privateRepos, data.contributions, data.counts.length, data.levels.slice(0, 5), data.start], [5, 742, 371, '01234', '2026-01-04']);
  assert.ok(!JSON.stringify([await seen(1), await seen(2), github(1), github(1, true)]).includes('oken')); assert.equal((await seen(1)).github.accounts[0].detailed, true);
  const before = calls.length; await seen(2); assert.equal(calls.length, before, 'kept numbers are not asked for again');
  await put([{...widget, showPrivate: false, showContributions: false}]); data = (await seen(2)).widgets[0].data; assert.ok(!('privateRepos' in data) && !('contributions' in data), 'switched off means not sent');
  await put([widget]); await call(1, 'PATCH', '/api/connections/github/10', {visible: false}); assert.deepEqual((await seen(2)).widgets, [], 'a hidden account hides its widget'); assert.equal((await seen(1)).widgets[0].data, null);
  await call(1, 'PATCH', '/api/connections/github/10', {visible: true});
  // Taking access away, here or on GitHub.
  await call(2, 'DELETE', '/api/connections/github/10/stats'); assert.ok(row().token_sealed, 'only the owner can');
  await call(1, 'DELETE', '/api/connections/github/10/stats'); assert.equal(row().token_sealed, null); assert.equal(row().detail_json, null);
  assert.ok(calls.some(item => item.method === 'DELETE' && item.url === 'https://api.github.com/applications/id/token' && item.body.includes('gho_secret')), 'the token is cancelled at GitHub');
  await connect(true); status = 401; await seen(2); assert.equal(row().token_sealed, null, 'a cancelled token is forgotten'); assert.equal((await seen(2)).widgets[0].data.contributions, undefined);
  status = 200; await call(1, 'DELETE', '/api/connections/github/10'); assert.deepEqual((await seen(2)).widgets, []);
  db.prepare('DELETE FROM users WHERE id=1').run(); assert.equal(db.prepare('SELECT COUNT(*) n FROM profile_widgets').get().n, 0);
  console.log('Profile widgets passed.');
} finally { server.close(); server.closeAllConnections(); }
