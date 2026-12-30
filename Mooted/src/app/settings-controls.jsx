// Rows, switches and choices used on the settings pages.
import React from 'react';
import {RotateCcw} from 'lucide-react';
import {MootedSelect} from '../mooted-select.jsx';

export const SettingsNotice = () => null;
export const PrivacySwitch = ({title, description, checked, disabled = false, onChange}) => (
  <label className="privacy-switch-row">
    <span><b>{title}</b><small>{description}</small></span>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)}/>
  </label>
);

export function ToggleRow({ title, description, value, onChange }) {
  return (
    <label className="toggle-row">
      <span>
        <b>{title}</b>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i />
    </label>
  );
}

export function AppearanceSlider({label, values, value, defaultValue, unit = "px", onPreview, onCommit, onReset}) {
  const pending = React.useRef(null);
  const id = React.useId();
  const index = values.reduce((closest, stop, i) =>
    Math.abs(stop - value) < Math.abs(values[closest] - value) ? i : closest, 0);
  const commit = () => {
    if (pending.current === null) return;
    const next = pending.current;
    pending.current = null;
    onCommit(next);
  };
  return (
    <div className="appearance-slider" style={{"--slider-progress": index / (values.length - 1) * 100 + "%"}}>
      <div className="appearance-slider-heading">
        <label htmlFor={id}><b>{label}</b></label>
        {value !== defaultValue && <button type="button" aria-label={`Reset ${label.toLowerCase()} to default`} title="Reset to default" onClick={onReset}><RotateCcw size={14} aria-hidden="true"/></button>}
      </div>
        <div className="appearance-slider-control">
          <div className="appearance-slider-track" aria-hidden="true"><span className="appearance-slider-fill"/></div>
          <input id={id} type="range" min={0} max={values.length - 1} step={1} value={index}
        aria-valuetext={value + (unit === "%" ? " percent" : " pixels")}
        onChange={event => {
          const next = values[event.currentTarget.valueAsNumber];
          pending.current = next;
          onPreview(next);
        }}
        onPointerUp={commit} onPointerCancel={commit}
        onKeyUp={commit} onBlur={commit}
          />
        </div>
      <div className="appearance-slider-ticks" aria-hidden="true">
          {values.map((tick, i) => <span key={tick} data-selected={i === index}>
            {(i === index || i === 0 || i === values.length - 1) && <small>{i === index ? value : tick}{unit}</small>}
          </span>)}
      </div>
    </div>
  );
}
export const SettingSelect = ({ label, value, onChange, options, description }) => (
  <label className="setting-select">
    <span>
      <b>{label}</b>
      {description && <small>{description}</small>}
    </span>
    <MootedSelect value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </MootedSelect>
  </label>
);
const SettingSection = ({ title, text }) => (
  <div className="setting-section">
    <h2>{title}</h2>
    {text && <p>{text}</p>}
  </div>
);

// Records the key (or mouse side button) used for push to talk.
const pushToTalkLabel = (code) => code === "Mouse4" ? "Mouse button 4" : code === "Mouse5" ? "Mouse button 5" : code === "Backquote" ? "` (backquote)" : code === "Space" ? "Space" : String(code || "").replace(/^Key/, "").replace(/^Digit/, "").replace(/^Numpad/, "Numpad ").replace(/(Left|Right)$/, " ($1)");

export function PushToTalkKeySetting({ value, onChange }) {
  const [recording, setRecording] = React.useState(false);
  React.useEffect(() => {
    if (!recording) return;
    const key = (event) => { event.preventDefault(); event.stopPropagation(); if (event.code !== "Escape") onChange(event.code); setRecording(false); };
    const mouse = (event) => { if (event.button === 3 || event.button === 4) { event.preventDefault(); onChange(event.button === 3 ? "Mouse4" : "Mouse5"); setRecording(false); } };
    window.addEventListener("keydown", key, true);
    window.addEventListener("mousedown", mouse, true);
    return () => { window.removeEventListener("keydown", key, true); window.removeEventListener("mousedown", mouse, true); };
  }, [recording, onChange]);
  return (
    <div className="setting-action setting-push-to-talk-key">
      <span>
        <b>Push to talk key</b>
        <small>{recording ? "Press a key or a mouse side button… (Esc to cancel)" : `Hold ${pushToTalkLabel(value)} to talk. Works while the Mooted window is focused.`}</small>
      </span>
      <button type="button" className={recording ? "recording" : ""} onClick={() => setRecording((current) => !current)}>
        {recording ? "Listening…" : pushToTalkLabel(value)}
      </button>
    </div>
  );
}
export const SettingsSection = ({ id, title, children }) => (
  <section className="settings-page-section" id={`settings-${id}`}>
    <header>
      <h2>{title}</h2>

    </header>
    {children}
  </section>
);
export const SettingAction = ({ title, text, action, danger, onClick }) => (
  <div
    className={`setting-action setting-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
  >
    <span>
      <b>{title}</b>
      <small>{text}</small>
    </span>
    <button
      className={danger ? "danger" : ""}
      onClick={
        onClick ||
        (() =>
          window.dispatchEvent(
            new CustomEvent("mooted-setting-action", {
              detail: { action, title },
            }),
          ))
      }
    >
      {action}
    </button>
  </div>
);
