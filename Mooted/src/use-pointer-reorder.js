import React from 'react';

export function usePointerReorder(onDrop, canDrop) {
  const drag = React.useRef(null);
  const [preview, setPreview] = React.useState(null);
  const clear = () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setPreview(null);
  };
  React.useEffect(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
  }, []);
  const locate = current => {
    const row = document.elementFromPoint(current.x, current.y)?.closest('[data-sort-id]');
    const target = row?.dataset.sortId;
    if (!target || !current.list.contains(row) || target === current.id || !canDrop(current.id, target)) return null;
    const bounds = row.getBoundingClientRect();
    return {target, after: current.y > (bounds.top + bounds.bottom) / 2};
  };
  const update = current => {
    const hit = locate(current);
    setPreview(previous => previous?.id === current.id && previous.target === hit?.target && previous.after === hit?.after
      ? previous : {id: current.id, ...hit});
  };
  const tick = () => {
    const current = drag.current;
    if (!current) return;
    const bounds = current.scroll.getBoundingClientRect();
    if (current.y >= bounds.top && current.y <= bounds.bottom) {
      const direction = current.y < bounds.top + 48 ? -1 : current.y > bounds.bottom - 48 ? 1 : 0;
      if (direction) {
        current.scroll.scrollTop += direction * 9;
        update(current);
      }
    }
    current.frame = requestAnimationFrame(tick);
  };
  const handle = id => ({
    onPointerDown(event) {
      if (drag.current || !event.isPrimary || event.button !== 0) return;
      const list = event.currentTarget.closest('[data-sort-list]');
      const scroll = list?.closest('.community-sidebar-scroll,main');
      if (!scroll) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.focus({preventScroll:true});
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {id:String(id), list, scroll, pointer:event.pointerId, x:event.clientX, y:event.clientY};
      update(drag.current);
      drag.current.frame = requestAnimationFrame(tick);
    },
    onPointerMove(event) {
      const current = drag.current;
      if (current?.pointer !== event.pointerId) return;
      current.x = event.clientX;
      current.y = event.clientY;
      update(current);
    },
    onPointerUp(event) {
      const current = drag.current;
      if (current?.pointer !== event.pointerId) return;
      current.x = event.clientX;
      current.y = event.clientY;
      const hit = locate(current);
      clear();
      if (hit) onDrop(current.id, hit.target, hit.after);
    },
    onPointerCancel(event) { if (drag.current?.pointer === event.pointerId) clear(); },
    onLostPointerCapture(event) { if (drag.current?.pointer === event.pointerId) clear(); },
  });
  const rowClass = id => {
    id = String(id);
    return preview?.id === id ? ' pointer-sort-dragging' : preview?.target === id ? (preview.after?' pointer-sort-after':' pointer-sort-before') : '';
  };
  return {handle,rowClass,clear,dragging:Boolean(preview)};
}
