import {EmojiText} from './emoji-text.jsx';
import {localDate} from './local-date.js';
import {findMessageMatches,parseMessageSearch} from './message-search.js';
import React from 'react';
import {Search,X,MessageCircle} from 'lucide-react';

export function MobileChannelSearch({communityId,channel,user,members}){
 const [query,setQuery]=React.useState(''),[messages,setMessages]=React.useState([]),[loading,setLoading]=React.useState(true),[error,setError]=React.useState('');
 React.useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');fetch(`/api/communities/${communityId}/messages?channelId=${encodeURIComponent(channel.id)}`,{signal:controller.signal}).then(async response=>{const data=await response.json();if(!response.ok)throw Error(data.error||'Could not search this channel.');setMessages((data.messages||[]).filter(message=>String(message.channelId)===String(channel.id)))}).catch(error=>{if(error.name!=='AbortError')setError(error.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[communityId,channel.id]);
 const results=React.useMemo(()=>query.trim()
  ? findMessageMatches(messages,parseMessageSearch(query),{members,user}) : [],[query,messages,members,user]);
 return <div className="mobile-channel-search">
  <label><Search/><input type="search" enterKeyHint="search" aria-label={`Search in ${channel.name}`} placeholder={`Search in #${channel.name}`} value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X/></button>}</label>
  <div aria-live="polite" className="mobile-channel-search-summary">{loading?'Loading messages…':error||(!query.trim()?'Search recent messages or names in this channel.':`${results.length} ${results.length===1?'result':'results'}`)}</div>
  {results.slice(0,100).map(message=><article key={message.id}><div className="mobile-search-avatar">{message.avatarUrl?<img src={message.avatarUrl} alt=""/>:<MessageCircle/>}</div><div><header><b>{message.displayName||message.username}</b><time>{localDate(message.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short'})}</time></header><p>{message.content?<EmojiText text={message.content}/>:'Attachment'}</p></div></article>)}
  {!loading&&!error&&query.trim()&&!results.length&&<div className="mobile-channel-search-empty"><Search/><b>No matching messages</b><p>Try another word or a member’s name.</p></div>}
 </div>;
}
