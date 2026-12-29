// Opens a built Mooted, checks that it really works, takes a screenshot and quits it.
// Usage: node scripts/smoke.mjs <program> <screenshot.png>   (in CI under xvfb and a D-Bus session)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

const [program, screenshot] = process.argv.slice(2), PORT = 9377;
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mooted-home-'));
const env = {...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), XDG_DATA_HOME: path.join(home, '.local/share'), XDG_SESSION_TYPE: 'x11', MOOTED_DEBUG: '1'};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const app = spawn(program, [`--remote-debugging-port=${PORT}`], {env, detached: true});
let log = '', exited = null;
for (const stream of [app.stdout, app.stderr]) stream.on('data', data => { log += data; });
app.on('error', error => { exited = error.message; });
app.on('exit', (code, signal) => { exited ??= code ?? signal; });

async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let last = 0;
  const waiting = new Map();
  socket.onmessage = message => { const data = JSON.parse(message.data); waiting.get(data.id)?.(data); waiting.delete(data.id); };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++last;
    waiting.set(id, data => data.error ? reject(new Error(data.error.message)) : resolve(data.result));
    socket.send(JSON.stringify({id, method, params}));
  });
  const run = async expression => {
    const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  return {send, run, close: () => socket.close()};
}

let failed = false;
try {
  let pages = [];
  for (let i = 0; i < 60 && exited === null; i++) {
    await sleep(1000);
    try { pages = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter(page => page.type === 'page'); } catch {}
    if (pages.some(page => page.url.startsWith('https://mooted.app')) && pages.some(page => page.url.includes('titlebar.html'))) break;
  }
  assert.equal(exited, null, 'Mooted closed by itself');
  const web = pages.find(page => page.url.startsWith('https://mooted.app'));
  assert.ok(web, 'Mooted did not load its page: ' + JSON.stringify(pages.map(page => page.url)));
  assert.ok(pages.some(page => page.url.includes('titlebar.html')), 'the title bar is missing');
  const page = await connect(web.webSocketDebuggerUrl);
  await sleep(6000);
  const settings = await page.run('window.mootedDesktop.settings.get()');
  console.log(settings);
  assert.equal(settings.platform, 'linux');
  assert.equal(settings.packaged, true);
  assert.equal(settings.pushToTalkAvailable, true, 'push-to-talk in other apps should work on X11');
  assert.equal(settings.gameDetection, true);
  // Starts at login, and points at the file the user has (not an AppImage's temporary mount).
  const autostart = path.join(env.XDG_CONFIG_HOME, 'autostart/mooted.desktop');
  const real = fs.realpathSync(program);
  assert.equal(settings.launchAtLogin, true);
  const exec = /^Exec=(\S+) --hidden$/m.exec(fs.readFileSync(autostart, 'utf8'))?.[1];
  assert.equal(exec && fs.realpathSync(exec), real);
  await page.run('window.mootedDesktop.settings.set({launchAtLogin: false})');
  assert.equal(fs.existsSync(autostart), false, 'start at login turns off');
  if (program.endsWith('.AppImage')) assert.match(fs.readFileSync(path.join(env.XDG_DATA_HOME, 'applications/mooted.desktop'), 'utf8'), /^MimeType=x-scheme-handler\/mooted;$/m);
  assert.ok((await page.run('document.body.innerText')).trim().length > 20, 'the page is empty');
  if (screenshot) fs.writeFileSync(screenshot, Buffer.from((await page.send('Page.captureScreenshot', {format: 'png'})).data, 'base64'));
  page.close();
  // "mooted --quit" reaches the running app and closes it.
  spawn(program, ['--quit'], {env, stdio: 'ignore'});
  for (let i = 0; i < 20 && exited === null; i++) await sleep(500);
  assert.equal(exited, 0, 'Mooted did not quit cleanly');
  console.log('Smoke test passed:', path.basename(program));
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  if (failed) console.log('---- app output\n' + log.slice(-6000));
  if (exited === null) { try { process.kill(-app.pid, 'SIGKILL'); } catch {} }
  try { fs.rmSync(home, {recursive: true, force: true}); } catch {}
  process.exit(failed ? 1 : 0);
}
