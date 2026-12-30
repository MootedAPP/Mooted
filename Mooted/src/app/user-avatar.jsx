// A profile picture with its decoration, animation and presence dot.
import React from 'react';
import {AvatarImage} from '../animated-media.jsx';
import {mobileBadgeClass} from '../mobile-presence.js';
import {AvatarDecoration, avatarDecorationClass} from '../decorations.jsx';

// decorationLive: the avatar decoration animates all the time (profile cards); elsewhere it moves on hover.
export const UserAvatar = ({ user, className = "app-avatar", presence = false, typing = false, playAnimation = false, decorationLive = false, ...props }) => (
  <div className={className + avatarDecorationClass(user)} {...props}>
    {user.avatarUrl ? (
      <AvatarImage src={user.avatarUrl} alt="" playAnimation={playAnimation} />
    ) : (
      (user.displayName || user.username || "?")[0].toUpperCase()
    )}
    {user.decorations?.avatar && <AvatarDecoration id={user.decorations.avatar} live={decorationLive} />}
    {presence && user.online !== false && user.botVerified !== 2 && (
      <i className={`${typing ? "status-typing " : ""}status-${user.status || "online"}${typing ? "" : mobileBadgeClass(user)}`}>
        {typing && <><span/><span/><span/></>}
      </i>
    )}
  </div>
);
