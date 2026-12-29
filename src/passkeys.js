// Passkeys (WebAuthn): one-time challenges, checking new passkeys and sign-ins, and the routes for both.
// A passkey sign-in always asks the device to verify the person (fingerprint, face or PIN), so it stands in for the
// password and the second factor together. Private keys never leave the device: only public keys are stored.
import crypto from 'node:crypto';
import net from 'node:net';
import {validRequestOrigin} from './production-security.js';

export const PASSKEY_LIMIT = 10;
const CHALLENGE_MS = 5 * 60_000, MAX_CHALLENGES = 50_000;
const ALGORITHMS = [-7, -8, -257]; // ES256, EdDSA, RS256
const sha256 = value => crypto.createHash('sha256').update(value).digest();
const same = (left, right) => left.length === right.length && crypto.timingSafeEqual(left, right);
const bytes = (value, max) => {
  if (typeof value !== 'string' || !value || value.length > max || !/^[\w-]+$/.test(value)) throw Error('Invalid field.');
  return Buffer.from(value, 'base64url');
};

// The part of CBOR that authenticators use. Returns [value, next offset]; anything unexpected throws.
export function readCbor(buffer, offset = 0, depth = 0) {
  if (depth > 6 || offset >= buffer.length) throw Error('Invalid CBOR.');
  const major = buffer[offset] >> 5, info = buffer[offset] & 31;
  let length = info, at = offset + 1;
  if (info === 24) length = buffer.readUInt8(at++);
  else if (info === 25) { length = buffer.readUInt16BE(at); at += 2; }
  else if (info === 26) { length = buffer.readUInt32BE(at); at += 4; }
  else if (info > 26) throw Error('Invalid CBOR.');
  if (major === 0) return [length, at];
  if (major === 1) return [-1 - length, at];
  if (major === 2 || major === 3) {
    if (at + length > buffer.length) throw Error('Invalid CBOR.');
    const part = buffer.subarray(at, at + length);
    return [major === 2 ? part : part.toString('utf8'), at + length];
  }
  if (major === 4 || major === 5) {
    if (length > 64) throw Error('Invalid CBOR.');
    const list = [], map = new Map();
    for (let index = 0; index < length; index++) {
      let key, value;
      if (major === 5) [key, at] = readCbor(buffer, at, depth + 1);
      [value, at] = readCbor(buffer, at, depth + 1);
      if (major === 5) map.set(key, value); else list.push(value);
    }
    return [major === 5 ? map : list, at];
  }
  if (major === 7 && (info === 20 || info === 21)) return [info === 21, at];
  throw Error('Invalid CBOR.');
}

function publicKeyFrom(cose) {
  const kty = cose.get(1), alg = cose.get(3), part = key => Buffer.from(cose.get(key)).toString('base64url');
  let jwk;
  if (alg === -7 && kty === 2 && cose.get(-1) === 1) jwk = {kty: 'EC', crv: 'P-256', x: part(-2), y: part(-3)};
  else if (alg === -8 && kty === 1 && cose.get(-1) === 6) jwk = {kty: 'OKP', crv: 'Ed25519', x: part(-2)};
  else if (alg === -257 && kty === 3) jwk = {kty: 'RSA', n: part(-1), e: part(-2)};
  else throw Error('Unsupported key.');
  const key = crypto.createPublicKey({key: jwk, format: 'jwk'});
  if (jwk.kty === 'RSA' && key.asymmetricKeyDetails.modulusLength < 2048) throw Error('Unsupported key.');
  return key.export({type: 'spki', format: 'der'});
}

function checkClientData(raw, type, origin) {
  const data = JSON.parse(raw.toString('utf8'));
  if (data?.type !== type || data.origin !== origin || data.crossOrigin === true || typeof data.challenge !== 'string') throw Error('Wrong client data.');
  return data.challenge;
}
function readAuthenticatorData(data, rpId) {
  if (data.length < 37 || !same(data.subarray(0, 32), sha256(rpId))) throw Error('Wrong site.');
  const flags = data[32];
  // Bit 0: the person was present. Bit 2: the device verified them.
  if (!(flags & 1) || !(flags & 4)) throw Error('Not verified.');
  return {flags, counter: data.readUInt32BE(33)};
}

