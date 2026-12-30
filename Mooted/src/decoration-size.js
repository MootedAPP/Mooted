// How far decorations reach outside what they surround. Kept apart from the drawing code, which is large and downloads later.
export const FRAME_REACH = {top: 62, side: 38, bottom: 42};
export const frameUnit = width => Math.min(1.4, Math.max(.3, width / 300));
export const AVATAR_BOX = 1.5; // how much wider than the avatar its decoration is
