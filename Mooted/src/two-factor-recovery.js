// Single-use 2FA backup codes. Only a salted SHA-256 digest of each code is stored; the plaintext is
// returned once when the set is generated. Codes are 10 random characters (~49 bits), so a fast salted
// hash is sufficient; wrong codes are also counted per account (five in 15 minutes lock second-factor checks).
import crypto from 'node:crypto';

export const BACKUP_CODE_COUNT = 10;
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const CODE_LENGTH = 10;

export const normaliseBackupCode = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const digest = (salt, code) => crypto.createHash('sha256').update(`${salt}:${code}`).digest();
const randomCode = () => Array.from({length: CODE_LENGTH}, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const formatCode = code => `${code.slice(0, 5)}-${code.slice(5)}`;

export function installBackupCodes(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS two_factor_backup_codes(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    salt TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS two_factor_backup_codes_user_idx ON two_factor_backup_codes(user_id);`);
  const insert = db.prepare('INSERT INTO two_factor_backup_codes(user_id,salt,code_hash) VALUES(?,?,?)');
  const clear = userId => db.prepare('DELETE FROM two_factor_backup_codes WHERE user_id=?').run(userId);
  // Replace any previous set; old codes stop working immediately.
  const generate = db.transaction(userId => {
    clear(userId);
    const codes = new Set();
    while (codes.size < BACKUP_CODE_COUNT) codes.add(randomCode());
    for (const code of codes) {
      const salt = crypto.randomBytes(16).toString('hex');
      insert.run(userId, salt, digest(salt, code).toString('hex'));
    }
    return [...codes].map(formatCode);
  });
  // Marks a matching unused code as used. Returns true only for the request that consumed it.
  const consume = (userId, value) => {
    const code = normaliseBackupCode(value);
    if (code.length !== CODE_LENGTH) return false;
    const rows = db.prepare('SELECT id,salt,code_hash FROM two_factor_backup_codes WHERE user_id=? AND used_at IS NULL').all(userId);
    let match = null;
    for (const row of rows) {
      const expected = Buffer.from(row.code_hash, 'hex'), actual = digest(row.salt, code);
      if (expected.length === actual.length && crypto.timingSafeEqual(expected, actual)) match = row;
    }
    if (!match) return false;
    return db.prepare('UPDATE two_factor_backup_codes SET used_at=CURRENT_TIMESTAMP WHERE id=? AND used_at IS NULL').run(match.id).changes === 1;
  };
  const remaining = userId => db.prepare('SELECT COUNT(*) AS count FROM two_factor_backup_codes WHERE user_id=? AND used_at IS NULL').get(userId).count;
  return {generate, consume, remaining, clear, total: BACKUP_CODE_COUNT};
}
