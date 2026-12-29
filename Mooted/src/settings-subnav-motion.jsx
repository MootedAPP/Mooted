import React from "react";

// Settings sidebar sub-item list that slides open/closed (height + opacity) instead of snapping.
// The app's CSS disables transitions, so this uses the Web Animations API. While closing, the list
// stays mounted until the animation ends. The animated element is a plain wrapper around the
// .settings-subnav so the list's own (!important) margins are included in the animated height.
import { prefersReducedMotion as reducedMotion } from "./motion-preference.js";

export default function SettingsSubnavMotion({ open, className = "settings-subnav", children }) {
  const [mounted, setMounted] = React.useState(open);
  const ref = React.useRef(null);
  const animation = React.useRef(null);
  const skip = React.useRef(open); // already open on first render: no entrance animation

  React.useLayoutEffect(() => {
    if (open && !mounted) { setMounted(true); return; }
    const el = ref.current;
    if (!el || !mounted) return;
    if (skip.current) { skip.current = false; return; }
    if (reducedMotion()) {
      animation.current?.cancel();
      animation.current = null;
      el.style.overflow = "";
      if (!open) setMounted(false);
      return;
    }
    el.style.overflow = "hidden"; // contains the list's margins while measuring and animating
    const running = animation.current;
    const fromHeight = running ? el.offsetHeight : open ? 0 : el.offsetHeight;
    const fromOpacity = running ? Number(getComputedStyle(el).opacity) : open ? 0 : 1;
    running?.cancel();
    const full = el.scrollHeight;
    const anim = el.animate(
      [{ height: fromHeight + "px", opacity: fromOpacity }, { height: (open ? full : 0) + "px", opacity: open ? 1 : 0 }],
      { duration: open ? 220 : 180, easing: open ? "cubic-bezier(.2,.8,.2,1)" : "cubic-bezier(.4,0,.6,1)", fill: "forwards" },
    );
    animation.current = anim;
    anim.onfinish = () => {
      if (animation.current !== anim) return;
      animation.current = null;
      if (open) { anim.cancel(); el.style.overflow = ""; }
      else setMounted(false);
    };
  }, [open, mounted]);

  React.useEffect(() => () => animation.current?.cancel(), []);

  if (!mounted) return null;
  return (
    <div ref={ref} className={`settings-subnav-motion${open ? "" : " closing"}`} aria-hidden={open ? undefined : true}>
      <div className={className}>{children}</div>
    </div>
  );
}
