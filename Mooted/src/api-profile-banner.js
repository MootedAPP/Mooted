import {PROFILE_BANNERS_ENABLED} from './features.js';
// Only expose the public banner, never the rest of a person's settings.
export function createProfileBannerLookup(db){
 const account=db.prepare('SELECT settings_json FROM users WHERE id=?');
 const community=db.prepare('SELECT banner_url FROM community_user_preferences WHERE community_id=? AND user_id=?');
 return (userId,communityId=null)=>{
  if(!PROFILE_BANNERS_ENABLED)return '';
  const override=communityId?community.get(communityId,userId)?.banner_url:'';
  if(override)return override;
  try{const value=JSON.parse(account.get(userId)?.settings_json||'{}').profileBannerUrl;return typeof value==='string'?value:''}catch{return ''}
 };
}
