'use strict';
// Runs after electron-builder (npm run dist). The two packages are built side by side, so either can end up first in the
// update feed; the AppImage must be, because "path" is what the website and staff dashboard read. Then checks that the
// feed really matches the files.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');
const {version} = require('../package.json');

const dist = path.join(__dirname, '..', 'dist'), feedFile = path.join(dist, 'latest-linux.yml');
const feed = yaml.load(fs.readFileSync(feedFile, 'utf8'), {schema: yaml.JSON_SCHEMA});
const names = [`Mooted-Linux-${version}.AppImage`, `Mooted-Linux-${version}.deb`];
const files = names.map(name => {
  const entry = feed.files.find(file => file.url === name);
  if (!entry) throw new Error(`latest-linux.yml does not list ${name}`);
  const data = fs.readFileSync(path.join(dist, name));
  if (crypto.createHash('sha512').update(data).digest('base64') !== entry.sha512) throw new Error(`${name} does not match latest-linux.yml`);
  return {...entry, size: data.length};
});
if (feed.version !== version || feed.files.length !== names.length) throw new Error('latest-linux.yml is not from this build');
fs.writeFileSync(feedFile, yaml.dump({...feed, files, path: files[0].url, sha512: files[0].sha512}, {lineWidth: -1}));
console.log(`Mooted ${version}: ${files.map(file => `${file.url} (${Math.round(file.size / 1e6)} MB)`).join(', ')}`);
