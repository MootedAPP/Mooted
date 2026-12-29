// Servers with this many members always leave offline members out of the list.
export const OFFLINE_MEMBERS_LIMIT=250;
// Lists shorter than this are drawn whole.
export const WINDOW_FROM=50;
// Rows are drawn 50 at a time. The next 50 come in just before you reach them, and blocks far off screen are dropped.
export const ROW_BLOCK=50;
const EXTRA=10,STEP=ROW_BLOCK;
// First and last row to draw.
export function visibleRows({offset,view,rowHeight,total}){
  const first=Math.floor((offset/rowHeight-EXTRA)/STEP)*STEP,last=Math.ceil(((offset+view)/rowHeight+EXTRA)/STEP)*STEP;
  const start=Math.max(0,Math.min(first,Math.max(0,total-1)));
  return [start,Math.max(start,Math.min(total,last))];
}
