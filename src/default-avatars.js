export const defaultAvatars = [
  '/default-avatars/orange.webp',
  '/default-avatars/pink.webp',
  '/default-avatars/blue.webp',
];

export const defaultAvatarUrl = id => defaultAvatars[Math.abs(Number(id) || 0) % defaultAvatars.length];
export const isDefaultAvatar = url => defaultAvatars.includes(url);

// Enforce the fallback at storage level so every API view receives an image,
// including messages, profiles, voice participants and saved accounts.
export function installDefaultAvatars(db) {
  const choice = `CASE (id % 3) WHEN 0 THEN '${defaultAvatars[0]}' WHEN 1 THEN '${defaultAvatars[1]}' ELSE '${defaultAvatars[2]}' END`;
  db.exec(`
    UPDATE users SET avatar_url = ${choice} WHERE avatar_url IS NULL OR trim(avatar_url) = '';
    CREATE TRIGGER IF NOT EXISTS users_default_avatar_insert AFTER INSERT ON users
    WHEN NEW.avatar_url IS NULL OR trim(NEW.avatar_url) = ''
    BEGIN UPDATE users SET avatar_url = ${choice} WHERE id = NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS users_default_avatar_clear AFTER UPDATE OF avatar_url ON users
    WHEN NEW.avatar_url IS NULL OR trim(NEW.avatar_url) = ''
    BEGIN UPDATE users SET avatar_url = ${choice} WHERE id = NEW.id; END;
  `);
}
