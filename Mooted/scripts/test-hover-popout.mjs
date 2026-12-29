import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const source=(await fs.readFile(new URL('../src/use-hover-popout.js',import.meta.url),'utf8')).replace(/^import .*;\s*/,'').replaceAll('export function ','function ');
function menu(){
 const listeners=new Map(),timers=new Map();let closed=0,id=0;
 const box=(name,rect)=>({contains:target=>target?.name===name,getBoundingClientRect:()=>rect});
 const trigger=box('trigger',{left:10,right:100,top:10,bottom:50}),popup=box('popup',{left:110,right:310,top:10,bottom:200});
 const context={React:{useRef:current=>({current}),useEffect:callback=>callback()},document:{addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){}},setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:id=>timers.delete(id)};
 const hook=vm.runInNewContext(source+'\nuseHoverPopout',context)({open:true,onClose:()=>closed++,triggerRef:{current:trigger},popupRef:{current:popup}});
 return {hook,move:(x,y,name='outside')=>listeners.get('pointermove')({clientX:x,clientY:y,target:{name}}),click:(name='outside')=>listeners.get('pointerdown')({target:{name}}),flush:()=>{for(const fn of timers.values())fn();timers.clear()},closed:()=>closed};
}
let test=menu();test.move(400,300);test.flush();assert.equal(test.closed(),1,'Moving away dismisses a hover menu');
test=menu();test.move(105,60);test.flush();assert.equal(test.closed(),0,'The gap towards the popup stays safe');test.move(120,80,'popup');test.flush();assert.equal(test.closed(),0);
test=menu();test.move(400,300);test.move(120,80,'popup');test.flush();assert.equal(test.closed(),0,'Entering the menu cancels a pending dismissal');
test=menu();test.hook.pin(()=>{});test.move(400,300);test.flush();assert.equal(test.closed(),0,'Click-opened menu survives pointer movement');test.click('popup');assert.equal(test.closed(),0);test.click();assert.equal(test.closed(),1,'Outside clicks dismiss a pinned menu');
console.log('Hover dismissal, safe popup gap, cancelled dismissal, click pinning and outside-click closure passed.');