// `takeChallenge` consumes the challenge and says whether it was one of ours. Both functions throw when anything is off.
export function verifyNewPasskey(credential, {origin, rpId, takeChallenge}) {
  const clientData = bytes(credential?.response?.clientDataJSON, 8192);
  if (!takeChallenge(checkClientData(clientData, 'webauthn.create', origin))) throw Error('Expired.');
  const [attestation] = readCbor(bytes(credential.response.attestationObject, 24_000)), data = attestation.get('authData');
  const {flags, counter} = readAuthenticatorData(data, rpId);
  if (!(flags & 64) || data.length < 55) throw Error('No credential.');
  const idLength = data.readUInt16BE(53), id = data.subarray(55, 55 + idLength);
  if (!idLength || idLength > 1023 || id.length !== idLength || id.toString('base64url') !== credential.id) throw Error('Wrong credential.');
  const [cose] = readCbor(data, 55 + idLength);
  return {id: credential.id, publicKey: publicKeyFrom(cose), algorithm: cose.get(3), counter, aaguid: data.subarray(37, 53).toString('hex'), synced: Boolean(flags & 16)};
}
export function verifyPasskeySignIn(credential, stored, {origin, rpId, takeChallenge}) {
  const clientData = bytes(credential?.response?.clientDataJSON, 8192);
  if (!takeChallenge(checkClientData(clientData, 'webauthn.get', origin))) throw Error('Expired.');
  const data = bytes(credential.response.authenticatorData, 4096), {counter} = readAuthenticatorData(data, rpId);
  const key = crypto.createPublicKey({key: stored.public_key, type: 'spki', format: 'der'});
  if (!crypto.verify(stored.algorithm === -8 ? null : 'sha256', Buffer.concat([data, sha256(clientData)]), key, bytes(credential.response.signature, 2048))) throw Error('Wrong signature.');
  // Synced passkeys always report 0. A counter that does not move forward means the key was copied.
  if ((counter || stored.counter) && counter <= stored.counter) throw Error('Replayed.');
  return {counter};
}

// Names for well-known passkey providers, by the model id they report.
const PROVIDERS = {
  'fbfc3007154e4ecc8c0b6e020557d7bd': 'iCloud Keychain', 'ea9b8d664d011d213ce4b6b48cb575d4': 'Google Password Manager',
  '08987058cadc4b81b6e130de50dcbe96': 'Windows Hello', '9ddd1817af5a4672a2b93e3dd95000a9': 'Windows Hello', '6028b017b1d44c02b4b3afcdafc96bb2': 'Windows Hello',
  'bada5566a7aa401fbd9645619a55120d': '1Password', 'd548826e79b4db40a3d811116f7e8349': 'Bitwarden', '531126d6e717415c93203d9aa6981239': 'Dashlane',
};
const deviceName = agent => /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) ? 'iPad' : /Android/.test(agent) ? 'Android device' : /Windows/.test(agent) ? 'Windows PC' : /Mac OS X/.test(agent) ? 'Mac' : /CrOS/.test(agent) ? 'Chromebook' : /Linux/.test(agent) ? 'Linux PC' : 'Passkey';
const cleanName = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '';

