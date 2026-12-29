import {formatNumber} from './numbers.js';
import React from 'react';
import {categoryOptions} from './category-tree.js';
import {Check,Copy,Forward,Images,LayoutList,Plus,Settings,Shield,Ticket,Trash2,UserPlus,Webhook,X} from 'lucide-react';
import {AnnouncementIcon} from './announcement-icon.jsx';
import {ChannelIcon,ChannelIconEditor} from './channel-icon.jsx';
import {confirmChannelDeletion} from './channel-delete-confirm.jsx';
import {PermissionEditor,Switch,SyncNotice,usePermissions} from './channel-permissions.jsx';
import {SettingsShell} from './settings-shell.jsx';
import {WebhooksView} from './webhooks-view.jsx';
import {Twemoji} from './twemoji.jsx';
import {MootedSelect} from './mooted-select.jsx';
import {localDate} from './local-date.js';

const toast=(title,message,tone='success')=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title,message,tone}}));
const send=async(url,method,body,fallback)=>{
 const response=await fetch(url,{method,...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}),data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||fallback);
 return data;
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const day=value=>localDate(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});

/* Slowmode: seconds up to a minute, minutes up to an hour, then hours, each with its own share of the line. */
const toPosition=value=>value<=60?value/60*400:value<=3600?400+(value-60)/3540*450:850+(value-3600)/18000*150;
const toSeconds=position=>position<=400?Math.round(position/400*60):position<=850?Math.round((60+(position-400)/450*3540)/60)*60:Math.round((3600+(position-850)/150*18000)/3600)*3600;
const plural=(count,word)=>`${formatNumber(count)} ${word}${count===1?'':'s'}`;
const waitText=value=>!value?'Off':value<60?plural(value,'second'):value<3600?plural(Math.round(value/60),'minute'):plural(Math.round(value/3600),'hour');
const WAIT_TICKS=[[0,'Off'],[60,'1 minute'],[3600,'1 hour'],[21600,'6 hours']];

function Line({label,text,value,min=0,max,ticks,toLine=item=>item,fromLine=item=>item,onChange}){
 const at=item=>(toLine(item)-min)/(max-min)*100;
 return <div className="chset-line"><div className="chset-ticks">{ticks.map(([tick,name])=><button type="button" key={tick} tabIndex={-1} className={value===tick?'on':''} style={{'--at':`${at(tick)}%`}} onClick={()=>onChange(tick)}>{name}</button>)}</div>
  <input type="range" min={min} max={max} step="1" value={toLine(value)} aria-label={label} aria-valuetext={text} style={{'--fill':`${at(value)}%`}} onChange={event=>onChange(fromLine(Number(event.target.value)))}/></div>;
}
function Field({title,help,note,children}){return <section className="chset-field"><div className="chset-field-head"><h3>{title}</h3>{note&&<output>{note}</output>}</div>{help&&<p>{help}</p>}{children}</section>}
function Slowmode({title,help,value,onChange}){return <Field title={title} help={help} note={waitText(value)}><Line label={title} text={waitText(value)} value={value} max={1000} ticks={WAIT_TICKS} toLine={toPosition} fromLine={toSeconds} onChange={onChange}/></Field>}
function Toggle({title,help,checked,disabled,onChange}){return <div className="chset-row chset-field"><div><b>{title}</b><p>{help}</p></div><Switch label={title} checked={checked} disabled={disabled} onChange={onChange}/></div>}
function LongText({label,value,max,placeholder,onChange,rows=3}){return <div className="chset-textarea"><textarea aria-label={label} rows={rows} value={value} maxLength={max} placeholder={placeholder} onChange={event=>onChange(event.target.value)}/><small>{(max-value.length).toLocaleString('en-GB')}</small></div>}

