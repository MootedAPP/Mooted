import React from 'react';

// Invite links (/invite/<code>) opened in the browser. Signed-in people see the invite card and join
// only by clicking it: any web page can navigate a signed-in browser here, so opening the link must never
// join by itself. Everyone else gets the create-account / log-in card with the server's banner
// behind it, and the same card asks again once they are signed in.
const PENDING_INVITE_KEY='mooted:pending-invite',ACCEPTED_INVITE_KEY='mooted:accepted-invite';
const validCode=code=>/^[A-Za-z0-9_-]{1,100}$/.test(String(code||''));

export const rememberPendingInvite=code=>{try{if(validCode(code))sessionStorage.setItem(PENDING_INVITE_KEY,code)}catch{}};
// Set only after the visitor clicked Join on the invite card; the app shell then opens that server.
const acceptPendingInvite=code=>{try{if(validCode(code))sessionStorage.setItem(ACCEPTED_INVITE_KEY,code)}catch{}};
const takeStoredInvite=key=>{try{const code=sessionStorage.getItem(key);sessionStorage.removeItem(key);return validCode(code)?code:''}catch{return ''}};

export async function joinInvite(code){
  // Members just open the server; joining again would count another invite use.
  const preview=await fetch(`/api/invites/${encodeURIComponent(code)}/preview`).then(response=>response.ok?response.json():null).catch(()=>null);
  if(preview?.community?.joined)return preview.community;
  const response=await fetch('/api/communities/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invite:code})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.community)throw Error(data.error||'Could not join this server.');
  return data.community;
}

// Used by the app shell once the account is loaded: opens a server the visitor accepted on the invite card.
// An invite that was only remembered (across password recovery) goes back to the card to be confirmed.
export function usePendingInviteJoin(signedIn,open,review){
  const openRef=React.useRef(open);openRef.current=open;
  const reviewRef=React.useRef(review);reviewRef.current=review;
  React.useEffect(()=>{
    if(!signedIn)return;
    const accepted=takeStoredInvite(ACCEPTED_INVITE_KEY),pending=takeStoredInvite(PENDING_INVITE_KEY);
    if(!accepted){if(pending)reviewRef.current?.(pending);return}
    joinInvite(accepted).then(community=>openRef.current(community)).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message,tone:'warning'}})));
  },[signedIn]);
}

// Join button for a signed-in visitor on the invite page: the only place an opened invite link joins.
export function InviteAccept({code,preview,onJoined,Link}){
  const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  const community=preview?.community,paused=Boolean(community?.invitesPaused&&!community.joined);
  const accept=async()=>{if(busy)return;setBusy(true);setError('');try{await joinInvite(code);acceptPendingInvite(code);onJoined()}catch(failure){setError(failure.message);setBusy(false)}};
  return <>
    {community&&<button type="button" className="auth-submit invite-auth-continue" disabled={busy||paused} onClick={accept}>{busy?'Joining…':community.joined?'Go to community':paused?'Invites are paused':'Join community'}</button>}
    {paused&&<div className="auth-message" role="status">This server isn’t letting new people in right now. Try again later.</div>}
    {error&&<div className="auth-message auth-error" role="alert">{error}</div>}
    {(community||preview?.error)&&<div className="auth-switch"><Link href="/channels/@me">Continue to Mooted</Link></div>}
  </>;
}

const count=value=>Math.max(0,Number(value)||0);
const formatCount=value=>count(value).toLocaleString('en-GB');

export function useInvitePreview(code){
  const [preview,setPreview]=React.useState(null);
  React.useEffect(()=>{
    const controller=new AbortController();setPreview(null);
    fetch(`/api/invites/${encodeURIComponent(code)}/preview`,{signal:controller.signal,credentials:'same-origin'})
      .then(async response=>{const data=await response.json().catch(()=>({}));setPreview(response.ok&&data.community?{community:data.community}:{error:response.status===404||response.status===400?'invalid':'unavailable'})})
      .catch(error=>{if(error.name!=='AbortError')setPreview({error:'unavailable'})});
    return()=>controller.abort();
  },[code]);
  React.useEffect(()=>{if(preview?.community?.name)document.title=`Join ${preview.community.name} | Mooted`},[preview]);
  return preview;
}

// CSS custom property for the page background: the server's invite background, else its banner, else the normal auth backdrop.
export const inviteBannerStyle=preview=>{const url=preview?.community?.inviteBackgroundUrl||preview?.community?.bannerUrl;return url&&/^(?:\/|https:\/\/)/.test(url)?{'--invite-banner':`url(${JSON.stringify(url)})`}:undefined};

export function InviteHeader({preview}){
  if(!preview)return <div className="invite-auth-header is-loading" aria-busy="true"><span className="invite-auth-icon"/><span className="invite-auth-skeleton"/><span className="invite-auth-skeleton wide"/></div>;
  if(preview.error)return <div className="invite-auth-header invite-auth-invalid" role="alert">
    <span className="invite-auth-icon invite-auth-icon-invalid" aria-hidden="true">?</span>
    <h1>Invite invalid</h1>
    <p>{preview.error==='invalid'?'This invite may have expired, reached its maximum number of uses, or been deleted. Ask for a new invite.':'We couldn’t load this invite. Please try again shortly.'}</p>
  </div>;
  const community=preview.community,members=count(community.memberCount);
  return <div className="invite-auth-header">
    <span className="invite-auth-icon">{community.iconUrl?<img src={community.iconUrl} alt=""/>:<span translate="no">{String(community.name||'').slice(0,2).toUpperCase()}</span>}</span>
    <p className="invite-auth-kicker">You’ve been invited to join</p>
    <h1 translate="no">{community.name}</h1>
    <div className="invite-auth-stats">
      <span><i className="invite-auth-dot online" aria-hidden="true"/>{`${formatCount(community.onlineCount)} Online`}</span>
      <span><i className="invite-auth-dot" aria-hidden="true"/>{`${formatCount(members)} ${members===1?'Member':'Members'}`}</span>
    </div>
  </div>;
}

// Holds the register/login switch; the form itself is Mooted's real AuthPage, passed in as `Auth`.
export function InvitePage({code,Auth}){
  const [mode,setMode]=React.useState('register');
  const preview=useInvitePreview(code);
  const switchMode=React.useCallback(()=>setMode(current=>current==='register'?'login':'register'),[]);
  return <Auth key={mode} mode={mode} invite={{code,preview,switchMode}}/>;
}
