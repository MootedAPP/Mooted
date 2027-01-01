import {LIMITS} from './limits.js';
import React from 'react';
import {Clock} from 'lucide-react';

// Shown where an uploaded image or video used to be, once it has been removed (src/limits.js says when).
export function AttachmentExpired(){
 return <div className="chat-attachment-expired" role="note"><Clock aria-hidden="true"/><span>Attachment expired</span></div>;
}

// Remaining-characters counter for message composers. It appears when the draft gets close to the
// limit and turns red once the draft is too long.
export function ComposerLengthCounter({value,limit=LIMITS.maxMessageLength}){
 const length=String(value||'').length,remaining=limit-length;
 if(!limit||remaining>Math.min(200,Math.round(limit*.1)))return null;
 const over=remaining<0;
 return <span className={`composer-length-counter${over?' over':''}`} role="status" title={over?`Messages can be up to ${limit.toLocaleString('en-GB')} characters.`:`${remaining.toLocaleString('en-GB')} characters left`}>{remaining.toLocaleString('en-GB')}</span>;
}

export function messageLengthToast(limit=LIMITS.maxMessageLength){
 window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Message too long',message:`Messages can be up to ${limit.toLocaleString('en-GB')} characters.`,tone:'warning'}}));
}
