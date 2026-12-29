// Typed options for slash commands. Members still type one line (`/ban @sam 7d spamming`); Mooted splits it into
// the options the bot registered, resolves users, roles and channels, and sends both the raw `arguments` and the
// parsed `options` (plus a `resolved` map) in INTERACTION_CREATE. The last string option takes the rest of the line;
// other values are single words or "quoted text".
import {isCommandBranch} from './command-structure.js';
import {MOOTED_PERMISSIONS} from './bot-permissions.js';

export const OPTION_TYPES=['string','integer','number','boolean','user','role','channel','mentionable'];
export const COMMAND_LIMITS={commands:100,options:10,choices:25};
const NAME=/^[a-z][a-z0-9_-]{0,31}$/;

const fail=message=>{throw Error(message)};
// Returns the options in their stored form, or throws with a message suitable for a 400 response.
export function validateCommandOptions(options,commandName,depth=0){
 if(options===undefined||options===null)return [];
 if(!Array.isArray(options)||options.length>COMMAND_LIMITS.options)fail(`/${commandName}: options must be an array of up to ${COMMAND_LIMITS.options} options.`);
 if(options.some(isCommandBranch)&&options.some(option=>!isCommandBranch(option)))fail(`/${commandName}: subcommands cannot be mixed with regular options.`);
 if(depth>=2&&options.some(isCommandBranch))fail('Subcommands may only be nested inside one subcommand group.');
 const names=new Set();let optional=false;
 return options.map(option=>{
  if(!option||typeof option!=='object'||!NAME.test(option.name||'')||names.has(option.name))fail(`/${commandName}: each option needs a unique lowercase name (1–32 characters).`);
  names.add(option.name);
  if(typeof option.description!=='string'||!option.description.trim()||option.description.length>100)fail(`/${commandName} ${option.name}: description must be 1–100 characters.`);
  if(isCommandBranch(option)){
   if(option.required!==undefined||option.choices!==undefined)fail('Subcommands do not use required or choices.');
   if(option.type==='subcommand_group'&&(depth!==0||!Array.isArray(option.options)||!option.options.length||option.options.some(child=>child.type!=='subcommand')))fail('A subcommand group must contain one or more subcommands.');
   if(option.type==='subcommand'&&option.options?.some(isCommandBranch))fail('Subcommands can contain fields, not other subcommands.');
   return {name:option.name,description:option.description.trim(),type:option.type,options:validateCommandOptions(option.options,commandName+' '+option.name,depth+1)};
  }
  if(!OPTION_TYPES.includes(option.type))fail(`/${commandName} ${option.name}: type must be one of ${OPTION_TYPES.join(', ')}.`);
  if(option.required!==undefined&&typeof option.required!=='boolean')fail(`/${commandName} ${option.name}: required must be true or false.`);
  const required=Boolean(option.required);if(required&&optional)fail(`/${commandName}: required options must come before optional ones.`);if(!required)optional=true;
  const clean={name:option.name,description:option.description.trim(),type:option.type,required};
  if(option.choices!==undefined){
   if(!['string','integer','number'].includes(option.type)||!Array.isArray(option.choices)||!option.choices.length||option.choices.length>COMMAND_LIMITS.choices)fail(`/${commandName} ${option.name}: choices are 1–${COMMAND_LIMITS.choices} items on string, integer or number options.`);
   clean.choices=option.choices.map(choice=>{const value=choice?.value;if(!choice||typeof choice.name!=='string'||!choice.name.trim()||choice.name.length>100||(option.type==='string'?typeof value!=='string'||!value||value.length>100:!Number.isFinite(value)||option.type==='integer'&&!Number.isInteger(value)))fail(`/${commandName} ${option.name}: each choice needs a name (1–100) and a value of the option's type.`);return {name:choice.name.trim(),value}});
  }
  if(option.autocomplete!==undefined){
   if(typeof option.autocomplete!=='boolean'||option.autocomplete&&(clean.choices||!['string','integer','number'].includes(option.type)))fail(`/${commandName} ${option.name}: autocomplete is true on string, integer or number options without choices.`);
   if(option.autocomplete)clean.autocomplete=true;
  }
  for(const key of ['minValue','maxValue'])if(option[key]!==undefined){if(!['integer','number'].includes(option.type)||!Number.isFinite(option[key]))fail(`/${commandName} ${option.name}: ${key} is a number on integer or number options.`);clean[key]=option[key]}
  if(clean.minValue!==undefined&&clean.maxValue!==undefined&&clean.minValue>clean.maxValue)fail(`/${commandName} ${option.name}: minValue is above maxValue.`);
  return clean;
 });
}
export function validateCommandPermission(permission,commandName){
 if(permission===undefined||permission===null||permission==='')return '';
 if(typeof permission!=='string'||!MOOTED_PERMISSIONS.includes(permission))fail(`/${commandName}: permission must be a Mooted permission name such as banMembers.`);
 return permission;
}
// "/ban <user> [reason]" style usage text, also shown in the composer.
export const usageOf=command=>['/'+command.name,...(command.options||[]).map(option=>option.required?`<${option.name}>`:`[${option.name}]`)].join(' ');