const forumDraft=settings=>({guidelines:settings?.guidelines||'',tags:settings?.tags||[],requireTag:Boolean(settings?.requireTag),defaultLayout:settings?.defaultLayout||'list',hideAfterHours:Number(settings?.hideAfterHours)||72,defaultReaction:settings?.defaultReaction||'',postSlowmode:Number(settings?.postSlowmode)||0,messageSlowmode:Number(settings?.messageSlowmode)||0});
const BITRATES=[[32,'32 kbps, uses least data'],[64,'64 kbps, clear'],[96,'96 kbps, balanced'],[128,'128 kbps, high'],[256,'256 kbps, studio'],[384,'384 kbps, highest']];
const HIDE_AFTER=[[1,'1 hour'],[24,'24 hours'],[72,'3 days'],[168,'1 week']];
const REACTIONS=['👍','❤️','✅','🎉','💡'];

function ForumFields({value,onChange,media}){
 const [name,setName]=React.useState(''),[emoji,setEmoji]=React.useState('');
 const set=change=>onChange({...value,...change});
 const add=()=>{const tag=[emoji.trim(),name.trim()].filter(Boolean).join(' ');if(!name.trim()||value.tags.length>=20)return;if(!value.tags.some(item=>item.toLowerCase()===tag.toLowerCase()))set({tags:[...value.tags,tag]});setName('');setEmoji('')};
 return <>
  <Field title="Post guidelines" help="Shown to people before they post."><LongText label="Post guidelines" rows={5} value={value.guidelines} max={4096} placeholder="What is this channel for, and what belongs here?" onChange={guidelines=>set({guidelines})}/></Field>
  <Field title="Tags" note={`${value.tags.length} of 20`} help="People pick tags for their posts, so others can filter them.">
   {value.tags.length>0&&<div className="chset-chips">{value.tags.map(tag=><span key={tag}><Twemoji>{tag}</Twemoji><button type="button" aria-label={`Remove ${tag}`} onClick={()=>set({tags:value.tags.filter(item=>item!==tag)})}><X/></button></span>)}</div>}
   <div className="chset-inline"><input className="chset-input chset-emoji" aria-label="Emoji for the tag, optional" placeholder="😀" maxLength={12} value={emoji} onChange={event=>setEmoji(event.target.value)}/><input className="chset-input" aria-label="Tag name" placeholder="Tag name" maxLength={24} value={name} onChange={event=>setName(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();add()}}}/><button type="button" className="chset-button" disabled={!name.trim()||value.tags.length>=20} onClick={add}><Plus/>Add tag</button></div>
  </Field>
  <Toggle title="Require a tag" help="People must pick at least one tag before they can post." checked={value.requireTag} onChange={requireTag=>set({requireTag})}/>
  <Field title="Default reaction" help="Shown on every post, so people can react with one click.">
   <div className="chset-reactions">{['',...REACTIONS].map(item=><button type="button" key={item||'none'} aria-pressed={value.defaultReaction===item} className={value.defaultReaction===item?'on':''} onClick={()=>set({defaultReaction:item})}>{item?<Twemoji>{item}</Twemoji>:'None'}</button>)}<input className="chset-input chset-emoji" aria-label="Another emoji" placeholder="Other" value={['',...REACTIONS].includes(value.defaultReaction)?'':value.defaultReaction} onChange={event=>set({defaultReaction:Array.from(event.target.value).slice(0,4).join('')})}/></div>
  </Field>
  <Field title="How posts are shown" help="People can switch the layout for themselves.">
   <div className="chset-cards" role="radiogroup" aria-label="How posts are shown">{[['list','List','Best for text',LayoutList],['gallery','Gallery','Best for images',Images]].map(([id,label,help,Icon])=><button type="button" key={id} role="radio" aria-checked={value.defaultLayout===id} className={value.defaultLayout===id?'on':''} onClick={()=>set({defaultLayout:id})}><Icon/><span><b>{label}</b><small>{help}</small></span></button>)}</div>
  </Field>
  <Field title="Hide older posts" help="Posts with no new messages for this long move under older posts.">
   <div className="chset-segments" role="radiogroup" aria-label="Hide older posts">{HIDE_AFTER.map(([hours,label])=><button type="button" key={hours} role="radio" aria-checked={value.hideAfterHours===hours} className={value.hideAfterHours===hours?'on':''} onClick={()=>set({hideAfterHours:hours})}>{label}</button>)}</div>
  </Field>
  <Slowmode title={media?'Slowmode for posts':'Slowmode for new posts'} help="How long people wait before they can post again." value={value.postSlowmode} onChange={postSlowmode=>set({postSlowmode})}/>
  <Slowmode title="Slowmode for replies" help="How long people wait between messages inside a post." value={value.messageSlowmode} onChange={messageSlowmode=>set({messageSlowmode})}/>
 </>;
}

