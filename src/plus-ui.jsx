import React from 'react';
import {Clock} from 'lucide-react';

// Shown where an uploaded image or video used to be once its retention period (images 7 days, 14 with Plus) ended.
export function AttachmentExpired(){
 return <div className="chat-attachment-expired" role="note"><Clock aria-hidden="true"/><span>Attachment expired</span></div>;
}

// Remaining-characters counter for message composers. It appears when the draft gets close to the
// sender's limit (1,500 on Free, 4,000 with Mooted Plus) and turns red once the draft is too long.
export function ComposerLengthCounter({value,limit}){
 const length=String(value||'').length,remaining=limit-length;
 if(!limit||remaining>Math.min(200,Math.round(limit*.1)))return null;
 const over=remaining<0;
 return <span className={`composer-length-counter${over?' over':''}`} role="status" title={over?`Messages can be up to ${limit.toLocaleString('en-GB')} characters${limit<4000?' (4,000 with Mooted Plus)':''}.`:`${remaining.toLocaleString('en-GB')} characters left`}>{remaining.toLocaleString('en-GB')}</span>;
}

export function messageLengthToast(limit){
 window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Message too long',message:`Messages can be up to ${limit.toLocaleString('en-GB')} characters${limit<4000?'. Get Mooted Plus to send up to 4,000.':'.'}`,tone:'warning'}}));
}
