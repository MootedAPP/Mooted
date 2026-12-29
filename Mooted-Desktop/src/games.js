'use strict';
// Game detection for rich presence ("Playing X"). One hidden PowerShell process lists the programs that have a window
// every POLL_SECONDS; a program counts as a game when its .exe is in a known list or sits in a game library folder
// (Steam, Epic, Xbox, Riot, GOG, EA, Ubisoft). Steam names come from the library's appmanifest files, so
// "steamapps\common\Counter-Strike Global Offensive\...\cs2.exe" becomes "Counter-Strike 2".
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const POLL_SECONDS = 15;

// Popular games by executable name (lower case). Library folders cover most others.
const KNOWN_GAMES = {
  'valorant-win64-shipping.exe': 'VALORANT',
  'league of legends.exe': 'League of Legends',
  'fortniteclient-win64-shipping.exe': 'Fortnite',
  'minecraft.windows.exe': 'Minecraft',
  'robloxplayerbeta.exe': 'Roblox',
  'overwatch.exe': 'Overwatch 2',
  'r5apex.exe': 'Apex Legends',
  'r5apex_dx12.exe': 'Apex Legends',
  'cs2.exe': 'Counter-Strike 2',
  'dota2.exe': 'Dota 2',
  'rocketleague.exe': 'Rocket League',
  'gta5.exe': 'Grand Theft Auto V',
  'gta5_enhanced.exe': 'Grand Theft Auto V',
  'rdr2.exe': 'Red Dead Redemption 2',
  'eldenring.exe': 'ELDEN RING',
  'cod.exe': 'Call of Duty',
  'destiny2.exe': 'Destiny 2',
  'wow.exe': 'World of Warcraft',
  'hearthstone.exe': 'Hearthstone',
  'diablo iv.exe': 'Diablo IV',
  'genshinimpact.exe': 'Genshin Impact',
  'starrail.exe': 'Honkai: Star Rail',
  'zenlesszonezero.exe': 'Zenless Zone Zero',
  'rainbowsix.exe': "Tom Clancy's Rainbow Six Siege",
  'rainbowsix_vulkan.exe': "Tom Clancy's Rainbow Six Siege",
  'tslgame.exe': 'PUBG: BATTLEGROUNDS',
  'fallguys_client_game.exe': 'Fall Guys',
  'among us.exe': 'Among Us',
  'terraria.exe': 'Terraria',
  'stardew valley.exe': 'Stardew Valley',
  'osu!.exe': 'osu!',
  'witcher3.exe': 'The Witcher 3: Wild Hunt',
  'cyberpunk2077.exe': 'Cyberpunk 2077',
  'bg3.exe': "Baldur's Gate 3",
  'bg3_dx11.exe': "Baldur's Gate 3",
  'helldivers2.exe': 'HELLDIVERS 2',
  'palworld-win64-shipping.exe': 'Palworld',
  'marvel-win64-shipping.exe': 'Marvel Rivals',
  'escapefromtarkov.exe': 'Escape from Tarkov',
  'rustclient.exe': 'Rust',
  'valheim.exe': 'Valheim',
  'lethal company.exe': 'Lethal Company',
  'phasmophobia.exe': 'Phasmophobia',
  'sotgame.exe': 'Sea of Thieves',
  'forzahorizon5.exe': 'Forza Horizon 5',
  'eurotrucks2.exe': 'Euro Truck Simulator 2',
  'factorio.exe': 'Factorio',
  'factorygame-win64-shipping.exe': 'Satisfactory',
  'warframe.x64.exe': 'Warframe',
  'pathofexile_x64.exe': 'Path of Exile',
  'pathofexilesteam.exe': 'Path of Exile',
  'starfield.exe': 'Starfield',
  'hogwartslegacy.exe': 'Hogwarts Legacy',
  'mcc-win64-shipping.exe': 'Halo: The Master Chief Collection',
  'haloinfinite.exe': 'Halo Infinite',
  'deadbydaylight-win64-shipping.exe': 'Dead by Daylight',
  'sonsoftheforest.exe': 'Sons Of The Forest',
  'deadlock.exe': 'Deadlock',
  'thefinals.exe': 'THE FINALS',
  'discovery.exe': 'THE FINALS',
  'repo.exe': 'R.E.P.O.',
  'geometrydash.exe': 'Geometry Dash',
  'brawlhalla.exe': 'Brawlhalla',
  'smite2.exe': 'SMITE 2',
  'leagueoflegends.exe': 'League of Legends',
};

