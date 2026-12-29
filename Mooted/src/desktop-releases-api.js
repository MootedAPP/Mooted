// Staff dashboard › Desktop app: publish a Windows or Linux release without touching the host's file system.
// Files are uploaded in chunks (Cloudflare refuses request bodies over 100 MB; the installers are ~120 MB) into
// <release dir>/.staging (Linux: .staging-linux), which /desktop never serves (dotfiles are denied). Publishing checks
// the installers against the update feed (size and sha512), moves them into place and writes the feed last, so no
// installed app sees a version before its installer is there.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';

// main: the file installed apps update from. checked: every file the feed lists must be there and match it.
export const RELEASE_PLATFORMS = {
  windows: {
    feed: 'latest.yml', staging: '.staging', base: '/api/staff/desktop-releases',
    pattern: /^Mooted-Setup-(\d+\.\d+\.\d+)\.(exe|msi|exe\.blockmap)$/, main: 'exe', required: ['exe', 'exe.blockmap'], optional: ['msi'],
    name: (version, ext) => `Mooted-Setup-${version}.${ext}`, accepts: 'Mooted-Setup-<version>.exe, .exe.blockmap or .msi',
  },
  linux: {
    feed: 'latest-linux.yml', staging: '.staging-linux', base: '/api/staff/desktop-releases/linux',
    pattern: /^Mooted-Linux-(\d+\.\d+\.\d+)\.(AppImage|deb)$/, main: 'AppImage', required: ['AppImage', 'deb'], optional: [],
    name: (version, ext) => `Mooted-Linux-${version}.${ext}`, accepts: 'Mooted-Linux-<version>.AppImage or .deb',
  },
};
const MAX_FILE_BYTES = 512 * 1024 * 1024;
const MAX_FEED_BYTES = 64 * 1024;
const SHA512 = /^[A-Za-z0-9+/]{80,}={0,2}$/;

