// A DM follows the newest message only while the reader is at the bottom, like server channels. Anyone who has scrolled up,
// even by one tall card, stays where they are and gets the "Jump to Present" bar instead.
export function dmAtBottom(list){return Boolean(list)&&list.scrollHeight-list.scrollTop-list.clientHeight<=16;}
