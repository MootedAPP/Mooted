import React from 'react';
import { Bike, Clock, Flag, Gamepad2, Heart, Leaf, Lightbulb, Smile, Soup, Star } from 'lucide-react';

// Category icons and "Frequently used" storage for the emoji picker (Day 2, task 16).
const SECTION_ICONS = {
  recent: Clock,
  favourites: Star,
  people: Smile,
  nature: Leaf,
  food: Soup,
  activities: Gamepad2,
  travel: Bike,
  objects: Lightbulb,
  symbols: Heart,
  flags: Flag,
};
export function EmojiSectionIcon({ id }) {
  const Icon = SECTION_ICONS[id] || Smile;
  return <Icon className="emoji-section-icon" aria-hidden="true" fill={id === 'favourites' ? 'currentColor' : 'none'} />;
}

// Hands for the skin-tone button next to the search field; one is picked at random per open.
const PREVIEW_HANDS = ['👏', '👋', '👍', '🙌', '✌️', '👌', '🤙', '🤞'];
export const randomPreviewHand = () => PREVIEW_HANDS[Math.floor(Math.random() * PREVIEW_HANDS.length)];

const RECENT_KEY = 'mooted-emoji-recent';
function readRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(list) ? list.filter((item) => item && typeof item.key === 'string' && typeof item.token === 'string') : [];
  } catch { return []; }
}
// item: { kind: 'unicode' | 'custom', key, token, name } - the same shape as emoji favourites.
export function rememberPickedEmoji(item) {
  if (!item?.key || !item.token) return;
  try {
    const list = readRecent(), existing = list.find((entry) => entry.key === item.key);
    const next = [{ kind: item.kind, key: item.key, token: item.token, name: item.name, count: (existing?.count || 0) + 1, last: Date.now() }, ...list.filter((entry) => entry.key !== item.key)].slice(0, 60);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    refreshTop();
  } catch { /* storage unavailable */ }
}
// Most used first, ties broken by recency. Read once per picker open so the row doesn't reshuffle mid-pick.
export function useFrequentEmojis(limit = 22) {
  return React.useState(() => readRecent().sort((a, b) => (b.count || 0) - (a.count || 0) || (b.last || 0) - (a.last || 0)).slice(0, limit))[0];
}

// The reactions offered on a hovered message (three) or in the phone's message options (four): the most used, topped up with defaults.
const QUICK_DEFAULTS = [['👍', 'thumbsup'], ['❤️', 'heart'], ['😂', 'joy'], ['🙏', 'pray'], ['🎉', 'tada']].map(([token, name]) => ({ kind: 'unicode', key: 'unicode:' + token, token, name }));
const byUse = (a, b) => (b.count || 0) - (a.count || 0) || (b.last || 0) - (a.last || 0);
let topEmojis = null;
const topListeners = new Set();
function refreshTop() { topEmojis = null; topListeners.forEach((listener) => listener()); }
if (typeof window !== 'undefined') window.addEventListener('storage', (event) => { if (event.key === RECENT_KEY) refreshTop(); });
const readTop = () => (topEmojis ||= readRecent().sort(byUse));
const subscribeTop = (listener) => { topListeners.add(listener); return () => topListeners.delete(listener); };
export function useQuickEmojis(customEmojis = [], limit = 3) {
  const top = React.useSyncExternalStore(subscribeTop, readTop, readTop);
  return React.useMemo(() => {
    const picked = [];
    for (const item of [...top, ...QUICK_DEFAULTS]) {
      if (picked.length === limit) break;
      if (picked.some((entry) => entry.token === item.token)) continue;
      // Custom emojis only count where they can be used.
      const custom = item.kind === 'custom' && customEmojis.find((entry) => item.token === `:${entry.communityId}_${entry.name}:`);
      if (item.kind === 'custom' && !custom?.imageUrl) continue;
      picked.push(custom ? { ...item, imageUrl: custom.imageUrl } : item);
    }
    return picked;
  }, [top, customEmojis, limit]);
}
