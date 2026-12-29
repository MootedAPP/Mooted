// Recently visited community text channels, newest first, for the quick switcher's "Previous channels".
const KEY = 'mooted:recent-channels';
const LIMIT = 12;

export function getRecentChannels() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function recordRecentChannel(community, channel, categoryName) {
  if (!community?.id || !channel?.id || channel.kind !== 'text') return;
  const entry = {
    channelId: channel.id,
    communityId: community.id,
    name: channel.name,
    category: categoryName || '',
    communityName: community.name,
    iconUrl: community.iconUrl || '',
  };
  const next = [entry, ...getRecentChannels().filter(item => String(item.channelId) !== String(channel.id))].slice(0, LIMIT);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
}