// Library folders: the folder right after these segments is the game's install folder.
// Streaming software: while one is open the page can turn on its streamer mode.
const STREAMING_EXE = /^(?:obs|obs32|obs64|streamlabs obs|streamlabs desktop|xsplit\.core|xsplit\.broadcaster|twitchstudio|prism ?live ?studio)\.exe$/i;
const LIBRARY_PATTERNS = [
  /\\steamapps\\common\\([^\\]+)\\/i,
  /\\epic games\\([^\\]+)\\/i,
  /\\xboxgames\\([^\\]+)\\/i,
  /\\riot games\\([^\\]+)\\/i,
  /\\gog games\\([^\\]+)\\/i,
  /\\gog galaxy\\games\\([^\\]+)\\/i,
  /\\ea games\\([^\\]+)\\/i,
  /\\ubisoft game launcher\\games\\([^\\]+)\\/i,
];
// Helpers that live in game folders but aren't the game, and library folders that hold apps rather than games.
const NOT_A_GAME_EXE = /(crash|report|launcher|setup|install|redist|dxsetup|unins|helper|updater|anticheat|easyanticheat|beservice|bootstrap|overlay|config|settings|editor|server|benchmark|cefsubprocess|webhelper)/i;
const NOT_A_GAME_FOLDER = new Set(['steamworks shared', 'steamvr', 'wallpaper_engine', 'wallpaper engine', 'riot client', 'launcher', 'directx', 'obs studio', 'lossless scaling', 'soundpad', 'blender', 'aseprite', 'vtube studio', 'epic online services']);
const FOLDER_NAMES = {'valorant': 'VALORANT', 'league of legends': 'League of Legends'};

const steamApps = new Map(); // "<library>\steamapps" -> Map(installdir lower -> {name, appId})
function steamApp(file, folder) {
  const index = file.toLowerCase().indexOf('\\steamapps\\');
  if (index < 0) return null;
  const library = file.slice(0, index + '\\steamapps'.length);
  if (!steamApps.has(library)) {
    const apps = new Map();
    try {
      for (const entry of fs.readdirSync(library)) {
        if (!/^appmanifest_\d+\.acf$/i.test(entry)) continue;
        const text = fs.readFileSync(path.join(library, entry), 'utf8');
        const name = /"name"\s+"([^"]+)"/.exec(text)?.[1];
        const dir = /"installdir"\s+"([^"]+)"/.exec(text)?.[1];
        const appId = /"appid"\s+"(\d{1,10})"/i.exec(text)?.[1] || /^appmanifest_(\d{1,10})\.acf$/i.exec(entry)?.[1];
        if (name && dir) apps.set(dir.toLowerCase(), {name, appId: appId || null});
      }
    } catch {}
    steamApps.set(library, apps);
  }
  return steamApps.get(library).get(folder.toLowerCase()) || null;
}

// {name, steamAppId} for a game, or null. steamAppId (Steam games only) lets the server show the game's store art.
function identifyDetails(file) {
  const exe = path.win32.basename(file).toLowerCase();
  if (KNOWN_GAMES[exe]) return {name: KNOWN_GAMES[exe], steamAppId: steamApp(file, /\\steamapps\\common\\([^\\]+)\\/i.exec(file)?.[1] || '')?.appId || null};
  if (exe === 'javaw.exe' && /\\\.?minecraft/i.test(file)) return {name: 'Minecraft', steamAppId: null};
  if (NOT_A_GAME_EXE.test(exe)) return null;
  for (const pattern of LIBRARY_PATTERNS) {
    const folder = pattern.exec(file)?.[1];
    if (!folder || NOT_A_GAME_FOLDER.has(folder.toLowerCase())) continue;
    const steam = steamApp(file, folder);
    return {name: steam?.name || FOLDER_NAMES[folder.toLowerCase()] || folder, steamAppId: steam?.appId || null};
  }
  return null;
}
const identify = file => identifyDetails(file)?.name || null;

// With `front`, the window in front is checked every second too, for the game overlay: "FRONT:x,y,width,height|path",
// the inside of that window in real pixels. It is only written when it changes.
const FRONT_TYPE = `Add-Type -Namespace Mooted -Name Win -MemberDefinition '
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
[DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out R r);
[DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
[DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
public struct R { public int L, T, X, B; }
public struct P { public int X, Y; }'
`;
const FRONT_CHECK = `
  [void][Mooted.Win]::SetThreadDpiAwarenessContext([IntPtr](-4))
  $line = ''; $id = [uint32]0; $r = New-Object Mooted.Win+R; $p = New-Object Mooted.Win+P
  $h = [Mooted.Win]::GetForegroundWindow()
  if ($h -ne [IntPtr]::Zero) {
    [void][Mooted.Win]::GetWindowThreadProcessId($h, [ref]$id)
    if ($id -ne $lastId) { $lastId = $id; $file = (Get-Process -Id $id).Path }
    if ($file -and [Mooted.Win]::GetClientRect($h, [ref]$r) -and [Mooted.Win]::ClientToScreen($h, [ref]$p)) { $line = "$($p.X),$($p.Y),$($r.X),$($r.B)|$file" }
  }
  if ($line -ne $last) { $last = $line; [Console]::Out.WriteLine('FRONT:' + $line); [Console]::Out.Flush() }`;
