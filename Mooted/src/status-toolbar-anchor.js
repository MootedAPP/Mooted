// Keeps the status edit/delete pill in the bottom-left profile popout attached to the status bubble.
// The bubble is fit-content, so the pill's spot depends on how long the status is: right beside the
// bubble when there is room, otherwise tucked onto the bubble's top-right corner.
const GAP = 6, EDGE = 8;

function place(toolbar) {
  const bubble = toolbar.parentElement?.querySelector(':scope > .account-status-bubble');
  const card = toolbar.offsetParent;
  if (!bubble || !card) return;
  const left = bubble.offsetLeft, top = bubble.offsetTop, width = bubble.offsetWidth, height = bubble.offsetHeight;
  const tw = toolbar.offsetWidth, th = toolbar.offsetHeight, room = card.clientWidth - EDGE;
  let x = left + width + GAP, y = top + (height - th) / 2, side = 'right';
  if (x + tw > room) {
    x = Math.max(left, Math.min(left + width - tw + 10, room - tw));
    y = Math.max(4, top - th + 8);
    side = 'corner';
  }
  toolbar.style.left = `${Math.round(x)}px`;
  toolbar.style.top = `${Math.round(y)}px`;
  toolbar.style.right = 'auto';
  toolbar.dataset.side = side;
}

export function anchorStatusToolbar(toolbar) {
  if (!toolbar) return;
  const update = () => place(toolbar);
  update();
  const bubble = toolbar.parentElement?.querySelector(':scope > .account-status-bubble');
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
  if (bubble) observer?.observe(bubble);
  if (toolbar.offsetParent) observer?.observe(toolbar.offsetParent);
  return () => observer?.disconnect();
}
