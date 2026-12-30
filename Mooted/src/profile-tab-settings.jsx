// "Profile tabs" in the profile editor: drag the tabs of the big profile into order.
import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import {DragHandle, moved} from './profile-widgets.jsx';
import {normaliseProfileTabs} from './profile-tabs.js';
import './profile-tab-settings.css';

export const TAB_NAMES = {overview: 'Board', activity: 'Activity', blog: 'Blog', friends: 'Mutual friends', communities: 'Mutual servers'};
export function ProfileTabSettings({value, onChange, disabled, onClose}) {
  const tabs = normaliseProfileTabs(value), phone = useMobileAppSheet(), panel = React.useRef(null);
  React.useEffect(() => {
    if (!phone || !onClose) return;
    const away = event => { if (!panel.current?.contains(event.target)) onClose(); };
    const key = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); onClose(); } };
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', key, true); };
  }, [phone, onClose]);
  const content = <section ref={panel} className="profile-tab-settings" role={phone ? 'dialog' : undefined} aria-modal={phone || undefined} aria-label="Reorder profile tabs">
    {phone ? <header className="profile-tab-head"><h3>Profile tabs</h3>{onClose && <button type="button" className="profile-tab-close" aria-label="Close" onClick={onClose}><X aria-hidden="true"/></button>}</header> : <h3>Profile tabs</h3>}
    <p>Drag to choose the order. Your profile opens on the first one.</p>
    <div className="profile-tab-list">{tabs.map((id, index) => <div key={id} className="profile-tab-row">
      <DragHandle item=".profile-tab-row" name={TAB_NAMES[id]} index={index} count={disabled ? 1 : tabs.length} onMove={(from, to) => onChange(moved(tabs, from, to))}/><b>{TAB_NAMES[id]}</b>{index === 0 && <small>Opens first</small>}</div>)}</div>
  </section>;
  return phone ? createPortal(content, document.body) : content;
}
