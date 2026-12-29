// Dropping files from the computer onto a chat attaches them, like pasting does. One set of window listeners serves
// whichever chat is under the pointer. Anywhere else, the browser is stopped from opening the file and leaving Mooted.
import './chat-file-drop.css';

const targets=new Set();
let inPage=false,box=null,timer=0;
const typesOf=event=>Array.from(event.dataTransfer?.types||[]);
// Safari hands over a screenshot still in the corner of the screen as a link to a file, sometimes with the file and sometimes not.
const fromOutside=event=>!inPage&&typesOf(event).some(type=>type==='Files'||type==='text/uri-list');
const hasFiles=event=>typesOf(event).includes('Files');
const paneOf=node=>{for(let one=node?.parentElement;one&&one!==document.body;one=one.parentElement)if(one.matches('form.forum-post-composer,.forum-thread,.dm-view')||one.querySelector(':scope .community-messages'))return one;return node};
const targetAt=event=>{for(const target of [...targets].reverse()){const node=target.current?.node;if(!node?.isConnected||target.current.disabled)continue;const pane=paneOf(node);if(pane?.contains(event.target))return {pane,add:target.current.add}}return null};
const editable=node=>Boolean(node?.closest?.('input,textarea,[contenteditable]:not([contenteditable=false])'));

const hide=()=>{clearTimeout(timer);box?.remove();box=null};
const show=pane=>{
 if(!box){box=document.createElement('div');box.className='chat-file-drop';box.setAttribute('aria-hidden','true');box.innerHTML='<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg><b>Drop to attach</b><span>Images, videos, MP3s and PDFs</span></div>';document.body.append(box)}
 const area=pane.getBoundingClientRect();Object.assign(box.style,{left:area.left+'px',top:area.top+'px',width:area.width+'px',height:area.height+'px'});
 // Browsers don't always say when a drag leaves the window, but they stop sending "dragover".
 clearTimeout(timer);timer=setTimeout(hide,700);
};

const over=event=>{
 if(!fromOutside(event)||event.defaultPrevented){hide();return}
 if(!hasFiles(event)&&editable(event.target)){hide();return}
 event.preventDefault();const target=targetAt(event);event.dataTransfer.dropEffect=target?'copy':'none';if(target)show(target.pane);else hide();
};
const dropped=event=>{
 hide();if(event.defaultPrevented||!fromOutside(event))return;
 const files=Array.from(event.dataTransfer.files||[]);if(!files.length)for(const item of Array.from(event.dataTransfer.items||[])){const file=item.kind==='file'&&item.getAsFile();if(file)files.push(file)}
 const link=event.dataTransfer.getData('text/uri-list')||event.dataTransfer.getData('text/plain');
 // A dragged web link still types itself into the message box.
 if(!files.length&&!hasFiles(event)&&!/^file:/i.test(link)&&editable(event.target))return;
 event.preventDefault();const target=targetAt(event);if(!target)return;
 if(files.length)files.forEach(file=>target.add(file));
 else if(hasFiles(event)||/^file:/i.test(link))window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Your browser didn’t share that file',message:'Save it first, then drag it from its folder. You can also copy and paste it.',tone:'warning'}}));
};
const left=event=>{if(!event.relatedTarget&&(event.clientX<=0||event.clientY<=0||event.clientX>=innerWidth||event.clientY>=innerHeight))hide()};

if(typeof window!=='undefined'){
 // Pictures dragged from inside Mooted also claim to be files. Those are left alone.
 window.addEventListener('dragstart',()=>{inPage=true},true);for(const name of ['dragend','drop'])window.addEventListener(name,()=>{setTimeout(()=>{inPage=false},0)},true);
 // A row that leaves the page mid-drag never sends "dragend"; the next press means that drag is over.
 window.addEventListener('pointerdown',()=>{inPage=false},true);
 window.addEventListener('dragenter',over);window.addEventListener('dragover',over);window.addEventListener('dragleave',left);window.addEventListener('drop',dropped);
}

// target: a ref holding {node, add(file), disabled}.
export function acceptChatFiles(target){targets.add(target);return()=>{targets.delete(target);if(!targets.size)hide()}}
