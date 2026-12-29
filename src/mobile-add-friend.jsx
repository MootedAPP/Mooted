import React from 'react';
import {Check,EllipsisVertical,X} from 'lucide-react';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';

// Mobile "Add friend" sheet: send a request by username and answer incoming requests.
export function MobileAddFriendSheet({incoming=[],onClose,onSend,onAccept,onIgnore,renderAvatar}){
  const [name,setName]=React.useState(''),[busy,setBusy]=React.useState(false),[feedback,setFeedback]=React.useState(null),[menu,setMenu]=React.useState(null),[working,setWorking]=React.useState(null);
  const pending=React.useRef(false),mobile=useMobileAppSheet();
  React.useEffect(()=>{if(menu===null)return;const close=event=>{if(!event.target.closest?.('.mobile-add-friend-menu,.mobile-add-friend-more'))setMenu(null)};document.addEventListener('pointerdown',close,true);return()=>document.removeEventListener('pointerdown',close,true)},[menu]);// capture: MobileAppSheet stops pointerdown from bubbling out of the sheet
  const submit=async event=>{
    event.preventDefault();
    const username=name.trim();
    if(!username||pending.current)return;
    pending.current=true;setBusy(true);setFeedback(null);
    try{const result=await onSend(username);setName('');if(result?.accepted){onClose();return}setFeedback({tone:'success',text:'Friend request sent.'})}
    catch(error){setFeedback({tone:'error',text:error.message||'Could not send that friend request.'})}
    finally{pending.current=false;setBusy(false)}
  };
  const answer=async(item,accept)=>{
    setMenu(null);setWorking(item.id);setFeedback(null);
    try{await (accept?onAccept:onIgnore)(item);if(accept)setFeedback({tone:'success',text:`You and ${item.displayName||item.username} are now friends.`})}
    catch(error){setFeedback({tone:'error',text:error.message||'Could not update that friend request.'})}
    finally{setWorking(null)}
  };
  if(!mobile)return null;
  return <MobileAppSheet title="Add friend" kind="add-friend" header={false} onClose={onClose}>
    <div className="mobile-add-friend">
      <header><h2>Add friend</h2><button type="button" aria-label="Close" onClick={onClose}><X/></button></header>
      <form onSubmit={submit}>
        <input aria-label="Friend username" value={name} onChange={event=>{setName(event.target.value.toLowerCase());setFeedback(null)}} placeholder="Enter a username" autoCapitalize="none" autoCorrect="off" spellCheck="false" enterKeyHint="send"/>
        <button type="submit" disabled={!name.trim()||busy}>{busy?'Sending…':'Send request'}</button>
        {feedback&&<p className={`mobile-add-friend-feedback ${feedback.tone}`} role={feedback.tone==='error'?'alert':'status'}>{feedback.text}</p>}
      </form>
      {incoming.length>0&&<section>
        <h3>Incoming friend requests ({incoming.length})</h3>
        {incoming.map(item=><div className="mobile-add-friend-request" key={item.id}>
          {renderAvatar(item)}
          <span><b>{item.displayName||item.username}</b><small>Incoming friend request</small></span>
          <button type="button" className="mobile-add-friend-more" aria-label={`Options for ${item.displayName||item.username}`} aria-haspopup="menu" aria-expanded={menu===item.id} disabled={working===item.id} onClick={()=>setMenu(value=>value===item.id?null:item.id)}><EllipsisVertical/></button>
          {menu===item.id&&<div className="mobile-add-friend-menu" role="menu"><button type="button" role="menuitem" onClick={()=>answer(item,true)}><Check/>Accept</button><button type="button" role="menuitem" className="danger" onClick={()=>answer(item,false)}><X/>Ignore</button></div>}
        </div>)}
      </section>}
    </div>
  </MobileAppSheet>;
}
