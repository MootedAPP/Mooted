import crypto from 'node:crypto';

export function browserSessionVault({db,cookieName,production,sessionDays,tokenHash}){
  const accountCookieName=cookieName+'_accounts';
  const options={httpOnly:true,sameSite:'strict',secure:production,path:'/api',maxAge:sessionDays*864e5};
  db.exec(`CREATE TABLE IF NOT EXISTS browser_session_vaults (
    key_hash TEXT PRIMARY KEY, expires_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS browser_session_accounts (
    key_hash TEXT NOT NULL REFERENCES browser_session_vaults(key_hash) ON DELETE CASCADE,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL, PRIMARY KEY(key_hash,session_id));`);
  const valid=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
  const session=(hash)=>{
    const row=db.prepare('SELECT s.id AS sessionId,s.token_hash AS tokenHash,u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').get(hash,new Date().toISOString());
    if(!row)return null;
    const {sessionId,tokenHash,...user}=row;return {sessionId,tokenHash,user};
  };
  // What the request's cookies give access to. The vault key is a bearer secret for the saved sessions, so a vault
  // is only believed when it fits the browser: a vault that does not contain the session the browser is signed in
  // with was not written for it (for example a key planted from another host on the domain). Such a vault is
  // ignored: its entries are not listed, and the signed-in session is never written into it.
  const state=req=>{
    const current=req.cookies[cookieName],key=req.cookies[accountCookieName];
    const active=valid(current)?session(tokenHash(current)):null;
    let saved=[],vault=null,legacy=false;
    if(valid(key)){
      const row=db.prepare('SELECT key_hash FROM browser_session_vaults WHERE key_hash=? AND expires_at>?').get(tokenHash(key),new Date().toISOString());
      if(row){
        vault=row.key_hash;
        saved=db.prepare('SELECT s.token_hash FROM browser_session_accounts a JOIN sessions s ON s.id=a.session_id WHERE a.key_hash=? ORDER BY a.position LIMIT 8').all(vault).map(entry=>session(entry.token_hash)).filter(Boolean);
      }
    }else if(typeof key==='string'){
      // Upgrade old cookies containing session tokens without signing accounts out.
      let tokens=[];try{tokens=JSON.parse(key||'[]')}catch{}
      if(Array.isArray(tokens))for(const token of tokens.slice(0,8))if(valid(token)){const item=session(tokenHash(token));if(item){saved.push(item);legacy=true}}
    }
    const member=Boolean(active&&saved.some(item=>item.sessionId===active.sessionId));
    const foreign=Boolean(vault&&active&&!member);
    return {active,saved:foreign?[]:saved,vault:foreign?null:vault,member,legacy};
  };
  const unique=items=>{const seen=new Set();return items.filter(item=>{if(!item||seen.has(item.user.id))return false;seen.add(item.user.id);return true}).slice(0,8)};
  // Accounts this browser may list and switch to.
  const sessions=req=>{const {active,saved}=state(req);return unique([active,...saved])};
  // Accounts that may be carried into the new vault when the browser authenticates: saved entries count only when
  // the request also holds a valid session that is already in that vault (or the legacy cookie's own tokens).
  const trusted=req=>{const {active,saved,member,legacy}=state(req);return unique([active,...(member||legacy?saved:[])])};
  // rotate: issue a new vault key and drop the old vault. Used on every authentication event, so a key that was
  // copied or planted before signing in never refers to the sessions created afterwards.
  const remember=(res,items,{rotate=false}={})=>{
    const req=res.req,{vault}=state(req);
    const nextKey=vault&&!rotate?req.cookies[accountCookieName]:crypto.randomBytes(32).toString('base64url'),hash=tokenHash(nextKey);
    const saved=items.map(item=>item.token?session(tokenHash(item.token)):item).filter(Boolean).slice(0,8);
    db.transaction(()=>{
      db.prepare('DELETE FROM browser_session_vaults WHERE expires_at<=?').run(new Date().toISOString());
      if(vault&&rotate){db.prepare('DELETE FROM browser_session_accounts WHERE key_hash=?').run(vault);db.prepare('DELETE FROM browser_session_vaults WHERE key_hash=?').run(vault)}
      // A request without a usable vault gets a new one. Older vaults that hold nothing but this one session are
      // dropped first, so repeating such requests (for example with a random or planted key) cannot pile up rows.
      if(!vault&&saved.length===1){
        const stale=db.prepare('SELECT key_hash FROM browser_session_accounts GROUP BY key_hash HAVING COUNT(*)=1 AND MIN(session_id)=?').all(saved[0].sessionId);
        for(const row of stale){db.prepare('DELETE FROM browser_session_accounts WHERE key_hash=?').run(row.key_hash);db.prepare('DELETE FROM browser_session_vaults WHERE key_hash=?').run(row.key_hash)}
      }
      db.prepare('INSERT INTO browser_session_vaults(key_hash,expires_at) VALUES(?,?) ON CONFLICT(key_hash) DO UPDATE SET expires_at=excluded.expires_at').run(hash,new Date(Date.now()+sessionDays*864e5).toISOString());
      db.prepare('DELETE FROM browser_session_accounts WHERE key_hash=?').run(hash);
      const add=db.prepare('INSERT OR IGNORE INTO browser_session_accounts(key_hash,session_id,position) VALUES(?,?,?)');
      saved.forEach((item,index)=>add.run(hash,item.sessionId,index));
    })();
    // Retire the legacy root-scoped cookie; the vault key is only sent to APIs.
    res.clearCookie(accountCookieName,{httpOnly:true,sameSite:'lax',secure:production,path:'/'});
    res.cookie(accountCookieName,nextKey,options);
  };
  const activate=(res,item)=>{
    const token=crypto.randomBytes(32).toString('base64url');
    const changed=db.prepare('UPDATE sessions SET token_hash=? WHERE id=? AND token_hash=? AND expires_at>?').run(tokenHash(token),item.sessionId,item.tokenHash,new Date().toISOString());
    if(changed.changes!==1)throw Error('Saved session expired. Sign in again.');
    res.cookie(cookieName,token,{httpOnly:true,sameSite:'lax',secure:production,path:'/',maxAge:sessionDays*864e5});
  };
  return {sessions,trusted,remember,activate};
}
