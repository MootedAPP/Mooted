import React from 'react';
export function communityStatus(community={}){
  return community.verified?'Verified':community.discoverable||community.settings?.discoverable?'Discoverable':'Community';
}
export function CommunityStatus({community}){return <span className="community-status-label">{communityStatus(community)}</span>}
