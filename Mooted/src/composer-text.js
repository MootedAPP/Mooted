// Turning what is in the message box into message text, and pasted text into message box lines.
const isBlock = node => /^(DIV|P)$/.test(node?.nodeName || '');

// The message text an editor node stands for: chips give their token, and the editor itself drops the browser's
// last line break. Browsers may put lines in blocks: a block starts a new line, and the <br> that keeps an empty
// block open is not another one.
export function composerText(node, whole = false) {
  let text = '', previous = null;
  for (const child of node.childNodes) {
    if (previous && (isBlock(previous) || (isBlock(child) && previous.nodeName !== 'BR'))) text += '\n';
    if (child.nodeType === 3) text += (child.textContent || '').replace(/\u200b/g, '');
    else if (child.dataset?.token) text += child.dataset.token;
    else if (child.nodeName === 'BR') text += '\n';
    else { const inner = composerText(child); text += isBlock(child) ? inner.replace(/\n$/, '') : inner; }
    previous = child;
  }
  return whole && !isBlock(previous) ? text.replace(/\n$/, '') : text;
}

// On a touch screen Return starts a new line, as in other phone apps, wherever a button to send or save is showing.
export function returnStartsLine(editor, view = window) {
  if (!view.matchMedia('(pointer:coarse)').matches) return false;
  return [...(editor.closest('form')?.querySelectorAll('button[type=submit]') || [])].some(button => button.offsetWidth > 0);
}

const escaped = {'&': '&amp;', '<': '&lt;', '>': '&gt;'};
// Line breaks as Shift+Enter makes them. Inserted as plain text, the browser would make a block of every line.
export const pastedLines = text => text.replace(/\r\n?/g, '\n').replace(/[&<>]/g, letter => escaped[letter]).replaceAll('\n', '<br>');
