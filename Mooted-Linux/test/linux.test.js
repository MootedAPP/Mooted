'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {desktopEntry, execArg} = require('../src/desktop-entry');
const {createGameDetector, identify, isStreaming, runningPrograms} = require('../src/games');

test('desktop entries quote unusual paths', () => {
  assert.equal(execArg('/opt/Mooted/mooted'), '/opt/Mooted/mooted');
  assert.equal(execArg('%U'), '%U');
  assert.equal(execArg('/home/me/My Apps/50%.AppImage'), '"/home/me/My Apps/50%%.AppImage"');
  assert.equal(execArg('/home/$me/a"b'), '"/home/\\\\$me/a\\\\"b"');
  const entry = desktopEntry({executable: '/home/me/My Apps/Mooted.AppImage', args: ['--hidden'], autostart: true});
  assert.match(entry, /^Exec="\/home\/me\/My Apps\/Mooted\.AppImage" --hidden$/m);
  assert.match(entry, /^TryExec=\/home\/me\/My Apps\/Mooted\.AppImage$/m);
  assert.doesNotMatch(entry, /MimeType/);
  assert.match(desktopEntry({executable: '/a', args: ['%U']}), /^MimeType=x-scheme-handler\/mooted;$/m);
});

test('games are recognised', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mooted-steam-'));
  const other = path.join(root, 'other drive');
  try {
    fs.mkdirSync(path.join(root, 'steamapps')); fs.mkdirSync(path.join(other, 'steamapps'), {recursive: true});
    fs.writeFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders"\n{\n"1"\n{\n"path"\t\t"${other.replace(/\\/g, '\\\\')}"\n}\n}`);
    const manifest = (folder, id, name) => fs.writeFileSync(path.join(folder, 'steamapps', `appmanifest_${id}.acf`), `"AppState"\n{\n"appid" "${id}"\n"name" "${name}"\n"installdir" "x"\n}`);
    manifest(other, 730, 'Counter-Strike 2'); manifest(root, 1493710, 'Proton Experimental');
    const steam = id => identify(['/home/me/.local/share/Steam/ubuntu12_32/reaper', 'SteamLaunch', 'AppId=' + id, '--', '/x'], {roots: [root]});
    assert.deepEqual(steam(730), {name: 'Counter-Strike 2', steamAppId: '730'});
    assert.equal(steam(1493710), null, 'Proton itself is not a game');
    assert.equal(steam(999), null);
  } finally { fs.rmSync(root, {recursive: true, force: true}); }
  assert.equal(identify(['Z:\\home\\me\\Games\\Heroic\\Hades\\Hades.exe'])?.name, 'Hades');
  assert.equal(identify(['C:\\Riot Games\\Overwatch\\Overwatch.exe'])?.name, 'Overwatch 2');
  assert.equal(identify(['/usr/lib/jvm/bin/java', '-Xmx2G', 'net.minecraft.client.main.Main'])?.name, 'Minecraft');
  assert.equal(identify(['/usr/bin/java', '-jar', 'server.jar']), null);
  assert.equal(identify(['/usr/games/supertuxkart'])?.name, 'SuperTuxKart');
  for (const other of [['/usr/bin/bash'], ['constructor'], ['vim', '/home/me/hades.exe.txt'], ['Z:\\home\\me\\Games\\Heroic\\Hades\\CrashReporter.exe'], ['/home/me/.local/share/Steam/steamapps/common/Proton 9.0/proton']]) assert.equal(identify(other), null, other.join(' '));
});

test('programs are read from /proc', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mooted-proc-'));
  try {
    for (const [pid, cmdline] of [['1', '/usr/bin/a\0--x\0'], ['2', ''], ['self', 'no\0']]) { fs.mkdirSync(path.join(root, pid)); fs.writeFileSync(path.join(root, pid, 'cmdline'), cmdline); }
    fs.mkdirSync(path.join(root, '3')); // exited: no cmdline
    assert.deepEqual(await runningPrograms(root), [['/usr/bin/a', '--x']]);
  } finally { fs.rmSync(root, {recursive: true, force: true}); }
});

test('streaming software is recognised', async () => {
  for (const program of ['obs', '/usr/bin/obs', '/app/bin/obs', 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe']) assert.ok(isStreaming([program]), program);
  for (const argv of [[], ['/usr/bin/bash', '/usr/bin/obs'], ['/usr/bin/obsidian'], ['/usr/bin/jobs']]) assert.ok(!isStreaming(argv), argv.join(' '));
  if (process.platform !== 'linux') return;
  const seen = [], detector = createGameDetector({onStreaming: value => seen.push(value), list: async () => [['/usr/bin/obs']]});
  detector.setEnabled(true);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(detector.streaming(), true);
  detector.setEnabled(false);
  assert.deepEqual(seen, [true, false]);
});
