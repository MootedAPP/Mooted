// Your own Mooted Plus subscription.
import {plusStoreUrl} from '../kofi-plus.js';

export function registerSubscription({
 db,app,subscriptionForUser,hasMootedPlus,plusSinceForUser,plusEntitlements,userBadges,publicUser,friendIds,communityPeerIds,notifyUsers,requireUser,
 later
}){
 app.get('/api/me/subscription',requireUser,(req,res)=>{
   res.json({subscription:subscriptionForUser(req.user.id),entitlements:plusEntitlements(req.user.id),credits:db.prepare("SELECT gift_id AS id,period,starts_at AS startsAt,ends_at AS endsAt FROM subscription_gift_credits WHERE user_id=? AND datetime(starts_at)>datetime('now') ORDER BY starts_at").all(req.user.id),recurring:false,storeUrl:plusStoreUrl(process.env.KOFI_PLUS_PRODUCT_CODE)})
 })

 app.post('/api/me/subscription/activate-credit',requireUser,(req,res)=>{try{db.transaction(()=>{if(hasMootedPlus(req.user.id))throw Error('Your Plus membership is already active.');const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);if(provider?.provider_subscription_id)throw Error('Manage this membership through its payment provider.');const credits=db.prepare("SELECT * FROM subscription_gift_credits WHERE user_id=? AND datetime(starts_at)>datetime('now') ORDER BY starts_at,gift_id").all(req.user.id);if(!credits.length)throw Error('There is no unused gift credit to activate.');const now=new Date(),end=new Date(now);for(const credit of credits){const start=end.toISOString();end.setTime(later.addGiftTime(end,credit.period).getTime());db.prepare('UPDATE subscription_gift_credits SET starts_at=?,ends_at=? WHERE gift_id=? AND user_id=?').run(start,end.toISOString(),credit.gift_id,req.user.id)}db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at,cancel_at_end) VALUES(?,'active','gift-credit',?,?,0) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period='gift-credit',started_at=excluded.started_at,ends_at=excluded.ends_at,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP").run(req.user.id,now.toISOString(),end.toISOString())})();const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyUsers([...new Set([req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])],{type:'profile-updated',userId:req.user.id,badges:userBadges(updated),plusSince:plusSinceForUser(req.user.id)});notifyUsers([req.user.id],{type:'state-updated'});res.json({user:publicUser(updated)})}catch(e){res.status(409).json({error:e.message})}});
 app.post('/api/me/subscription/cancel',requireUser,(req,res)=>{
  const subscription=subscriptionForUser(req.user.id);
  if(!hasMootedPlus(req.user.id))return res.status(409).json({error:'There is no active subscription to cancel.'});
  const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);
  if(provider?.provider_subscription_id)return res.status(409).json({error:'This subscription must be managed through its payment provider.'});
  if(!subscription.endsAt)return res.status(409).json({error:'This is a permanent grant with no renewal to cancel.'});
  db.prepare('UPDATE user_subscriptions SET cancel_at_end=1,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(req.user.id);
  notifyUsers([req.user.id],{type:'state-updated'});
  res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
 });

 app.post('/api/me/subscription/resume',requireUser,(req,res)=>{
  const subscription=subscriptionForUser(req.user.id);
  if(!hasMootedPlus(req.user.id)||!subscription.cancelAtEnd)return res.status(409).json({error:'There is no cancelled active membership to restore.'});
  const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);
  if(provider?.provider_subscription_id)return res.status(409).json({error:'Manage this subscription through its payment provider.'});
  db.prepare('UPDATE user_subscriptions SET cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(req.user.id);
  notifyUsers([req.user.id],{type:'state-updated'});
  res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
 });
}
