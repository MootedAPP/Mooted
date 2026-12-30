// Server settings: AutoMod rules.
import React from 'react';
import {Hash, ShieldCheck, CircleCheck, Plus, Trash2, Clock3} from 'lucide-react';
import {MootedSelect} from '../mooted-select.jsx';

const autoModRuleInitial={id:"",name:"Block Custom Words",enabled:true,common:{insults:false,sexual:false,profanity:false},keywords:[],allowList:[],spam:false,mentionSpam:false,mentionLimit:5,blockMessage:true,customMessage:"",alertChannelId:"",timeoutEnabled:false,timeoutMinutes:10,exemptRoleIds:[],exemptChannelIds:[]};

export function AutoModRulesSettings({detail,value,onSave,onManageRoles}){
  const legacy=value&&!Array.isArray(value.rules)&&value.enabled&&(value.keywords?.length||value.spam||value.mentionSpam)?[{...autoModRuleInitial,...value,id:"legacy-rule",name:"AutoMod Protection"}]:[];
  const [rules,setRules]=React.useState(()=>value?.rules||legacy),[editing,setEditing]=React.useState(null),[saved,setSaved]=React.useState("");
  React.useEffect(()=>{if(!editing)setRules(value?.rules||legacy)},[value]);
  const textChannels=detail.channels.filter(channel=>channel.kind==="text");
  const saving=React.useRef(false);
  const persist=async next=>{
    if(saving.current)return false;
    saving.current=true;
    setSaved("Saving…");
    try{
      await onSave({enabled:true,rules:next});
      setRules(next);
      setSaved("Saved");
      return true;
    }catch(error){setSaved(error.message);return false}
    finally{saving.current=false}
  };
  const createRule=()=>setEditing({...autoModRuleInitial,id:`rule-${Date.now()}`});
  const saveRule=async()=>{
    if(!valid)return;
    const clean=items=>items.flatMap(item=>item.split(",")).map(item=>item.trim()).filter(Boolean);
    const rule={...editing,keywords:clean(editing.keywords),allowList:clean(editing.allowList)};
    const next=rules.some(item=>item.id===rule.id)?rules.map(item=>item.id===rule.id?rule:item):[...rules,rule];
    if(await persist(next))setEditing(current=>current?.id===rule.id?null:current);
  };
  const set=(key,next)=>setEditing(current=>({...current,[key]:next}));
  const toggleList=(key,id)=>setEditing(current=>({...current,[key]:current[key].map(Number).includes(Number(id))?current[key].filter(item=>Number(item)!==Number(id)):[...current[key],Number(id)]}));
  const openRule=rule=>setEditing({...autoModRuleInitial,...rule,common:{...autoModRuleInitial.common,...rule.common}});
  const ruleList=<section className="automod-rule-home"><header><div><h2>Rules</h2><p>Each rule blocks its own words, spam or mention limits. Use the switch to turn a rule on or off.</p></div>{onManageRoles&&<button className="automod-manage-roles" onClick={onManageRoles}>Manage roles</button>}<button onClick={createRule}><Plus/> Create Rule</button></header>{rules.length?<div className="automod-rule-list">{rules.map(rule=><article key={rule.id}><button className="automod-rule-copy" onClick={()=>openRule(rule)}><b>{rule.name}</b><small>{rule.keywords?.length||0} blocked phrase{rule.keywords?.length===1?"":"s"}{Object.values(rule.common||{}).some(Boolean)?" · common filters":""}{rule.spam?" · spam":""}{rule.mentionSpam?" · mentions":""}</small></button><button className="automod-rule-edit" onClick={()=>openRule(rule)}>Edit</button><label className="mooted-toggle" title={rule.enabled!==false?"Turn rule off":"Turn rule on"}><input type="checkbox" aria-label={`Enable ${rule.name}`} checked={rule.enabled!==false} onChange={e=>persist(rules.map(item=>item.id===rule.id?{...item,enabled:e.target.checked}:item))}/><span/></label><button className="automod-rule-delete" title="Delete rule" onClick={()=>persist(rules.filter(item=>item.id!==rule.id))}><Trash2/></button></article>)}</div>:<div className="automod-empty"><h3>No AutoMod rules yet</h3><p>Create a rule to start blocking unwanted messages.</p></div>}<footer role="status">{saved}</footer></section>;
  if(!editing)return ruleList;
  const valid=editing.name.trim()&&(editing.keywords.some(item=>item.trim())||editing.spam||editing.mentionSpam||Object.values(editing.common||{}).some(Boolean));
  return <>{ruleList}<section className="automod-rule-editor"><header><h3>{rules.some(rule=>rule.id===editing.id)?"Edit rule":"New rule"}</h3><div><label>RULE NAME<input value={editing.name} maxLength="80" onChange={e=>set("name",e.target.value)}/></label><label className="mooted-toggle"><input type="checkbox" checked={editing.enabled} onChange={e=>set("enabled",e.target.checked)}/><span/></label></div></header>
    <div className="automod-step"><b className="automod-step-number">1</b><section><h3>Choose what to block</h3><textarea value={editing.keywords.join("\n")} onChange={e=>set("keywords",e.target.value.split(/[\n,]/).map(item=>item.trim()).filter(Boolean).slice(0,1000))} placeholder="Enter words or phrases, one per line"/><small>Use <strong>*</strong> at the beginning or end for partial matching.</small><div className="automod-simple-options">{[["insults","Insults","Common insults and name-calling"],["sexual","Sexual content","Common explicit and sexual terms"],["profanity","Profanity","Common swear words"]].map(([key,label,help])=><label key={key}><input type="checkbox" checked={Boolean(editing.common?.[key])} onChange={e=>set("common",{...autoModRuleInitial.common,...editing.common,[key]:e.target.checked})}/><span><b>{label}</b><small>{help}</small></span></label>)}<label><input type="checkbox" checked={editing.spam} onChange={e=>set("spam",e.target.checked)}/><span><b>Spam content</b><small>Repeated text, links, invites, and scam patterns</small></span></label><label><input type="checkbox" checked={editing.mentionSpam} onChange={e=>set("mentionSpam",e.target.checked)}/><span><b>Mention spam</b><small>Block messages over {editing.mentionLimit} mentions</small></span></label></div><label className="automod-inline-field"><span>Mention limit · {editing.mentionLimit}<small>Used when mention spam is checked.</small></span><input type="range" min="1" max="50" value={editing.mentionLimit} onChange={e=>set("mentionLimit",Number(e.target.value))}/></label><label className="automod-inline-field"><span>Allowed words and phrases <small>(optional)</small></span><textarea value={editing.allowList.join("\n")} onChange={e=>set("allowList",e.target.value.split(/[\n,]/).map(item=>item.trim()).filter(Boolean).slice(0,100))} placeholder="Words that should never trigger this rule"/></label></section></div>
    <div className="automod-step"><b className="automod-step-number">2</b><section><h3>Choose a response</h3><label className="automod-response active"><ShieldCheck/><span><b>Block message</b><small>Stops matching messages from being posted.</small></span><CircleCheck/></label><div className="automod-response automod-response-select"><Hash/><span><b>Send alert</b><small>Send the flagged message to a moderator channel.</small></span><MootedSelect ariaLabel="Alert channel" value={editing.alertChannelId?String(editing.alertChannelId):""} onChange={e=>set("alertChannelId",e.target.value?Number(e.target.value):"")}><option value="">Don't send alerts</option>{textChannels.map(channel=><option value={String(channel.id)} key={channel.id}>#{channel.name}</option>)}</MootedSelect></div><div className="automod-response automod-response-select"><Clock3/><span><b>Time out member</b><small>Temporarily stop the member from messaging.</small></span><MootedSelect ariaLabel="Timeout length" value={editing.timeoutEnabled?String(editing.timeoutMinutes):"off"} onChange={e=>e.target.value==="off"?set("timeoutEnabled",false):setEditing(current=>({...current,timeoutEnabled:true,timeoutMinutes:Number(e.target.value)}))}><option value="off">Don't time out</option><option value="1">1 minute</option><option value="10">10 minutes</option><option value="60">1 hour</option><option value="1440">1 day</option></MootedSelect></div><label className="automod-inline-field"><span>Custom blocked message <small>(optional)</small></span><input value={editing.customMessage} maxLength="150" onChange={e=>set("customMessage",e.target.value)} placeholder="Your message was blocked by AutoMod."/></label></section></div>
    <div className="automod-step"><b className="automod-step-number">3</b><section><h3>Exempt roles or channels <small>(optional)</small></h3><p>Admins and members with Manage Server are always exempt.</p><div className="automod-exempt"><div><b>ROLES</b>{detail.roles.filter(role=>role.name!=="@everyone").map(role=><label key={role.id}><input type="checkbox" checked={editing.exemptRoleIds.map(Number).includes(Number(role.id))} onChange={()=>toggleList("exemptRoleIds",role.id)}/><i style={{background:role.color||"#8d8994"}}/>{role.name}</label>)}</div><div><b>CHANNELS</b>{detail.channels.filter(channel=>["text","forum"].includes(channel.kind)).map(channel=><label key={channel.id}><input type="checkbox" checked={editing.exemptChannelIds.map(Number).includes(Number(channel.id))} onChange={()=>toggleList("exemptChannelIds",channel.id)}/><Hash/>{channel.name}</label>)}</div></div></section></div>
    <footer><button onClick={()=>setEditing(null)}>Cancel</button><button disabled={!valid} onClick={saveRule}>Save Rule</button></footer>
  </section></>;
}
