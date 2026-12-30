// Starts Mooted in the browser. The pages and the chat app itself are in src/app/.
import './stylesheets.js';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {installTranslationGuard, AppBoundary} from './crash-guard.jsx';
import {THEMES_ENABLED} from './features.js';
import {installSurfaceFades} from './surface-fades.js';
import {installNameMotion} from './name-motion.js';
import {installMobileSheetMotion} from './mobile-sheet-motion.js';
import {installMobileSheetPull} from './mobile-sheet-pull.js';
import {installPhonePopups} from './phone-popups.js';
import {installPhoneMotion} from './phone-motion.js';
import {installMessageTouch} from './message-touch.js';
import {notifyCopied} from './app/common.jsx';
import {startLoading} from './lazy-parts.jsx';
import {Router, CommunityReportDialog, ReportTargetDialog} from './app/router.jsx';

startLoading(location.pathname);
installSurfaceFades();
installNameMotion();
installMobileSheetMotion();
installMobileSheetPull();
installPhoneMotion();
installPhonePopups();
installMessageTouch();
if (typeof window !== "undefined" && navigator.clipboard && !window.__mootedClipboardToasts) {
  window.__mootedClipboardToasts = true;
  try {
    if (typeof navigator.clipboard.writeText === "function") {
      const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (...args) => {
        const result = await writeText(...args);
        notifyCopied();
        return result;
      };
    }
    if (typeof navigator.clipboard.write === "function") {
      const write = navigator.clipboard.write.bind(navigator.clipboard);
      navigator.clipboard.write = async (...args) => {
        const result = await write(...args);
        notifyCopied("Image copied to clipboard");
        return result;
      };
    }
  } catch {
    // Browsers with non-writable clipboard methods continue using existing feedback.
  }
}
const incomingColourTheme=new URLSearchParams(location.search).get("theme");
if(THEMES_ENABLED&&incomingColourTheme&&incomingColourTheme.length<=3000)sessionStorage.setItem("mooted:pending-theme",incomingColourTheme);
const incomingGift=location.pathname.match(/^\/gift\/((?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24}))$/)?.[1]||new URLSearchParams(location.search).get("gift");
if(incomingGift)sessionStorage.setItem("mooted:pending-gift",incomingGift);
if (typeof window !== "undefined" && !window.__mootedRateLimitFetch) {
  window.__mootedRateLimitFetch = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const response = await nativeFetch(...args);
    const retryAfter = Number(response.headers.get("X-Mooted-Message-Rate-Limit"));
    if (retryAfter > 0)
      window.dispatchEvent(
        new CustomEvent("mooted-message-rate-limit", { detail: retryAfter }),
      );
    return response;
  };
}
const appRoot=import.meta.hot?.data.appRoot||createRoot(document.getElementById("root"));
if(import.meta.hot)import.meta.hot.data.appRoot=appRoot;
installTranslationGuard();
appRoot.render(<AppBoundary><Router/><CommunityReportDialog/><ReportTargetDialog/></AppBoundary>);
// The web fonts download alongside the app instead of holding up the first screen.
{const fonts=document.getElementById('web-fonts');if(fonts)fonts.rel='stylesheet'}
if(import.meta.env.PROD&&'serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));}