function Overview({channel,detail,draft,set,rules}){
 const kind=channel.kind,voice=kind==='voice',rates=BITRATES.some(([rate])=>rate===draft.voiceBitrate)?BITRATES:[...BITRATES,[draft.voiceBitrate,`${draft.voiceBitrate} kbps`]];
 return <>
  <ChannelIconEditor channel={channel}/>
  <Field title="Channel name"><input className="chset-input" aria-label="Channel name" value={draft.name} maxLength={100} onChange={event=>set({name:event.target.value})}/></Field>
  {kind==='link'?<Field title="Website address" help="Where people go when they open this channel."><input className="chset-input" type="url" aria-label="Website address" value={draft.linkUrl} placeholder="https://example.com" onChange={event=>set({linkUrl:event.target.value})}/></Field>
   :<Field title="Topic"><LongText label="Topic" value={draft.topic} max={1024} placeholder="Add a topic to this channel" onChange={topic=>set({topic})}/></Field>}
  <Field title="Category" help="The channel keeps its own permissions when you move it."><MootedSelect className="chset-select" ariaLabel="Category" value={draft.categoryId||''} onChange={event=>set({categoryId:Number(event.target.value)||null})}><option value="">No category</option>{categoryOptions(detail.categories).map(category=><option key={category.id} value={category.id}>{category.label}</option>)}</MootedSelect></Field>
  {kind==='text'&&<Slowmode title="Slowmode" help="How long people wait between messages. The Bypass slowmode permission skips it." value={draft.slowmode} onChange={slowmode=>set({slowmode})}/>}
  {kind==='text'&&<Toggle title="Announcement channel" help={rules?'The rules channel cannot be an announcement channel.':'Lets other servers follow this channel and get copies of what you publish, up to 10 times an hour.'} checked={draft.announcement} disabled={rules&&!draft.announcement} onChange={announcement=>set({announcement})}/>}
  {voice&&<Field title="User limit" note={String(draft.voiceUserLimit||'No limit')} help="People who can move members can still join when it is full."><Line label="User limit" text={String(draft.voiceUserLimit||'No limit')} value={draft.voiceUserLimit} max={99} ticks={[[0,'No limit'],[25,'25'],[50,'50'],[75,'75'],[99,'99']]} onChange={voiceUserLimit=>set({voiceUserLimit})}/></Field>}
  {voice&&<Field title="Sound quality" help="Higher sounds better but uses more data for everyone in the channel."><MootedSelect className="chset-select" ariaLabel="Sound quality" value={draft.voiceBitrate} onChange={event=>set({voiceBitrate:Number(event.target.value)})}>{rates.map(([rate,label])=><option key={rate} value={rate}>{label}</option>)}</MootedSelect></Field>}
  {kind==='forum'&&<ForumFields value={draft.forum} media={channel.media} onChange={forum=>set({forum})}/>}
  <Toggle title="Content warning" help="People see a notice about mature content before they open this channel." checked={draft.mature} onChange={mature=>set({mature})}/>
 </>;
}

