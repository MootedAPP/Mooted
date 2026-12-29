// User Settings › Windows settings or Linux settings. Only in the desktop apps: these are the app's own settings on
// this computer (bridge window.mootedDesktop.settings, src/main.js in each app), not account settings.
import React from 'react';
import {Monitor, Gamepad2, RotateCcw, Download} from 'lucide-react';
import './desktop-settings.css';
import {isLinuxDesktop} from './client-info.js';

export const WindowsSettingsIcon = Monitor;
export const hasDesktopSettings = () => typeof window !== 'undefined' && Boolean(window.mootedDesktop?.settings);
export const desktopSettingsTitle = () => isLinuxDesktop() ? 'Linux settings' : 'Windows settings';

export function Toggle({title, description, value, disabled, onChange}) {
  return <label className={'toggle-row' + (disabled ? ' is-disabled' : '')}>
    <span><b>{title}</b><small>{description}</small></span>
    <input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={event => onChange(event.target.checked)}/>
    <i/>
  </label>;
}

export const Section = ({id, title, children}) => <section className="settings-page-section desktop-settings-section" id={`settings-${id}`}>
  <header><h2>{title}</h2></header>
  {children}
</section>;

// The app's own settings, kept up to date: {state (null while loading), error, change(patch)}.
export function useDesktopSettings() {
  const bridge = typeof window === 'undefined' ? null : window.mootedDesktop?.settings;
  const [state, setState] = React.useState(null);
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    if (!bridge) return;
    let live = true;
    bridge.get().then(next => { if (live && next) setState(next); }).catch(() => {});
    const stop = bridge.onChange(next => { if (live && next) setState(next); });
    return () => { live = false; if (typeof stop === 'function') stop(); };
  }, [bridge]);
  const change = patch => {
    setError('');
    setState(current => ({...current, ...Object.fromEntries(Object.entries(patch).filter(([, value]) => typeof value === 'boolean'))}));
    bridge.set(patch).then(next => { if (next) setState(next); }).catch(() => setError('Could not change this setting.'));
  };
  return {bridge, state, error, change};
}

export function DesktopWindowsSettings({activityOnly = false}) {
  const {bridge, state, error, change} = useDesktopSettings();
  if (!bridge) return null;
  if (!state) return <p className="desktop-settings-loading">Loading…</p>;
  const linux = isLinuxDesktop(), noTray = linux && state.trayAvailable === false;
  const restartNeeded = state.hardwareAcceleration !== state.hardwareAccelerationActive;
  const pushToTalkNote = state.pushToTalkAvailable ? 'Your push-to-talk key also works while another app or a game is in front.'
    : linux && state.wayland ? 'Not available on Wayland, which stops apps seeing keys pressed in other apps. It works if you log in with an X11 session.' : 'Not available on this PC.';

  return <div className="account-sections desktop-settings">
    {!activityOnly && <Section id="windows-startup" title="System startup">
      <Toggle title={linux ? 'Open Mooted when you log in' : 'Open Mooted when Windows starts'} description={state.packaged ? linux ? 'Mooted starts when you log in so you never miss a message.' : 'Mooted starts with Windows so you never miss a message.' : 'Only available in the installed app.'} value={state.launchAtLogin} disabled={!state.packaged} onChange={value => change({launchAtLogin: value})}/>
      <Toggle title="Start minimised" description={noTray ? 'Start minimised instead of opening the window when you log in.' : linux ? 'Start in the system tray instead of opening the window when you log in.' : 'Start in the system tray instead of opening the window when Windows starts.'} value={state.startMinimised} disabled={!state.launchAtLogin} onChange={value => change({startMinimised: value})}/>
    </Section>}

    {!activityOnly && <Section id="windows-close" title="Close button">
      <Toggle title="Minimise to tray" description={noTray ? 'Your desktop doesn’t show a system tray, so closing the window quits Mooted. On GNOME, the AppIndicator extension adds one.' : 'Closing the window keeps Mooted running in the system tray, so you still get messages and calls. Quit from the tray icon.'} value={state.closeToTray && !noTray} disabled={noTray} onChange={value => change({closeToTray: value})}/>
    </Section>}

    {!activityOnly && linux && <Section id="windows-titlebar" title="Window">
      <Toggle title="Use the system title bar" description="Shows your desktop’s own title bar and buttons instead of Mooted’s slim one." value={state.systemTitleBar} onChange={value => change({systemTitleBar: value})}/>
      {state.systemTitleBar !== state.systemTitleBarActive && <div className="desktop-settings-restart" role="status">
        <span>Restart Mooted to change the title bar.</span>
        <button type="button" onClick={() => bridge.relaunch()}><RotateCcw aria-hidden="true"/>Restart now</button>
      </div>}
    </Section>}

    {activityOnly && <Section id="windows-activity" title="Rich presence">
      <Toggle title="Share what you're playing" description={`Shows the game you're playing on your profile and in member lists, like “Playing Minecraft”. Games from ${linux ? 'Steam, Heroic' : 'Steam, Epic, Xbox, Riot'} and other launchers are found automatically.`} value={state.shareActivity} disabled={!state.gameDetection} onChange={value => change({shareActivity: value})}/>
      {state.shareActivity && <div className="desktop-settings-game">
        <span className="desktop-settings-game-icon">{state.game?.icon ? <img src={state.game.icon} alt=""/> : <Gamepad2 aria-hidden="true"/>}</span>
        {state.game ? <>
          <span><small>Now playing</small><b>{state.game.name}</b></span>
          <button type="button" onClick={() => change({ignoreGame: state.game.name})}>Not a game? Hide it</button>
        </> : <span><small>No game detected</small><b>Start a game and it shows up here.</b></span>}
      </div>}
      {state.ignoredGames?.length > 0 && <div className="desktop-settings-hidden-games">
        <h3>Hidden programs</h3>
        <ul>{state.ignoredGames.map(name => <li key={name}><span>{name}</span><button type="button" onClick={() => change({unignoreGame: name})}>Show again</button></li>)}</ul>
      </div>}
    </Section>}

    {!activityOnly && <Section id="windows-performance" title="Performance">
      <Toggle title="Hardware acceleration" description="Uses your graphics card to keep Mooted smooth. Turn it off if you see flickering, black screens or other display problems." value={state.hardwareAcceleration} onChange={value => change({hardwareAcceleration: value})}/>
      {restartNeeded && <div className="desktop-settings-restart" role="status">
        <span>Restart Mooted to {state.hardwareAcceleration ? 'turn on' : 'turn off'} hardware acceleration.</span>
        <button type="button" onClick={() => bridge.relaunch()}><RotateCcw aria-hidden="true"/>Restart now</button>
      </div>}
    </Section>}

    {!activityOnly && <Section id="windows-voice" title="Voice">
      <Toggle title="Push-to-talk works in other apps" description={pushToTalkNote} value={state.globalPushToTalk} disabled={!state.pushToTalkAvailable} onChange={value => change({globalPushToTalk: value})}/>
    </Section>}

    {!activityOnly && <Section id="windows-updates" title="Updates">
      <div className="setting-action desktop-settings-version">
        <span><b>Mooted {state.version}</b><small>Updates download in the background and install when you restart Mooted.</small></span>
        {window.mootedDesktop?.updates && <button type="button" onClick={() => window.mootedDesktop.updates.run()}><Download aria-hidden="true"/>Check for updates</button>}
      </div>
    </Section>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

// A dedicated page, using the same live desktop settings bridge as Windows settings.
export function RichPresenceSettings() {
  return <DesktopWindowsSettings activityOnly/>;
}
