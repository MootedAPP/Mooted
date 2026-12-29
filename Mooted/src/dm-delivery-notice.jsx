import React from 'react';
import {Eye} from 'lucide-react';
import './dm-delivery-notice.css';
export function DmDeliveryNotice({failure,user,onDismiss,failedMessage}){
 const reason=String(failure.reason||''),explanation=/connection|network|fetch/i.test(reason)?'Mooted could not reach the server. Check your internet connection, then try sending your message again.':/cannot be sent|cannot be created|blocked/i.test(reason)?'Direct messaging is unavailable between these accounts. A block or a change in access can prevent delivery. Mooted does not reveal another person’s block settings.':/restriction|restricted|suspend|limited/i.test(reason)?'Your account currently has a messaging restriction. Check your account standing in Settings for details before trying again.':/image|upload|file|large|size/i.test(reason)?'The attachment could not be delivered. Check its size and file type, then choose the file again and retry.':'The server did not accept this message. The conversation may no longer be available, or there may be a temporary connection or account issue. Try again in a moment.';
 return <div className="dm-delivery-notice" role="status">{failedMessage}<article className="dm-message dm-message-rich dm-system-message"><span className="dm-avatar dm-delivery-avatar system"><img src="/mooted-profile-logo.png" alt=""/></span><div className="dm-message-content"><header><b>Mooted</b><span className="dm-system-label">SYSTEM</span><time>{new Date(failure.time).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</time></header><p>Your message could not be delivered. {explanation}</p><small><Eye/>Only you can see this · <button type="button" onClick={onDismiss}>Dismiss message</button></small></div></article></div>;
}