// Reads the next word or "quoted phrase" starting at pos.
function nextToken(text,pos){
 while(pos<text.length&&/\s/.test(text[pos]))pos++;
 if(pos>=text.length)return null;
 const quote=text[pos];
 if(quote==='"'||quote==='“'){const close=text.indexOf(quote==='"'?'"':'”',pos+1);if(close>pos)return {value:text.slice(pos+1,close),start:pos,end:close+1}}
 let end=pos;while(end<text.length&&!/\s/.test(text[end]))end++;
 return {value:text.slice(pos,end),start:pos,end};
}

// Parses `args` for a command. Returns {options, resolved} or throws with a member-facing message.
// With `focused` (the member is still typing that option), the other options are filled in as far as they are valid and
// `focused` comes back as {name, type, autocomplete}.
// bot is the command's bot and userId the member running it: what a user or channel option resolves to depends on both.
export function parseCommandOptions({db,api,can,bot,userId,communityId,conversationId=null,command,args,values,focused}){
 const options={},resolved={users:{},roles:{},channels:{}},path=[];
 let defs=command.options||[],text=String(args||'');
 while(defs.some(isCommandBranch)){
  const token=nextToken(text,0),branch=token&&defs.find(option=>option.name.toLowerCase()===token.value.toLowerCase());
  if(!branch)fail('Choose a subcommand: '+defs.map(option=>option.name).join(', '));
  path.push(branch.name);defs=branch.options||[];text=text.slice(token.end).trimStart();
 }
 const metadata={commandPath:[command.name,...path],subcommand:path.at(-1)||null,subcommandGroup:path.length>1?path[0]:null};
 if(focused!==undefined){const option=defs.find(item=>item.name===focused);if(!option?.autocomplete)fail('That option has no suggestions.');metadata.focused=option;values??={}}
 if(values!==undefined){
  if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(key=>!defs.some(option=>option.name===key)))fail('Command options must be an object containing known field names.');
  if(Object.values(values).reduce((size,value)=>size+String(value??'').length,0)>2000)fail('Command fields may contain up to 2,000 characters in total.');
 }
 if(!defs.length)return {options,resolved,...metadata};
 // The bot gets a profile only for people it could look up in this community anyway: its members and, when the bot has
 // Ban members, the people banned from it (so an unban command can show a name). Mentions and IDs of anyone else are
 // never looked up (see passedOn), so a command cannot be used to enumerate accounts.
 const seesBans=communityId?api.grant(bot,communityId,'banMembers'):false;
 const userFor=raw=>{const token=String(raw).match(/^<@!?(\d{1,20})>$/)?.[1]||(/^\d{1,20}$/.test(raw)?raw:null);let row=null;
  if(conversationId){
   const members=db.prepare("SELECT u.id,u.public_id,u.username,u.display_name FROM users u JOIN direct_conversation_members m ON m.user_id=u.id WHERE m.conversation_id=? AND m.request_state='accepted' AND u.deleted_at IS NULL").all(conversationId);
   const name=String(raw).replace(/^@/,'').toLowerCase();row=members.find(member=>token?(String(member.id)===token||String(member.public_id)===token):member.username.toLowerCase()===name||member.display_name.toLowerCase()===name);
   if(!row)return null;resolved.users[row.id]=api.authorFor(row.id);return row.id;
  }
  if(token)row=db.prepare('SELECT u.id FROM users u WHERE (CAST(u.id AS TEXT)=? OR u.public_id=?) AND u.deleted_at IS NULL AND (EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=? AND m.user_id=u.id) OR (?=1 AND EXISTS(SELECT 1 FROM community_bans b WHERE b.community_id=? AND b.user_id=u.id)))').get(token,token,communityId,Number(seesBans),communityId);
  else if(/^@?[A-Za-z0-9_.-]+(#\d{4})?$/.test(raw)){const name=raw.replace(/^@/,'').toLowerCase();row=db.prepare("SELECT u.id FROM community_members m JOIN users u ON u.id=m.user_id WHERE m.community_id=? AND (LOWER(u.username)=? OR (instr(u.username,'#')>0 AND LOWER(substr(u.username,1,instr(u.username,'#')-1))=?) OR LOWER(u.display_name)=?) ORDER BY u.id LIMIT 1").get(communityId,name,name,name)}
  if(!row)return null;const author=api.authorFor(row.id,communityId);resolved.users[row.id]={...author,member:api.memberSummary(communityId,row.id)};return row.id};
 // An ID that is not one of those people is handed to the bot exactly as it was typed, with no entry in resolved.users
 // (moderation commands take IDs of people who left or never joined). A bare number only counts for a required option:
 // for an optional one it belongs to the next option.
 const passedOn=(raw,required)=>{const token=String(raw).match(/^<@!?(\d{1,15})>$/)?.[1]||(required&&/^\d{1,15}$/.test(raw)?raw:null);return token?Number(token):null};
 const roles=()=>db.prepare("SELECT id,name,color,position FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY LENGTH(name) DESC").all(communityId);
 const roleFor=(raw,rest)=>{const id=String(raw).match(/^<@&(\d{1,20})>$/)?.[1]||(/^\d{1,20}$/.test(raw)?raw:null);let role=null,consumed=null;
  if(id)role=db.prepare("SELECT id,name,color,position FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(Number(id),communityId);
  else{const body=rest.replace(/^@/,'');for(const candidate of roles()){const lower=body.toLowerCase(),name=candidate.name.toLowerCase();if(lower.startsWith(name)&&(lower.length===name.length||/\s/.test(lower[name.length]))){role=candidate;consumed=(rest.length-body.length)+candidate.name.length;break}}}
  if(!role)return null;resolved.roles[role.id]=role;return {id:role.id,consumed}};
 // A channel resolves only when both the member running the command and the bot can view it; a hidden channel is
 // indistinguishable from one that does not exist.
 const channelFor=raw=>{const id=String(raw).match(/^<#(\d{1,20})>$/)?.[1]||(/^\d{1,20}$/.test(raw)?raw:null);const rows=id?db.prepare('SELECT id,name,kind,category_id AS categoryId FROM community_channels WHERE community_id=? AND (CAST(id AS TEXT)=? OR public_id=?)').all(communityId,id,id):/^#?[^\s#]+$/.test(raw)?db.prepare('SELECT id,name,kind,category_id AS categoryId FROM community_channels WHERE community_id=? AND LOWER(name)=? ORDER BY id').all(communityId,raw.replace(/^#/,'').toLowerCase()):[];const row=rows.find(item=>can(communityId,userId,'viewChannel',item.id)&&api.grant(bot,communityId,'viewChannel',item.id));if(!row)return null;resolved.channels[row.id]=row;return row.id};
 const choice=(option,value)=>{if(!option.choices)return {ok:true,value};const found=option.choices.find(item=>String(item.value).toLowerCase()===String(value).toLowerCase()||item.name.toLowerCase()===String(value).toLowerCase());return found?{ok:true,value:found.value}:{ok:false}};
 const convert=(option,token,rest)=>{
  const raw=token.value;
  switch(option.type){
   case 'string':return choice(option,raw);
   case 'integer':{if(!/^[-+]?\d+$/.test(raw))return {ok:false};const value=Number(raw);if(!Number.isSafeInteger(value)||option.minValue!==undefined&&value<option.minValue||option.maxValue!==undefined&&value>option.maxValue)return {ok:false};return choice(option,value)}
   case 'number':{const value=Number(raw.replace(',','.'));if(!raw||!Number.isFinite(value)||option.minValue!==undefined&&value<option.minValue||option.maxValue!==undefined&&value>option.maxValue)return {ok:false};return choice(option,value)}
   case 'boolean':{const value=raw.toLowerCase();if(['true','yes','on','1','y'].includes(value))return {ok:true,value:true};if(['false','no','off','0','n'].includes(value))return {ok:true,value:false};return {ok:false}}
   case 'user':{const id=userFor(raw)??passedOn(raw,option.required);return id?{ok:true,value:id}:{ok:false}}
   case 'channel':{const id=channelFor(raw);return id?{ok:true,value:id}:{ok:false}}
   case 'role':{const role=roleFor(raw,rest);return role?{ok:true,value:role.id,consumed:role.consumed}:{ok:false}}
   case 'mentionable':{const id=userFor(raw);if(id)return {ok:true,value:id};const role=roleFor(raw,rest);if(role)return {ok:true,value:role.id,consumed:role.consumed};const other=passedOn(raw,option.required);return other?{ok:true,value:other}:{ok:false}}
  }
  return {ok:false};
 };
 const label={string:'text',integer:'a whole number',number:'a number',boolean:'yes or no',user:'a member',role:'a role',channel:'a channel',mentionable:'a member or role'};
 if(values!==undefined){
  for(const option of defs){
   if(option.name===focused)continue;
   const value=values[option.name];
   if(value===undefined||value===null||value===''){if(option.required&&focused===undefined)fail(`Missing ${option.name}: ${option.description}`);continue}
   if(!['string','number','boolean'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))fail(`Invalid ${option.name}.`);
   if(String(value).length>2000)fail(`${option.name} is limited to 2,000 characters.`);
   const raw=String(value),result=convert({...option,required:true},{value:raw},raw);
   if(!result.ok){if(focused!==undefined)continue;fail(`${option.name} must be ${label[option.type]}.`)}
   options[option.name]=result.value;
  }
  return {options,resolved,...metadata};
 }
 let pos=0;
 defs.forEach((option,index)=>{
  const last=index===defs.length-1;
  const token=nextToken(text,pos);
  if(!token){if(option.required)fail(`Missing ${option.name}: ${option.description}`);return}
  if(option.type==='string'&&last&&!option.choices){let value=text.slice(token.start).trim();if(/^".*"$/s.test(value))value=value.slice(1,-1);options[option.name]=value;pos=text.length;return}
  const result=convert(option,token,text.slice(token.start));
  if(!result.ok){if(option.required)fail(`${option.name} must be ${label[option.type]}${option.choices?' ('+option.choices.map(item=>item.name).join(', ')+')':''}.`);return}
  options[option.name]=result.value;pos=result.consumed!=null?token.start+result.consumed:token.end;
 });
 return {options,resolved,...metadata};
}
