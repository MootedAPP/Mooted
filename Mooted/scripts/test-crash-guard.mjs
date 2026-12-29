// Text the browser has translated must not crash the app when React removes it or places something beside it.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/crash-guard.jsx',import.meta.url),'utf8');
const body=source.slice(source.indexOf('export function installTranslationGuard'),source.indexOf('export const pageTranslated')).replace('export ','').replace('=globalThis.Node','');
const install=vm.runInNewContext(`(${body.trim()})`);
class Node{constructor(){this.childNodes=[];this.parentNode=null}
 removeChild(child){const at=this.childNodes.indexOf(child);if(at<0)throw Error('NotFoundError');this.childNodes.splice(at,1);child.parentNode=null;return child}
 insertBefore(child,before){if(child.parentNode)child.parentNode.removeChild(child);const at=before?this.childNodes.indexOf(before):this.childNodes.length;if(at<0)throw Error('NotFoundError');this.childNodes.splice(at,0,child);child.parentNode=this;return child}}
const box=new Node(),text=new Node(),swapped=new Node(),next=new Node();
box.insertBefore(text,null);box.removeChild(text);box.insertBefore(swapped,null);
assert.throws(()=>box.removeChild(text));
install(Node);install(Node);
assert.equal(box.removeChild(text),text);box.insertBefore(next,text);assert.deepEqual(box.childNodes,[swapped,next]);
const first=new Node();box.insertBefore(first,swapped);assert.equal(box.childNodes[0],first);box.removeChild(first);assert.equal(box.childNodes.length,2);
assert.match(readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8'),/installTranslationGuard\(\);\r?\nappRoot\.render\(<AppBoundary>/);
console.log('Crash guard checks passed');