export function installPasskeys(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS user_passkeys(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    credential_id TEXT NOT NULL UNIQUE,
    public_key BLOB NOT NULL,
    algorithm INTEGER NOT NULL,
    counter INTEGER NOT NULL DEFAULT 0,
    transports TEXT NOT NULL DEFAULT '[]',
    synced INTEGER NOT NULL DEFAULT 0,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_used_at TEXT
  );
  CREATE INDEX IF NOT EXISTS user_passkeys_user_idx ON user_passkeys(user_id);`);
  return {clear: userId => db.prepare('DELETE FROM user_passkeys WHERE user_id=?').run(userId).changes};
}

export function registerPasskeys({app, db, requireUser, confirmIdentity, confirmPassword, completeSignIn, accountNotice, production, siteOrigin}) {
  const challenges = new Map();
  setInterval(() => { const now = Date.now(); for (const [key, item] of challenges) if (item.until <= now) challenges.delete(key); }, 60_000).unref();
  const issue = userId => {
    if (challenges.size >= MAX_CHALLENGES) challenges.delete(challenges.keys().next().value);
    const challenge = crypto.randomBytes(32).toString('base64url');
    challenges.set(challenge, {userId, until: Date.now() + CHALLENGE_MS});
    return challenge;
  };
  const taker = userId => challenge => {
    const item = challenges.get(challenge);
    if (!item || item.userId !== userId) return false;
    challenges.delete(challenge);
    return item.until > Date.now();
  };
  // The site a passkey belongs to: the public address in production, or whatever local address is open in development.
  // Browsers only allow passkeys on names, never on bare IP addresses. Answers the request and returns null when unusable.
  const site = (req, res) => {
    const sent = req.get('origin'), origin = production ? siteOrigin : validRequestOrigin(sent, req.get('host'), production, siteOrigin) ? sent : 'http://' + req.get('host');
    const rpId = new URL(origin).hostname;
    if (net.isIP(rpId.replace(/^\[|\]$/g, ''))) { res.status(400).json({error: 'Passkeys only work on a website address with a name, such as mooted.app or localhost.'}); return null; }
    return {origin, rpId};
  };
  // An opaque id the device stores with the passkey. It carries nothing readable about the account.
  const handle = user => sha256('mooted-passkey:' + user.public_id).toString('base64url');
  const list = userId => db.prepare('SELECT id,name,synced,created_at,last_used_at FROM user_passkeys WHERE user_id=? ORDER BY id').all(userId)
    .map(row => ({id: row.id, name: row.name, synced: Boolean(row.synced), createdAt: row.created_at, lastUsedAt: row.last_used_at}));
  const owned = req => /^\d{1,15}$/.test(req.params.id) ? db.prepare('SELECT * FROM user_passkeys WHERE id=? AND user_id=?').get(Number(req.params.id), req.user.id) : null;
  const count = userId => db.prepare('SELECT COUNT(*) AS count FROM user_passkeys WHERE user_id=?').get(userId).count;
  const full = res => res.status(409).json({error: `You can have up to ${PASSKEY_LIMIT} passkeys. Remove one you no longer use first.`});
  // Passkeys require two-factor authentication to be enabled first.
  const needsTwoFactor = (req, res) => { if (req.user.totp_enabled) return false; res.status(403).json({error: 'Turn on two-factor authentication before adding a passkey.', code: 'TWO_FACTOR_REQUIRED'}); return true; };

  app.get('/api/account/passkeys', requireUser, (req, res) => res.json({passkeys: list(req.user.id), limit: PASSKEY_LIMIT}));

  app.post('/api/account/passkeys/register/options', requireUser, async (req, res) => {
    if (needsTwoFactor(req, res)) return;
    if (count(req.user.id) >= PASSKEY_LIMIT) return full(res);
    if (!await confirmIdentity(req, res)) return;
    const at = site(req, res);
    if (!at) return;
    res.json({publicKey: {
      challenge: issue(req.user.id), rp: {id: at.rpId, name: 'Mooted'},
      user: {id: handle(req.user), name: req.user.username, displayName: req.user.display_name},
      pubKeyCredParams: ALGORITHMS.map(alg => ({type: 'public-key', alg})),
      authenticatorSelection: {residentKey: 'required', requireResidentKey: true, userVerification: 'required'},
      excludeCredentials: db.prepare('SELECT credential_id,transports FROM user_passkeys WHERE user_id=?').all(req.user.id).map(row => ({type: 'public-key', id: row.credential_id, transports: JSON.parse(row.transports)})),
      attestation: 'none', timeout: CHALLENGE_MS,
    }});
  });

  app.post('/api/account/passkeys', requireUser, (req, res) => {
    if (needsTwoFactor(req, res)) return;
    const at = site(req, res);
    if (!at) return;
    let made;
    try { made = verifyNewPasskey(req.body.credential, {...at, takeChallenge: taker(req.user.id)}); }
    catch { return res.status(400).json({error: 'That passkey could not be checked. Try adding it again.'}); }
    if (count(req.user.id) >= PASSKEY_LIMIT) return full(res);
    if (db.prepare('SELECT 1 FROM user_passkeys WHERE credential_id=?').get(made.id)) return res.status(409).json({error: 'That passkey has already been added.'});
    const sent = req.body.credential.response.transports, transports = Array.isArray(sent) ? sent.filter(item => /^[a-z-]{2,20}$/.test(item)).slice(0, 8) : [];
    const name = PROVIDERS[made.aaguid] || deviceName(String(req.get('user-agent') || ''));
    db.prepare('INSERT INTO user_passkeys(user_id,credential_id,public_key,algorithm,counter,transports,synced,name,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(req.user.id, made.id, made.publicKey, made.algorithm, made.counter, JSON.stringify(transports), Number(made.synced), name, new Date().toISOString());
    accountNotice(req.user, 'A passkey was added to your Mooted account', [`A passkey named “${name}” was just added to your Mooted account. It can be used to sign in without your password.`]);
    res.status(201).json({passkeys: list(req.user.id), limit: PASSKEY_LIMIT});
  });

  app.patch('/api/account/passkeys/:id', requireUser, (req, res) => {
    const row = owned(req), name = cleanName(req.body.name);
    if (!row) return res.status(404).json({error: 'That passkey no longer exists.'});
    if (!name || name.length > 40) return res.status(400).json({error: 'Use a name of 1 to 40 characters.'});
    db.prepare('UPDATE user_passkeys SET name=? WHERE id=?').run(name, row.id);
    res.json({passkeys: list(req.user.id), limit: PASSKEY_LIMIT});
  });

  app.delete('/api/account/passkeys/:id', requireUser, async (req, res) => {
    const row = owned(req);
    if (!row) return res.status(404).json({error: 'That passkey no longer exists.'});
    if (!await confirmPassword(req, res, req.body.password)) return;
    db.prepare('DELETE FROM user_passkeys WHERE id=?').run(row.id);
    accountNotice(req.user, 'A passkey was removed from your Mooted account', [`The passkey named “${row.name}” was just removed from your Mooted account and can no longer be used to sign in.`]);
    res.json({passkeys: list(req.user.id), limit: PASSKEY_LIMIT});
  });

  app.post('/api/login/passkey/options', (req, res) => {
    const at = site(req, res);
    if (at) res.json({publicKey: {challenge: issue(0), rpId: at.rpId, allowCredentials: [], userVerification: 'required', timeout: CHALLENGE_MS}});
  });

  app.post('/api/login/passkey', (req, res) => {
    const at = site(req, res);
    if (!at) return;
    const credential = req.body.credential, id = typeof credential?.id === 'string' ? credential.id : '';
    const stored = db.prepare('SELECT * FROM user_passkeys WHERE credential_id=?').get(id);
    const user = stored && db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL AND is_bot=0').get(stored.user_id);
    if (!user) return res.status(401).json({error: 'This passkey isn’t linked to a Mooted account. It may have been removed.'});
    let checked;
    try {
      if (credential.response?.userHandle !== handle(user)) throw Error('Wrong account.');
      checked = verifyPasskeySignIn(credential, stored, {...at, takeChallenge: taker(0)});
    } catch { return res.status(401).json({error: 'Your passkey could not be checked. Please try again.'}); }
    db.prepare('UPDATE user_passkeys SET counter=?,last_used_at=? WHERE id=?').run(checked.counter, new Date().toISOString(), stored.id);
    completeSignIn(res, user);
  });
}
