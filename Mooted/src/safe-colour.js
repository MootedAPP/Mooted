// Profile accent colours reach CSS (background, custom properties), so only #rrggbb is used: a stored value
// such as url(...) would otherwise make every viewer fetch an attacker's URL.
export const safeHex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value??''))?value:fallback;
