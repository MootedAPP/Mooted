// "Profile tabs" in the profile editor: drag the tabs of the big profile into order.
import React from 'react';
import {DragHandle, moved} from './profile-widgets.jsx';
import {normaliseProfileTabs} from './profile-tabs.js';
import './profile-tab-settings.css';

export const TAB_NAMES = {overview: 'Board', activity: 'Activity', blog: 'Blog', friends: 'Mutual friends', communities: 'Mutual servers'};
export function ProfileTabSettings({value, onChange, disabled}) {
  const tabs = normaliseProfileTabs(value);
  return <section className="profile-tab-settings"><h3>Profile tabs</h3><p>Drag to choose the order. Your profile opens on the first one.</p>
    <div className="profile-tab-list">{tabs.map((id, index) => <div key={id} className="profile-tab-row">
      <DragHandle item=".profile-tab-row" name={TAB_NAMES[id]} index={index} count={disabled ? 1 : tabs.length} onMove={(from, to) => onChange(moved(tabs, from, to))}/><b>{TAB_NAMES[id]}</b>{index === 0 && <small>Opens first</small>}</div>)}</div>
  </section>;
}
