// Which tiles a call shows and whether they all fit.
import assert from 'node:assert/strict';
import {bestTiles,callTiles,splitTracks} from '../src/voice-tiles.js';

for(const [width,height] of [[1000,600],[1500,800],[600,700],[360,520]])for(let count=1;count<=12;count++){
 const {width:tile,height:tall,columns,gap}=bestTiles(count,width,height),rows=Math.ceil(count/columns);
 if(tile===132)continue;// the smallest size; the page scrolls from there
 assert.ok(columns*tile+(columns-1)*gap<=width&&rows*tall+(rows-1)*gap<=height,`${count} tiles fit in ${width}×${height}`);
}
assert.equal(bestTiles(5,1100,600).columns,3);

const camera={id:'camera'},screen={id:'screen'},ada={peerId:'a',cameraOn:true,sharingScreen:false},bo={peerId:'b'};
assert.deepEqual(splitTracks(ada,[camera]),{camera,screen:null});
assert.deepEqual(splitTracks({...ada,sharingScreen:true},[camera,screen]),{camera,screen});
assert.deepEqual(splitTracks({...ada,sharingScreen:true},[screen,camera]),{camera,screen},'the camera is remembered when the order changes');
const own={datasetKind:'screen'},face={};
assert.deepEqual(splitTracks({...ada,sharingScreen:true},[own,face]),{camera:face,screen:own});
assert.deepEqual(splitTracks({...ada,cameraOn:false},[camera]),{camera:null,screen:null},'a camera that is off shows no black picture');

const tiles=callTiles([ada,{...bo,sharingScreen:true}],person=>person===ada?[camera]:[]);
assert.deepEqual(tiles.map(tile=>tile.key),['screen:b','person:a','person:b']);
assert.equal(tiles[0].track,null,'a screen that has not arrived yet still has a tile');
console.log('Call tiles passed.');
