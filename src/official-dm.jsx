// The chat with the official Mooted account: its introduction, and what stands in for the message box.
import React from 'react';
import {Check} from 'lucide-react';
import {BotTag} from './bot-verification.jsx';
import './official-dm.css';

const NEVER_ASKS = 'Mooted will never ask you for your password or sign-in codes.';

export function OfficialDmWelcome({member, Avatar}) {
  return <div className="dm-welcome official-dm-welcome">
    <Avatar user={member}/>
    <h1>{member.displayName}<BotTag verified={2}/></h1>
    <p>This is an official message from the Mooted team. {NEVER_ASKS}</p>
  </div>;
}

export function OfficialDmNotice() {
  return <div className="official-dm-notice" role="note">
    <span className="official-dm-icon"><img src="/mooted-icon-original.png" alt=""/><i><Check aria-hidden="true"/></i></span>
    <span><b>This chat is reserved for official Mooted notices.</b><small>{NEVER_ASKS}</small></span>
    <a href="/safety/account-security/secure-your-account" target="_blank" rel="noreferrer">Learn more</a>
  </div>;
}

// The settings link in a notice opens settings here instead of loading Mooted again in a new tab.
export function openOfficialLink(event) {
  const link = event.target.closest?.('a[href]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const url = new URL(link.href, location.href);
  if (url.pathname !== '/channels/@me' || url.searchParams.get('settings') !== 'account') return;
  event.preventDefault();
  event.stopPropagation();
  window.dispatchEvent(new Event('mooted-open-account-settings'));
}
