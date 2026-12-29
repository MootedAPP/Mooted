import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {pipeline} from 'node:stream/promises';
try{process.loadEnvFile?.()}catch{}
// Backup file format when MOOTED_BACKUP_PASSPHRASE is set: "MOOTEDBK1" | salt(16) | iv(12) | AES-256-GCM ciphertext | tag(16).
// The key is scrypt(passphrase, salt). The header is bound to the tag as additional authenticated data.
const MAGIC=Buffer.from('MOOTEDBK1'),HEAD=MAGIC.length+16+12,TAG=16;
const passphrase=()=>{const value=process.env.MOOTED_BACKUP_PASSPHRASE||'';if(value&&value.length<12)throw Error('MOOTED_BACKUP_PASSPHRASE must be at least 12 characters.');return value};
const deriveKey=(secret,salt)=>crypto.scryptSync(secret,salt,32,{N:2**15,r:8,p:1,maxmem:128*1024*1024});
const encryptFile=async(source,destination,secret)=>{
  const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12),header=Buffer.concat([MAGIC,salt,iv]);
  const cipher=crypto.createCipheriv('aes-256-gcm',deriveKey(secret,salt),iv);cipher.setAAD(header);
  const output=fs.createWriteStream(destination,{mode:0o600});output.write(header);
  await pipeline(fs.createReadStream(source),cipher,output,{end:false});
  await new Promise((resolve,reject)=>output.end(cipher.getAuthTag(),error=>error?reject(error):resolve()));
};
const decryptFile=async(source,destination,secret)=>{
  const size=fs.statSync(source).size;if(size<HEAD+TAG)throw Error('Not an encrypted Mooted backup.');
  const fd=fs.openSync(source,'r');const header=Buffer.alloc(HEAD),tag=Buffer.alloc(TAG);
  try{fs.readSync(fd,header,0,HEAD,0);fs.readSync(fd,tag,0,TAG,size-TAG)}finally{fs.closeSync(fd)}
  if(!header.subarray(0,MAGIC.length).equals(MAGIC))throw Error('Not an encrypted Mooted backup.');
  const decipher=crypto.createDecipheriv('aes-256-gcm',deriveKey(secret,header.subarray(MAGIC.length,MAGIC.length+16)),header.subarray(MAGIC.length+16));
  decipher.setAAD(header);decipher.setAuthTag(tag);
  try{await pipeline(fs.createReadStream(source,{start:HEAD,end:size-TAG-1}),decipher,fs.createWriteStream(destination,{mode:0o600}))}
  catch(error){fs.rmSync(destination,{force:true});throw Error('Decryption failed: wrong passphrase or damaged backup.')}
};
const [first,second,third]=process.argv.slice(2);
if(first==='--decrypt'){
  if(!second||!third)throw Error('Usage: MOOTED_BACKUP_PASSPHRASE=... node scripts/backup-database.mjs --decrypt ENCRYPTED_BACKUP OUTPUT.db');
  const secret=passphrase();if(!secret)throw Error('Set MOOTED_BACKUP_PASSPHRASE to decrypt.');
  await decryptFile(path.resolve(second),path.resolve(third),secret);console.log('Backup decrypted to',path.resolve(third));
}else{
  const destination=first;
  if(!destination)throw Error('Usage: node scripts/backup-database.mjs /private/backup/mooted-TIMESTAMP.db   (set MOOTED_BACKUP_PASSPHRASE to encrypt; see deploy/BACKUPS.md)');
  const secret=passphrase(),target=path.resolve(destination);
  const db=new Database(path.resolve(process.env.MOOTED_DATA_DIR||'data','mooted.db'),{readonly:true});
  // The plain copy is written next to the target with mode 0600 and removed after encryption.
  const plain=secret?`${target}.plain-${crypto.randomBytes(4).toString('hex')}`:target;
  try{
    await db.backup(plain);
    if(secret){await encryptFile(plain,target,secret);console.log('Consistent SQLite backup completed and encrypted (AES-256-GCM). Keep the passphrase separate from the backup. Back up upload folders separately.')}
    else{try{fs.chmodSync(plain,0o600)}catch{}console.warn('WARNING: this backup is NOT encrypted. It contains password hashes, two-factor secrets, e-mail addresses and all messages. Set MOOTED_BACKUP_PASSPHRASE to encrypt it, store it privately and delete old copies (deploy/BACKUPS.md).');console.log('Consistent SQLite backup completed. Back up upload folders separately.')}
  }finally{db.close();if(secret)fs.rmSync(plain,{force:true})}
}
