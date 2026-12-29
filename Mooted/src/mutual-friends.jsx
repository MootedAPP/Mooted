import React from 'react';
import {ChevronRight,Users} from 'lucide-react';
import './mutual-servers.css';

const cache=new Map();
function loadMutualFriends(userId){
 const key=String(userId),hit=cache.get(key);
 if(hit&&Date.now()-hit.time<60000)return hit.promise;
 const promise=fetch('/api/users/'+encodeURIComponent(userId)+'/mutual-friends').then(async r=>{if(!r.ok)throw Error('Could not load mutual friends.');return (await r.json()).friends||[]}).catch(error=>{cache.delete(key);throw error});
 cache.set(key,{time:Date.now(),promise});
 return promise;
}

export function useMutualFriends(userId,enabled=true){
 const [state,setState]=React.useState({friends:[],loading:Boolean(userId&&enabled),error:''});
 React.useEffect(()=>{
  if(!userId||!enabled){setState({friends:[],loading:false,error:''});return}
  let active=true;setState(value=>({...value,loading:true,error:''}));
  loadMutualFriends(userId).then(friends=>{if(active)setState({friends,loading:false,error:''})}).catch(error=>{if(active)setState({friends:[],loading:false,error:error.message})});
  return()=>{active=false};
 },[userId,enabled]);
 return state;
}

export function MutualFriendsScreen({state,onOpen}){
 const {friends,loading,error}=state;
 if(loading)return <p className="full-profile-mutual-status" role="status">Loading mutual friends…</p>;
 if(error)return <p className="full-profile-mutual-status" role="alert">{error}</p>;
 if(!friends.length)return <div className="full-profile-empty"><Users/><b>No mutual friends yet</b><p>Friends you have in common will appear here.</p></div>;
 return <div className="full-profile-mutual-list" aria-label="Mutual friends">
  {friends.map(friend=><button type="button" key={friend.id} onClick={()=>onOpen?.(friend)}>
   {friend.avatarUrl?<img src={friend.avatarUrl} alt="" style={{borderRadius:'50%'}}/>:<i style={{borderRadius:'50%'}}>{(friend.displayName||friend.username||'?').slice(0,2).toUpperCase()}</i>}
   <span>{friend.displayName||friend.username}{friend.username&&friend.displayName!==friend.username&&<small style={{display:'block',opacity:.65,fontSize:'11px',fontWeight:500}}>{friend.username}</small>}</span><span aria-hidden="true"><ChevronRight size={18}/></span>
  </button>)}
 </div>;
}