// {version, path, sha512, size, releaseDate, files: [{name, sha512, size}]} or null when it isn't a feed for this platform.
export function parseLatestYml(text, platform = 'windows') {
  const {pattern, main} = RELEASE_PLATFORMS[platform], source = String(text);
  const value = (from, name, indent = '') => (from.match(new RegExp(`^${indent}${name}:\\s*['"]?([^'"\\r\\n]+?)['"]?\\s*$`, 'm')) || [])[1] || '';
  const version = value(source, 'version'), file = value(source, 'path'), sha512 = value(source, 'sha512');
  const match = pattern.exec(file);
  if (!/^\d+\.\d+\.\d+$/.test(version) || match?.[1] !== version || match[2] !== main || !SHA512.test(sha512)) return null;
  const files = source.split(/^\s*- url:\s*/m).slice(1).map(entry => ({
    name: entry.split(/\r?\n/)[0].trim().replace(/^['"]|['"]$/g, ''), sha512: value(entry, 'sha512', '\\s+'), size: Number(value(entry, 'size', '\\s+')) || 0,
  }));
  if (files.some(item => pattern.exec(item.name)?.[1] !== version || !SHA512.test(item.sha512))) return null;
  if (!files.some(item => item.name === file)) files.unshift({name: file, sha512, size: 0});
  const own = files.find(item => item.name === file);
  if (own.sha512 !== sha512) return null;
  return {version, path: file, sha512, size: own.size, releaseDate: value(source, 'releaseDate') || null, files};
}

const compareVersions = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

const sha512Of = file => new Promise((resolve, reject) => {
  const hash = crypto.createHash('sha512');
  fs.createReadStream(file).on('error', reject).on('data', chunk => hash.update(chunk)).on('end', () => resolve(hash.digest('base64')));
});

export function registerDesktopReleases(options) {
  for (const platform of Object.keys(RELEASE_PLATFORMS)) registerPlatform({...options, platform});
}

function registerPlatform({app, requireUser, requireStaff, releaseDir, platform}) {
  const config = RELEASE_PLATFORMS[platform], {base, feed, pattern} = config;
  const staging = path.join(releaseDir, config.staging);
  const allowedName = name => name === feed || pattern.test(name);
  const stat = file => { try { return fs.statSync(file); } catch { return null; } };
  const readFeed = dir => { try { return parseLatestYml(fs.readFileSync(path.join(dir, feed), 'utf8'), platform); } catch { return null; } };
  const list = dir => { try { return fs.readdirSync(dir).filter(allowedName).map(name => { const info = fs.statSync(path.join(dir, name)); return {name, size: info.size, modified: info.mtime.toISOString()}; }).sort((a, b) => a.name.localeCompare(b.name)); } catch { return []; } };
  const state = () => ({current: readFeed(releaseDir), files: list(releaseDir), staged: list(staging), stagedRelease: readFeed(staging)});
  let publishing = false;

  app.get(base, requireUser, requireStaff, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(state());
  });

  // Starting a new upload clears whatever an earlier, unfinished one left behind.
  app.delete(base + '/staging', requireUser, requireStaff, (req, res) => {
    if (publishing) return res.status(409).json({error: 'A release is being published. Try again in a moment.'});
    fs.rmSync(staging, {recursive: true, force: true});
    res.json(state());
  });

  // PUT one chunk. ?offset= must equal the bytes already staged for that file (0 starts the file again), so a
  // repeated or out-of-order chunk can't corrupt it.
  app.put(base + '/staging/:name', requireUser, requireStaff, express.raw({type: 'application/octet-stream', limit: '16mb'}), (req, res) => {
    const name = String(req.params.name || '');
    if (!allowedName(name)) return res.status(400).json({error: `Only ${feed} and ${config.accepts} can be uploaded.`});
    if (publishing) return res.status(409).json({error: 'A release is being published. Try again in a moment.'});
    const offset = Number(req.query.offset);
    if (!Number.isSafeInteger(offset) || offset < 0) return res.status(400).json({error: 'Invalid offset.'});
    const chunk = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!chunk.length) return res.status(400).json({error: 'Send the file contents as application/octet-stream.'});
    const limit = name === feed ? MAX_FEED_BYTES : MAX_FILE_BYTES;
    if (offset + chunk.length > limit) return res.status(413).json({error: 'That file is too large.'});
    fs.mkdirSync(staging, {recursive: true});
    const file = path.join(staging, name);
    const current = stat(file)?.size || 0;
    if (offset !== 0 && offset !== current) return res.status(409).json({error: 'Upload out of step. Start the upload again.', size: current});
    if (offset === 0) fs.writeFileSync(file, chunk); else fs.appendFileSync(file, chunk);
    res.json({name, size: offset + chunk.length});
  });

  app.post(base + '/publish', requireUser, requireStaff, async (req, res) => {
    if (publishing) return res.status(409).json({error: 'A release is already being published.'});
    publishing = true;
    try {
      const release = readFeed(staging);
      if (!release) return res.status(400).json({error: `Upload the ${feed} from the same build (in its dist folder).`});
      const names = config.required.map(ext => config.name(release.version, ext));
      const missing = names.find(name => !stat(path.join(staging, name)));
      if (missing) return res.status(400).json({error: `Upload ${missing} as well; it belongs to version ${release.version}.`});
      for (const ext of config.required.filter(ext => !ext.endsWith('blockmap'))) {
        const name = config.name(release.version, ext), listed = release.files.find(item => item.name === name);
        if (!listed) return res.status(400).json({error: `${feed} does not list ${name}. Upload the files from one build.`});
        const size = stat(path.join(staging, name)).size;
        if (listed.size && size !== listed.size) return res.status(400).json({error: `${name} is ${size} bytes but ${feed} expects ${listed.size}. Upload the files from one build.`});
        if (await sha512Of(path.join(staging, name)) !== listed.sha512) return res.status(400).json({error: `${name} does not match ${feed} (checksum). Upload the files from one build.`});
      }
      const previous = readFeed(releaseDir);
      if (previous && compareVersions(release.version, previous.version) < 0) return res.status(400).json({error: `Version ${release.version} is older than the live ${previous.version}; installed apps would ignore it. Bump the version and build again.`});
      fs.mkdirSync(releaseDir, {recursive: true});
      for (const ext of [...config.required, ...config.optional]) {
        const name = config.name(release.version, ext);
        if (stat(path.join(staging, name))) fs.renameSync(path.join(staging, name), path.join(releaseDir, name));
      }
      fs.renameSync(path.join(staging, feed), path.join(releaseDir, feed));
      // Keep the new and the previous version (installed apps can then download only what changed).
      const keep = new Set([release.version, previous?.version].filter(Boolean));
      for (const name of fs.readdirSync(releaseDir)) {
        const match = pattern.exec(name);
        if (match && !keep.has(match[1])) fs.rmSync(path.join(releaseDir, name), {force: true});
      }
      fs.rmSync(staging, {recursive: true, force: true});
      res.json({...state(), published: release.version});
    } catch (error) {
      console.error('Desktop release publish failed:', error);
      res.status(500).json({error: 'Publishing failed. The live release was not changed.'});
    } finally {
      publishing = false;
    }
  });
}