const script = front => `$ErrorActionPreference='SilentlyContinue'
${front ? FRONT_TYPE : ''}$n = 0; $last = 'none'; $lastId = 0; $file = ''
while ($true) {
  if ($n % ${front ? POLL_SECONDS : 1} -eq 0) {
    $paths = Get-Process | Where-Object { ($_.MainWindowHandle -ne 0 -or $_.Name -match '^(obs|obs32|obs64|streamlabs|xsplit|twitchstudio|prism)') -and $_.Path } | ForEach-Object { $_.Path } | Sort-Object -Unique
    [Console]::Out.WriteLine('MOOTED:' + ($paths -join '|'))
    [Console]::Out.Flush()
  }${front ? FRONT_CHECK : ''}
  $n++
  Start-Sleep -Seconds ${front ? 1 : POLL_SECONDS}
}`;
function parseFront(line) {
  const match = /^FRONT:(-?\d+),(-?\d+),(\d+),(\d+)\|(.+)$/.exec(line);
  if (!match) return null;
  const [x, y, width, height] = match.slice(1, 5).map(Number);
  // A game's splash screen or a minimised window has no room for an overlay.
  return width >= 400 && height >= 300 ? {file: match[5], rect: {x, y, width, height}} : null;
}

// onChange({name, startedAt, file, steamAppId} | null). isIgnored(name) lets the user hide a program that isn't a game.
function createGameDetector({onChange = () => {}, onFront = () => {}, onStreaming = () => {}, isIgnored = () => false, debug = () => {}} = {}) {
  let front = null, wantFront = false, streaming = false;
  let child = null, current = null, enabled = false, lastPaths = [], buffer = '';
  const available = process.platform === 'win32';

  function evaluate() {
    const open = lastPaths.some(file => STREAMING_EXE.test(path.win32.basename(file)));
    if (open !== streaming) { streaming = open; onStreaming(streaming); }
    const running = new Map();
    for (const file of lastPaths) {
      const game = identifyDetails(file);
      if (game && !isIgnored(game.name) && !running.has(game.name)) running.set(game.name, {...game, file});
    }
    // Keep the game that was already shown while it is still running; otherwise take the first one found.
    let next = current && running.has(current.name) ? current : null;
    if (!next && running.size) { const [first] = running.values(); next = {...first, startedAt: Date.now()}; }
    if (next?.name === current?.name) return;
    current = next;
    debug('game', current?.name || 'none');
    onChange(current);
  }

  // The game in front, for the overlay: {name, rect} or null.
  function setFront(next) {
    const details = next ? identifyDetails(next.file) : null;
    front = next;
    onFront(details && !isIgnored(details.name) ? {name: details.name, rect: next.rect} : null);
  }

  function start() {
    if (child || !available) return;
    try {
      // -EncodedCommand (UTF-16LE, base64): a multi-line script piped to "-Command -" is not run as one block.
      const encoded = Buffer.from(script(wantFront), 'utf16le').toString('base64');
      child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {windowsHide: true, stdio: ['ignore', 'pipe', 'ignore']});
    } catch (error) {
      console.error('Game detection unavailable:', error.message);
      child = null;
      return;
    }
    const own = child;
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      if (child !== own) return; // replaced by another one
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line.startsWith('FRONT:')) { setFront(parseFront(line)); continue; }
        if (!line.startsWith('MOOTED:')) continue;
        lastPaths = line.slice(7).split('|').filter(Boolean);
        evaluate();
      }
      if (buffer.length > 1e6) buffer = '';
    });
    child.on('error', () => {});
    child.on('exit', () => {
      if (child !== own) return;
      child = null;
      if (front) setFront(null);
      // Restart after an unexpected exit (not after stop()).
      if (enabled) setTimeout(() => { if (enabled) start(); }, 30000).unref?.();
    });
  }

  function stop() {
    const running = child;
    child = null;
    try { running?.kill(); } catch {}
    lastPaths = [];
    buffer = '';
    if (front) setFront(null);
    if (streaming) { streaming = false; onStreaming(false); }
    if (current) { current = null; onChange(null); }
  }

  return {
    available,
    current: () => current,
    streaming: () => streaming,
    // watchFront also follows which window is in front.
    setEnabled(value, {watchFront = false} = {}) {
      enabled = Boolean(value);
      if (!enabled) { stop(); return; }
      if (child && wantFront !== watchFront) { const old = child; child = null; buffer = ''; try { old.kill(); } catch {} if (front) setFront(null); }
      wantFront = watchFront;
      start();
    },
    // Re-check now (for example after the user hid a program).
    refresh() { if (enabled) { evaluate(); if (front) setFront(front); } },
    stop() { enabled = false; stop(); },
  };
}

module.exports = {parseFront, createGameDetector, identify, identifyDetails};
