import React from 'react';

const toast=detail=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail}));

// Where you stand with someone (loading, none, sending, pending, incoming, cancelling, friends or self) and the actions for it.
// Shared by the full profile and the profile sidebar in direct messages.
export function useFriendship(member){
  const [friendState,setFriendState]=React.useState('loading'),[friendRequest,setFriendRequest]=React.useState(null),[since,setSince]=React.useState(null);
  React.useEffect(()=>{
    let active=true,revision=0;
    setFriendState('loading');setFriendRequest(null);setSince(null);
    if(!member||member.self||member.bot){setFriendState('self');return()=>{active=false}}
    const refresh=()=>{
      const request=++revision;
      fetch('/api/friends').then(response=>{if(!response.ok)throw Error('Friend status unavailable');return response.json()}).then(data=>{
        if(!active||request!==revision)return;
        const same=item=>String(item.userId??item.id)===String(member.id),outgoing=data.outgoing?.find(same),incoming=data.incoming?.find(same);
        const friend=data.friends?.find(same);setSince(friend?.friendsSince||null);
        if(friend){setFriendState('friends');setFriendRequest(null)}
        else if(incoming){setFriendState('incoming');setFriendRequest({...incoming,direction:'incoming'})}
        else if(outgoing){setFriendState('pending');setFriendRequest({...outgoing,direction:'outgoing'})}
        else{setFriendState('none');setFriendRequest(null)}
      }).catch(()=>{});
    };
    refresh();window.addEventListener('mooted-friends-updated',refresh);
    return()=>{active=false;window.removeEventListener('mooted-friends-updated',refresh)};
  },[member?.id,member?.self,member?.bot]);
  const addFriend=async()=>{
    // They already asked: asking back makes you friends.
    if(member.bot||!['none','incoming'].includes(friendState))return;
    setFriendState('sending');
    const response=await fetch('/api/friends/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:member.username})}),data=await response.json().catch(()=>({}));
    if(response.ok){
      if(data.accepted)window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}));
      setFriendState(data.accepted?'friends':'pending');setFriendRequest(data.request?{...data.request,direction:'outgoing'}:null);
    }else if(/already friends/i.test(data.error||''))setFriendState('friends');
    else if(/already pending/i.test(data.error||''))setFriendState('pending');
    else setFriendState('none');
    toast({title:response.ok?(data.accepted?'Friend added':'Friend request sent'):'Could not add friend',message:response.ok?(data.accepted?`${member.displayName} is now your friend.`:`Sent to ${member.displayName}.`):data.error||'Try again later.',tone:response.ok?'success':'warning'});
  };
  const cancelFriendRequest=async()=>{
    if(friendState!=='pending'||!friendRequest?.id)return;
    setFriendState('cancelling');
    const response=await fetch(`/api/friends/requests/${friendRequest.id}`,{method:'DELETE'});
    if(response.ok){setFriendState('none');setFriendRequest(null);toast({title:'Friend request cancelled',tone:'success'})}
    else{setFriendState('pending');toast({title:'Could not cancel friend request',message:'Try again later.',tone:'warning'})}
  };
  const removeFriend=async()=>{
    const response=await fetch(`/api/friends/${member.id}`,{method:'DELETE'}).catch(()=>null);
    if(!response?.ok)throw Error('Could not remove them. Try again.');
    setFriendState('none');window.dispatchEvent(new Event('mooted-friends-updated'));toast({title:'Friend removed',tone:'success'});
  };
  return {friendsSince:friendState==='friends'?since:null,friendState,friendRequest,addFriend,cancelFriendRequest,removeFriend};
}
