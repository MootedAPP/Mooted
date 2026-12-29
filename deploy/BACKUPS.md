# Backups and retention

`node scripts/backup-database.mjs DESTINATION` writes a consistent SQLite copy. The copy contains password hashes, stored two-factor secrets, e-mail addresses and every message, so treat it like the live database.

## Encrypting a backup

Set a passphrase in the environment (never on the command line) and the script writes an AES-256-GCM encrypted file instead (key derived with scrypt, fresh random salt and nonce per file):

```
MOOTED_BACKUP_PASSPHRASE='a long random passphrase' node scripts/backup-database.mjs /private/backup/mooted-2026-11-23.db.enc
MOOTED_BACKUP_PASSPHRASE='the same passphrase' node scripts/backup-database.mjs --decrypt /private/backup/mooted-2026-11-23.db.enc /tmp/restore.db
```

Keep the passphrase in a password manager or secret store, separate from the backups. A lost passphrase means a lost backup. Upload folders are not covered; back them up separately.

## Retention

- Keep daily backups for 14 days and weekly backups for 8 weeks, then delete older ones, for example `find /private/backup -name 'mooted-*.db.enc' -mtime +14 -delete` from a timer (adjust to keep the weekly set).
- Deleted accounts stay in backups until those backups expire, so the retention period is also the longest time deleted data persists. State it in the privacy policy.
- Store backups off the host, outside the web root, readable only by the backup user (mode 0600), and test a restore every quarter.
- Never commit backups. `.gitignore` excludes `*.db`, `*.db.enc`, `*.bak`, `*.sql` and `backups/`.
