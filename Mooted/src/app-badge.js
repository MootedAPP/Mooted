// The red number on Mooted's icon. An installed web app shows it on the taskbar, dock or home screen; a browser tab shows
// it on the tab's own icon. The desktop apps draw their own.
import React from 'react';

const installed=()=>matchMedia('(display-mode: standalone),(display-mode: window-controls-overlay),(display-mode: minimal-ui)').matches||navigator.standalone===true;
let originals=null,picture=null,drawn='',latest=0;

function draw(label){
 const size=64,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const g=canvas.getContext('2d');g.drawImage(picture,0,0,size,size);
 g.font='800 31px "DM Sans",Arial,sans-serif';
 const width=Math.max(34,g.measureText(label).width+13),x=size-width,ring=4;
 // A clear ring keeps the badge apart from the icon on any tab colour.
 g.globalCompositeOperation='destination-out';g.beginPath();g.roundRect(x-ring,-ring,width+ring*2,34+ring*2,21);g.fill();
 g.globalCompositeOperation='source-over';g.fillStyle='#ed4245';g.beginPath();g.roundRect(x,0,width,34,17);g.fill();
 g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(label,x+width/2,18);
 return canvas.toDataURL('image/png');
}
async function tabIcon(count){
 const label=count>9?'9+':count?String(count):'';latest=label;
 if(label===drawn)return;
 if(label&&!picture){const image=new Image();image.src='/mooted-app-icon-192.png';try{await image.decode()}catch{return}picture=image;if(latest!==label)return}
 originals||=[...document.querySelectorAll('link[rel="icon"]')];
 document.getElementById('mooted-badge-icon')?.remove();
 if(label){
  const link=Object.assign(document.createElement('link'),{id:'mooted-badge-icon',rel:'icon',type:'image/png',href:draw(label)});
  for(const item of originals)item.remove();
  document.head.append(link);
 }else for(const item of originals)document.head.append(item);
 drawn=label;
}

export function showAppBadge(count){
 if(window.mootedDesktop)return;
 if(installed()||count===0)Promise.resolve(count?navigator.setAppBadge?.(count):navigator.clearAppBadge?.()).catch(()=>{});
 void tabIcon(count);
}
export function useAppBadge(count){
 React.useEffect(()=>{showAppBadge(count)},[count]);
 React.useEffect(()=>()=>showAppBadge(0),[]);
}
