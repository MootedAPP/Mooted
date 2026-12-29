// Validation for Discord-compatible message components, modals and allowed_mentions.
// Shapes, field names and numeric type/style values follow Discord so bots can be ported unchanged.
// Every validator throws an Error whose message is shown to the bot as a 400 response.

export const COMPONENT_TYPES={ACTION_ROW:1,BUTTON:2,STRING_SELECT:3,TEXT_INPUT:4,USER_SELECT:5,ROLE_SELECT:6,CHANNEL_SELECT:8,TEXT_DISPLAY:10,LABEL:18,RADIO_GROUP:21,CHECKBOX_GROUP:22,CHECKBOX:23};
export const ENTITY_SELECTS=[5,6,8];
export const BUTTON_STYLES={PRIMARY:1,SECONDARY:2,SUCCESS:3,DANGER:4,LINK:5};

const plainObject=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
const pictographic=/\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}]|[#*0-9]\u{FE0F}?\u{20E3}/u;

function text(value,where,{max,min=0,required=false}){
 if(value===undefined||value===null){if(required)throw Error(`${where} is required.`);return undefined}
 if(typeof value!=='string')throw Error(`${where} must be a string.`);
 if(value.length<min||value.length>max)throw Error(min?`${where} must be ${min}–${max} characters.`:`${where} is limited to ${max} characters.`);
 if(required&&!value.trim())throw Error(`${where} cannot be empty.`);
 return value;
}
function integer(value,where,{min,max,fallback}){
 if(value===undefined||value===null)return fallback;
 if(!Number.isInteger(value)||value<min||value>max)throw Error(`${where} must be an integer from ${min} to ${max}.`);
 return value;
}
function bool(value,where){if(value===undefined||value===null)return undefined;if(typeof value!=='boolean')throw Error(`${where} must be true or false.`);return value}
function customId(value,where){return text(value,where+'.custom_id',{min:1,max:100,required:true})}
const unique=(id,ids,where='message')=>{if(ids.has(id))throw Error(`custom_id "${id}" is used more than once in this ${where}.`);ids.add(id)};
export function validateEmoji(value,where){
 if(value===undefined||value===null)return undefined;
 const name=typeof value==='string'?value:plainObject(value)?value.name:undefined;
 if(typeof name!=='string'||!name.trim()||name.length>32||!pictographic.test(name)||/[\s<>:]/.test(name))throw Error(`${where}.emoji must be a Unicode emoji, either "✅" or { "name": "✅" }.`);
 return {name};
}
function url(value,where){
 if(typeof value!=='string'||value.length>512)throw Error(`${where}.url must be an http(s) URL up to 512 characters.`);
 let parsed;try{parsed=new URL(value)}catch{throw Error(`${where}.url must be an http(s) URL.`)}
 if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw Error(`${where}.url must be an http(s) URL without credentials.`);
 return parsed.href;
}

function button(component,where,ids){
 const style=component.style;
 if(!Number.isInteger(style)||style<1||style>5)throw Error(`${where}.style must be 1 (primary), 2 (secondary), 3 (success), 4 (danger) or 5 (link).`);
 const out={type:2,style};
 const label=text(component.label,where+'.label',{max:80});if(label!==undefined&&label!=='')out.label=label;
 const emoji=validateEmoji(component.emoji,where);if(emoji)out.emoji=emoji;
 if(!out.label&&!out.emoji)throw Error(`${where} needs a label or an emoji.`);
 if(style===5){
  if(component.custom_id!==undefined)throw Error(`${where} is a link button (style 5) and cannot have a custom_id.`);
  if(component.url===undefined)throw Error(`${where} is a link button (style 5) and needs a url.`);
  out.url=url(component.url,where);
 }else{
  if(component.url!==undefined)throw Error(`${where} has a url, which only link buttons (style 5) may have.`);
  out.custom_id=customId(component.custom_id,where);
  if(ids.has(out.custom_id))throw Error(`custom_id "${out.custom_id}" is used more than once in this message.`);ids.add(out.custom_id);
 }
 const disabled=bool(component.disabled,where+'.disabled');if(disabled!==undefined)out.disabled=disabled;
 return out;
}

function select(component,where,ids,place){
 const out={type:3,custom_id:customId(component.custom_id,where)};
 unique(out.custom_id,ids,place);
 const placeholder=text(component.placeholder,where+'.placeholder',{max:150});if(placeholder!==undefined)out.placeholder=placeholder;
 if(!Array.isArray(component.options)||component.options.length<1||component.options.length>25)throw Error(`${where}.options must contain 1–25 options.`);
 const values=new Set();
 out.options=component.options.map((option,index)=>{
  const at=`${where}.options[${index}]`;if(!plainObject(option))throw Error(`${at} must be an object.`);
  const item={label:text(option.label,at+'.label',{min:1,max:100,required:true}),value:text(option.value,at+'.value',{min:1,max:100,required:true})};
  if(values.has(item.value))throw Error(`${where}.options has the value "${item.value}" more than once; option values must be unique.`);values.add(item.value);
  const description=text(option.description,at+'.description',{max:100});if(description!==undefined)item.description=description;
  const emoji=validateEmoji(option.emoji,at);if(emoji)item.emoji=emoji;
  const selected=bool(option.default,at+'.default');if(selected!==undefined)item.default=selected;
  return item;
 });
 out.min_values=integer(component.min_values,where+'.min_values',{min:0,max:25,fallback:1});
 out.max_values=integer(component.max_values,where+'.max_values',{min:1,max:25,fallback:1});
 if(out.min_values>out.max_values)throw Error(`${where}.min_values cannot be larger than max_values.`);
 if(out.max_values>out.options.length)throw Error(`${where}.max_values cannot be larger than the number of options (${out.options.length}).`);
 if(out.min_values>out.options.length)throw Error(`${where}.min_values cannot be larger than the number of options.`);
 if(out.options.filter(option=>option.default).length>out.max_values)throw Error(`${where} has more default options than max_values allows.`);
 const disabled=bool(component.disabled,where+'.disabled');if(disabled!==undefined)out.disabled=disabled;
 return out;
}

// Menus of people, roles or channels. Mooted fills in the list; the bot may limit channels to some types and preselect IDs.
const CHANNEL_KINDS={0:'text',2:'voice',15:'forum',text:'text',voice:'voice',forum:'forum'},ENTITY_KINDS={5:'user',6:'role',8:'channel'};
function entitySelect(component,where,ids,place){
 const out={type:component.type,custom_id:customId(component.custom_id,where)};unique(out.custom_id,ids,place);
 if(component.options!==undefined)throw Error(`${where} is filled in by Mooted and cannot have options.`);
 const placeholder=text(component.placeholder,where+'.placeholder',{max:150});if(placeholder!==undefined)out.placeholder=placeholder;
 out.min_values=integer(component.min_values,where+'.min_values',{min:0,max:25,fallback:1});
 out.max_values=integer(component.max_values,where+'.max_values',{min:1,max:25,fallback:1});
 if(out.min_values>out.max_values)throw Error(`${where}.min_values cannot be larger than max_values.`);
 if(component.channel_types!==undefined){
  if(component.type!==8)throw Error(`${where}.channel_types only works on channel selects (type 8).`);
  const kinds=Array.isArray(component.channel_types)?component.channel_types.map(kind=>Object.hasOwn(CHANNEL_KINDS,kind)?CHANNEL_KINDS[kind]:null):[];
  if(!kinds.length||kinds.includes(null))throw Error(`${where}.channel_types may contain "text", "voice" and "forum".`);
  out.channel_types=[...new Set(kinds)];
 }
 if(component.default_values!==undefined){
  const kind=ENTITY_KINDS[component.type],list=component.default_values;
  if(!Array.isArray(list)||list.length>out.max_values||list.some(item=>!plainObject(item)||!Number.isSafeInteger(Number(item.id))||Number(item.id)<=0||item.type!==undefined&&item.type!==kind))throw Error(`${where}.default_values must be up to max_values items like { "id": 123, "type": "${kind}" }.`);
  out.default_values=[...new Set(list.map(item=>Number(item.id)))].map(id=>({id,type:kind}));
 }
 const disabled=bool(component.disabled,where+'.disabled');if(disabled!==undefined)out.disabled=disabled;
 return out;
}

// Message components: up to 5 action rows of up to 5 buttons, or exactly one select menu.
export function validateComponents(value){
 if(value===undefined||value===null)return [];
 if(!Array.isArray(value))throw Error('components must be an array of action rows.');
 if(value.length>5)throw Error('A message can have up to 5 action rows.');
 const ids=new Set();
 return value.map((row,r)=>{
  const where=`components[${r}]`;
  if(!plainObject(row)||row.type!==1)throw Error(`${where} must be an action row ({ "type": 1, "components": [...] }).`);
  if(!Array.isArray(row.components)||!row.components.length)throw Error(`${where}.components must contain at least one component.`);
  const kinds=new Set(row.components.map(component=>plainObject(component)?component.type:undefined));
  if([3,...ENTITY_SELECTS].some(type=>kinds.has(type))){
   if(row.components.length!==1)throw Error(`${where} has a select menu, so it must contain exactly one component.`);
   return {type:1,components:[(row.components[0].type===3?select:entitySelect)(row.components[0],where+'.components[0]',ids)]};
  }
  if(row.components.length>5)throw Error(`${where} can hold up to 5 buttons.`);
  return {type:1,components:row.components.map((component,c)=>{
   const at=`${where}.components[${c}]`;
   if(!plainObject(component))throw Error(`${at} must be an object.`);
   if(component.type===4)throw Error(`${at} is a text input (type 4), which can only be used in modals.`);
   if(component.type!==2)throw Error(`${at}.type must be 2 (button), 3 (string select), 5 (user select), 6 (role select) or 8 (channel select).`);
   return button(component,at,ids);
  })};
 });
}

export function readComponents(json){try{return validateComponents(JSON.parse(json||'[]'))}catch{return []}}

// Finds the button or select with this custom_id.
export function findComponent(components,id){for(const row of components||[])for(const component of row.components||[])if(component.custom_id===id)return component;return null}

// Text a member can read on the components, checked by AutoMod together with the message.
export function componentText(components){return (components||[]).flatMap(row=>row.components.flatMap(component=>[component.label,component.placeholder,...(component.options||[]).flatMap(option=>[option.label,option.description])])).filter(Boolean)}

// Modals: a title, a custom_id and 1–5 parts. A part is a label around one field, a short text, or (the older shape) an
// action row with one text input. Fields are text inputs, menus, radio groups, checkbox groups and single checkboxes.
const textInput=(input,at,ids,label)=>{
 const item={type:4,custom_id:customId(input.custom_id,at)};unique(item.custom_id,ids,'modal');
 item.style=integer(input.style,at+'.style',{min:1,max:2,fallback:1});
 item.label=label??text(input.label,at+'.label',{min:1,max:45,required:true});
 const placeholder=text(input.placeholder,at+'.placeholder',{max:100});if(placeholder!==undefined)item.placeholder=placeholder;
 item.required=bool(input.required,at+'.required')??true;
 // The emoji button in the box: on for paragraphs, off for short boxes, unless the bot says otherwise.
 item.emoji_button=bool(input.emoji_button,at+'.emoji_button')??item.style===2;
 item.min_length=integer(input.min_length,at+'.min_length',{min:0,max:4000,fallback:0});
 item.max_length=integer(input.max_length,at+'.max_length',{min:1,max:4000,fallback:4000});
 if(item.min_length>item.max_length)throw Error(`${at}.min_length cannot be larger than max_length.`);
 const prefill=text(input.value,at+'.value',{max:4000});if(prefill!==undefined&&prefill!==''){if(prefill.length>item.max_length)throw Error(`${at}.value is longer than max_length.`);item.value=prefill}
 return item;
};
// Radio groups (2–10 options, one answer) and checkbox groups (1–10 options, any number of answers).
const group=(input,at,ids)=>{
 const radio=input.type===21,least=radio?2:1;
 if(!Array.isArray(input.options)||input.options.length<least||input.options.length>10)throw Error(`${at}.options must contain ${least}–10 options.`);
 const item=select({...input,placeholder:undefined,disabled:undefined,min_values:radio?1:input.min_values,max_values:radio?1:input.max_values??input.options.length},at,ids,'modal');
 return {...item,type:input.type};
};
const modalField=(input,at,ids,label)=>{
 if(!plainObject(input))throw Error(`${at} must be an object.`);
 let item;
 if(input.type===4)return textInput(input,at,ids,label);
 if(input.disabled)throw Error(`${at} cannot be disabled in a modal.`);
 if(input.type===3)item=select(input,at,ids,'modal');
 else if(ENTITY_SELECTS.includes(input.type))item=entitySelect(input,at,ids,'modal');
 else if(input.type===21||input.type===22)item=group(input,at,ids);
 else if(input.type===23){item={type:23,custom_id:customId(input.custom_id,at)};unique(item.custom_id,ids,'modal');item.default=bool(input.default,at+'.default')??false}
 else throw Error(`${at}.type must be 3 (string select), 4 (text input), 5 (user select), 6 (role select), 8 (channel select), 21 (radio group), 22 (checkbox group) or 23 (checkbox).`);
 item.label=label;
 if(input.type!==23)item.required=bool(input.required,at+'.required')??(item.min_values>0);
 else if(input.required!==undefined)throw Error(`${at} is a single checkbox and cannot be required. Use a checkbox group with one option.`);
 return item;
};
export function validateModal(value){
 if(!plainObject(value))throw Error('A modal response needs custom_id, title and components.');
 const out={custom_id:customId(value.custom_id,'modal'),title:text(value.title,'modal.title',{min:1,max:45,required:true})};
 if(!Array.isArray(value.components)||value.components.length<1||value.components.length>5)throw Error('modal.components must contain 1–5 components.');
 const ids=new Set();
 out.components=value.components.map((part,r)=>{
  const where=`modal.components[${r}]`;
  if(plainObject(part)&&part.type===10)return {type:10,content:text(part.content,where+'.content',{min:1,max:2000,required:true})};
  if(plainObject(part)&&part.type===18){
   const label=text(part.label,where+'.label',{min:1,max:45,required:true}),description=text(part.description,where+'.description',{max:100});
   return {type:18,label,...(description?{description}:{}),component:modalField(part.component,where+'.component',ids,label)};
  }
  if(!plainObject(part)||part.type!==1||!Array.isArray(part.components)||part.components.length!==1)throw Error(`${where} must be a label (type 18) around one field, a text display (type 10), or an action row with exactly one text input.`);
  const input=part.components[0],at=where+'.components[0]';
  if(!plainObject(input)||input.type!==4)throw Error(`${at}.type must be 4 (text input). Put other fields in a label (type 18).`);
  return {type:1,components:[textInput(input,at,ids)]};
 });
 if(!modalFields(out).length)throw Error('A modal needs at least one field.');
 return out;
}
/** The fields of a validated modal, in order. */
export const modalFields=modal=>modal.components.map(part=>part.type===18?part.component:part.type===1?part.components[0]:null).filter(Boolean);
/** Whether a modal asks for something that only exists in a community. */
export const needsCommunity=modal=>modalFields(modal).some(input=>[6,8].includes(input.type));

// Checks submitted modal values against the modal the bot opened. Returns { custom_id: value }: text for text inputs and
// radio groups, a list for menus and checkbox groups, true or false for a checkbox. People, roles and channels stay as
// sent; the caller looks them up.
export function validateModalSubmission(modal,fields){
 if(!plainObject(fields))throw Error('Send the modal fields as an object.');
 const inputs=modalFields(modal),known=new Set(inputs.map(input=>input.custom_id));
 for(const key of Object.keys(fields))if(!known.has(key))throw Error('Unknown modal field.');
 const result={};
 for(const input of inputs){
  const sent=Object.hasOwn(fields,input.custom_id)?fields[input.custom_id]:undefined;
  if(input.type===23){if(sent!==undefined&&typeof sent!=='boolean')throw Error(`${input.label} must be ticked or not.`);result[input.custom_id]=sent===true;continue}
  if(input.type!==4){
   const values=sent===undefined||sent===null||sent===''?[]:Array.isArray(sent)?sent:[sent];
   if(values.length>25||values.some(item=>!['string','number'].includes(typeof item)))throw Error(`${input.label} has an invalid choice.`);
   const list=values.map(String),allowed=input.options&&new Set(input.options.map(option=>option.value));
   if(new Set(list).size!==list.length||allowed&&list.some(item=>!allowed.has(item)))throw Error(`${input.label} has an invalid choice.`);
   if(!list.length&&!input.required){result[input.custom_id]=input.type===21?null:[];continue}
   if(!list.length)throw Error(`${input.label} is required.`);
   if(list.length<input.min_values)throw Error(`${input.label}: choose at least ${input.min_values}.`);
   if(list.length>input.max_values)throw Error(`${input.label}: choose up to ${input.max_values}.`);
   result[input.custom_id]=input.type===21?list[0]:list;continue;
  }
  const raw=sent??'';
  if(typeof raw!=='string')throw Error(`${input.label} must be text.`);
  const value=input.style===1?raw.replace(/[\r\n]+/g,' '):raw.replace(/\r\n?/g,'\n');
  if(!value.trim()){if(input.required)throw Error(`${input.label} is required.`);result[input.custom_id]='';continue}
  if(value.length<input.min_length)throw Error(`${input.label} needs at least ${input.min_length} characters.`);
  if(value.length>input.max_length)throw Error(`${input.label} can be up to ${input.max_length} characters.`);
  result[input.custom_id]=value;
 }
 return result;
}

// allowed_mentions (Discord semantics). Returns null when omitted, which keeps the default mention behaviour.
export function validateAllowedMentions(value){
 if(value===undefined||value===null)return null;
 if(!plainObject(value))throw Error('allowed_mentions must be an object.');
 for(const key of Object.keys(value))if(!['parse','users','roles','replied_user'].includes(key))throw Error(`allowed_mentions.${key} is not supported. Use parse, users and roles.`);
 const parse=value.parse===undefined?[]:value.parse;
 if(!Array.isArray(parse)||parse.some(item=>!['users','roles','everyone'].includes(item))||new Set(parse).size!==parse.length)throw Error('allowed_mentions.parse may only contain "users", "roles" and "everyone", each once.');
 const ids=(list,key)=>{if(list===undefined)return undefined;if(!Array.isArray(list)||list.length>100||list.some(id=>!Number.isSafeInteger(Number(id))||Number(id)<=0||typeof id==='boolean'))throw Error(`allowed_mentions.${key} must be an array of up to 100 IDs.`);return [...new Set(list.map(Number))]};
 const users=ids(value.users,'users'),roles=ids(value.roles,'roles');
 if(users&&parse.includes('users'))throw Error('allowed_mentions cannot combine parse "users" with a users list.');
 if(roles&&parse.includes('roles'))throw Error('allowed_mentions cannot combine parse "roles" with a roles list.');
 if(value.replied_user!==undefined&&typeof value.replied_user!=='boolean')throw Error('allowed_mentions.replied_user must be true or false.');
 return {parse,users:users??null,roles:roles??null,repliedUser:value.replied_user??false};
}

// Resolves who a message actually notifies, given the mentions found in its text.
// Stored with the message as {users,roles,everyone}; an empty string in the database means "default rules".
export function notifyTargets(allowed,{userIds=[],roleIds=[],everyone=false}){
 if(!allowed)return null;
 return {
  users:allowed.parse.includes('users')?[...new Set(userIds)]:(allowed.users||[]).filter(id=>userIds.includes(id)),
  roles:allowed.parse.includes('roles')?[...new Set(roleIds)]:(allowed.roles||[]).filter(id=>roleIds.includes(id)),
  everyone:allowed.parse.includes('everyone')&&everyone
 };
}
