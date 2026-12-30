// Voice connections, their sounds and the call controls.
import React from 'react';
import {createPortal} from 'react-dom';
import {RefreshCw, Signal, MicOff, VolumeOff, VideoOff, ScreenShare, ScreenShareOff, PhoneOff, Mic, Settings, RotateCcw, Video, X, Users, Shield, Volume2, LogOut, Gamepad2, TriangleAlert} from 'lucide-react';
import {ActivityPicker} from '../lazy-parts.jsx';
import {voicePlayback} from '../voice-audio.js';
import {VoiceRemoteAudio} from '../voice-remote-audio.jsx';
import {VoiceMembersList, useVoicePeople} from '../voice-participant-menu.jsx';
import {MobileAppSheet, useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {PhoneVoiceControls} from '../phone-voice-controls.jsx';
import {useRailClearance} from '../rail-clearance.js';
import {useVoiceActivities, useTicker, formatElapsed, recentActivities} from '../voice-activity.js';
import {ActivityGameIcon, activityLabel} from '../activities/VoiceActivityShelf.jsx';
import {withMobileFlag} from '../mobile-presence.js';
import {replaceMicrophone, requestMicrophone, negotiateVoicePeer, setMicrophoneVolume} from '../voice-media.js';
import {UserAvatar} from './user-avatar.jsx';
import {screenFrameRate, screenQualityKey, screenConstraints, tuneScreenSender} from './screen-share.js';

export function PeerVoiceWarning({ channel, onCancel, onJoin }) {
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const confirm = async () => {
    setSaving(true);
    setError("");
    try {
      await onJoin();
    } catch {
      setError("Could not save your acknowledgement. Try again.");
      setSaving(false);
    }
  };
  return (
    <div
      className="voice-warning-shade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-warning-title"
      onMouseDown={(event) =>
        !saving && event.target === event.currentTarget && onCancel()
      }
    >
      <section className="voice-warning-dialog">
        <header>
          <span>
            <TriangleAlert />
          </span>
          <div>
            <small>BEFORE YOU JOIN</small>
            <h2 id="voice-warning-title">Peer-to-peer voice call</h2>
          </div>
          <button type="button" aria-label="Close" disabled={saving} onClick={onCancel}>
            <X />
          </button>
        </header>
        <p>
          Mooted voice calls connect you directly to the other people in{" "}
          <b>{channel.name}</b>. This keeps audio off Mooted’s servers, but it
          also means call participants may be able to discover your IP address
          and approximate location.
        </p>
        <div className="voice-warning-facts">
          <span>
            <Shield />
            <b>Direct encrypted audio</b>
            <small>
              Audio is protected by WebRTC encryption and is not relayed or
              recorded by Mooted.
            </small>
          </span>
          <span>
            <Users />
            <b>Your network address is exposed</b>
            <small>
              Only join calls with people you trust. A VPN can reduce this
              exposure.
            </small>
          </span>
        </div>
        <label>
          <input
            type="checkbox"
            checked={acknowledged}
            disabled={saving}
            onChange={(event) => setAcknowledged(event.target.checked)}
          />
          <span>
            I understand that other callers may see my IP address and approximate location.
          </span>
        </label>
        <p>You’ll only see this warning once per account.</p>
        {error&&<p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={saving} onClick={onCancel}>Cancel</button>
          <button type="button" disabled={!acknowledged||saving} onClick={confirm}>
            <Volume2 />
            {saving?"Joining…":"Join voice"}
          </button>
        </footer>
      </section>
    </div>
  );
}

export function playVoiceSound(kind) {
  try {
    const AudioEngine = window.AudioContext || window.webkitAudioContext,
      context = new AudioEngine(),
      gain = context.createGain(),
      oscillator = context.createOscillator(),
      notes = {
        join: [520, 700],
        leave: [520, 340],
        mute: [420, 280],
        unmute: [280, 420],
        deafen: [300, 220],
        undeafen: [220, 440],
      }[kind] || [440];
    if(context.state==='suspended')context.resume().catch(()=>context.close());
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
    oscillator.connect(gain);
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(notes[0], context.currentTime);
    if (notes[1])
      oscillator.frequency.exponentialRampToValueAtTime(
        notes[1],
        context.currentTime + 0.17,
      );
    oscillator.start();
    oscillator.stop(context.currentTime + 0.24);
    oscillator.onended = () => context.close();
  } catch {}
}

export function VoiceSession({
  call,
  user,
  initialMuted = false,
  initialDeafened = false,
  onState,
  onLeave,
  onOpenSettings,
}) {
  const mobile = useMobileAppSheet();
  const [mobileVoiceOpen,setMobileVoiceOpen]=React.useState(false);
  const voiceActivity=useVoiceActivities(call.community?call.channel.id:null),[activityPicker,setActivityPicker]=React.useState(false),activityNow=useTicker(voiceActivity.joined.length>0);
  // Starting an activity adds it next to any that are already running (up to the channel's cap).
  const pickActivity=async game=>{
    try{await voiceActivity.start(game);setActivityPicker(false);call.open?.();if(mobile)window.dispatchEvent(new Event('mooted-mobile-open-chat'))}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not start activity',message:error.message,tone:'warning'}}))}
  };
  const closeMobileVoice=React.useCallback(()=>setMobileVoiceOpen(false),[]);
  const launcherSwipe=React.useRef(null);
  const launcherDown=event=>{if(event.pointerType==='touch')launcherSwipe.current={id:event.pointerId,x:event.clientX,y:event.clientY}};
  const launcherUp=event=>{const start=launcherSwipe.current;launcherSwipe.current=null;if(!start||start.id!==event.pointerId)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(dy<=-28&&Math.abs(dx)<=Math.abs(dy)*1.2)setMobileVoiceOpen(true)};
  React.useEffect(()=>{setMobileVoiceOpen(false)},[call.channel.id,mobile]);
  const [callSettings,setCallSettings]=React.useState({...user.settings,inputVolume:user.settings.inputVolume??100,outputVolume:user.settings.outputVolume??100});
  React.useEffect(()=>{const open=()=>onOpenSettings();window.addEventListener('mooted-open-voice-settings',open);return()=>window.removeEventListener('mooted-open-voice-settings',open)},[onOpenSettings]);
  const [voicePeople]=useVoicePeople(user.id);
  const [serverVoice,setServerVoice]=React.useState({serverMuted:false,serverDeafened:false});
  const serverVoiceRef=React.useRef(serverVoice);serverVoiceRef.current=serverVoice;
  const applyServerVoice=participant=>{
    const flags={serverMuted:!!participant.serverMuted,serverDeafened:!!participant.serverDeafened};
    serverVoiceRef.current=flags;setServerVoice(flags);
    if(flags.serverMuted||flags.serverDeafened)for(const track of streamRef.current?.getAudioTracks()||[])track.enabled=false;
  };
  const switchingMic=React.useRef(false);
  const [connectionAttempt,retryConnection]=React.useReducer(value=>value+1,0);
  const [participants, setParticipants] = React.useState([]),
    [status, setStatus] = React.useState("Connecting"),
    [error, setError] = React.useState(""),
    [muted, setMuted] = React.useState(
      Boolean(initialMuted || initialDeafened),
    ),
    [deafened, setDeafened] = React.useState(Boolean(initialDeafened)),
    [remoteStreams, setRemoteStreams] = React.useState({}),
    [unreachable, setUnreachable] = React.useState([]), // peer IDs whose sound cannot get through right now
    [soundBlocked, setSoundBlocked] = React.useState(false),
    [cameraOn, setCameraOn] = React.useState(false),
    [sharingScreen, setSharingScreen] = React.useState(false),
    [mediaRevision, setMediaRevision] = React.useState(0),
    [shareFps, setShareFps] = React.useState(() => screenFrameRate(user.settings.screenShareFrameRate)),
    [quality, setQuality] = React.useState(
      screenQualityKey(user.settings.screenShareQuality || "1080p"),
    );
  const socketRef = React.useRef(null),
    streamRef = React.useRef(null),
    peersRef = React.useRef(new Map());
  React.useEffect(()=>{
    let active=true;
    const update=async event=>{
      const patch=event.detail||{},next={...callSettings,...patch};
      if(patch.inputVolume!==undefined)setMicrophoneVolume(streamRef.current,patch.inputVolume);
      // Browsers only apply noise suppression, echo cancellation and auto gain when the microphone is opened,
      // so changing them (or the input device) reopens the microphone and swaps the track in the call.
      const reopen=['inputDevice','noiseCancellation','echoCancellation','autoGainControl'].some(key=>patch[key]!==undefined&&patch[key]!==callSettings[key]);
      if(reopen&&streamRef.current){
        if(switchingMic.current)return;
        switchingMic.current=true;
        const targetStream=streamRef.current;
        try{await replaceMicrophone(targetStream,peersRef.current,next,muted||deafened||serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened,navigator.mediaDevices,()=>active&&streamRef.current===targetStream);if(active&&streamRef.current===targetStream){setCallSettings(next);setMediaRevision(value=>value+1);setError('')}}
        catch(reason){if(active)setError(`Could not update the microphone: ${reason.message}`)}
        finally{switchingMic.current=false}
      }else setCallSettings(next);
    };
    window.addEventListener('mooted-voice-settings',update);
    return()=>{active=false;window.removeEventListener('mooted-voice-settings',update)};
  },[callSettings,muted,deafened]);
  // Voice & video settings changed on the Settings page apply to the call that is running.
  React.useEffect(()=>{
    const patch={};
    for(const key of ['noiseCancellation','echoCancellation','autoGainControl','inputDevice','inputMode','pushToTalkKey','inputVolume','outputVolume'])if(user.settings[key]!==undefined&&user.settings[key]!==callSettings[key])patch[key]=user.settings[key];
    if(Object.keys(patch).length)window.dispatchEvent(new CustomEvent('mooted-voice-settings',{detail:patch}));
  },[user.settings.noiseCancellation,user.settings.echoCancellation,user.settings.autoGainControl,user.settings.inputDevice,user.settings.inputMode,user.settings.pushToTalkKey,user.settings.inputVolume,user.settings.outputVolume]);
  const send = React.useCallback((payload) => {
    if (socketRef.current?.readyState === 1)
      socketRef.current.send(JSON.stringify(payload));
  }, []);
  const unreachableNames=participants.filter(person=>unreachable.includes(person.peerId)).map(person=>person.displayName);
  const connectionProblem=status!=='In voice chat'?'':soundBlocked?'Your browser is holding back the sound. Click or tap anywhere to hear everyone.':unreachableNames.length?`Can’t connect to ${unreachableNames.length>2?unreachableNames.length+' people':unreachableNames.join(' and ')}. You won’t hear each other yet. Still trying…`:'';
  const publishState = React.useCallback(
    (nextMuted = muted, nextDeafened = deafened) =>
      send({ type: "voice-state", muted: nextMuted, deafened: nextDeafened }),
    [send, muted, deafened],
  );
  React.useEffect(()=>{
    for(const participant of participants){
      const peer=peersRef.current.get(participant.peerId);if(!peer)continue;
      const sender=peer.getTransceivers().find(item=>item.receiver.track?.kind==='audio')?.sender;
      const desired=participant.serverDeafened||voicePeople[participant.id]?.deafened?null:streamRef.current?.getAudioTracks()[0]||null;
      if(sender&&sender.track!==desired)sender.replaceTrack(desired).catch(()=>{});
    }
  },[participants,mediaRevision,voicePeople]);
  const microphoneRequestBusy=React.useRef(false);
  const enableMicrophone = React.useCallback(async () => {
    if(serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened){setError('A moderator has restricted your voice.');return}
    if(microphoneRequestBusy.current)return;
    microphoneRequestBusy.current=true;
    let captured;
    try {
      const targetStream=streamRef.current;
      captured=await requestMicrophone(callSettings);
      if(!targetStream||streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
      const track=captured.getAudioTracks()[0];
      if(!track)throw new Error('No microphone was available.');
      const previous=streamRef.current.getAudioTracks();
      for(const peer of peersRef.current.values()){
        const sender=peer.getSenders().find(sender=>sender.track?.kind==='audio');
        if(sender)await sender.replaceTrack(track);else peer.addTrack(track,streamRef.current);
      }
      if(streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
      previous.forEach(old=>{streamRef.current.removeTrack(old);old.stop()});
      streamRef.current.addTrack(track);
      setMuted(false);setDeafened(false);setError('');setMediaRevision(value=>value+1);
      publishState(false,false);
    }catch(reason){captured?.getTracks().forEach(track=>track.stop());setError(reason.message)}finally{microphoneRequestBusy.current=false}
  },[callSettings,publishState]);
  const toggleMute = React.useCallback(() => {
    if(serverVoiceRef.current.serverMuted||serverVoiceRef.current.serverDeafened){setError('A moderator has restricted your voice.');return}
    if(!streamRef.current?.getAudioTracks().some(track=>track.readyState==='live')){enableMicrophone();return}
    if (deafened) setDeafened(false);
    setMuted((value) => {
      const next = !value;
      for (const track of streamRef.current?.getAudioTracks() || [])
        track.enabled = !next;
      publishState(next, false);
      return next;
    });
  }, [deafened, publishState, enableMicrophone]);
  const toggleDeafen = React.useCallback(
    () =>
      setDeafened((value) => {
        const next = !value;
        if (next) setMuted(true);
        for (const track of streamRef.current?.getAudioTracks() || [])
          track.enabled = !next && !muted && !serverVoiceRef.current.serverMuted && !serverVoiceRef.current.serverDeafened;
        publishState(next ? true : muted, next);
        return next;
      }),
    [muted, publishState],
  );
  // Push to talk: the microphone only sends while the bound key (or mouse side button) is held.
  const pushToTalk = callSettings.inputMode === "push-to-talk";
  const pushToTalkKey = callSettings.pushToTalkKey || "Backquote";
  const [pushToTalkHeld, setPushToTalkHeld] = React.useState(false);
  React.useEffect(() => {
    if (!pushToTalk) { setPushToTalkHeld(false); return; }
    let releaseTimer = 0;
    const press = () => { clearTimeout(releaseTimer); setPushToTalkHeld(true); };
    // A short release delay keeps the end of words from being clipped.
    const release = () => { clearTimeout(releaseTimer); releaseTimer = setTimeout(() => setPushToTalkHeld(false), 150); };
    const keyDown = (event) => { if (event.code === pushToTalkKey && !event.repeat) press(); };
    const keyUp = (event) => { if (event.code === pushToTalkKey) release(); };
    const mouseCode = (event) => (event.button === 3 ? "Mouse4" : event.button === 4 ? "Mouse5" : "");
    const mouseDown = (event) => { if (mouseCode(event) && mouseCode(event) === pushToTalkKey) press(); };
    const mouseUp = (event) => { if (mouseCode(event) && mouseCode(event) === pushToTalkKey) release(); };
    const stop = () => { clearTimeout(releaseTimer); setPushToTalkHeld(false); };
    window.addEventListener("keydown", keyDown, true);
    window.addEventListener("keyup", keyUp, true);
    window.addEventListener("mousedown", mouseDown, true);
    window.addEventListener("mouseup", mouseUp, true);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearTimeout(releaseTimer);
      window.removeEventListener("keydown", keyDown, true);
      window.removeEventListener("keyup", keyUp, true);
      window.removeEventListener("mousedown", mouseDown, true);
      window.removeEventListener("mouseup", mouseUp, true);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [pushToTalk, pushToTalkKey]);
  React.useEffect(() => {
    const open = !muted && !deafened && !serverVoice.serverMuted && !serverVoice.serverDeafened && (!pushToTalk || pushToTalkHeld);
    for (const track of streamRef.current?.getAudioTracks() || []) track.enabled = open;
  }, [muted, deafened, serverVoice, pushToTalk, pushToTalkHeld, mediaRevision, status]);
  const publishMediaState = React.useCallback(
    (nextCamera, nextScreen) =>
      send({
        type: "voice-media-state",
        cameraOn: nextCamera,
        sharingScreen: nextScreen,
      }),
    [send],
  );
  // Apply screen share quality/frame-rate changes to a running share without restarting it.
  const shareSettingsRef = React.useRef({ quality, fps: shareFps });
  shareSettingsRef.current = { quality, fps: shareFps };
  React.useEffect(() => {
    const track = streamRef.current?.getVideoTracks().find((item) => item.datasetKind === "screen" && item.readyState === "live");
    if (!track) return;
    track.applyConstraints(screenConstraints(quality, shareFps)).catch(() => {});
    for (const peer of peersRef.current.values()) {
      const sender = peer.getSenders().find((item) => item.track === track);
      if (sender) tuneScreenSender(sender, quality, shareFps);
    }
  }, [quality, shareFps]);
  const cameraFacing=React.useRef('user');
  const videoRequests=React.useRef(new Set());
  const addVideoTrack = React.useCallback(
    async (kind) => {
      if(videoRequests.current.has(kind))return;
      videoRequests.current.add(kind);
      let captured;
      try {
        if (!streamRef.current) throw new Error("Voice is still connecting.");
        const targetStream=streamRef.current;
        const video = screenConstraints(quality, shareFps);
        captured =
          kind === "screen"
            ? await (()=>{
                if(!navigator.mediaDevices?.getDisplayMedia)throw new Error('Screen sharing is unavailable here. Open Mooted using HTTPS in a browser that supports screen sharing.');
                return navigator.mediaDevices.getDisplayMedia({
                video,
                audio: false,
              });})()
            : await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720, frameRate: 30, ...(mobile?{facingMode:{ideal:cameraFacing.current}}:user.settings.cameraDevice&&user.settings.cameraDevice!=='Default'?{deviceId:{exact:user.settings.cameraDevice}}:{}) },
                audio: false,
              });
        if(streamRef.current!==targetStream){captured.getTracks().forEach(track=>track.stop());return}
        const track = captured.getVideoTracks()[0];
        if (!track){captured.getTracks().forEach(track=>track.stop());return}
        track.datasetKind = kind;
        if (kind === "screen") { try { track.contentHint = "detail"; } catch {} }
        streamRef.current.addTrack(track);
        for (const peer of peersRef.current.values()) {
          const sender = peer.addTrack(track, streamRef.current);
          if (kind === "screen") tuneScreenSender(sender, quality, shareFps);
        }
        const stop = () => {
          for (const peer of peersRef.current.values()) {
            const sender = peer
              .getSenders()
              .find((item) => item.track === track);
            if (sender) peer.removeTrack(sender);
          }
          streamRef.current?.removeTrack(track);
          track.onended=null;
          track.stop();
          if (kind === "screen") {
            setSharingScreen(false);
            publishMediaState(cameraOn, false);
          } else {
            setCameraOn(false);
            publishMediaState(false, sharingScreen);
          }
          setMediaRevision((value) => value + 1);
        };
        track.onended = stop;
        if (kind === "screen") {
          setSharingScreen(true);
          publishMediaState(cameraOn, true);
        } else {
          setCameraOn(true);
          publishMediaState(true, sharingScreen);
        }
        setMediaRevision((value) => value + 1);
      } catch (mediaError) {
        captured?.getTracks().forEach(track=>track.stop());
        if(!streamRef.current)return;
        setError(mediaError.name === 'NotAllowedError'
          ? `${kind === 'screen' ? 'Screen sharing' : 'Camera access'} was cancelled or blocked. Allow access in your browser and device privacy settings, then try again.`
          : mediaError.message || `Could not start ${kind}.`);
      }finally{videoRequests.current.delete(kind)}
    },
    [quality, cameraOn, sharingScreen, publishMediaState,user.settings.cameraDevice,mobile],
  );
  const stopVideoTrack = React.useCallback((kind) => {
    const track = streamRef.current
      ?.getVideoTracks()
      .find((item) => item.datasetKind === kind);
    track?.onended?.();
  }, []);
  const flipCamera = React.useCallback(async()=>{
    if(videoRequests.current.has('camera')||!streamRef.current)return;
    cameraFacing.current=cameraFacing.current==='user'?'environment':'user';
    stopVideoTrack('camera');
    await addVideoTrack('camera');
  },[stopVideoTrack,addVideoTrack]);
  const toggleCamera = React.useCallback(
    () => (cameraOn ? stopVideoTrack("camera") : addVideoTrack("camera")),
    [cameraOn, stopVideoTrack, addVideoTrack],
  );
  const toggleScreen = React.useCallback(
    () => (sharingScreen ? stopVideoTrack("screen") : addVideoTrack("screen")),
    [sharingScreen, stopVideoTrack, addVideoTrack],
  );
  React.useEffect(() => {
    streamRef.current
      ?.getAudioTracks()
      .forEach((track) =>
        track
          .applyConstraints({
            echoCancellation: callSettings.echoCancellation !== false,
            noiseSuppression: callSettings.noiseCancellation !== false,
            autoGainControl: callSettings.autoGainControl !== false,
          })
          .catch(() => {}),
      );
  }, [
    callSettings.echoCancellation,
    callSettings.noiseCancellation,
    callSettings.autoGainControl,
    mediaRevision,
  ]);
  React.useEffect(() => {
    const preset = {
      720: { width: 1280, height: 720 },
      1080: { width: 1920, height: 1080 },
      1440: { width: 2560, height: 1440 },
    }[String(user.settings.cameraQuality || "1080p").replace("p", "")] || {
      width: 1920,
      height: 1080,
    };
    streamRef.current
      ?.getVideoTracks()
      .filter((track) => track.datasetKind === "camera")
      .forEach((track) =>
        track.applyConstraints({ ...preset, frameRate: 30 }).catch(() => {}),
      );
  }, [user.settings.cameraQuality, mediaRevision]);
  React.useEffect(() => {
    let attached = null;
    const receive = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "voice-force-state" && message.action === "move")
          window.dispatchEvent(
            new CustomEvent("mooted-voice-moved", { detail: message }),
          );
      } catch {}
    };
    const timer = setInterval(() => {
      if (socketRef.current && socketRef.current !== attached) {
        attached?.removeEventListener("message", receive);
        attached = socketRef.current;
        attached.addEventListener("message", receive);
      }
    }, 100);
    return () => {
      clearInterval(timer);
      attached?.removeEventListener("message", receive);
    };
  }, []);
  React.useEffect(() => {
    const mute = () => toggleMute(),
      deafen = () => toggleDeafen(),
      camera = () => toggleCamera(),
      screen = () => toggleScreen(),
      setShareQuality = (event) => setQuality(screenQualityKey(event.detail)),
      setShareFrameRate = (event) => setShareFps(screenFrameRate(event.detail)),
      moderate = (event) => send({ type: "voice-moderate", ...event.detail });
    window.addEventListener("mooted-voice-mute", mute);
    window.addEventListener("mooted-voice-deafen", deafen);
    window.addEventListener("mooted-voice-camera", camera);
    window.addEventListener("mooted-voice-camera-flip", flipCamera);
    window.addEventListener("mooted-voice-screen", screen);
    window.addEventListener("mooted-voice-quality", setShareQuality);
    window.addEventListener("mooted-voice-framerate", setShareFrameRate);
    window.addEventListener("mooted-voice-moderate", moderate);
    return () => {
      window.removeEventListener("mooted-voice-mute", mute);
      window.removeEventListener("mooted-voice-deafen", deafen);
      window.removeEventListener("mooted-voice-camera", camera);
      window.removeEventListener("mooted-voice-camera-flip", flipCamera);
      window.removeEventListener("mooted-voice-screen", screen);
      window.removeEventListener("mooted-voice-quality", setShareQuality);
      window.removeEventListener("mooted-voice-framerate", setShareFrameRate);
      window.removeEventListener("mooted-voice-moderate", moderate);
    };
  }, [toggleMute, toggleDeafen, toggleCamera, toggleScreen, flipCamera, send]);
  React.useEffect(
    () =>
      onState({
        participants,
        reconnect:retryConnection,
        status,
        error,
        connectionProblem,
        muted:muted||serverVoice.serverMuted||serverVoice.serverDeafened,
        deafened:deafened||serverVoice.serverDeafened,
        serverMuted:serverVoice.serverMuted,
        serverDeafened:serverVoice.serverDeafened,
        cameraOn,
        sharingScreen,
        quality,
        shareFps,
        callSettings,
        microphoneReady: Boolean(streamRef.current?.getAudioTracks().some(track=>track.readyState==='live')),
        mirrorCamera: !mobile && user.settings.mirrorCamera !== false,
        localStream: streamRef.current,
        remoteStreams,
      }),
    [
      participants,
      status,
      error,
      connectionProblem,
      muted,
      deafened,
      cameraOn,
      sharingScreen,
      quality,
      shareFps,
      callSettings,
      serverVoice,
      remoteStreams,
      mediaRevision,
      user.settings.mirrorCamera,
      onState,
    ],
  );
  React.useEffect(() => {
    let disposed = false,
      voiceSocket = null,
      localStream = null;
    const releaseMedia = () => {
      for (const stream of new Set([localStream,streamRef.current]))
        stream?.getTracks().forEach(track=>{track.onended=null;track.stop()});
      streamRef.current=null;
      for(const peer of peersRef.current.values())peer.close();
      peersRef.current.clear();
      for(const stop of activityMonitors.values())stop();
      activityMonitors.clear();
      for(const link of links.values())clearTimeout(link.timer);
      links.clear();setUnreachable([]);
    };
    const peerId = globalThis.crypto?.randomUUID?.() || `voice-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      configuration = {
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      };
    const activityMonitors = new Map();
    const signalHandlers = new Map();
    const links = new Map(); // per peer: how often the connection was restarted, and the timer that spots a slow one
    const reachable=(target,yes)=>setUnreachable(current=>yes?current.includes(target)?current.filter(id=>id!==target):current:current.includes(target)?current:[...current,target]);
    const monitorStream = (stream, target) => {
      if (activityMonitors.has(target) || !window.AudioContext) return;
      const context = new AudioContext(),
        source = context.createMediaStreamSource(stream),
        analyser = context.createAnalyser(),
        samples = new Uint8Array(128);
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);
      // Separate speaking thresholds and a short hold avoid flicker through pauses.
      let frame = 0,
        last = false,
        level = 0,
        quietSince = 0;
      const check = () => {
        analyser.getByteTimeDomainData(samples);
        let energy = 0;
        for (const sample of samples) {
          const value = (sample - 128) / 128;
          energy += value * value;
        }
        const now = performance.now(), instant = Math.sqrt(energy / samples.length);
        level = level * 0.8 + instant * 0.2;
        let speaking = last;
        if (!last) {
          if (level > 0.04) { speaking = true; quietSince = 0; }
        } else if (level > 0.02) quietSince = 0;
        else if (!quietSince) quietSince = now;
        else if (now - quietSince >= 700) { speaking = false; }
        if (speaking !== last) {
          last = speaking;
          setParticipants((current) =>
            current.map((item) =>
              item.peerId === target ? { ...item, speaking } : item,
            ),
          );
        }
        frame = setTimeout(check,100);
      };
      frame = setTimeout(check,100);
      activityMonitors.set(target, () => {
        clearTimeout(frame);
        source.disconnect();
        context.close();
      });
    };
    const removePeer = (target) => {
      peersRef.current.get(target)?.close();
      peersRef.current.delete(target);
      signalHandlers.delete(target);
      clearTimeout(links.get(target)?.timer);links.delete(target);reachable(target,true);
      activityMonitors.get(target)?.();
      activityMonitors.delete(target);
      setRemoteStreams((current) => {
        const next = { ...current };
        delete next[target];
        return next;
      });
    };
    const createPeer = (target) => {
      if (peersRef.current.has(target)) return peersRef.current.get(target);
      const peer = new RTCPeerConnection(configuration);
      for (const track of localStream?.getTracks() || []) {
        const sender = peer.addTrack(track, localStream);
        if (track.datasetKind === "screen") tuneScreenSender(sender, shareSettingsRef.current.quality, shareSettingsRef.current.fps);
      }
      peer.onicecandidate = (event) =>
        event.candidate &&
        send({
          type: "voice-signal",
          targetPeerId: target,
          candidate: event.candidate,
        });
      peer.ontrack = (event) => {
        setRemoteStreams((current) => ({
          ...current,
          [target]: event.streams[0],
        }));
        const remote=event.streams[0];
        if(remote){
          const refresh=()=>setRemoteStreams(current=>({...current,[target]:remote}));
          remote.onaddtrack=refresh;
          remote.onremovetrack=refresh;
          event.track.onunmute=refresh;
          if(remote.getAudioTracks().length)monitorStream(remote, target);
        }
      };
      peer.onconnectionstatechange = () => {
        const link=links.get(target);if(!link||peersRef.current.get(target)!==peer)return;
        if(peer.connectionState==='connected'){clearTimeout(link.timer);link.tries=0;reachable(target,true)}
        if(peer.connectionState==='failed'){reachable(target,false);retryLink(Math.min(15000,1000*2**link.tries++))}
      };
      // Networks change and block. Keep looking for another route instead of leaving the person silent for the whole call.
      const retryLink=wait=>{
        const link=links.get(target);clearTimeout(link.timer);
        link.timer=setTimeout(()=>{
          if(peersRef.current.get(target)!==peer||peer.connectionState==='connected')return;
          reachable(target,false);if(peer.signalingState==='stable')peer.restartIce();
          retryLink(15000);
        },wait);
      };
      links.set(target,{tries:0,timer:0});retryLink(15000);
      peersRef.current.set(target, peer);
      const negotiate=negotiateVoicePeer(peer,peerId>target,payload=>send({type:'voice-signal',targetPeerId:target,...payload}));
      const offer=peer.onnegotiationneeded;
      peer.onnegotiationneeded=()=>offer().catch(()=>setError('Could not negotiate the call. Reconnect to try again.'));
      signalHandlers.set(target,negotiate);
      return peer;
    };
    const start = async () => {
      try {
        setError('');
        setStatus('Connecting');
        setParticipants([]);
        setRemoteStreams({});
        setCameraOn(false);
        setSharingScreen(false);
        try{localStream = await requestMicrophone(callSettings)}
        catch(reason){
          if(disposed)return;
          setError(reason.message);
          setMuted(true);
          localStream = new MediaStream();
        }
        for (const track of localStream.getAudioTracks())
          track.enabled = !(initialMuted || initialDeafened);
        if (disposed) {
          localStream.getTracks().forEach((track) => track.stop());
          return;
        }
        const configResponse=await fetch('/api/voice/config');
        if(!configResponse.ok)throw new Error('Could not load secure voice configuration. Reconnect to try again.');
        const voiceConfig=await configResponse.json();
        configuration.iceServers=voiceConfig.iceServers;
        // The server can require relay-only transport so participants never learn each other's addresses.
        if(voiceConfig.iceTransportPolicy==='relay')configuration.iceTransportPolicy='relay';
        if(disposed){localStream.getTracks().forEach(track=>track.stop());return}
        streamRef.current = localStream;
        if(localStream.getAudioTracks().length)monitorStream(localStream, peerId);
        const protocol = location.protocol === "https:" ? "wss" : "ws";
        voiceSocket = new WebSocket(withMobileFlag(`${protocol}://${location.host}/ws`));
        socketRef.current = voiceSocket;
        voiceSocket.onopen = () => {
          voiceSocket.send(
            JSON.stringify({
              type: "voice-join",
              channelId: call.channel.id,
              peerId,
            }),
          );
          voiceSocket.send(
            JSON.stringify({
              type: "voice-state",
              muted: !localStream.getAudioTracks().length || Boolean(initialMuted || initialDeafened),
              deafened: Boolean(initialDeafened),
            }),
          );
        };
        voiceSocket.onmessage = async (event) => {
          const message = JSON.parse(event.data);
          if (message.type === "voice-participants") {
            applyServerVoice(message.self);
            setParticipants([message.self, ...message.participants]);
            setStatus("In voice chat");
            playVoiceSound("join");
            for (const participant of message.participants)
              createPeer(participant.peerId);
          }
          if (message.type === "voice-peer-joined") {
            playVoiceSound("join");
            setParticipants((current) =>
              current.some((item) => item.peerId === message.participant.peerId)
                ? current
                : [...current, message.participant],
            );
          }
          if (message.type === "voice-peer-left") {
            playVoiceSound("leave");
            removePeer(message.peerId);
            setParticipants((current) =>
              current.filter((item) => item.peerId !== message.peerId),
            );
          }
          if (message.type === "voice-participant-state" && message.peerId===peerId)applyServerVoice(message);
          if (message.type === "voice-participant-state")
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId
                  ? {
                      ...item,
                      muted: message.muted,
                      deafened: message.deafened,
                      serverMuted: message.serverMuted,
                      serverDeafened: message.serverDeafened,
                    }
                  : item,
              ),
            );
          if (message.type === "voice-participant-profile" && message.participant)
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId ? { ...item, ...message.participant } : item,
              ),
            );
          if (message.type === "voice-participant-media")
            setParticipants((current) =>
              current.map((item) =>
                item.peerId === message.peerId
                  ? {
                      ...item,
                      cameraOn: message.cameraOn,
                      sharingScreen: message.sharingScreen,
                    }
                  : item,
              ),
            );
          if (message.type === "voice-force-state") {
            if (message.action === "disconnect") onLeave();
          }
          if (message.type === "voice-error") {
            releaseMedia();
            voiceSocket?.close();
            setError(message.error);
            setStatus("Disconnected");
          }
          if (message.type === "voice-signal") {
            createPeer(message.fromPeerId);
            try {
              await signalHandlers.get(message.fromPeerId)(message);
            } catch {
              setError('Could not connect to the other participant. Reconnect to try again.');
            }
          }
        };
        voiceSocket.onerror = () => {
          releaseMedia();
          voiceSocket?.close();
          setError("Could not connect to voice.");
          setStatus("Disconnected");
        };
        voiceSocket.onclose = () => {if(!disposed){releaseMedia();setCameraOn(false);setSharingScreen(false);setStatus("Disconnected")}};
      } catch (startError) {
        releaseMedia();
        voiceSocket?.close();
        if(disposed)return;
        setError(
          startError.name === "NotAllowedError"
            ? "Microphone access was denied. Enable it in your browser settings to join voice."
            : startError.message,
        );
        setStatus("Disconnected");
      }
    };
    start();
    return () => {
      disposed = true;
      if (voiceSocket?.readyState === 1)
        voiceSocket.send(JSON.stringify({ type: "voice-leave" }));
      voiceSocket?.close();
      for (const peer of peersRef.current.values()) peer.close();
      peersRef.current.clear();
      for (const stop of activityMonitors.values()) stop();
      activityMonitors.clear();
      releaseMedia();
      socketRef.current = null;
    };
  }, [call.channel.id, send, connectionAttempt]);
  const railPanel = React.useRef(null);
  useRailClearance(railPanel);
  const openCall = () => {
    setMobileVoiceOpen(false);
    call.open();
    if(mobile)window.dispatchEvent(new Event('mooted-mobile-open-chat'));
  };
  const controls = (
      <div
        ref={railPanel}
        className={`voice-connection-panel voice-popout-v2 ${status === "Disconnected" ? "voice-disconnected" : "voice-connected"}`}
      >
        {voiceActivity.joined.map(activity=>{const label=activityLabel(activity,voiceActivity.activities);return <div key={activity.id} className="voice-popout-activity">
          <span className="voice-popout-activity-icon" aria-hidden="true"><ActivityGameIcon game={activity.game}/></span>
          <button type="button" onClick={()=>{voiceActivity.focus(activity.id);openCall()}}><b>{label}</b><small>{formatElapsed(activity.startedAt,activityNow)} elapsed</small></button>
          <button type="button" className="voice-popout-activity-leave" title={`Leave ${label}`} aria-label={`Leave ${label}`} onClick={()=>voiceActivity.leave(activity.id).catch(error=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not leave activity',message:error.message,tone:'warning'}})))}><LogOut/></button>
        </div>})}
        <header>
          <button type="button" className="voice-popout-status" onClick={openCall} title={`Open ${call.channel.name}`}>
            <b><Signal aria-hidden="true" />{status === "In voice chat" ? "Voice Connected" : status === "Connecting" ? "Connecting…" : status}</b>
            <small>{call.channel.name} / {call.community.name}</small>
          </button>
          <div>
            {mobile&&<>
              <button type="button" disabled={status!=="In voice chat"} aria-label={muted?'Unmute microphone':'Mute microphone'} aria-pressed={muted} onClick={()=>window.dispatchEvent(new Event('mooted-voice-mute'))}>{muted?<MicOff/>:<Mic/>}</button>
              <button type="button" disabled={status!=="In voice chat"} aria-label={deafened?'Undeafen':'Deafen'} aria-pressed={deafened} onClick={()=>window.dispatchEvent(new Event('mooted-voice-deafen'))}>{deafened?<VolumeOff/>:<Volume2/>}</button>
            </>}
            <button type="button" title="Voice settings" aria-label="Voice settings" onClick={()=>{setMobileVoiceOpen(false);onOpenSettings()}}>
              <Settings />
            </button>
            <button type="button" className="voice-popout-disconnect" title="Disconnect" aria-label="Disconnect" onClick={onLeave}>
              <PhoneOff />
            </button>
          </div>
        </header>
        <div className="voice-popout-buttons">
          {mobile&&cameraOn&&<button type="button" aria-label="Switch front and back camera" title="Switch camera" onClick={()=>window.dispatchEvent(new Event('mooted-voice-camera-flip'))}><RotateCcw/></button>}
          <button type="button" disabled={status!=="In voice chat"} className={cameraOn?'active':''} title={cameraOn?'Turn off camera':'Turn on camera'} aria-label={cameraOn?'Turn off camera':'Turn on camera'} aria-pressed={cameraOn} onClick={()=>window.dispatchEvent(new Event('mooted-voice-camera'))}>{cameraOn?<VideoOff/>:<Video/>}</button>
          <button type="button" className={sharingScreen?'active':''} disabled={status!=="In voice chat"||(!sharingScreen&&!navigator.mediaDevices?.getDisplayMedia)} title={sharingScreen?'Stop sharing your screen':'Share your screen'} aria-label={sharingScreen?'Stop sharing your screen':'Share your screen'} aria-pressed={sharingScreen} onClick={()=>window.dispatchEvent(new Event('mooted-voice-screen'))}>{sharingScreen?<ScreenShareOff/>:<ScreenShare/>}</button>
          {call.community&&<button type="button" className={`voice-popout-activities${voiceActivity.joined.length?' active':''}${activityPicker?' open':''}`} title="Activities" aria-label="Activities" aria-haspopup="dialog" aria-expanded={activityPicker} onClick={()=>{if(mobile)setMobileVoiceOpen(false);setActivityPicker(value=>!value)}}><Gamepad2/></button>}
        </div>

        {mobile&&!navigator.mediaDevices?.getDisplayMedia&&<p className="mobile-screen-share-unavailable">Screen sharing isn’t supported by this browser or app on this device.</p>}
        {mobile&&<p className="mobile-voice-summary">{participants.length} {participants.length===1?'person':'people'} in this call · {muted||serverVoice.serverMuted?'Microphone off':'Microphone on'}</p>}
        {mobile&&<VoiceMembersList participants={participants} community={call.community} channel={call.channel} Avatar={UserAvatar} onOpen={openCall} onMemberAction={closeMobileVoice}/>}
        {(error||connectionProblem) && <p role="alert">{error||connectionProblem}</p>}
        {status === 'Disconnected' && <button type="button" className="voice-reconnect-button" onClick={()=>retryConnection()}><RefreshCw size={16}/><span>Reconnect</span></button>}
      </div>
  );
  return (
    <>
      {activityPicker&&createPortal(<ActivityPicker onPick={pickActivity} onClose={()=>setActivityPicker(false)} recentIds={recentActivities()}/>,document.body)}
      {mobile ? <>
        {createPortal(<button type="button" className="mobile-voice-launcher" aria-label={`Open voice controls for ${call.channel.name}`} aria-haspopup="dialog" aria-expanded={mobileVoiceOpen} onClick={()=>setMobileVoiceOpen(true)} onPointerDown={launcherDown} onPointerUp={launcherUp} onPointerCancel={()=>{launcherSwipe.current=null}}>
          <UserAvatar user={user} className="mobile-voice-launcher-avatar"/>
          <span className="mobile-voice-launcher-status" data-status={status==='Disconnected'?'offline':muted||serverVoice.serverMuted?'muted':'active'} aria-hidden="true">{status==='Disconnected'?<PhoneOff/>:muted||serverVoice.serverMuted?<MicOff/>:<Volume2/>}</span>
          <span className="mobile-voice-launcher-copy"><b>{call.channel.name}</b><small data-state={status==='In voice chat'?'live':status==='Disconnected'?'lost':'wait'}>{status==='In voice chat'?'Voice connected':status==='Disconnected'?'Disconnected':'Connecting…'}{call.community?.name?` · ${call.community.name}`:''}</small></span>
        </button>,document.body)}
        {mobileVoiceOpen&&<MobileAppSheet title="Voice controls" kind="voice-connection" onClose={closeMobileVoice}><PhoneVoiceControls call={call} participants={participants} status={status} error={error||connectionProblem} muted={muted||Boolean(serverVoice.serverMuted)} deafened={deafened||Boolean(serverVoice.serverDeafened)} cameraOn={cameraOn} sharingScreen={sharingScreen} Avatar={UserAvatar} onOpen={openCall} onClose={closeMobileVoice} onLeave={()=>{closeMobileVoice();onLeave()}} onReconnect={()=>retryConnection()} onSettings={()=>{closeMobileVoice();onOpenSettings()}}/></MobileAppSheet>}
      </> : controls}
      {Object.entries(remoteStreams).map(([id,stream])=>{
        const participant=participants.find(person=>person.peerId===id);
        const playback=voicePlayback(participant,voicePeople[participant?.id],callSettings.outputVolume??100,deafened||serverVoice.serverDeafened);
        return <VoiceRemoteAudio key={id} stream={stream} {...playback} sink={callSettings.outputDevice==='Default'?'':callSettings.outputDevice||''} onError={setError} onBlocked={setSoundBlocked}/>;
      })}
    </>
  );
}