const usesText=invite=>invite.maxUses?`used ${invite.uses} of ${invite.maxUses} times`:invite.uses?`used ${plural(invite.uses,'time')}`:'not used yet';
function Invites({channel,detail,Avatar}){
 const [invites,setInvites]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[copied,setCopied]=React.useState('');
 const [days,setDays]=React.useState(7),[uses,setUses]=React.useState(0),[temporary,setTemporary]=React.useState(false);
 const mayCreate=detail.community.owner||detail.permissions?.administrator||detail.permissions?.createInvites,url=`/api/communities/${detail.community.id}/invites`;
 const load=React.useCallback(()=>send(url,'GET',undefined,'Could not load the invites.').then(data=>{setInvites((data.invites||[]).filter(invite=>String(invite.channelId)===String(channel.id)));setError('')}).catch(cause=>setError(cause.message)),[url,channel.id]);
 React.useEffect(()=>{load()},[load]);
 const copy=async(code,quiet)=>{try{await navigator.clipboard.writeText(`${location.origin}/invite/${code}`);setCopied(code);setTimeout(()=>setCopied(value=>value===code?'':value),1500)}catch{if(!quiet)setError('Could not copy the link.')}};
 const create=async()=>{setBusy(true);setError('');try{const made=await send(`/api/communities/${detail.community.id}/invite`,'POST',{expiresDays:days,maxUses:uses,temporary,channelId:channel.id},'Could not create the invite.');await load();await copy(made.code,true)}catch(cause){setError(cause.message)}finally{setBusy(false)}};
 const revoke=async invite=>{setError('');try{await send(`${url}/${invite.id}`,'DELETE',undefined,'Could not remove the invite.');setInvites(items=>items.filter(item=>item.id!==invite.id))}catch(cause){setError(cause.message)}};
 return <>
  <p className="chset-lead">Links that bring people straight to this channel.</p>
  {mayCreate&&<section className="chset-card">
   <div className="chset-inline"><label>Expires after<MootedSelect className="chset-select" ariaLabel="Expires after" value={days} onChange={event=>setDays(Number(event.target.value))}>{[[1,'1 day'],[7,'7 days'],[30,'30 days'],[0,'Never']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</MootedSelect></label><label>Can be used<MootedSelect className="chset-select" ariaLabel="Can be used" value={uses} onChange={event=>setUses(Number(event.target.value))}>{[[0,'Any number of times'],[1,'Once'],[5,'5 times'],[10,'10 times'],[25,'25 times'],[100,'100 times']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</MootedSelect></label></div>
   <div className="chset-row"><div><b>Temporary membership</b><p>People leave the server when they disconnect, unless they are given a role.</p></div><Switch label="Temporary membership" checked={temporary} onChange={setTemporary}/></div>
   <button type="button" className="chset-button primary" disabled={busy} onClick={create}>{busy?'Creating…':'Create invite'}</button>
  </section>}
  {error&&<p className="chset-error" role="alert">{error}</p>}
  {invites&&!invites.length&&<div className="chset-none"><UserPlus/><b>No invite links</b><p>This channel does not have any invite links yet.</p></div>}
  {invites?.length>0&&<div className="chset-list">{invites.map(invite=><article key={invite.id}><Avatar user={{displayName:invite.inviterName||'Unknown',avatarUrl:invite.inviterAvatar}} className="chset-face large"/><div><b>{invite.code}</b><small>{[`By ${invite.inviterName||'someone who left'}`,usesText(invite),invite.expiresAt?`expires ${day(invite.expiresAt)}`:'never expires',...(invite.temporary?['temporary']:[])].join(' · ')}</small></div><button type="button" className="chset-button" onClick={()=>copy(invite.code)}>{copied===invite.code?<Check/>:<Copy/>}{copied===invite.code?'Copied':'Copy'}</button><button type="button" className="chset-icon-button danger" aria-label={`Remove invite ${invite.code}`} title="Remove invite" onClick={()=>revoke(invite)}><Trash2/></button></article>)}</div>}
 </>;
}

// Webhooks and followed channels come from the same request.
function Integrations({view,channel,detail}){
 const [webhooks,setWebhooks]=React.useState(null),[follows,setFollows]=React.useState([]),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const hooksUrl=`/api/communities/${detail.community.id}/webhooks`,targets=detail.channels.filter(item=>['text','rules','announcement'].includes(item.kind)||item.announcement);
 const load=React.useCallback(()=>send(`/api/channels/${channel.id}/integrations`,'GET',undefined,'Could not load this page.').then(data=>{setWebhooks(data.webhooks||[]);setFollows(data.follows||[]);setError('')}).catch(cause=>setError(cause.message)),[channel.id]);
 React.useEffect(()=>{load()},[load]);
 const attempt=async(work,after=load)=>{setBusy(true);setError('');try{await work();await after()}catch(cause){await load();setError(cause.message)}finally{setBusy(false)}};
 if(!webhooks)return error?<p className="chset-error" role="alert">{error}</p>:<p className="chset-empty">Loading…</p>;
 if(view==='webhooks')return <WebhooksView channel={channel} detail={detail} webhooks={webhooks} setWebhooks={setWebhooks} textChannels={targets} busy={busy} error={error} Select={MootedSelect}
  onCreate={()=>attempt(()=>send(hooksUrl,'POST',{name:'Mooted Webhook',channelId:channel.id},'Could not create the webhook.'))}
  onUpdate={(webhook,changes)=>{const next={...webhook,...changes};setWebhooks(items=>items.map(item=>item.id===webhook.id?next:item));attempt(()=>send(`${hooksUrl}/${webhook.id}`,'PATCH',{name:next.name,channelId:next.channelId},'Could not update the webhook.'),()=>{})}}
  onRemove={id=>attempt(()=>send(`${hooksUrl}/${id}`,'DELETE',undefined,'Could not delete the webhook.'))}/>;
 const unfollow=follow=>attempt(async()=>{await send(`/api/channels/${channel.id}/integrations/follows/${follow.sourceChannelId}`,'DELETE',undefined,'Could not unfollow the channel.');toast('Channel unfollowed',`Updates will no longer be posted in #${channel.name}.`)});
 return <>
  <p className="chset-lead">Announcement channels from other servers that post their updates here.</p>
  {error&&<p className="chset-error" role="alert">{error}</p>}
  {follows.length?<div className="chset-list">{follows.map(follow=><article key={follow.sourceChannelId}><span className="chset-server">{follow.sourceCommunityIconUrl?<img src={follow.sourceCommunityIconUrl} alt=""/>:follow.sourceCommunityName.slice(0,2).toUpperCase()}</span><div><b>{follow.sourceCommunityName}</b><small>#{follow.sourceChannelName} · followed {day(follow.createdAt)}</small></div><button type="button" className="chset-button" disabled={busy} onClick={()=>unfollow(follow)}>Unfollow</button></article>)}</div>
   :<div className="chset-none"><AnnouncementIcon/><b>Not following any channels</b><p>Open an announcement channel in another server and choose Follow to get its updates here.</p></div>}
 </>;
}

export function ChannelSettings({channel,detail,userId,Avatar,onClose,onDone}){
 const rules=Number(detail.community.settings?.rulesChannelId)===Number(channel.id),power=detail.permissions||{},owner=detail.community.owner||power.administrator;
 const posts=['text','rules','announcement'].includes(channel.kind)||channel.announcement||rules;
 const [saved,setSaved]=React.useState(()=>({name:channel.name,topic:channel.topic||'',slowmode:channel.slowmode||0,mature:Boolean(channel.mature),announcement:Boolean(channel.announcement),categoryId:channel.categoryId||null,...(channel.kind==='voice'?{voiceUserLimit:channel.voiceUserLimit||0,voiceBitrate:channel.voiceBitrate||96}:{}),...(channel.kind==='link'?{linkUrl:channel.linkUrl||''}:{}),...(channel.kind==='forum'?{forum:forumDraft(channel.forum)}:{})}));
 const [draft,setDraft]=React.useState(saved),[tab,setTab]=React.useState('overview'),[target,setTarget]=React.useState(null),[saving,setSaving]=React.useState(false),[error,setError]=React.useState('');
 const [sync,setSync]=React.useState(null),[syncing,setSyncing]=React.useState(false);
 const permissions=usePermissions(`/api/channels/${channel.id}`,{detail,userId});
 const loadSync=React.useCallback(()=>fetch(`/api/channels/${channel.id}/permission-sync`).then(response=>response.ok?response.json():null).then(setSync).catch(()=>{}),[channel.id]);
 React.useEffect(()=>{loadSync()},[loadSync]);
 const changed=Object.keys(draft).filter(key=>!same(draft[key],saved[key])),dirty=changed.length>0||permissions.dirty;
 const save=async()=>{
  setSaving(true);setError('');
  try{
   const {forum,...basic}=Object.fromEntries(changed.map(key=>[key,typeof draft[key]==='string'?draft[key].trim():draft[key]]));
   if(Object.keys(basic).length)await send(`/api/channels/${channel.id}`,'PATCH',basic,'Could not save the channel.');
   if(forum)await send(`/api/channels/${channel.id}/forum-settings`,'PATCH',forum,'Could not save the forum settings.');
   const next={...draft,...basic};setSaved(next);setDraft(next);
   if(permissions.dirty)await permissions.save();
   await loadSync();return true;
  }catch(cause){setError(cause.message||'Could not save the channel.');return false}finally{setSaving(false)}
 };
 const syncNow=async()=>{setSyncing(true);setError('');try{const state=await send(`/api/channels/${channel.id}/permission-sync`,'POST',undefined,'Could not sync the permissions.');await permissions.load();setSync(state);toast('Permissions synced',`#${saved.name} now matches ${state.category?.name||'its category'}.`)}catch(cause){setError(cause.message)}finally{setSyncing(false)}};
 const remove=async()=>{if(!await confirmChannelDeletion({...channel,name:saved.name}))return;try{await send(`/api/channels/${channel.id}`,'DELETE',undefined,'Could not delete this channel.');onDone()}catch(cause){setError(cause.message)}};
 const tabs=[
  {id:'overview',label:'Overview',icon:Settings},
  {id:'permissions',label:'Permissions',icon:Shield},
  ...(channel.kind!=='link'&&(owner||power.createInvites||power.manageCommunity)?[{id:'invites',label:'Invites',icon:Ticket}]:[]),
  ...(posts&&(owner||power.manageWebhooks)?[{id:'webhooks',label:'Webhooks',icon:Webhook},{id:'follows',label:'Followed channels',icon:Forward}]:[]),
 ];
 return <SettingsShell label="Channel settings" icon={<ChannelIcon channel={channel} rules={rules}/>} name={saved.name} tabs={tabs} tab={tab} onTab={id=>{setTab(id);setError('')}} title={tabs.find(item=>item.id===tab)?.label}
  dirty={dirty} saving={saving} error={error} canSave={Boolean(draft.name.trim())} onSave={save} onReset={()=>{setDraft(saved);permissions.reset();setError('')}} onDelete={remove} deleteLabel="Delete channel" onClose={onClose}>
  {tab==='overview'?<Overview channel={channel} detail={detail} draft={draft} rules={rules} set={change=>setDraft(current=>({...current,...change}))}/>
   :tab==='permissions'?<PermissionEditor permissions={permissions} detail={detail} Avatar={Avatar} kind={channel.kind} selected={target} onSelect={setTarget} sync={<SyncNotice state={sync} busy={syncing||permissions.dirty} onSync={syncNow}/>}/>
   :tab==='invites'?<Invites channel={channel} detail={detail} Avatar={Avatar}/>
   :<Integrations key={tab} view={tab} channel={{...channel,name:saved.name}} detail={detail}/>}
 </SettingsShell>;
}
