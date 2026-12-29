'use strict';
// Game detection for rich presence ("Playing X"). Every POLL_SECONDS this reads the command lines of the user's own
// programs from /proc. Steam starts every game through "reaper SteamLaunch AppId=<id> -- ...", which names the game
// exactly (native or Proton); its title comes from the library's appmanifest file. Games from other launchers are
// recognised by a Windows .exe running in Wine, by their install folder, or by their own program name.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const POLL_SECONDS = 15;

// Popular games by Windows executable name (lower case), run through Wine or Proton.
const KNOWN_EXES = {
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
// Native Linux games by program name (lower case).
const KNOWN_PROGRAMS = {
  'osu!': 'osu!',
  'factorio': 'Factorio',
  'supertuxkart': 'SuperTuxKart',
  '0ad': '0 A.D.',
  'pyrogenesis': '0 A.D.',
  'xonotic-glx': 'Xonotic',
  'xonotic-sdl': 'Xonotic',
  'luanti': 'Luanti',
  'minetest': 'Luanti',
  'openttd': 'OpenTTD',
  'wesnoth': 'The Battle for Wesnoth',
  'dwarfort': 'Dwarf Fortress',
  'mindustry': 'Mindustry',
  'veloren-voxygen': 'Veloren',
  'openra': 'OpenRA',
  'sober': 'Roblox',
};
// Library folders of other launchers: the next folder is the game's install folder.
const LIBRARY_PATTERNS = [
  /\/steamapps\/common\/([^/]+)\//i,
  /\/games\/heroic\/([^/]+)\//i,
  /\/gog games\/([^/]+)\//i,
  /\/epic games\/([^/]+)\//i,
  /\/riot games\/([^/]+)\//i,
  /\/ea games\/([^/]+)\//i,
  /\/ubisoft game launcher\/games\/([^/]+)\//i,
];
const NOT_A_GAME_PROGRAM = /(crash|report|launcher|setup|install|redist|dxsetup|unins|helper|updater|anticheat|beservice|bootstrap|overlay|config|settings|editor|server|benchmark|cefsubprocess|webhelper|pressure-vessel|steam-runtime|gameoverlayui)/i;
// Steam "apps" that are tools, and library folders that hold apps rather than games.
const NOT_A_GAME_NAME = /^(proton\b|steam linux runtime|steamworks|steamvr$|steamworks shared$|wallpaper[_ ]engine$|heroic$|prefixes$|riot client$|launcher$|directx|obs studio$|blender$|aseprite$|krita$|vtube studio$|soundpad$|epic online services$)/i;
const FOLDER_NAMES = {'valorant': 'VALORANT', 'league of legends': 'League of Legends'};

// Streaming software: while one is open the page can turn on its streamer mode.
const STREAMING_PROGRAM = /^(?:obs|obs-studio|obs32\.exe|obs64\.exe|streamlabs(?: obs| desktop)?(?:\.exe)?|xsplit\.core\.exe|xsplit\.broadcaster\.exe)$/i;
const isStreaming = argv => STREAMING_PROGRAM.test(path.posix.basename((argv[0] || '').replace(/\\/g, '/')));

const steamRoots = () => {
  const home = os.homedir();
  return [
    path.join(process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'Steam'),
    path.join(home, '.steam/steam'),
    path.join(home, '.var/app/com.valvesoftware.Steam/.local/share/Steam'),
    path.join(home, 'snap/steam/common/.local/share/Steam'),
  ];
};
// Every "steamapps" folder, including libraries on other drives.
function steamLibraries(roots = steamRoots()) {
  const libraries = new Set();
  for (const root of roots) {
    const main = path.join(root, 'steamapps');
    libraries.add(main);
    try {
      const vdf = fs.readFileSync(path.join(main, 'libraryfolders.vdf'), 'utf8');
      for (const [, folder] of vdf.matchAll(/"path"\s+"([^"]+)"/g)) libraries.add(path.join(folder.replace(/\\\\/g, '\\'), 'steamapps'));
    } catch {}
  }
  return [...libraries];
}

const manifestNames = new Map(); // app id -> title
function steamAppName(appId, roots) {
  if (manifestNames.has(appId)) return manifestNames.get(appId);
  for (const library of steamLibraries(roots)) {
    try {
      const name = /"name"\s+"([^"]+)"/.exec(fs.readFileSync(path.join(library, `appmanifest_${appId}.acf`), 'utf8'))?.[1];
      if (name) { manifestNames.set(appId, name); return name; }
    } catch {}
  }
  return null; // not remembered: the game may still be installing
}

