// The scenery and passkey button shared by Mooted's sign-in, register, reset and email check pages.
import React from 'react';
import {KeyRound} from 'lucide-react';
import {LandingDecor} from './landing-header.jsx';
import {passkeysSupported, signInWithPasskey} from './passkey-client.js';

export function AuthBackdrop() {
  return <div className="auth-backdrop" aria-hidden="true">
    <LandingDecor/>
    <svg className="auth-waves" viewBox="0 0 1440 240" preserveAspectRatio="none">
      <path d="M0 96C180 30 330 40 520 92s360 74 560 14 260-46 360-8v142H0Z"/>
      <path d="M0 150c200-52 380-34 560 10s400 44 580-6 220-32 300-8v94H0Z"/>
    </svg>
  </div>;
}

// The device is only asked for a passkey when the button is pressed, never by opening the page.
export function PasskeySignIn({disabled, onSignedIn, onError}) {
  const [busy, setBusy] = React.useState(false);
  if (!passkeysSupported()) return null;
  const start = async () => {
    if (busy) return;
    setBusy(true); onError('');
    try { onSignedIn(await signInWithPasskey()); }
    catch (error) { onError(error.message); }
    finally { setBusy(false); }
  };
  return <>
    <div className="auth-or"><span>or</span></div>
    <button type="button" className="auth-passkey" disabled={disabled || busy} onClick={start}><KeyRound size={18}/>{busy ? 'Waiting for your device…' : 'Sign in with a passkey'}</button>
  </>;
}
