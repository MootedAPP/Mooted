// How far someone has read in each server channel. The server keeps the position; every device keeps a copy so that a
// channel can open at the right message straight away, and follows the server when another device has read further.
export const channelReadKey = (userId, channelId) => `mooted:last-read:${userId}:${channelId}`;

// Takes over the server's position: {messageId, manual}, where manual means "marked unread from here".
// Returns whether this moved the copy on this device.
export function followChannelRead(storage, userId, channelId, read) {
  const position = Number(read?.messageId);
  if (!read || !Number.isSafeInteger(position) || position < 0) return false;
  const key = channelReadKey(userId, channelId), stored = storage.getItem(key), wasManual = storage.getItem(key + ':manual') === '1';
  if (read.manual) {
    if (wasManual && Number(stored) === position) return false;
    storage.setItem(key, String(position)); storage.setItem(key + ':manual', '1');
    return true;
  }
  // Ahead of the server only while this device's own reading is still on its way there.
  if (!wasManual && stored !== null && Number(stored) >= position) return false;
  storage.setItem(key, String(position)); storage.removeItem(key + ':manual');
  return true;
}
