// Arrow keys in the emoji, GIF and sticker pickers. Down from the search box goes into the results and Up from the top
// goes back to it. Works from where things are on screen, as GIF columns don't line up in rows.
export function nextPickerIndex(rects,index,key){
 const from=rects[index],middle=from.left+from.width/2,level=from.top+from.height/2;
 const overlap=(a1,a2,b1,b2)=>Math.min(a2,b2)-Math.max(a1,b1);
 let best=-1,score=Infinity;
 rects.forEach((rect,at)=>{
  if(at===index)return;
  const down=key==='ArrowDown',up=key==='ArrowUp',right=key==='ArrowRight';
  let distance,aside;
  if(down||up){
   distance=down?rect.top-(from.top+from.height):from.top-(rect.top+rect.height);
   aside=overlap(from.left,from.left+from.width,rect.left,rect.left+rect.width)>2?0:1;
   if(distance<-2)return;
   distance=distance+aside*60+Math.abs(rect.left+rect.width/2-middle)/100;
  }else{
   distance=right?rect.left-(from.left+from.width):from.left-(rect.left+rect.width);
   if(distance<-2||overlap(from.top,from.top+from.height,rect.top,rect.top+rect.height)<=2)return;
   distance=distance*10+Math.abs(rect.top+rect.height/2-level);
  }
  if(distance<score){score=distance;best=at}
 });
 return best;
}

const items={
 emoji:'.mooted-emoji-browser>main section>div>button',
 gifs:'.mooted-gif-tiles>button,.mooted-gif-grid>button',
 stickers:'.mooted-sticker-list section>div>button',
};
export function navigatePicker(event,tab){
 if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 const root=event.currentTarget,search=root.querySelector('.mooted-emoji-search input,.mooted-gif-search input');
 if(tab==='gifs'&&event.key==='Backspace'&&event.target.tagName!=='INPUT'||tab==='gifs'&&event.key==='Backspace'&&!search?.value){
  const back=root.querySelector('.mooted-gif-back');if(back){event.preventDefault();back.click();search?.focus()}return;
 }
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
 const vertical=event.key==='ArrowUp'||event.key==='ArrowDown';
 if(event.target===search&&!vertical)return;
 // The chat behind the picker must never take these.
 event.preventDefault();
 const buttons=[...root.querySelectorAll(items[tab])].filter(button=>button.offsetParent);if(!buttons.length)return;
 const focus=button=>{button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'});button.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))};
 if(event.target===search){if(event.key==='ArrowDown')focus(buttons[0]);return}
 const index=buttons.indexOf(event.target);if(index<0){focus(buttons[0]);return}
 let next=nextPickerIndex(buttons.map(button=>button.getBoundingClientRect()),index,event.key);
 // In a plain grid, sideways carries on to the next or previous row.
 if(next<0&&!vertical&&tab!=='gifs')next=index+(event.key==='ArrowRight'?1:-1);
 if(buttons[next]){focus(buttons[next]);return}
 if(event.key==='ArrowUp')search?.focus();
 else if(event.key==='ArrowDown')root.querySelector('.mooted-gif-more:not(:disabled)')?.click();
}
