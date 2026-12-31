const MOBILE_QUERY='(max-width:767px), (max-width:1023px) and (pointer:coarse)';

// On a phone the chat is only in front when its view is showing: not behind the channel/DM drawer and not covered by a
// full-screen sheet. A computer window can always mark its open chat as read.
export function chatIsInView(page=typeof document!=='undefined'?document:null){
 const body=page?.body;
 if(!body)return true;
 if(!page.defaultView?.matchMedia?.(MOBILE_QUERY).matches)return true;
 if(!body.classList?.contains('mobile-chat-mode')||body.classList?.contains('mobile-drawer-open'))return false;
 return !page.querySelector?.('.mobile-app-sheet-backdrop:not([data-m3-ghost]),.mobile-profile-backdrop:not([data-m3-ghost])');
}

export function canMarkDmRead(page,atBottom){
 if(!atBottom||page?.visibilityState==='hidden'||(typeof page?.hasFocus==='function'&&!page.hasFocus()))return false;
 return chatIsInView(page);
}
