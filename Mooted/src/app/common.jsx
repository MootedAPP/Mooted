// Small pieces used all over the app.
import React from 'react';
import {LANGUAGE_CHOICE} from '../i18n.js';
import {prefersReducedMotion} from '../motion-preference.js';

export const timeTabLabel=LANGUAGE_CHOICE?"Language & Time":"Date & Time";

// Keep copy feedback consistent everywhere, including DMs and nested popouts.
export const notifyCopied = (title = "Copied to clipboard") => {
  if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("mooted-toast", {
        detail: { title, tone: "success" },
      }),
    );
    // Copy actions are terminal menu actions: dismiss the originating popout.
    requestAnimationFrame(() =>
      document.body?.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      ),
    );
};
const platformName =
    typeof navigator === "undefined"
      ? ""
      : navigator.userAgentData?.platform || navigator.platform || "",
  usesAppleShortcuts = /mac|iphone|ipad|ipod/i.test(platformName),
  shortcutLabel = (...keys) => {
    const labels = keys.map((key) =>
      usesAppleShortcuts && key === "Shift" ? "⇧" : key,
    );
    labels.unshift(usesAppleShortcuts ? "⌘" : "Ctrl");
    return labels.join(usesAppleShortcuts ? " " : " + ");
  };
export const formatSlowmodeDuration = (seconds) => {
  const value = Math.max(0, Number(seconds) || 0);
  if (value >= 3600) return `${Math.ceil(value / 3600)}h`;
  if (value >= 60) return `${Math.ceil(value / 60)}m`;
  return `${value}s`;
};
const Avatar = ({ name, color }) => (
  <span className="avatar" style={{ background: color }}>
    {name[0]}
  </span>
);
export const Logo = ({ large = false }) => (
  <span className={`mark ${large ? "large" : ""}`}>
    <img src="/mooted-icon-original.png" alt="" />
  </span>
);
export const RulesChannelIcon = () => (
  <svg className="rules-channel-icon" viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <mask id="rules-channel-cutout">
        <rect width="24" height="24" fill="white" />
        <path
          d="m7.1 9.1 2.15 2.15 4.15-4.3"
          fill="none"
          stroke="black"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
    </defs>
    <rect
      x="3"
      y="2.5"
      width="14"
      height="14"
      rx="2.4"
      fill="currentColor"
      mask="url(#rules-channel-cutout)"
    />
    <path
      d="M19.5 6.5v12.75H6.75"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
export const PersonalNotesIcon=()=><svg viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M6 2h12a3 3 0 0 1 3 3v10l-7 7H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm1.500 5a1.200 1.200 0 0 0 0 2.400h9a1.200 1.200 0 0 0 0-2.400Zm0 5a1.200 1.200 0 0 0 0 2.400H12a1.200 1.200 0 0 0 0-2.400Zm6.500 3.500h5L14 20.500Z"/></svg>;

export function dismissSettingsOverlay(overlay, onClose) {
  if (!overlay || prefersReducedMotion()) {
    onClose();
    return;
  }
  if (overlay.classList.contains("settings-closing")) return;
  overlay.classList.add("settings-closing");
  let closed = false;
  const finish = () => { if (!closed) { closed = true; onClose(); } };
  overlay
    .animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(.985)" },
      ],
      { duration: 180, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
    )
    .finished.then(finish, finish);
  setTimeout(finish, 280); // close even if the animation is paused (e.g. a backgrounded window)
}
