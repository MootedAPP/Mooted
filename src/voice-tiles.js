// Which tiles a call shows, and how big they can be. No React here, so scripts/test-voice-call.mjs can check it.

// Whether a video track is a camera or a screen is only certain while it is the only one, so that answer is remembered.
const trackKinds=new WeakMap();
export function splitTracks(person,tracks){
 if(tracks.length===1&&Boolean(person.cameraOn)!==Boolean(person.sharingScreen))trackKinds.set(tracks[0],person.sharingScreen?'screen':'camera');
 const kind=track=>track.datasetKind==='screen'?'screen':trackKinds.get(track);
 const screen=person.sharingScreen?tracks.find(track=>kind(track)==='screen')||tracks.findLast(track=>kind(track)!=='camera'):null;
 const camera=person.cameraOn?tracks.find(track=>track!==screen&&kind(track)!=='screen'):null;
 return {camera:camera||null,screen:screen||null};
}

// Shared screens come first, then the people in the order they joined.
export function callTiles(people,tracksOf){
 const screens=[],faces=[];
 for(const person of people){
  const {camera,screen}=splitTracks(person,tracksOf(person));
  if(person.sharingScreen)screens.push({key:`screen:${person.peerId}`,kind:'screen',person,track:screen});
  faces.push({key:`person:${person.peerId}`,kind:'person',person,track:camera});
 }
 return [...screens,...faces];
}

// The biggest tiles that fit without anything being cut off. Narrow screens use squarer tiles.
export function bestTiles(count,width,height){
 const gap=count>11?8:12,shape=width<560?4/3:16/9;let best=0,across=1;
 for(let columns=1;columns<=count;columns++){
  const rows=Math.ceil(count/columns),size=Math.min((width-gap*(columns-1))/columns,(height-gap*(rows-1))/rows*shape);
  if(size>best){best=size;across=columns}
 }
 const wide=Math.max(132,Math.floor(best));
 return {width:wide,height:Math.floor(wide/shape),columns:across,gap};
}
