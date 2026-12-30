// For tests that check a piece of code in the client or the server. The code is spread over many files; these return it as
// one text, without import and export, so a test does not depend on the file a piece is in.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const plain=text=>text.replace(/^import\s[^;]*?from\s*['"][^'"]+['"][^;\n]*;?[^\S\n]*\n/gm,'').replace(/^export (?=(?:async )?function |const |let |class )/gm,'');
/** src/main.jsx and src/app/. */
export const clientFiles=['src/main.jsx',...fs.readdirSync(path.join(root,'src/app')).sort().map(name=>'src/app/'+name)];
export const clientSource=()=>clientFiles.map(file=>plain(fs.readFileSync(path.join(root,file),'utf8'))).join('\n');

/** Loads client modules the way the browser gets them, with just enough of a browser for rendering to a string. */
export async function openClient(){
 const {createServer}=await import('vite');
 const store=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>void values.set(key,String(value)),removeItem:key=>void values.delete(key),clear:()=>values.clear()}};
 const target=()=>({addEventListener(){},removeEventListener(){},dispatchEvent(){return true}});
 const element=()=>({style:{setProperty(){},removeProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},removeAttribute(){},appendChild(){},append(){},querySelector:()=>null,querySelectorAll:()=>[],...target()});
 const page=new URL('http://localhost/channels/@me');
 const set=(name,value)=>{if(!(name in globalThis))Object.defineProperty(globalThis,name,{value,configurable:true,writable:true})};
 set('location',{href:page.href,origin:page.origin,protocol:page.protocol,host:page.host,hostname:page.hostname,pathname:page.pathname,search:'',hash:'',reload(){},assign(){},replace(){}});
 set('localStorage',store());set('sessionStorage',store());
 set('matchMedia',query=>({matches:false,media:query,addListener(){},removeListener(){},...target()}));
 set('history',{state:null,pushState(){},replaceState(){}});
 set('document',{documentElement:element(),body:element(),head:element(),title:'',cookie:'',hidden:false,visibilityState:'visible',createElement:element,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],hasFocus:()=>true,...target()});
 for(const name of ['ResizeObserver','MutationObserver','IntersectionObserver'])set(name,class{observe(){}unobserve(){}disconnect(){}});
 set('innerWidth',1280);set('innerHeight',800);set('devicePixelRatio',1);set('requestAnimationFrame',callback=>setTimeout(callback,0));set('cancelAnimationFrame',clearTimeout);
 // A page may repeat something for as long as it is open. Here that must not keep a finished test from ending.
 const repeat=globalThis.setInterval;globalThis.setInterval=(...given)=>repeat(...given).unref();
 set('window',Object.assign(globalThis,target()));
 const vite=await createServer({root,server:{middlewareMode:true,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
 return {load:file=>vite.ssrLoadModule('/'+file),close:()=>vite.close()};
}

/**
 * Renders a component to a string, starting some of its own states at a value: renderWith(React,render,'ForumChannelView',{sortMenu:true}).
 * Effects do not run in a string render, so this is how a test shows what a component looks like after a click or a response.
 */
export function renderWith(React,render,component,states){
 const source=clientSource(),at=source.search(new RegExp(`function ${component}\\(`)),body=source.slice(at,source.indexOf('\n}\n',at));
 const names=[...body.matchAll(/\[(\w+)(?:\s*,\s*\w+)?\]\s*=\s*React\.useState\(/g)].map(match=>match[1]),original=React.useState;let index=0;
 for(const name of Object.keys(states))if(!names.includes(name))throw Error(`${component} has no state called ${name}`);
 React.useState=initial=>{const name=new Error().stack.split('\n')[2].includes(component)?names[index++]:null;return original(name&&Object.hasOwn(states,name)?states[name]:initial)};
 try{return render()}finally{React.useState=original}
}

/**
 * server.js as one text, with every part of src/server/ back in the place where server.js switches it on.
 * A test can then look for a route or a helper without knowing which file it is in.
 */
export function serverSource(){
 const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');let text=read('server.js');
 for(const [line,name,file] of text.matchAll(/^import \{(\w+)\} from '\.\/(src\/server\/[\w-]+\.js)';$/gm)){
  const part=read(file),start=part.indexOf('\n}){\n')+5,end=/\n return \{[^}]*\};\n\}\n$|\n\}\n$/.exec(part).index;
  const body=part.slice(start,end).split('\n').map(row=>row.replace(/^ /,'')).join('\n').replace(/\blater\.(\w+)/g,'$1');
  text=text.replace(line+'\n','').replace(new RegExp(`(?:const \\{[^}]*\\}=)?(?:await )?${name}\\(\\{[\\s\\S]*?\\n\\}\\);`),()=>body);
 }
 return text;
}
