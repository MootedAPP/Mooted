// Account installations grant interaction access, never membership or DM history access.
import {usageOf} from './bot-command-options.js';
export function registerBotUserInstalls({app,db,requireUser,api,notifyUsers,usersBlocked}){
 const columns=new Set(db.prepare('PRAGMA table_info(developer_bots)').all().map(row=>row.name));
 if(!columns.has('user_install'))db.exec('ALTER TABLE developer_bots ADD COLUMN user_install INTEGER NOT NULL DEFAULT 0');
 db.exec(`CREATE TABLE IF NOT EXISTS bot_user_installations(application_id TEXT NOT NULL REFERENCES developer_applications(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(application_id,user_id));`);
 const has=(applicationId,userId)=>Boolean(db.prepare('SELECT 1 FROM bot_user_installations i JOIN developer_bots b ON b.application_id=i.application_id JOIN developer_applications a ON a.id=i.application_id WHERE i.application_id=? AND i.user_id=? AND b.user_install=1 AND a.deleted_at IS NULL').get(applicationId,userId));
 const accepted=(conversationId,userId)=>Boolean(db.prepare("SELECT 1 FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND request_state='accepted'").get(Number(conversationId),Number(userId)));
 const context=(bot,conversationId)=>accepted(conversationId,bot.user_id)?1:2;
 const allowed=(bot,conversationId,authorizingUserId,invokingUserId=authorizingUserId)=>{
  if(!has(bot.application_id,authorizingUserId)||!accepted(conversationId,authorizingUserId)||!accepted(conversationId,invokingUserId))return false;
  const members=db.prepare('SELECT m.user_id,m.request_state,u.deleted_at FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=?').all(Number(conversationId));
  const notes=members.length===1&&db.prepare('SELECT * FROM direct_conversations WHERE id=?').get(Number(conversationId))?.is_notes===1;
  return (members.length>1||notes)&&members.every(member=>member.request_state==='accepted'&&!member.deleted_at&&!usersBlocked(db,bot.user_id,member.user_id)&&!usersBlocked(db,invokingUserId,member.user_id)&&!usersBlocked(db,authorizingUserId,member.user_id));
 };
 const installable=(id,userId)=>{const bot=api.botRow(id);return bot&&!bot.deleted_at&&bot.user_install&&(bot.public||bot.owner_id===userId)?bot:null};
 app.get('/api/me/bot-installations',requireUser,(req,res)=>res.json({applications:db.prepare('SELECT a.id,a.name,a.description,a.icon_url AS iconUrl,i.created_at AS createdAt,b.user_id AS botId FROM bot_user_installations i JOIN developer_applications a ON a.id=i.application_id JOIN developer_bots b ON b.application_id=i.application_id WHERE i.user_id=? AND a.deleted_at IS NULL ORDER BY i.created_at DESC').all(req.user.id)}));
 app.post('/api/bot-install/:id/user',requireUser,(req,res)=>{
  const bot=installable(req.params.id,req.user.id);if(!bot)return res.status(404).json({error:'This bot does not support account installation.'});
  if(usersBlocked(db,bot.user_id,req.user.id))return res.status(403).json({error:'Unblock this bot before authorising it.'});
  if(!has(req.params.id,req.user.id)&&db.prepare('SELECT COUNT(*) AS count FROM bot_user_installations WHERE user_id=?').get(req.user.id).count>=100)return res.status(400).json({error:'You can authorise up to 100 bots.'});
  db.prepare('INSERT OR IGNORE INTO bot_user_installations(application_id,user_id) VALUES(?,?)').run(req.params.id,req.user.id);
  notifyUsers([req.user.id],{type:'user-apps-updated'});res.status(201).json({applicationId:req.params.id,installationType:'user',scopes:['applications.commands']});
 });
 app.delete('/api/me/bot-installations/:id',requireUser,(req,res)=>{db.prepare('DELETE FROM bot_user_installations WHERE application_id=? AND user_id=?').run(req.params.id,req.user.id);notifyUsers([req.user.id],{type:'user-apps-updated'});res.status(204).end()});
 app.get('/api/dms/:id/application-commands',requireUser,(req,res)=>{
  if(!accepted(req.params.id,req.user.id))return res.status(404).json({error:'Conversation not found.'});
  const commands=db.prepare(`SELECT c.application_id AS applicationId,c.name,c.description,c.options_json,c.contexts_json,c.permission,a.name AS applicationName,COALESCE(NULLIF(a.icon_url,''),u.avatar_url) AS applicationIconUrl,b.user_id AS botId FROM bot_commands c JOIN bot_user_installations i ON i.application_id=c.application_id JOIN developer_applications a ON a.id=c.application_id JOIN developer_bots b ON b.application_id=c.application_id LEFT JOIN users u ON u.id=b.user_id WHERE i.user_id=? AND b.user_install=1 AND a.deleted_at IS NULL ORDER BY c.name,a.name`).all(req.user.id).filter(command=>!command.permission&&JSON.parse(command.contexts_json).includes(context({user_id:command.botId},req.params.id))&&allowed({application_id:command.applicationId,user_id:command.botId},req.params.id,req.user.id)).map(({options_json,contexts_json,permission,...command})=>{const options=JSON.parse(options_json);return {...command,options,usage:usageOf({...command,options})}});
  res.json({commands});
 });
 return {has,accepted,allowed,context};
}
