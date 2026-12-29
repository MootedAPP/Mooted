export const emojiFileName = file => file.name.replace(/\.[^.]+$/, '').toLowerCase()
  .replace(/[^a-z0-9_]/g, '_').slice(0, 32);

// Capture the entries during the drop event, before the browser clears its data store.
export function captureEmojiDrop(transfer) {
  const items = Array.from(transfer.items || []).filter(item => item.kind === 'file');
  const entries = items.map(item => item.webkitGetAsEntry?.() || item.getAsFile()).filter(Boolean);
  const files = Array.from(transfer.files || []);
  return { entries: entries.length ? entries : files, bulk: entries.some(entry => entry.isDirectory) || Math.max(entries.length, files.length) > 1 };
}

export async function* readEmojiDrop(entries) {
  for (const entry of entries) {
    if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) break;
        yield* readEmojiDrop(batch);
      }
    } else if (entry.isFile) {
      yield await new Promise((resolve, reject) => entry.file(resolve, reject));
    } else {
      yield entry;
    }
  }
}
