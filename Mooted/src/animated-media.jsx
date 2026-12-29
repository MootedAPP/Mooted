import React from 'react';
import {useGifHoverOnly,isAnimatedGifUrl,isOwnWebpUrl,animatedWebp,mayBeAnimatedImage} from './gif-hover.jsx';

// Day 2 batch, task 5: animated avatars and banners play only while hovered with a mouse.
// Same rules as chat GIFs (gif-hover.jsx): desktop pointer devices only, unless the user turned
// "Automatically play GIFs" on. Touch devices keep the autoplaying image.

// Hovering one of these rows/cards also plays the avatars inside it (message, member, DM, friend, user panel, profiles).
export const AVATAR_HOVER_TARGETS=[
 '.community-message','article[id^="dm-message-"]','.dm-message','.community-member-list-item','.community-member-row',
 '.dm-conversation-list button','.friend-row','.account-identity','.note-author-card','.dm-profile-card',
 '.voice-channel-members > button','.vc-tile','.dm-member-profile-card','.full-profile-modal','.dm-person-panel','.moot-user-card','.discover-card','.mooted-invite-embed',
].join(',');

// Avatar <img>: animated GIF/WebP avatars show their first frame until hovered.
export function AvatarImage({src,playAnimation=false,hoverTarget=AVATAR_HOVER_TARGETS,...props}){
 return !playAnimation&&mayBeAnimatedImage(src)?<StillAvatar key={src} src={src} hoverTarget={hoverTarget} {...props}/>:<img src={src} {...props}/>;
}
// The picture itself is swapped for its first frame. A copy laid over it (as chat GIFs use) slips out of place
// when the avatar's surroundings change after it is drawn, such as a decoration arriving.
function StillAvatar({src,hoverTarget,...props}){
 const [url,ref]=useHoverStill(src,hoverTarget);
 return <img ref={ref} src={url} {...props}/>;
}

// First frames of animated images used as CSS backgrounds (banners), cached by URL as blob URLs.
const stills=new Map(),readyStills=new Map();
const isAnimated=src=>isAnimatedGifUrl(src)?Promise.resolve(true):isOwnWebpUrl(src)?animatedWebp(src):Promise.resolve(false);
function stillFrame(src){
 if(!stills.has(src)){
  if(stills.size>200){stills.clear();readyStills.clear()}
  stills.set(src,isAnimated(src).then(animated=>animated?new Promise(resolve=>{
   const image=new Image();image.decoding='async';
   image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);canvas.toBlob(blob=>resolve(blob?URL.createObjectURL(blob):null),'image/webp',.92)}catch{resolve(null)}};
   image.onerror=()=>resolve(null);image.src=src;
  }):null).then(url=>{if(url)readyStills.set(src,url);return url}).catch(()=>null));
 }
 return stills.get(src);
}

// For banners drawn as CSS backgrounds: returns [url to draw, ref]. The ref goes on the banner (or any
// element inside `hoverTarget`); hovering that host plays the animation, leaving shows the still frame again.
export function useHoverStill(src,hoverTarget,playAnimation=false){
 const hoverOnly=useGifHoverOnly()&&!playAnimation;
 const [still,setStill]=React.useState(()=>src&&readyStills.has(src)?{src,url:readyStills.get(src)}:null);
 const [node,setNode]=React.useState(null),[playing,setPlaying]=React.useState(false);
 React.useEffect(()=>{
  if(!hoverOnly||!src||!mayBeAnimatedImage(src))return undefined;
  if(readyStills.has(src)){setStill({src,url:readyStills.get(src)});return undefined}
  let live=true;
  stillFrame(src).then(url=>{if(live&&url)setStill({src,url})});
  return()=>{live=false};
 },[hoverOnly,src]);
 const active=Boolean(hoverOnly&&src&&still?.src===src);
 React.useEffect(()=>{
  if(!active||!node)return undefined;
  const host=(hoverTarget&&node.closest(hoverTarget))||node;
  const enter=event=>{if(event.pointerType!=='touch')setPlaying(true)},leave=()=>setPlaying(false);
  setPlaying(host.matches(':hover'));
  host.addEventListener('pointerenter',enter);host.addEventListener('pointerleave',leave);
  return()=>{host.removeEventListener('pointerenter',enter);host.removeEventListener('pointerleave',leave)};
 },[active,node,hoverTarget]);
 return [active&&!playing?still.url:src,setNode];
}

// For banners drawn from a CSS custom property on an ancestor (e.g. the community sidebar header):
// this element sets `name` on `node.closest(host)`, so the big parent component never re-renders on hover.
export function HoverBannerVar({as:Tag='span',src,host,name,...props}){
 const [url,ref]=useHoverStill(src,host),own=React.useRef(null);
 const setRef=React.useCallback(node=>{own.current=node;ref(node)},[ref]);
 React.useLayoutEffect(()=>{const target=own.current?.closest(host);if(target&&url)target.style.setProperty(name,`url(${url})`)},[url,host,name]);
 return <Tag ref={setRef} {...props}/>;
}

// A banner element whose background is an animated image: `style` gets the URL to draw.
export function HoverBackground({as:Tag='div',src,hoverTarget,style,playAnimation=false,children,className,...props}){
 const [url,ref]=useHoverStill(src,hoverTarget,playAnimation);
 return <Tag ref={ref} style={style(url)} {...props} className={className}>{children}</Tag>;
}
