export function canMarkDmRead(page,atBottom){return Boolean(atBottom)&&page?.visibilityState!=='hidden'&&(typeof page?.hasFocus!=='function'||page.hasFocus())}
