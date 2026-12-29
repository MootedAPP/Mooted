import sharp from 'sharp';
export const defaultAvatarAccents={
 '/default-avatars/orange.webp':'#dca144',
 '/default-avatars/pink.webp':'#d844be',
 '/default-avatars/blue.webp':'#447fd8',
};
export const followsAvatar=settings=>settings.accentColorMode==='auto'||(!settings.accentColorMode&&(!settings.accentColor||settings.accentColor==='#6c63ff'));
export async function avatarAccent(file){
 const {data,info}=await sharp(file).rotate().resize(48,48,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const buckets=new Map();
 for(let i=0;i<data.length;i+=info.channels){const [r,g,b,a]=data.subarray(i,i+4),max=Math.max(r,g,b),min=Math.min(r,g,b);if(a<128||min>230||max<25)continue;const key=[r,g,b].map(v=>Math.floor(v/32)).join(',');const entry=buckets.get(key)||{n:0,r:0,g:0,b:0};entry.n++;entry.r+=r;entry.g+=g;entry.b+=b;buckets.set(key,entry)}
 const best=[...buckets.values()].sort((a,b)=>b.n-a.n)[0];
 return best?'#'+[best.r,best.g,best.b].map(v=>Math.round(v/best.n).toString(16).padStart(2,'0')).join(''):'#6c63ff';
}
export async function refreshAvatarAccent(db,userId,file){
 const user=db.prepare('SELECT avatar_url,settings_json FROM users WHERE id=?').get(userId);if(!user)return;
 const settings=JSON.parse(user.settings_json||'{}');if(!followsAvatar(settings)){if(!settings.accentColorMode)db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify({...settings,accentColorMode:'manual'}),userId);return;}
 settings.accentColor=defaultAvatarAccents[user.avatar_url]||(file?await avatarAccent(file):'#6c63ff');settings.accentColorMode='auto';
 // Read again after image processing so a concurrent manual choice always wins.
 const latest=JSON.parse(db.prepare('SELECT settings_json FROM users WHERE id=?').get(userId)?.settings_json||'{}');
 if(followsAvatar(latest))db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify({...latest,accentColor:settings.accentColor,accentColorMode:'auto'}),userId);
}

