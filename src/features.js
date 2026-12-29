// Product feature switches. Disabled features are hidden in the app; their stored data and API are left intact.
// App colour themes and the Dark/Midnight/Light picker. Off: everyone uses the dark theme.
export const THEMES_ENABLED = true;
// Profile themes (custom primary/secondary colours on a profile). Independent of THEMES_ENABLED.
export const PROFILE_THEMES_ENABLED = true;
// Profile banner images (account and per-server). Off: profiles show the accent colour band instead.
export const PROFILE_BANNERS_ENABLED = true;
// Custom channel icon images. Off: every channel shows its default type icon.
export const CHANNEL_ICONS_ENABLED = false;
// Avatar decorations, profile frames and nameplates. Off: hidden everywhere; saved picks are kept.
export const PROFILE_DECORATIONS_ENABLED = true;
export const NAMEPLATES_ENABLED = true;
// Server tags (a community's tag shown beside your name). Off: hidden everywhere; stored tags are kept.
export const SERVER_TAGS_ENABLED = true;
