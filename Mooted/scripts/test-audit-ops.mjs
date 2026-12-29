// Regression checks for running a server: encrypted database backups, dependency versions, .gitignore and the deployment files.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1')),'..');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-ops-'));
const run=(args,env={})=>spawnSync(process.execPath,args,{cwd:root,env:{...process.env,MOOTED_DATA_DIR:'',MOOTED_BACKUP_PASSPHRASE:'',NODE_ENV:'test',...env},encoding:'utf8'});
try{
  // ---- Static checks on repository files
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  for(const [name,spec] of Object.entries({...pkg.dependencies,...pkg.devDependencies}))assert.notEqual(spec,'latest',`${name} must not use "latest"`);
  // The database package ships ready-made files; without this npm tries to compile it, which needs Python.
  assert.equal(pkg.allowScripts?.['better-sqlite3'],false,'better-sqlite3 is not rebuilt on install');
  assert.match(pkg.engines?.node||'',/>=22/,'engines.node is set');
  const lock=JSON.parse(fs.readFileSync(path.join(root,'package-lock.json'),'utf8'));
  assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies,'package.json and the lockfile root agree');
  for(const name of Object.keys(pkg.dependencies)){const version=lock.packages['node_modules/'+name]?.version;assert.ok(version,name+' is locked');}
  for(const file of ['../SECURITY.md','.nvmrc','../.github/dependabot.yml','deploy/FFMPEG.md','deploy/BACKUPS.md'])assert.ok(fs.existsSync(path.join(root,file)),file+' exists');
  assert.match(fs.readFileSync(path.join(root,'../SECURITY.md'),'utf8'),/contact@mooted\.app/);
  const ignore=fs.readFileSync(path.join(root,'.gitignore'),'utf8');
  for(const entry of ['.live-test-*','TEST-ACCOUNTS*','.audit-*','backups/','*.bak','*.sql'])assert.ok(ignore.split(/\r?\n/).includes(entry),'.gitignore has '+entry);
  const unit=fs.readFileSync(path.join(root,'deploy/mooted.service'),'utf8');
  for(const line of ['PrivateDevices=true','ProtectKernelTunables=true','ProtectKernelModules=true','ProtectKernelLogs=true','ProtectControlGroups=true','RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX','RestrictNamespaces=true','LockPersonality=true','CapabilityBoundingSet=','SystemCallFilter=@system-service','MemoryMax=','TasksMax='])assert.ok(unit.split(/\r?\n/).some(item=>item.startsWith(line)),'unit has '+line);
  assert.ok(!/^MemoryDenyWriteExecute/m.test(unit),'MemoryDenyWriteExecute stays off (V8 JIT)');
  assert.match(fs.readFileSync(path.join(root,'deploy/Caddyfile'),'utf8'),/read_header/);

  // ---- Backup encryption round trip
  const plainDb=path.join(tmp,'src');fs.mkdirSync(plainDb);
  const source=new Database(path.join(plainDb,'mooted.db'));source.exec("CREATE TABLE t(v TEXT);INSERT INTO t VALUES('secret-row-value')");source.close();
  const env={MOOTED_DATA_DIR:plainDb};
  const unencrypted=run(['scripts/backup-database.mjs',path.join(tmp,'plain.db')],env);
  assert.equal(unencrypted.status,0,unencrypted.stderr);assert.match(unencrypted.stderr,/NOT encrypted/,'plain backups warn');
  const encrypted=path.join(tmp,'backup.db.enc'),passphrase='correct horse battery staple';
  const made=run(['scripts/backup-database.mjs',encrypted],{...env,MOOTED_BACKUP_PASSPHRASE:passphrase});
  assert.equal(made.status,0,made.stderr+made.stdout);
  const blob=fs.readFileSync(encrypted);
  assert.ok(blob.subarray(0,9).toString()==='MOOTEDBK1'&&!blob.includes('secret-row-value')&&!blob.includes('SQLite format 3'),'ciphertext hides the content');
  assert.deepEqual(fs.readdirSync(tmp).filter(name=>name.includes('.plain-')),[],'no plaintext temp file is left behind');
  const restored=path.join(tmp,'restored.db');
  const back=run(['scripts/backup-database.mjs','--decrypt',encrypted,restored],{MOOTED_BACKUP_PASSPHRASE:passphrase});
  assert.equal(back.status,0,back.stderr);
  const check=new Database(restored,{readonly:true});assert.equal(check.prepare('SELECT v FROM t').get().v,'secret-row-value');check.close();
  const wrong=run(['scripts/backup-database.mjs','--decrypt',encrypted,path.join(tmp,'wrong.db')],{MOOTED_BACKUP_PASSPHRASE:'another long passphrase'});
  assert.notEqual(wrong.status,0);assert.ok(!fs.existsSync(path.join(tmp,'wrong.db')),'a wrong passphrase leaves no output');
  const tampered=Buffer.from(blob);tampered[tampered.length-40]^=1;fs.writeFileSync(path.join(tmp,'tampered.enc'),tampered);
  assert.notEqual(run(['scripts/backup-database.mjs','--decrypt',path.join(tmp,'tampered.enc'),path.join(tmp,'t.db')],{MOOTED_BACKUP_PASSPHRASE:passphrase}).status,0,'tampering is detected');
  assert.notEqual(run(['scripts/backup-database.mjs',path.join(tmp,'short.enc')],{...env,MOOTED_BACKUP_PASSPHRASE:'short'}).status,0,'short passphrases are refused');

  console.log('Ops audit checks passed.');
}finally{
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
