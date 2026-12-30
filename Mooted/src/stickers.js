// A sticker message is a message whose picture is a sticker file. The server names those files itself and keeps uploads
// from people in their own folders, so the address alone says what it is; forwards, pins and search need nothing extra.
export const STICKER_LIMIT=10;
const FILE=/^\/community-uploads\/sticker-([a-z0-9_]{2,32})-[0-9a-f]{16}\.(?:png|jpe?g|webp|gif)$/;
// In a private chat the sticker was opened on this device, and its name follows the #.
const OPENED=/^blob:[^#]+#\/sticker-([a-z0-9_]{2,32})-[0-9a-f]{16}\.(?:png|jpe?g|webp|gif)$/;
export const stickerName=url=>(String(url||'').match(FILE)||String(url||'').match(OPENED))?.[1]||'';
export const isSticker=url=>Boolean(stickerName(url));
export const stickerFileName=(name,random,extension)=>`sticker-${name}-${random}${extension}`;
