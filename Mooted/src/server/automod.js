// AutoMod: the rules, matching keywords, and what happens to a message that matches.

export function installAutomod({
 db,can,noMentions,later
}){
 const automodRuleDefaults={id:'',name:'Block Custom Words',enabled:true,common:{insults:false,sexual:false,profanity:false},keywords:[],allowList:[],spam:false,mentionSpam:false,mentionLimit:5,blockMessage:true,customMessage:'',alertChannelId:null,timeoutEnabled:false,timeoutMinutes:10,exemptRoleIds:[],exemptChannelIds:[]}
 const automodDefaults={enabled:true,rules:[]}
 const automodPresets={insults:['idiot','moron','loser','stupid'],sexual:['porn','nsfw','nude','nudes'],profanity:['fuck','shit','bitch','cunt']}
 // Keywords may contain * wildcards. They are matched with plain string searches in linear time and are never compiled to a
 // regular expression: a keyword such as a*a*a*b used to backtrack for minutes on the single server thread.
 // A keyword must start at a word boundary unless it begins with *, and end at one unless it ends with *; * never crosses a line break.
 const automodLineBreak=new RegExp('['+String.fromCharCode(10,13,8232,8233)+']') // line feed, carriage return, line and paragraph separators
 const automodKeywordMatch=(content,keyword)=>{
   const pattern=String(keyword||'').trim().toLowerCase();if(!pattern)return false
   const parts=pattern.split('*'),boundary=character=>character===undefined||!/[a-z0-9]/.test(character)
   const find=(line,part,from,left,right)=>{for(let at=line.indexOf(part,from);at>=0;at=line.indexOf(part,at+1))if((!left||boundary(line[at-1]))&&(!right||boundary(line[at+part.length])))return at;return -1}
   return String(content||'').toLowerCase().split(automodLineBreak).some(line=>{
     if(parts.length===1)return find(line,pattern,0,true,true)>=0
     let cursor=0
     for(let index=0;index<parts.length;index++){
       const part=parts[index];if(!part)continue
       const at=find(line,part,cursor,index===0,index===parts.length-1);if(at<0)return false
       cursor=at+part.length
     }
     return true
   })
 }
 const automodMatch=(content,patterns)=>patterns.some(value=>automodKeywordMatch(content,value))
 const hydrateAutomodRule=(rule,index=0)=>({...automodRuleDefaults,...rule,id:String(rule?.id||`rule-${index+1}`),common:{...automodRuleDefaults.common,...(rule?.common||{})},keywords:Array.isArray(rule?.keywords)?rule.keywords:[],allowList:Array.isArray(rule?.allowList)?rule.allowList:[],exemptRoleIds:Array.isArray(rule?.exemptRoleIds)?rule.exemptRoleIds.map(Number):[],exemptChannelIds:Array.isArray(rule?.exemptChannelIds)?rule.exemptChannelIds.map(Number):[]})
 const automodSettings=communityId=>{const row=db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(communityId)),saved=JSON.parse(row?.settings_json||'{}').autoMod||{};let rules=Array.isArray(saved.rules)?saved.rules.map(hydrateAutomodRule):[];if(!rules.length&&saved.enabled&&(saved.keywords?.length||saved.spam||saved.mentionSpam||Object.values(saved.common||{}).some(Boolean)))rules=[hydrateAutomodRule({...saved,id:'legacy-rule',name:'AutoMod Protection'},0)];return {...automodDefaults,enabled:saved.enabled!==false,rules}}
 const activeCommunityTimeout=(communityId,userId)=>{const row=db.prepare('SELECT timeout_until AS timeoutUntil FROM community_members WHERE community_id=? AND user_id=?').get(Number(communityId),userId);return row?.timeoutUntil&&new Date(row.timeoutUntil).getTime()>Date.now()?row.timeoutUntil:''}
 // A timeout has to outlast the membership row it is stored on: leaving (or being kicked) and rejoining used to clear it.
 // When a membership is deleted while a timeout is running, the database keeps the timeout here and puts it back on the next join,
 // whichever route removed or added the member. Nothing is kept when the community or the account itself is being deleted.
 db.exec(`CREATE TABLE IF NOT EXISTS community_left_timeouts(community_id INTEGER NOT NULL,user_id INTEGER NOT NULL,timeout_until TEXT NOT NULL,PRIMARY KEY(community_id,user_id));
  CREATE TRIGGER IF NOT EXISTS community_timeout_keep AFTER DELETE ON community_members WHEN OLD.timeout_until>strftime('%Y-%m-%dT%H:%M:%fZ','now') AND EXISTS(SELECT 1 FROM communities WHERE id=OLD.community_id) AND EXISTS(SELECT 1 FROM users WHERE id=OLD.user_id) BEGIN
    INSERT OR REPLACE INTO community_left_timeouts(community_id,user_id,timeout_until) VALUES(OLD.community_id,OLD.user_id,OLD.timeout_until);
  END;
  CREATE TRIGGER IF NOT EXISTS community_timeout_restore AFTER INSERT ON community_members BEGIN
    UPDATE community_members SET timeout_until=(SELECT timeout_until FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id) WHERE community_id=NEW.community_id AND user_id=NEW.user_id AND EXISTS(SELECT 1 FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id AND timeout_until>strftime('%Y-%m-%dT%H:%M:%fZ','now'));
    DELETE FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id;
  END;`)
 db.prepare("DELETE FROM community_left_timeouts WHERE timeout_until<=strftime('%Y-%m-%dT%H:%M:%fZ','now') OR community_id NOT IN (SELECT id FROM communities) OR user_id NOT IN (SELECT id FROM users)").run()
 const sendAutomodAlert=(communityId,channelId,userId,sourceChannelId,rule,content)=>{
   const target=Number(channelId);if(!target)return
   const channel=db.prepare("SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(target,Number(communityId));if(!channel)return
   const community=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(Number(communityId)),user=db.prepare('SELECT display_name FROM users WHERE id=?').get(userId),source=db.prepare('SELECT name FROM community_channels WHERE id=?').get(Number(sourceChannelId));if(!community)return
   const excerpt=String(content||'').replace(/\s+/g,' ').slice(0,180)
   db.prepare('INSERT INTO community_messages(channel_id,user_id,content,allowed_mentions_json) VALUES(?,?,?,?)').run(target,community.owner_id,`🛡️ **AutoMod blocked a message**\nRule: ${rule}\nMember: ${user?.display_name||`User ${userId}`}\nChannel: #${source?.name||sourceChannelId}\nContent: ${excerpt}`,noMentions)
   later.notifyCommunity(Number(communityId),{type:'community-messages-updated',communityId:Number(communityId),channelId:target})
 }
 const enforceAutomod=(res,{communityId,userId,channelId,content})=>{
   const timeout=activeCommunityTimeout(communityId,userId);if(timeout){res.status(403).json({code:'AUTOMOD_TIMEOUT',error:`You are timed out in this server until ${new Date(timeout).toLocaleString()}.`});return true}
   const config=automodSettings(communityId);if(!config.enabled||can(communityId,userId,'manageCommunity'))return false
   const roleIds=db.prepare('SELECT role_id AS roleId FROM community_member_roles WHERE community_id=? AND user_id=?').all(Number(communityId),userId).map(row=>row.roleId),value=String(content||'')
   const mentions=(value.match(/<@!?\d+>|<@&\d+>|(^|\s)@[\w.-]+/g)||[]).length
   for(const rule of config.rules){
     if(!rule.enabled||rule.exemptChannelIds.includes(Number(channelId))||roleIds.some(id=>rule.exemptRoleIds.includes(Number(id)))||rule.allowList.length&&automodMatch(value,rule.allowList))continue
     let reason='';if(rule.keywords.length&&automodMatch(value,rule.keywords))reason='Custom keyword';if(!reason)for(const [key,terms] of Object.entries(automodPresets))if(rule.common[key]&&automodMatch(value,terms)){reason=`Commonly flagged ${key}`;break}
     if(!reason&&rule.mentionSpam&&mentions>Math.min(50,Math.max(1,Number(rule.mentionLimit)||5)))reason='Mention spam'
     if(!reason&&rule.spam&&(/(.)\1{11,}/i.test(value)||/(https?:\/\/\S+)(?:\s+\1){2,}/i.test(value)||/(free\s+(nitro|gift)|mooted\.gg\/\S+.*mooted\.gg\/)/i.test(value)))reason='Spam content'
     if(!reason)continue
     const ruleName=rule.name||reason;sendAutomodAlert(communityId,rule.alertChannelId,userId,channelId,ruleName,value)
     if(rule.timeoutEnabled){const minutes=Math.min(10080,Math.max(1,Number(rule.timeoutMinutes)||10)),until=new Date(Date.now()+minutes*60000).toISOString();db.prepare('UPDATE community_members SET timeout_until=? WHERE community_id=? AND user_id=?').run(until,Number(communityId),userId);later.disconnectCommunityVoice(Number(communityId),userId)}
     later.auditCommunity(Number(communityId),userId,'AUTOMOD_BLOCK',ruleName,`Blocked in channel ${channelId}: ${reason}`)
     res.status(400).json({code:'AUTOMOD_BLOCKED',error:String(rule.customMessage||'Your message was blocked by AutoMod.').slice(0,150),rule:ruleName});return true
   }
   return false
 }
 return {enforceAutomod,activeCommunityTimeout};
}