// {name, steamAppId} for a program's arguments, or null.
function identify(argv, {roots} = {}) {
  if (!argv.length) return null;
  const launch = argv.indexOf('SteamLaunch');
  if (launch > 0 && path.posix.basename(argv[0]) === 'reaper') {
    const appId = /^AppId=(\d{1,10})$/.exec(argv[launch + 1] || '')?.[1];
    const name = appId && appId !== '0' && steamAppName(appId, roots);
    return name && !NOT_A_GAME_NAME.test(name) ? {name, steamAppId: appId} : null;
  }
  // Wine shows Windows paths: "Z:\home\me\Games\Heroic\Hades\Hades.exe".
  const paths = argv.map(arg => arg.replace(/\\/g, '/').replace(/^[a-z]:/i, ''));
  const exe = paths.slice(0, 4).find(arg => /\.exe$/i.test(arg));
  const file = exe || paths[0];
  const program = path.posix.basename(file).toLowerCase();
  if (exe && KNOWN_EXES[program]) return {name: KNOWN_EXES[program], steamAppId: null};
  if (!exe && Object.prototype.hasOwnProperty.call(KNOWN_PROGRAMS, program)) return {name: KNOWN_PROGRAMS[program], steamAppId: null};
  if (/^java/.test(program) && argv.some(arg => /^net\.minecraft\.|^org\.prismlauncher\.EntryPoint$|^org\.multimc\.EntryPoint$|^-Dminecraft\./.test(arg))) return {name: 'Minecraft', steamAppId: null};
  if (NOT_A_GAME_PROGRAM.test(program)) return null;
  for (const pattern of LIBRARY_PATTERNS) {
    const folder = pattern.exec(file)?.[1];
    if (folder && !NOT_A_GAME_NAME.test(folder)) return {name: FOLDER_NAMES[folder.toLowerCase()] || folder, steamAppId: null};
  }
  return null;
}

// Arguments of every program that belongs to this user. Programs can exit while this runs; those are skipped.
async function runningPrograms(root = '/proc', uid = process.getuid?.()) {
  const pids = (await fs.promises.readdir(root)).filter(name => /^\d+$/.test(name));
  const programs = [];
  for (let i = 0; i < pids.length; i += 32) {
    programs.push(...await Promise.all(pids.slice(i, i + 32).map(async pid => {
      try {
        const folder = path.join(root, pid);
        if (uid !== undefined && (await fs.promises.stat(folder)).uid !== uid) return null;
        return (await fs.promises.readFile(path.join(folder, 'cmdline'), 'utf8')).split('\0').filter(Boolean);
      } catch { return null; }
    })));
  }
  return programs.filter(argv => argv?.length);
}

// onChange({name, startedAt, steamAppId} | null). isIgnored(name) lets the user hide a program that isn't a game.
function createGameDetector({onChange = () => {}, onStreaming = () => {}, isIgnored = () => false, debug = () => {}, list = runningPrograms} = {}) {
  const available = process.platform === 'linux';
  let current = null, enabled = false, timer = null, programs = [], streaming = false;

  function setStreaming(value) {
    if (value === streaming) return;
    streaming = value;
    onStreaming(streaming);
  }

  function evaluate() {
    setStreaming(programs.some(isStreaming));
    const running = new Map();
    for (const argv of programs) {
      const game = identify(argv);
      // A Steam launch line knows the store id; prefer it over the same game found another way.
      if (game && !isIgnored(game.name) && (!running.has(game.name) || game.steamAppId)) running.set(game.name, game);
    }
    // Keep the game that was already shown while it is still running; otherwise prefer one started by Steam.
    let next = current && running.has(current.name) ? current : null;
    if (!next && running.size) next = {...([...running.values()].find(game => game.steamAppId) || [...running.values()][0]), startedAt: Date.now()};
    if (next?.name === current?.name) return;
    current = next;
    debug('game', current?.name || 'none');
    onChange(current);
  }

  async function poll() {
    clearTimeout(timer);
    try { programs = await list(); } catch (error) { debug('game detection', error.message); programs = []; }
    if (!enabled) return;
    evaluate();
    timer = setTimeout(poll, POLL_SECONDS * 1000);
    timer.unref?.();
  }

  function setEnabled(value) {
    if (Boolean(value) === enabled) return;
    enabled = Boolean(value) && available;
    clearTimeout(timer);
    if (enabled) { void poll(); return; }
    programs = [];
    setStreaming(false);
    if (current) { current = null; onChange(null); }
  }

  return {
    available,
    current: () => current,
    streaming: () => streaming,
    setEnabled,
    // Re-check now (for example after the user hid a program).
    refresh() { if (enabled) evaluate(); },
    stop() { enabled = false; clearTimeout(timer); current = null; },
  };
}

module.exports = {createGameDetector, identify, isStreaming, runningPrograms, steamLibraries};
