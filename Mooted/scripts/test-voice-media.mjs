import assert from 'node:assert/strict'
import {audioConstraints,replaceMicrophone} from '../src/voice-media.js'

assert.deepEqual(audioConstraints({inputDevice:'usb-mic',noiseCancellation:false,echoCancellation:true,autoGainControl:false}),{echoCancellation:true,noiseSuppression:false,autoGainControl:false,deviceId:{exact:'usb-mic'}})
assert.equal('deviceId' in audioConstraints({inputDevice:'Default'}),false)
const track=()=>({kind:'audio',enabled:true,stopped:false,stop(){this.stopped=true}})
const stream=old=>({tracks:[old],getAudioTracks(){return this.tracks},removeTrack(item){this.tracks=this.tracks.filter(t=>t!==item)},addTrack(item){this.tracks.push(item)}})
const capture=next=>({getUserMedia:async()=>({getAudioTracks:()=>[next],getTracks:()=>[next]})})
const old=track(),next=track(),local=stream(old),sender={track:old,async replaceTrack(item){this.track=item}}
await replaceMicrophone(local,new Map([[1,{getSenders:()=>[sender]}]]),{},true,capture(next))
assert.equal(sender.track,next);assert.equal(next.enabled,false);assert.equal(old.stopped,true);assert.deepEqual(local.tracks,[next])

const original=track(),replacement=track(),working=stream(original)
const first={track:original,async replaceTrack(item){this.track=item}},failing={track:original,async replaceTrack(){throw new Error('Device switch failed')}}
await assert.rejects(replaceMicrophone(working,new Map([[1,{getSenders:()=>[first,failing]}]]),{},false,capture(replacement)),/Device switch failed/)
assert.equal(first.track,original);assert.equal(original.stopped,false);assert.equal(replacement.stopped,true);assert.deepEqual(working.tracks,[original])
const cancelled=track()
await assert.rejects(replaceMicrophone(working,new Map(),{},false,capture(cancelled),()=>false))
assert.equal(cancelled.stopped,true)
console.log('Voice settings, muted microphone switching, rollback, and cancelled capture checks passed.')

const {requestMicrophone,negotiateVoicePeer}=await import('../src/voice-media.js');
const requests=[];
const microphone=await requestMicrophone({inputDevice:'unplugged'},{async getUserMedia(options){requests.push(options);if(requests.length===1)throw Object.assign(new Error('Missing device'),{name:'OverconstrainedError'});return 'default microphone'}});
assert.equal(microphone,'default microphone');assert.equal('deviceId' in requests[1].audio,false);
await assert.rejects(requestMicrophone({},{}),/HTTPS or localhost/);
await assert.rejects(requestMicrophone({},{getUserMedia:async()=>{throw Object.assign(new Error(),{name:'NotAllowedError'})}}),/operating system privacy settings/);
function connection(){return {signalingState:'stable',remoteDescription:null,candidates:[],async setLocalDescription(){this.localDescription={type:this.remoteDescription?.type==='offer'?'answer':'offer'};this.signalingState=this.localDescription.type==='offer'?'have-local-offer':'stable'},async setRemoteDescription(description){this.remoteDescription=description;this.signalingState=description.type==='offer'?'have-remote-offer':'stable'},async addIceCandidate(candidate){this.candidates.push(candidate)}}}
const impolite=connection(),polite=connection(),outgoing=[];
const receiveA=negotiateVoicePeer(impolite,false,message=>outgoing.push(['a',message]));
const receiveB=negotiateVoicePeer(polite,true,message=>outgoing.push(['b',message]));
await Promise.all([impolite.onnegotiationneeded(),polite.onnegotiationneeded()]);
const [offerA,offerB]=outgoing.splice(0);
await receiveA(offerB[1]);assert.equal(impolite.remoteDescription,null,'Impolite peer ignores a colliding offer');
await receiveB(offerA[1]);assert.equal(polite.localDescription.type,'answer');
await receiveA(outgoing.pop()[1]);assert.equal(impolite.signalingState,'stable');
const early=connection(),receiveEarly=negotiateVoicePeer(early,true,()=>{});
await receiveEarly({candidate:{candidate:'early'}});assert.equal(early.candidates.length,0);
await receiveEarly({description:{type:'offer'}});assert.equal(early.candidates.length,1);
console.log('Microphone fallback, permission guidance, simultaneous offers and early ICE candidates passed.');

// Leaving while a sender swap is awaiting must stop the newly acquired device.
const raceOld=track(),raceNext=track(),raceStream=stream(raceOld);
let callActive=true;
const raceSender={track:raceOld,async replaceTrack(item){this.track=item;callActive=false}};
await assert.rejects(replaceMicrophone(raceStream,new Map([[1,{getSenders:()=>[raceSender]}]]),{},false,capture(raceNext),()=>callActive),/Call ended/);
assert.equal(raceNext.stopped,true);
assert.deepEqual(raceStream.tracks,[raceOld]);
assert.equal(raceSender.track,raceOld);
console.log('Call-ended-during-device-switch cleanup passed.');
